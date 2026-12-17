// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { externalComponent } from '@cratis/scene.blueprint.default';
import { PrimeReactProvider } from '@primereact/core/config';
import { screenEditorRuntimeForProfile } from '../../ScreenEditor/Runtime/screenEditorRuntimeForProfile';
import { ApplicationPreview, type ApplicationPreviewProps } from '../ApplicationPreview';
import { defaultPreviewStrings } from '../PreviewStrings';
import { PreviewNodeKind, type PreviewScene } from '../PreviewScene';

const scene = JSON.parse(readFileSync(new URL('../given/previewScene.json', import.meta.url), 'utf8')) as PreviewScene;
scene.screens[0].slotContent.content = ['title', 'summary', 'details', 'missing'].map(key =>
    externalComponent(key, 'core.title', { text: `$strings.orders.${key}` }));
scene.navigation = { application: { logo: { title: '$strings.orders.brand', image: '' }, outlets: [] }, modules: [] };

const runtime = screenEditorRuntimeForProfile(undefined);
const target = { id: 'operations', kind: PreviewNodeKind.Feature, sceneId: 'Control.Operations' };
const editorExit = 'Close the editor preview';
const stringCatalogs = {
    defaultLocale: 'en',
    locales: {
        'nb-NO': { 'orders.title': 'Ordrer i Norge', 'orders.brand': 'Ordreportal' },
        nb: { 'orders.title': 'Ordrer', 'orders.summary': 'Ordresammendrag' },
        en: { 'orders.title': 'Orders in English', 'orders.summary': 'Order summary', 'orders.details': 'Order details' },
        sv: { 'orders.title': 'Beställningar' },
    },
};

const draw = (localization: Pick<ApplicationPreviewProps, 'locale' | 'stringCatalogs'>) => renderToStaticMarkup(createElement(PrimeReactProvider, {},
    createElement(ApplicationPreview, {
        scene, runtime, target, nodes: [target], ownPacks: [], onExit: () => undefined, onShowNode: () => undefined,
        strings: { ...defaultPreviewStrings, exit: editorExit }, ...localization,
    })));

describe('when rendering model strings in a regional culture', () => {
    const preview = draw({ locale: 'nb-no-u-ca-gregory', stringCatalogs });

    it.each([
        ['the selected culture before its parent and default', 'Ordrer i Norge'],
        ['the parent culture before the default', 'Ordresammendrag'],
        ['the default culture for a key missing from both', 'Order details'],
        ['the reference for a key missing everywhere', '$strings.orders.missing'],
        ['the model’s navigation text in the selected culture', 'Ordreportal'],
        ['the editor interface strings independently of the culture', editorExit],
    ])('should show %s', (_, text) => {
        preview.should.contain(text);
    });
});

describe('when previewing in another language', () => {
    it('should show the selected language rather than the default', () => draw({ locale: 'sv', stringCatalogs }).should.contain('Beställningar'));
});

describe('when localization is not enabled', () => {
    it.each([
        ['neither input', {}],
        ['only catalogs', { stringCatalogs }],
        ['only a locale', { locale: 'nb-NO' }],
    ] as const)('should show the original reference with %s', (_, localization) => {
        draw(localization).should.contain('$strings.orders.title');
    });
});
