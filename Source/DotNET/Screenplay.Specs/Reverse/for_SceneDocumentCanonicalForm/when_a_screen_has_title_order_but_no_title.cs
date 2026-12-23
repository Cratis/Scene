// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentCanonicalForm;

public class when_a_screen_has_title_order_but_no_title : Specification
{
    const string WithTitleOrder = """
        {"screens":[{"name":"Orders","screenTemplate":"OrderPage","native":{"titleAfterTemplate":true}}]}
        """;
    const string WithoutTitleOrder = """
        {"screens":[{"name":"Orders","screenTemplate":"OrderPage"}]}
        """;

    bool _equivalent;

    void Because() => _equivalent = SceneDocumentCanonicalForm.AreEquivalent(WithTitleOrder, WithoutTitleOrder);

    [Fact] void should_ignore_the_title_order() => _equivalent.ShouldBeTrue();
}
