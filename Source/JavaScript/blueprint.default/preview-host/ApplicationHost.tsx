// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ReactNode, useEffect, useMemo, useState } from 'react';
import { BindingSourceKind, DialogTemplate, SceneElement, type EffectiveConfiguration, type Screen } from '@cratis/scene.model';
import { BindingResolver, BindingScope, ShellOrigin, ShellSource, resolveBindingExpression } from '@cratis/scene.engine';
import {
    ComponentRegistry, NavigationActivationPolicy, NavigationActivationProvider, SceneElementView, SceneHistory, SceneNavigationContextValue, SceneNavigationModel, SceneNavigationModelProvider,
    SceneNavigationProvider, SceneSlotContext, ScreenTitleContext, ScreenTitleHeadingContext, SliceDialogView, collectSlotOwners, createMemorySceneHistory, shellSlotOwner, navigationDestinations,
    sceneRoutesFrom, sliceDialogParameters, useRenderBindingScope, useSceneHistoryNavigation,
} from '@cratis/scene.react';
import { LayoutConfigProvider, LayoutConfigState, useLayoutConfig } from '../configuration';
import { ApplicationDocument } from './ApplicationDocument';
import { previewRegistry } from './PreviewTemplate';
import { CompositionOptions, collectDestinations, composeDialog, composeSlotScreenWithHeading, effectiveShellOf } from './composeApplication';
import { composeHostedScreen } from './composeHostedScreen';

export interface ApplicationHostProps {
    /** The document the application is composed from. */
    application: ApplicationDocument;

    /** What the host decides about composition; Stage and the preview host differ only here. */
    composition?: CompositionOptions;

    /** The structure and navigation the shell's regions show and the items' destinations resolve against. */
    navigationModel: SceneNavigationModel;

    registry: ComponentRegistry;

    /** The screen shown first. */
    initialScreen: string;

    /** Where entries are recorded: the address bar for Stage, an in-memory history for a preview, which never touches the host's URL (PRV4). */
    history?: SceneHistory;

    /**
     * How the navigating controls of the shell - menu entries, region items, crumbs, the logo, user-menu entries - are handled:
     * `mode: 'select'` makes a click only report the activation (a design host selects the item), Alt-click does so in any mode,
     * and `onActivate`/`onNavigate` are told of each. Absent, a click navigates (spec N1, N2).
     */
    navigationPolicy?: NavigationActivationPolicy;

    /** What the screens' bindings resolve against. */
    resolveBinding?: BindingResolver;
    queryResults?: Record<string, unknown>;

    /**
     * Draws the composed screen. The default renders it with `SceneElementView`; Stage wraps it with its data and command scope.
     * @param element The composed screen.
     * @param configuration What the screen's templates were configured with.
     * @param navigation Where the user is.
     */
    renderScreen?(element: SceneElement, configuration: EffectiveConfiguration | undefined, navigation: SceneNavigationContextValue): ReactNode;

    /**
     * Draws what the open dialog shows when the document has no dialog template of that name - a toolbar slice button's task
     * dialog by default.
     */
    renderDialog?(navigation: SceneNavigationContextValue): ReactNode;

    /**
     * Draws a dialog the document declares, in place of the host's plain one - a host that wants its own backdrop, a close button
     * and keyboard handling around the template's content. Called inside {@link scope}.
     * @param template The dialog template that is open.
     * @param content The template's composed content.
     * @param navigation Where the user is.
     */
    renderDialogTemplate?(template: DialogTemplate, content: SceneElement, navigation: SceneNavigationContextValue): ReactNode;

    /**
     * What a host provides around everything that renders - the screen on the page and the dialog over it: its data, its command
     * dispatcher, its chrome state. Inside the navigation providers, so it can read where the user is. Stage puts its data and
     * interaction scope here, so the screen, a dialog template and a slice dialog all share them.
     * @param navigation Where the user is.
     * @param children The screen and the dialog.
     */
    scope?(navigation: SceneNavigationContextValue, children: ReactNode): ReactNode;

    /**
     * Where the shell keeps its layout configuration - the sidebar's state, the chosen theme. A preview keeps none (null, the default);
     * a running application passes its storage so what a user chose is still chosen on the next visit.
     */
    layoutConfigStorage?: Storage | null;

    /**
     * What the shell starts with and is kept at: the profile's menu mode and menu theme. A change is applied to the running shell, so a
     * design host sees a menu mode switch without remounting the application.
     */
    layoutConfig?: Partial<Pick<LayoutConfigState, 'mode' | 'menuTheme' | 'colorScheme'>>;

    /** The width of the viewport the shell is laid out for, when it is not the window's - a device preview. Below the mobile width the menu is a drawer. */
    viewportWidth?: number;

    /** Rendered inside the host's providers, after the application. */
    children?: ReactNode;
}

