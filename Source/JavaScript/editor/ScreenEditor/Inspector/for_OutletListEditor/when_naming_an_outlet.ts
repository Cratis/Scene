// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import React, { type ReactElement, type ReactNode } from 'react';
import { OutletKind, type Outlet } from '@cratis/scene.model';
import { defaultOutletStrings } from '../../DesignMode/Outlets/OutletStrings';
import { OutletListEditor } from '../OutletListEditor';

type Tree = ReactElement<{ children?: ReactNode; onBlur?: unknown; type?: string }>;

const outlets: Outlet[] = [
    { name: 'toolbar', kind: OutletKind.Actions, defaults: [] },
    { name: 'filters', kind: OutletKind.Filters, defaults: [] },
];

function find(element: ReactNode, match: (candidate: Tree) => boolean): Tree | undefined {
    if (!React.isValidElement(element)) return undefined;
    const tree = element as Tree;
    if (match(tree)) return tree;
    const children = tree.props.children;
    for (const child of Array.isArray(children) ? (children.flat(Infinity) as ReactNode[]) : [children]) {
        const found = find(child, match);
        if (found) return found;
    }
    return undefined;
}

// Leaves the name field of the first outlet with the given text and returns what the editor committed, and the field as it ended.
const leaveNameField = (value: string) => {
    const committed: Outlet[][] = [];
    const tree = OutletListEditor({ outlets, slots: [], disabled: false, strings: defaultOutletStrings, newId: () => 'id', onChange: next => committed.push(next) });
    const input = find(tree, candidate => candidate.type === 'input')!;
    const field = { value, setCustomValidity: () => { /* not needed */ } };
    (input.props.onBlur as (event: { target: typeof field }) => void)({ target: field });
    return { committed, field };
};

describe('when naming an outlet with an empty name', () => {
    const { committed, field } = leaveNameField('');

    it('should not change the outlets', () => committed.length.should.equal(0));
    it('should put the stored name back', () => field.value.should.equal('toolbar'));
});

describe('when naming an outlet with a name another outlet has', () => {
    const { committed, field } = leaveNameField('filters');

    it('should not change the outlets', () => committed.length.should.equal(0));
    it('should put the stored name back', () => field.value.should.equal('toolbar'));
});

describe('when naming an outlet with a new name', () => {
    const { committed } = leaveNameField('actions');

    it('should commit once', () => committed.length.should.equal(1));
    it('should rename that outlet', () => committed[0].map(outlet => outlet.name).should.deep.equal(['actions', 'filters']));
});
