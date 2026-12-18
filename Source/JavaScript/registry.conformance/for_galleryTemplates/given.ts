// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

/** jsdom has neither observer nor matchMedia; PrimeReact's scroll areas and the shell's media queries need them. */
export function provideBrowserApis() {
    const observer = class {
        observe(): void { return undefined; }
        unobserve(): void { return undefined; }
        disconnect(): void { return undefined; }
    };
    window.ResizeObserver ??= observer as unknown as typeof ResizeObserver;
    window.IntersectionObserver ??= observer as unknown as typeof IntersectionObserver;
    window.matchMedia ??= ((query: string) => ({
        matches: false, media: query, onchange: null,
        addListener: () => undefined, removeListener: () => undefined,
        addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
}
