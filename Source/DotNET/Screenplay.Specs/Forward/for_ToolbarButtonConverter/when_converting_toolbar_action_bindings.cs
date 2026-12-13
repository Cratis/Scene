// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json;
using System.Text.Json.Nodes;
using Cratis.Scene.Model;
using Cratis.Scene.Model.Common;
using Cratis.Scene.Model.Outlets;
using Cratis.Scene.Screenplay.Reverse.given;

namespace Cratis.Scene.Screenplay.Forward.for_ToolbarButtonConverter;

public class when_converting_toolbar_action_bindings : given.a_translated_application
{
    const string Source =
        """
        concept OrderId : Uuid
        concept ReviewerId : Uuid
        module Shop
          feature Orders
            slice StateChange AssignReviewer
              command AssignReviewer
                orderId OrderId identifier
                reviewerId ReviewerId
                note String
                produces ReviewerAssigned
                  for orderId
              event ReviewerAssigned
              screen AssignReviewer
                fits dialog
                action AssignReviewer
            slice StateView OrderList
              readmodel OrderRow
                rowId OrderId key
              readmodel ReviewerRow
                id ReviewerId key
                name String
              query Orders => OrderRow[]
              query Reviewers => ReviewerRow[]
              screen List
                data OrderRow[] via query Orders
                toolbar rowActions
                  item assign action AssignReviewer for item
                    parameter orderId from item.rowId
                    choose reviewerId from query Reviewers show name
                  item plain action AssignReviewer for screen
              screen Review
                template blueprint Cratis.Blueprint.Default ListScreen version "^1"
                  toolbar
                    toolbar reviewActions
                      button chooseReviewer title "Choose reviewer" slice Shop.Orders.AssignReviewer
                        choose reviewerId from query Reviewers show name
                  list
                    data OrderRow[] via query Orders
                    table OrderRow
                      column rowId label "Order"
        """;

    OutletButton Button(string id) => _application.OutletButtons().Single(button => button.Id == id);

    void Because() => Translate(Source);

    [Fact]
    void should_supply_the_selected_row_binding_and_the_choice_without_guessing_the_other_input()
    {
        var button = Button("assign");
        button.Choices!.Single().ShouldEqual(new ActionInputChoice("reviewerId", "Reviewers", "name"));
        button.Parameters!.Single().ShouldEqual(new ActionInputParameter("orderId", new("item.rowId", BindingSourceKind.DataContext)));
        CheckSharedFixture([button, Button("plain")]);
    }

    [Fact]
    void should_omit_the_binding_members_from_an_action_without_bindings()
    {
        var button = Button("plain");
        button.Choices.ShouldBeNull();
        button.Parameters.ShouldBeNull();
        var written = JsonSerializer.SerializeToElement<OutletItem>(button, SceneJson.Options);
        written.TryGetProperty("choices", out _).ShouldBeFalse();
        written.TryGetProperty("parameters", out _).ShouldBeFalse();
    }

    [Fact]
    void should_round_trip_a_buttons_choice_through_the_scene_editor_document()
    {
        var document = ReviewDocument(DocumentTransport.Import(Source));
        var exported = DocumentTransport.Export([("review", "UI", document)]);
        var reopened = ReviewDocument(DocumentTransport.Import(exported.Source));

        ChoiceIn(document).ShouldEqual(("reviewerId", "Reviewers", "name"));
        ChoiceIn(reopened).ShouldEqual(ChoiceIn(document));
    }

    static string ReviewDocument(ReopenedSource source) => source.CustomCode.Screens
        .Single(screen => screen.Document.Contains("Choose reviewer", StringComparison.Ordinal)).Document;

    static (string Property, string Query, string Show) ChoiceIn(string document)
    {
        var choice = JsonNode.Parse(document)!["screens"]![0]!["slotContent"]!["toolbar"]![0]!["properties"]!["items"]![0]!["choices"]![0]!;
        return (choice["property"]!.GetValue<string>(), choice["query"]!.GetValue<string>(), choice["show"]!.GetValue<string>());
    }

    static void CheckSharedFixture(OutletItem[] buttons)
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null && !File.Exists(Path.Combine(directory.FullName, "Scene.slnx")))
        {
            directory = directory.Parent;
        }

        var path = Path.Combine(directory!.FullName, "toolbar-action-binding-fixtures.json");
        var actual = JsonSerializer.SerializeToNode(buttons, SceneJson.Options);
        if (Environment.GetEnvironmentVariable("SCENE_REGENERATE_TOOLBAR_ACTION_BINDINGS") == "1")
        {
            File.WriteAllText(path, actual!.ToJsonString(new(SceneJson.Options) { WriteIndented = true }) + "\n");
        }

        Assert.True(JsonNode.DeepEquals(actual, JsonNode.Parse(File.ReadAllText(path))), "The toolbar-action binding fixture differs from the translated outlet items.");
    }
}
