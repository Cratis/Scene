// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { leaveSlotName, removeSlot, setup } from './slotEditing';

describe('when a dialog template has no content slot', () => {
    describe('and its slots are renamed', () => {
        const { held, controller } = setup(['body', 'footer']);
        leaveSlotName(controller, 0, 'main');
        leaveSlotName(controller, 1, 'actions');

        it('should rename every one', () => held.document.dialogTemplates![0].slots.map(slot => slot.name).should.deep.equal(['main', 'actions']));
    });

    describe('and a slot is removed', () => {
        const { held, controller } = setup(['body', 'footer']);
        removeSlot(controller, 0);

        it('should remove it', () => held.document.dialogTemplates![0].slots.map(slot => slot.name).should.deep.equal(['footer']));
    });

    describe('and the last slot is removed', () => {
        const { held, controller } = setup(['body']);
        removeSlot(controller, 0);

        it('should bring back the content slot', () => held.document.dialogTemplates![0].slots.map(slot => slot.name).should.deep.equal(['content']));
    });
});
