// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletKind, type DialogTemplate, type SceneDocument } from '@cratis/scene.model';
import { corePackage } from '@cratis/scene.react';
import { createExternalComponent } from '../../Document/createExternalComponent';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { createScreenEditorRuntime } from '../../Runtime/screenEditorRuntime';
import { everyElementId } from '../../Selection/sceneTree';
import { DialogPresentation } from '../../Templates/dialogPresentation';
import { composeDialogTemplatePlay } from '../composeDialogTemplatePlay';

const runtime = createScreenEditorRuntime([corePackage], { name: 'p', targetPlatform: 'web', packages: ['core'] } as never);
const text = (id: string) => createExternalComponent(id, id, 'core:text', { text: id });

const confirm = (extra: Partial<DialogTemplate> = {}): DialogTemplate => ({
    name: 'Confirm',
    displayName: 'Please confirm',
    slots: [{ name: 'header' }, { name: 'body' }, { name: 'footer' }],
    content: { header: [text('first')], body: [text('second')], footer: [text('third')] },
    ...extra,
});

const documentOf = (dialog: DialogTemplate): SceneDocument => ({
    ...createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root', [text('page-content')])),
    dialogTemplates: [dialog],
});

describe('when composing a dialog template', () => {
    const document = documentOf(confirm());
    const clone = structuredClone(document);
    const composed = composeDialogTemplatePlay(document, runtime.catalog, 'Confirm')!;
    const ids = everyElementId([composed.element]);
    const labelled = everyElementId([composed.element]).filter(id => id.startsWith('template-slot-label:'));

    it('should draw it as a dialog with its title', () => [composed.dialog!.presentation, composed.dialog!.title, composed.dialog!.template].should.deep.equal([DialogPresentation.Dialog, 'Please confirm', 'Confirm']));
    it('should draw the slots content in slot order', () => ids.filter(id => ['first', 'second', 'third'].includes(id)).should.deep.equal(['first', 'second', 'third']));
    it('should not draw the content of the screen', () => ids.should.not.include('page-content'));
    it('should draw no label for the slots', () => labelled.should.be.empty);
    it('should offer the standard actions when the template declares none', () => [composed.outlets!.chain[0].name, composed.outlets!.chain[0].outlets![0].name, composed.outlets!.chain[0].outlets![0].kind].should.deep.equal(['Confirm', 'actions', OutletKind.Actions]));
    it('should leave the document as it was', () => document.should.deep.equal(clone));
});

describe('when composing a dialog template as a drawer', () => {
    it('should draw it as a drawer', () => composeDialogTemplatePlay(documentOf(confirm()), runtime.catalog, 'Confirm', { presentation: DialogPresentation.Drawer })!.dialog!.presentation.should.equal(DialogPresentation.Drawer));
});

describe('when composing a dialog template that declares its own actions', () => {
    const composed = composeDialogTemplatePlay(documentOf(confirm({ outlets: [{ name: 'actions', kind: OutletKind.Navigation, defaults: [] }] })), runtime.catalog, 'Confirm')!;

    it('should offer the outlet it declares', () => composed.outlets!.chain[0].outlets!.map(outlet => outlet.kind).should.deep.equal([OutletKind.Navigation]));
});

describe('when composing a dialog template the document does not hold', () => {
    it('should compose nothing', () => (composeDialogTemplatePlay(documentOf(confirm()), runtime.catalog, 'Missing') === undefined).should.be.true);
});

describe('when a screen template and a dialog template share a name', () => {
    const document: SceneDocument = {
        ...documentOf(confirm()),
        screenTemplates: [{ name: 'Confirm', slots: [{ name: 'content' }], content: { content: [text('from-screen-template')] } }],
    };
    const ids = everyElementId([composeDialogTemplatePlay(document, runtime.catalog, 'Confirm')!.element]);

    it('should draw the content of the dialog template', () => ids.should.include('second'));
    it('should not draw the content of the screen template', () => ids.should.not.include('from-screen-template'));
});
