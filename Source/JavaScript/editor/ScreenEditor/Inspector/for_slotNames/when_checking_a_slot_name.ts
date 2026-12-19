// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { slotNameProblem } from '../slotNames';

const slots = [{ name: 'content' }, { name: 'header' }, { name: 'footer' }];

describe('when checking a slot name', () => {
    it('should refuse an empty name', () => slotNameProblem(slots, 1, '   ', 'content')!.should.equal('empty'));
    it('should refuse a name another slot has', () => slotNameProblem(slots, 1, 'footer', 'content')!.should.equal('duplicate'));
    it('should refuse the name of the primary slot for another slot', () => slotNameProblem(slots.slice(1), 0, 'content', 'content')!.should.equal('reserved'));
    it('should let the primary slot keep its name', () => (slotNameProblem(slots, 0, 'content', 'content') === undefined).should.be.true);
    it('should let a slot keep its own name', () => (slotNameProblem(slots, 1, 'header', 'content') === undefined).should.be.true);
    it('should accept a new name', () => (slotNameProblem(slots, 1, 'sidebar', 'content') === undefined).should.be.true);
});
