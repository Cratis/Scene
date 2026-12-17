// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { createContext } from 'react';

/** The title supplied by the current screen's loaded item, if it supplies one. */
export const ScreenTitleContext = createContext<string | undefined>(undefined);
