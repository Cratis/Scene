// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { renderInput } from '../for_inputs/given';

describe('when typing in a text area', () => {
    afterEach(cleanup);

    const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Notes' });

    it('should be named by its aria label', () => {
        renderInput('inputTextarea', { ariaLabel: 'Notes' });
        field().isConnected.should.equal(true);
    });

    it('should honour the rows it is given', () => {
        renderInput('inputTextarea', { ariaLabel: 'Notes', rows: 7 });
        field().rows.should.equal(7);
    });

    it('should show four rows when none are given', () => {
        renderInput('inputTextarea', { ariaLabel: 'Notes' });
        field().rows.should.equal(4);
    });

    it('should keep what is typed', () => {
        renderInput('inputTextarea', { ariaLabel: 'Notes', value: 'First' });
        fireEvent.change(field(), { target: { value: 'First\nSecond' } });
        field().value.should.equal('First\nSecond');
    });
});
