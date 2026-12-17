// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay;
using Cratis.Screenplay.Diagnostics;

namespace Cratis.Scene.Screenplay.Reverse.for_ScreenplayImportScreenWarnings;

public class when_an_action_says_more_than_the_import_carries : Specification
{
    const string Source =
        """
        module Projects
          feature Registration
            slice StateChange Register
              screen Overview
                action ArchiveProject
                  with projectId from item.projectId
                  navigate to Details by projectId
              screen Details
                title "Project"
        """;

    IReadOnlyList<Diagnostic> _warnings = [];

    void Because() => _warnings = [.. ScreenplayImportScreenWarnings.For(new ScreenplayCompiler().Parse(Source).Value!)];

    [Fact] void should_name_the_action_and_its_inputs() => _warnings.Select(warning => warning.Message).ShouldContain(message => message.Contains("action ArchiveProject") && message.Contains("inputs"));
    [Fact] void should_not_name_what_the_import_carries() => _warnings.Select(warning => warning.Message).ShouldNotContain(message => message.Contains("navigation"));
}
