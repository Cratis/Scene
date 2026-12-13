// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { BindingExpression } from '../common/BindingExpression';

/** Binds a command input to a value supplied by the action's context. */
export interface ActionInputParameter {
    /** The command input to fill. */
    name: string;

    /** The binding that supplies its value. */
    binding: BindingExpression;
}

export const ActionInputParameterPropertyNames: (keyof ActionInputParameter)[] = ['name', 'binding'];
