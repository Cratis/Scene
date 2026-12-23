// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Scene.Screenplay.Reverse;
using Cratis.Screenplay;
using Cratis.Screenplay.Diagnostics;
using Cratis.Screenplay.Printing;
using Cratis.Screenplay.Syntax;

namespace Cratis.Scene.Screenplay.RoundTrip.for_ScreenplaySceneRoundTrip;

public class when_compiling_a_transported_template_title_in_its_host : Specification
{
    const string Host = """
        type Address
          city String

        module Ordering
          feature Customers
            slice StateView Checkout
              readmodel CustomerRow
                address Address
              query FindCustomer => CustomerRow
              screen Details
                title "City" from data Checkout.CustomerRow.address.city
                template CustomerPage
                  content
                    data Checkout.CustomerRow via query Checkout.FindCustomer
            slice StateView Directory
              readmodel DirectoryRow
                label String
              query FindCustomer => DirectoryRow[]
          screen template CustomerPage
            slot content
        """;

    readonly ScreenplayCompiler _compiler = new();
    (HostCase Case, ApplicationSyntax Application)[] _hosts = [];
    HostResult[] _results = [];

    IEnumerable<HostResult> Refused => _results.Skip(1);

    void Establish()
    {
        HostCase[] cases =
        [
            new("address.city"),
            new("address.unknown"),
            new("address.city", QueryCollection: true),
            new("address.city", AuthoredCollection: true),
        ];
        _hosts = [.. cases.Select(host => (host, ParseHost(host)))];
    }

    void Because() => _results = [.. _hosts.Select(host => CompileHost(host.Case, host.Application))];

    [Fact] void should_write_each_title_without_warnings() =>
        _results.ShouldEachConformTo(result => result.Warnings.Count == 0);
    [Fact] void should_write_each_title_binding() =>
        _results.ShouldEachConformTo(result => result.ScreenText.Contains($"title \"City\" from data {result.Case.Binding}", StringComparison.Ordinal));
    [Fact] void should_write_each_authored_query() =>
        _results.ShouldEachConformTo(result => result.ScreenText.Contains($"data {result.Case.DataType} via query Checkout.FindCustomer", StringComparison.Ordinal));
    [Fact] void should_export_each_binding_without_transport_diagnostics() =>
        _results.ShouldEachConformTo(result => result.ExportDiagnostics.Count == 0);
    [Fact] void should_reopen_each_binding() =>
        _results.ShouldEachConformTo(result => result.ReopenedTitle.Binding!.Path == result.Case.Binding);
    [Fact] void should_parse_each_assembled_host() =>
        _results.ShouldEachConformTo(result => result.AssemblyParsed);

    [Fact] void should_accept_the_scalar_property_in_its_original_scope() => _results[0].Compilation.Success.ShouldBeTrue();
    [Fact] void should_report_no_errors_for_the_scalar_property() => _results[0].Errors.ShouldBeEmpty();
    [Fact] void should_refuse_invalid_bindings_in_the_assembled_host() =>
        Refused.ShouldEachConformTo(result => !result.Compilation.Success);
    [Fact] void should_report_the_property_and_collection_errors() =>
        Refused.Select(result => result.Errors.Single().Code).ShouldEqualInOrder("PLAY1194", "PLAY1195", "PLAY1195");
    [Fact] void should_locate_each_error_at_its_title() =>
        Refused.Select(result => result.Errors.Single().Location).ShouldEqualInOrder(Refused.Select(result => result.AssembledTitle.Location));

    ApplicationSyntax ParseHost(HostCase host)
    {
        var source = Host.Replace("Checkout.CustomerRow.address.city", host.Binding, StringComparison.Ordinal);
        if (host.AuthoredCollection)
        {
            source = source.Replace("data Checkout.CustomerRow via", "data Checkout.CustomerRow[] via", StringComparison.Ordinal);
        }

        if (host.QueryCollection)
        {
            source = source.Replace("query FindCustomer => CustomerRow\n", "query FindCustomer => CustomerRow[]\n", StringComparison.Ordinal);
        }

        var parsed = _compiler.Parse(source);
        if (!parsed.Success)
        {
            throw new InvalidOperationException("The original Screenplay host fixture must parse before transport.");
        }

        return parsed.Value!;
    }

    HostResult CompileHost(HostCase host, ApplicationSyntax application)
    {
        var module = application.Modules.Single();
        var feature = module.Features.Single();
        var slice = feature.Slices.Single(candidate => candidate.Name == "Checkout");
        var imported = SceneDocumentScreenplayBridge.TryImport(Guid.Empty, slice.Screens, [], SceneDeclarationSet.Of(application, module), []).Single();
        var (screenText, warnings) = SceneDocumentScreenplayText.OfScreen("Details", "actor", imported.Document);
        var exported = SceneDocumentScreenplayBridge.Export("Details", "actor", imported.Document).ForStage();
        var reopened = exported.Screens.Single();
        var assembled = application with
        {
            Modules = [module with
            {
                Features = [feature with { Slices = feature.Slices.Select(candidate => candidate == slice ? slice with { Screens = [reopened] } : candidate) }]
            }]
        };
        var assembledSource = new ScreenplayPrinter().Print(assembled);
        var assemblyParse = _compiler.Parse(assembledSource);
        var title = assemblyParse.Value!.Modules.Single().Features.Single().Slices.Single(candidate => candidate.Name == "Checkout")
            .Screens.Single().Directives.OfType<ScreenTitleSyntax>().Single();
        return new(host, screenText, warnings, exported.Diagnostics, (ScreenTitleSyntax)reopened.Directives.First(), assemblyParse.Success, title, _compiler.Compile(assembledSource));
    }

    sealed record HostCase(string Property, bool AuthoredCollection = false, bool QueryCollection = false)
    {
        public string Binding => $"Checkout.CustomerRow.{Property}";
        public string DataType => AuthoredCollection ? "Checkout.CustomerRow[]" : "Checkout.CustomerRow";
    }

    sealed record HostResult(
        HostCase Case,
        string ScreenText,
        IReadOnlyList<string> Warnings,
        IReadOnlyList<string> ExportDiagnostics,
        ScreenTitleSyntax ReopenedTitle,
        bool AssemblyParsed,
        ScreenTitleSyntax AssembledTitle,
        CompilationResult<ApplicationSyntax> Compilation)
    {
        public IEnumerable<Diagnostic> Errors => Compilation.Diagnostics.Where(diagnostic => diagnostic.Severity == DiagnosticSeverity.Error);
    }
}