/**
 * The application as both Stage and the preview host run it: the shell composed for the screen on the page
 * (`composeApplicationScreen`), nested slots holding the screens placed in them, the navigation model in scope for the shell's
 * topbar and sidebar regions, every destination the document and the navigation lead to routed, and the dialog a toolbar slice
 * button or a dialog destination opened shown over it - one place for all of it (spec PRV9), so a behaviour that differs between
 * the two hosts is a bug in the host, not a second implementation.
 */
export function ApplicationHost({ application, composition = {}, navigationModel, registry: hostRegistry, initialScreen, history, navigationPolicy, resolveBinding, queryResults, renderScreen, renderDialog, renderDialogTemplate, scope, layoutConfigStorage = null, layoutConfig, viewportWidth, children }: ApplicationHostProps) {
    const [memoryHistory] = useState(() => createMemorySceneHistory());
    const registry = useMemo(() => previewRegistry(hostRegistry), [hostRegistry]);
    const hostHistory = history ?? memoryHistory;
    const screens = application.screens;

    const placedScreens = useMemo(
        () => Object.fromEntries(screens.map(candidate => [candidate.name, { binding: candidate.titleFrom, ...composeSlotScreenWithHeading(application, candidate, composition) }])),
        [application, composition, screens]);
    const slotScreens = useMemo(() => Object.fromEntries(Object.entries(placedScreens).map(([name, { element }]) => [name, element])), [placedScreens]);
    const destinations = useMemo(
        () => [...collectDestinations(application), ...navigationDestinations(navigationModel.structure, navigationModel.navigation, navigationModel.screenFor)],
        [application, navigationModel]);
    const screenOwners = useMemo(() => collectSlotOwners(slotScreens), [slotScreens]);

    // A slot a destination renders into that no screen declares but the shell does - `slot side` - is the shell's: it holds the screen beside
    // the primary one, so the shell is given a closable slot in that slot and the owner of the slot is the shell.
    const shellSlots = useMemo(() => {
        const wanted = new Set(destinations.flatMap(destination => destination.slot && !(destination.slot in screenOwners) ? [destination.slot] : []));
        if (wanted.size === 0) return [];
        return [...new Set(screens.flatMap(candidate => {
            const shell = effectiveShellOf(application, candidate, composition);
            return shell.slots.filter(name => name !== shell.primarySlot && wanted.has(name));
        }))];
    }, [application, composition, destinations, screenOwners, screens]);
    const owners = useMemo(() => ({ ...screenOwners, ...Object.fromEntries(shellSlots.map(name => [name, shellSlotOwner])) }), [screenOwners, shellSlots]);
    const navigationOutlets = navigationModel.navigation.application.outlets;
    const hostedComposition = useMemo<CompositionOptions>(() => ({
        navigationOutlets,
        ...composition,
        hostedSlots: shellSlots.length === 0 ? composition.hostedSlots : [...(composition.hostedSlots ?? []), ...shellSlots],
    }), [composition, navigationOutlets, shellSlots]);
    const routes = useMemo(() => sceneRoutesFrom(screens.map(candidate => candidate.name), destinations), [destinations, screens]);
    const bindingScope = useMemo<BindingScope>(() => ({ queryResults }), [queryResults]);
    const navigation = useSceneHistoryNavigation(hostHistory, routes, initialScreen, bindingScope, owners, destinations);

    const screen = screens.find(candidate => candidate.name === navigation.primaryScreen) ?? screens.find(candidate => candidate.name === initialScreen) ?? screens[0];
    const composed = useMemo(() => screen ? composeHostedScreen(application, screen, hostedComposition, registry) : undefined, [application, hostedComposition, registry, screen]);
    const slotContext = useMemo(() => ({
        screens: slotScreens,
        registry,
        scopeScreen: (name: string, content: ReactNode) => <PlacedScreenTitleScope {...placedScreens[name]} queryResults={queryResults}>
            {content}
        </PlacedScreenTitleScope>,
    }), [slotScreens, registry, placedScreens, queryResults]);

    const dialogTemplate = navigation.currentDialog ? application.dialogTemplates?.find(candidate => candidate.name === navigation.currentDialog) : undefined;
    const sliceDialog = !dialogTemplate && navigation.currentDialog && sliceDialogParameters(navigation.currentDialogParameters) !== undefined;
    const dialogName = sliceDialogParameters(navigation.currentDialogParameters)?.title ?? navigation.currentDialog;

    const dialogContent = dialogTemplate ? composeDialog(application, dialogTemplate, composition) : undefined;

    const ownRoot = screen ? effectiveShellOf(application, screen, hostedComposition) : undefined;
    const paintsCanvas = ownRoot?.origin === ShellOrigin.Root && ownRoot.source === ShellSource.Own;
    const primary = (
        <ScreenTitleScope binding={screen?.titleFrom} queryResults={queryResults}>
            <ScreenTitleHeadingContext.Provider value={composed?.heading}>
                <div data-scene-slot='primary' data-scene-url={navigation.currentUrl} data-scene-screen={navigation.primaryScreen}>
                    {composed && <Drawn>{renderScreen
                        ? () => renderScreen(composed.element, composed.configuration, navigation)
                        : () => <SceneElementView element={composed.element} registry={registry} resolveBinding={resolveBinding} queryResults={queryResults} configuration={composed.configuration} />}</Drawn>}
                </div>
            </ScreenTitleHeadingContext.Provider>
        </ScreenTitleScope>
    );

    const body = (
        <>
            {paintsCanvas ? <RootCanvas>{primary}</RootCanvas> : primary}
            {dialogTemplate && dialogContent && (renderDialogTemplate
                ? <Drawn>{() => renderDialogTemplate(dialogTemplate, dialogContent, navigation)}</Drawn>
                : (
                    <div role='dialog' aria-modal='true' aria-label={dialogName} data-scene-dialog={navigation.currentDialog}>
                        <SceneElementView element={dialogContent} registry={registry} resolveBinding={resolveBinding} queryResults={queryResults} />
                    </div>
                ))}
            {sliceDialog && (
                <div role='dialog' aria-modal='true' aria-label={dialogName} data-scene-dialog={navigation.currentDialog}>
                    {renderDialog?.(navigation) ?? <SliceDialogView />}
                </div>
            )}
        </>
    );

    return (
        <SceneNavigationProvider value={navigation}>
            <SceneSlotContext.Provider value={slotContext}>
                <SceneNavigationModelProvider model={navigationModel}>
                    {/* The shell reads its layout configuration from a provider; nothing is saved unless the host gives it somewhere to. */}
                    <LayoutConfigProvider storage={layoutConfigStorage} initialConfig={layoutConfig} viewportWidth={viewportWidth}>
                        <FollowLayoutConfig config={layoutConfig} />
                        <NavigationActivationProvider {...navigationPolicy}>
                            {scope ? scope(navigation, body) : body}
                            {children}
                        </NavigationActivationProvider>
                    </LayoutConfigProvider>
                </SceneNavigationModelProvider>
            </SceneSlotContext.Provider>
        </SceneNavigationProvider>
    );
}

