// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletKind, type Outlet, type SceneElement } from '@cratis/scene.model';
import { withSlotChange } from '../slotNames';

const element = { id: 'e1' } as unknown as SceneElement;
const outlet = (name: string, slot?: string): Outlet => ({ name, kind: OutletKind.Tabs, defaults: [], ...(slot ? { slot } : {}) });
const template = {
    content: { header: [element], body: [element] } as Record<string, SceneElement[]>,
    outlets: [outlet('tabs', 'header'), outlet('other', 'body')],
};

describe('when removing a slot', () => {
    const result = withSlotChange(template, { kind: 'removed', name: 'header' });

    it('should clear its content', () => Object.keys(result.content).should.deep.equal(['body']));
    it('should drop the slot of the outlets that used it', () => ('slot' in result.outlets[0]).should.be.false);
    it('should keep the outlet', () => result.outlets[0].name.should.equal('tabs'));
    it('should leave the outlets of other slots', () => result.outlets[1].slot!.should.equal('body'));
});
