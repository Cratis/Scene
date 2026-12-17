// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { renderInput } from '../for_inputs/given';

describe('when toggling a checkbox', () => {
    afterEach(cleanup);

    it('should be named by its label', () => {
        renderInput('checkbox', { label: 'Subscribe' });
        screen.getByRole('checkbox', { name: 'Subscribe' }).isConnected.should.equal(true);
    });

    it('should be named by its aria label when it has no label', () => {
        renderInput('checkbox', { ariaLabel: 'Accept terms' });
        screen.getByRole('checkbox', { name: 'Accept terms' }).isConnected.should.equal(true);
    });

    it('should start unchecked', () => {
        renderInput('checkbox', { label: 'Subscribe' });
        screen.getByRole<HTMLInputElement>('checkbox', { name: 'Subscribe' }).checked.should.equal(false);
    });

    it('should start checked when checked', () => {
        renderInput('checkbox', { label: 'Subscribe', checked: true });
        screen.getByRole<HTMLInputElement>('checkbox', { name: 'Subscribe' }).checked.should.equal(true);
    });

    it('should toggle on click', () => {
        renderInput('checkbox', { label: 'Subscribe' });
        const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Subscribe' });
        fireEvent.click(checkbox);
        checkbox.checked.should.equal(true);
    });
});
