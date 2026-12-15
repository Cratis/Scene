// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, render } from '@testing-library/react';
import { defaultDesignSystem } from '@cratis/scene.engine';
import { ColorScheme, SlotRole, TemplateReferenceSource, type Layout } from '@cratis/scene.model';
import { afterEach } from 'vitest';
import { column, slotLeaf } from '../../layouts';
import { ScenePreviewHost } from '../ScenePreviewHost';
import { navigation, ordersApplication, registry, structure, withPrime } from './given';

describe('when previewing the system color scheme', () => {
    afterEach(cleanup);

    it.each([
        ['dark', 'light'],
        ['light', 'dark'],
    ])('should paint the shell and own root canvas %s when it is the first declared mode', (first, second) => {
        const application = ordersApplication();
        const profile = {
            ...application.uiProfiles![0],
            appearance: { colorScheme: ColorScheme.System },
            designSystem: { ...defaultDesignSystem, modes: [first, second] },
        };
        application.uiProfiles = [profile];
        const preview = () => withPrime(<ScenePreviewHost document={application} structure={structure} navigation={navigation}
            target={{ application: 'Acme' }} initialDestination={{ screen: 'sales.orders' }} registry={registry} />);
        const shell = render(preview());
        const shellScheme = shell.getByRole('heading', { name: 'Orders' }).closest('.layout-wrapper')?.classList.contains(`layout-color-scheme-${first}`);
        shell.unmount();

        const workbench: Layout = {
            name: 'Workbench',
            slots: [{ name: 'main', role: SlotRole.Page, routed: true, primary: true }],
            arrangement: { root: column([slotLeaf('main')]) },
        };
        application.layouts = [...application.layouts, workbench];
        application.uiProfiles = [{ ...profile, root: { template: { source: TemplateReferenceSource.Own, id: workbench.name } } }];
        const canvas = render(preview()).getByRole('heading', { name: 'Orders' }).closest('.scene-root-canvas');

        [shellScheme, canvas?.getAttribute('data-scene-color-scheme')].should.deep.equal([true, first]);
    });
});
