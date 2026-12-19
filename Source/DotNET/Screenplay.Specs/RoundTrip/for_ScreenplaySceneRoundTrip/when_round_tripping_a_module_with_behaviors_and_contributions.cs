// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Nodes;
using Cratis.Scene.Screenplay.Reverse;

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

// A module with typed screens keeps the behaviors it uses and its contributions in the native member of the screen documents,
// which is why the import has nothing to warn about for it.
public class when_round_tripping_a_module_with_behaviors_and_contributions : given.a_round_tripped_screenplay
{
    const string Source =
        """
        behavior Shared
          on click
            navigate to Details
        module Projects
          uses Shared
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

    NativeResidue _residue = null!;

    void Because()
    {
        RoundTrip(Source);
        _residue = SceneNative.ResidueOf(_documents.Select(document => JsonNode.Parse(document.Document)).OfType<JsonObject>());
    }

    [Fact] void should_keep_the_behavior_the_module_uses() => _residue.UsedBehaviorsOf("Projects").ShouldNotBeEmpty();
    [Fact] void should_keep_the_contribution_of_the_module() => _residue.ContributionsOf("Projects").ShouldNotBeEmpty();
}
