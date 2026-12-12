// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FrameHeader } from '../ScreenEditorWindow';

describe('when placing the toolbar in the header of the frame', () => {
    const markup = renderToStaticMarkup(createElement(FrameHeader, { controls: createElement('button', { type: 'button' }, 'Undo') }));

    it('should draw the controls as a toolbar', () => markup.should.contain('role="toolbar"'));
    it('should draw them in the strip of the frame, not the title bar of the window', () => markup.should.contain('studio-screen-editor-window__frame-header'));
    it('should hold the controls it is given', () => markup.should.contain('Undo'));
});
