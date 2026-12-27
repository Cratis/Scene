// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ReactNode, createContext, useContext } from 'react';
import { BindingScope } from '@cratis/scene.engine';
import { DestinationReference } from '@cratis/scene.model';
import { DestinationResolution } from './DestinationResolution';
import { DialogResult } from './DialogResult';

export interface SceneNavigationContextValue {
    /** The screen the last navigation opened. */
    currentScreen: string;

    /** The screen in the primary region. */
    primaryScreen: string;

    /** Which screen each nested slot shows, by slot name. */
    slots: Record<string, string>;
    currentUrl?: string;
    currentSlot?: string;
    currentDialog?: string;

    /** The parameters the open dialog was opened with - a slice dialog carries its slice, command and title. */
    currentDialogParameters?: Record<string, string>;

    /** The route parameters of the current entry - from the destination that opened it, or the deep link. */
    currentParameters: Record<string, string>;

    /**
     * The route parameters of the screen in the primary region, which opening or closing a screen in a nested slot leaves as
     * they are. `SceneNavigationHost` always supplies them; absent, a host has only `currentParameters`.
     */
    primaryParameters?: Record<string, string>;

    /**
     * The route parameters each nested slot's screen was opened with, by slot name. A slot without an entry shows a screen
     * whose parameters are not known, such as one placed only because another screen opened inside it.
     */
    slotParameters?: Record<string, Record<string, string>>;

    /** What the last dialog returned when it closed. */
    dialogResult?: DialogResult;

    /** A deep link that matched no route; the host fell back to its initial screen. */
    unresolvedUrl?: string;
    bindingScope: BindingScope;
    navigate(destination: DestinationReference): DestinationResolution;

    /** Closes the open dialog, returning to the entry that opened it, and records its result. */
    closeDialog(result?: unknown): void;

    /**
     * Closes the screen shown in a slot the shell declares (a side pane), keeping the primary screen, its parameters and its address: one history entry, so back
     * reopens it. A slot that shows nothing is left as it is.
     */
    closeSlot(name: string): void;

    /** Goes back one history entry. */
    back(): void;
}

const Context = createContext<SceneNavigationContextValue | undefined>(undefined);

/** The navigation context itself, for components that render outside a host as well as inside one. */
export const SceneNavigationContextInternal = Context;

export interface SceneNavigationProviderProps {
    value: SceneNavigationContextValue;
    children: ReactNode;
}

export function SceneNavigationProvider({ value, children }: SceneNavigationProviderProps) {
    return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useSceneNavigation(): SceneNavigationContextValue {
    const context = useContext(Context);
    if (!context) throw new Error('No Scene navigation context is available.');
    return context;
}

/** The navigation context of the enclosing host, or undefined outside one - for a control that also works on its own. */
export function useOptionalSceneNavigation(): SceneNavigationContextValue | undefined {
    return useContext(Context);
}
