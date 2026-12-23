// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Scene.Model.Elements;
using Cratis.Scene.Model.Screens;
using Cratis.Screenplay.Diagnostics;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.Forward.for_ScreenConverter.when_converting;

public class and_a_title_stands_beside_the_template : Specification
{
    ScreenSyntax _syntax = null!;
    Screen _result = null!;

    void Establish()
    {
        var data = new ScreenDataSyntax(new TypeRefSyntax("Customer", false, false, SourceLocation.Start), "FindCustomer", null, SourceLocation.Start);
        var content = new ScreenSlotSyntax("content", [new ScreenTitleSyntax("Inside", SourceLocation.Start), new ScreenSectionSyntax("Details", [data], SourceLocation.Start)], SourceLocation.Start);
        var title = new ScreenTitleSyntax("$strings.customer", SourceLocation.Start)
        {
            Binding = new UiBindingSyntax(UiBindingKind.DataContext, "Customer.address.city", SourceLocation.Start)
        };

        _syntax = new("Details", null, [title, new ScreenTemplateReferenceSyntax("Page", [content], SourceLocation.Start)], SourceLocation.Start);
    }

    void Because() => _result = ScreenConverter.Convert(_syntax, "AppShell", [], []);

    [Fact] void should_keep_the_title() => _result.Title.ShouldEqual("$strings.customer");
    [Fact] void should_take_the_heading_from_the_query() => _result.TitleFrom.ShouldEqual(new ScreenTitleBinding("FindCustomer", "address.city"));
    [Fact] void should_leave_the_slots_as_the_screen_filled_them() => _result.SlotContent["content"].Count.ShouldEqual(2);
    [Fact] void should_keep_the_title_inside_the_slot_an_element() => ((ExternalComponent)_result.SlotContent["content"][0]).ComponentName.ShouldEqual("core:title");
}
