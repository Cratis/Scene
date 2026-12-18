// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { defaultScreenEditorStrings } from '../../Defaults/defaultScreenEditorStrings';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { ViewportControls } from '../../Inspector/ViewportControls';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { DialogPresentation, dialogTemplateFrameOf } from '../../Templates/dialogPresentation';
import { createDialogPresentationChoice } from '../dialogPresentationChoice';
import { ShellSubject, createShellPreference } from '../shellVisibility';

const base = createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root'));
const document = { ...base, dialogTemplates: [{ name: 'A', slots: [] }, { name: 'B', slots: [] }] };
const storeOf = (store = new Map<string, string>()) => createShellPreference({ getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, value); } });
const subject = ShellSubject.DialogTemplate;
const frameOf = (choice: ReturnType<typeof createDialogPresentationChoice>, template: string) => dialogTemplateFrameOf(document, template, choice.current(subject, template))!.presentation;
const toggleLabel = (current: DialogPresentation) => {
    const markup = renderToStaticMarkup(createElement(ViewportControls, { windowSize: { width: 800, height: 600 }, available: { width: 1600, height: 1000 }, strings: defaultScreenEditorStrings, onResize: () => undefined, presentation: { current, toggle: () => undefined } }));
    return markup.includes(`aria-label="${defaultScreenEditorStrings.showAsDialog}"`) ? 'dialog' : markup.includes(`aria-label="${defaultScreenEditorStrings.showAsDrawer}"`) ? 'drawer' : 'none';
};

describe('when switching from one dialog template to another and back', () => {
    const store = new Map<string, string>();
    const before = JSON.stringify(document);
    const choice = createDialogPresentationChoice(storeOf(store));
    choice.toggle(subject, 'A');
    const secondChoice = createDialogPresentationChoice(storeOf(store));

    it('should draw A as a drawer', () => frameOf(choice, 'A').should.equal(DialogPresentation.Drawer));
    it('should still draw B as a dialog', () => frameOf(choice, 'B').should.equal(DialogPresentation.Dialog));
    it('should draw A as a drawer again when it is opened again', () => frameOf(choice, 'A').should.equal(DialogPresentation.Drawer));
    it('should draw B as a dialog after a remount', () => frameOf(secondChoice, 'B').should.equal(DialogPresentation.Dialog));
    it('should draw A as a drawer after a remount', () => frameOf(secondChoice, 'A').should.equal(DialogPresentation.Drawer));
    it('should leave the document unchanged', () => JSON.stringify(document).should.equal(before));
});

describe('when the host remembers nothing', () => {
    const choice = createDialogPresentationChoice({ read: () => undefined, write: () => undefined, readTemplate: () => undefined, writeTemplate: () => undefined });
    choice.toggle(subject, 'A');

    it('should still keep the choice for the session', () => frameOf(choice, 'A').should.equal(DialogPresentation.Drawer));
    it('should keep another template as a dialog', () => frameOf(choice, 'B').should.equal(DialogPresentation.Dialog));
});

describe('when the presentation toggle is used', () => {
    const choice = createDialogPresentationChoice(storeOf());

    it('should offer the drawer while it is a dialog', () => toggleLabel(choice.current(subject, 'A')).should.equal('drawer'));
    it('should offer the dialog after it is toggled to a drawer', () => { choice.toggle(subject, 'A'); toggleLabel(choice.current(subject, 'A')).should.equal('dialog'); });
    it('should go back to a dialog when toggled again', () => { choice.toggle(subject, 'A'); frameOf(choice, 'A').should.equal(DialogPresentation.Dialog); });
});
