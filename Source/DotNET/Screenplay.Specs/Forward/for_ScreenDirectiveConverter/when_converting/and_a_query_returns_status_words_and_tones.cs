// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Scene.Model.Elements;
using Cratis.Screenplay;

namespace Cratis.Scene.Screenplay.Forward.for_ScreenDirectiveConverter.when_converting;

public class and_a_query_returns_status_words_and_tones : Specification
{
    ExternalComponent _table = null!;
    ExternalComponent _status = null!;

    void Because()
    {
        // Screenplay's Compiler/Conformance/query-tones.play.
        using var source = new StreamReader(GetType().Assembly.GetManifestResourceStream("query-tones.play")!);
        var compilation = new ScreenplayCompiler().Compile(source.ReadToEnd());
        Assert.True(compilation.Success, string.Join(Environment.NewLine, compilation.Diagnostics));
        var screen = new ScreenplaySceneVisitor().Visit(compilation.Value).Screens.Single();
        _table = screen.SlotContent.Values.SelectMany(elements => elements).OfType<ExternalComponent>().Single(element => element.ComponentName == "core:table");
        _status = _table.Slots["columns"].OfType<ExternalComponent>().Single(column => Equals(column.Properties["property"], "dueState"));
    }

    [Fact] void should_pass_the_query_companion_field_to_the_list() => _table.Properties["toneField"].ShouldEqual("dueStateTone");
    [Fact] void should_mark_the_query_status_column_as_status() => _status.Properties["kind"].ShouldEqual("status");
    [Fact]
    void should_preserve_the_queries_displayed_words_and_tones()
    {
        var tones = (IReadOnlyDictionary<string, string>)_status.Properties["tones"];
        tones.ShouldContainOnly(new("Overdue", "danger"), new("Due today", "warning"), new("Not due", "success"));
    }
}
