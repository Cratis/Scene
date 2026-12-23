// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json.Nodes;
using Cratis.Screenplay;

namespace Cratis.Scene.Screenplay.Reverse.for_SceneDocumentScreenplayBridge;

public class when_transporting_a_template_title_binding : Specification
{
    const string Source = """
        module Ordering
          feature Customers
            slice StateView Checkout
              screen Details
                title "City" from data Checkout.CustomerRow.address.city
                template CustomerPage
                  content
                    data Checkout.CustomerRow via query Checkout.FindCustomer
          screen template CustomerPage
            slot content
        """;

    const string BoundTitle = "title \"City\" from data Checkout.CustomerRow.address.city";
    const string NativeData = "data Checkout.CustomerRow via query Other.FindCustomer";
    const string DataDirective = "data Checkout.CustomerRow via query Checkout.FindCustomer";

    string _bound = string.Empty;
    string[] _carried = [];
    string _invalid = string.Empty;
    (string Code, IReadOnlyList<string> Warnings) _boundText;
    SceneDocumentScreenplayExport _boundStage = null!;
    JsonNode _reopenedTitle = null!;
    CarriedBinding[] _carriedBindings = [];
    SceneDocumentScreenplayExport _invalidExport = null!;
    SceneDocumentScreenplayExport _invalidStage = null!;
    string _reopenedInvalid = string.Empty;

    void Establish()
    {
        (string Query, string Property)[] unwritable =
        [
            ("checkout.FindCustomer", "address.city"),
            ("FindCustomer", "address.city"),
            ("Checkout.FindCustomer", "address..city"),
            ("Checkout.FindCustomer", ""),
        ];
        (string Query, string Type)[] ambiguous =
        [
            ("Checkout.FindCustomer", "OtherRow"),
            ("Other.FindCustomer", "Checkout.CustomerRow"),
            ("Other.FindCustomer", "Checkout.CustomerRow.address"),
        ];

        _bound = Document().ToJsonString();
        _carried =
        [
            .. unwritable.Select(binding => BindTitle(Document(), binding.Query, binding.Property)),
            .. ambiguous.Select(data => WithCompetingTemplateData(data.Query, data.Type)),
            Document(Source.Replace(BoundTitle, $"{BoundTitle}\n        {NativeData}", StringComparison.Ordinal)).ToJsonString(),
        ];
        _invalid = Document(Source.Replace(DataDirective, $"{DataDirective}\n            data SummaryRow\n            data SummaryRow", StringComparison.Ordinal)).ToJsonString();
    }

    void Because()
    {
        _boundText = SceneDocumentScreenplayText.OfScreen("Details", "actor", _bound);
        _boundStage = SceneDocumentScreenplayBridge.Export("Details", "actor", _bound).ForStage();
        _reopenedTitle = JsonNode.Parse(Reopen(_boundStage))!["screens"]![0]!;
        _carriedBindings = [.. _carried.Select(Carry)];
        _invalidExport = SceneDocumentScreenplayBridge.Export("Details", "actor", _invalid);
        _invalidStage = _invalidExport.ForStage();
        _reopenedInvalid = Reopen(_invalidExport);
    }

    [Fact] void should_write_the_bound_title_without_warnings() => _boundText.Warnings.ShouldBeEmpty();
    [Fact] void should_write_the_bound_title_with_its_nested_property() => _boundText.Code.ShouldContain(BoundTitle);
    [Fact] void should_write_the_authored_query() => _boundText.Code.ShouldContain(DataDirective);
    [Fact] void should_offer_the_bound_title_to_stage_as_typed() => _boundStage.IsTyped.ShouldBeTrue();
    [Fact] void should_offer_the_bound_title_to_stage_without_diagnostics() => _boundStage.Diagnostics.ShouldBeEmpty();
    [Fact] void should_reopen_the_fallback_title() => _reopenedTitle["title"]!.GetValue<string>().ShouldEqual("City");
    [Fact] void should_reopen_the_authored_query_binding() => _reopenedTitle["titleFrom"]!["data"]!.GetValue<string>().ShouldEqual("Checkout.FindCustomer");
    [Fact] void should_reopen_the_nested_property() => _reopenedTitle["titleFrom"]!["property"]!.GetValue<string>().ShouldEqual("address.city");

    [Fact] void should_warn_about_unwritable_or_ambiguous_bindings() =>
        _carriedBindings.ShouldEachConformTo(binding => binding.Warnings.Any(warning => warning.Contains("titleFrom", StringComparison.Ordinal)));
    [Fact] void should_write_the_fallback_for_unwritable_or_ambiguous_bindings() =>
        _carriedBindings.ShouldEachConformTo(binding => binding.Code.Contains("title \"City\"", StringComparison.Ordinal));
    [Fact] void should_omit_the_unwritable_or_ambiguous_binding_from_typed_text() =>
        _carriedBindings.ShouldEachConformTo(binding => !binding.Code.Contains(" from data ", StringComparison.Ordinal));
    [Fact] void should_keep_the_query_beside_an_unwritable_or_ambiguous_binding() =>
        _carriedBindings.ShouldEachConformTo(binding => binding.Code.Contains(DataDirective, StringComparison.Ordinal));
    [Fact] void should_reopen_unwritable_or_ambiguous_bindings_without_loss() =>
        _carriedBindings.Select(binding => binding.Reopened).ShouldEqualInOrder(_carried);
    [Fact] void should_keep_native_data_beside_the_template() => _carriedBindings[^1].Code.ShouldContain(NativeData);

    [Fact] void should_not_offer_a_typed_screen_when_other_directives_do_not_compile() => _invalidStage.Screens.ShouldBeEmpty();
    [Fact] void should_report_when_other_directives_do_not_compile() => _invalidExport.Diagnostics.ShouldNotBeEmpty();
    [Fact] void should_preserve_the_document_when_other_directives_do_not_compile() => _reopenedInvalid.ShouldEqual(_invalid);

    static JsonObject Document(string source = Source)
    {
        var parsed = new ScreenplayCompiler().Parse(source);
        if (!parsed.Success)
        {
            throw new InvalidOperationException("The Screenplay fixture must parse before transport.");
        }

        var application = parsed.Value!;
        var module = application.Modules.Single();
        var screen = module.Features.Single().Slices.Single().Screens.Single();
        var imported = SceneDocumentScreenplayBridge.TryImport(Guid.Empty, [screen], [], SceneDeclarationSet.Of(application, module), []).Single();
        return JsonNode.Parse(imported.Document)!.AsObject();
    }

    static string WithCompetingTemplateData(string query, string type)
    {
        var source = Source.Replace(BoundTitle, "title \"City\"", StringComparison.Ordinal)
            .Replace(DataDirective, $"{DataDirective}\n            data {type} via query {query}", StringComparison.Ordinal);
        return BindTitle(Document(source), "Checkout.FindCustomer", "address.city");
    }

    static string BindTitle(JsonObject document, string query, string property)
    {
        document["screens"]![0]!["titleFrom"] = new JsonObject { ["data"] = query, ["property"] = property };
        return document.ToJsonString();
    }

    static string Reopen(SceneDocumentScreenplayExport export) =>
        SceneDocumentScreenplayBridge.TryImport(Guid.Empty, export.Screens, export.Forms).Single().Document;

    static CarriedBinding Carry(string document)
    {
        var (code, warnings) = SceneDocumentScreenplayText.OfScreen("Details", "actor", document);
        return new(code, warnings, Reopen(SceneDocumentScreenplayBridge.Export("Details", "actor", document)));
    }

    sealed record CarriedBinding(string Code, IReadOnlyList<string> Warnings, string Reopened);
}
