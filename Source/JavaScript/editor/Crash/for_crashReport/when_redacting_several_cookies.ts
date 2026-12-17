// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { redactSecrets } from '../crashReport';

describe('when redacting several cookies', () => {
    const redacted = redactSecrets([
        'Cookie: first=aaa111; second=bbb222; third=ccc333',
        'Set-Cookie: fourth=ddd444; Path=/; HttpOnly',
        'cookie=fifth=eee555; sixth=fff666',
    ].join('\n'));

    ['aaa111', 'bbb222', 'ccc333', 'ddd444', 'eee555', 'fff666'].forEach(value =>
        it(`should not contain ${value}`, () => redacted.should.not.contain(value)));
});
