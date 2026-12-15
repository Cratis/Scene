// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { fireEvent, render, screen, within } from '@testing-library/react';
import { OutletKind, SlotRole, TemplateReferenceSource, type Layout } from '@cratis/scene.model';
import { column, row, slotLeaf } from '../../layouts';
import { PreviewProblemCode, PreviewProblemSeverity } from '../PreviewProblem';
import { ScenePreviewHost } from '../ScenePreviewHost';
import { navigation, ordersApplication, registry, structure, withPrime } from './given';

function renderWorkbench(outlet: string, slot: string, declaration: 'layout' | 'navigation' = 'layout') {
    const workbench: Layout = {
        name: 'Workbench',
        slots: [{ name: 'header' }, { name: 'nav', role: SlotRole.Pane }, { name: 'main', role: SlotRole.Page, routed: true, primary: true }],
        outlets: declaration === 'layout' ? [{ name: outlet, kind: OutletKind.Navigation, slot, defaults: [] }] : [],
        arrangement: { root: column([slotLeaf('header'), row([slotLeaf('nav'), slotLeaf('main', { grow: 1 })])]) },
    };
    const application = ordersApplication();
    application.layouts = [...application.layouts, workbench];
    application.uiProfiles = [{ ...application.uiProfiles![0], root: { template: { source: TemplateReferenceSource.Own, id: workbench.name } } }];
    const renamed = {
        ...navigation,
        application: { ...navigation.application, outlets: navigation.application.outlets.map(candidate => candidate.name === 'sidebar' ? { ...candidate, name: outlet, slot } : candidate) },
        modules: navigation.modules.map(module => ({ ...module, refinements: module.refinements?.map(candidate => candidate.outlet === 'sidebar' ? { ...candidate, outlet } : candidate) })),
    };
    const onProblems = vi.fn();
    render(withPrime(<ScenePreviewHost document={application} target={{ module: 'sales' }} structure={structure}
        navigation={renamed} registry={registry} onProblems={onProblems} />));
    return onProblems;
}

describe('when previewing navigation in an owned layout', () => {
    it.each([
        { outlet: 'sidebar', declaration: 'navigation' as const },
        { outlet: 'workspace', declaration: 'layout' as const },
    ])('should place $outlet navigation declared on the $declaration in the authored slot and navigate', ({ outlet, declaration }) => {
        renderWorkbench(outlet, 'nav', declaration);

        const nav = screen.getByRole('navigation', { name: outlet === 'sidebar' ? 'Sidebar' : outlet });
        const slot = nav.closest<HTMLElement>('[data-slot]')!;
        expect(slot.getAttribute('data-slot')).toBe('nav');
        expect(within(slot).getByText('Acme')).toBeTruthy();
        expect(screen.getByRole('heading', { name: 'Orders' })).toBeTruthy();
        fireEvent.click(within(nav).getByRole('link', { name: 'Customers' }));
        expect(screen.getByRole('heading', { name: 'Customers' })).toBeTruthy();
    });

    it('should report an unusable navigation outlet without blocking the page', () => {
        const onProblems = renderWorkbench('sidebar', 'missing');

        expect(screen.getByRole('heading', { name: 'Orders' })).toBeTruthy();
        expect(onProblems).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({
            code: PreviewProblemCode.NavigationInvalid, severity: PreviewProblemSeverity.Warning, nodeId: 'Workbench',
        })]));
    });
});
