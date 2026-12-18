// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, render } from '@testing-library/react';
import { PrimeReactProvider } from '@primereact/core';
import { DialogTemplate, ScreenTemplate } from '@cratis/scene.model';
import { corePackage, resolvePackageHost } from '@cratis/scene.react';
import { GalleryDialogPreview, GalleryScreenPreview, TemplatePreviewState, galleryDialogTemplates, galleryScreenTemplates } from '@cratis/scene.blueprint.default';
import { inRepositoryPackages } from '../for_componentRegistry/given/inRepositoryPackages';
import { provideBrowserApis } from './given';

const resolve = (packages: string[]) => resolvePackageHost({
    profile: { name: 'App', targetPlatform: 'web', packages },
    bundles: inRepositoryPackages,
    policy: { allowExecutableImports: false, allowNetworkAssets: false },
    sceneVersion: '4.13.0',
});
const requiresPrimeReact = (template: ScreenTemplate | DialogTemplate) => template.metadata?.compatibility?.packages?.some(requirement => requirement.name === 'PrimeReact') ?? false;
const compatibleIn = (host: ReturnType<typeof resolve>, templates: (ScreenTemplate | DialogTemplate)[]) =>
    templates.filter(template => host.templates.some(entry => entry.name === template.name && entry.compatible));
const unavailableIn = (host: ReturnType<typeof resolve>, templates: (ScreenTemplate | DialogTemplate)[]) =>
    templates.filter(template => !host.templates.some(entry => entry.name === template.name && entry.compatible));

const noPrimeReact = resolve(['Cratis.Components', 'Cratis.Blueprint.Default']);
const withPrimeReact = resolve(['Tailwind', 'PrimeReact', 'Cratis.Components', 'Cratis.Blueprint.Default']);
const unresolved = (container: HTMLElement) => container.querySelector('[data-scene-unresolved-component]') !== null;

describe('when rendering every gallery template', () => {
    beforeEach(provideBrowserApis);
    afterEach(cleanup);

    describe('and the profile has no PrimeReact', () => {
        const registry = { ...corePackage.components, ...noPrimeReact.components };
        const screens = compatibleIn(noPrimeReact, galleryScreenTemplates);
        const dialogs = compatibleIn(noPrimeReact, galleryDialogTemplates);

        it('should have templates to render', () => (screens.length + dialogs.length).should.be.greaterThan(0));
        it('should offer every template that does not require PrimeReact as compatible', () =>
            unavailableIn(noPrimeReact, [...galleryScreenTemplates, ...galleryDialogTemplates].filter(template => !requiresPrimeReact(template))).map(template => template.name).should.deep.equal([]));

        for (const template of screens) {
            it(`should render ${template.name} without placeholders`, () => {
                const { container } = render(<GalleryScreenPreview screenName={template.name} registry={registry} state={TemplatePreviewState.Populated} />);
                unresolved(container).should.equal(false);
            });
        }
        for (const template of dialogs) {
            it(`should render ${template.name} without placeholders`, () => {
                const { container } = render(<GalleryDialogPreview dialogName={template.name} registry={registry} state={TemplatePreviewState.Populated} />);
                unresolved(container).should.equal(false);
            });
        }
    });

    describe('and the profile includes PrimeReact', () => {
        const registry = { ...corePackage.components, ...withPrimeReact.components };
        const screens = compatibleIn(withPrimeReact, galleryScreenTemplates);
        const dialogs = compatibleIn(withPrimeReact, galleryDialogTemplates);

        it('should offer every template as compatible', () =>
            unavailableIn(withPrimeReact, [...galleryScreenTemplates, ...galleryDialogTemplates]).map(template => template.name).should.deep.equal([]));

        for (const template of screens) {
            it(`should render ${template.name} without placeholders`, () => {
                const { container } = render(<PrimeReactProvider><GalleryScreenPreview screenName={template.name} registry={registry} state={TemplatePreviewState.Populated} /></PrimeReactProvider>);
                unresolved(container).should.equal(false);
            });
        }
        for (const template of dialogs) {
            it(`should render ${template.name} without placeholders`, () => {
                const { container } = render(<PrimeReactProvider><GalleryDialogPreview dialogName={template.name} registry={registry} state={TemplatePreviewState.Populated} /></PrimeReactProvider>);
                unresolved(container).should.equal(false);
            });
        }
    });
});
