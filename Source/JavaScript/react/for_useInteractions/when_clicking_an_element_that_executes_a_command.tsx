// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ActionDispatcher, CommandOutcome, InteractionContext, InteractionFinding } from '@cratis/scene.engine';
import { Behavior, InteractionActionKind, InteractionTriggerKind, NotificationLevel, NotifyAction } from '@cratis/scene.model';
import { InteractionScope, useInteractions } from '../interactions';

const calls: string[] = [];

const dispatcher = {
    async executeCommand(command: string, args: Record<string, unknown>): Promise<CommandOutcome> {
        calls.push(`executeCommand:${command}:${JSON.stringify(args)}`);
        return { isSuccess: true };
    },
    navigate: (screenName: string) => { calls.push(`navigate:${screenName}`); },
    navigateBack: () => { calls.push('navigateBack'); },
    openDialog: async () => { calls.push('openDialog'); return { isConfirmed: true }; },
    closeDialog: () => { calls.push('closeDialog'); },
    refreshQuery: async (query: string) => { calls.push(`refreshQuery:${query}`); },
    setState: (target: string) => { calls.push(`setState:${target}`); },
    notify: (level: NotificationLevel, message: string) => { calls.push(`notify:${level}:${message}`); },
    confirm: async () => { calls.push('confirm'); return true; },
    raise: async (trigger: string) => { calls.push(`raise:${trigger}`); },
} satisfies ActionDispatcher;

const context: InteractionContext = { resolve: binding => `<${binding.path}>` };

const cancelOnClick: Behavior = {
    name: 'CancelInvoice',
    bindings: [
        {
            trigger: { kind: InteractionTriggerKind.Click } as never,
            actions: [
                {
                    kind: InteractionActionKind.ExecuteCommand,
                    command: 'CancelInvoice',
                    arguments: [{ name: 'invoiceId', value: { path: 'item.invoiceId' } }],
                    onSuccess: [{ kind: InteractionActionKind.RefreshQuery, query: 'Invoices' }],
                } as never,
            ],
        },
    ],
};

function Button({ behaviors, label = 'Cancel' }: { behaviors?: Behavior[]; label?: string }) {
    const handlers = useInteractions('element', behaviors);
    return <button type="button" {...handlers}>{label}</button>;
}

function renderInScope(behaviors?: Behavior[]) {
    return render(
        <InteractionScope dispatcher={dispatcher} context={context} attachments={[]}>
            <Button behaviors={behaviors} />
        </InteractionScope>
    );
}

describe('when clicking an element that executes a command', () => {
    beforeEach(() => { calls.length = 0; });

    // The whole point of everything beneath this: a document said what a click does, and a click does it.
    it('should execute the command the document declared', async () => {
        renderInScope([cancelOnClick]);

        await userEvent.click(screen.getByRole('button'));

        calls.should.eql(['executeCommand:CancelInvoice:{"invoiceId":"<item.invoiceId>"}', 'refreshQuery:Invoices']);
    });

    it('should not make an element interactive when nothing is attached', async () => {
        renderInScope();

        await userEvent.click(screen.getByRole('button'));
        calls.should.have.lengthOf(0);
    });

    // A handler attached for a trigger the document never mentioned would swallow the event from whatever
    // encloses the element, which is a bug you find by accident and spend an afternoon on.
    it('should attach no handler for a trigger the document does not use', async () => {
        renderInScope([cancelOnClick]);

        await userEvent.dblClick(screen.getByRole('button'));

        // The two clicks a double click is made of still run the click binding - that is what a double click
        // is. What must not happen is a double-click handler existing when no binding asked for one.
        calls.filter(call => call.startsWith('executeCommand')).should.have.lengthOf(2);
    });

    it('should run a behavior attached further out as well as its own', async () => {
        render(
            <InteractionScope
                dispatcher={dispatcher}
                context={context}
                attachments={[{
                    level: 'module',
                    behaviors: [{
                        name: 'ModuleWide',
                        bindings: [{
                            trigger: { kind: InteractionTriggerKind.Click } as never,
                            actions: [{ kind: InteractionActionKind.Notify, level: NotificationLevel.Info, message: { text: 'from the module' } } as never],
                        }],
                    }],
                }]}>
                <Button behaviors={[cancelOnClick]} />
            </InteractionScope>
        );

        await userEvent.click(screen.getByRole('button'));

        calls.should.eql([
            'notify:Info:from the module',
            'executeCommand:CancelInvoice:{"invoiceId":"<item.invoiceId>"}',
            'refreshQuery:Invoices',
        ]);
    });

    it('should not run a binding whose guard is false', async () => {
        render(
            <InteractionScope
                dispatcher={dispatcher}
                // The guard has to actually resolve to false; a context echoing the path would make every
                // guard a non-empty string, and so always true.
                context={{ resolve: () => false }}
                attachments={[]}>
                <Button behaviors={[{
            name: 'Guarded',
            bindings: [{
                trigger: { kind: InteractionTriggerKind.Click } as never,
                condition: { path: 'item.canCancel' },
                actions: [{ kind: InteractionActionKind.ExecuteCommand, command: 'CancelInvoice' } as never],
            }],
                }]} />
            </InteractionScope>
        );

        await userEvent.click(screen.getByRole('button'));
        calls.should.have.lengthOf(0);
    });
});

describe('when localizing a notification in nested interaction scopes', () => {
    const key = 'invoices.registered';
    const notification: NotifyAction = {
        kind: InteractionActionKind.Notify,
        level: NotificationLevel.Info,
        message: { stringsKey: key },
        arguments: [{ name: 'number', value: { path: 'selected.number' } }],
    };
    const notifyOnClick: Behavior = {
        name: 'NotifyOnClick',
        bindings: [{ trigger: { kind: InteractionTriggerKind.Click } as never, actions: [notification] }],
    };

    beforeEach(() => { calls.length = 0; });

    for (const canLocalize of [true, false]) {
        it(`should keep the outer scope intact when the child ${canLocalize ? 'localizes' : 'reports an unresolved message'}`, async () => {
            const findings: InteractionFinding[] = [];
            const childValues: unknown[] = [];
            const outer: InteractionContext = { resolve: () => 42, resolveString: (_, values) => `Outer invoice ${values.number}` };
            const child: InteractionContext = {
                resolve: () => 43,
                resolveString: (_, values) => {
                    childValues.push(values.number);
                    return canLocalize ? `Child invoice ${values.number}` : undefined;
                },
            };
            render(
                <InteractionScope dispatcher={dispatcher} context={outer} attachments={[]}>
                    <InteractionScope dispatcher={dispatcher} context={child} attachments={[]} onFindings={reported => findings.push(...reported)}>
                        <Button behaviors={[notifyOnClick]} label="Child" />
                    </InteractionScope>
                    <Button behaviors={[notifyOnClick]} label="Outer" />
                </InteractionScope>
            );

            await userEvent.click(screen.getByRole('button', { name: 'Child' }));
            await userEvent.click(screen.getByRole('button', { name: 'Outer' }));

            childValues.should.eql([43]);
            calls.should.eql([`notify:Info:${canLocalize ? 'Child invoice 43' : key}`, 'notify:Info:Outer invoice 42']);
            findings.map(finding => finding.kind).should.eql(canLocalize ? [] : ['unresolvedMessage']);
        });
    }
});
