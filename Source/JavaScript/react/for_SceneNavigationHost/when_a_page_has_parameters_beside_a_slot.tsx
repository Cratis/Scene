// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BindingSourceKind, DestinationReference, ExternalComponent } from '@cratis/scene.model';
import { coreComponents } from '../core';
import { RegisteredComponentProps } from '../renderer';
import { SceneNavigationHost } from '../navigation/SceneNavigationHost';
import { createMemorySceneHistory } from '../navigation/createMemorySceneHistory';
import { SceneNavigationState } from '../navigation/SceneNavigationState';
import { useSceneNavigation } from '../navigation/SceneNavigationContext';

const literal = (value: string) => ({ kind: BindingSourceKind.Literal, path: '', value });
const task = (taskId: string): DestinationReference => ({ screen: 'Task', slot: 'detail', route: 'tasks/{taskId}', routeParameterBindings: { taskId: literal(taskId) } });
const note: DestinationReference = { screen: 'Note', slot: 'notes', route: 'notes/{noteId}', routeParameterBindings: { noteId: literal('N-1') } };
const comment: DestinationReference = { screen: 'Comment', slot: 'comment', route: 'comments/{commentId}', routeParameterBindings: { commentId: literal('C-1') } };
const project: DestinationReference = { screen: 'Project', route: 'projects/{projectId}' };
const otherProject: DestinationReference = { ...project, routeParameterBindings: { projectId: literal('P-2') } };
const people: DestinationReference = { screen: 'People' };
const opened: Record<string, DestinationReference> = { 'Open T-1': task('T-1'), 'Open T-2': task('T-2'), 'Open note': note, 'Open comment': comment, 'Open P-2': otherProject, 'Open people': people };

/** Everything a screen can do or read here, drawn by the page so it stays reachable whatever its slots show. */
function Page({ element, slots }: RegisteredComponentProps) {
    const navigation = useSceneNavigation();
    if (element.properties.main !== true) return <section>{slots.content}</section>;
    return <section>
        {Object.entries(opened).map(([label, destination]) => <button key={label} type='button' onClick={() => navigation.navigate(destination)}>{label}</button>)}
        <button type='button' onClick={() => navigation.closeSlot('detail')}>Close task</button>
        <button type='button' onClick={() => { navigation.navigate(otherProject); navigation.navigate(task('T-1')); }}>Open P-2 with T-1</button>
        <button type='button' onClick={() => navigation.back()}>Back</button>
        <output>{JSON.stringify({ url: navigation.currentUrl, current: navigation.currentParameters, primary: navigation.primaryParameters, slots: navigation.slotParameters })}</output>
        {slots.content}
    </section>;
}

const registry = { ...coreComponents, 'test:page': Page };
const page = (id: string, main: boolean, ...slots: string[]) => ({
    id, componentName: 'test:page', properties: { main }, slots: { content: slots.map(name => ({ id: `${id}.${name}`, componentName: 'core:slot', properties: { name }, slots: {} })) },
}) as unknown as ExternalComponent;
const screens = { Project: page('project', true, 'detail', 'notes'), Task: page('task', false, 'comment'), Note: page('note', false), Comment: page('comment', false), People: page('people', true) };

type History = ReturnType<typeof createMemorySceneHistory>;
const show = (history: History) => render(<SceneNavigationHost screens={screens} initialScreen='Project' registry={registry}
    destinations={[project, task('T-1'), note, comment, people]} history={history} />);
const click = (label: string) => fireEvent.click(screen.getByText(label));
const read = () => JSON.parse(screen.getByRole('status').textContent!);
const storing = (state: SceneNavigationState) => {
    const history = createMemorySceneHistory(state.url);
    history.replace(state);
    return history;
};