/** Applies the profile's menu mode, menu theme and colour scheme to the running shell whenever they change. */
function FollowLayoutConfig({ config }: { config?: ApplicationHostProps['layoutConfig'] }) {
    const { setMode, setMenuTheme, setColorScheme } = useLayoutConfig();
    const { mode, menuTheme, colorScheme } = config ?? {};
    useEffect(() => { if (mode !== undefined) setMode(mode); }, [mode]);
    useEffect(() => { if (menuTheme !== undefined) setMenuTheme(menuTheme); }, [menuTheme]);
    useEffect(() => { if (colorScheme !== undefined) setColorScheme(colorScheme); }, [colorScheme]);
    return null;
}

function ScreenTitleScope({ binding, queryResults, children }: { binding: Screen['titleFrom']; queryResults?: Record<string, unknown>; children: ReactNode }) {
    const scope = useRenderBindingScope();
    const results = binding && queryResults && Object.hasOwn(queryResults, binding.data) ? queryResults : scope.queryResults;
    return <ScreenTitleContext.Provider value={loadedScreenTitle(binding, results)}>{children}</ScreenTitleContext.Provider>;
}

function PlacedScreenTitleScope({ binding, heading, queryResults, children }: { binding?: Screen['titleFrom']; heading?: string; queryResults?: Record<string, unknown>; children: ReactNode }) {
    // Read the host's results, not the primary screen's inherited render scope.
    const title = heading === undefined ? undefined : loadedScreenTitle(binding, queryResults);
    return <ScreenTitleContext.Provider value={title}>
        <ScreenTitleHeadingContext.Provider value={heading}>{children}</ScreenTitleHeadingContext.Provider>
    </ScreenTitleContext.Provider>;
}

function loadedScreenTitle(binding: Screen['titleFrom'], queryResults: Record<string, unknown> | undefined): string | undefined {
    if (!binding || !queryResults || !Object.hasOwn(queryResults, binding.data)) return undefined;
    const result = queryResults[binding.data];
    // Preview sample data stores even a single item's query result as rows.
    const item = Array.isArray(result) ? result[0] : result;
    const value = resolveBindingExpression({ kind: BindingSourceKind.DataContext, path: binding.property }, { dataContext: item });
    if (typeof value === 'string') return value.trim() === '' ? undefined : value;
    return typeof value === 'number' || typeof value === 'boolean' ? String(value) : undefined;
}

/** The page around an own root template: the design system's `Shell` ground in the colour scheme the shell is configured with (the stylesheet falls back to a dark ground when the scheme is dark and the design system has no `Shell`). */
function RootCanvas({ children }: { children: ReactNode }) {
    const { config } = useLayoutConfig();
    return <div className='scene-root-canvas' data-scene-color-scheme={config.colorScheme}>{children}</div>;
}

/** Calls what a host draws as part of this component, so a hook it uses runs under the providers the host put in scope. */
function Drawn({ children }: { children(): ReactNode }) {
    return <>{children()}</>;
}
