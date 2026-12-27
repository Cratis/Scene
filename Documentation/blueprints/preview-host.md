---
title: Preview host
description: Render the effective application - shell, navigation, a module's first feature, a feature or a slice dialog - from an in-memory Scene document with sample data and a dry-run invoker, through the same composition Stage runs.
---

The preview host in `@cratis/scene.blueprint.default` is the one host a design tool mounts to let an author click around the application as an end user would, and the one place the composition of an application lives. `ScenePreviewHost` renders from an in-memory document - unsaved edits included - with no build and no deploy. Stage composes and hosts its screens through the same functions, so a behaviour that differs between a preview and a running application is a bug, not a second implementation.

```tsx
import { ScenePreviewHost } from '@cratis/scene.blueprint.default';
import '@cratis/scene.blueprint.default/styles.css';

<ScenePreviewHost
    document={document}              // layouts, screen templates, screens, profiles - what a designer edits
    structure={structure}            // modules, features and slices (ApplicationStructure)
    navigation={navigation}          // the application and module navigation regions
    target={{ module: 'sales' }}     // or { module, feature } or { slice }
    sampleData={{ packs, sessionActivePack }}
    registry={registry}              // the components to draw with
    onProblems={showInTheStrip}
    onBreadcrumbChange={setBreadcrumb}
    onExit={exitPreview} />
```

## Targets

| Target | Renders |
| --- | --- |
| `{ application }` | the application itself (`true`, or its name): the shell with the application's navigation, started on `initialDestination`, else the first destination of the application's navigation, else the document's first screen. Use it for an application with no authored structure - a blueprint's gallery (`galleryApplication()` with `galleryComposition`) |
| `{ module }` | the application shell with the module's **effective navigation** and its first feature |
| `{ module, feature }` | that feature in the shell, with navigation |
| `{ slice }`, State Change | the slice's own UI, once, in a neutral container (no shell): the screen it owns when that screen presents the command - drawn as an opened dialog card when it is built from a dialog template - else the task dialog over what it owns, or over an empty neutral page |
| `{ slice }`, State View | the slice's data fragment: the outermost components bound to its read model, in a minimal page with no shell |

### A slice preview loads only that slice

A `Screen` names the slice that declared it in `owner` - the qualified id of the slice, `sales.orders.PlaceOrder`. Whoever composes the document sets it (Stage does, from the slice a screen is written in); nothing is ever matched by name. A slice preview then loads exactly the screens the slice owns and the screens no slice owns (`screensForSlice`): the application's own, a blueprint's or a hand-authored screen has no `owner` and belongs to every preview. The layouts and screen templates stay in the document, so the templates the slice's screen is built from still draw. A screen another slice owns is neither composed nor routable. A slice that owns no screen is reported as a `sliceScreenMissing` warning. A module or a feature preview loads the whole document as before.

### A slice preview draws only the slice, once

The screens of a slice are drawn on the chrome-less full-page layout (`onNeutralSurface`): the profile's root template, the navigation regions and the page of the feature are not drawn around a slice; a module, feature or application preview keeps its shell. Because the application's own root template is not a container there, a template that fits the slot `content` is placed straight into the layout instead of being unplaced between the layout and the root template that both declare it (`templatePoolFor`). The host says how the slice is presented in `data-scene-preview-surface` on `.scene-preview-host`:

- `page` - a screen the slice owns, inline;
- `dialog` - the owned screen is built from a dialog template (`metadata.type` `Dialog`), drawn as an opened dialog card on a neutral backdrop; when the template has a `header` slot the screen leaves empty, the slice's name is the title (`withDialogTitle`);
- `task-dialog` - the slice owns no screen that presents its command, so the task dialog opens over what it owns or an empty neutral page.

The command is presented **once**. A screen presents it when it hosts a form for it or has an action or a command form that executes it (`presentsCommand`); then the task dialog is not opened. An action that executes the command of a form the same screen hosts is that form's submit: it is left out and the form's submit carries its label (`withoutFormSubmits`). Cratis/Scene#252.

