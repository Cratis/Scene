// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { crashLogMessage, redactSecrets } from '../crashReport';

// Sample values are assembled at run time so the source holds no key-shaped literals.
const sample = (prefix: string, alphabet: string, length: number): string =>
    prefix + Array.from({ length }, (_, index) => alphabet[(index * 7) % alphabet.length]).join('');
const alphanumeric = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const hex = '0123456789abcdef';
const user = 'ExampleUser';

const homeFolders = [
    { form: 'a JSON-escaped Windows path', text: `"C:\\\\Users\\\\${user}\\\\src\\\\app.js"` },
    { form: 'repeated separators', text: `C:\\\\\\\\Users\\\\\\\\${user}\\\\\\\\app.js` },
    { form: 'doubled slashes', text: `file:////Users//${user}//src/app.js` },
    { form: 'a URL-encoded path', text: `file:///C%3A%5CUsers%5C${user}%5Capp.js` },
    { form: 'a double URL-encoded path', text: `/open?path=%252FUsers%252F${user}%252Fapp.js` },
    { form: 'a network-share home folder', text: `\\\\fileserver\\home$\\${user}\\app.js` },
    { form: 'a network-share users folder', text: `\\\\fileserver\\Users\\${user}\\app.js` },
    { form: 'a network-share homes folder', text: `//fileserver/homes/${user}/app.js` },
    { form: 'a hidden per-user share', text: `\\\\fileserver\\${user}$\\app.js` },
    { form: 'a hidden per-user share with forward slashes', text: `//fileserver/${user}$/app.js` },
    { form: 'a URL-encoded name with a space at the end of the path', text: `C:/Users/${user}%20Smith` },
    { form: 'a quoted path that ends with the user name', text: `{"home":"/home/${user}","ok":true}` },
];

describe('when redacting home folders in escaped, encoded and shared forms', () => {
    homeFolders.forEach(({ form, text }) => {
        describe(`with ${form}`, () => {
            const redacted = redactSecrets(text);

            it('should omit the user name', () => redacted.should.not.contain(user));
            it('should keep a placeholder', () => redacted.should.contain('[user]'));
        });
    });

    describe('with a quoted path that ends with the user name', () => {
        it('should keep the rest of the JSON', () => redactSecrets(`{"home":"/home/${user}","ok":true}`).should.equal('{"home":"/home/[user]","ok":true}'));
    });
});

const providerKeys = [
    { provider: 'Stripe', key: sample('sk' + '_live_', alphanumeric, 24) },
    { provider: 'Stripe restricted', key: sample('rk' + '_test_', alphanumeric, 24) },
    { provider: 'Stripe webhook', key: sample('wh' + 'sec_', alphanumeric, 32) },
    { provider: 'Google API', key: sample('AI' + 'za', alphanumeric, 35) },
    { provider: 'Google OAuth', key: sample('ya' + '29.', alphanumeric, 40) },
    { provider: 'AWS temporary', key: sample('AS' + 'IA', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', 16) },
    { provider: 'GitLab', key: sample('gl' + 'pat-', alphanumeric, 20) },
    { provider: 'npm', key: sample('np' + 'm_', alphanumeric, 36) },
    { provider: 'Hugging Face', key: sample('h' + 'f_', alphanumeric, 34) },
    { provider: 'Slack app', key: sample('xa' + 'pp-1-', alphanumeric, 30) },
    { provider: 'SendGrid', key: `${sample('S' + 'G.', alphanumeric, 22)}.${sample('', alphanumeric, 43)}` },
    { provider: 'Shopify', key: sample('sh' + 'pat_', hex, 32) },
    { provider: 'PyPI', key: sample('py' + 'pi-', alphanumeric, 60) },
    { provider: 'DigitalOcean', key: sample('do' + 'p_v1_', hex, 64) },
    { provider: 'Mailgun', key: sample('ke' + 'y-', hex, 32) },
    { provider: 'Atlassian', key: sample('AT' + 'ATT3', alphanumeric, 40) },
    { provider: 'Postman', key: `${sample('PM' + 'AK-', hex, 24)}-${sample('', hex, 34)}` },
    { provider: 'Linear', key: sample('li' + 'n_api_', alphanumeric, 40) },
];

describe('when redacting provider keys', () => {
    providerKeys.forEach(({ provider, key }) => {
        describe(`with a ${provider} key`, () => {
            const redacted = redactSecrets(`Request failed with ${key} (retry)`);

            it('should replace the key', () => redacted.should.equal('Request failed with [redacted-key] (retry)'));
        });
    });
});

describe('when redacting URL-encoded credentials and addresses', () => {
    const token = sample('', alphanumeric, 32);
    const forms = [
        { form: 'an encoded Bearer value', text: `Authorization%3A%20Bearer%20${token}`, secret: token },
        { form: 'an encoded key=value field', text: `next=%2Fcallback%3Fpassword%3D${token}%26page%3D2`, secret: token },
        { form: 'a double encoded key=value field', text: `next=%252Fcallback%253Fclient_secret%253D${token}`, secret: token },
        { form: 'an encoded email address', text: 'redirect=%2Fprofile%3Femail%3Dexample.person%40example.com', secret: 'example.person' },
        { form: 'an encoded run that is not valid UTF-8', text: `token%3D${token}%FF`, secret: token },
        { form: 'an encoded Bearer value with an encoded plus', text: `Bearer demo%2B${token}`, secret: token },
        { form: 'a value with an encoded ampersand', text: `?token=demo%26${token}&page=2`, secret: token },
        { form: 'user info with an encoded slash', text: `https://example:pa%2F${token}@host/`, secret: token },
        { form: 'an encoded email address followed by bytes that are not valid UTF-8', text: 'a%40b.%E4%B8%AD%E5%9B%BD%FF', secret: 'a@b' },
    ];

    forms.forEach(({ form, text, secret }) => {
        describe(`with ${form}`, () => {
            it('should remove the value', () => redactSecrets(text).should.not.contain(secret));
        });
    });
});

describe('when a home folder is followed by an encoded separator', () => {
    it('should keep the rest of the path', () => redactSecrets(`C:/Users/${user}%2Fapp.js`).should.equal('C:/Users/[user]/app.js'));
});

describe('when a key is followed by a suffix', () => {
    const key = sample('gh' + 'p_', alphanumeric, 36);

    it('should still replace the key', () => redactSecrets(`${key}-prod`).should.equal('[redacted-key]-prod'));
});

describe('when redacting a long run of separators', () => {
    const started = performance.now();
    redactSecrets('/'.repeat(32768) + 'x');

    it('should finish quickly', () => (performance.now() - started).should.be.below(500));
});

describe('when describing a thrown value that cannot be converted to text', () => {
    const message = crashLogMessage(Object.create(null), 'The preview');

    it('should still name the surface', () => message.should.contain('The preview'));
});

describe('when describing a crash for the console', () => {
    const token = sample('', alphanumeric, 32);
    const message = crashLogMessage(new TypeError(`Cannot read /Users/${user}/app.js with Bearer ${token}`), 'The preview');

    it('should name the surface and the error type', () => message.should.contain('The preview: TypeError: Cannot read'));
    it('should omit the user name', () => message.should.not.contain(user));
    it('should omit the token', () => message.should.not.contain(token));
    it('should leave out the stack', () => message.should.not.contain('\n'));
});
