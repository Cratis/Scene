// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import type { SceneDocument } from '@cratis/scene.model';
import { createExternalComponent } from '../../Document/createExternalComponent';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { SceneDocumentProblem } from '../../Document/readSceneDocument';
import { openSubject } from '../openSubject';

const documentOf = (): SceneDocument => ({
    ...createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root')),
    dialogTemplates: [{ name: 'Confirm', slots: [{ name: 'header' }, { name: 'body' }, { name: 'actions' }], content: { body: [createExternalComponent('question', 'Question', 'core:text', { text: 'Sure?' })] } }],
});

describe('when opening a dialog template', () => {
    const document = documentOf();
    const result = openSubject({ document, authoringTemplate: 'Confirm' });

    it('should open it', () => result.opened.should.be.true);
    it('should use the document as it is', () => (result.opened && result.subject.document === document).should.be.true);
});

describe('when opening a template the document does not hold', () => {
    const result = openSubject({ document: documentOf(), authoringTemplate: 'Missing' });

    it('should report a missing template', () => (result.opened ? undefined : result.problem)!.should.equal(SceneDocumentProblem.MissingTemplate));
});
