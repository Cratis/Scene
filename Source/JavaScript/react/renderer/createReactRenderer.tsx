// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ReactNode, cloneElement, createElement, isValidElement } from 'react';
import { Renderer } from '@cratis/scene.engine';
import { ContentControl, ExternalComponent, ItemsControl, Panel } from '@cratis/scene.model';
import { ComponentRegistry } from './ComponentRegistry';
import { InteractiveComponent } from './InteractiveComponent';
import { childStyle, panelStyle } from './panelLayout';
import { UnresolvedComponent } from './UnresolvedComponent';

/**
 * Makes the keys of rendered siblings unique. An element keeps its `element.id` key when no earlier
 * sibling has it; the second and later siblings with the same id get `${id}#${occurrence}`, so a screen
 * and its template can both declare the same element id without React seeing duplicate keys. The result
 * is deterministic for a given order, so keys stay stable across re-renders.
 */
function withUniqueKeys(nodes: ReactNode[]): ReactNode[] {
    const used = new Set<string>();
    nodes.forEach(node => {
        if (isValidElement(node) && node.key !== null) {
            used.add(String(node.key));
        }
    });

    const seen = new Set<string>();
    const occurrences = new Map<string, number>();
    return nodes.map(node => {
        if (!isValidElement(node) || node.key === null) {
            return node;
        }

        const key = String(node.key);
        if (!seen.has(key)) {
            seen.add(key);
            return node;
        }

        let occurrence = occurrences.get(key) ?? 1;
        let candidate: string;
        do {
            occurrence++;
            candidate = `${key}#${occurrence}`;
        } while (used.has(candidate));
        occurrences.set(key, occurrence);
        used.add(candidate);
        seen.add(candidate);
        return cloneElement(node, { key: candidate });
    });
}

/**
 * Creates a {@link Renderer} that turns a Scene element tree into React elements.
 *
 * `ItemsControl` and `ContentControl` render as plain wrapping `div`s. A `Panel` renders as the
 * arrangement it declares - a grid, a stack, a wrap or a dock - because that is what those panels are
 * for; see `panelLayout` for the mapping. Arranging a *layout's slots* by `flow`/`freeform` is a
 * different thing and stays Scene#4's, layered on top of this renderer rather than folded into it.
 */
export function createReactRenderer(registry: ComponentRegistry): Renderer<ReactNode> {
    return {
        renderContentControl(element: ContentControl, content: ReactNode): ReactNode {
            return createElement('div', { key: element.id, 'data-scene-id': element.id, 'data-scene-kind': 'ContentControl' }, content);
        },

        renderItemsControl(element: ItemsControl, items: ReactNode[]): ReactNode {
            return createElement('div', { key: element.id, 'data-scene-id': element.id, 'data-scene-kind': 'ItemsControl' }, withUniqueKeys(items));
        },

        renderExternalComponent(element: ExternalComponent, slots: Record<string, ReactNode[]>): ReactNode {
            const Component = registry[element.componentName] ?? UnresolvedComponent;
            const uniqueSlots = Object.fromEntries(Object.entries(slots).map(([name, children]) => [name, withUniqueKeys(children)]));
            return createElement(InteractiveComponent, { key: element.id, component: Component, element, slots: uniqueSlots });
        },

        renderPanel(element: Panel, children: ReactNode[]): ReactNode {
            // The rendered children arrive in the same order as `element.children`, so a panel that places
            // its children individually - a grid cell, a docked edge - can wrap each one in the box that
            // places it without needing to re-render anything.
            const placed = withUniqueKeys(children).map((child, index) => {
                const style = childStyle(element, element.children[index], index);
                return style
                    ? createElement('div', { key: `${element.id}-${index}`, 'data-scene-placement': index, style }, child)
                    : child;
            });

            return createElement(
                'div',
                { key: element.id, 'data-scene-id': element.id, 'data-scene-kind': 'Panel', style: panelStyle(element) },
                placed);
        },
    };
}
