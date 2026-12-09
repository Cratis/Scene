// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, '../shell/layout.css'), 'utf8');

const darkBlock = (selector: string): string => {
    const start = css.indexOf(selector);
    return start < 0 ? '' : css.slice(start, css.indexOf('}', start));
};

describe('when the dark scheme has no design system tokens', () => {
    it('should give the shell palette light text on a dark card', () => {
        const block = darkBlock("[data-scene-color-scheme='dark'] .shell-bar {");
        block.should.contain('--layout-text: var(--ds-text-default-text, #e5e7eb)');
        block.should.contain('--layout-card: var(--ds-card-default-background, #1f2937)');
    });

    it('should give the foundation components (empty state heading and icon circle) dark fallbacks', () => {
        const block = darkBlock("[data-scene-color-scheme='dark'] .foundation {");
        block.should.contain('--foundation-text: var(--ds-text-default-text, #e5e7eb)');
        block.should.contain('--foundation-highlight: var(--ds-menu-default-background-selected, #312e81)');
    });

    it('should leave the light fallbacks of the shell palette unchanged', () => {
        css.should.contain('--layout-text: var(--ds-text-default-text, #1f2430);');
        css.should.contain('--foundation-surface: var(--ds-card-default-background, #ffffff);');
    });
});
