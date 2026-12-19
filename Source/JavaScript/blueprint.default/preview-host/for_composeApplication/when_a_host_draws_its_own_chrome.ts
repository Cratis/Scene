// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletKind, SlotRole, TemplateReferenceSource, type Layout } from '@cratis/scene.model';
import { column, row, slotLeaf } from '../../layouts';
import type { ApplicationDocument } from '../ApplicationDocument';
import { composeApplicationScreen } from '../composeApplication';
import type { ShellChromePlacement } from '../defaultApplicationChrome';
import { ordersApplication } from '../for_ScenePreviewHost/given';

function placementOf(application: ApplicationDocument): ShellChromePlacement | undefined {
    let placement: ShellChromePlacement | undefined;
    composeApplicationScreen(application, application.screens[1], {
        chrome: (_screen, _shell, shellPlacement) => {
            placement = shellPlacement;
            return {};
        },
    });
    return placement;
}

describe('when a host draws its own chrome for an application-owned layout', () => {
    const workbench: Layout = {
        name: 'Workbench',
        slots: [{ name: 'nav', role: SlotRole.Pane }, { name: 'main', role: SlotRole.Page, routed: true, primary: true }],
        outlets: [{ name: 'sidebar', kind: OutletKind.Navigation, slot: 'nav', defaults: [] }],
        arrangement: { root: column([row([slotLeaf('nav'), slotLeaf('main', { grow: 1 })])]) },
    };
    const application = ordersApplication();
    application.layouts = [...application.layouts, workbench];
    application.uiProfiles = [{ ...application.uiProfiles![0], root: { template: { source: TemplateReferenceSource.Own, id: workbench.name } } }];
    const placement = placementOf(application);

    it('should tell the host to follow the layout placement', () => expect(placement?.ownLayout).toBe(true));
    it('should tell the host which slot gets the sidebar outlet', () => {
        expect(placement?.slots).toContain('nav');
        expect(placement?.navigationOutlets.map(outlet => [outlet.name, outlet.slot])).toEqual([['sidebar', 'nav']]);
    });
});

describe('when a host draws its own chrome for the blueprint AppShell', () => {
    const placement = placementOf(ordersApplication());

    it('should tell the host that the shell places its own navigation', () => expect(placement?.ownLayout).toBe(false));
});
