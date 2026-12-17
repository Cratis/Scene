// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay;
using Cratis.Screenplay.Diagnostics;

namespace Cratis.Scene.Screenplay.Reverse.for_ScreenplayImportScreenWarnings;

public class when_actions_and_forms_only_navigate : Specification
{
    const string Source =
        """
        module Projects
          form RegisterForm for RegisterProject
            on submit navigate to Details by projectId
          feature Registration
            slice StateChange Register
              screen Overview
                action ArchiveProject
                  label "Archive"
                  navigate to Details by projectId
                action RegisterProject
              screen Details
                title "Project"
        """;

    IReadOnlyList<Diagnostic> _warnings = [];

    void Because() => _warnings = [.. ScreenplayImportScreenWarnings.For(new ScreenplayCompiler().Parse(Source).Value!)];

    [Fact] void should_not_warn_about_anything_the_import_carries() => _warnings.Where(warning => warning.Code == ScreenplayImportDiagnosticCodes.ScreenConstructNotCarried).ShouldBeEmpty();
}