Ids are the qualified ids of the application structure (`sales`, `sales.orders`, `sales.orders.PlaceOrder`); a feature may be given relative to its module. An automation slice has nothing to show and is reported as a problem. `resolvePreviewPlan` resolves a target without rendering.

## Read-only, and a problem list instead of a blank screen

The preview has no design affordances and edits nothing. A toolbar button without a slice shows no warning badge here; it is reported as a problem instead. `diagnosePreview` judges the model with the engine's own validators - nothing is judged that the engine does not already judge - and returns `PreviewProblem` entries with a `code`, a `severity`, a `message` and the `nodeId` to link to:

- **errors** stop the preview, and the host shows them (`PreviewProblemsView`) instead of a blank screen: `targetNotFound`, `moduleWithoutFeatures`, `sliceNotPreviewable`, `screenMissing`, `layoutMissing`, `templateMissing`, `templateUnplaced`;
- **warnings** are reported and the preview renders: `structureInvalid`, `navigationInvalid` (`diagnoseNavigationOutlets`), `toolbarInvalid` (`validateToolbarButtons`), `sampleDataInvalid` (`validateSampleDataSelection`), `sliceFragmentMissing`, `sliceScreenMissing`.

`onProblems` receives every problem, blocking or not, whenever they change; `onSelectProblem` is called when the author follows one to its node.

## Navigation

A heading uses the title from screen data when available, then the screen's declared title, then the existing heading. The title changes one heading only. A title declared beside a screen template changes the screen's own heading and leaves the headings in the template's slots alone. A screen that loads a title without declaring one uses its own heading, or else the first heading in its content, also when its template cannot be found. The breadcrumb uses the loaded title when available, but keeps its location label rather than using the declared fallback.

Navigation keeps to an in-memory history (`createMemorySceneHistory`), so a preview never touches the address of the page that hosts it. Clicking an item resolves its target and renders it in the item's slot; going to another module swaps the shell's effective navigation, with inherit, extend and override applied by `effectiveNavigation` - the host does not re-implement it. An item the host's `isVisible` hides is hidden, not disabled.

**Every navigating control goes through the navigation context** (spec N1): the region items of the topbar and sidebar, `menuItem`, the `breadcrumb` crumbs, the `logo` and the entries of the `userMenu`. A click renders the target in its slot and records it in the history; the control that leads to the screen on the page is the current one (`aria-current="page"`), derived from the history location - not from a property the document has to keep in step. Outside a host (a Storybook story, a static render) the same controls stay ordinary hash links and `isActive` states what is current.

**The breadcrumb follows the location** (N4): a `breadcrumb` with no authored `items` shows the module and the features down to the screen on the page, worked out from the structure (`locationTrail`); the default application chrome uses one. Authored `items` still win, and `followLocation: false` switches the derivation off.

**An entry with nowhere to go is marked** (N8): a control whose target is not a screen the host renders, or an item with no target at all, is drawn with `data-nav-problem="navTargetMissing"` (a warning glyph) and does nothing when clicked.

**A preview of one slice leaves the other screens out on purpose**: it draws only the screens the slice owns and the ones nobody owns, so a navigation item that leads to another slice's screen is not a problem there. The host's `NavigationActivationPolicy.leftOut` says so: such an item resolves (no `navTargetMissing` marker) and, when clicked, is reported with `navigated` false. Module, feature and application previews draw every screen, so a missing target is still marked there, and the Problems tab and the UI profile designer report a target the whole application lacks.

### Selecting versus navigating

A design host does not always want a click to leave the page. Two props decide:

- `navigationMode`: `'navigate'` (default) or `'select'`, or a function `(request) => mode` deciding per control. In `select` mode a click only reports the activation. **Alt-click selects in any mode.**
- `viewportWidth`: the width the preview is laid out for when it is not the window's - a device preview. At or below the mobile width the menu is a drawer with a scrim, whatever the mode.
- `onRegionHover(region | null)`, `onRegionActivate(region)`: the pointer over, and a click or Enter on, one of the five regions (`identity`, `shell`, `menu`, `content`, `accent`) the shell marks with `data-scene-region` (rule N9 of [the designer contract](ui-profile-designer-contract.md)). A click on a navigation item still navigates and also reports `menu`.
- `regions`: a ref filled with `{ regionRect(region) }`, the box of a drawn region in the preview's own unscaled pixels measured from its top left corner - correct when the host scales the preview - and `undefined` when it is not drawn.

The preview reads the profile in the document: `identity` draws the name and logo, `appearance` sets the corner, accent and font tokens on the host element, and `root.options.navigationMode` and `menuTheme` set the menu mode and tint, following changes without remounting.
- `onActivate(activation)`: called for every activation - `{ request: { source, id, label, destination, item }, mode, resolves, navigated }` - so the host selects the item for editing, and `onNavigate(destination)`: called whenever the preview moves to another screen or dialog, whatever caused it.

These are the `NavigationActivationProvider` / `useNavigationActivation` of `@cratis/scene.react`; `ApplicationHost` takes the same policy as `navigationPolicy`, so Stage and the preview host share it.

### The *Showing* picker

`listDestinations(document)` lists every place the host can show - **Pages**, **States** (screens whose template is a standard state) and **Dialogs** - as `ListedDestination` entries with a `destination` that is valid input to `initialDestination` and to `useSceneNavigation().navigate`. `initialDestination` (`{ screen }` or `{ dialog }`) starts the preview there; one the document cannot render is reported as a `navigationInvalid` warning and ignored. The listing of the gallery is pinned by the fixture `preview-host/for_listDestinations/gallery-destinations.fixture.json`.

## Dialogs and the dry-run invoker

A toolbar button opens its slice as a task dialog. Submitting goes through the `SliceInvoker` in scope: by default a **dry run** (`createDryRunInvoker`) - validation runs, nothing is sent to Chronicle or Arc, and a toast says "Command would be sent" with the payload in an expandable detail. `onInvoked` receives what would have been sent. Pass `invoker` to submit through something else; the toast is then not shown. `fieldsFor` tells the dialog a command's fields; their starting values come from the sample data.

## Sample data

Data comes from the active sample data pack. The pack is chosen once for the application in the UI profile (`sampleData.activePack`); `sampleData.sessionActivePack` is the preview strip's selector, a **session-only override** of that choice and not a second source of truth. `createPreviewSampleData` asks `resolveSampleData` - bound pack, active pack, the blueprint's default pack, then generated data typed by field kind - for the queries the document binds and the commands its slices accept. The same seed gives the same rows. A production host never builds one: sample data exists only at design and preview time.

## The strip is the host application's

The dark strip (`Previewing`, the breadcrumb, the sample data selector, `Exit preview · Esc`) belongs to the application that embeds the host - Studio. The host reports what is previewed through `onBreadcrumbChange` (`Sales › Orders`) and calls `onExit` on Escape when no dialog is open: Escape closes a dialog first.

## One composition for the preview and for Stage

`composeApplicationScreen(application, screen, options)` is the single function that composes a screen: the shell for the screen's layout, the chrome in its slots, the screen inside its **template chain** (each template holds the one inside it in the slot it fits, so every arrangement applies), names resolved against the profile, and the effective configuration of the templates' instance contributions. `composeSlotScreen` composes a screen as it appears in a nested slot, `composeDialog` a dialog template.

Authored slot content replaces that slot's seeded template content rather than appending to it. An absent slot keeps its seed; an explicitly empty slot clears it. This also applies when an inner template fills a parent slot, or the host fills a root template's slot or chrome slot. Nested slot screens use the same rule. Hosted forms still append after the resulting forms-slot content.

