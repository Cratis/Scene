// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { render, screen, within } from '@testing-library/react';
import { SceneElementView } from '@cratis/scene.react';
import { previewRegistry, withPreviewTable } from '../PreviewTemplate';
import { element, registry, withPrime } from './given';

describe('when previewing a table with query tones', () => {
    const table = element('invoices', 'core:table', { typeName: 'InvoiceSummary', toneField: 'dueStateTone' }, { columns: [
        element('number', 'core:column', { property: 'number' }),
        element('due', 'core:column', { property: 'dueState', label: 'Due', kind: 'status', tones: { Overdue: 'danger' } }),
    ] });
    const queryResults = { InvoiceSummary: [
        { number: 'past', dueState: 'Overdue', dueStateTone: 'danger' },
        { number: 'future', dueState: null, dueStateTone: null },
    ] };

    beforeEach(() => render(withPrime(<SceneElementView element={table} registry={previewRegistry(withPreviewTable(registry))} queryResults={queryResults} />)));

    it('should tint the overdue row and display the query status in words alongside its icon', () => {
        const row = screen.getByRole('row', { name: /past/ });
        expect(row.getAttribute('data-tone')).toBe('danger');
        const status = within(row).getByRole('cell', { name: 'Overdue' });
        expect(status.querySelector('svg')).not.toBeNull();
    });

    it('should leave an unclassified row untinted with no status or icon', () => {
        const row = screen.getByRole('row', { name: /future/ });
        expect(row.hasAttribute('data-tone')).toBe(false);
        expect(within(row).getByRole('cell', { name: '' }).querySelector('svg')).toBeNull();
    });
});
