// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import React, { type ReactElement, type ReactNode } from 'react';
import { OutletKind, type DialogTemplate, type SceneDocument } from '@cratis/scene.model';
import { createDialogTemplateDocument } from '../../Document/studioScreen';
import { defaultScreenEditorStrings } from '../../Defaults/defaultScreenEditorStrings';
import type { ScreenEditorController } from '../../Host/ScreenEditorController';
import { DialogTemplateProperties } from '../DialogTemplateProperties';
import { SlotListEditor } from '../SlotListEditor';
import { OutletListEditor } from '../OutletListEditor';

type Tree = ReactElement<{ children?: ReactNode; onChange?: unknown }>;

// A controller that holds a document and applies what the inspector writes to it, as the session does.
const controllerOver = (initial: SceneDocument) => {
    const held = { document: initial };
    const controller = {
        get document() { return held.document; },
        changeDocument: (change: (document: SceneDocument) => SceneDocument) => { held.document = change(held.document); return { applied: true }; },
        setDialogTemplates: (dialogTemplates: DialogTemplate[]) => { held.document = { ...held.document, dialogTemplates }; },
    } as unknown as ScreenEditorController;
    return { held, controller };
};

const render = (controller: ScreenEditorController) =>
    DialogTemplateProperties({ controller, strings: defaultScreenEditorStrings, disabled: false, template: 'Confirm' }) as Tree | null;

function find(element: ReactNode, match: (candidate: Tree) => boolean): Tree | undefined {
    if (!React.isValidElement(element)) return undefined;
    const tree = element as Tree;
    if (match(tree)) return tree;
    const children = tree.props.children;
    for (const child of Array.isArray(children) ? (children.flat(Infinity) as ReactNode[]) : [children]) {
        const found = find(child, match);
        if (found) return found;
    }
    return undefined;
}

const change = (element: Tree | undefined, value: unknown) => (element!.props.onChange as (value: unknown) => void)(value);

describe('when editing the display name of a dialog template', () => {
    const { held, controller } = controllerOver(createDialogTemplateDocument('Confirm'));
    change(find(render(controller), candidate => candidate.type === 'input'), { target: { value: 'Confirm action' } });

    it('should put it on the dialog template', () => held.document.dialogTemplates[0].displayName!.should.equal('Confirm action'));
    it('should keep its name', () => held.document.dialogTemplates[0].name.should.equal('Confirm'));
});

describe('when clearing the display name of a dialog template', () => {
    const { held, controller } = controllerOver({ ...createDialogTemplateDocument('Confirm'), dialogTemplates: [{ name: 'Confirm', displayName: 'Confirm action', slots: [{ name: 'content' }], behaviors: [] }] });
    change(find(render(controller), candidate => candidate.type === 'input'), { target: { value: '' } });

    it('should leave it without one', () => (held.document.dialogTemplates[0].displayName === undefined).should.be.true);
});

describe('when editing the slots of a dialog template', () => {
    const { held, controller } = controllerOver(createDialogTemplateDocument('Confirm'));
    change(find(render(controller), candidate => candidate.type === SlotListEditor), [{ name: 'content' }, { name: 'footer' }]);

    it('should put them on the dialog template', () => held.document.dialogTemplates[0].slots.map(slot => slot.name).should.deep.equal(['content', 'footer']));
});

describe('when editing the outlets of a dialog template', () => {
    const { held, controller } = controllerOver(createDialogTemplateDocument('Confirm'));
    change(find(render(controller), candidate => candidate.type === OutletListEditor), [{ name: 'toolbar', kind: OutletKind.Actions, defaults: [] }]);

    it('should put them on the dialog template', () => held.document.dialogTemplates[0].outlets!.map(outlet => outlet.name).should.deep.equal(['toolbar']));
});

describe('when the dialog template is not in the document', () => {
    const { controller } = controllerOver(createDialogTemplateDocument('Other'));

    it('should show nothing', () => (render(controller) === null).should.be.true);
});
