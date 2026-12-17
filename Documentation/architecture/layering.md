---
title: Layering and seams
description: The six layers a modeled application passes through, the rule that keeps them apart, and the invariants CI enforces so they stay that way.
---

A Screenplay document describes an application, but it does not say how a selected order becomes a command
invocation in a browser. Scene separates those responsibilities: the model describes the UI, the engine
resolves its data and decisions, and the renderer uses the host APIs to make them happen.

## The layers

```text
Screenplay (.play)              The model. Declarative, portable, human-authored.
        │                       Knows nothing about React, URLs, HTTP or CSS.
        ▼  compile
Screenplay semantic model       The compiler's answer: syntax → semantics.
        │
        ▼  convert                 Cratis.Scene.Screenplay - the two-way bridge, in Scene.
Scene model                     The platform-neutral UI model. Serializable — the wire contract.
  Cratis.Scene.Model            Still knows nothing about React or URLs.
  ≡ @cratis/scene.model
        │
        ▼  serve
Scene engine                    Pure functions over the model: resolve, evaluate, aggregate, bind.
  @cratis/scene.engine          Platform-neutral. No DOM. No framework.
        │
        ▼
Scene renderer                  Turns engine output into platform widgets.
  @cratis/scene.react           Owns URLs, the DOM, effects and transports.
        │
        ▼
Packages and blueprints         core → components → primereact/tailwind → blueprints.
                                Blueprints supply the shell chrome and the template set.
```

The convert step lives in Scene, in `Cratis.Scene.Screenplay`, and runs both ways: Screenplay into the Scene model, and a
Scene document printed back as Screenplay. Screenplay itself knows nothing of Scene, and Stage, Studio and Direct consume the one
bridge rather than each holding a converter. See [The Screenplay bridge](screenplay-bridge.md).

## The seam rule

**Each layer may only know about the layer directly above it.** Four consequences do all the work:

| Rule | Why |
| --- | --- |
| The Scene **model** contains no URL, CSS class, React type or HTTP verb. | It is the wire contract, and a future MAUI or Compose renderer has to be able to honour it. |
| The Scene **engine** imports no framework and touches no `window`. | Its behaviour must be assertable without a DOM. That is what makes the data lifecycle testable rather than observable-by-screenshot. |
| The **renderer** is the only place a URL is constructed. | The model says `navigate to <Screen>`; deciding that means `/invoicing/invoices` is a platform decision. |
| Only **Stage** knows what an Arc endpoint is. | The engine asks a transport for a query's result; it never knows a route existed. |

The existing `NavBar` is the pattern in miniature: it takes a `renderRoute` callback rather than building a path,
because at that layer the path is not yet knowable. Every new surface follows it.

The selected-order example in Guarded actions and interactions follows the same boundary. The renderer resolves
an `item` binding from the `orders` component's `selectedItem` output. The engine checks the ordered conditions
against that item and selects a command; it does not send a request. With an `InteractionScope`, the renderer
calls the supplied dispatcher's `executeCommand` and, only after success, its `navigate`. Without that scope,
the renderer emits a window event for the host to handle. In either case, the host executes the command and
handles navigation; the model carries command and screen references rather than routes.

A native form takes another execution path, described in Command responses and form continuations. Arc owns
the command execution, validation, authorization and exception feedback. Scene receives the native success
response and runs the form's `onSubmit` actions without executing the command again. This is an alternative
to dispatching the command through an interaction, not an extra adapter every command needs.

### What "platform-neutral" buys

It is tempting to read the seam rule as ceremony — the application is a web application, so why should the
engine pretend otherwise? Two reasons, both practical:

- **Testability.** A pure engine lets "entering this screen runs that query once, with these parameters, and does
  not re-run on an unrelated change" be a unit test. Behind a DOM, the same assertion needs a browser and becomes
  flaky.
- **Honesty about the model.** If the engine may reach for `window`, the model slowly stops being a model. The
  first `location.href` is the point where the document stops describing an application and starts describing a
  web page.

### The renderer contract

The engine's side of the seam is a tree walk. `renderElement(element, renderer, resolveBinding)` visits a Scene
element tree, renders each node's children before the node itself, and hands the results to a `Renderer<TOutput>`.
A renderer implements one method per element kind the model ships:

| Method | Receives |
| --- | --- |
| `renderContentControl(element, content)` | The element and its rendered content. |
| `renderItemsControl(element, items)` | The element and one rendered item per entry its `itemsSource` binding resolves to. |
| `renderExternalComponent(element, slots)` | The element and its rendered named slots. |
| `renderPanel(element, children)` | The element and its rendered children. |

`TOutput` is whatever the platform needs; `@cratis/scene.react` supplies a `Renderer<ReactNode>` through
`createReactRenderer(registry)`, and `SceneElementView` runs the walk with it. The walk is structural only:
resolving a profile's packages, aggregating contributions and arranging layout are separate engine functions
layered on top of it.

The React renderer keys each element by its `id`. Siblings must have distinct keys, but a screen composed from a
template can contain two siblings with the same id, so the renderer keeps `id` as the key when it is unique among
its siblings and gives the second and later duplicates `id#2`, `id#3`, and so on. Both elements render, in order,
and the keys are stable across re-renders as long as the sibling order is.

## The invariants

These are checked, not aspirational.

| # | Invariant | How it is checked |
| --- | --- | --- |
| I1 | The Scene model serializes to canonical, stable JSON. | `Stage` — `for_CanonicalSceneJson/when_serializing_the_same_scene_twice`. |
| I2 | The C# model and the TS mirror agree. | `scene-model-shape.json` plus both sides' shape specs. |
| I3 | The engine and model have no framework or DOM dependency. | ESLint: restricted imports and globals over `engine/**` and `model/**`. |
| I4 | No URL is constructed outside a renderer package. | ESLint: no route-template literals in `engine/**` or `model/**`. |
| I5 | Every reference either resolves or produces a diagnostic. | Compiler diagnostics plus the frontend finding surface. |
| I6 | A construct that reaches the model reaches the renderer, or is reported. | `Stage` — `for_UnrenderedConstructs`. |
| I7 | Enum members are never silently renumbered. | The append-only rule in Screenplay's `ast-compatibility.md`. |

### I3 and I4 in practice

Both live in `eslint.config.mjs` as a configuration block scoped to `Source/JavaScript/engine/**` and
`Source/JavaScript/model/**`. A violation fails the lint run with an explanation rather than a rule name:

```text
error  I3: 'document' is a host environment API. The engine and the model must run without a DOM — take it
       as an injected seam (a transport, a dispatcher, a store) supplied by the renderer.
error  I4: no URL is constructed outside a renderer package. The model and the engine deal in screen
       references and parameter maps; a renderer turns those into a path.
```

The same code in `react/**` lints clean because the renderer may use host APIs; the model and engine may not.

When the engine needs data, action execution or state storage, it uses an injected transport, dispatcher or
store rather than reaching into the host itself. The engine sequences the work; the renderer supplies the
implementations that perform it.

## Where decisions are recorded

The layering is the consequence of a set of recorded decisions rather than a matter of taste. The architecture
decision records covering it: interaction location, trigger vocabulary, blueprint as a selection, the URL
scheme, screen state ownership, the frontend failure posture, and multi-file project semantics.

## See also

- [Glossary](../glossary.md) — one meaning per word, shared with Screenplay.
- [Blueprints](../blueprints/index.md) — what a blueprint bundles and how a profile selects one.
