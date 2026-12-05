// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

/** The explicitly named scalar values bound by a notification. */
export type StringMessageValues = Readonly<Record<string, string | number | boolean>>;

/** Formats a keyed notification, or returns undefined when it cannot be localized. */
export type StringsResolver = (key: string, values: StringMessageValues) => string | undefined;
