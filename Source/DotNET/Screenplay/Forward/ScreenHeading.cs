// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay.Syntax;
using SceneScreens = Cratis.Scene.Model.Screens;

namespace Cratis.Scene.Screenplay.Forward;

/// <summary>
/// The title a screen declares beside its template, and what else may not stand there.
/// </summary>
static class ScreenHeading
{
    /// <summary>
    /// The title beside the screen's template and where it takes its data from; nulls for a screen without a template.
    /// </summary>
    public static (string? Title, SceneScreens.ScreenTitleBinding? TitleFrom) Of(ScreenSyntax screen)
    {
        if (screen.File is not null ||
            screen.Directives.OfType<ScreenTemplateReferenceSyntax>().FirstOrDefault() is not { } template ||
            screen.Directives.OfType<ScreenTitleSyntax>().FirstOrDefault() is not { } title)
        {
            return (null, null);
        }

        return (title.Text, BindingOf(title, template));
    }

    /// <summary>
    /// The first top-level directive that cannot stand beside a template, or null. One title whose binding resolves can.
    /// </summary>
    public static ScreenDirectiveSyntax? FirstUnsupported(ScreenSyntax screen)
    {
        if (screen.File is not null || screen.Directives.OfType<ScreenTemplateReferenceSyntax>().FirstOrDefault() is not { } template)
        {
            return null;
        }

        var templates = 0;
        var titles = 0;
        foreach (var directive in screen.Directives)
        {
            var supported = directive switch
            {
                ScreenTemplateReferenceSyntax => ++templates == 1,
                ScreenTitleSyntax title => ++titles == 1 && (title.Binding is null || BindingOf(title, template) is not null),
                _ => false
            };
            if (!supported)
            {
                return directive;
            }
        }

        return null;
    }

    /// <summary>
    /// The title's binding as a query and a property, when exactly one data directive in the template's slots holds it.
    /// </summary>
    public static SceneScreens.ScreenTitleBinding? BindingOf(ScreenTitleSyntax title, ScreenTemplateReferenceSyntax template)
    {
        if (title.Binding is not { } binding)
        {
            return null;
        }

        var sources = TitleSources(binding.Path, [template]).ToArray();
        return sources is [var source] ? new(source.Query, binding.Path[(source.Type.Name.Length + 1)..]) : null;
    }

    /// <summary>
    /// The data visible to a screen title in Screenplay: through templates, their slots and sections, not component slots.
    /// </summary>
    public static IEnumerable<ScreenDataSyntax> TitleDataIn(IEnumerable<ScreenDirectiveSyntax> directives) =>
        directives.SelectMany(directive => directive switch
        {
            ScreenDataSyntax data => [data],
            ScreenTemplateReferenceSyntax template => TitleDataIn(template.Slots),
            ScreenSlotSyntax slot => TitleDataIn(slot.Directives),
            ScreenSectionSyntax section => TitleDataIn(section.Directives),
            _ => []
        });

    public static IEnumerable<ScreenDataSyntax> TitleSources(string path, IEnumerable<ScreenDirectiveSyntax> directives) =>
        TitleDataIn(directives).Where(data => path.StartsWith(data.Type.Name + ".", StringComparison.Ordinal));

    /// <summary>
    /// The data directives among the given ones, through sections and component slots.
    /// </summary>
    public static IEnumerable<ScreenDataSyntax> DataIn(IEnumerable<ScreenDirectiveSyntax> directives) =>
        directives.SelectMany(directive => directive switch
        {
            ScreenDataSyntax data => [data],
            ScreenSectionSyntax section => DataIn(section.Directives),
            ScreenComponentSyntax component => DataIn(component.Slots.SelectMany(slot => slot.Directives)),
            _ => []
        });

    /// <summary>
    /// The word a diagnostic names a directive with.
    /// </summary>
    public static string KindOf(ScreenDirectiveSyntax directive, ConversionDiagnostics diagnostics) => directive switch
    {
        ScreenTemplateReferenceSyntax => "template",
        ScreenBehaviorSyntax => "behavior",
        _ => ScreenDirectiveConverter.Kind(directive, diagnostics)
    };
}
