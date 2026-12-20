// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentScreenplayBridge;

// A navigation by a field the command returns is written as `by <field>`, which the forward conversion binds to the command response again.
public class when_transporting_a_form_submit_that_navigates_by_a_returned_field : given.a_scene_document_transport
{
    const string Document = """
        {
          "layouts":[{"name":"StudioScreen","slots":[{"name":"content"}]}],
          "screenTemplates":[],"dialogTemplates":[],
          "screens":[{
            "name":"Screen","layout":"StudioScreen",
            "slotContent":{"content":[]},
            "forms":[{
              "name":"RegisterForm","forCommand":"RegisterProject","fields":[],
              "onSubmit":[
                {"kind":"navigate","screen":"Other","arguments":[{"name":"id","value":{"path":"id","kind":"commandResponse"}}]}
              ]
            }],
            "contributions":[]
          }],
          "exposures":[],"instanceContributions":[]
        }
        """;

    void Because() => Transport((Guid.NewGuid().ToString(), "Admin", Document));

    [Fact] void should_write_the_submit_navigation_by_the_returned_field() => _source.ShouldContain("on submit navigate to Other by id");
    [Fact] void should_not_report_the_submit() => string.Join('\n', _warnings).ShouldNotContain("onSubmit");
}