describe('when a page has parameters beside a slot', () => {
    let history: History;

    beforeEach(() => {
        history = createMemorySceneHistory('projects/P-1?tab=tasks');
        show(history);
    });
    afterEach(cleanup);

    it('should give one set of parameters to a page without open slots', () =>
        read().should.deep.equal({ url: 'projects/P-1?tab=tasks', current: { projectId: 'P-1', tab: 'tasks' }, primary: { projectId: 'P-1', tab: 'tasks' }, slots: {} }));

    it('should open the slot beside a page opened in the same event handler', () => {
        click('Open P-2 with T-1');
        read().should.deep.equal({ url: 'tasks/T-1', current: { taskId: 'T-1' }, primary: { projectId: 'P-2' }, slots: { detail: { taskId: 'T-1' } } });
        click('Close task');
        read().url.should.equal('projects/P-2');
    });

    describe('and a screen opens in the slot', () => {
        beforeEach(() => click('Open T-1'));

        it('should give each screen its own parameters', () =>
            read().should.deep.equal({ url: 'tasks/T-1', current: { taskId: 'T-1' }, primary: { projectId: 'P-1', tab: 'tasks' }, slots: { detail: { taskId: 'T-1' } } }));

        it('should replace only the parameters of that slot when it shows another record', () => {
            click('Open T-2');
            read().should.deep.equal({ url: 'tasks/T-2', current: { taskId: 'T-2' }, primary: { projectId: 'P-1', tab: 'tasks' }, slots: { detail: { taskId: 'T-2' } } });
        });

        it('should keep the first slot beside a second one', () => {
            click('Open note');
            read().slots.should.deep.equal({ detail: { taskId: 'T-1' }, notes: { noteId: 'N-1' } });
        });

        it('should keep the slot above a screen opened inside it', () => {
            click('Open comment');
            read().should.deep.equal({ url: 'comments/C-1', current: { commentId: 'C-1' }, primary: { projectId: 'P-1', tab: 'tasks' }, slots: { detail: { taskId: 'T-1' }, comment: { commentId: 'C-1' } } });
        });

        it('should return to the address and parameters of the page when the slot closes', () => {
            click('Close task');
            read().should.deep.equal({ url: 'projects/P-1?tab=tasks', current: { projectId: 'P-1', tab: 'tasks' }, primary: { projectId: 'P-1', tab: 'tasks' }, slots: {} });
        });

        it('should close the screen inside the slot with it', () => {
            click('Open comment');
            click('Close task');
            read().slots.should.deep.equal({});
            click('Open T-2');
            read().slots.should.deep.equal({ detail: { taskId: 'T-2' } });
        });

        it('should reopen the slot with its parameters on back', () => {
            click('Close task');
            click('Back');
            read().should.deep.equal({ url: 'tasks/T-1', current: { taskId: 'T-1' }, primary: { projectId: 'P-1', tab: 'tasks' }, slots: { detail: { taskId: 'T-1' } } });
        });

        it('should restore every set of parameters on reload', () => {
            const before = read();
            cleanup();
            show(storing(JSON.parse(JSON.stringify(history.state()))));
            read().should.deep.equal(before);
        });

        it('should give the page the new parameters when it opens another record', () => {
            click('Open P-2');
            read().should.deep.equal({ url: 'projects/P-2', current: { projectId: 'P-2' }, primary: { projectId: 'P-2' }, slots: { detail: { taskId: 'T-1' } } });
        });

        it('should leave no parameters behind when another page opens', () => {
            click('Open people');
            read().primary.should.deep.equal({});
            read().slots.should.deep.equal({});
        });
    });

    describe('and the address opens the slot', () => {
        beforeEach(() => {
            cleanup();
            show(createMemorySceneHistory('tasks/T-1'));
        });

        it('should give the parameters to the slot only', () =>
            read().should.deep.equal({ url: 'tasks/T-1', current: { taskId: 'T-1' }, primary: {}, slots: { detail: { taskId: 'T-1' } } }));

        it('should return to a route of the page without parameters when the slot closes', () => {
            click('Close task');
            read().should.deep.equal({ url: 'Project', current: {}, primary: {}, slots: {} });
        });
    });

    describe('and the entry was stored with one set of parameters', () => {
        beforeEach(() => cleanup());

        it('should give them to the page that was opened', () => {
            show(storing({ screen: 'Project', url: 'projects/P-1', parameters: { projectId: 'P-1' } }));
            click('Open T-1');
            read().primary.should.deep.equal({ projectId: 'P-1' });
        });

        it('should give them to the slot that was opened', () => {
            show(storing({ screen: 'Task', primary: 'Project', slot: 'detail', slots: { detail: 'Task' }, url: 'tasks/T-1', parameters: { taskId: 'T-1' } }));
            read().should.deep.equal({ url: 'tasks/T-1', current: { taskId: 'T-1' }, primary: {}, slots: { detail: { taskId: 'T-1' } } });
        });

        it('should not return to a stored address with unfilled placeholders', () => {
            show(storing({ screen: 'Project', primary: 'Project', slots: {}, url: 'projects/{projectId}', parameters: {} }));
            click('Open T-1');
            click('Close task');
            read().url.should.equal('Project');
        });

        it('should return to a stored address with braces in its query', () => {
            show(storing({ screen: 'Project', url: 'projects/P-1?filter={open}', parameters: { projectId: 'P-1', filter: '{open}' } }));
            click('Open T-1');
            click('Close task');
            read().url.should.equal('projects/P-1?filter={open}');
        });

        it('should use the fields it does have', () => {
            show(storing({ screen: 'Task', primary: 'Project', slot: 'detail', slots: { detail: 'Task' }, url: 'tasks/T-1', parameters: { taskId: 'T-1' }, primaryUrl: 'projects/P-1' }));
            click('Close task');
            read().url.should.equal('projects/P-1');
        });
    });
});
