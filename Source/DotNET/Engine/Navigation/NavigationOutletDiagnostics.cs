// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Scene.Engine.Structure;
using Cratis.Scene.Model.Navigation;
using Cratis.Scene.Model.Outlets;
using Cratis.Scene.Model.Screens;

namespace Cratis.Scene.Engine.Navigation;

/// <summary>
/// Diagnoses the navigation outlets of an application against its structure: duplicate item ids, targets that are missing, out of
/// scope or lead nowhere, slots the layout does not declare, and buttons that open slices that do not exist. The application's outlets
/// are checked first, in the order they are declared, then each module in the order they are declared - its refinements, then its
/// contributions; items are visited depth first.
/// </summary>
/// <remarks>
/// Problems with the outlets themselves - a refinement of an outlet nobody declares, an item of the wrong kind, a hidden item that is
/// not there - are what <see cref="Outlets.OutletDiagnostics"/> reports over <see cref="NavigationOutlets.Levels"/>.
/// The TypeScript engine (<c language="csharp">diagnoseNavigationOutlets</c>) reports the same codes and messages in the same order;
/// both are asserted against <c language="csharp">navigation-inheritance-fixtures.json</c>, <c language="csharp">navigation-targets-fixtures.json</c>
/// and <c language="csharp">navigation-diagnostic-fixtures.json</c>.
/// </remarks>
public static class NavigationOutletDiagnostics
{
    /// <summary>
    /// Diagnoses the navigation outlets.
    /// </summary>
    /// <param name="index">The modules, features and slices of the application.</param>
    /// <param name="navigation">The application's outlets and how each module refines them.</param>
    /// <param name="slots">The slots items may render into; <c language="csharp">content</c> only when <see langword="null"/>.</param>
    /// <returns>The problems found, in a stable order.</returns>
    public static IReadOnlyList<NavigationDiagnostic> Diagnose(ApplicationStructureIndex index, NavigationModel navigation, IReadOnlyList<string>? slots = null) =>
        Diagnose(index, navigation, slots, null);

    /// <summary>
    /// Diagnoses the navigation outlets against the application structure and its screens.
    /// </summary>
    /// <param name="index">The modules, features and slices of the application.</param>
    /// <param name="navigation">The application's outlets and how each module refines them.</param>
    /// <param name="slots">The slots items may render into; <c language="csharp">content</c> only when <see langword="null"/>.</param>
    /// <param name="screens">The application's screens; <see langword="null"/> when the catalog is not known.</param>
    /// <returns>The problems found, in a stable order.</returns>
    public static IReadOnlyList<NavigationDiagnostic> Diagnose(ApplicationStructureIndex index, NavigationModel navigation, IReadOnlyList<string>? slots, IReadOnlyList<Screen>? screens)
    {
        var catalog = new TargetCatalog(index, screens);
        slots ??= [NavigationOutlets.PrimarySlot];
        var diagnostics = new List<NavigationDiagnostic>();

        foreach (var outlet in navigation.Application.Outlets ?? [])
        {
            Check(catalog, slots, diagnostics, null, outlet.Name, outlet.Kind, outlet.Defaults, []);
        }

        foreach (var moduleNavigation in navigation.Modules)
        {
            foreach (var refinement in moduleNavigation.Refinements ?? [])
            {
                if (NavigationOutlets.FindApplicationOutlet(navigation, refinement.Outlet) is not { } declared) continue;
                var inherited = NavigationOutlets.ModeOf(refinement) == OutletMode.Extends
                    ? NavigationOutlets.CollectIds(declared.Defaults, NavigationOutlets.AllowsSubItems(declared.Name, declared.Kind))
                    : [];
                Check(catalog, slots, diagnostics, moduleNavigation.Module, declared.Name, declared.Kind, refinement.Items ?? [], inherited);
            }

            foreach (var contribution in moduleNavigation.Contributions ?? [])
            {
                if (NavigationOutlets.FindApplicationOutlet(navigation, contribution.Outlet) is not { } declared) continue;
                Check(catalog, slots, diagnostics, moduleNavigation.Module, declared.Name, declared.Kind, contribution.Items, []);
            }
        }

        return diagnostics;
    }

    static void Check(
        TargetCatalog catalog,
        IReadOnlyList<string> slots,
        List<NavigationDiagnostic> diagnostics,
        string? owner,
        string outlet,
        OutletKind kind,
        IReadOnlyList<OutletItem> items,
        IReadOnlyList<string> inherited)
    {
        var scope = owner is null ? "the application" : $"module '{owner}'";
        var nested = NavigationOutlets.AllowsSubItems(outlet, kind);
        var seen = new HashSet<string>(StringComparer.Ordinal);

        void Visit(IEnumerable<OutletItem> level)
        {
            foreach (var item in level)
            {
                var entry = $"{owner ?? "application"}:{outlet}:{item.Id}";
                void Report(NavigationDiagnosticCode code, string message) => diagnostics.Add(new(code, message, entry));
                var isItem = item is OutletNavigationItem;
                var what = isItem ? "Navigation item" : "Navigation button";
                if (seen.Contains(item.Id))
                {
                    Report(NavigationDiagnosticCode.NavDuplicateId, $"{what} '{item.Id}' is used more than once in {scope} {outlet}.");
                }
                else if (inherited.Contains(item.Id))
                {
                    Report(NavigationDiagnosticCode.NavDuplicateId, $"{what} '{item.Id}' in {scope} {outlet} is also used by an application {(isItem ? "item" : "button")}, and the module extends the application's.");
                }

                seen.Add(item.Id);

                switch (item)
                {
                    case OutletNavigationItem navigationItem:
                        CheckItem(catalog, slots, owner, navigationItem, Report);
                        if (nested && navigationItem.Children is { } children) Visit(children);
                        break;
                    case OutletButton button:
                        if (!string.IsNullOrEmpty(button.Slice) && catalog.Index.FindSlice(button.Slice) is null)
                        {
                            Report(NavigationDiagnosticCode.NavTargetMissing, $"Navigation button '{button.Id}' opens slice '{button.Slice}', which does not exist.");
                        }

                        break;
                }
            }
        }

        Visit(items);
    }

