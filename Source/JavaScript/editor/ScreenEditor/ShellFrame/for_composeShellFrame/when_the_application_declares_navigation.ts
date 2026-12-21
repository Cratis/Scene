// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { describe, it } from 'vitest';
import { column, composeHostedScreen, effectiveShellOf, slotLeaf } from '@cratis/scene.blueprint.default';
import { OutletKind, SlotRole, TemplateReferenceSource, type ExternalComponent, type Layout, type NavigationModel } from '@cratis/scene.model';
import { withNavigation } from '../../DesignMode/Navigation/navigationDocument';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { screenEditorRuntimeForProfile } from '../../Runtime/screenEditorRuntimeForProfile';
import { composeShellFrame, effectiveShellFor } from '../frameInShell';
import { useShellFrame } from '../useShellFrame';

const layout: Layout = {
    name: 'Workbench',
    slots: [{ name: 'nav' }, { name: 'main', role: SlotRole.Page, routed: true, primary: true }],
    arrangement: { root: column([slotLeaf('nav'), slotLeaf('main')]) },
};
const navigation: NavigationModel = {
    application: { outlets: [{ name: 'sidebar', kind: OutletKind.Navigation, slot: 'nav', defaults: [] }] },
    modules: [],
};
const base = screenEditorRuntimeForProfile(undefined);
const compositionProfile = { ...base.compositionProfile, root: { template: { source: TemplateReferenceSource.Own, id: layout.name } } };
const runtime = { ...base, compositionProfile };
const withoutNavigation = { ...createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root', [])), layouts: [layout] };
const withApplicationOutlets = withNavigation(withoutNavigation, navigation);

describe.each([
    { declaration: 'with', document: withApplicationOutlets, navigationOutlets: navigation.application.outlets },
    { declaration: 'without', document: withoutNavigation, navigationOutlets: undefined },
])('when composing an application $declaration navigation outlets', ({ document, navigationOutlets }) => {
    const application = { ...document, uiProfiles: [compositionProfile] };
    const options = { catalog: runtime.packages, navigationOutlets };
    const frame = composeShellFrame(runtime, document);
    const preview = composeHostedScreen(application, application.screens[0], options, runtime.registry);

    it('should draw the same navigation slot as the preview', () => {
        ((frame.element as ExternalComponent).slots.nav ?? []).should.deep.equal((preview.element as ExternalComponent).slots.nav ?? []);
    });

    it('should report the effective shell of the full application', () => {
        effectiveShellFor(runtime, document).should.deep.equal(effectiveShellOf(application, application.screens[0], options));
    });
});

describe('when an application outlet is added with the shell frame shown', () => {
    it('should draw the new navigation in its authored slot', () => {
        const preference = { read: () => true, write: () => {}, readTemplate: () => undefined, writeTemplate: () => {} };
        const { result, rerender } = renderHook(document => useShellFrame(document, runtime, undefined, preference), { initialProps: withoutNavigation });

        rerender(withApplicationOutlets);

        const frame = result.current.frame!.element as ExternalComponent;
        (frame.slots.nav ?? []).map(element => element.id).should.deep.equal(['navigation-sidebar']);
    });
});
