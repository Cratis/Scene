// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentScreenplayBridge;

// A scalar response has no name to write after `by`, so the argument is reported as reading the command response.
public class when_transporting_a_form_submit_that_navigates_by_a_returned_scalar : given.a_scene_document_transport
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
                {"kind":"navigate","screen":"Other","arguments":[{"name":"id","value":{"path":"","kind":"commandResponse"}}]}
              ]
            }],
            "contributions":[]
          }],
          "exposures":[],"instanceContributions":[]
        }
        """;

    void Because() => Transport((Guid.NewGuid().ToString(), "Admin", Document));

    [Fact] void should_name_the_command_response_in_the_warning() => string.Join('\n', _warnings).ShouldContain("command response");
    [Fact] void should_not_write_an_on_submit_line() => _source.ShouldNotContain("on submit");
}
