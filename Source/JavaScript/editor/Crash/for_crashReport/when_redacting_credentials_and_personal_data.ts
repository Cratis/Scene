// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { redactSecrets } from '../crashReport';

const fixtureValue = 'example-value-238';
const frame = '    at ExampleComponent (app.js:12:34)';

const credentialKeys = [
    'token', 'access token', 'access_token', 'id token', 'idToken', 'refresh token', 'refresh-token',
    'secret', 'client secret', 'clientSecret', 'password', 'passwd', 'pwd',
    'api key', 'apiKey', 'api-key', 'api_key', 'private key', 'privateKey',
    'connection string', 'connectionString', 'credentials', 'x-api-key',
];
const jsonKeys = ['x-api-key', 'privateKey', 'private_key', 'connectionString', 'credentials', 'apiKey'];
const connectionKeys = ['Password', 'Pwd', 'User Id', 'User ID', 'Uid', 'AccountKey', 'SharedAccessKey', 'SharedAccessSignature'];
const schemes = ['mongodb', 'mongodb+srv', 'postgres', 'postgresql', 'redis', 'amqp', 'https'];
const homePrefixes = ['/Users/', '/home/', 'C:\\Users\\', 'C:/Users/'];
const address = 'sample.user+reports@example.test';
const affixedAssignments = ['DB_PASSWORD=', 'AWS_SECRET_ACCESS_KEY=', 'sessionToken=', 'secretKey=', 'passphrase=', 'MY_API_KEY: '];

const cases = [
    ...credentialKeys.flatMap(key => [': ', ' : '].map(separator => ({
        format: `an unquoted ${key} field with ${JSON.stringify(separator)}`,
        text: `Request failed: ${key}${separator}${fixtureValue}`,
        secret: fixtureValue,
        kept: 'Request failed:',
    }))),
    ...[
        { assignment: 'password: ', suffix: '' },
        { assignment: 'password: ', suffix: '; status=failed' },
        { assignment: 'password: ', suffix: ', status: failed' },
        { assignment: 'password: ', suffix: '} status: failed' },
        { assignment: 'Password=', suffix: '' },
    ].map(({ assignment, suffix }) => ({
        format: `an unquoted multi-word ${assignment.trim()} value followed by ${suffix[0] ?? 'a line ending'}`,
        text: `${assignment}first middle last${suffix}`,
        secret: 'last',
        kept: `${assignment}[redacted]${suffix}`,
    })),
    ...affixedAssignments.map(assignment => ({
        format: `a credential field written as ${assignment.trim()}`,
        text: `${assignment}${fixtureValue}; status=failed`,
        secret: fixtureValue,
        kept: `${assignment}[redacted]; status=failed`,
    })),
    ...['PRIVATE KEY', 'ENCRYPTED PRIVATE KEY', 'RSA PRIVATE KEY', 'OPENSSH PRIVATE KEY'].map(label => ({
        format: `a ${label} PEM block`,
        text: `privateKey: -----BEGIN ${label}-----\n${fixtureValue}\nSecondLine\n-----END ${label}-----`,
        secret: fixtureValue,
        kept: 'privateKey: [redacted-pem]',
    })),
    ...jsonKeys.map(key => ({
        format: `a JSON ${key} field`,
        text: JSON.stringify({ [key]: fixtureValue, status: 'failed' }),
        secret: fixtureValue,
        kept: '"status":"failed"',
    })),
    ...['password:', 'apiKey:', 'token='].map(assignment => ({
        format: `a single-quoted ${assignment} value in JavaScript`,
        text: `{ ${assignment}'${fixtureValue} contains \\'quotes\\' and spaces', status: 'failed' }`,
        secret: fixtureValue,
        kept: `{ ${assignment}'[redacted]', status: 'failed' }`,
    })),
    ...connectionKeys.map(key => ({
        format: `a connection string with ${key}`,
        text: `Host=db.example;${key}=${fixtureValue};Catalog=demo`,
        secret: fixtureValue,
        kept: 'Catalog=demo',
    })),
    ...['AccountKey', 'apiKey'].map(key => ({
        format: `${key} at the start of the text and of a later line`,
        text: `${key}=${fixtureValue}\n${key}=${fixtureValue}`,
        secret: fixtureValue,
        kept: `${key}=[redacted]`,
    })),
    ...schemes.map(scheme => ({
        format: `userinfo in a ${scheme} URL`,
        text: `${scheme}://example-user:${fixtureValue}@db.example:1234/demo`,
        secret: `example-user:${fixtureValue}`,
        kept: `${scheme}://[redacted]@db.example:1234/demo`,
    })),
    {
        format: 'a connection string with a user ID containing a space at the end',
        text: 'Host=db.example;User Id=Example Person',
        secret: 'Person',
        kept: 'Host=db.example;User Id=[redacted]',
    },
    ...['', 'SharedAccessSignature '].map(prefix => ({
        format: `a ${prefix ? 'prefixed ' : ''}SAS value with ampersand-separated fields`,
        text: `SharedAccessSignature=${prefix}sv=1&resource=${fixtureValue};Catalog=demo`,
        secret: fixtureValue,
        kept: 'Catalog=demo',
    })),
    {
        format: 'a one-character Bearer token',
        text: 'Request failed: Bearer Z',
        secret: 'Bearer Z',
        kept: 'Request failed: Bearer [redacted]',
    },
    {
        format: 'a bare Basic credential',
        text: `Request failed: Basic ${btoa('example:sample')}`,
        secret: btoa('example:sample'),
        kept: 'Request failed: Basic [redacted]',
    },
    {
        format: 'an email address',
        text: `Report for ${address} failed.`,
        secret: address,
        kept: 'Report for [redacted-email] failed.',
    },
    ...['', ' is unavailable', ': access denied'].map(suffix => ({
        format: `a home directory without a trailing slash followed by ${suffix || 'the line ending'}`,
        text: `/Users/ExampleUser${suffix}`,
        secret: 'ExampleUser',
        kept: `/Users/[user]${suffix}`,
    })),
    ...homePrefixes.map(prefix => {
        const suffix = prefix.endsWith('\\') ? '\\src\\app.js' : '/src/app.js';
        return {
            format: `a home directory starting with ${prefix}`,
            text: `    at bootstrap (${prefix}Example User${suffix}:1:2)`,
            secret: 'Example User',
            kept: `${prefix}[user]${suffix}:1:2`,
        };
    }),
];

