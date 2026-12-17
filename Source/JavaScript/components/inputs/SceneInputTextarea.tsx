// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useState } from 'react';
import { TextArea } from '@cratis/components/Common';
import { RegisteredComponentProps } from '@cratis/scene.react';
import { booleanProperty, numberProperty, stringProperty } from '../properties';

/**
 * The `Cratis.Components:inputTextarea` component - `TextArea` from `@cratis/components/Common`, a multi-line text field.
 *
 * Takes the same `value`, `rows` (four by default), `cols`, `placeholder`, `ariaLabel` and `disabled` properties as
 * `PrimeReact:inputTextarea`. `autoResize` has no counterpart and is ignored. Owns the typed value locally,
 * seeded from `value`, like {@link SceneInputText}.
 */
export function SceneInputTextarea({ element }: RegisteredComponentProps) {
    const [value, setValue] = useState(stringProperty(element.properties, 'value') ?? '');
    return (
        <TextArea
            data-scene-id={element.id}
            value={value}
            onChange={setValue}
            rows={numberProperty(element.properties, 'rows') ?? 4}
            cols={numberProperty(element.properties, 'cols')}
            placeholder={stringProperty(element.properties, 'placeholder')}
            aria-label={stringProperty(element.properties, 'ariaLabel')}
            disabled={booleanProperty(element.properties, 'disabled')}
        />
    );
}
