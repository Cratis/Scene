// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { render } from '@testing-library/react';
import { ExternalComponent } from '@cratis/scene.model';
import { SceneElementView } from '../SceneElementView';
import { RegisteredComponentProps } from '../renderer';

describe('when rendering an edit form action', () => {
    const populateSource = { itemBinding: { path: 'item' } };
    const action = {
        id: 'edit',
        componentName: 'core:action',
        properties: { command: 'EditBook', label: 'Edit', actionSubject: 'item', form: 'EditBookForm', populateSource, title: { path: 'title' } },
        slots: {},
    } as unknown as ExternalComponent;
    const editAction = vi.fn<(props: RegisteredComponentProps) => null>(() => null);

    beforeEach(() => {
        editAction.mockClear();
        render(<SceneElementView element={action} registry={{ 'core:action': editAction }}
            resolveBinding={binding => binding.path === 'title' ? 'Edit book' : undefined} />);
    });

    it('should pass the authored population descriptor to the registered action before an item is available', () => {
        expect(editAction.mock.lastCall?.[0].element.properties.populateSource).toEqual(populateSource);
    });

    it('should still resolve ordinary render bindings for the registered action', () => {
        expect(editAction.mock.lastCall?.[0].element.properties.title).toBe('Edit book');
    });
});
