// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { SceneEditKind, type EditingScopeKind, type InsertNodeEdit, type MoveNodeEdit, type RemoveNodeEdit, type SceneElement } from '@cratis/scene.model';
import { elementNodeId } from '@cratis/scene.engine';
import type { StructureEdit } from '../Structure/StructureEdit';
import { slotIndexOf, slotTargetOf } from '../Templates/slotSections';

// A move in the structure tools, as the Scene edit that performs it. A move to the top level has no Scene target and is not expressible.
// `authoredTemplate` is given only when the target is a section drawn for a slot of the template being authored (`isSectionIn`), and the edit then goes into that slot.
export function toMoveNodeEdit(edit: StructureEdit, authoredTemplate?: string, kind?: EditingScopeKind.ScreenTemplate | EditingScopeKind.DialogTemplate): MoveNodeEdit | undefined {
    if (edit.targetParentId === null) return undefined;
    return { kind: SceneEditKind.MoveNode, nodeId: elementNodeId(edit.nodeId), ...(authoredTemplate !== undefined ? { target: slotTargetOf(edit.targetParentId, authoredTemplate, kind), index: slotIndexOf(edit.index) } : { target: elementNodeId(edit.targetParentId), index: edit.index }) };
}

// Insert a new element into a panel at a position - what dropping from the toolbox or activating a drawer item does.
export function toInsertNodeEdit(parentId: string, index: number, element: SceneElement, authoredTemplate?: string, kind?: EditingScopeKind.ScreenTemplate | EditingScopeKind.DialogTemplate): InsertNodeEdit {
    return { kind: SceneEditKind.InsertNode, ...(authoredTemplate !== undefined ? { target: slotTargetOf(parentId, authoredTemplate, kind), index: slotIndexOf(index) } : { target: elementNodeId(parentId), index }), element };
}

export function toRemoveNodeEdit(elementId: string): RemoveNodeEdit {
    return { kind: SceneEditKind.RemoveNode, nodeId: elementNodeId(elementId) };
}
