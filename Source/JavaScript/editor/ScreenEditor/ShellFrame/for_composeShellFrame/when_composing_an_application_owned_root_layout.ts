// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { Layout, OutletKind, SlotRole, TemplateReferenceSource, type ExternalComponent } from '@cratis/scene.model';
import { column, previewTemplateComponent, row, slotLeaf } from '@cratis/scene.blueprint.default';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { screenEditorRuntimeForProfile } from '../../Runtime/screenEditorRuntimeForProfile';
import { composeShellFrame, shellContentId } from '../frameInShell';

const base = screenEditorRuntimeForProfile(undefined);
const find = (node: unknown, id: string): boolean => {
    if (node === null || typeof node !== 'object') return false;
    if ((node as { id?: string }).id === id) return true;
    return Object.values(node).some(value => Array.isArray(value) ? value.some(item => find(item, id)) : find(value, id));
};
const unresolved = (element: { componentName?: string }): string | undefined => element.componentName;

function frameOf(name: string, placesMain: boolean, placesNavigation = false) {
    const workbench: Layout = {
        name,
        slots: [{ name: 'header' }, { name: 'nav', role: SlotRole.Pane }, { name: 'main', role: SlotRole.Page, routed: true, primary: true }, { name: 'content' }],
        arrangement: { root: column([slotLeaf('header'), row([slotLeaf('nav'), ...(placesMain ? [slotLeaf('main', { grow: 1 })] : [])])]) },
        ...(placesNavigation ? { outlets: [{ name: 'sidebar', kind: OutletKind.Navigation, slot: 'nav', defaults: [] }] } : {}),
    };
    const document = { ...createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root', [])), layouts: [workbench] };
    const compositionProfile = { ...base.compositionProfile, root: { template: { source: TemplateReferenceSource.Own, id: name } } };
    return composeShellFrame({ ...base, compositionProfile }, document);
}

describe('when composing an application-owned root layout around a screen', () => {
    const frame = frameOf('Workbench', true);

    it('should draw the layout through its flow arrangement', () => (unresolved(frame.element as never) !== 'Workbench').should.be.true);
    it('should leave the place for the screen in the primary slot', () => find(frame.element, shellContentId).should.be.true);
});

describe('when an application-owned root layout places a navigation outlet', () => {
    const frame = frameOf('Workbench', true, true);

    it('should draw the navigation in the slot the outlet names', () => find((frame.element as ExternalComponent).slots.nav, 'navigation-sidebar').should.be.true);
});

describe('when the flow of an application-owned root layout does not place the primary slot', () => {
    const frame = frameOf('Workbench', false);

    it('should keep the layout unresolved, as the application host does', () => unresolved(frame.element as never)!.should.equal('Workbench'));
});

describe('when the shell is a built-in one', () => {
    const frame = composeShellFrame(base, createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root', [])));

    it('should not be replaced by a flow arrangement', () => (unresolved(frame.element as never) !== previewTemplateComponent).should.be.true);
    it('should still draw the shell with the place for the screen', () => find(frame.element, shellContentId).should.be.true);
});
