// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { CoreTable, coreComponents } from '@cratis/scene.react';
import { previewRegistry } from '../PreviewTemplate';
import { ScreenplayTable } from '../ScreenplayTable';

describe('when a host registers its own table', () => {
    const { 'core:table': _omitted, ...withoutTable } = coreComponents;

    it('should fill in the Screenplay table when the host registered nothing for core:table', () => {
        expect(previewRegistry(withoutTable)['core:table']).toBe(ScreenplayTable);
    });

    it('should keep the core table when the host registered it deliberately', () => {
        expect(previewRegistry({ ...withoutTable, 'core:table': CoreTable })['core:table']).toBe(CoreTable);
    });
});
