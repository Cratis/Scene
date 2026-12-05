// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ConfirmAction, InteractionActionKind, NotificationLevel, NotifyAction } from '@cratis/scene.model';
import type { StringMessageValues, StringsResolver } from '../index';
import { InteractionStop, runActions } from '../runActions';
import { pathEchoingContext, RecordingDispatcher } from './given/a_recording_dispatcher';

const key = 'invoices.registered';
const notification: NotifyAction = {
    kind: InteractionActionKind.Notify,
    level: NotificationLevel.Info,
    message: { stringsKey: key },
    arguments: [{ name: 'number', value: { path: 'selected.number' } }],
};

describe('when localizing a notification without a scoped resolver', () => {
    const cases: { name: string; dictionary?: Readonly<Record<string, string>>; text: string }[] = [
        { name: 'a dictionary hit', dictionary: { [key]: 'Invoice registered' }, text: 'Invoice registered' },
        { name: 'a dictionary miss', dictionary: {}, text: key },
        { name: 'no localizer', dictionary: undefined, text: key },
    ];

    for (const { name, dictionary, text } of cases) {
        it(`should keep the existing behavior for ${name}`, async () => {
            const dispatcher = new RecordingDispatcher();
            const calls: string[][] = [];
            const localize = dictionary && ((...args: [key: string]) => {
                calls.push(args);
                return dictionary[args[0]] ?? args[0];
            });

            const run = await runActions([notification], dispatcher, { ...pathEchoingContext, localize });

            calls.should.eql(localize ? [[key]] : []);
            dispatcher.calls.should.eql([`notify:Info:${text}`]);
            run.findings.should.be.empty;
        });
    }
});

describe('when localizing a notification with a scoped resolver', () => {
    it('should pass only its own named scalar values, resolving each binding once in order', async () => {
        const dispatcher = new RecordingDispatcher();
        const bindings = [
            { name: 'number', value: 42 },
            { name: 'extra', value: 'unused' },
            { name: 'zero', value: 0 },
            { name: 'flag', value: false },
            { name: 'empty', value: '' },
            { name: '__proto__', value: 'explicit name' },
            { name: 'missing', value: undefined },
            { name: 'nullValue', value: null },
            { name: 'object', value: { number: 99 } },
            { name: 'array', value: [42] },
            { name: 'infinity', value: Infinity },
            { name: 'nan', value: NaN },
        ];
        const action: NotifyAction = {
            ...notification,
            arguments: bindings.map(({ name }) => ({ name, value: { path: `selected.${name}` } })),
        };
        const paths: string[] = [];
        const messages: { key: string; entries: [string, unknown][]; hasConstructor: boolean }[] = [];

        const run = await runActions([action], dispatcher, {
            resolve: binding => {
                paths.push(binding.path);
                return bindings.find(({ name }) => binding.path === `selected.${name}`)?.value;
            },
            resolveString: (key, values) => {
                messages.push({ key, entries: Object.entries(values), hasConstructor: Reflect.has(values, 'constructor') });
                return `Invoice ${values.number} registered`;
            },
        });

        paths.should.eql(bindings.map(({ name }) => `selected.${name}`));
        messages.should.eql([{
            key,
            entries: [['number', 42], ['extra', 'unused'], ['zero', 0], ['flag', false], ['empty', ''], ['__proto__', 'explicit name']],
            hasConstructor: false,
        }]);
        dispatcher.calls.should.eql(['notify:Info:Invoice 42 registered']);
        run.findings.should.be.empty;
    });

    const successfulResolutions = [{ name: 'host fallback', text: 'An invoice was registered' }, { name: 'empty text', text: '' }];
    for (const { name, text } of successfulResolutions) {
        it(`should dispatch ${name} without trying the legacy localizer`, async () => {
            const dispatcher = new RecordingDispatcher();
            const run = await runActions([notification], dispatcher, {
                ...pathEchoingContext,
                resolveString: () => text,
                localize: () => 'Legacy text',
            });

            dispatcher.calls.should.eql([`notify:Info:${text}`]);
            run.findings.should.be.empty;
        });
    }

    const boundValue = 'private invoice reference';
    const failedResolutions: { name: string; resolveString: StringsResolver }[] = [
        { name: 'returns undefined', resolveString: () => undefined },
        { name: 'throws', resolveString: (_, values) => { throw new Error(`Cannot format ${values.number}`); } },
    ];
    for (const { name, resolveString } of failedResolutions) {
        it(`should report only the key and continue when the resolver ${name}`, async () => {
            const dispatcher = new RecordingDispatcher();
            const next: NotifyAction = { ...notification, arguments: [], message: { text: 'Next' } };
            const calls: StringMessageValues[] = [];
            const run = await runActions([notification, next], dispatcher, {
                resolve: () => boundValue,
                resolveString: (key, values) => {
                    calls.push(values);
                    return resolveString(key, values);
                },
                localize: () => 'Unformatted {number}',
            });

            calls.should.have.lengthOf(1);
            dispatcher.calls.should.eql([`notify:Info:${key}`, 'notify:Info:Next']);
            run.stop.should.equal(InteractionStop.Completed);
            run.findings.map(finding => finding.kind).should.eql(['unresolvedMessage']);
            run.findings[0].detail.should.include(key);
            run.findings[0].detail.should.not.include(boundValue);
        });
    }

    it('should leave literal and bound messages and keyed confirmations on their existing paths', async () => {
        const dispatcher = new RecordingDispatcher();
        const literal: NotifyAction = { ...notification, message: { text: `$strings.${key}` } };
        const bound: NotifyAction = { ...notification, message: { binding: { path: 'selected.message' } } };
        const confirm: ConfirmAction = { kind: InteractionActionKind.Confirm, message: { stringsKey: key } };

        const run = await runActions([literal, bound, confirm], dispatcher, {
            ...pathEchoingContext,
            resolveString: () => 'A scoped translation',
            localize: () => 'Confirm registration?',
        });

        dispatcher.calls.should.eql([`notify:Info:$strings.${key}`, 'notify:Info:<selected.message>', 'confirm:Confirm registration?']);
        run.findings.should.be.empty;
    });
});
