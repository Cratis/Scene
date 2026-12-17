// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useState } from 'react';
import { TextInput } from '@cratis/components/Common';
import { RegisteredComponentProps } from '@cratis/scene.react';
import { booleanProperty, stringProperty } from '../properties';

/**
 * The `Cratis.Components:inputText` component - `TextInput` from `@cratis/components/Common`, a single-line text field.
 *
 * Takes the same `value`, `placeholder`, `ariaLabel`, `disabled`, `readOnly` and `invalid` properties as
 * `PrimeReact:inputText`, so the two are interchangeable. Like that adapter it owns the typed value locally,
 * seeded from `value`, because a Scene element has nowhere to keep live state and a preview must be typeable.
 */
export function SceneInputText({ element }: RegisteredComponentProps) {
    const [value, setValue] = useState(stringProperty(element.properties, 'value') ?? '');
    return (
        <TextInput
            data-scene-id={element.id}
            value={value}
            onChange={setValue}
            placeholder={stringProperty(element.properties, 'placeholder')}
            aria-label={stringProperty(element.properties, 'ariaLabel')}
            disabled={booleanProperty(element.properties, 'disabled')}
            readOnly={booleanProperty(element.properties, 'readOnly')}
            invalid={booleanProperty(element.properties, 'invalid')}
        />
    );
}
