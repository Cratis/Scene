// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

/** Offers values from a list query for one command input. */
export interface ActionInputChoice {
    /** The command input to fill. */
    property: string;

    /** The list query that supplies the choices. */
    query: string;

    /** The result row property displayed to the user, not the value submitted to the command. */
    show: string;
}

export const ActionInputChoicePropertyNames: (keyof ActionInputChoice)[] = ['property', 'query', 'show'];
