// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay.Diagnostics;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.Forward.for_ScreenConverter.when_converting_with_diagnostics;

public class and_template_content_is_mixed : Specification
{
    static readonly SourceLocation _screenLocation = new(6, 3, "screens.play");
    static readonly SourceLocation _offending = new(9, 5, "screens.play");

    [Theory]
    [InlineData("template")]
    [InlineData("title")]
    [InlineData("unresolved binding")]
    [InlineData("data")]
    public void should_omit_only_the_unsupported_screen(string kind)
    {
        var template = new ScreenTemplateReferenceSyntax("Workspace", [], _screenLocation);
        var title = new ScreenTitleSyntax("Heading", _screenLocation);
        ScreenDirectiveSyntax offending = kind switch
        {
            "template" => new ScreenTemplateReferenceSyntax("Workspace", [], _offending),
            "title" => new ScreenTitleSyntax("Second", _offending),
            "unresolved binding" => new ScreenTitleSyntax("Bound", _offending) { Binding = new(UiBindingKind.DataContext, "Missing.name", _offending) },
            _ => new ScreenDataSyntax(new TypeRefSyntax("Project", false, false, _offending), "Projects", null, _offending)
        };
        ScreenDirectiveSyntax[] directives = kind == "unresolved binding" ? [template, offending] : [title, template, offending];
        var screen = new ScreenSyntax("Bad", null, directives, _screenLocation);
        var good = new ScreenSyntax("Good", null, [title], _screenLocation);
        var slice = new SliceSyntax(Cratis.Screenplay.Syntax.SliceType.StateView, "Listing", [], [], [], [], [], [], [screen, good], [], [], _screenLocation);
        var module = new ModuleSyntax("Projects", [], [new FeatureSyntax("Browsing", [], [slice], _screenLocation)], _screenLocation);
        var syntax = new ApplicationSyntax([], [], [], [module], _screenLocation);

        var result = new ScreenplaySceneVisitor().Convert(syntax);
        var exception = (UnsupportedScreenContent)Catch.Exception(() => ScreenConverter.Convert(screen, "Shell", [], []));

        result.Screens.Single().Name.ShouldEqual("Good");
        result.ConversionDiagnostics.Single().Code.ShouldEqual("STAGE-SCENE-SCREEN-001");
        result.ConversionDiagnostics.Single().Location.ShouldEqual(_offending);
        result.ConversionDiagnostics.Single().Path.ShouldEqual("Projects.Browsing.Bad");
        exception.Location.ShouldEqual(_offending);
    }
}
