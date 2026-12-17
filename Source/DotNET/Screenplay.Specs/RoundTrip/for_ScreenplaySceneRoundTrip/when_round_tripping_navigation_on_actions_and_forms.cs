// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Nodes;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

// An action keeps the screen it navigates to, a form the screen it navigates to on submit, and an action that says more than the
// anchor `action <command>` stays on the screen instead of folding into the form for its command.
public class when_round_tripping_navigation_on_actions_and_forms : given.a_round_tripped_screenplay
{
    const string Source =
        """
        concept ProjectId : Uuid
        module Projects
          form RegisterForm for RegisterProject
            field projectId
            on submit navigate to Details by projectId
          form ArchiveForm for ArchiveProject
            field projectId
          feature Registration
            slice StateChange Register
              command RegisterProject
                projectId ProjectId generated identifier
              command ArchiveProject
                projectId ProjectId
              command RenameProject
                projectId ProjectId
              screen Overview
                action ArchiveProject
                  label "Archive"
                  navigate to Details by projectId
                action RenameProject
                  navigate to Details
                action RegisterProject
              screen Details
                title "Project"
        """;

    JsonObject _screen = null!;

    void Because()
    {
        RoundTrip(Source);
        _screen = (JsonObject)JsonNode.Parse(_documents.Single(document => document.RoleName == "Overview").Document)!["screens"]![0]!;
    }

    [Fact] void should_bring_back_the_screen_as_it_was() => Printed(Overview(_returned)).ShouldEqual(Printed(Overview(_original)));
    [Fact] void should_bring_back_the_submit_navigation_of_the_form() => $"{RegisterForm.OnSubmit!.Screen}/{RegisterForm.OnSubmit.By}".ShouldEqual("Details/projectId");
    [Fact] void should_carry_the_navigation_of_an_action_in_the_document() => $"{ArchiveElement["properties"]!["navigateToScreen"]}/{ArchiveElement["properties"]!["navigateByParameter"]}".ShouldEqual("Details/projectId");
    [Fact] void should_keep_an_action_that_says_more_than_its_form_on_the_screen() => ContentIds.ShouldContain("ArchiveProject");
    [Fact] void should_still_carry_the_form_of_an_action_that_says_more() => FormNames.ShouldContain("ArchiveForm");
    [Fact] void should_fold_a_bare_action_into_its_form() => ContentIds.ShouldNotContain("RegisterProject");
    [Fact] void should_carry_the_form_of_a_bare_action() => FormNames.ShouldContain("RegisterForm");
    [Fact] void should_carry_the_submit_navigation_of_the_form_in_the_document() => _screen["forms"]!.AsArray().Single(form => (string?)form!["name"] == "RegisterForm")!["onSubmit"]![0]!.ToJsonString().ShouldContain("\"screen\":\"Details\"");

    JsonObject ArchiveElement => (JsonObject)_screen["slotContent"]!["content"]!.AsArray().Single(element => (string?)element!["id"] == "ArchiveProject")!;

    IEnumerable<string> ContentIds => _screen["slotContent"]!["content"]!.AsArray().Select(element => (string?)element!["id"]).OfType<string>();

    IEnumerable<string> FormNames => _screen["forms"]!.AsArray().Select(form => (string?)form!["name"]).OfType<string>();

    FormSyntax RegisterForm => _returned.Modules.SelectMany(module => module.Forms ?? []).Single(form => form.Name == "RegisterForm");

    static ScreenSyntax Overview(ApplicationSyntax application) => Slices(application).SelectMany(slice => slice.Screens).Single(screen => screen.Name == "Overview");
}
