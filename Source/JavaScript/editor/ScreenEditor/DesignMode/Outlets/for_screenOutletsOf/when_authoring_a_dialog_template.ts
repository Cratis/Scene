// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletKind, type DialogTemplate } from '@cratis/scene.model';
import { OutletLevelKind } from '@cratis/scene.engine';
import { corePackage } from '@cratis/scene.react';
import { createScreenEditorRuntime } from '../../../Runtime/screenEditorRuntime';
import { defaultOutletStrings } from '../OutletStrings';
import { screenOutletsOf } from '../screenOutlets';
import { withRefinement } from '../../../Outlets/outletDocument';
import { orderDialogDocument } from '../given/orderDialog';
import { theScreen } from '../given/productCatalog';

const runtime = createScreenEditorRuntime([corePackage], { name: 'test', packages: [] } as never);
const confirm: DialogTemplate = { name: 'Confirm', slots: [{ name: 'content' }], outlets: [{ name: 'toolbar', kind: OutletKind.Actions, defaults: [] }] };

describe('when authoring a dialog template in a document that also holds a screen with a refinement', () => {
    const stored = withRefinement(orderDialogDocument({ dialogTemplates: [confirm] }), theScreen, 'toolbar', { outlet: 'toolbar', mode: 'override', items: [] } as never);
    const outlets = screenOutletsOf({ document: stored, catalog: runtime.catalog, authoringDialogTemplate: confirm, queries: [], screens: [], strings: defaultOutletStrings });

    it('should resolve the outlets of the dialog template alone', () => outlets.outlets.chain.map(level => level.name).should.deep.equal(['Confirm']));
    it('should offer the dialog template as the one level to edit at', () => outlets.levels.should.deep.equal([{ kind: OutletLevelKind.Template, name: 'Confirm' }]));
    it('should hand out a design of its outlet at that level', () => outlets.design('toolbar')!.level.should.deep.equal({ kind: OutletLevelKind.Template, name: 'Confirm' }));
    it('should still say the dialog template declares the outlet', () => outlets.declared.map(outlet => [outlet.name, outlet.owner]).should.deep.include(['toolbar', 'Confirm']));
});
