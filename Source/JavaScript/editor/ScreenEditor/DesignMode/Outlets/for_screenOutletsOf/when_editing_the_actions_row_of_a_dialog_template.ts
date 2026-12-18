// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletItemKind, OutletKind, type DialogTemplate, type OutletItem, type SceneDocument } from '@cratis/scene.model';
import { corePackage } from '@cratis/scene.react';
import { createScreenEditorRuntime } from '../../../Runtime/screenEditorRuntime';
import { defaultOutletStrings } from '../OutletStrings';
import { screenOutletsOf } from '../screenOutlets';
import { designModeActions } from '../../designModeTypes';
import { orderDialogDocument } from '../given/orderDialog';
import { carryOut } from '../given/productCatalog';

const runtime = createScreenEditorRuntime([corePackage], { name: 'test', packages: [] } as never);
const button = (id: string, title: string) => ({ kind: OutletItemKind.Button, id, title }) as OutletItem;
const confirm: DialogTemplate = { name: 'Confirm', slots: [{ name: 'content' }], outlets: [{ name: 'actions', kind: OutletKind.Actions, defaults: [button('ok', 'Ok'), button('later', 'Later')] }] };

const designOf = (document: SceneDocument, template: DialogTemplate = confirm, outlet = 'actions') => screenOutletsOf({ document, catalog: runtime.catalog, authoringDialogTemplate: template, queries: [], screens: [], strings: defaultOutletStrings, newId: () => 'fresh' }).design(outlet)!;
const defaultsOf = (document: SceneDocument) => (document.dialogTemplates![0].outlets![0].defaults ?? []).map(item => (item as { title: string }).title);

describe('when editing the actions row of a dialog template on the canvas', () => {
    const document = orderDialogDocument({ dialogTemplates: [confirm] });
    const before = JSON.stringify(document.screens);

    describe('and adding an item', () => {
        const added = carryOut(document, designOf(document).add('addButton'));
        it('should land on the outlet defaults of the dialog template', () => defaultsOf(added).should.deep.equal(['Ok', 'Later', 'New button']));
        it('should leave the screens alone', () => JSON.stringify(added.screens).should.equal(before));
        it('should not gain a level of any screen', () => ((added as unknown as { outletLevels?: unknown }).outletLevels === undefined).should.be.true);
        it('should not touch the screen templates', () => added.screenTemplates.should.be.empty);
    });

    describe('and renaming an item', () => {
        const design = designOf(document);
        const renamed = carryOut(document, design.rename(design.items[0], 'Done'));
        it('should change the default of the dialog template', () => defaultsOf(renamed).should.deep.equal(['Done', 'Later']));
    });

    describe('and removing an item', () => {
        const design = designOf(document);
        const removed = carryOut(document, design.act(designModeActions.delete, design.items[0]));
        it('should remove the default of the dialog template', () => defaultsOf(removed).should.deep.equal(['Later']));
    });

    describe('and moving an item later', () => {
        const design = designOf(document);
        const moved = carryOut(document, design.act(designModeActions.moveLater, design.items[0]));
        it('should reorder the defaults of the dialog template', () => defaultsOf(moved).should.deep.equal(['Later', 'Ok']));
    });
});

describe('when editing a dialog template that declares a toolbar but no actions outlet', () => {
    const toolbarOnly: DialogTemplate = { name: 'Confirm', slots: [{ name: 'content' }], outlets: [{ name: 'toolbar', kind: OutletKind.Actions, defaults: [button('print', 'Print')] }] };
    const document = orderDialogDocument({ dialogTemplates: [toolbarOnly] });
    const titlesOf = (changed: SceneDocument, name: string) => (changed.dialogTemplates![0].outlets!.find(outlet => outlet.name === name)?.defaults ?? []).map(item => (item as { title: string }).title);

    describe('and adding an item to the toolbar', () => {
        const added = carryOut(document, designOf(document, toolbarOnly, 'toolbar').add('addButton'));
        it('should keep only the declared outlet', () => added.dialogTemplates![0].outlets!.map(outlet => outlet.name).should.deep.equal(['toolbar']));
        it('should add the item to its defaults', () => titlesOf(added, 'toolbar').should.deep.equal(['Print', 'New button']));
    });

    describe('and adding an item to the standard actions row', () => {
        const added = carryOut(document, designOf(document, toolbarOnly).add('addButton'));
        it('should record an explicit actions outlet before the toolbar', () => added.dialogTemplates![0].outlets!.map(outlet => outlet.name).should.deep.equal(['actions', 'toolbar']));
        it('should keep the standard defaults and add the item', () => titlesOf(added, 'actions').should.deep.equal(['Cancel', 'Submit', 'New button']));
        it('should leave the toolbar as it was', () => titlesOf(added, 'toolbar').should.deep.equal(['Print']));
    });
});
