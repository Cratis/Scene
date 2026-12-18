// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import type { ReactNode } from 'react';
import { IconButton } from '@cratis/components/Common';
import { WindowTitleBar } from './WindowTitleBar';
import { SaveRefusedNotice } from './SaveRefusedNotice';
import { FaEye, FaRedo, FaSlidersH, FaTrash, FaUndo } from 'react-icons/fa';
import type { SceneDocument } from '@cratis/scene.model';
import { ViewportControls } from '../Inspector/ViewportControls';
import { DialogPresentation } from '../Templates/dialogPresentation';
import { useShellFrame, type ShellState } from '../ShellFrame/useShellFrame';
import type { ScreenEditorStrings } from '../Inspector/ScreenEditorStrings';
import { ScreenSurface } from '../Surface/ScreenSurface';
import type { ScreenEditorController } from './ScreenEditorController';
import type { ScreenEditorEnvironment } from './ScreenEditorHost';
import './ScreenEditorOverlay.css';

// The height of the title bar, which the screen's viewport does not include.
const titleBarHeight = 40;

// What the window needs to know about the space it sits in, whoever provides it.
export interface ScreenEditorWindowState {
    size: { width: number; height: number };
    setSize: (size: { width: number; height: number }) => void;
    isInspectorOpen: boolean;
    toggleInspector: () => void;

    // The room the display has for the window, for fitting a device preset into it.
    available: { width: number; height: number };
}

// What the toolbar and the window share about the application's shell and the template around the screen. A host that draws the toolbar apart from the window
// takes it here and hands it to both, so a choice made in the toolbar is the choice the window draws.
export const useScreenEditorShell = (controller: ScreenEditorController, environment: ScreenEditorEnvironment, authoringTemplate?: string): ShellState =>
    useShellFrame(controller.document, environment.runtime, authoringTemplate, undefined, controller.composition.templates.length > 0, controller.opensOverPage);

export interface ScreenEditorToolbarProps {
    controller: ScreenEditorController;
    strings: ScreenEditorStrings;
    window: ScreenEditorWindowState;

    // The shell the window draws, from `useScreenEditorShell`: the toolbar's shell and template toggles act on it.
    shell: ShellState;

    // The screen is open to be read: the toolbar says so, and offers no undo, redo or delete.
    readOnly?: boolean;

    // Previews the screen - with the changes not yet saved - as the application would show it. The button is there only when the host can.
    onPreview?: (document: SceneDocument, fitsDialog: boolean) => void;

    // Optional host-provided controls; ordinary screen controls remain available.
    toolbarActions?: ReactNode;

    // Whether the toolbar says whether the changes are saved. A host that saves as the author draws, and says so only when a save fails, leaves it out.
    showSaveState?: boolean;

    // Whether the desktop and mobile presets and the window's size in words are drawn. A host that has its own device choice leaves them out.
    showViewportPresets?: boolean;
    showViewportSize?: boolean;
}

