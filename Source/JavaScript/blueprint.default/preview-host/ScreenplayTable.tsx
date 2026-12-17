// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { CoreTable, useRenderBindingScope, type RegisteredComponentProps } from '@cratis/scene.react';
import type { ExternalComponent } from '@cratis/scene.model';
import { DataList } from '../foundation/DataList';

/** Uses the blueprint list for a Screenplay table with query-provided presentation metadata. */
export function ScreenplayTable(props: RegisteredComponentProps) {
    const { element } = props;
    const { queryResults } = useRenderBindingScope();
    const { toneField, typeName } = element.properties;
    if (typeof toneField !== 'string') return <CoreTable {...props} />;

    const columns = (element.slots.columns as ExternalComponent[] | undefined)?.map(({ properties }) => ({
        field: properties.property,
        header: properties.label ?? properties.property,
        kind: properties.kind,
        tones: properties.tones,
    }));
    const rows = typeof typeName === 'string' ? queryResults?.[typeName] : undefined;
    return <DataList {...props} element={{ ...element, properties: { rows, columns, toneField, collapse: false } } as ExternalComponent} />;
}