    static void CheckItem(TargetCatalog catalog, IReadOnlyList<string> slots, string? owner, OutletNavigationItem item, Action<NavigationDiagnosticCode, string> report)
    {
        CheckTarget(catalog, owner, item, report);
        var slot = item.Slot ?? NavigationOutlets.PrimarySlot;
        if (!slots.Contains(slot))
        {
            report(NavigationDiagnosticCode.NavSlotUnknown, $"Navigation item '{item.Id}' renders into slot '{slot}', which the layout does not declare.");
        }
    }

    static void CheckTarget(TargetCatalog catalog, string? owner, OutletNavigationItem item, Action<NavigationDiagnosticCode, string> report)
    {
        var (index, screens) = catalog;
        var module = item.Target?.Module;
        var hasChildren = item.Children is { Count: > 0 };
        if (string.IsNullOrEmpty(module))
        {
            // An item that only groups sub-items needs no target of its own, and a screen target is resolved by the host.
            if (!hasChildren && item.Target?.Screen is null)
            {
                report(NavigationDiagnosticCode.NavTargetMissing, $"Navigation item '{item.Id}' has no target.");
            }

            return;
        }

        if (index.FindModule(module) is null)
        {
            report(NavigationDiagnosticCode.NavTargetMissing, $"Navigation item '{item.Id}' targets module '{module}', which does not exist.");
            return;
        }

        if (owner is not null && module != owner)
        {
            report(NavigationDiagnosticCode.NavTargetOutOfScope, $"Navigation item '{item.Id}' of module '{owner}' targets module '{module}'; a module's own items may only target that module.");
            return;
        }

        var feature = item.Target?.Feature;
        var resolvedFeature = string.IsNullOrEmpty(feature) ? index.FirstFeatureId(module) : $"{module}.{feature}";
        if (resolvedFeature is null)
        {
            report(NavigationDiagnosticCode.NavModuleWithoutFeatures, $"Navigation item '{item.Id}' targets module '{module}', which has no features to go to.");
        }
        else if (!string.IsNullOrEmpty(feature) && index.FindFeature(resolvedFeature) is null)
        {
            report(NavigationDiagnosticCode.NavTargetMissing, $"Navigation item '{item.Id}' targets feature '{resolvedFeature}', which does not exist.");
        }
        else
        {
            CheckScreen(screens, resolvedFeature, item, report);
        }
    }

    static void CheckScreen(IReadOnlyList<Screen>? screens, string feature, OutletNavigationItem item, Action<NavigationDiagnosticCode, string> report)
    {
        if (screens is null || item.Target?.Screen is not { } screen)
        {
            return;
        }

        var path = feature.Split('.');
        var matches = screens.Where(candidate => candidate.Name == screen && IsInFeature(candidate, feature, path)).Take(2).ToArray();
        if (matches.Length == 0)
        {
            report(NavigationDiagnosticCode.NavTargetMissing, $"Navigation item '{item.Id}' targets screen '{screen}', which does not exist in feature '{feature}'.");
        }
        else if (matches.Length > 1)
        {
            report(NavigationDiagnosticCode.NavTargetAmbiguous, $"Navigation item '{item.Id}' targets screen '{screen}', which is ambiguous in feature '{feature}'.");
        }
        else if (matches[0].Fits is { Count: > 0 } fits && !fits.Contains(ScreenFit.Page))
        {
            report(NavigationDiagnosticCode.NavTargetNotPage, $"Navigation item '{item.Id}' targets screen '{screen}' in feature '{feature}', which does not fit a page.");
        }
    }

    /// <summary>
    /// Decides whether a screen belongs to a feature. An adopted screen's executable feature belongs to its owning slice, not its declaration path.
    /// </summary>
    /// <param name="screen">The screen.</param>
    /// <param name="feature">The feature's full name.</param>
    /// <param name="path">The feature's declaration path.</param>
    /// <returns>True when the screen belongs to the feature.</returns>
    static bool IsInFeature(Screen screen, string feature, string[] path) =>
        screen.Owner is { } owner
            ? owner.LastIndexOf('.') == feature.Length && owner.StartsWith(feature, StringComparison.Ordinal)
            : screen.Path.SequenceEqual(path);

    sealed record TargetCatalog(ApplicationStructureIndex Index, IReadOnlyList<Screen>? Screens);
}
