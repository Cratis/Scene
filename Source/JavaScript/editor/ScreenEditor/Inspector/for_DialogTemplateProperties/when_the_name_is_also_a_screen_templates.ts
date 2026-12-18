// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createDialogTemplateDocument } from '../../Document/studioScreen';
import { defaultScreenEditorStrings } from '../../Defaults/defaultScreenEditorStrings';
import type { ScreenEditorController } from '../../Host/ScreenEditorController';
import { DialogTemplateProperties } from '../DialogTemplateProperties';

const document = { ...createDialogTemplateDocument('Confirm'), screenTemplates: [{ name: 'Confirm', slots: [{ name: 'content' }] }] };
const controller = { document } as unknown as ScreenEditorController;

describe('when a dialog template shares its name with a screen template', () => {
    const rendered = DialogTemplateProperties({ controller, strings: defaultScreenEditorStrings, disabled: false, template: 'Confirm' });

    it('should show nothing, since the screen template wins the name', () => (rendered === null).should.be.true);
});

describe('when the strings a host supplies lack the dialog template labels', () => {
    const properties = { ...defaultScreenEditorStrings.properties, dialogTemplates: { ...defaultScreenEditorStrings.properties.dialogTemplates, authoringLabel: undefined, displayNameField: undefined } };
    const rendered = DialogTemplateProperties({
        controller: { document: createDialogTemplateDocument('Confirm') } as unknown as ScreenEditorController,
        strings: { ...defaultScreenEditorStrings, properties },
        disabled: false,
        template: 'Confirm',
    });

    it('should still render', () => (rendered !== null).should.be.true);
});
