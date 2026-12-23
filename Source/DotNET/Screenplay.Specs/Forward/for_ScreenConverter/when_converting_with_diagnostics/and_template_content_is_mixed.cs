// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay.Diagnostics;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.Forward.for_ScreenConverter.when_converting_with_diagnostics;

public class and_template_content_is_mixed : Specification
{
    static readonly SourceLocation _screenLocation = new(6, 3, "screens.play");
    static readonly SourceLocation _offending = new(9, 5, "screens.play");

    (ApplicationSyntax Application, ScreenSyntax Screen)[] _cases = [];
    (SceneApplication Application, UnsupportedScreenContent? Error)[] _results = [];

    void Establish()
    {
        var template = new ScreenTemplateReferenceSyntax("Workspace", [], _screenLocation);
        var title = new ScreenTitleSyntax("Heading", _screenLocation);
        ScreenDirectiveSyntax[][] cases =
        [
            [title, template, new ScreenTemplateReferenceSyntax("Workspace", [], _offending)],
            [title, template, new ScreenTitleSyntax("Second", _offending)],
            [template, new ScreenTitleSyntax("Bound", _offending) { Binding = new(UiBindingKind.DataContext, "Missing.name", _offending) }],
            [title, template, new ScreenDataSyntax(new TypeRefSyntax("Project", false, false, _offending), "Projects", null, _offending)],
        ];
        var good = new ScreenSyntax("Good", null, [title], _screenLocation);
        _cases = [.. cases.Select(directives => CaseOf(directives, good))];
    }

    void Because() => _results = [.. _cases.Select(candidate => (
        new ScreenplaySceneVisitor().Convert(candidate.Application),
        Catch.Exception(() => ScreenConverter.Convert(candidate.Screen, "Shell", [], [])) as UnsupportedScreenContent))];

    [Fact] void should_omit_only_the_unsupported_screen() =>
        _results.ShouldEachConformTo(result => result.Application.Screens.Single().Name == "Good");
    [Fact] void should_report_the_unsupported_screen_code() =>
        _results.ShouldEachConformTo(result => result.Application.ConversionDiagnostics.Single().Code == "STAGE-SCENE-SCREEN-001");
    [Fact] void should_locate_the_offending_directive_in_the_diagnostic() =>
        _results.ShouldEachConformTo(result => Equals(result.Application.ConversionDiagnostics.Single().Location, _offending));
    [Fact] void should_report_the_unsupported_screen_path() =>
        _results.ShouldEachConformTo(result => result.Application.ConversionDiagnostics.Single().Path == "Projects.Browsing.Bad");
    [Fact] void should_locate_the_offending_directive_in_the_exception() =>
        _results.ShouldEachConformTo(result => Equals(result.Error?.Location, _offending));

    static (ApplicationSyntax Application, ScreenSyntax Screen) CaseOf(ScreenDirectiveSyntax[] directives, ScreenSyntax good)
    {
        var screen = new ScreenSyntax("Bad", null, directives, _screenLocation);
        var slice = new SliceSyntax(Cratis.Screenplay.Syntax.SliceType.StateView, "Listing", [], [], [], [], [], [], [screen, good], [], [], _screenLocation);
        var module = new ModuleSyntax("Projects", [], [new FeatureSyntax("Browsing", [], [slice], _screenLocation)], _screenLocation);
        return (new ApplicationSyntax([], [], [], [module], _screenLocation), screen);
    }
}
