// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Nodes;
using Cratis.Scene.Screenplay.Reverse;
using Cratis.Screenplay;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

public class when_round_tripping_a_title_stored_natively : given.a_round_tripped_screenplay
{
    const string Source = """
        type CustomerRow
          name String

        module Ordering
          feature Checkout
            slice StateView Orders
              query OneCustomer => CustomerRow
              screen Before
                title "$strings.orders"
                template OrderPage
                  content
                    data CustomerRow via query OneCustomer
          screen template OrderPage
            slot content
        """;

    readonly ScreenplayCompiler _compiler = new();
    SceneModuleDocument[] _legacyDocuments = [];

    void Establish()
    {
        _original = _compiler.Parse(Source).Value!;
        _legacyDocuments = [.. SceneDocumentApplication.Read(_original).Select(StoreTitleNatively)];
    }

    void Because() => _returned = _compiler.Parse(SceneDocumentApplication.Print(_legacyDocuments).Source).Value!;

    [Fact] void should_keep_the_screen_as_it_was() => Printed(Before(_returned)).ShouldEqual(Printed(Before(_original)));

    static ScreenSyntax Before(ApplicationSyntax application) => Slices(application).SelectMany(slice => slice.Screens).Single(screen => screen.Name == "Before");

    static SceneModuleDocument StoreTitleNatively(ImportedScreenDocument imported)
    {
        var root = JsonNode.Parse(imported.Document)!.AsObject();
        var screen = ((JsonArray)root["screens"]!).OfType<JsonObject>().Single();
        screen.Remove("title");
        var native = screen["native"] as JsonObject ?? [];
        native["$screen"] = new JsonArray(new JsonObject { ["at"] = 0, ["text"] = "title \"$strings.orders\"" });
        screen["native"] = native;
        return new SceneModuleDocument(Guid.Empty, imported.ActorId ?? imported.RoleName ?? "UI", imported.RoleName ?? "UI", root.ToJsonString());
    }
}
