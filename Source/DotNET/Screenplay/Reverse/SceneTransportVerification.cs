// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Nodes;
using Cratis.Screenplay;
using Cratis.Screenplay.Diagnostics;
using Cratis.Screenplay.Printing;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.Reverse;

/// <summary>
/// Proves a typed transport by doing it: the screens and forms are printed, compiled and read back, and the document they
/// read back to must say what the original says. Whatever does not survive is named, so nothing is lost silently.
/// </summary>
static class SceneTransportVerification
{
    const string ModuleName = "SceneTransport";

    static readonly ScreenplayPrinter _printer = new();
    static readonly ScreenplayCompiler _compiler = new();

    public static bool CanReopen(IReadOnlyList<ScreenSyntax> screens, IReadOnlyList<FormSyntax> forms, SceneDeclarationSet declarations, SceneTransportGaps gaps, IReadOnlyCollection<string>? foreignScreens) =>
        Reopen(screens, forms, declarations, gaps, foreignScreens) is not null;

    public static void RoundTrip(string role, JsonObject source, IReadOnlyList<ScreenSyntax> screens, IReadOnlyList<FormSyntax> forms, SceneDeclarationSet declarations, SceneTransportGaps gaps, bool verbatim, IReadOnlyCollection<string>? foreignScreens)
    {
        if (Reopen(screens, forms, declarations, gaps, foreignScreens) is not { } reopened)
        {
            return;
        }

        // The navigation is not part of what a skeleton module carries - it names the application's modules - and is proven on its own.
        var withoutNavigation = (JsonObject)source.DeepClone();
        withoutNavigation.Remove(SceneNavigation.Member);
        SceneForms.ForgetResponseKindsCarriedByName(withoutNavigation);
        var document = SceneScreens.ToJson(role, reopened.Screens, reopened.Forms, reopened.Declarations, [], verbatim);

        // An outlet of navigation a layout declares reads back as the navigation it opens, which is proven on its own too.
        document.Remove(SceneNavigation.Member);
        if (verbatim)
        {
            document.Remove(SceneNative.Member);
        }

        SceneNative.LiftTitles(withoutNavigation, document);

        if (SceneDocumentCanonicalForm.FirstDifference(withoutNavigation, document) is { } difference)
        {
            gaps.Add($"Scene document member '{difference}' does not survive the typed Screenplay round trip.");
        }
    }

    static IEnumerable<ToolbarButtonSyntax> ButtonsOf(OutletItemSyntax item) => item switch
    {
        ToolbarButtonSyntax button => [button],
        OutletGroupSyntax group => group.Buttons,
        _ => []
    };

    /// <summary>
    /// The buttons of the toolbars a screen places, wherever it places them: in a template's slot, a section or a component's slot.
    /// </summary>
    static IEnumerable<ToolbarButtonSyntax> ToolbarButtonsIn(IEnumerable<ScreenDirectiveSyntax> directives) =>
        directives.SelectMany(directive => directive switch
        {
            ScreenToolbarSyntax toolbar => toolbar.Buttons,
            ScreenTemplateReferenceSyntax template => template.Slots.SelectMany(slot => ToolbarButtonsIn(slot.Directives)),
            ScreenSlotSyntax slot => ToolbarButtonsIn(slot.Directives),
            ScreenSectionSyntax section => ToolbarButtonsIn(section.Directives),
            ScreenComponentSyntax component => component.Slots.SelectMany(slot => ToolbarButtonsIn(slot.Directives)),
            _ => []
        });

    /// <summary>
    /// The one slice a skeleton text declares, or null when it declares none or several.
    /// </summary>
    static SliceSyntax? ReadSlice(string text) =>
        new ScreenplayCompiler().Parse(text, "Source") is { Value: { } application } &&
        application.Modules.SingleOrDefault()?.Features.SingleOrDefault()?.Slices.SingleOrDefault() is { } slice
            ? slice
            : null;

