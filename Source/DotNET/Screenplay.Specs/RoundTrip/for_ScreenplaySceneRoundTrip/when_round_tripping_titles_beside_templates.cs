// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Nodes;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

public class when_round_tripping_titles_beside_templates : given.a_round_tripped_screenplay
{
    const string Source =
        """
        type Address
          city String

        type CustomerRow
          name String
          address Address

        module Ordering
          feature Checkout
            slice StateView Orders
              query OneCustomer => CustomerRow
              screen Before
                title "$strings.orders"
                template OrderPage
                  content
                    data CustomerRow via query OneCustomer
              screen After
                template OrderPage
                  content
                    data CustomerRow via query OneCustomer
                title "Orders"
              screen Bound
                title "Customer" from data CustomerRow.name
                template OrderPage
                  content
                    data CustomerRow via query OneCustomer
              screen Nested
                title "City" from data CustomerRow.address.city
                template OrderPage
                  content
                    data CustomerRow via query OneCustomer
          screen template OrderPage
            slot content
        """;

    void Because() => RoundTrip(Source);

    static ScreenSyntax Named(ApplicationSyntax application, string name) => Slices(application).SelectMany(slice => slice.Screens).Single(screen => screen.Name == name);

    JsonObject Document(string title) => _documents
        .SelectMany(document => ((JsonArray)JsonNode.Parse(document.Document)!["screens"]!).OfType<JsonObject>())
        .Single(screen => screen["title"]!.GetValue<string>() == title);

    [Theory]
    [InlineData("Before")]
    [InlineData("After")]
    [InlineData("Bound")]
    [InlineData("Nested")]
    public void should_bring_back_the_screen_as_it_was(string name) => Printed(Named(_returned, name)).ShouldEqual(Printed(Named(_original, name)));

    [Fact] void should_store_a_literal_title_as_a_member_alone() => Document("$strings.orders")["titleFrom"].ShouldBeNull();
    [Fact] void should_store_the_query_the_title_comes_from() => Document("Customer")["titleFrom"]!["data"]!.GetValue<string>().ShouldEqual("OneCustomer");
}
