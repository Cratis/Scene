// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ShellKind, ShellOrigin, ShellSource, isExternalComponent, type EffectiveShell } from '@cratis/scene.engine';
import type { ExternalComponent, Screen } from '@cratis/scene.model';
import type { ComponentRegistry } from '@cratis/scene.react';
import { shellComponentForLayout } from '../layouts';
import type { ApplicationDocument } from './ApplicationDocument';
import { previewTemplateComponent } from './PreviewTemplate';
import { composeApplicationScreen, effectiveShellOf, type ComposedScreen, type CompositionOptions } from './composeApplication';

function ownRootFlow(shell: EffectiveShell) {
    if (shell.origin !== ShellOrigin.Root || shell.source !== ShellSource.Own) return undefined;
    if (shell.kind !== ShellKind.Layout || shellComponentForLayout(shell.name) !== undefined) return undefined;

    const { arrangement } = shell.template;
    if (!arrangement || !('root' in arrangement)) return undefined;
    return arrangement.root && placesSlot(arrangement.root, shell.primarySlot) ? arrangement : undefined;
}

/** Whether a flow node, or any node beneath it, places the named slot. */
function placesSlot(node: unknown, slot: string): boolean {
    const candidate = node as { slotName?: string; children?: unknown[] };
    return candidate.slotName === slot || (candidate.children ?? []).some(child => placesSlot(child, slot));
}

/** Use the authored flow only when the host cannot render the resolved component for its own root layout. */
export function composeHostedScreen(application: ApplicationDocument, screen: Screen, options: CompositionOptions, registry: ComponentRegistry): ComposedScreen {
    const composed = composeApplicationScreen(application, screen, options);
    const { element } = composed;
    // SceneElementView looks up this final name, not the layout name before package resolution or decoration.
    if (!isExternalComponent(element) || registry[element.componentName] != null) return composed;

    const shell = effectiveShellOf(application, screen, options);
    const arrangement = ownRootFlow(shell);
    if (!arrangement) return composed;

    const fallback: ExternalComponent = {
        ...element,
        componentName: previewTemplateComponent,
        properties: { ...element.properties, arrangement },
        slots: Object.fromEntries(Object.entries(element.slots).filter(([name]) => shell.slots.includes(name))),
    };
    return { ...composed, element: fallback };
}