    /// <summary>
    /// A hook names the State Change slice it starts, which the skeleton does not otherwise have: it declares each one, with a command that takes its identifier from
    /// the item or the screen and, when a hook opens it, a screen to open.
    /// </summary>
    static IEnumerable<ModuleSyntax> HookedModules(IEnumerable<ScreenSyntax> screens, SceneDeclarationSet declarations)
    {
        var outlets = screens.SelectMany(screen => screen.Outlets).Concat(declarations.FeatureOutlets.SelectMany(level => level.Outlets));
        var toolbars = screens.SelectMany(screen => ToolbarButtonsIn(screen.Directives));
        var buttons = outlets.SelectMany(outlet => outlet.Items).SelectMany(ButtonsOf).Concat(toolbars).Where(button => button.Slice is not null);

        return buttons.GroupBy(button => button.Slice!, StringComparer.Ordinal).Select(hooks =>
        {
            var path = hooks.Key.Split('.');
            var name = path[^1];
            var feature = path.Length > 1 ? path[^2] : "Hooks";
            var module = path.Length > 2 ? path[^3] : "Hooked";
            var screen = hooks.Any(hook => hook.Opens != HookOpening.Runs) ? $"      screen {name}\n        title \"{name}\"\n" : string.Empty;
            var text = $"module Source\n  feature Source\n    slice StateChange {name}\n      command {name}\n        id Uuid identifier\n        produces {name}Done\n          for id\n      event {name}Done\n        id Uuid\n{screen}";
            return (Module: module, Feature: feature, Slice: ReadSlice(text));
        }).Where(hook => hook.Slice is not null).GroupBy(hook => hook.Module, StringComparer.Ordinal).Select(modules => new ModuleSyntax(
            modules.Key,
            [],
            [.. modules.GroupBy(hook => hook.Feature, StringComparer.Ordinal).Select(features => new FeatureSyntax(features.Key, [], [.. features.Select(hook => hook.Slice!)], SourceLocation.Start))],
            SourceLocation.Start));
    }

    static bool IsBoundTitle(ScreenDirectiveSyntax directive) => directive is ScreenTitleSyntax { Binding: not null };

    static bool HasBoundHeading(ScreenSyntax screen) =>
        screen.Directives.OfType<ScreenTemplateReferenceSyntax>().Any() &&
        screen.Directives.OfType<ScreenTitleSyntax>().ToArray() is [{ Binding: not null }];

    static ScreenSyntax WithoutHeadingBinding(ScreenSyntax screen) => HasBoundHeading(screen)
        ? screen with { Directives = [.. screen.Directives.Select(directive => directive is ScreenTitleSyntax { Binding: not null } title ? title with { Binding = null } : directive)] }
        : screen;

    /// <summary>
    /// Pairs a parsed heading with the literal heading at the same position in the compiled screen. Only the parsed
    /// heading is restored; all other directives and declarations come from the compiled transport.
    /// </summary>
    static ScreenSyntax[]? RestoreHeadings(IEnumerable<ScreenSyntax> compiled, IEnumerable<ScreenSyntax> parsed, IEnumerable<ScreenSyntax> original, SceneTransportGaps gaps)
    {
        var screens = compiled.ToArray();
        var written = parsed.ToLookup(screen => screen.Name, StringComparer.Ordinal);
        foreach (var screen in original.Where(HasBoundHeading))
        {
            var directives = screen.Directives.ToArray();
            var position = Array.FindIndex(directives, IsBoundTitle);
            var authored = (ScreenTitleSyntax)directives[position];
            var targets = Enumerable.Range(0, screens.Length).Where(index => screens[index].Name == screen.Name).ToArray();
            if (written[screen.Name].ToArray() is [var parsedScreen] && targets is [var target] &&
                RestoreHeading(screens[target], parsedScreen.Directives.ElementAtOrDefault(position), position, authored) is { } restored)
            {
                screens[target] = restored;
                continue;
            }

            gaps.Member($"screen '{screen.Name}'", "titleFrom", "the parsed heading could not be paired with the compiled screen");
            return null;
        }

        return screens;
    }

    static ScreenSyntax? RestoreHeading(ScreenSyntax compiled, ScreenDirectiveSyntax? parsed, int position, ScreenTitleSyntax authored)
    {
        if (parsed is not ScreenTitleSyntax heading || !SameHeading(heading, authored))
        {
            return null;
        }

        var directives = compiled.Directives.ToArray();
        if (directives.ElementAtOrDefault(position) is not ScreenTitleSyntax { Binding: null } literal || literal.Text != heading.Text)
        {
            return null;
        }

        directives[position] = heading;
        return compiled with { Directives = directives };
    }

    static bool SameHeading(ScreenTitleSyntax parsed, ScreenTitleSyntax authored) =>
        (parsed.Text, parsed.Binding?.Path, parsed.Binding?.BindingKind) == (authored.Text, authored.Binding?.Path, authored.Binding?.BindingKind);

