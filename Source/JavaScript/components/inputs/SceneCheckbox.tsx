// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useState } from 'react';
import { Checkbox } from '@cratis/components/Common';
import { RegisteredComponentProps } from '@cratis/scene.react';
import { booleanProperty, stringProperty } from '../properties';

/**
 * The `Cratis.Components:checkbox` component - `Checkbox` from `@cratis/components/Common`.
 *
 * Takes the same `checked`, `label`, `ariaLabel` and `disabled` properties as `PrimeReact:checkbox`. The
 * library's checkbox wraps its input in the label, so the label is clickable and names the input; `ariaLabel`
 * is only used when there is no visible label. Owns the checked state locally, seeded from `checked`.
 */
export function SceneCheckbox({ element }: RegisteredComponentProps) {
    const [checked, setChecked] = useState(booleanProperty(element.properties, 'checked') ?? false);
    const label = stringProperty(element.properties, 'label');
    return (
        <Checkbox
            data-scene-id={element.id}
            checked={checked}
            onChange={setChecked}
            label={label}
            aria-label={label === undefined ? stringProperty(element.properties, 'ariaLabel') : undefined}
            disabled={booleanProperty(element.properties, 'disabled')}
        />
    );
}
