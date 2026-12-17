// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { IconButton } from '@cratis/components/Common';
import { ShellIcon } from './ShellIcon';
import { RegisteredComponentProps } from '@cratis/scene.react';
import { isPointerRevealMode, useLayoutConfig } from '../configuration';
import { NavigationRegionKind } from '@cratis/scene.model';
import { readBoolean, readString } from './elementProperties';
import { RegionNavigation, useHasRegionNavigation } from './RegionNavigation';

/**
 * The sidebar's own chrome, inside the panel {@link AppShell} positions.
 *
 * The panel and its contents are deliberately different components. Everything about *where* the sidebar
 * is - translated off-canvas, collapsed to a rail, growing on hover - belongs to the mode and therefore to
 * the shell; everything about *what is in it* belongs to the screen. A template can replace this header
 * wholesale without any of the mode CSS noticing.
 *
 * When the application supplies a navigation model and the sidebar has no `content` of its own, the content is the effective
 * navigation of the sidebar region for the module on the page (set `regionNavigation` to false to opt out).
 *
 * The pin button only appears in `reveal` and `drawer`, the two modes where the sidebar answers to the
 * pointer and therefore needs a way to be made to stay.
 */
export function Sidebar({ element, slots }: RegisteredComponentProps) {
    const { effectiveMode, config, toggleSidebarAnchor } = useLayoutConfig();
    const hasRegion = useHasRegionNavigation();
    const title = readString(element, 'title');
    const region = readString(element, 'navigationRegion', NavigationRegionKind.Sidebar);
    const isPinnable = readBoolean(element, 'showToggle', true) && isPointerRevealMode(effectiveMode);

    return (
        <>
            <div className='layout-sidebar-header' data-scene-id={element.id}>
                {slots.logo}
                {title && <span className='layout-sidebar-title'>{title}</span>}
                {isPinnable && (
                    <IconButton
                        type='button'
                        variant='ghost'
                        shape='pill'
                        className='layout-icon-button'
                        aria-label={config.isSidebarAnchored ? 'Unpin the menu' : 'Pin the menu open'}
                        aria-pressed={config.isSidebarAnchored}
                        icon={<ShellIcon name={config.isSidebarAnchored ? 'lock' : 'lock-open'} />}
                        onClick={toggleSidebarAnchor} />
                )}
            </div>
            {slots.content?.length ? slots.content : hasRegion && readBoolean(element, 'regionNavigation', true) ? <RegionNavigation region={region} /> : null}
        </>
    );
}