**A slot the shell declares can hold a screen.** A navigation item authored with `slot <name>` renders its target into that slot. When the slot is declared by a screen (`core:slot`) the target is nested in it; when no screen declares it but the shell (the layout or root template) does - `side` in `layout AppShell ... side` - the host owns it: `ApplicationHost` puts a closable `core:slot` in that slot (`CompositionOptions.hostedSlots`), the default `AppShell` draws any slot beyond its own regions as a side pane (`.layout-side`), and `placeInSlot` keeps the primary screen and places the target beside it. Both items are active (`aria-current`), the pane has a `Close` button (`closeSlot(name)` on the navigation context, one history entry, so back reopens it), the primary screen keeps its own address and parameters while the pane opens and closes, the pane survives navigation of the primary region, and a reload restores both from the history state. A shell without that slot opens the target in the primary slot as before.

`ApplicationHost` is what runs it: the shell for the screen on the page, nested slots, the navigation model in scope for the topbar and sidebar regions, every destination routed, and the dialog a toolbar button or a dialog destination opened. A host decides only what is its own through `CompositionOptions` - the chrome, the form component, trailing content, a last pass over the tree (Stage binds its data sources there) and the packages names resolve against - and through `renderScreen`, with which Stage wraps a screen in its data and command scope.

The specs run the corpus application through both paths and compare what they render.

## An application's own layout

When the shell draws an application's own layout from its arrangement, each [outlet of navigation](outlets.md) declared
with `in <slot>` draws its region in that slot. The logo goes in the first region. An outlet named `topbar` draws a topbar;
any other name draws a vertical list. The breadcrumb appears only if the layout declares a slot named `breadcrumb`.
The default chrome does not draw a footer or topbar end content, such as locale and theme switchers. To add those controls,
declare your own slot and outlet and supply the content.

Applications [converted from Screenplay](../architecture/screenplay-bridge.md) store their layout's navigation outlets on
`navigation.application.outlets`. If the layout places no navigation outlet and has no `topbar` or `sidebar` slot to fall back
to, the preview reports a `navigationInvalid` warning (`PreviewProblemCode.NavigationInvalid`).

A host supplying `CompositionOptions.chrome(screen, shell, placement)` gets the shell's slots and the outlets assigned to them.
When `placement.ownLayout` is `true`, draw each outlet's region in its `outlet.slot`. The blueprint shells handle their own
topbar and sidebar placement.

## The shell comes from the root template

`composeApplicationScreen` (which Stage and the preview host both compose through) no longer decides the shell itself. It asks the
engine's `resolveEffectiveShell` - through `effectiveShellOf(application, screen, options)` - and draws what comes back:

- With a [root template](root-template.md) on the profile, that template is the shell of **every** screen, so a screen cannot end up
  in a different shell by naming another layout. The one exception is the chrome-less `FullPage` layout, which a screen may still name
  to opt out of the chrome (a sign-in page).
- A root layout normally draws its layout component. In `ApplicationHost`, an application's own root layout with no matching
  component can draw its declared slots using an explicit flow arrangement. A screen with no named template goes in the primary
  slot, which the flow must place. Known shells and registered components take precedence; layouts without an explicit flow
  arrangement keep their existing component lookup. The screen editor's shell frame composes through the same decision
  (`composeHostedScreen`, with the editor's component registry), so it shows what the application host shows.
- When the root is a screen template with the root role, the template component draws its arrangement and content, and the
  screen goes in its primary slot.
- Without a root the screen's own layout is the shell, exactly as before; a layout name no package provides stays an unresolved
  component in the tree on purpose, rather than being silently replaced.
- The templates a chain is placed into, and the slot the screen lands in, are the resolved shell's slots and primary slot.

`CompositionOptions.templateLibrary` lets a host hand over the installed blueprints; absent, the document's own templates and the
default blueprint's are used. The shell's problems (`rootTemplateUnknown`, drifted pins, a missing content slot, ...) are on
`effectiveShellOf(...).diagnostics`.
