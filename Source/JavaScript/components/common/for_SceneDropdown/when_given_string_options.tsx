// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SceneElementView } from '@cratis/scene.react';
import { cratisComponents } from '../../cratisComponents';
import { externalComponent } from '../../given';

const open = (options: unknown[], properties: Record<string, unknown> = {}) => {
    render(<SceneElementView element={externalComponent('Cratis.Components:dropdown', { options, ...properties })} registry={cratisComponents} resolveBinding={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Select an item' }));
    return screen.getAllByRole('option').map(option => option.textContent);
};

describe('when a dropdown is given options', () => {
    afterEach(cleanup);

    it('should list each string as an option label', () => open(['Bronze', 'Silver', 'Gold']).should.deep.equal(['Bronze', 'Silver', 'Gold']));
    it('should list each number as an option label', () => open([1, 2, 3]).should.deep.equal(['1', '2', '3']));
    it('should list the label of each record', () => open([{ label: 'Bronze', value: 'b' }, { label: 'Silver', value: 's' }]).should.deep.equal(['Bronze', 'Silver']));
    it('should list a record field named by optionLabel', () => open([{ name: 'Gold', id: 'g' }], { optionLabel: 'name', optionValue: 'id' }).should.deep.equal(['Gold']));
    it('should list nothing when there are no options', () => {
        render(<SceneElementView element={externalComponent('Cratis.Components:dropdown', {})} registry={cratisComponents} resolveBinding={() => undefined} />);
        screen.queryAllByRole('option').should.have.lengthOf(0);
    });
});
