// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NavigationRegionKind, type NavigationModel, type SampleDataPack } from '@cratis/scene.model';
import { ScenePreviewHost } from '../ScenePreviewHost';
import { element, navigation, ordersApplication, registry, structure, withPrime } from './given';

const navigationWithSideSlot: NavigationModel = {
    ...navigation,
    modules: navigation.modules.map(module => module.module === 'support' ? {
        ...module,
        refinements: module.refinements?.map(refinement => refinement.outlet === NavigationRegionKind.Sidebar ? {
            ...refinement,
            items: refinement.items?.map(item => item.id === 'kb' ? { ...item, slot: 'side' } : item),
        } : refinement),
    } : module),
};

describe('when previewing a title in a placed screen', () => {
    afterEach(cleanup);

    describe.each([
        { bound: true, loaded: true, expected: 'Reset your password' },
        { bound: true, loaded: false, expected: 'Article' },
        { bound: false, loaded: true, expected: 'Article' },
    ])('when bound is $bound and loaded is $loaded', ({ bound, loaded, expected }) => {
        beforeEach(() => {
            const application = ordersApplication();
            application.screenTemplates = [{ name: 'TicketPage', fitsSlot: 'content', slots: [{ name: 'content' }], content: {} }];
            application.screens = application.screens.map(candidate => {
                if (candidate.name === 'support.tickets') return {
                    ...candidate,
                    screenTemplate: 'TicketPage',
                    title: 'Tickets',
                    titleFrom: { data: 'FindTicket', property: 'subject' },
                    slotContent: { content: [
                        element('ticket-data', 'core:data', { typeName: 'Ticket', query: 'FindTicket', isCollection: false }),
                        element('side', 'core:slot', { name: 'side' }),
                    ] },
                };
                if (candidate.name === 'support.kb') return {
                    ...candidate,
                    title: 'Article',
                    ...(bound ? { titleFrom: { data: 'FindArticle', property: 'name' } } : {}),
                    slotContent: { content: [
                        element('article-section', 'core:title', { text: 'Related articles' }),
                        element('article-data', 'core:data', { typeName: 'Article', query: 'FindArticle', isCollection: false }),
                    ] },
                };
                return candidate;
            });
            const pack: SampleDataPack = {
                id: 'nordic-smb', title: 'Support', owner: 'own', locale: 'en-GB',
                sets: [
                    { shape: 'Ticket', rows: [{ subject: 'Printer offline' }] },
                    ...(loaded ? [{ shape: 'Article', rows: [{ name: 'Reset your password' }] }] : []),
                ],
            };
            render(withPrime(<ScenePreviewHost document={application} target={{ module: 'support' }} structure={structure}
                navigation={navigationWithSideSlot} registry={registry} sampleData={{ packs: [pack] }} />));
        });

        describe('and the placed screen is opened from the sidebar', () => {
            beforeEach(() => {
                fireEvent.click(within(screen.getByRole('navigation', { name: 'Sidebar' })).getByText('Knowledge base'));
            });

            it('should keep the parent heading', () =>
                expect(screen.getByRole('heading', { name: 'Printer offline' })).toBeTruthy());

            it(`should show the placed screen heading "${expected}"`, () =>
                expect(screen.getByRole('heading', { name: expected })).toBeTruthy());

            it('should keep the authored section heading', () =>
                expect(screen.getByRole('heading', { name: 'Related articles' })).toBeTruthy());

            it('should keep the parent breadcrumb', () =>
                expect(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText('Printer offline')).toBeTruthy());
        });
    });
});
