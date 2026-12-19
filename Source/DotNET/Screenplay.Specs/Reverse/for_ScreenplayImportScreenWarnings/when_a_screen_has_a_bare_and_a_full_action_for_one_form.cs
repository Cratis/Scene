// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay;
using Cratis.Screenplay.Diagnostics;

namespace Cratis.Scene.Screenplay.Reverse.for_ScreenplayImportScreenWarnings;

public class when_a_screen_has_a_bare_and_a_full_action_for_one_form : Specification
{
    const string Source =
        """
        module Projects
          form ArchiveForm for ArchiveProject
            field projectId
          feature Registration
            slice StateChange Register
              screen Overview
                action ArchiveProject
                action ArchiveProject
                  label "Archive"
              screen Details
                title "Project"
        """;

    IReadOnlyList<string> _messages = [];

    void Because() => _messages = [.. ScreenplayImportScreenWarnings.For(new ScreenplayCompiler().Parse(Source).Value!).Where(warning => warning.Code == ScreenplayImportDiagnosticCodes.ScreenConstructNotCarried).Select(warning => warning.Message)];

    [Fact] void should_warn_once() => _messages.Count.ShouldEqual(1);
    [Fact] void should_name_the_module_the_screen_and_the_command() => _messages.Single().ShouldContain("module Projects, screen Overview: action ArchiveProject");
    [Fact] void should_say_the_bare_anchor_is_not_written_back() => _messages.Single().ShouldContain("bare anchor");
}
