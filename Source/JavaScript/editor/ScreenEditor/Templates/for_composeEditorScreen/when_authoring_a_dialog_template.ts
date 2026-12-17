// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { EditingScopeKind, OutletKind, SceneEditKind, type DialogTemplate, type SceneDocument } from '@cratis/scene.model';
import { corePackage } from '@cratis/scene.react';
import { cratisComponentsPackage } from '@cratis/scene.components';
import { createExternalComponent } from '../../Document/createExternalComponent';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument, editingScope } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { Ownership } from '../../Structure/Ownership';
import { createScreenEditorRuntime } from '../../Runtime/screenEditorRuntime';
import { applyToSession, openSession } from '../../Session/EditSession';
import { everyElementId } from '../../Selection/sceneTree';
import { toInsertNodeEdit } from '../../Selection/toSceneEdits';
import { composeEditorScreen } from '../composeEditorScreen';
import { dialogActionsChromeId } from '../dialogActionsChrome';
import { isSectionIn, slotSectionId } from '../slotSections';
import { resolveOwnership } from '../templateProvenance';

const runtime = createScreenEditorRuntime([corePackage, cratisComponentsPackage], { name: 'test', packages: [] } as never);

const confirm = (): DialogTemplate => ({
    name: 'Confirm',
    slots: [{ name: 'header' }, { name: 'body' }, { name: 'actions' }],
    content: { body: [createExternalComponent('question', 'Question', 'core:text', { text: 'Sure?' })] },
});

const documentOf = (dialog: DialogTemplate): SceneDocument => ({
    ...createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root')),
    dialogTemplates: [dialog],
});

const context = { catalog: runtime.catalog, scope: editingScope('Confirm', true, EditingScopeKind.DialogTemplate) };
const idsOf = (elements: unknown[] | undefined) => (elements ?? []).map(element => (element as { id: string }).id);

describe('when authoring a dialog template', () => {
    const document = documentOf(confirm());
    const composition = composeEditorScreen(document, 'Confirm');
    const ids = everyElementId(composition.roots);

    it('should draw each slot of the dialog as a section', () => ids.filter(id => isSectionIn(composition.roots, id)).should.deep.equal(['header', 'body', 'actions'].map(slotSectionId)));
    it('should draw what the dialog puts in a slot', () => ids.should.include('question'));
    it('should not draw the content of the screen', () => ids.should.not.include('root'));
    it('should let the author edit what the dialog puts in a slot', () => resolveOwnership(document, composition.roots, context)('question').should.equal(Ownership.Local));
});

describe('when authoring a dialog template that has only a content slot', () => {
    const composition = composeEditorScreen(documentOf({ name: 'Confirm', slots: [{ name: 'content' }] }), 'Confirm');

    it('should draw the content slot as a section to drop into', () => composition.entry!.should.equal(slotSectionId('content')));
});

describe('when authoring a dialog template that has an outlet of actions', () => {
    const composition = composeEditorScreen(documentOf({ ...confirm(), outlets: [{ name: 'actions', kind: OutletKind.Actions, defaults: [] }] }), 'Confirm');
    const row = composition.chrome[0] as unknown as { componentName: string; properties: { name: string; kind: string } };

    it('should draw the row after the slots', () => composition.roots[composition.roots.length - 1].id.should.equal(dialogActionsChromeId));
    it('should draw it as the outlet of actions', () => [row.componentName, row.properties.name, row.properties.kind].should.deep.equal(['core:outletItems', 'actions', 'actions']));
    it('should not count it as the template\'s own', () => composition.own.some(element => element.id === dialogActionsChromeId).should.be.false);
});

describe('when authoring a dialog template that declares no outlet of actions', () => {
    const composition = composeEditorScreen(documentOf(confirm()), 'Confirm');

    it('should still draw the standard row, as the dialog offers it', () => composition.chrome.map(element => element.id).should.deep.equal([dialogActionsChromeId]));
});

describe('when dropping a component into a slot of a dialog template', () => {
    const document = documentOf(confirm());
    const edit = toInsertNodeEdit(slotSectionId('header'), 1, createExternalComponent('title', 'Title', 'core:text', { text: 'Hi' }), 'Confirm', EditingScopeKind.DialogTemplate);
    const outcome = applyToSession(openSession(document), edit, context, 'Add');

    it('should target the slot of the dialog template', () => edit.target.should.equal('dialogTemplate:Confirm#slot:header'));
    it('should say the edit is an insert', () => edit.kind.should.equal(SceneEditKind.InsertNode));
    it('should put the component into that slot', () => idsOf(outcome.document.dialogTemplates[0].content?.header).should.deep.equal(['title']));
    it('should leave the other slots as they were', () => idsOf(outcome.document.dialogTemplates[0].content?.body).should.deep.equal(['question']));
    it('should leave the screen as it was', () => outcome.document.screens.should.deep.equal(document.screens));
});
