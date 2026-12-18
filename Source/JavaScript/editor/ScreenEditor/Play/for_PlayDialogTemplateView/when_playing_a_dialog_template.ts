// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { DialogTemplate, SceneDocument } from '@cratis/scene.model';
import { corePackage } from '@cratis/scene.react';
import { createExternalComponent } from '../../Document/createExternalComponent';
import { createPanel } from '../../Document/createPanel';
import { createScreenDocument } from '../../Document/studioScreen';
import { LayoutItem } from '../../Layouts/LayoutItem';
import { createScreenEditorRuntime } from '../../Runtime/screenEditorRuntime';
import { DialogPresentation } from '../../Templates/dialogPresentation';
import { PlayDialogTemplateView } from '../PlayDialogTemplate';

const runtime = createScreenEditorRuntime([corePackage], { name: 'p', targetPlatform: 'web', packages: ['core'] } as never);
const text = (id: string, value: string) => createExternalComponent(id, id, 'core:text', { text: value });
const confirm: DialogTemplate = { name: 'Confirm', slots: [{ name: 'body' }], content: { body: [text('question', 'Are you sure')] } };

const page = createScreenDocument(createPanel(LayoutItem.Stack, 'root', 'Root', [text('page-text', 'Page behind')]));
const document: SceneDocument = {
    ...page,
    dialogTemplates: [confirm],
    screens: [...page.screens, { ...page.screens[0], name: 'Orders', slotContent: { content: [createPanel(LayoutItem.Stack, 'orders-root', 'Orders', [text('orders-text', 'Orders page')])] } }],
};

const html = (props: { dialogTemplate: string; over?: string; presentation?: DialogPresentation }) =>
    renderToStaticMarkup(createElement(PlayDialogTemplateView, { document, runtime, resolveBinding: () => undefined, ...props }));

describe('when playing a dialog template', () => {
    const markup = html({ dialogTemplate: 'Confirm' });

    it('should draw the popup', () => markup.includes('data-studio-dialog="dialog"').should.be.true);
    it('should draw the content of the template', () => markup.includes('Are you sure').should.be.true);
    it('should draw nothing behind it', () => markup.includes('Orders page').should.be.false);
});

describe('when playing a dialog template as a drawer', () => {
    it('should draw a drawer', () => html({ dialogTemplate: 'Confirm', presentation: DialogPresentation.Drawer }).includes('data-studio-dialog="drawer"').should.be.true);
});

describe('when playing a dialog template over a screen', () => {
    const markup = html({ dialogTemplate: 'Confirm', over: 'Orders' });

    it('should draw the screen behind the popup', () => markup.indexOf('Orders page').should.be.lessThan(markup.indexOf('Are you sure')));
    it('should draw the popup with the template\'s own content', () => markup.includes('Are you sure').should.be.true);
    it('should not fill the popup with the content of the screen', () => (markup.match(/Orders page/g) ?? []).length.should.equal(1));
});

describe('when playing a dialog template the document does not hold', () => {
    it('should draw nothing', () => html({ dialogTemplate: 'Missing' }).should.equal(''));
});

describe('when playing a dialog template over a screen', () => {
    const markup = html({ dialogTemplate: 'Confirm', over: 'Orders' });

    it('should give the backdrop a stacking context of its own, below the popup', () => markup.includes('class="studio-play-dialog-backdrop" style="position:relative;z-index:0;isolation:isolate"').should.be.true);
    it('should lay the popup over it, above', () => /class="studio-play-dialog"[^>]*style="[^"]*position:absolute;inset:0;z-index:1/.test(markup).should.be.true);
});

describe('when playing a dialog template over a screen the document does not hold', () => {
    const markup = html({ dialogTemplate: 'Confirm', over: 'Missing' });

    it('should draw the popup alone', () => [markup.includes('Are you sure'), markup.includes('studio-play-dialog-backdrop')].should.deep.equal([true, false]));
});
