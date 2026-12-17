// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { OutletItem } from '../outlets';
import { SceneEditKind } from './SceneEditKind';

/**
 * Replaces the default items of an outlet on the layout or template being edited.
 */
export interface SetOutletDefaultsEdit {
    kind: SceneEditKind.SetOutletDefaults;
    owner: string;
    outlet: string;
    defaults: OutletItem[];
}

export const SetOutletDefaultsEditPropertyNames: (keyof SetOutletDefaultsEdit)[] = ['owner', 'outlet', 'defaults'];
