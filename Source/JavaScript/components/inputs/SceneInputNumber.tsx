// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useState } from 'react';
import { NumberInput } from '@cratis/components/Common';
import { RegisteredComponentProps } from '@cratis/scene.react';
import { booleanProperty, numberProperty, stringProperty } from '../properties';

/** The fraction digits a currency amount is shown with. */
const currencyFractionDigits = 2;

/**
 * The `Cratis.Components:inputNumber` component - `NumberInput` from `@cratis/components/Common`, a locale-aware
 * numeric field built on React Aria.
 *
 * Takes the `value`, `min`, `max`, `step`, `locale`, `minFractionDigits`, `maxFractionDigits`, `placeholder`,
 * `ariaLabel`, `disabled` and `showButtons` properties of `PrimeReact:inputNumber`.
 *
 * There is no currency style to map to: `NumberInput` formats plain numbers only. A currency field
 * (`mode: 'currency'`, or a `currency` code) is therefore rendered as a number with `locale` and two fraction
 * digits, and no currency symbol is faked. A screen that needs the symbol keeps `PrimeReact:inputNumber`.
 */
export function SceneInputNumber({ element }: RegisteredComponentProps) {
    const [value, setValue] = useState<number | null>(numberProperty(element.properties, 'value') ?? null);
    const currency = stringProperty(element.properties, 'mode') === 'currency' || stringProperty(element.properties, 'currency') !== undefined;
    return (
        <NumberInput
            id={element.id}
            value={value}
            onChange={setValue}
            min={numberProperty(element.properties, 'min')}
            max={numberProperty(element.properties, 'max')}
            step={numberProperty(element.properties, 'step')}
            locale={stringProperty(element.properties, 'locale')}
            minimumFractionDigits={numberProperty(element.properties, 'minFractionDigits') ?? (currency ? currencyFractionDigits : undefined)}
            maximumFractionDigits={numberProperty(element.properties, 'maxFractionDigits') ?? (currency ? currencyFractionDigits : undefined)}
            placeholder={stringProperty(element.properties, 'placeholder')}
            aria-label={stringProperty(element.properties, 'ariaLabel')}
            disabled={booleanProperty(element.properties, 'disabled')}
            showSteppers={booleanProperty(element.properties, 'showButtons') ?? false}
        />
    );
}
