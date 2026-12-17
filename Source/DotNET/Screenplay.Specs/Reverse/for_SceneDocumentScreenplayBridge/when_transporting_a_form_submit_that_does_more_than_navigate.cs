// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentScreenplayBridge;

// Screenplay carries a single `on submit navigate to` for a form, so a submit of several actions is reported and not written as one.
public class when_transporting_a_form_submit_that_does_more_than_navigate : given.a_scene_document_transport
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
                {"kind":"navigate","screen":"Other"},
                {"kind":"notify","level":"info","message":{"literal":"Saved"}}
              ]
            }],
            "contributions":[]
          }],
          "exposures":[],"instanceContributions":[]
        }
        """;

    void Because() => Transport((Guid.NewGuid().ToString(), "Admin", Document));

    [Fact] void should_warn_that_the_submit_does_not_travel() => string.Join("\n", _warnings).ShouldContain("onSubmit");
    [Fact] void should_not_write_an_on_submit_line() => _source.ShouldNotContain("on submit");
}
