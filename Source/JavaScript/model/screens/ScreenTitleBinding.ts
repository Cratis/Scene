// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

/**
 * Where a screen takes its heading and breadcrumb title from: a property of a query the screen already loads
 * (`titleFrom` in `screenplay-ui/1`).
 */
export interface ScreenTitleBinding {
    /**
     * The name of the query the screen loads.
     */
    data: string;

    /**
     * The dotted path of the property in that query's result that holds the title.
     */
    property: string;
}

export const ScreenTitleBindingPropertyNames: (keyof ScreenTitleBinding)[] = ['data', 'property'];
