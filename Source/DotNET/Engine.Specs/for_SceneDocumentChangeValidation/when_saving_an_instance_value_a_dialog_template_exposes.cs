// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Scene.Model.Editing;

namespace Cratis.Scene.Engine.Editing.for_SceneDocumentChangeValidation;

public class when_saving_an_instance_value_a_dialog_template_exposes : Specification
{
    const string Stored = /*lang=json,strict*/ """{"layouts":[],"screenTemplates":[],"dialogTemplates":[],"screens":[{"name":"Delete","layout":"Shell","screenTemplate":"Confirm","slotContent":{},"forms":[],"contributions":[]}],"exposures":[],"instanceContributions":[]}""";
    const string Ancestry = /*lang=json,strict*/ """{"layouts":[{"name":"Shell","slots":[{"name":"content"}]}],"screenTemplates":[],"dialogTemplates":[{"name":"Confirm","slots":[{"name":"body"}],"content":{"body":[{"id":"question","name":"question","componentName":"test:text","properties":{"text":"Sure?"},"slots":{}}]}}],"screens":[],"exposures":[{"owner":"Confirm","properties":[{"component":"question","path":"text"}]}],"instanceContributions":[]}""";

    static readonly EditingScope _scope = new(EditingScopeKind.Screen, "Delete");
    static readonly IReadOnlyDictionary<string, string> _references = new Dictionary<string, string>(StringComparer.Ordinal) { ["Confirm"] = Ancestry };

    SceneDocumentChangeResult _result = null!;

    void Because() => _result = SceneDocumentChangeValidation.Validate(
        _scope,
        Stored,
        Stored.Replace("\"instanceContributions\":[]", "\"instanceContributions\":[{\"instance\":\"screen:Delete\",\"component\":\"question\",\"path\":\"text\",\"value\":\"Delete it?\"}]", StringComparison.Ordinal),
        _references);

    [Fact] void should_accept_it() => _result.Violations.ShouldBeEmpty();
}
