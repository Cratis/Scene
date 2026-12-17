// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { EditingScopeKind } from '@cratis/scene.model';
import { createExternalComponent } from '../../Document/createExternalComponent';
import { createPanel } from '../../Document/createPanel';
import { editingScope } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { Ownership } from '../../Structure/Ownership';
import { isRemovable } from '../../Structure/removal';
import { applyToSession, openSession } from '../../Session/EditSession';
import { childrenOfElement, findSceneElement } from '../../Selection/sceneTree';
import { toMoveNodeEdit, toRemoveNodeEdit } from '../../Selection/toSceneEdits';
import { isSectionIn, slotSectionId } from '../../Templates/slotSections';
import { composedScreen, describeComposition, screenContext } from './given_a_composed_screen';

// A template that draws a section for each of its slots, and holds an element of its own whose id has the shape of a section's.
const name = 'Normal';
const kind = EditingScopeKind.ScreenTemplate;
const lookalike = slotSectionId('box');
const document = {
    ...composedScreen(),
    screenTemplates: [{
        name,
        slots: [{ name: 'content' }, { name: 'side' }],
        content: { content: [createPanel(LayoutItem.Stack, 'template-root', 'Template', [createPanel(LayoutItem.Stack, lookalike, 'Box'), createExternalComponent('button', 'Save', 'button')])] },
    }],
};
const context = { ...screenContext(), scope: editingScope(name, true, kind) };
const { composition, ownershipOf, adapter } = describeComposition(document, context, name);
const contentOf = (session: ReturnType<typeof openSession>, id: string) => childrenOfElement(findSceneElement(session.document.screenTemplates[0].content!.content, id)!).map(child => (child as { id: string }).id);

describe('when a node of the document has an id that looks like a slot section', () => {
    it('should not take it for a section', () => isSectionIn(composition.roots, lookalike).should.be.false);
    it('should still take a section drawn for a slot for one', () => isSectionIn(composition.roots, slotSectionId('side')).should.be.true);
    it('should let the author edit it', () => ownershipOf(lookalike).should.equal(Ownership.Local));
    it('should let the author remove it', () => isRemovable(composition.roots, lookalike, adapter).should.be.true);

    const move = applyToSession(openSession(document), toMoveNodeEdit({ nodeId: 'button', targetParentId: lookalike, index: 0 })!, context, 'Move');
    it('should take a move into it as a move into an element', () => contentOf(move, lookalike).should.deep.equal(['button']));

    const removal = applyToSession(openSession(document), toRemoveNodeEdit(lookalike), context, 'Remove');
    it('should be removed like any other node', () => (findSceneElement(removal.document.screenTemplates[0].content!.content, lookalike) === undefined).should.be.true);
});
