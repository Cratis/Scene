// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ScreenFit, type SceneDocument } from '@cratis/scene.model';
import { corePackage } from '@cratis/scene.react';
import { createScreenEditorRuntime } from '../../Runtime/screenEditorRuntime';
import { createExternalComponent } from '../../Document/createExternalComponent';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { composePlayScreen } from '../composePlayScreen';
import { PlayScreenView } from '../PlayScreen';

const runtime = createScreenEditorRuntime([corePackage], { name: 'p', targetPlatform: 'web', packages: ['core'] } as never);
const root = (id: string, label: string) => createPanel(LayoutItem.Stack, id, id, [createExternalComponent(`${id}-b`, label, 'button', { label })]);

// The authored screen, a page; and a sibling that fits a dialog.
const documentOf = (): SceneDocument => {
    const base = createScreenDocument(root('own', 'Own page'));
    return { ...base, screens: [...base.screens, { ...base.screens[0], name: 'Orders', fits: [ScreenFit.Dialog], slotContent: { content: [root('orders', 'Orders button')] } }] } as SceneDocument;
};

describe('when playing a screen other than the authored one', () => {
    const document = documentOf();
    const composed = composePlayScreen(document, runtime.catalog, [], [], false, [], [], 'Orders');
    const markup = renderToStaticMarkup(createElement(PlayScreenView, { document, screen: 'Orders', runtime, resolveBinding: () => undefined }));

    it('should be framed as that screen is', () => composed.dialog!.presentation.should.equal('dialog'));
    it('should draw that screen\'s content', () => markup.includes('Orders button').should.be.true);
    it('should draw nothing of the authored screen', () => markup.includes('Own page').should.be.false);
});

describe('when playing a screen without naming one', () => {
    const document = documentOf();
    const markup = renderToStaticMarkup(createElement(PlayScreenView, { document, runtime, resolveBinding: () => undefined }));

    it('should play the authored screen, as a page', () => (composePlayScreen(document, runtime.catalog).dialog === undefined).should.be.true);
    it('should draw its content', () => markup.includes('Own page').should.be.true);
    it('should draw nothing of the other screens', () => markup.includes('Orders button').should.be.false);
});
