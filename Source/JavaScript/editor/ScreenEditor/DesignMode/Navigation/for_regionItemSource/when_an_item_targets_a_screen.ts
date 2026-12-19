// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { NavigationRegionKind, OutletItemKind, OutletKind, ScreenFit, type NavigationModel, type Screen } from '@cratis/scene.model';
import { regionSource } from '../given/applicationNavigation';

const { Topbar } = NavigationRegionKind;

const inOrders = (name: string, fits?: ScreenFit[]): Screen =>
    ({ name, layout: 'AppShell', path: ['sales', 'orders'], slotContent: {}, forms: [], contributions: [], ...(fits ? { fits } : {}) });

const opening = (screen: string): NavigationModel => ({
    application: { outlets: [{ name: Topbar, kind: OutletKind.Navigation, defaults: [{ kind: OutletItemKind.Navigation, id: 'opens', title: 'Opens', target: { module: 'sales', feature: 'orders', screen } }] }] },
    modules: [],
});

const cases = [
    { name: 'that does not exist', screen: 'Ghost', screens: [inOrders('Other')], code: 'navTargetMissing' },
    { name: 'that only fits a dialog', screen: 'OrderDialog', screens: [inOrders('OrderDialog', [ScreenFit.Dialog])], code: 'navTargetNotPage' },
    { name: 'that is ambiguous', screen: 'Twin', screens: [inOrders('Twin'), inOrders('Twin')], code: 'navTargetAmbiguous' },
];

describe('when an item targets a screen', () => {
    for (const { name, screen, screens, code } of cases) {
        describe(`${name}`, () => {
            const item = regionSource(Topbar, undefined, opening(screen), { screens }).items[0];
            it(`should carry the engine's ${code} finding`, () => item.problems!.map(problem => problem.code).should.deep.equal([code]));
        });
    }

    describe('that fits a page', () => {
        const item = regionSource(Topbar, undefined, opening('OrderPage'), { screens: [inOrders('OrderPage', [ScreenFit.Page])] }).items[0];
        it('should carry no finding', () => (item.problems ?? []).should.deep.equal([]));
    });

    describe('and the screens are not known', () => {
        const item = regionSource(Topbar, undefined, opening('Ghost')).items[0];
        it('should carry no finding', () => (item.problems ?? []).should.deep.equal([]));
    });
});
