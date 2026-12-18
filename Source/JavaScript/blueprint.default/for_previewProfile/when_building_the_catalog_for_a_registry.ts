// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ComponentRegistry } from '@cratis/scene.react';
import { galleryCatalogFor, galleryComponentCatalog } from '../gallery';
import { defaultBlueprintName } from '../packageName';

const stand = () => null;
const registry: ComponentRegistry = { 'PrimeReact:inputText': stand, 'PrimeReact:password': stand, 'Cratis.Components:tag': stand };

describe('when building the catalog for a registry', () => {
    const catalog = galleryCatalogFor(registry);

    it('should drop names a package does not implement', () => {
        catalog.PrimeReact.should.deep.equal(['inputText', 'password']);
        catalog['Cratis.Components'].should.deep.equal(['tag']);
    });
    it('should keep the core and blueprint names as they are', () => {
        catalog.core.should.deep.equal(galleryComponentCatalog.core);
        catalog[defaultBlueprintName].should.deep.equal(galleryComponentCatalog[defaultBlueprintName]);
    });
    it('should leave the full catalog untouched', () => galleryComponentCatalog['Cratis.Components'].should.include.members(['inputText', 'calendar', 'tag']));
});
