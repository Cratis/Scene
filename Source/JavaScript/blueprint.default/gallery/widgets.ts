// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { SceneElement } from '@cratis/scene.model';
import { ComponentName } from '../ComponentName';
import { button, card, externalComponent, panel, text } from './elements';

/**
 * The repeated pieces the gallery's screen templates are built from.
 *
 * The gallery only earns its place if a preview shows something that looks like an application - a
 * dashboard with four stat cards over two columns of larger widgets, a list with real columns and real
 * rows. Seeded content that says "Lorem ipsum" proves the renderer runs and nothing else. These builders
 * are what keep twenty templates' worth of realistic content from becoming twenty pages of literals.
 */

/** A screen's title, subtitle and actions - the furniture every template starts with. */
export function pageHeader(id: string, title: string, subtitle: string, actions: SceneElement[] = []): SceneElement {
    return externalComponent(id, ComponentName.PageHeader, { title, subtitle }, { actions });
}

/**
 * One of the four figures across the top of a dashboard - the composition Sakai's dashboard opens with,
 * and the one every template in the line has copied since. It is the blueprint's own foundation stat card, so it lays out and styles the
 * same whichever widget package is active; the delta is a trend chip against `comparison`.
 */
export function statCard(id: string, label: string, value: number, change: number, comparison: string, format: 'number' | 'currency' = 'number', goodDirection: 'up' | 'down' = 'up'): SceneElement {
    return externalComponent(id, ComponentName.StatCard, { label, value, change, comparison, format, currency: 'USD', goodDirection, locale: 'en-US' });
}

/** A titled surface holding a widget's content. */
export function widget(id: string, title: string, content: SceneElement[]): SceneElement {
    return card(id, [text(`${id}-title`, title), ...content], { title });
}

/**
 * A table with real columns and real rows, so a list template looks like a list.
 *
 * It is this blueprint's own `dataList`, so the rows show with headers whichever widget packages are loaded. The
 * properties are the list's own vocabulary - `columns` and `rows` for the records, `pageSize` to page them - and
 * `emptyHeadline` is what the same list says once the rows are gone, which is how a preview shows a template's empty state.
 */
export function table(id: string, columns: { field: string; header: string }[], rows: Record<string, unknown>[], emptyMessage = 'Nothing to show yet'): SceneElement {
    return externalComponent(
        id,
        ComponentName.DataList,
        {
            columns: columns.map(column => ({ field: column.field, header: column.header, sortable: true })),
            rows,
            idField: columns[0]?.field ?? 'id',
            emptyHeadline: emptyMessage,
            ...(rows.length > 8 ? { pageSize: 8 } : {}),
        },
    );
}

/**
 * One labeled input in a form template. The visible label is a separate text element, so the input carries
 * the same words as its accessible name - otherwise a screen reader announces an unnamed field.
 */
export function field(id: string, label: string, componentName: string, properties: Record<string, unknown> = {}): SceneElement {
    return panel(id, [text(`${id}-label`, label), externalComponent(`${id}-input`, componentName, { ariaLabel: label, ...properties })]);
}

/** A row of buttons closing a form. */
export function formActions(id: string, confirmLabel: string, cancelLabel = 'Cancel'): SceneElement {
    return panel(id, [button(`${id}-confirm`, confirmLabel, { severity: 'primary' }), button(`${id}-cancel`, cancelLabel, { severity: 'secondary' })]);
}

/** The empty state a list shows before anything exists - the designed one, never a build-time apology. */
export function emptyState(id: string, title: string, message: string, actionLabel: string): SceneElement {
    return card(id, [
        externalComponent(`${id}-icon`, 'image', { alt: title }),
        text(`${id}-title`, title),
        text(`${id}-message`, message),
        button(`${id}-action`, actionLabel, { severity: 'primary' }),
    ]);
}
