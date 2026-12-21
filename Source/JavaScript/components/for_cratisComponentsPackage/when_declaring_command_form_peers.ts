// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { readFileSync } from 'node:fs';
import { expect } from 'vitest';

// The workspace test command runs from this package root; do not rely on Vite's virtual import.meta.url.
const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
    name: string;
    peerDependencies: Record<string, string>;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
};

describe('when declaring native command form peers', () => {
    it('requires the published footer and native custom-error execution contracts', () => {
        expect(packageJson.name).toBe('@cratis/scene.components');
        // The package updater raises this caret range with each release; 4.85.5 is the floor that publishes the contracts.
        const range = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(packageJson.peerDependencies['@cratis/components']);
        expect(range).not.toBeNull();
        const [major, minor, patch] = range!.slice(1).map(Number);
        expect(major).toBe(4);
        expect(minor > 85 || (minor === 85 && patch >= 5)).toBe(true);
        expect(packageJson.peerDependencies['@cratis/arc']).toBe('>=22.19.1 <26');
        expect(packageJson.peerDependencies['@cratis/arc.react']).toBe('>=22.19.1 <26');
    });

    it('requires Arc, because @cratis/components loads it at module load', () => {
        expect(packageJson.peerDependenciesMeta).toBeUndefined();
    });
});
