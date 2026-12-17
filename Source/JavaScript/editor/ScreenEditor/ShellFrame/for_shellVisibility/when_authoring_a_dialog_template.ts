// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { ShellSubject, shellCanFrame, shellSubjectOf } from '../shellVisibility';

const base = createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root'));
const withDialog = { ...base, dialogTemplates: [{ name: 'Confirm', slots: [] }] };
const withBoth = { ...withDialog, screenTemplates: [{ name: 'Confirm', slots: [{ name: 'content' }] }] };

describe('when authoring a dialog template', () => {
    it('should be a dialog template subject', () => shellSubjectOf(withDialog, 'Confirm', 'AppShell').should.equal(ShellSubject.DialogTemplate));
    it('should be a screen template when a screen template holds the same name', () => shellSubjectOf(withBoth, 'Confirm', 'AppShell').should.equal(ShellSubject.ScreenTemplate));
    it('should not offer the shell around it', () => shellCanFrame(ShellSubject.DialogTemplate).should.be.false);
});
