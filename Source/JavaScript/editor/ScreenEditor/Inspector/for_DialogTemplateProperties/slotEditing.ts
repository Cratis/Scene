// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import React, { type ReactElement, type ReactNode } from 'react';
import { OutletKind, type DialogTemplate, type SceneDocument, type SceneElement } from '@cratis/scene.model';
import { createDialogTemplateDocument } from '../../Document/studioScreen';
import { defaultScreenEditorStrings } from '../../Defaults/defaultScreenEditorStrings';
import type { ScreenEditorController } from '../../Host/ScreenEditorController';
import { DialogTemplateProperties } from '../DialogTemplateProperties';
import { SlotListEditor } from '../SlotListEditor';

type Tree = ReactElement<{ children?: ReactNode; onBlur?: unknown; type?: string }>;

const element = { id: 'e1' } as unknown as SceneElement;
const dialogTemplate = (slots: string[]): DialogTemplate => ({
    name: 'Confirm',
    slots: slots.map(name => ({ name })),
    behaviors: [],
    content: Object.fromEntries(slots.map(name => [name, [element]])),
    outlets: [{ name: 'tabs', kind: OutletKind.Tabs, defaults: [], slot: slots[0] }],
} as DialogTemplate);

function find(node: ReactNode, match: (candidate: Tree) => boolean): Tree | undefined {
    if (!React.isValidElement(node)) return undefined;
    const tree = node as Tree;
    if (match(tree)) return tree;
    const children = tree.props.children;
    for (const child of Array.isArray(children) ? (children.flat(Infinity) as ReactNode[]) : [children]) {
        const found = find(child, match);
        if (found) return found;
    }
    return undefined;
}

export const setup = (slots: string[]) => {
    const held = { document: { ...createDialogTemplateDocument('Confirm'), dialogTemplates: [dialogTemplate(slots)] } as SceneDocument };
    const controller = {
        get document() { return held.document; },
        changeDocument: (change: (document: SceneDocument) => SceneDocument) => { held.document = change(held.document); return { applied: true }; },
        setDialogTemplates: (dialogTemplates: DialogTemplate[]) => { held.document = { ...held.document, dialogTemplates }; },
    } as unknown as ScreenEditorController;
    return { held, controller };
};

const slotSection = (controller: ScreenEditorController) => {
    const root = DialogTemplateProperties({ controller, strings: defaultScreenEditorStrings, disabled: false, template: 'Confirm' }) as Tree;
    const editor = find(root, candidate => candidate.type === SlotListEditor)!;
    return SlotListEditor(editor.props as unknown as Parameters<typeof SlotListEditor>[0]) as Tree;
};

const fieldsets = (section: Tree) => (section.props.children as ReactNode[]).flat(Infinity).filter(child => React.isValidElement(child) && child.type === 'fieldset') as Tree[];
const nameInputOf = (fieldset: Tree) => find(fieldset, candidate => candidate.type === 'input' && candidate.props.type === undefined)!;

// Leaves the name field of the slot at the index with the given text.
export const leaveSlotName = (controller: ScreenEditorController, index: number, value: string) => {
    const field = { value, setCustomValidity: () => { /* not needed */ } };
    (nameInputOf(fieldsets(slotSection(controller))[index]).props.onBlur as (event: { target: typeof field }) => void)({ target: field });
    return field;
};

export const removeSlot = (controller: ScreenEditorController, index: number) => {
    const button = find(fieldsets(slotSection(controller))[index], candidate => candidate.type === 'button' && candidate.props.children === defaultScreenEditorStrings.properties.slots.remove)!;
    (button.props as unknown as { onClick: () => void }).onClick();
};
