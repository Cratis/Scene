// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletKind, type Outlet, type SceneElement } from '@cratis/scene.model';
import { withSlotChange } from '../slotNames';

const element = { id: 'e1' } as unknown as SceneElement;
const outlet = (name: string, slot?: string): Outlet => ({ name, kind: OutletKind.Tabs, defaults: [], ...(slot ? { slot } : {}) });
const template = {
    content: { header: [element], body: [element] } as Record<string, SceneElement[]>,
    outlets: [outlet('tabs', 'header'), outlet('other', 'body'), outlet('free')],
};

describe('when renaming a slot', () => {
    const result = withSlotChange(template, { kind: 'renamed', from: 'header', to: 'top' });

    it('should move its content to the new name', () => Object.keys(result.content).should.deep.equal(['top', 'body']));
    it('should move the outlets that use it', () => result.outlets[0].slot!.should.equal('top'));
    it('should leave the outlets of other slots', () => result.outlets[1].slot!.should.equal('body'));
    it('should leave an outlet with no slot', () => (result.outlets[2].slot === undefined).should.be.true);
});

describe('when nothing changed about the slots', () => {
    it('should return the template as it was', () => (withSlotChange(template) === template).should.be.true);
});
