// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, screen } from '@testing-library/react';
import { renderInput } from '../for_inputs/given';

describe('when formatting a number input', () => {
    afterEach(cleanup);

    const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Amount' });

    it('should be named by its aria label', () => {
        renderInput('inputNumber', { ariaLabel: 'Amount' });
        field().isConnected.should.equal(true);
    });

    it('should group digits for the locale', () => {
        renderInput('inputNumber', { ariaLabel: 'Amount', value: 1234567, locale: 'en-US' });
        field().value.should.equal('1,234,567');
    });

    // The bounds are enforced when an edit is committed, so typing past either one settles on it.
    for (const [typed, settled] of [['99', '10'], ['0', '1']]) {
        it(`should settle ${typed} on ${settled} between min 1 and max 10`, () => {
            renderInput('inputNumber', { ariaLabel: 'Amount', value: 5, min: 1, max: 10 });
            fireEvent.change(field(), { target: { value: typed } });
            fireEvent.blur(field());
            field().value.should.equal(settled);
        });
    }

    // The library has no currency style: the amount is a plain number with two fraction digits, never a faked symbol.
    for (const properties of [{ mode: 'currency', currency: 'USD' }, { mode: 'currency' }, { currency: 'EUR' }]) {
        it(`should show ${JSON.stringify(properties)} as a plain two-digit number`, () => {
            renderInput('inputNumber', { ariaLabel: 'Amount', value: 1234.5, locale: 'en-US', ...properties });
            field().value.should.equal('1,234.50');
        });
    }
});
