// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { resolveStringsInElement, resolveStringsValue, type StringsDictionary } from '@cratis/scene.engine';
import type { PreviewApplication } from './previewApplication';
import type { PreviewScene } from './PreviewScene';

/** The model's `.strings` catalogs, merged into one dictionary per locale. */
export interface PreviewStringCatalogs {
    /** The locale that supplies keys missing from the selected culture and its parents. */
    defaultLocale: string;

    /** Locales mapped to dictionaries of dotted text keys. */
    locales: Readonly<Record<string, Readonly<StringsDictionary>>>;
}

/** Localizes the preview's composed elements and navigation without altering the document or editor chrome. */
export function withPreviewStrings(application: PreviewApplication | undefined, scene: Pick<PreviewScene, 'navigation'> | undefined, catalogs?: PreviewStringCatalogs, locale?: string): (PreviewApplication & Pick<PreviewScene, 'navigation'>) | undefined {
    if (!application) return undefined;
    const navigation = scene?.navigation;
    if (!catalogs || !locale) return { ...application, navigation };

    const dictionary = previewDictionaryOf(catalogs, locale);
    const { composition } = application;
    return {
        ...application,
        composition: {
            ...composition,
            decorate: element => resolveStringsInElement(composition.decorate?.(element) ?? element, dictionary),
        },
        navigation: withStringsResolved(navigation, dictionary),
    };
}

function catalogCulture(locale: string): string | undefined {
    try {
        return new Intl.Locale(locale).baseName;
    } catch {
        return undefined;
    }
}

function previewDictionaryOf(catalogs: PreviewStringCatalogs, locale: string): StringsDictionary {
    // Mirror Stage runtime's stageDictionaryFallbacks, overlaying in reverse order so the most specific value wins per key.
    const cultures = new Set<string>();
    for (let culture = catalogCulture(locale); culture; culture = culture.substring(0, culture.lastIndexOf('-'))) {
        cultures.add(culture);
    }
    const fallback = catalogCulture(catalogs.defaultLocale);
    if (fallback) cultures.add(fallback);

    const dictionaries = Object.entries(catalogs.locales).map(([name, dictionary]) => ({ culture: catalogCulture(name), dictionary }));
    return Object.fromEntries([...cultures].reverse().flatMap(culture => dictionaries
        .filter(entry => entry.culture === culture)
        .flatMap(entry => Object.entries(entry.dictionary))));
}

// Like Stage, resolve navigation separately: the shell reads this model rather than composing it as elements.
function withStringsResolved<T>(value: T, dictionary: StringsDictionary): T {
    if (typeof value === 'string') return resolveStringsValue(value, dictionary) as T;
    if (Array.isArray(value)) return value.map(entry => withStringsResolved(entry, dictionary)) as T;
    if (value !== null && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, withStringsResolved(entry, dictionary)])) as T;
    }
    return value;
}
