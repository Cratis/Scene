// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { renderInput } from '../for_inputs/given';

describe('when typing in a text input', () => {
    afterEach(cleanup);

    const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Customer name' });

    it('should be named by its aria label', () => {
        renderInput('inputText', { ariaLabel: 'Customer name' });
        field().isConnected.should.equal(true);
    });

    it('should show the seeded value', () => {
        renderInput('inputText', { ariaLabel: 'Customer name', value: 'Ada' });
        field().value.should.equal('Ada');
    });

    it('should keep what is typed', () => {
        renderInput('inputText', { ariaLabel: 'Customer name', value: 'Ada' });
        fireEvent.change(field(), { target: { value: 'Grace' } });
        field().value.should.equal('Grace');
    });

    it('should not accept typing when disabled', () => {
        renderInput('inputText', { ariaLabel: 'Customer name', disabled: true });
        field().disabled.should.equal(true);
    });
});
