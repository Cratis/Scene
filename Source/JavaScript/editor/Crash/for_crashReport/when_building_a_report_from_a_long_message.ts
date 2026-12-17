// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { crashReportRequest, crashReportUrl } from '../crashReport';

describe('when building a report from a long message', () => {
    const context = { surface: 'The preview' };
    const secret = 'zzsecretvaluezz0123';
    const prefix = 'The preview crashed: ';

    // The bearer value begins before the title's limit and ends after it, leaving only five characters inside.
    const bearerPrefix = ' Bearer ';
    const cut = crashReportRequest(new Error(`${'x'.repeat(120 - prefix.length - bearerPrefix.length - 5)}${bearerPrefix}${secret}`), context);

    // An emoji (two UTF-16 units) straddles the limit.
    const emojiMessage = `${'x'.repeat(120 - prefix.length - 1)}😀 tail`;
    let address = '';
    let thrown: unknown;
    try { address = crashReportUrl(new Error(emojiMessage), context); } catch (error) { thrown = error; }

    it('should leave no part of a redacted value in the title', () => cut.title.should.not.contain(secret.slice(0, 5)));
    it('should not throw for an emoji on the boundary', () => (thrown === undefined).should.be.true);
    it('should produce an address for an emoji on the boundary', () => address.should.contain('title='));

    const loneSurrogateCases = [
        { position: 'at the title limit', padding: 120 - prefix.length - 1, field: 'title' },
        { position: 'past the title limit', padding: 120 - prefix.length, field: 'body' },
    ];

    loneSurrogateCases.forEach(({ position, padding, field }) => {
        it(`should replace a lone low surrogate ${position} in the ${field}`, () => {
            const message = `${'x'.repeat(padding)}\uDE00 tail`;
            const url = new URL(crashReportUrl(new Error(message), context));
            url.searchParams.get(field)!.should.contain('\uFFFD');
        });
    });
});
