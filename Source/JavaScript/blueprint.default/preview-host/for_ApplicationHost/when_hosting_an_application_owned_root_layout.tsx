// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, render, within } from '@testing-library/react';
import { ApplicationStructureIndex } from '@cratis/scene.engine';
import { Layout, SlotRole, TemplateReferenceSource } from '@cratis/scene.model';
import { componentRegistryKey, type ComponentRegistry, type RegisteredComponentProps } from '@cratis/scene.react';
import { afterEach } from 'vitest';
import { ColorScheme } from '../../configuration';
import { column, row, slotLeaf } from '../../layouts';
import { ApplicationHost } from '../ApplicationHost';
import { type CompositionOptions } from '../composeApplication';
import { navigation, ordersApplication, registry, structure, withPrime } from '../for_ScenePreviewHost/given';

function hostWorkbench(name: string, components: ComponentRegistry = registry, composition?: CompositionOptions, placesMain = true, colorScheme?: ColorScheme) {
    const workbench: Layout = {
        name,
        slots: [{ name: 'header' }, { name: 'nav', role: SlotRole.Pane }, { name: 'main', role: SlotRole.Page, routed: true, primary: true }, { name: 'content' }],
        arrangement: { root: column([slotLeaf('header'), row([slotLeaf('nav'), ...(placesMain ? [slotLeaf('main', { grow: 1 })] : [])])]) },
    };
    const application = ordersApplication();
    application.layouts = [...application.layouts, workbench];
    application.screens = application.screens.map(screen => screen.name === 'sales.orders' ? { ...screen, layout: name } : screen);
    application.uiProfiles = [{ ...application.uiProfiles![0], root: { template: { source: TemplateReferenceSource.Own, id: name } } }];

    return render(withPrime(<ApplicationHost
        application={application}
        navigationModel={{ structure: new ApplicationStructureIndex(structure), navigation }}
        registry={components}
        composition={composition}
        initialScreen='sales.orders'
        layoutConfig={colorScheme === undefined ? undefined : { colorScheme }}
    />));
}

function CustomWorkbench({ slots }: RegisteredComponentProps) {
    return <section aria-label='Custom workbench'>{slots.main}</section>;
}

describe('when hosting an application-owned root layout', () => {
    afterEach(cleanup);

    it('should render the screen in the primary slot placed by the flow arrangement', () => {
        const { getByRole } = hostWorkbench('Workbench');

        const orders = getByRole('heading', { name: 'Orders' });
        (orders.closest('[data-scene-slot="primary"] [data-slot]')?.getAttribute('data-slot') ?? '').should.equal('main');
    });

    it('should keep the unresolved layout visible when the flow does not place the primary slot', () => {
        const { container } = hostWorkbench('Workbench', registry, undefined, false);

        (container.textContent ?? '').should.contain('Unresolved component: Workbench');
    });

    it.each([
        ['Workbench', 'Workbench'],
        ['Example.Shells.Workbench', componentRegistryKey('Example.Shells', 'Workbench')],
    ])('should render the screen in the registered component for %s despite its flow arrangement', (name, key) => {
        const { getByRole } = hostWorkbench(name, { ...registry, [key]: CustomWorkbench }, { catalog: { 'Example.Shells': ['Workbench'] } });

        (within(getByRole('region', { name: 'Custom workbench' })).queryByRole('heading', { name: 'Orders' }) !== null).should.equal(true);
    });

    it.each([
        [ColorScheme.Dark, 'dark'],
        [ColorScheme.Light, 'light'],
    ])('should paint the page canvas around the own root template in the %s scheme', (scheme, attribute) => {
        const { getByRole } = hostWorkbench('Workbench', registry, undefined, true, scheme);

        (getByRole('heading', { name: 'Orders' }).closest('.scene-root-canvas')?.getAttribute('data-scene-color-scheme') ?? 'no canvas').should.equal(attribute);
    });
});
