// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import type { Outlet, SceneElement, Slot } from '@cratis/scene.model';

export type SlotNameProblem = 'empty' | 'duplicate' | 'reserved';
export type OutletNameProblem = 'empty' | 'duplicate';

// What happened to one slot of a template, so what refers to the slot by name can follow it.
export type SlotChange = { kind: 'renamed'; from: string; to: string } | { kind: 'removed'; name: string };

// Why a slot may not have this name: it is empty, another slot has it, or it is the name of the slot a screen fills (which only that slot may hold).
export function slotNameProblem(slots: readonly Slot[], index: number, name: string, primarySlot: string): SlotNameProblem | undefined {
    if (name.trim() === '') return 'empty';
    if (slots.some((slot, slotIndex) => slotIndex !== index && slot.name === name)) return 'duplicate';
    if (name === primarySlot && slots[index]?.name !== primarySlot) return 'reserved';
    return undefined;
}

export function outletNameProblem(outlets: readonly Outlet[], index: number, name: string): OutletNameProblem | undefined {
    if (name.trim() === '') return 'empty';
    if (outlets.some((outlet, outletIndex) => outletIndex !== index && outlet.name === name)) return 'duplicate';
    return undefined;
}

// Carries what a template says about a slot to the slot's new name, or clears it when the slot is gone: the content placed in it and the outlets that own it.
export function withSlotChange<T extends { content?: Record<string, SceneElement[]>; outlets?: Outlet[] }>(template: T, change?: SlotChange): T {
    if (!change) return template;
    const name = change.kind === 'renamed' ? change.from : change.name;
    const result = { ...template };

    if (template.content && name in template.content) {
        result.content = Object.fromEntries(Object.entries(template.content).flatMap(([key, elements]): [string, SceneElement[]][] => {
            if (key !== name) return [[key, elements]];
            return change.kind === 'renamed' ? [[change.to, elements]] : [];
        }));
    }

    if (template.outlets?.some(outlet => outlet.slot === name)) {
        result.outlets = template.outlets.map(outlet => {
            if (outlet.slot !== name) return outlet;
            if (change.kind === 'renamed') return { ...outlet, slot: change.to };
            const { slot: _, ...rest } = outlet;
            return rest;
        });
    }
    return result;
}
