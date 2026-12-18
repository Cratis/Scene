// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { crashReportUrl } from '../crashReport';

describe('when building a report from a long surface label', () => {
    // An emoji (two UTF-16 units) straddles the title's limit.
    const prefix = 'x'.repeat(119);
    const url = new URL(crashReportUrl(new Error('Failed'), { surface: `${prefix}😀 tail` }));

    it('should shorten the title without splitting the emoji', () => url.searchParams.get('title')!.should.equal(prefix));
    it('should keep the full label in the summary', () => url.searchParams.get('body')!.should.contain(`${prefix}😀 tail`));

    const loneSurrogateCases = [
        { position: 'at the title limit', padding: 119, field: 'title' },
        { position: 'past the title limit', padding: 120, field: 'body' },
    ];

    loneSurrogateCases.forEach(({ position, padding, field }) => {
        it(`should replace a lone low surrogate ${position} in the ${field}`, () => {
            const surface = `${'x'.repeat(padding)}\uDE00 tail`;
            const address = new URL(crashReportUrl(new Error('Failed'), { surface }));
            address.searchParams.get(field)!.should.contain('\uFFFD');
        });
    });
});
