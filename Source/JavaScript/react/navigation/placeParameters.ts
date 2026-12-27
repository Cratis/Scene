// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { SceneNavigationState } from './SceneNavigationState';

/** A URL whose path still has a route placeholder. A brace in the query string is a value. */
const unfilledPath = /^[^?]*\{[^{}/?]+\}/;

/** Whose parameters are whose on a page: those of the primary region with its URL, and those of each nested slot. */
export type PlacedParameters = Required<Pick<SceneNavigationState, 'primaryParameters' | 'slotParameters'>> & Pick<SceneNavigationState, 'primaryUrl'>;

/**
 * Reads whose parameters are whose from an entry. An entry stored before they were kept apart has one set only: it
 * belongs to the screen that entry opened, and nothing is known about the other screens on the page. Each field an entry
 * does have is used as it is.
 */
export function placedParametersOf(state: SceneNavigationState): PlacedParameters {
    const inSlot = openedInSlot(state);
    const primaryUrl = state.primaryUrl ?? (inSlot ? undefined : state.url);
    return {
        primaryParameters: state.primaryParameters ?? (inSlot ? {} : state.parameters),
        // Closing a slot used to store the route itself, which is no address while its placeholders are unfilled.
        primaryUrl: primaryUrl && unfilledPath.test(primaryUrl) ? undefined : primaryUrl,
        slotParameters: state.slotParameters ?? (inSlot ? { [state.slot!]: state.parameters } : {}),
    };
}

/**
 * Gives the parameters of the entry `next` to the screen it opened. A screen opened in a nested slot leaves the primary
 * region the parameters and URL it had, as long as that region keeps its screen; a slot that keeps its screen keeps its own.
 */
export function placeParameters(current: SceneNavigationState, next: SceneNavigationState): SceneNavigationState {
    const before = placedParametersOf(current);
    const slotParameters = keptSlotParameters(before.slotParameters, current.slots, next.slots);
    if (!openedInSlot(next)) {
        return { ...next, primaryParameters: next.parameters, primaryUrl: next.url, slotParameters };
    }

    const primaryStays = (next.primary ?? next.screen) === (current.primary ?? current.screen);
    return {
        ...next,
        primaryParameters: primaryStays ? before.primaryParameters : {},
        primaryUrl: primaryStays ? before.primaryUrl : undefined,
        slotParameters: { ...slotParameters, [next.slot!]: next.parameters },
    };
}

/** Whether the entry opened its screen in a nested slot, rather than in the primary region. */
function openedInSlot({ screen, slot, slots }: SceneNavigationState): boolean {
    return slot !== undefined && slots?.[slot] === screen;
}

function keptSlotParameters(parameters: Record<string, Record<string, string>>, before: Record<string, string> = {}, after: Record<string, string> = {}): Record<string, Record<string, string>> {
    return Object.fromEntries(Object.entries(parameters).filter(([slot]) => after[slot] !== undefined && after[slot] === before[slot]));
}
