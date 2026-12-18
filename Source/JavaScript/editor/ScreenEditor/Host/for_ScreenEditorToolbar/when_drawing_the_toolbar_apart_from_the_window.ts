// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { defaultScreenEditorStrings } from '../../Defaults/defaultScreenEditorStrings';
import { DialogPresentation } from '../../Templates/dialogPresentation';
import { ScreenEditorToolbar, type ScreenEditorToolbarProps } from '../ScreenEditorWindow';

const strings = defaultScreenEditorStrings;
const controller = { isDirty: true, selectedId: undefined, canRemove: () => false, canUndo: true, canRedo: false, document: {} } as unknown as ScreenEditorToolbarProps['controller'];
const shell = { available: true, shown: false, toggle: () => undefined, template: { available: false, shown: false, toggle: () => undefined }, peekingName: '', navigate: () => undefined, back: () => undefined } as unknown as ScreenEditorToolbarProps['shell'];
const windowState = { size: { width: 1280, height: 800 }, setSize: () => undefined, isInspectorOpen: true, toggleInspector: () => undefined, available: { width: 1600, height: 1000 } };

const draw = (extra: Partial<ScreenEditorToolbarProps> = {}) => renderToStaticMarkup(createElement(ScreenEditorToolbar, { controller, strings, window: windowState, shell, ...extra }));

describe('when drawing the toolbar apart from the window', () => {
    const markup = draw();

    it('should draw undo, redo and delete', () => [strings.undo, strings.redo, strings.deleteElement].every(label => markup.includes(`aria-label="${label}"`)).should.be.true);
    it('should draw the inspector toggle', () => markup.should.contain(strings.closeInspector));
    it('should draw the shell toggle the shell offers', () => markup.should.contain(strings.showApplicationShell));
    it('should say the changes are unsaved', () => markup.should.contain(strings.unsavedChanges));
    it('should draw the device presets', () => markup.should.contain(strings.desktopPreview));
});

describe('when the toolbar is asked to leave out what the host says itself', () => {
    const markup = draw({ showSaveState: false, showViewportPresets: false, showViewportSize: false });

    it('should say nothing about saving', () => markup.should.not.contain('studio-screen-editor-window__state'));
    it('should draw no device presets', () => markup.should.not.contain(strings.desktopPreview));
    it('should draw no size', () => markup.should.not.contain('studio-editor-viewport-controls__size'));
    it('should still draw the shell toggle', () => markup.should.contain(strings.showApplicationShell));
});

describe('when the screen is open to be read', () => {
    const markup = draw({ readOnly: true });

    it('should offer no undo', () => markup.should.not.contain(`aria-label="${strings.undo}"`));
});

describe('when a dialog template is authored', () => {
    const withPresentation = (current: DialogPresentation) => draw({ shell: { ...shell, presentation: { current, toggle: () => undefined } } as unknown as ScreenEditorToolbarProps['shell'] });

    it('should offer the drawer while it is shown as a dialog', () => withPresentation(DialogPresentation.Dialog).should.contain(`aria-label="${strings.showAsDrawer}"`));
    it('should offer the dialog while it is shown as a drawer', () => withPresentation(DialogPresentation.Drawer).should.contain(`aria-label="${strings.showAsDialog}"`));
    it('should offer the host\'s own words when it supplies them', () => draw({ strings: { ...strings, showAsDrawer: 'Slide in' }, shell: { ...shell, presentation: { current: DialogPresentation.Dialog, toggle: () => undefined } } as unknown as ScreenEditorToolbarProps['shell'] }).should.contain('aria-label="Slide in"'));
    it('should fall back to the defaults when the host\'s strings lack them', () => draw({ strings: { ...strings, showAsDrawer: undefined }, shell: { ...shell, presentation: { current: DialogPresentation.Dialog, toggle: () => undefined } } as unknown as ScreenEditorToolbarProps['shell'] }).should.contain('aria-label="Show as drawer"'));
    it('should offer no toggle for any other subject', () => draw().should.not.contain('data-studio-presentation-toggle'));
});
