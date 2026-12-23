// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { ExternalComponent, SceneElement, ScreenTemplate } from '@cratis/scene.model';
import { screenContent } from '../composeApplication';
import { element, ordersApplication } from '../for_ScenePreviewHost/given';

const asComponent = (value: SceneElement) => value as ExternalComponent;

function titledScreen(slotContent: Record<string, SceneElement[]>) {
    const application = ordersApplication();
    const seed = element('seed-header', 'pageHeader', { title: 'Deals' });
    const template: ScreenTemplate = { name: 'Seeded', fitsSlot: 'content', slots: [{ name: 'header' }, { name: 'body' }], content: { header: [seed] } };
    application.screenTemplates = [template];
    const screen = { ...application.screens[1], title: 'Orders', screenTemplate: template.name, slotContent };
    return { application, seed, screen };
}

describe('when composing a declared title', () => {
    describe('and the template seeds a header', () => {
        const { application, seed, screen } = titledScreen({});
        const content = screenContent(application, screen).content;

        it('should write it on the seeded header', () => asComponent(asComponent(content[0]).slots.header[0]).properties.title!.should.equal('Orders'));
        it('should add no other element', () => content.should.have.lengthOf(1));
        it('should leave the template unchanged', () => asComponent(seed).properties.title!.should.equal('Deals'));
    });

    describe('and the screen fills the header', () => {
        const { application, screen } = titledScreen({ header: [element('authored', 'test:page')] });
        const content = screenContent(application, screen).content;

        it('should put a title before the template', () => [asComponent(content[0]).componentName, asComponent(content[0]).properties.text].should.deep.equal(['core:title', 'Orders']));
        it('should leave the slot as it was authored', () => asComponent(content[1]).slots.header.map(value => asComponent(value).id).should.deep.equal(['authored']));
    });
});