describe('when redacting personal data around ordinary stack frames and package versions', () => {
    const references = [
        '    at passwordField (src/tokenizer.ts:12:34)',
        '    at render (.pnpm/react-dom@18.3.1_x/react-dom.js:12:34)',
        '@cratis/arc@1.2.3',
        'node_modules/.pnpm/a@1.0.0/',
    ];
    const redacted = redactSecrets([...references, `Report for ${address}`].join('\n'));

    references.forEach(reference => {
        it(`should keep ${reference.trim()}`, () => redacted.should.contain(reference));
    });
    it('should still remove the email address', () => redacted.should.not.contain(address));
});

describe('when the home directory is at the very end of the report', () => {
    const redacted = redactSecrets('Failed to read /Users/ExampleUser');

    it('should omit the user name while keeping the path prefix', () => redacted.should.equal('Failed to read /Users/[user]'));
});

describe('when an empty credential is followed by a new line', () => {
    const redacted = redactSecrets(`Request failed: token : \n${frame}`);

    it('should not treat the next line as the value', () => redacted.should.contain(frame));
});

describe('when redacting credentials and personal data', () => {
    cases.forEach(({ format, text, secret, kept }) => {
        describe(`with ${format}`, () => {
            const redacted = redactSecrets(`${text}\n${frame}`);

            it('should leave no sensitive value', () => redacted.should.not.contain(secret));
            it('should keep the surrounding text', () => redacted.should.contain(kept));
            it('should keep the stack frame', () => redacted.should.contain(frame));
        });
    });
});
