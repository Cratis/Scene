// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach } from 'vitest';
import { NavigationModel, NavigationRegionKind, OutletItemKind, OutletKind } from '@cratis/scene.model';
import { NavigationApplication, screensOf } from './given/navigation_application';
import { structure } from './given/support_application';

const navigation: NavigationModel = {
    application: {
        outlets: [{
            name: NavigationRegionKind.Sidebar,
            kind: OutletKind.Navigation,
            defaults: [{
                kind: OutletItemKind.Navigation,
                id: 'create-order',
                title: 'Create order',
                target: { module: 'sales', feature: 'orders', screen: 'CreateOrder' },
            }],
        }],
    },
    modules: [],
};

const screens = screensOf(structure);
screens.CreateOrder = { ...screens['sales.orders'], id: 'CreateOrder' };

describe('when a navigation item names a screen within a feature', () => {
    afterEach(cleanup);

    beforeEach(() => {
        render(<NavigationApplication structure={structure} navigation={navigation} screens={screens} initialScreen='sales.orders'
            regions={[{ region: NavigationRegionKind.Sidebar, application: true }]} />);
        fireEvent.click(screen.getByRole('link', { name: 'Create order' }));
    });

    it('should open the named screen instead of the feature default', () => screen.getByRole('main').textContent!.should.equal('CreateOrder'));
});
