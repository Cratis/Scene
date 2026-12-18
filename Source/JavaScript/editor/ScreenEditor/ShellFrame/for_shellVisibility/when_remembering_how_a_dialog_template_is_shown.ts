// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { DialogPresentation } from '../../Templates/dialogPresentation';
import { ShellSubject, createShellPreference } from '../shellVisibility';

const storeOf = (store = new Map<string, string>()) =>
    createShellPreference({ getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, value); } });

describe('when remembering how a dialog template is shown', () => {
    const preference = storeOf();
    preference.writePresentation!(ShellSubject.DialogTemplate, DialogPresentation.Drawer, 'Confirm');

    it('should remember a drawer for that template', () => preference.readPresentation!(ShellSubject.DialogTemplate, 'Confirm')!.should.equal(DialogPresentation.Drawer));
    it('should keep another dialog template apart', () => (preference.readPresentation!(ShellSubject.DialogTemplate, 'Other') === undefined).should.be.true);
    it('should keep it apart from a screen template of the same name', () => (preference.readPresentation!(ShellSubject.ScreenTemplate, 'Confirm') === undefined).should.be.true);
    it('should keep it apart from the shell template of the same name', () => (preference.readPresentation!(ShellSubject.TheShell, 'Confirm') === undefined).should.be.true);
    it('should keep it apart from a dialog screen', () => (preference.readPresentation!(ShellSubject.DialogScreen) === undefined).should.be.true);
});

describe('when remembering how a dialog template is shown next to the shell and template choices', () => {
    const store = new Map<string, string>();
    const preference = storeOf(store);
    for (const subject of [ShellSubject.DialogTemplate, ShellSubject.ScreenTemplate, ShellSubject.TheShell]) {
        preference.write(subject, true);
        preference.writeTemplate(subject, false);
    }
    preference.writePresentation!(ShellSubject.DialogTemplate, DialogPresentation.Drawer, 'Confirm');

    it('should leave every shell choice as it was', () => [ShellSubject.DialogTemplate, ShellSubject.ScreenTemplate, ShellSubject.TheShell].every(subject => preference.read(subject) === true).should.be.true);
    it('should leave every template choice as it was', () => [ShellSubject.DialogTemplate, ShellSubject.ScreenTemplate, ShellSubject.TheShell].every(subject => preference.readTemplate(subject) === false).should.be.true);
});

describe('when nothing usable is remembered about how a dialog template is shown', () => {
    const unreadable = createShellPreference({ getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } });

    it('should say nothing', () => (storeOf().readPresentation!(ShellSubject.DialogTemplate, 'Confirm') === undefined).should.be.true);
    it('should say nothing for a storage that cannot be read', () => (unreadable.readPresentation!(ShellSubject.DialogTemplate, 'Confirm') === undefined).should.be.true);
    it('should not fail writing to a storage that cannot be written', () => (() => unreadable.writePresentation!(ShellSubject.DialogTemplate, DialogPresentation.Drawer, 'Confirm')).should.not.throw());
    it('should ignore a stored value it does not know', () => (createShellPreference({ getItem: () => 'sideways', setItem: () => undefined }).readPresentation!(ShellSubject.DialogTemplate, 'Confirm') === undefined).should.be.true);
});

describe('when remembering how templates with unusual names are shown', () => {
    const preference = storeOf();
    const loneSurrogate = 'Confirm\uD800';
    preference.writePresentation!(ShellSubject.DialogTemplate, DialogPresentation.Drawer, '');
    preference.writePresentation!(ShellSubject.DialogTemplate, DialogPresentation.Drawer, loneSurrogate);
    preference.writePresentation!(ShellSubject.ScreenTemplate, DialogPresentation.Drawer, 'Layout');
    preference.writePresentation!(ShellSubject.TheShell, DialogPresentation.Dialog, 'Layout');

    it('should keep a template with an empty name apart from no name', () => (preference.readPresentation!(ShellSubject.DialogTemplate) === undefined).should.be.true);
    it('should remember the template with an empty name', () => preference.readPresentation!(ShellSubject.DialogTemplate, '')!.should.equal(DialogPresentation.Drawer));
    it('should remember a name no URI can hold', () => preference.readPresentation!(ShellSubject.DialogTemplate, loneSurrogate)!.should.equal(DialogPresentation.Drawer));
    it('should keep a screen template and the shell of the same name apart', () =>
        [preference.readPresentation!(ShellSubject.ScreenTemplate, 'Layout'), preference.readPresentation!(ShellSubject.TheShell, 'Layout')].should.deep.equal([DialogPresentation.Drawer, DialogPresentation.Dialog]));
});
