// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { render, screen, within } from '@testing-library/react';
import type { SampleDataPack, Screen } from '@cratis/scene.model';
import { ScenePreviewHost } from '../ScenePreviewHost';
import { element, navigation, ordersApplication, registry, structure, withPrime } from './given';

describe('when previewing a title from screen data', () => {
    it.each([
        { result: { customer: { name: 'Fjordline AS' } }, title: 'Fjordline AS' },
        { result: undefined, title: 'Orders' },
        { result: { customer: {} }, title: 'Orders' },
        { result: { customer: { name: '' } }, title: 'Orders' },
    ])('should use "$title" in both the heading and the current breadcrumb for $result', ({ result, title }) => {
        const application = ordersApplication();
        const orders: Screen = {
            ...application.screens.find(candidate => candidate.name === 'sales.orders')!,
            titleFrom: { data: 'FindOrder', property: 'customer.name' },
            slotContent: { content: [
                element('order-title', 'core:title', { text: 'Orders' }),
                element('order-data', 'core:data', { typeName: 'Order', query: 'FindOrder', isCollection: false }),
            ] },
        };
        application.screens = application.screens.map(candidate => candidate.name === orders.name ? orders : candidate);
        const pack: SampleDataPack = {
            id: 'nordic-smb', title: 'Orders', owner: 'own', locale: 'en-GB',
            sets: result === undefined ? [] : [{ shape: 'Order', rows: [result] }],
        };

        render(withPrime(<ScenePreviewHost document={application} target={{ module: 'sales' }}
            structure={structure} navigation={navigation} registry={registry} sampleData={{ packs: [pack] }} />));

        expect(screen.getByRole('heading').textContent).toBe(title);
        expect(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(title)).toBeTruthy();
    });
});
