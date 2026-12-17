// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { EditingScopeKind, type EditingScope, type Layout, type Panel, type SceneDocument, type SceneElement } from '@cratis/scene.model';

// The one layout every authored screen and template uses: a single content slot, filled by the root panel.
export const studioLayout: Layout = { name: 'StudioScreen', slots: [{ name: 'content' }] };

export const contentSlot = 'content';
export const screenName = 'Screen';
export const templateRootId = 'template-root';
export const screenRootId = 'screen-root';

const emptyDocument = (): SceneDocument => ({
    layouts: [studioLayout],
    screenTemplates: [],
    dialogTemplates: [],
    screens: [],
    exposures: [],
    instanceContributions: [],
});

// A document holding one authored screen whose content is the given root.
export function createScreenDocument(root: SceneElement, template?: string): SceneDocument {
    return {
        ...emptyDocument(),
        screens: [{ name: screenName, layout: studioLayout.name, slotContent: { [contentSlot]: [root] }, forms: [], contributions: [], ...(template ? { screenTemplate: template } : {}) }],
    };
}

// A document holding one screen template whose content is the given root.
export function createTemplateDocument(name: string, root: SceneElement, fitsSlot?: string): SceneDocument {
    return {
        ...emptyDocument(),
        screenTemplates: [{ name, slots: [{ name: contentSlot }], content: { [contentSlot]: [root] }, ...(fitsSlot ? { fitsSlot } : {}) }],
    };
}

// A document holding one dialog template with a single content slot and nothing in it - what the dialog template list adds.
export function createDialogTemplateDocument(name: string): SceneDocument {
    return { ...emptyDocument(), dialogTemplates: [{ name, slots: [{ name: contentSlot }], behaviors: [] }] };
}

// The root of the authored screen, or of the named template.
export function authoredRoot(document: SceneDocument, template?: string): Panel | undefined {
    const content = template === undefined
        ? document.screens.find(screen => screen.name === screenName)?.slotContent
        : (document.screenTemplates.find(candidate => candidate.name === template) ?? (document.dialogTemplates ?? []).find(candidate => candidate.name === template))?.content;
    return content?.[contentSlot]?.[0] as Panel | undefined;
}

// What kind of template a name is in the document: a screen template wins a name that both kinds hold.
export function templateKindOf(document: Pick<SceneDocument, 'screenTemplates' | 'dialogTemplates'>, name: string | undefined): EditingScopeKind.ScreenTemplate | EditingScopeKind.DialogTemplate | undefined {
    if (name === undefined) return undefined;
    if (document.screenTemplates.some(template => template.name === name)) return EditingScopeKind.ScreenTemplate;
    return (document.dialogTemplates ?? []).some(template => template.name === name) ? EditingScopeKind.DialogTemplate : undefined;
}

// The scope an author edits in: the screen itself, or - when authoring a template - that template (a dialog template when `kind` says so).
export function editingScope(template?: string, authoringTemplate = false, kind: EditingScopeKind.ScreenTemplate | EditingScopeKind.DialogTemplate = EditingScopeKind.ScreenTemplate): EditingScope {
    if (authoringTemplate && template !== undefined && kind === EditingScopeKind.DialogTemplate) return { kind: EditingScopeKind.DialogTemplate, name: template };
    return authoringTemplate && template !== undefined
        ? { kind: EditingScopeKind.ScreenTemplate, name: template, layout: studioLayout.name }
        : { kind: EditingScopeKind.Screen, name: screenName };
}
