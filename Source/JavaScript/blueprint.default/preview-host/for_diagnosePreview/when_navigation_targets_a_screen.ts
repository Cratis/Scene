// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletItemKind, ScreenFit, type Screen } from '@cratis/scene.model';
import { diagnosePreview } from '../diagnosePreview';
import { navigation, ordersApplication, structure } from '../for_ScenePreviewHost/given';

const inOrders = (name: string, fits?: ScreenFit[]): Screen =>
    ({ name, layout: 'AppShell', path: ['sales', 'orders'], slotContent: {}, forms: [], contributions: [], ...(fits ? { fits } : {}) });

const cases = [
    { name: 'that does not exist', screen: 'Ghost', screens: [] as Screen[] },
    { name: 'that only fits a dialog', screen: 'OrderDialog', screens: [inOrders('OrderDialog', [ScreenFit.Dialog])] },
    { name: 'that is ambiguous', screen: 'Twin', screens: [inOrders('Twin'), inOrders('Twin')] },
];

describe('when navigation targets a screen', () => {
    for (const { name, screen, screens } of cases) {
        describe(`${name}`, () => {
            const document = ordersApplication();
            document.screens = [...document.screens, ...screens];
            const withScreen = structuredClone(navigation);
            withScreen.modules[0].refinements![0].items!.push({ kind: OutletItemKind.Navigation, id: 'opens', title: 'Opens', target: { module: 'sales', feature: 'orders', screen } });
            const { problems } = diagnosePreview({ document, structure, navigation: withScreen, target: { module: 'sales' } });

            it('should report a warning on the item', () => problems
                .filter(problem => problem.code === 'navigationInvalid')
                .map(problem => [problem.severity, problem.nodeId])
                .should.deep.equal([['warning', 'sales:sidebar:opens']]));
        });
    }

    describe('that fits a page', () => {
        const document = ordersApplication();
        document.screens = [...document.screens, inOrders('OrderPage', [ScreenFit.Page])];
        const withScreen = structuredClone(navigation);
        withScreen.modules[0].refinements![0].items!.push({ kind: OutletItemKind.Navigation, id: 'opens', title: 'Opens', target: { module: 'sales', feature: 'orders', screen: 'OrderPage' } });
        const { problems } = diagnosePreview({ document, structure, navigation: withScreen, target: { module: 'sales' } });

        it('should report nothing on the navigation', () => problems.filter(problem => problem.code === 'navigationInvalid').should.deep.equal([]));
    });
});
