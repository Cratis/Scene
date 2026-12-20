// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { LogoKind, NavigationRegionKind, OutletKind, type ApplicationLogo, type Outlet, type SceneElement } from '@cratis/scene.model';
import { ShellKind, ShellSource, type EffectiveShell, type ResolvedProfileIdentity } from '@cratis/scene.engine';
import { ComponentName } from '../ComponentName';
import { externalComponent } from '../gallery/elements';
import { SlotName, shellComponentForLayout } from '../layouts';

/** Where the effective shell can draw chrome and which navigation outlets have a declared home. */
export interface ShellChromePlacement {
    /** The slots the shell declares. */
    slots: readonly string[];

    /** The navigation outlets placed in slots the shell declares. */
    navigationOutlets: readonly (Outlet & { slot: string })[];

    /**
     * True when the shell is an application's own layout drawn from its arrangement, so its outlets decide where
     * navigation goes. The blueprint's shells draw their topbar and sidebar themselves.
     */
    ownLayout?: boolean;
}

/** An own layout rendered outside the default blueprint's known shell components. */
export function isOwnApplicationLayout(shell: EffectiveShell): boolean {
    return shell.kind === ShellKind.Layout && shell.source === ShellSource.Own && shellComponentForLayout(shell.name) === undefined;
}

/**
 * Describes the shell's slots and which navigation outlets have a home in them.
 * @param shell The effective shell of the screen.
 * @param applicationOutlets The application's outlets, used when the shell declares no navigation outlets itself.
 * @returns The placement available to the host's chrome.
 */
export function shellChromePlacement(shell: EffectiveShell, applicationOutlets: readonly Outlet[] = []): ShellChromePlacement {
    const declared = (shell.template.outlets ?? []).filter(outlet => outlet.kind === OutletKind.Navigation);
    // The forward converter stores a layout's navigation declarations on the application navigation model.
    const outlets = declared.length > 0 ? declared : applicationOutlets;
    const navigationOutlets = outlets.filter((outlet): outlet is Outlet & { slot: string } =>
        outlet.kind === OutletKind.Navigation && outlet.slot !== undefined && shell.slots.includes(outlet.slot));
    return { slots: shell.slots, navigationOutlets, ownLayout: isOwnApplicationLayout(shell) };
}

/**
 * The chrome the application shell wraps every screen in when the model supplies navigation: a topbar and a sidebar. Neither
 * carries items - each shows the effective navigation of its region (`NavigationRegionView`), so inherit/extend/override
 * applies and nothing here knows the items. The logo is the application's (`navigation.application.logo`).
 *
 * @param logo The application's logo, when it has one.
 * @returns The slot content to give the shell.
 */
export function defaultApplicationChrome(logo?: ApplicationLogo, identity?: ResolvedProfileIdentity, placement?: ShellChromePlacement): Record<string, SceneElement[]> {
    const slots: Record<string, SceneElement[]> = {};
    if (identity) {
        slots.logo = [externalComponent('topbar-logo', ComponentName.Logo, {
            label: identity.name,
            initials: identity.initials,
            iconName: identity.kind === LogoKind.Icon ? identity.icon : undefined,
            lightImageUrl: identity.kind === LogoKind.Image ? identity.image : undefined,
            showName: identity.showName,
            targetScreen: '',
        })];
    } else if (logo) {
        slots.logo = [externalComponent('topbar-logo', ComponentName.Logo, {
            label: logo.title,
            initials: logo.title.slice(0, 1).toUpperCase(),
            lightImageUrl: logo.image || undefined,
            targetScreen: '',
        })];
    }

    // With no authored trail, the breadcrumb follows the screen on the page.
    const breadcrumb = externalComponent('breadcrumb', ComponentName.Breadcrumb, {});
    if (placement?.navigationOutlets.length) return ownNavigationChrome(placement.navigationOutlets, slots, breadcrumb);

    return {
        [SlotName.Topbar]: [externalComponent('topbar', ComponentName.Topbar, {}, slots)],
        [SlotName.Sidebar]: [externalComponent('sidebar', ComponentName.Sidebar, {})],
        [SlotName.Breadcrumb]: [breadcrumb],
    };
}

function ownNavigationChrome(outlets: ShellChromePlacement['navigationOutlets'], logo: Record<string, SceneElement[]>, breadcrumb: SceneElement): Record<string, SceneElement[]> {
    const chrome: Record<string, SceneElement[]> = { [SlotName.Breadcrumb]: [breadcrumb] };
    outlets.forEach((outlet, index) => {
        const component = outlet.name === NavigationRegionKind.Topbar ? ComponentName.Topbar : ComponentName.Sidebar;
        const region = externalComponent(`navigation-${outlet.name}`, component, { navigationRegion: outlet.name, showToggle: false }, index === 0 ? logo : {});
        (chrome[outlet.slot] ??= []).push(region);
    });
    return chrome;
}
