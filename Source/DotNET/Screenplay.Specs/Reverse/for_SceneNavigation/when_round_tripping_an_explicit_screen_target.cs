// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.Reverse.for_SceneNavigation;

public class when_round_tripping_an_explicit_screen_target : given.a_navigated_application
{
    const string Destination = "default projects title \"Projects\" target Shop.Projects screen Projects";
    const string Source = $$"""
        layout AppShell
          category Shell
          content page routed primary
          outlet sidebar of navigation
            {{Destination}}

        module Shop
          feature Projects
            slice StateView ProjectOverview
              screen Projects
                fits page
                title "Projects"
        """;

    void Because() => RoundTrip(Source);

    [Fact] void should_import_the_named_screen() => Documents[0]["navigation"]!["application"]!["outlets"]![0]!["defaults"]![0]!["target"]!["screen"]!.GetValue<string>().ShouldEqual("Projects");
    [Fact] void should_export_the_named_screen() => Exported.ShouldContain(Destination);
    [Fact] void should_import_the_export_again() => Reopened.Compilation.Success.ShouldBeTrue();
}
