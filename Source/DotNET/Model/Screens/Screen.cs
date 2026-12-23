// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Serialization;
using Cratis.Scene.Model.ContributionPoints;
using Cratis.Scene.Model.Elements;
using Cratis.Scene.Model.Forms;
using Cratis.Scene.Model.Interactions;
using Cratis.Scene.Model.Outlets;

namespace Cratis.Scene.Model.Screens;

/// <summary>
/// A named screen: the structure it fills, the content that fills it, the forms it hosts, and whatever it
/// contributes to contribution points elsewhere in the tree.
/// </summary>
/// <remarks>
/// A screen is an instance, not a shape. The shape comes from either the application's
/// <see cref="Layouts.Layout"/> - for a screen that sits directly in the application shell - or a
/// <see cref="ScreenTemplate"/>, for one nested inside a module, feature or slice. Both declare slots; a
/// screen only ever fills them.
/// </remarks>
/// <param name="Name">The screen's name.</param>
/// <param name="Layout">The resolved name of the application <see cref="Layouts.Layout"/> this screen ultimately renders inside.</param>
/// <param name="SlotContent">The content filling each slot, keyed by slot name.</param>
/// <param name="Forms">The forms this screen hosts.</param>
/// <param name="Contributions">What this screen contributes to contribution points elsewhere in the tree.</param>
/// <param name="ScreenTemplate">
/// The resolved name of the <see cref="Screens.ScreenTemplate"/> this screen fills, or
/// <see langword="null"/> when it fills the <paramref name="Layout"/>'s own slots directly. The template's
/// <see cref="ScreenTemplate.FitsSlot"/> is what decides where it lands, so a screen never has to
/// state its own position.
/// </param>
public record Screen(
    string Name,
    string Layout,
    IReadOnlyDictionary<string, IReadOnlyList<SceneElement>> SlotContent,
    IReadOnlyList<Form> Forms,
    IReadOnlyList<Contribution> Contributions,
    string? ScreenTemplate = null)
{
    /// <summary>
    /// Gets the behaviors attached to the screen. Additive with whatever is attached further out or further in.
    /// </summary>
    public IReadOnlyList<Behavior> Behaviors { get; init; } = [];

    /// <summary>
    /// Gets the heading the screen declares beside its template. It may be a <c language="csharp">$strings.</c> reference, and is the
    /// fallback while <see cref="TitleFrom"/> has no data. <see langword="null"/> when the screen declares none there.
    /// </summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Title { get; init; }

    /// <summary>
    /// Gets where the screen's heading and breadcrumb title come from: a property of a query the screen already loads.
    /// <see langword="null"/> when the title is not taken from data.
    /// </summary>
    public ScreenTitleBinding? TitleFrom { get; init; }

    /// <summary>
    /// Gets the items the screen contributes to outlets (<c language="csharp">contribute to &lt;outlet&gt;</c>), such as navigation items for the
    /// <c language="csharp">Navigation</c> outlet of navigation. <see langword="null"/> when it contributes none.
    /// </summary>
    public IReadOnlyList<OutletContribution>? OutletContributions { get; init; }

    /// <summary>
    /// Gets the modules and features, outermost first, the screen was declared in - its place in the application
    /// hierarchy. It is what a destination's <c language="csharp">module</c>/<c language="csharp">feature</c> identity resolves against, and what a
    /// host groups an unlisted screen under, so the hierarchy no longer has to be reconstructed from the
    /// contributions that happen to list it. Empty for a screen that sits outside any module.
    /// </summary>
    public IReadOnlyList<string> Path { get; init; } = [];

    /// <summary>
    /// Gets the qualified id of the slice that declared the screen - the dotted path of module, features and slice, such as
    /// <c language="csharp">Sales.Orders.PlaceOrder</c>. Whoever composes the document sets it, because they know which slice each screen came
    /// from; nothing is matched by name. It is what a slice preview is scoped by: previewing a slice loads the screens it owns and the
    /// screens nobody owns, never another slice's. <see langword="null"/> for a screen no slice declared - the application's own, a
    /// blueprint's, a hand-authored one - which belongs to the application and so to every preview.
    /// </summary>
    public string? Owner { get; init; }

    /// <summary>
    /// Gets the places the screen fits, in order of preference: Screenplay's <c language="screenplay">fits dialog, drawer, pane</c>.
    /// An action that opens the screen automatically takes the first one the page has free. <see langword="null"/> or empty, the
    /// screen fits a dialog, where a command's form opened before screens listed what they fit.
    /// </summary>
    public IReadOnlyList<ScreenFit>? Fits { get; init; }
}
