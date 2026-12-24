// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ScreenTemplate } from '@cratis/scene.model';
import { screenContent } from '../composeApplication';
import { element, ordersApplication } from '../for_ScenePreviewHost/given';

const template: ScreenTemplate = { name: 'OrderPage', fitsSlot: 'content', slots: [{ name: 'content' }], content: {} };

describe('when composing a loaded title without a declared one', () => {
    it.each([
        { state: 'can be resolved', screenTemplates: [template] },
        { state: 'cannot be resolved', screenTemplates: [] },
    ])('should name only the first heading when the template $state', ({ screenTemplates }) => {
        const application = { ...ordersApplication(), screenTemplates };
        const section = { ...element('section', 'test:page'), children: [element('first', 'core:title', { text: 'Order' }), element('second', 'core:title', { text: 'Lines' })] };
        const screen = {
            ...application.screens[1],
            title: undefined,
            titleFrom: { data: 'FindOrder', property: 'customer.name' },
            screenTemplate: template.name,
            slotContent: { content: [section] },
        };

        screenContent(application, screen).heading!.should.equal('first');
    });
});