// The editor's controls, as a toolbar of their own: the save state, the device presets, the shell and template toggles, preview, undo and redo, delete and the inspector
// toggle. The window draws them in its title bar; a host that wants them elsewhere (its own top bar) draws this there and asks the window for none (`toolbar={false}`).
export const ScreenEditorToolbar = ({ controller, strings, window: state, shell, readOnly = false, onPreview, toolbarActions, showSaveState = true, showViewportPresets = true, showViewportSize = true }: ScreenEditorToolbarProps) => {
    const selectedLocal = !!controller.selectedId && controller.canRemove(controller.selectedId);
    return (
        <>
            {showSaveState && (
                <span className='studio-screen-editor-window__state' role='status' data-dirty={controller.isDirty ? '' : undefined} data-read-only={readOnly ? '' : undefined} title={readOnly ? strings.readOnlyReason : undefined}>
                    {readOnly ? strings.readOnly : controller.isDirty ? strings.unsavedChanges : strings.allChangesSaved}
                </span>
            )}
            <ViewportControls windowSize={state.size} available={state.available} strings={strings} onResize={state.setSize} showPresets={showViewportPresets} showSize={showViewportSize} shell={shell.available ? { shown: shell.shown, toggle: shell.toggle } : undefined} opensAs={shell.dialog ? (shell.dialog.presentation === DialogPresentation.Drawer ? strings.opensAsDrawer : strings.opensAsDialog) : undefined} presentation={shell.presentation} template={shell.template.available ? shell.template : undefined} />
            {onPreview && (
                <IconButton icon={<FaEye aria-hidden='true' />} aria-label={strings.previewScreen} title={strings.previewScreen} variant='ghost' size='small' data-studio-preview-screen='' onClick={() => onPreview(controller.document, shell.dialog !== undefined)} />
            )}
            {!readOnly && (
                <>
                    {toolbarActions}
                    <IconButton icon={<FaUndo aria-hidden='true' />} aria-label={strings.undo} title={strings.undo} variant='ghost' size='small' disabled={!controller.canUndo} onClick={controller.undo} />
                    <IconButton icon={<FaRedo aria-hidden='true' />} aria-label={strings.redo} title={strings.redo} variant='ghost' size='small' disabled={!controller.canRedo} onClick={controller.redo} />
                    <IconButton
                        icon={<FaTrash aria-hidden='true' />}
                        aria-label={strings.deleteElement}
                        title={strings.deleteElement}
                        variant='ghost'
                        size='small'
                        disabled={!selectedLocal}
                        onClick={() => controller.selectedId && controller.remove(controller.selectedId)}
                    />
                </>
            )}
            <IconButton
                icon={<FaSlidersH aria-hidden='true' />}
                aria-label={state.isInspectorOpen ? strings.closeInspector : strings.openInspector}
                aria-pressed={state.isInspectorOpen}
                title={state.isInspectorOpen ? strings.closeInspector : strings.openInspector}
                variant='ghost'
                size='small'
                onClick={state.toggleInspector}
            />
        </>
    );
};

// Where the window draws the toolbar: `window` in the strip across the top of the editor window (the default), or `frame` in the header of the UI frame - the framed screen's own top, inside
// the device frame, so the controls sit on the thing being edited. `renderControls` and `toolbar={false}` still decide first.
export type ScreenEditorToolbarPlacement = 'window' | 'frame';

// The header of the UI frame: the toolbar's controls as the first strip of the framed screen.
export const FrameHeader = ({ controls }: { controls: ReactNode }) => (
    <div className='studio-screen-editor-window__frame-header' role='toolbar'>{controls}</div>
);

export interface ScreenEditorWindowProps {
    controller: ScreenEditorController;
    environment: ScreenEditorEnvironment;
    strings: ScreenEditorStrings;
    window: ScreenEditorWindowState;

    // The screen template or dialog template being authored, when it is one: it decides whether the application's shell is drawn by default.
    authoringTemplate?: string;

    // Names what is being edited, shown at the start of the title bar.
    title?: ReactNode;

    // When set the screen is drawn at exactly the window's size inside the canvas, as a device frame.
    deviceFrame?: boolean;

    // A refusal returned while trying to save. The editor stays open so the draft can be corrected and tried again.
    saveFailure?: string;

    // What the person can do about a refused save: carry on editing, or give up the changes and leave. Without them the notice only informs.
    onKeepEditing?: () => void;
    onDiscard?: () => void;

    // Previews the screen - with the changes not yet saved - as the application would show it. The button is there only when the host can.
    // `fitsDialog` says the screen opens as a dialog or drawer, so the host can preview it alone rather than in its page.
    onPreview?: (document: SceneDocument, fitsDialog: boolean) => void;

    // The screen is open to be read: the window says so, and offers no undo, redo or delete.
    readOnly?: boolean;

    // Optional host-provided controls; ordinary screen controls remain available.
    toolbarActions?: ReactNode;

