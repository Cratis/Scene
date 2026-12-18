// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PrimeReactProvider } from '@primereact/core';
import { ComponentRegistry } from '@cratis/scene.react';
import { GalleryScreenPreview, TemplatePreviewState, previewProfileFor, galleryProfile } from '../gallery';
import { packageBackedRegistry, provideBrowserApis } from './given';

// Cratis.Components' inputNumber has no currency style, so the form page must keep PrimeReact's even when both are loaded.
const componentsInputNumber = () => <span data-testid='components-input-number' />;
const registry: ComponentRegistry = {
    ...packageBackedRegistry,
    'Cratis.Components:dataPage': () => null,
    'Cratis.Components:inputNumber': componentsInputNumber,
};

describe('when previewing the form page with both input libraries loaded', () => {
    beforeEach(provideBrowserApis);
    afterEach(cleanup);

    it('should use the full gallery profile', () => previewProfileFor(registry).should.equal(galleryProfile));

    it('should render the price through PrimeReact and format it as currency', () => {
        render(<PrimeReactProvider><GalleryScreenPreview screenName='FormPage' state={TemplatePreviewState.Populated} registry={registry} /></PrimeReactProvider>);
        (screen.queryByTestId('components-input-number') === null).should.equal(true);
        const price = document.querySelector('[data-scene-id="form-price"] input') as HTMLInputElement;
        (price !== null).should.equal(true);
        fireEvent.focus(price);
        fireEvent.change(price, { target: { value: '1299' } });
        fireEvent.blur(price);
        // PrimeReact formats in the runner's locale, so the expectation is formatted the same way.
        const symbol = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).formatToParts(1299).find(part => part.type === 'currency')!.value;
        const amount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(1299);
        price.value.should.contain(symbol).and.contain(amount);
    });
});
