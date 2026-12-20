// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

public class when_round_tripping_a_submit_that_navigates_by_a_returned_value : given.a_round_tripped_screenplay
{
    [Theory]
    [InlineData("returns v")]
    [InlineData("returns\n          v = v")]
    void should_keep_the_submit_destination_and_returned_value(string response)
    {
        RoundTrip($"""
            concept ProjectId : Uuid
            module Projects
              form RegisterForm for RegisterProject
                on submit navigate to Details by v
              feature Registration
                slice StateChange Register
                  command RegisterProject
                    v ProjectId generated identifier
                    {response}
                  screen Overview
                    action RegisterProject
                  screen Details
                    title "Project"
            """);

        var submit = _returned.Modules.SelectMany(module => module.Forms ?? []).Single(form => form.Name == "RegisterForm").OnSubmit;
        $"{submit?.Screen}/{submit?.By}".ShouldEqual<string>("Details/v");
    }
}
