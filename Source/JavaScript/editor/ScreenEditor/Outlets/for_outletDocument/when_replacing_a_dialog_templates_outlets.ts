// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletKind, type Outlet, type SceneDocument } from '@cratis/scene.model';
import { createDialogTemplateDocument } from '../../Document/studioScreen';
import { withTemplateOutlets } from '../outletDocument';

const toolbar: Outlet = { name: 'toolbar', kind: OutletKind.Actions, defaults: [] };
const documentOf = (): SceneDocument => ({
    ...createDialogTemplateDocument('Confirm'),
    screenTemplates: [{ name: 'Page', slots: [{ name: 'content' }], outlets: [{ name: 'actions', kind: OutletKind.Actions, defaults: [] }] }],
});

describe('when replacing a dialog templates outlets', () => {
    const document = documentOf();
    const result = withTemplateOutlets(document, 'Confirm', [toolbar]);

    it('should give the dialog template the outlets', () => result.dialogTemplates[0].outlets!.should.deep.equal([toolbar]));
    it('should leave the screen templates as they were', () => result.screenTemplates.should.deep.equal(document.screenTemplates));
    it('should keep the rest of the dialog template', () => result.dialogTemplates[0].should.deep.include({ name: 'Confirm', slots: [{ name: 'content' }] }));
});

describe('when removing every outlet of a dialog template', () => {
    const result = withTemplateOutlets(withTemplateOutlets(documentOf(), 'Confirm', [toolbar]), 'Confirm', []);

    it('should leave the dialog template with none', () => (result.dialogTemplates[0].outlets === undefined).should.be.true);
});

describe('when replacing the outlets of a name that a screen template and a dialog template both hold', () => {
    const document: SceneDocument = { ...documentOf(), dialogTemplates: [{ name: 'Page', slots: [{ name: 'content' }], behaviors: [] }] };
    const result = withTemplateOutlets(document, 'Page', [toolbar]);

    it('should give the screen template the outlets', () => result.screenTemplates[0].outlets!.should.deep.equal([toolbar]));
    it('should leave the dialog template alone', () => result.dialogTemplates.should.deep.equal(document.dialogTemplates));
});
