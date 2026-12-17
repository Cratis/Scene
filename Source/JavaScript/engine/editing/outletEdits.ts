// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { DiagnosticCode, Outlet, OutletItemKind, SceneDiagnostic, SceneDocument, SceneNodeKind, SetOutletDefaultsEdit } from '@cratis/scene.model';
import { describeOutletItemKinds, groupItemKinds, outletItemKindName, outletItemKinds } from '../outlets/outletItemKinds';
import { errorDiagnostic } from './diagnostics';
import { EditSession } from './EditSession';
import { cloneData } from './pathAccess';

const itemKinds = Object.values(OutletItemKind);

function validateItemKinds(items: unknown[], outlet: Outlet, ids: string[], group?: string): string | undefined {
    const allowed = group === undefined ? outletItemKinds(outlet.kind) : groupItemKinds;
    for (const value of items) {
        const item = typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
        const id = typeof item?.id === 'string' && item.id.length > 0 ? item.id : undefined;
        const named = id ?? '(no id)';
        const kind = itemKinds.find(candidate => candidate === item?.kind);
        if (kind === undefined) {
            const described = item?.kind === undefined ? 'no kind' : `the kind '${String(item.kind)}'`;
            return `The item '${named}' of the outlet '${outlet.name}' has ${described}; an outlet item is a button, menu entry, separator, group, filter, tab, stat or navigation item`;
        }

        if (!allowed.includes(kind)) {
            const name = outletItemKindName(kind);
            return group === undefined
                ? `The ${name} '${named}' cannot go in the ${outlet.kind} outlet '${outlet.name}', which takes ${describeOutletItemKinds(outlet.kind)}`
                : `The ${name} '${named}' cannot go in the group '${group}' of the outlet '${outlet.name}', which takes buttons, menu entries and separators`;
        }

        if (id !== undefined) ids.push(id);
        if (kind === OutletItemKind.Group && Array.isArray(item?.items)) {
            const error = validateItemKinds(item.items, outlet, ids, named);
            if (error !== undefined) return error;
        }
    }

    return undefined;
}

/**
 * Replaces an outlet's defaults on the layout or template that owns it.
 */
export function applySetOutletDefaults(session: EditSession, edit: SetOutletDefaultsEdit, clone: SceneDocument, diagnostics: SceneDiagnostic[]): void {
    const level = session.chain.levels.at(-1);
    const owners = level?.kind === SceneNodeKind.Layout ? clone.layouts
        : level?.kind === SceneNodeKind.ScreenTemplate ? clone.screenTemplates
        : level?.kind === SceneNodeKind.DialogTemplate ? clone.dialogTemplates
        : undefined;
    if (owners === undefined || level?.owner !== edit.owner) {
        diagnostics.push(errorDiagnostic(DiagnosticCode.NodeNotEditable, `Outlet defaults are declared by the layout or template that owns the outlet. '${edit.owner}' is not what is being edited.`));
        return;
    }

    const owner = owners.find(candidate => candidate.name === edit.owner);
    const outlet = owner?.outlets?.find(candidate => candidate.name === edit.outlet);
    if (outlet === undefined) {
        diagnostics.push(errorDiagnostic(DiagnosticCode.InvalidEdit, `There is no outlet '${edit.outlet}' on '${edit.owner}' to edit.`));
        return;
    }

    if (!Array.isArray(edit.defaults)) {
        diagnostics.push(errorDiagnostic(DiagnosticCode.InvalidValue, `The defaults of the outlet '${edit.outlet}' must be an array.`));
        return;
    }

    const ids: string[] = [];
    const error = validateItemKinds(edit.defaults, outlet, ids);
    if (error !== undefined) {
        diagnostics.push(errorDiagnostic(DiagnosticCode.InvalidValue, error));
        return;
    }

    const seen = new Set<string>();
    for (const id of ids) {
        if (seen.has(id)) {
            diagnostics.push(errorDiagnostic(DiagnosticCode.DuplicateCollectionItem, `Item id '${id}' is already used in the outlet '${edit.outlet}'.`));
            return;
        }

        seen.add(id);
    }

    outlet.defaults = cloneData(edit.defaults);
}
