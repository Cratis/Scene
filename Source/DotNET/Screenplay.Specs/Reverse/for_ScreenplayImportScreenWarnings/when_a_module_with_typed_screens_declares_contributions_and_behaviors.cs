// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay;
using Cratis.Screenplay.Diagnostics;

namespace Cratis.Scene.Screenplay.Reverse.for_ScreenplayImportScreenWarnings;

public class when_a_module_with_typed_screens_declares_contributions_and_behaviors : Specification
{
    const string Source =
        """
        behavior Shared
          on click
            refresh Projects
        module Projects
          uses Shared
          behavior Local
            on click
              refresh Projects
          contribute to mainNav
            navigate to Details
            label "Details"
            order 1
          form RegisterForm for RegisterProject
            on submit navigate to Details by projectId
          feature Registration
            slice StateChange Register
              screen Overview
                title "Projects"
                component core.title heading
                  property text = "Projects"
                action RegisterProject
              screen Details
                title "Project"
        """;

    IReadOnlyList<string> _messages = [];

    void Because() => _messages = [.. ScreenplayImportScreenWarnings.For(new ScreenplayCompiler().Parse(Source).Value!).Select(warning => warning.Message)];

    [Fact] void should_not_warn_at_the_module_level() => _messages.ShouldNotContain(message => message.StartsWith("module Projects:", StringComparison.Ordinal));
    [Fact] void should_not_warn_about_the_uncarried_directives_of_a_screen() => _messages.ShouldNotContain(message => message.Contains("screen Overview:"));
}
