// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentScreenplayBridge;

public class when_an_outlet_tab_shows_a_screen_from_another_document : Specification
{
    const string Document = """
        {
          "layouts":[{"name":"StudioScreen","slots":[{"name":"content"}],"outlets":[{"name":"details","kind":"tabs","slot":"content"}]}],
          "screens":[{"name":"Screen","layout":"StudioScreen","slotContent":{"content":[]}}],
          "outletLevels":[{"kind":"screen","name":"Screen","refinements":[{"outlet":"details","mode":"extends","items":[
            {"kind":"tab","id":"history","title":"History","shows":"Auditor"}
          ]}]}]
        }
        """;

    const string Target = """
        {
          "layouts":[{"name":"StudioScreen","slots":[{"name":"content"}],"outlets":[{"name":"details","kind":"tabs","slot":"content"}]}],
          "screens":[{"name":"Screen","layout":"StudioScreen","slotContent":{"content":[]}}]
        }
        """;

    readonly SceneModuleDocument _owner = new(Guid.NewGuid(), "operator", "Operator", Document) { Module = "Orders" };
    readonly SceneModuleDocument _target = new(Guid.NewGuid(), "auditor", "Auditor", Target) { Module = "Audit" };
    SceneDocumentScreenplayExport _export = null!;

    void Because() => _export = SceneModuleExports.ForApplication(false, [_owner, _target])[(_owner.SliceId, _owner.ActorId)];

    [Fact] void should_export_the_owner_as_typed_screenplay() => _export.IsTyped.ShouldBeTrue();
    [Fact] void should_not_report_preservation() => _export.Diagnostics.ShouldBeEmpty();
    [Fact] void should_send_only_the_owning_screen_to_the_stage() => _export.ForStage().Screens.Select(screen => screen.Name).ShouldContainOnly("Operator");
    [Fact] void should_keep_the_tab_target() => _export.ForStage().Screens.SelectMany(screen => screen.Outlets).SelectMany(outlet => outlet.Items).OfType<OutletTabSyntax>().Select(tab => tab.Shows).ShouldContainOnly("Auditor");
}
