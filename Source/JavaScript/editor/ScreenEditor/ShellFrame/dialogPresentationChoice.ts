// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { DialogPresentation } from '../Templates/dialogPresentation';
import type { ShellPreference, ShellSubject } from './shellVisibility';

// How each dialog template being authored is drawn, by the template's name: what was chosen this session, else what the preference remembers, else a dialog.
// A view choice only - nothing is written to the document.
export interface DialogPresentationChoice {
    current(subject: ShellSubject, template: string | undefined): DialogPresentation;
    toggle(subject: ShellSubject, template: string | undefined): DialogPresentation;
}

export function createDialogPresentationChoice(preference: ShellPreference): DialogPresentationChoice {
    const session = new Map<string, DialogPresentation>();
    const keyOf = (subject: ShellSubject, template: string | undefined) => JSON.stringify([subject, template ?? null]);
    const current = (subject: ShellSubject, template: string | undefined) => session.get(keyOf(subject, template)) ?? preference.readPresentation?.(subject, template) ?? DialogPresentation.Dialog;
    return {
        current,
        toggle: (subject, template) => {
            const next = current(subject, template) === DialogPresentation.Drawer ? DialogPresentation.Dialog : DialogPresentation.Drawer;
            session.set(keyOf(subject, template), next);
            preference.writePresentation?.(subject, next, template);
            return next;
        },
    };
}
