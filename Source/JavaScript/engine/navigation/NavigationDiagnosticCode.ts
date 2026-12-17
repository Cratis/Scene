// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

/**
 * What is wrong with a navigation destination. The values are shared with the C# engine so both report
 * the same code for the same model.
 */
export enum NavigationDiagnosticCode {
    /** Two destinations that go to different targets share one URL. */
    DuplicateRoute = 'duplicateRoute',

    /** Two surfaces declare a slot with the same name, so a destination cannot tell them apart. */
    DuplicateSlot = 'duplicateSlot',

    /** A destination names a slot that no layout or screen template declares. */
    MissingSlot = 'missingSlot',

    /** A destination names a slot that cannot host what it opens. */
    IncompatibleSlot = 'incompatibleSlot',

    /** Screens are placed in slots owned by each other, so composition never terminates. */
    NavigationCycle = 'navigationCycle',

    /** A destination opens a screen or dialog that does not exist, or names nothing to open. */
    UnavailableTarget = 'unavailableTarget',

    /** A navigation item has no target, or targets a module, feature or screen the application does not have. */
    NavTargetMissing = 'navTargetMissing',

    /** A navigation item renders into a slot the layout does not declare. */
    NavSlotUnknown = 'navSlotUnknown',

    /** Two navigation items of one region share an id. */
    NavDuplicateId = 'navDuplicateId',

    /** A navigation item targets a module that has no feature to go to. */
    NavModuleWithoutFeatures = 'navModuleWithoutFeatures',

    /** A module's own navigation item targets a different module. */
    NavTargetOutOfScope = 'navTargetOutOfScope',

    /** A navigation item names a screen that does not fit a page. */
    NavTargetNotPage = 'navTargetNotPage',

    /** A navigation item names a screen that is declared more than once in its feature. */
    NavTargetAmbiguous = 'navTargetAmbiguous',
}
