// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { leaveSlotName, removeSlot, setup } from './slotEditing';

describe('when renaming a slot of a dialog template', () => {
    const { held, controller } = setup(['content', 'footer']);
    leaveSlotName(controller, 1, 'actions');
    const template = held.document.dialogTemplates![0];

    it('should rename the slot', () => template.slots.map(slot => slot.name).should.deep.equal(['content', 'actions']));
    it('should carry its content', () => Object.keys(template.content!).should.deep.equal(['content', 'actions']));
});

describe('when renaming the slot an outlet uses', () => {
    const { held, controller } = setup(['body', 'footer']);
    leaveSlotName(controller, 0, 'main');

    it('should carry the slot of the outlet', () => held.document.dialogTemplates![0].outlets![0].slot!.should.equal('main'));
});

describe('when renaming a slot to a name that is not allowed', () => {
    const cases: [string, string][] = [['content', 'content'], ['empty', ''], ['in use', 'footer']];
    for (const [label, value] of cases) {
        describe(label, () => {
            const { held, controller } = setup(['body', 'footer']);
            const before = held.document;
            const field = leaveSlotName(controller, 0, value);

            it('should leave the document unchanged', () => (held.document === before).should.be.true);
            it('should put the stored name back', () => field.value.should.equal('body'));
        });
    }
});

describe('when removing a slot of a dialog template', () => {
    const { held, controller } = setup(['body', 'footer']);
    removeSlot(controller, 0);
    const template = held.document.dialogTemplates![0];

    it('should clear its content', () => Object.keys(template.content!).should.deep.equal(['footer']));
    it('should drop the slot of the outlets that used it', () => ('slot' in template.outlets![0]).should.be.false);
});
