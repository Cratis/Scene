// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { EditingScopeKind, type DialogTemplate } from '@cratis/scene.model';
import { defaultScreenEditorStrings } from '../Defaults/defaultScreenEditorStrings';
import { contentSlot, templateKindOf } from '../Document/studioScreen';
import type { ScreenEditorController } from '../Host/ScreenEditorController';
import type { ScreenEditorStrings } from './ScreenEditorStrings';
import { SlotListEditor } from './SlotListEditor';
import { OutletListEditor } from './OutletListEditor';
import { defaultDesignModeStrings } from '../DesignMode/DesignModeStrings';
import { withTemplateOutlets } from '../Outlets/outletDocument';
import { nextElementId } from '../Host/nextElementId';
import { withSlotChange } from './slotNames';

export interface DialogTemplatePropertiesProps {
    controller: ScreenEditorController;
    strings: ScreenEditorStrings;
    disabled: boolean;

    // The name of the dialog template being authored.
    template: string;
}

// What the inspector shows of a dialog template being authored: its display name, the slots it offers and the outlets it declares.
export const DialogTemplateProperties = ({ controller, strings, disabled, template: name }: DialogTemplatePropertiesProps) => {
    const text = strings.properties.dialogTemplates;
    const slotText = strings.properties.slots;
    const outletStrings = (strings.designMode ?? defaultDesignModeStrings).outlets;
    // A screen template wins a name that both kinds hold, so what is written here would not be what the canvas draws.
    if (templateKindOf(controller.document, name) !== EditingScopeKind.DialogTemplate) return null;
    const template = (controller.document.dialogTemplates ?? []).find(candidate => candidate.name === name);
    if (!template) return null;
    const fallback = defaultScreenEditorStrings.properties.dialogTemplates;
    const heading = text.authoringLabel ?? fallback.authoringLabel!;
    const displayNameLabel = text.displayNameField ?? fallback.displayNameField!;

    const replace = (change: (current: DialogTemplate) => DialogTemplate, label: string) =>
        controller.setDialogTemplates((controller.document.dialogTemplates ?? []).map(candidate => candidate.name === name ? change(candidate) : candidate), label);

    return (
        <section className='studio-editor-properties__templates'>
            <strong>{heading}</strong>
            <label>
                <span>{displayNameLabel}</span>
                <input
                    value={template.displayName ?? ''}
                    disabled={disabled}
                    onChange={event => controller.changeDocument(document => ({
                        ...document,
                        dialogTemplates: (document.dialogTemplates ?? []).map(candidate => {
                            if (candidate.name !== name) return candidate;
                            const { displayName: _, ...rest } = candidate;
                            return event.target.value ? { ...rest, displayName: event.target.value } : rest;
                        }),
                    }), displayNameLabel)}
                />
            </label>
            <SlotListEditor
                slots={template.slots}
                // A dialog template need not have a `content` slot: the canvas draws one section per declared slot, so no slot is protected here,
                // and removing the last one brings `content` back. `content` is still refused as a rename, so no slot can become the locked one.
                primarySlot={contentSlot}
                hint={strings.properties.templates.slotsHint}
                disabled={disabled}
                strings={slotText}
                onChange={(slots, change) => replace(current => withSlotChange({ ...current, slots: slots.length > 0 ? slots : [{ name: contentSlot }] }, change), slotText.label)}
            />
            <OutletListEditor
                outlets={template.outlets ?? []}
                slots={template.slots}
                disabled={disabled}
                strings={outletStrings}
                newId={nextElementId}
                onChange={outlets => controller.changeDocument(document => withTemplateOutlets(document, name, outlets), outletStrings.template.outlets)}
            />
        </section>
    );
};
