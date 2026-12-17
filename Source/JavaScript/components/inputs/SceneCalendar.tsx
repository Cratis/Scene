// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { useState } from 'react';
import { DatePickerInput } from '@cratis/components/Common';
import { RegisteredComponentProps } from '@cratis/scene.react';
import { booleanProperty, stringProperty } from '../properties';

/**
 * The `Cratis.Components:calendar` component - `DatePickerInput` from `@cratis/components/Common`, a date picker
 * built on React Aria.
 *
 * Takes the `value`, `dateFormat`, `showIcon` (shown by default), `showTime`, `placeholder`, `ariaLabel` and
 * `disabled` properties of `PrimeReact:calendar`. `inline` has no counterpart and is ignored. The seed `value`
 * is an ISO date string, as in the PrimeReact adapter; an unparseable one leaves the field empty.
 */
export function SceneCalendar({ element }: RegisteredComponentProps) {
    const [value, setValue] = useState<Date | null>(() => {
        const seed = stringProperty(element.properties, 'value');
        if (seed === undefined) return null;
        const parsed = new Date(seed);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    });
    return (
        <DatePickerInput
            id={element.id}
            value={value}
            onChange={setValue}
            dateFormat={stringProperty(element.properties, 'dateFormat')}
            showIcon={booleanProperty(element.properties, 'showIcon') ?? true}
            showTime={booleanProperty(element.properties, 'showTime')}
            placeholder={stringProperty(element.properties, 'placeholder')}
            aria-label={stringProperty(element.properties, 'ariaLabel')}
            disabled={booleanProperty(element.properties, 'disabled')}
        />
    );
}
