// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { render } from '@testing-library/react';
import { SceneElementView } from '@cratis/scene.react';
import { cratisComponents } from '../../cratisComponents';
import { externalComponent } from '../../given';

/** Renders a `Cratis.Components` input the way a screen would place it, from its bare name and properties. */
export const renderInput = (name: string, properties: Record<string, unknown>) =>
    render(<SceneElementView element={externalComponent(`Cratis.Components:${name}`, properties)} registry={cratisComponents} resolveBinding={() => undefined} />);
