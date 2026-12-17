// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentScreenplayBridge;

// A core action that also says which screen it navigates to is still the `action <command>` line, with its `navigate to`; and a form
// that navigates on submit writes `on submit navigate to`. Both reopen as the document they were written from.
public class when_transporting_navigation_on_an_action_and_a_form_submit : given.a_scene_document_transport
{
    const string Frame = """
        "visibility":"Visible","isEnabled":true,"opacity":1,"size":{},"zIndex":0,"minimumSize":{},"maximumSize":{},
        "margin":{"left":0,"top":0,"right":0,"bottom":0},"horizontalAlignment":"Stretch","verticalAlignment":"Stretch"
        """;

    static string Document => $$$"""
        {
          "layouts":[{"name":"StudioScreen","slots":[{"name":"content"}]}],
          "screenTemplates":[],"dialogTemplates":[],
          "screens":[{
            "name":"Screen","layout":"StudioScreen",
            "slotContent":{"content":[
              {"id":"ArchiveProject","name":"ArchiveProject","componentName":"core:action",{{{Frame}}},"properties":{"command":"ArchiveProject","label":"Archive","navigateToScreen":"Other","navigateByParameter":"id"},"slots":{}}
            ]},
            "forms":[{
              "name":"RegisterForm","forCommand":"RegisterProject","fields":[],
              "onSubmit":[{"kind":"navigate","screen":"Other","arguments":[{"name":"id","value":{"path":"id"}}]}]
            }],
            "contributions":[]
          }],
          "exposures":[],"instanceContributions":[]
        }
        """;

    void Because() => Transport((Guid.NewGuid().ToString(), "Admin", Document));

    [Fact] void should_write_the_action_line_with_its_navigation() => _source.ShouldContain("navigate to Other by id");
    [Fact] void should_not_write_the_long_form_of_the_action() => _source.ShouldNotContain("component core.action");
    [Fact] void should_write_the_submit_navigation_of_the_form() => _source.ShouldContain("on submit navigate to Other by id");
    [Fact] void should_reopen_the_document_as_it_was() => FirstDifference(Document, Reopened("Admin").Document).ShouldBeNull();
}
