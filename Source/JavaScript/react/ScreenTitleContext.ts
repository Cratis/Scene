// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createContext, useContext } from 'react';

/** The title supplied by the current screen's loaded item, if it supplies one. */
export const ScreenTitleContext = createContext<string | undefined>(undefined);

/** The one heading a placed screen's title replaces. Other headings keep their authored text. */
export const ScreenTitleHeadingContext = createContext<string | undefined>(undefined);

/** Reads the loaded title only for the heading it belongs to. */
export function useScreenHeading(id: string): string | undefined {
    const title = useContext(ScreenTitleContext);
    const heading = useContext(ScreenTitleHeadingContext);
    return heading === undefined || heading === id ? title : undefined;
}
