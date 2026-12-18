// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { DialogPresentation } from '../../Templates/dialogPresentation';
import { ShellSubject, createShellPreference } from '../shellVisibility';

const storeOf = () => {
    const store = new Map<string, string>();
    return createShellPreference({ getItem: key => store.get(key) ?? null, setItem: (key, value) => { store.set(key, value); } });
};

describe('when remembering how a dialog template is shown', () => {
    const preference = storeOf();
    preference.writePresentation!(ShellSubject.DialogTemplate, DialogPresentation.Drawer);

    it('should remember a drawer for a dialog template', () => preference.readPresentation!(ShellSubject.DialogTemplate)!.should.equal(DialogPresentation.Drawer));
    it('should keep it apart from a screen template', () => (preference.readPresentation!(ShellSubject.ScreenTemplate) === undefined).should.be.true);
    it('should keep it apart from a dialog screen', () => (preference.readPresentation!(ShellSubject.DialogScreen) === undefined).should.be.true);
    it('should keep it apart from the shell choice', () => (preference.read(ShellSubject.DialogTemplate) === undefined).should.be.true);
});

describe('when nothing is remembered about how a dialog template is shown', () => {
    it('should say nothing', () => (storeOf().readPresentation!(ShellSubject.DialogTemplate) === undefined).should.be.true);
    it('should say nothing for a storage that cannot be read', () => (createShellPreference(undefined).readPresentation!(ShellSubject.DialogTemplate) === undefined).should.be.true);
    it('should ignore a stored value it does not know', () => {
        const preference = createShellPreference({ getItem: () => 'sideways', setItem: () => undefined });
        (preference.readPresentation!(ShellSubject.DialogTemplate) === undefined).should.be.true;
    });
});
