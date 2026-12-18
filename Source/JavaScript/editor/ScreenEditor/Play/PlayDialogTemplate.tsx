// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useMemo } from 'react';
import { IconAdapterProvider, SceneElementView, SceneOutletsProvider, SceneThemeProvider } from '@cratis/scene.react';
import '@cratis/scene.primereact/primeReactTheme.css';
import '../Runtime/ProfileThemeRoot.css';
import '../Runtime/PortableComponents.css';
import type { BindingResolver } from '@cratis/scene.engine';
import { LayoutConfigProvider, resolveElementComponentNames } from '@cratis/scene.blueprint.default';
import type { SceneDocument } from '@cratis/scene.model';
import { profileColorSchemeClasses } from '../Runtime/profileColorScheme';
import { profileTheme } from '../Runtime/profileTheme';
import type { ScreenEditorRuntime } from '../Runtime/screenEditorRuntime';
import { dialogFrameAttributes } from '../Surface/dialogFrameAttributes';
import '../Surface/DialogFrame.css';
import type { DialogPresentation } from '../Templates/dialogPresentation';
import { composeDialogTemplatePlay } from './composeDialogTemplatePlay';
import { PlayScreenView } from './PlayScreen';

export interface PlayDialogTemplateViewProps {

    /** The document that holds the dialog template, and the screen drawn behind it. It is played as it is and never rewritten. */
    document: SceneDocument;

    /** The name of the dialog template of the document to draw. */
    dialogTemplate: string;

    /** The runtime the popup is drawn with. */
    runtime: ScreenEditorRuntime;

    /** Resolves the bindings of the components drawn. */
    resolveBinding: BindingResolver;

    /** The name of a page screen of the document to draw behind the popup, as its backdrop. Not given, or not a screen of the document, the popup is drawn on the neutral backdrop alone. */
    over?: string;

    /** Whether the template opens as a dialog or a drawer. A dialog when not given. */
    presentation?: DialogPresentation;
}

/**
 * A dialog template of the document as played: drawn as the popup it opens as, with the template's content in slot order and the row of actions its
 * outlet offers, through the same renderer the screen is played with. When `over` names a screen of the document, that screen is drawn first, as the page
 * behind the popup; the popup's body is the template's own, never that screen's content. The document is not rewritten and nothing is saved from it.
 * It draws nothing when the document holds no dialog template of that name.
 *
 * @param props The document, the dialog template's name, the runtime and binding resolver, and optionally the screen to draw behind and the presentation.
 * @returns The popup, over its backdrop when one is named.
 */
export const PlayDialogTemplateView = ({ document, dialogTemplate, runtime, resolveBinding, over, presentation }: PlayDialogTemplateViewProps) => {
    const composed = useMemo(() => composeDialogTemplatePlay(document, runtime.catalog, dialogTemplate, { presentation }), [document, runtime.catalog, dialogTemplate, presentation]);
    const backdrop = useMemo(() => over !== undefined && document.screens.some(candidate => candidate.name === over) ? over : undefined, [document, over]);
    const resolved = useMemo(() => composed ? resolveElementComponentNames(composed.element, runtime.compositionProfile, runtime.packages) : undefined, [composed, runtime.compositionProfile, runtime.packages]);
    const theme = useMemo(() => profileTheme(runtime), [runtime]);
    if (!composed || !resolved || !composed.dialog) return null;

    const { style, ...attributes } = dialogFrameAttributes(composed.dialog);
    const view = <SceneElementView element={resolved} registry={runtime.registry} resolveBinding={resolveBinding} configuration={composed.configuration} />;
    const popup = (
        <div className='studio-play-dialog' {...attributes} style={{ ...style, minHeight: '100%', ...(backdrop !== undefined ? { position: 'absolute', inset: 0, zIndex: 1 } : {}) }}>
            {composed.outlets ? <SceneOutletsProvider value={composed.outlets}>{view}</SceneOutletsProvider> : view}
        </div>
    );
    return (
        <SceneThemeProvider theme={theme} className={`studio-profile-theme ${profileColorSchemeClasses(theme)}`}>
            <IconAdapterProvider registry={runtime.iconAdapters}>
                <LayoutConfigProvider storage={null}>
                    {backdrop !== undefined
                        ? <div className='studio-play-dialog-over' style={{ position: 'relative', minHeight: '100%' }}>
                            {/* The backdrop and the popup are stacking contexts of their own, in order, so nothing the screen draws with a z-index can paint over the popup. */}
                            <div className='studio-play-dialog-backdrop' style={{ position: 'relative', zIndex: 0, isolation: 'isolate' }}>
                                <PlayScreenView document={document} screen={backdrop} runtime={runtime} resolveBinding={resolveBinding} />
                            </div>
                            {popup}
                        </div>
                        : popup}
                </LayoutConfigProvider>
            </IconAdapterProvider>
        </SceneThemeProvider>
    );
};
