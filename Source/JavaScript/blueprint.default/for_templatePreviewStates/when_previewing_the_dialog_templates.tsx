// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PrimeReactProvider } from '@primereact/core';
import { InteractionScope, SceneElementView, createBrowserDispatcher } from '@cratis/scene.react';
import { galleryCatalogFor, galleryComponentCatalog, galleryDialogTemplates, galleryPreviewProfile, galleryProfile, previewProfileFor, queryResultsOf, resolveElementComponentNames } from '../gallery';
import { foundationPack } from '../for_foundationTemplates/given';
import { packageBackedRegistry, provideBrowserApis } from './given';

describe('when previewing the dialog templates', () => {
    beforeEach(provideBrowserApis);
    afterEach(cleanup);

    it('should dispatch CloseDialog when Cancel is clicked with the complete PrimeReact registry', async () => {
        const registry = { ...packageBackedRegistry, 'Cratis.Components:dataPage': () => undefined };
        const profile = previewProfileFor(registry);
        expect(profile).toBe(galleryProfile);
        const closeDialog = vi.fn();
        const template = galleryDialogTemplates.find(candidate => candidate.name === 'FormDialog')!;
        const elements = Object.values(template.content ?? {}).flat()
            .map(element => resolveElementComponentNames(element, profile, galleryComponentCatalog));
        render(<PrimeReactProvider>
            <InteractionScope dispatcher={createBrowserDispatcher({ closeDialog })} attachments={[]}>
                {elements.map(element => <SceneElementView key={element.id} element={element} registry={registry} resolveBinding={() => undefined} />)}
            </InteractionScope>
        </PrimeReactProvider>);

        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        await waitFor(() => expect(closeDialog).toHaveBeenCalledTimes(1));
    });

    for (const template of galleryDialogTemplates) {
        it(`should render ${template.name} through the real packages, with a named field and an action for every choice`, () => {
            const elements = Object.values(template.content ?? {}).flat()
                .map(element => resolveElementComponentNames(element, galleryPreviewProfile, galleryCatalogFor(packageBackedRegistry)));
            const { container } = render(<PrimeReactProvider>
                <div role='dialog' aria-label={template.displayName}>
                    {elements.map(element => <SceneElementView key={element.id} element={element} registry={packageBackedRegistry} resolveBinding={() => undefined} queryResults={queryResultsOf(foundationPack)} />)}
                </div>
            </PrimeReactProvider>);

            (container.querySelector('[data-scene-unresolved-component]') === null).should.equal(true);
            screen.getAllByRole('button').length.should.be.greaterThan(1);
            screen.queryAllByRole('textbox').every(box => (box.getAttribute('aria-label') ?? '').length > 0 || ((box as HTMLInputElement).labels?.length ?? 0) > 0).should.equal(true);
        });
    }
});
