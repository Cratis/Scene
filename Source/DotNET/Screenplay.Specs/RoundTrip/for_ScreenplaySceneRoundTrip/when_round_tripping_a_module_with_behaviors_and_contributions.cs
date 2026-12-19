// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

// A module with typed screens carries its behaviors and contributions in the native member of the screen documents, which is why
// the import has nothing to warn about for it.
public class when_round_tripping_a_module_with_behaviors_and_contributions : given.a_round_tripped_screenplay
{
    const string Source =
        """
        module Projects
          behavior Local
            on click
              refresh Projects
          contribute to mainNav
            navigate to Details
            label "Details"
            order 1
          feature Registration
            slice StateChange Register
              screen Overview
                title "Projects"
              screen Details
                title "Project"
        """;

    void Because() => RoundTrip(Source);

    [Fact] void should_bring_back_the_behavior_of_the_module() => _returned.Modules.Single().Behaviors.Any().ShouldBeTrue();
    [Fact] void should_bring_back_the_contribution_of_the_module() => (_returned.Modules.Single().Contributions ?? []).Any().ShouldBeTrue();
}
