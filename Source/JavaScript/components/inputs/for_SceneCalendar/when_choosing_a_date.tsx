// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, screen } from '@testing-library/react';
import { renderInput } from '../for_inputs/given';

describe('when choosing a date', () => {
    afterEach(cleanup);

    it('should be named by its aria label', () => {
        renderInput('calendar', { ariaLabel: 'Customer since' });
        screen.getByRole('group', { name: 'Customer since' }).isConnected.should.equal(true);
    });

    it('should show the seeded date', () => {
        renderInput('calendar', { ariaLabel: 'Customer since', value: '2024-03-14T12:00:00' });
        screen.getByRole('group', { name: 'Customer since' }).textContent!.should.contain('2024');
    });

    it('should stay empty when the seed is not a date', () => {
        renderInput('calendar', { ariaLabel: 'Customer since', value: 'not a date' });
        screen.getByRole('group', { name: 'Customer since' }).textContent!.should.not.contain('Invalid');
    });
});
