// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { EditingScopeKind, type SceneDocument } from '@cratis/scene.model';
import { resolveEffectiveConfiguration, resolveTemplateChain, type DescriptorCatalog } from '@cratis/scene.engine';
import { composeEditorScreen } from '../Templates/composeEditorScreen';
import { editingScope } from '../Document/studioScreen';
import { DialogPresentation, dialogTemplateFrameOf } from '../Templates/dialogPresentation';
import { dialogTemplateChain } from '../Outlets/screenOutletChain';
import type { PlayScreen } from './composePlayScreen';

/**
 * What is chosen when a dialog template is drawn as a popup.
 */
export interface DialogTemplatePlayOptions {

    /** Whether the template opens as a dialog or as a drawer. A dialog when not given; it is a choice of the view and is not stored on the template. */
    presentation?: DialogPresentation;

    /** The name of a page screen of the document to draw first, as the backdrop behind the popup. Used by the view; it does not change the composition. */
    over?: string;
}

/**
 * Composes a dialog template of the document as the popup it opens as: its slots' content in slot order, without the slots' names, and the row of
 * actions its outlet offers (the standard one when the template declares none). The document is not rewritten and no screen is made for it.
 *
 * A dialog template the document does not hold - a blueprint's, or a name that is not one - is not composed: the result is `undefined`, as a template
 * preview is when it finds nothing to draw.
 *
 * @param document The document that holds the dialog template.
 * @param catalog The catalog of components, to resolve the configuration the template's levels gave them.
 * @param dialogTemplate The name of the dialog template.
 * @param options The presentation, and the screen to draw behind the popup.
 * @returns The screen to play, or `undefined` when the document holds no dialog template of that name.
 */
export function composeDialogTemplatePlay(document: SceneDocument, catalog: DescriptorCatalog, dialogTemplate: string, options: DialogTemplatePlayOptions = {}): PlayScreen | undefined {
    const template = (document.dialogTemplates ?? []).find(candidate => candidate.name === dialogTemplate);
    const dialog = dialogTemplateFrameOf(document, dialogTemplate, options.presentation ?? DialogPresentation.Dialog);
    if (!template || !dialog) return undefined;

    const composition = composeEditorScreen(document, dialogTemplate, { unlabelledSections: true });
    const outlets = dialogTemplateChain(template);
    const chain = resolveTemplateChain(document, editingScope(dialogTemplate, true, EditingScopeKind.DialogTemplate));
    const configuration = document.instanceContributions.length > 0
        ? resolveEffectiveConfiguration(chain, document.instanceContributions, catalog)
        : undefined;
    return { element: composition.element, configuration, dialog, outlets };
}
