// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { DialogPresentation, dialogTemplateFrameOf } from '../dialogPresentation';

const base = createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root'));
const documentOf = (displayName?: string) => ({ ...base, dialogTemplates: [{ name: 'Confirm', slots: [], ...(displayName ? { displayName } : {}) }] });

describe('when framing a dialog template', () => {
    it('should frame it as a dialog titled by its display name', () => dialogTemplateFrameOf(documentOf('Are you sure'), 'Confirm')!.should.deep.equal({ presentation: DialogPresentation.Dialog, template: 'Confirm', title: 'Are you sure' }));
    it('should title it by its name when it has no display name', () => dialogTemplateFrameOf(documentOf(), 'Confirm')!.title!.should.equal('Confirm'));
    it('should draw no frame for a template the document does not hold', () => (dialogTemplateFrameOf(documentOf(), 'Other') === undefined).should.be.true);
});

describe('when framing a dialog template and it is shown as a drawer', () => {
    const frame = dialogTemplateFrameOf(documentOf('Are you sure'), 'Confirm', DialogPresentation.Drawer)!;

    it('should frame it as a drawer', () => frame.presentation.should.equal(DialogPresentation.Drawer));
    it('should still be titled by its display name', () => frame.title!.should.equal('Are you sure'));
});