    static (IEnumerable<ScreenSyntax> Screens, IEnumerable<FormSyntax> Forms, SceneDeclarationSet Declarations)? Reopen(IReadOnlyList<ScreenSyntax> screens, IReadOnlyList<FormSyntax> forms, SceneDeclarationSet declarations, SceneTransportGaps gaps, IReadOnlyCollection<string>? foreignScreens)
    {
        // A picker chooses from a query the application declares, so the skeleton declares the ones the forms choose from.
        var pickerQueries = forms.SelectMany(form => form.Fields).Select(field => field.Choices?.Query).OfType<string>().Select(query => query.Split('.')[^1]).Distinct(StringComparer.Ordinal)
            .Select(query => new QuerySyntax(query, new TypeRefSyntax($"{query}Row", true, false, SourceLocation.Start), null, [], null, SourceLocation.Start)).ToArray();
        var slice = new SliceSyntax(Cratis.Screenplay.Syntax.SliceType.StateView, "Screens", [], [], pickerQueries, [], [], [], screens, [], [], SourceLocation.Start);

        // Declare foreign screens in a separate slice for resolution, without reopening them as part of the document.
        var stubs = (foreignScreens ?? []).Except(screens.Select(screen => screen.Name), StringComparer.Ordinal).Where(SceneJson.IsIdentifier)
            .Select(name => new ScreenSyntax(name, null, [], SourceLocation.Start)).ToArray();
        var foreign = slice with { Name = "ForeignScreens", Screens = stubs, Queries = [] };

        // How the document's features refine outlets is proven where it is written: on features of that name, beside the one the screens are in.
        var levels = declarations.FeatureOutlets.Select(level => new FeatureSyntax(level.Feature, [], [], SourceLocation.Start) { Outlets = level.Outlets }).ToArray();
        var hooked = HookedModules(screens, declarations).ToArray();
        ApplicationSyntax Application(SliceSyntax transported)
        {
            var feature = new FeatureSyntax("Screens", [], stubs.Length == 0 ? [transported] : [transported, foreign], SourceLocation.Start);
            var module = new ModuleSyntax(ModuleName, declarations.ScreenTemplates, [feature, .. levels], SourceLocation.Start, Forms: forms, DialogTemplates: declarations.DialogTemplates);
            return new([], [], [], [module, .. hooked], SourceLocation.Start, Layouts: declarations.Layouts.Count > 0 ? declarations.Layouts : null)
            {
                Exposures = declarations.Exposures,
                InstanceContributions = declarations.Instances
            };
        }

        if (CompileTransport(screens, slice, Application, gaps) is not { } transport)
        {
            return null;
        }

        var (compiled, parsed) = transport;
        var reopened = compiled.Modules.Single(candidate => string.Equals(candidate.Name, ModuleName, StringComparison.Ordinal));
        var reopenedScreens = reopened.Features.Single(candidate => candidate.Slices.Any()).Slices.Single(candidate => candidate.Name == slice.Name).Screens;
        if (parsed is not null)
        {
            var parsedScreens = parsed.Modules.Where(module => module.Name == ModuleName).SelectMany(module => module.Features)
                .Where(feature => feature.Name == "Screens").SelectMany(feature => feature.Slices).Where(candidate => candidate.Name == slice.Name)
                .SelectMany(candidate => candidate.Screens);
            if (RestoreHeadings(reopenedScreens, parsedScreens, screens, gaps) is not { } restored)
            {
                return null;
            }

            reopenedScreens = restored;
        }

        return (reopenedScreens, reopened.Forms ?? [], SceneDeclarationSet.Of(compiled, reopened));
    }

    static (ApplicationSyntax Compiled, ApplicationSyntax? Parsed)? CompileTransport(IReadOnlyList<ScreenSyntax> screens, SliceSyntax slice, Func<SliceSyntax, ApplicationSyntax> application, SceneTransportGaps gaps)
    {
        string source;
        ApplicationSyntax? parsed = null;
        try
        {
            source = _printer.Print(application(slice));
            if (screens.Any(HasBoundHeading))
            {
                // The assembled host owns the title's read model and query. Prove the authored binding's syntax,
                // then compile everything else without asking the standalone skeleton to validate that binding.
                var parsing = _compiler.Parse(source);
                if (parsing is not { Success: true, Value: { } syntax })
                {
                    var error = parsing.Diagnostics.FirstOrDefault(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error);
                    gaps.Add($"Scene document does not parse as typed Screenplay: {error?.Message ?? "the parser refused it"}.");
                    return null;
                }

                parsed = syntax;
                source = _printer.Print(application(slice with { Screens = [.. screens.Select(WithoutHeadingBinding)] }));
            }
        }
        catch (UnsupportedSyntaxForPrinting unsupported)
        {
            gaps.Add($"Scene document cannot be written as typed Screenplay: {unsupported.Message}");
            return null;
        }

        var compilation = _compiler.Compile(source);
        if (compilation is not { Success: true, Value: { } compiled })
        {
            var error = compilation.Diagnostics.FirstOrDefault(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error);
            gaps.Add($"Scene document does not compile as typed Screenplay: {error?.Message ?? "the compiler refused it"}.");
            return null;
        }

        return (compiled, parsed);
    }
}
