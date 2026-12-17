// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { expect } from 'chai';
import { render, screen } from '@testing-library/react';
import { Control, ExternalComponent, HorizontalAlignment, VerticalAlignment, Visibility } from '@cratis/scene.model';
import { SceneElementView } from '../SceneElementView';
import { coreComponents } from '../core';

function control(id: string): Control {
    return {
        id,
        name: id,
        properties: {},
        visibility: Visibility.Visible,
        isEnabled: true,
        opacity: 1,
        size: {},
        zIndex: 0,
        minimumSize: {},
        maximumSize: {},
        margin: { left: 0, top: 0, right: 0, bottom: 0 },
        horizontalAlignment: HorizontalAlignment.Stretch,
        verticalAlignment: VerticalAlignment.Stretch,
        borderThickness: { left: 0, top: 0, right: 0, bottom: 0 },
        padding: { left: 0, top: 0, right: 0, bottom: 0 },
        tabIndex: 0,
    };
}

describe('when siblings share an element id', () => {
    // A screen and its template both declare `gridFilters`, so the composed card holds the two side by side.
    const fromTemplate: ExternalComponent = { ...control('gridFilters'), componentName: 'core:text', properties: { text: 'From the template' }, slots: {} };
    const fromScreen: ExternalComponent = { ...control('gridFilters'), componentName: 'core:text', properties: { text: 'From the screen' }, slots: {} };
    const card: ExternalComponent = { ...control('card'), componentName: 'core:card', slots: { content: [fromTemplate, fromScreen] } };

    let errors: unknown[][];
    let original: typeof console.error;

    beforeEach(() => {
        errors = [];
        original = console.error;
        console.error = (...args: unknown[]) => { errors.push(args); };
        render(<SceneElementView element={card} registry={coreComponents} resolveBinding={() => undefined} />);
    });

    afterEach(() => {
        console.error = original;
    });

    it('should render both elements', () => {
        screen.queryAllByText(/^From the (template|screen)$/).map(element => element.textContent).should.deep.equal(['From the template', 'From the screen']);
    });

    it('should render them in order', () => {
        const text = document.body.textContent ?? '';
        expect(text.indexOf('From the template')).to.be.lessThan(text.indexOf('From the screen'));
    });

    it('should not warn about duplicate keys', () => {
        expect(errors.filter(args => args.some(arg => String(arg).includes('same key')))).to.deep.equal([]);
    });
});
