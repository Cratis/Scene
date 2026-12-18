// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { EditingScopeKind } from '@cratis/scene.model';
import { createScreenDocument, templateKindOf } from '../../Document/studioScreen';
import { createPanel } from '../../Document/createPanel';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { composeEditorScreen } from '../../Templates/composeEditorScreen';
import { openSubject } from '../openSubject';

describe('when opening a new dialog template', () => {
    const result = openSubject({ authoringTemplate: 'Confirm', authoringKind: 'dialogTemplate' });
    const document = result.opened ? result.subject.document : undefined;

    it('should open it', () => result.opened.should.be.true);
    it('should hold one dialog template of that name with a content slot', () => document!.dialogTemplates.should.deep.equal([{ name: 'Confirm', slots: [{ name: 'content' }], behaviors: [] }]));
    it('should hold no screen template', () => document!.screenTemplates.should.be.empty);
    it('should be a dialog template to the editor', () => templateKindOf(document!, 'Confirm')!.should.equal(EditingScopeKind.DialogTemplate));
    it('should draw its content slot as a section to drop into', () => composeEditorScreen(document!, 'Confirm').entry!.should.be.a('string'));
});

describe('when opening a new template without saying what kind', () => {
    const result = openSubject({ authoringTemplate: 'Layout' });
    const document = result.opened ? result.subject.document : undefined;

    it('should hold a screen template', () => document!.screenTemplates.map(template => template.name).should.deep.equal(['Layout']));
    it('should hold no dialog template', () => document!.dialogTemplates.should.be.empty);
});

describe('when opening a stored document and the subject says a dialog template', () => {
    const stored = createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root'));
    const result = openSubject({ document: { ...stored, screenTemplates: [{ name: 'Layout', slots: [{ name: 'content' }] }] }, authoringTemplate: 'Layout', authoringKind: 'dialogTemplate' });

    it('should let what is stored decide', () => (result.opened && result.subject.document.screenTemplates[0].name === 'Layout').should.be.true);
    it('should add no dialog template', () => (result.opened && result.subject.document.dialogTemplates.length === 0).should.be.true);
});
