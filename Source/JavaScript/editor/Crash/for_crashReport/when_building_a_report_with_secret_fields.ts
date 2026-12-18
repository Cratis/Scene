// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { crashReportRequest, crashReportUrl } from '../crashReport';

describe('when building a report with secret fields', () => {
    const cases = [
        { format: 'an API key after a cookie header', message: 'Cookie: a=demo; b=secondCookie;\nX-Api-Key: demoValue', secrets: /a=demo|secondCookie|demoValue/ },
        { format: 'an API key after an authorization header', message: 'Authorization: demoAuth\nX-Api-Key: demoValue', secrets: /demoAuth|demoValue/ },
        { format: 'a cookie inside a password field', message: '{"password":"demoPrefix cookie=demo"}', secrets: /demoPrefix|cookie=demo/ },
        { format: 'a folded cookie header', message: 'Cookie: a=one;\r\n b=two; c=three', secrets: /a=one|b=two|c=three/ },
        { format: 'a quoted cookie field', message: '{"Cookie":"a=one"}', secrets: /a=one/ },
    ];

    cases.forEach(({ format, message, secrets }) => {
        describe(`with ${format}`, () => {
            const error = new Error(message);
            const context = { surface: 'The preview' };
            const url = new URL(crashReportUrl(error, context));
            const { details } = crashReportRequest(error, context);

            it('should not expose a secret in the technical detail', () => details.should.not.match(secrets));
            ['title', 'body'].forEach(field => {
                it(`should not expose a secret in the ${field}`, () => url.searchParams.get(field)!.should.not.match(secrets));
            });
        });
    });
});
