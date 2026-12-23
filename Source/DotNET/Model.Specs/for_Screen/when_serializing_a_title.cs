// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json;
using Cratis.Scene.Model.Screens;

namespace Cratis.Scene.Model.for_Screen;

public class when_serializing_a_title : Specification
{
    [Theory]
    [InlineData(null)]
    [InlineData("$strings.orders")]
    public void should_only_write_title_when_declared(string? title)
    {
        var screen = new Screen("Orders", "Shell", new Dictionary<string, IReadOnlyList<Elements.SceneElement>>(), [], []) { Title = title };

        var json = JsonSerializer.SerializeToElement(screen, JsonSerializerOptions.Web);

        json.TryGetProperty("title", out var serialized).ShouldEqual(title is not null);
        if (title is not null)
        {
            serialized.GetString().ShouldEqual(title);
        }
    }
}
