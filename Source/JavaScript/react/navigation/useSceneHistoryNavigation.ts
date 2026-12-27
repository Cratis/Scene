// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BindingScope } from '@cratis/scene.engine';
import { DestinationKind, DestinationReference } from '@cratis/scene.model';
import { DialogResult } from './DialogResult';
import { matchSceneRoute } from './matchSceneRoute';
import { placeInSlot, reachableSlots } from './placeInSlot';
import { placedParametersOf, placeParameters } from './placeParameters';
import { resolveDestination } from './resolveDestination';
import { SceneHistory } from './SceneHistory';
import { SceneNavigationContextValue } from './SceneNavigationContext';
import { SceneNavigationState } from './SceneNavigationState';
import { SceneRoute } from './SceneRoute';

/**
 * Keeps a navigation host's state in a {@link SceneHistory}: every navigation and every dialog is an entry,
 * so back and forward step through them, a refresh restores the stored entry, and a deep link is matched
 * against the route table. Closing a dialog goes back to the entry that opened it.
 */
export function useSceneHistoryNavigation(
    history: SceneHistory,
    routes: SceneRoute[],
    initialScreen: string,
    bindingScope: BindingScope,
    slotOwners: Record<string, string> = {},
    destinations: DestinationReference[] = [],
): SceneNavigationContextValue {
    const fromLocation = useCallback((url: string | undefined): SceneNavigationState | undefined => {
        const match = url ? matchSceneRoute(url, routes) : undefined;
        if (!match) return undefined;
        const start: SceneNavigationState = { screen: initialScreen, parameters: {} };
        const placement = placeInSlot(start, match.route.screen, match.route.slot, slotOwners, destinations);
        return placeParameters(start, { screen: match.route.screen, url, slot: match.route.slot, parameters: match.parameters, ...placement });
    }, [destinations, initialScreen, slotOwners, routes]);
    const fallback = useMemo<SceneNavigationState>(() => ({ screen: initialScreen, url: initialScreen, parameters: {} }), [initialScreen]);

    const [unresolvedUrl] = useState(() => {
        const url = history.location();
        return !history.state() && url && !fromLocation(url) ? url : undefined;
    });
    const [state, setState] = useState<SceneNavigationState>(() => history.state() ?? fromLocation(history.location()) ?? fallback);
    const [dialogResult, setDialogResult] = useState<DialogResult>();

    // Back and forward restore the stored entry, or match a URL the host never wrote against the current routes.
    const restore = useRef((url: string | undefined, stored: SceneNavigationState | undefined) => stored ?? fromLocation(url) ?? fallback);
    restore.current = (url, stored) => stored ?? fromLocation(url) ?? fallback;
    // The latest entry, which a second navigation in the same event handler has to build on before anything renders again.
    const latest = useRef(state);
    const show = useCallback((next: SceneNavigationState) => {
        latest.current = next;
        setState(next);
    }, []);
    const initialState = useRef(state);

    // The current entry is written once, when a history is attached; later entries are written by navigate.
    useEffect(() => {
        history.replace(initialState.current);
        return history.listen((url, stored) => show(restore.current(url, stored)));
    }, [history, show]);

    const go = useCallback((next: SceneNavigationState) => {
        history.push(next);
        show(next);
    }, [history, show]);

    const navigate = useCallback((destination: DestinationReference) => {
        const state = latest.current;
        const resolution = resolveDestination(destination, bindingScope);
        if (resolution.kind === DestinationKind.Dialog) {
            if (resolution.dialog) go({ ...state, dialog: resolution.dialog, dialogParameters: resolution.parameters });
        } else if (resolution.kind !== DestinationKind.External) {
            const screen = destination.screen ?? destination.slice ?? state.screen;
            const placement = placeInSlot(state, screen, resolution.slot, slotOwners, destinations);
            go(placeParameters(state, { screen, url: resolution.url, slot: resolution.slot, parameters: resolution.parameters, ...placement }));
        }

        return resolution;
    }, [bindingScope, destinations, go, slotOwners]);

    const closeDialog = useCallback((result?: unknown) => {
        if (!state.dialog) return;
        setDialogResult({ dialog: state.dialog, result });
        history.back();
    }, [history, state.dialog]);

    const closeSlot = useCallback((name: string) => {
        const state = latest.current;
        if (state.slots?.[name] === undefined) return;
        const { [name]: _closed, ...remaining } = state.slots;
        const primary = state.primary ?? state.screen;
        // Screens that were open inside the closed one leave the page with it.
        const slots = reachableSlots(primary, remaining, slotOwners);
        // A route with parameters is no address without their values, which only the entry that opened the screen has.
        const own = routes.find(route => route.screen === primary && route.slot === undefined && !route.route.includes('{'));
        const { primaryParameters, primaryUrl } = placedParametersOf(state);
        // An entry stored by an earlier version can hold the route itself as the address of the page.
        const isTemplate = routes.some(({ route }) => route === primaryUrl && route.includes('{'));
        const url = (isTemplate ? undefined : primaryUrl) ?? own?.route ?? primary;
        go(placeParameters(state, { screen: primary, primary, slots, url, parameters: primaryParameters }));
    }, [go, routes, slotOwners]);

    const placed = useMemo(() => placedParametersOf(state), [state]);

    return useMemo(() => ({
        currentScreen: state.screen,
        primaryScreen: state.primary ?? state.screen,
        slots: state.slots ?? {},
        currentUrl: state.url,
        currentSlot: state.slot,
        currentDialog: state.dialog,
        currentDialogParameters: state.dialogParameters,
        currentParameters: state.parameters,
        primaryParameters: placed.primaryParameters,
        slotParameters: placed.slotParameters,
        dialogResult,
        unresolvedUrl,
        bindingScope,
        navigate,
        closeDialog,
        closeSlot,
        back: () => history.back(),
    }), [bindingScope, closeDialog, closeSlot, dialogResult, history, navigate, placed, state, unresolvedUrl]);
}