    // Hands the controls to the host to draw in its own title bar - a dialog's, say - instead of the window drawing a title bar of its own.
    renderControls?: (controls: ReactNode) => ReactNode;

    // Whether the window has the toolbar at all. Switched off, the window draws the screen and no title bar, and the host draws a `ScreenEditorToolbar` where it likes. On by default.
    toolbar?: boolean;

    // Where the toolbar the window draws is placed; see `ScreenEditorToolbarPlacement`.
    toolbarPlacement?: ScreenEditorToolbarPlacement;

    // The shell the toolbar and the window share, when the host draws the toolbar apart from the window (`useScreenEditorShell`). The window makes its own when it is not given.
    shell?: ShellState;

    // What the toolbar the window draws leaves out; see `ScreenEditorToolbarProps`.
    showSaveState?: boolean;
    showViewportPresets?: boolean;
    showViewportSize?: boolean;
}

// The window itself: the title bar with the device presets, undo and redo, delete and the inspector toggle, and the canvas
// the screen is drawn and edited on. The floating overlay and the inline template workspace both draw exactly this.
export const ScreenEditorWindow = (props: ScreenEditorWindowProps) =>
    props.shell ? <WindowBody {...props} shell={props.shell} /> : <WindowWithOwnShell {...props} />;

const WindowWithOwnShell = (props: ScreenEditorWindowProps) => {
    const shell = useScreenEditorShell(props.controller, props.environment, props.authoringTemplate);
    return <WindowBody {...props} shell={shell} />;
};

const WindowBody = ({ controller, environment, strings, window: state, title, deviceFrame = false, saveFailure, onKeepEditing, onDiscard, onPreview, readOnly = false, toolbarActions, renderControls, toolbar = true, toolbarPlacement = 'window', shell, showSaveState, showViewportPresets, showViewportSize }: ScreenEditorWindowProps & { shell: ShellState }) => {
    const controls = toolbar
        ? <ScreenEditorToolbar controller={controller} strings={strings} window={state} shell={shell} readOnly={readOnly} onPreview={onPreview} toolbarActions={toolbarActions} showSaveState={showSaveState} showViewportPresets={showViewportPresets} showViewportSize={showViewportSize} />
        : undefined;

    return (
        <div className='studio-screen-editor-window' role='group' aria-label={strings.windowLabel}>
            {/* The controls are the title bar's content; a centred title would draw over them. */}
            {controls && (renderControls ? renderControls(controls) : toolbarPlacement === 'frame' ? undefined : <WindowTitleBar controls={controls} title={title} />)}
            {saveFailure && <SaveRefusedNotice strings={strings} message={saveFailure} onKeepEditing={onKeepEditing} onDiscard={onDiscard} />}
            <div className='studio-screen-editor-window__canvas' data-studio-viewport=''>
                <div className={deviceFrame ? 'studio-screen-editor-window__viewport studio-screen-editor-window__device' : 'studio-screen-editor-window__viewport'} style={deviceFrame ? { width: state.size.width, minHeight: state.size.height - (controls ? titleBarHeight : 0) } : undefined}>
                    {controls && !renderControls && toolbarPlacement === 'frame' && <FrameHeader controls={controls} />}
                    {shell.peeking && (
                        <div className='studio-screen-editor-window__peek' role='status'>
                            <span>{strings.shellPeeking(shell.peekingName)}</span>
                            <button type='button' onClick={shell.back}>{strings.shellPeekBack}</button>
                        </div>
                    )}
                    {/* No interaction scope is provided, so components render but run nothing while the screen is edited. */}
                    <ScreenSurface
                        controller={controller}
                        environment={environment}
                        resolveBinding={() => undefined}
                        strings={strings.surface}
                        editorStrings={strings}
                        viewportHeight={deviceFrame ? state.size.height - (controls ? titleBarHeight : 0) : undefined}
                        shell={shell}
                    />
                </div>
            </div>
        </div>
    );
};
