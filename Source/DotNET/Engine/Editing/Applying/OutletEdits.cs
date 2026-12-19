// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using Cratis.Scene.Engine.Outlets;
using Cratis.Scene.Model.Editing;
using Cratis.Scene.Model.Outlets;

namespace Cratis.Scene.Engine.Editing.Applying;

/// <summary>
/// Edits the default items declared by an outlet's owner.
/// </summary>
static class OutletEdits
{
    static readonly Dictionary<string, OutletItemKind> _itemKinds = Enum.GetValues<OutletItemKind>()
        .ToDictionary(kind => JsonNamingPolicy.CamelCase.ConvertName(kind.ToString()), StringComparer.Ordinal);

    /// <summary>
    /// Replaces an outlet's defaults on the layout or template that owns it.
    /// </summary>
    /// <param name="session">The session.</param>
    /// <param name="edit">The edit.</param>
    /// <param name="clone">The copy of the document.</param>
    /// <param name="diagnostics">Where the reasons go.</param>
    public static void ApplySet(EditSession session, SetOutletDefaultsEdit edit, JsonObject clone, List<SceneDiagnostic> diagnostics)
    {
        var level = session.Chain.Levels.LastOrDefault();
        var owners = level?.Kind switch
        {
            SceneNodeKind.Layout => "layouts",
            SceneNodeKind.ScreenTemplate => "screenTemplates",
            SceneNodeKind.DialogTemplate => "dialogTemplates",
            _ => null
        };
        if (owners is null || level?.Owner != edit.Owner)
        {
            diagnostics.Add(Finding.Error(
                DiagnosticCode.NodeNotEditable,
                $"Outlet defaults are declared by the layout or template that owns the outlet. '{edit.Owner}' is not what is being edited."));
            return;
        }

        var owner = Data.List(clone, owners).FirstOrDefault(candidate => Data.Text(candidate, "name") == edit.Owner);
        var outlet = Data.List(owner, "outlets").OfType<JsonObject>().FirstOrDefault(candidate => Data.Text(candidate, "name") == edit.Outlet);
        if (outlet is null)
        {
            diagnostics.Add(Finding.Error(DiagnosticCode.InvalidEdit, $"There is no outlet '{edit.Outlet}' on '{edit.Owner}' to edit."));
            return;
        }

        if (edit.Defaults.ValueKind != JsonValueKind.Array)
        {
            diagnostics.Add(Finding.Error(DiagnosticCode.InvalidValue, $"The defaults of the outlet '{edit.Outlet}' must be an array."));
            return;
        }

        var defaults = (JsonArray)JsonNode.Parse(edit.Defaults.GetRawText())!;
        var ids = new List<string>();
        var error = ValidateItems(defaults, outlet, edit.Outlet, ids);
        if (error is not null)
        {
            diagnostics.Add(Finding.Error(DiagnosticCode.InvalidValue, error));
            return;
        }

        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var id in ids)
        {
            if (!seen.Add(id))
            {
                diagnostics.Add(Finding.Error(DiagnosticCode.DuplicateCollectionItem, $"Item id '{id}' is already used in the outlet '{edit.Outlet}'."));
                return;
            }
        }

        outlet["defaults"] = defaults;
    }

    /// <summary>
    /// Checks the kinds and required text before checking id uniqueness, collecting ids in document order.
    /// </summary>
    /// <param name="items">The defaults or the items in a group.</param>
    /// <param name="outlet">The outlet these items belong to.</param>
    /// <param name="outletName">The name of the outlet.</param>
    /// <param name="ids">The ids seen so far.</param>
    /// <param name="group">The containing group, when checking a group's items.</param>
    /// <returns>The first validation error, if any.</returns>
    static string? ValidateItems(IEnumerable<JsonNode?> items, JsonObject outlet, string outletName, List<string> ids, string? group = null)
    {
        var outletKind = Data.Text(outlet, "kind");
        var knownOutlet = Enum.TryParse<OutletKind>(outletKind, ignoreCase: true, out var parsed) && OutletItemKinds.NameOf(parsed) == outletKind;
        var allowed = group is not null ? OutletItemKinds.InGroup : knownOutlet ? OutletItemKinds.AllowedIn(parsed) : [];
        foreach (var item in items)
        {
            var id = Data.Text(item, "id");
            var named = id is { Length: > 0 } ? id : "(no id)";
            if (Data.Text(item, "kind") is not { } written || !_itemKinds.TryGetValue(written, out var kind))
            {
                var described = Data.Has(item, "kind") ? $"the kind '{DescribeValue(Data.Get(item, "kind"))}'" : "no kind";
                return $"The item '{named}' of the outlet '{outletName}' has {described}; an outlet item is a button, menu entry, separator, group, filter, tab, stat or navigation item";
            }

            var name = OutletItemKinds.NameOf(kind);
            if (!allowed.Contains(kind))
            {
                return group is null
                    ? DisallowedInOutlet($"{name} '{named}'", outlet, outletName, knownOutlet ? parsed : null)
                    : $"The {name} '{named}' cannot go in the group '{group}' of the outlet '{outletName}', which takes buttons, menu entries and separators";
            }

            if (id is null or "")
            {
                return InvalidId(item, id, name, outletName);
            }

            var missingField = OutletItemKinds.RequiredFields(kind).FirstOrDefault(field => Data.Text(item, field) is null);
            if (missingField is not null)
            {
                return $"The {name} '{id}' of the outlet '{outletName}' needs a '{missingField}' that is text";
            }

            ids.Add(id);
            if (kind == OutletItemKind.Group && ValidateItems(Data.List(item, "items"), outlet, outletName, ids, id) is { } groupError)
            {
                return groupError;
            }
        }

        return null;
    }

    /// <summary>
    /// Describes why an item cannot go in an outlet.
    /// </summary>
    /// <param name="itemName">The item kind and id as named in the message.</param>
    /// <param name="outlet">The outlet as written.</param>
    /// <param name="outletName">The name of the outlet.</param>
    /// <param name="outletKind">The recognized outlet kind, if any.</param>
    /// <returns>The placement error.</returns>
    static string DisallowedInOutlet(string itemName, JsonObject outlet, string outletName, OutletKind? outletKind)
    {
        var description = outletKind is { } kind ? OutletItemKinds.Describe(kind) : "nothing";
        var kindName = Data.Has(outlet, "kind") ? DescribeValue(Data.Get(outlet, "kind")) : "undefined";
        return $"The {itemName} cannot go in the {kindName} outlet '{outletName}', which takes {description}";
    }

    /// <summary>
    /// Describes a missing or non-text id.
    /// </summary>
    /// <param name="item">The item as written.</param>
    /// <param name="id">The id when it is text.</param>
    /// <param name="name">The name of the item kind.</param>
    /// <param name="outletName">The name of the outlet.</param>
    /// <returns>The id error.</returns>
    static string InvalidId(JsonNode? item, string? id, string name, string outletName) => id is { Length: 0 } || !Data.Has(item, "id")
        ? $"The {name} of the outlet '{outletName}' has no id; every outlet item needs one"
        : $"The {name} '{DescribeValue(Data.Get(item, "id"))}' of the outlet '{outletName}' has an id that is not text";

    /// <summary>
    /// Describes a JSON value with the same string conversion as the TypeScript diagnostic.
    /// </summary>
    /// <param name="value">The value as written.</param>
    /// <returns>The description.</returns>
    static string DescribeValue(JsonNode? value) => value switch
    {
        null => "null",
        JsonObject => "[object Object]",
        JsonArray items => string.Join(',', items.Select(item => item is null ? string.Empty : DescribeValue(item))),
        JsonValue number when number.GetValueKind() == JsonValueKind.Number => DescribeNumber(number.GetValue<double>()),
        _ => Data.AsText(value) ?? value.ToJsonString()
    };

    /// <summary>
    /// Uses JavaScript's fixed-point range and unpadded exponents when describing an invalid numeric value.
    /// </summary>
    /// <param name="number">The written number.</param>
    /// <returns>The number as used in the TypeScript diagnostic.</returns>
    static string DescribeNumber(double number)
    {
        if (number == 0)
        {
            return "0";
        }

        var text = Data.Format(number);
        var marker = text.IndexOf('E');
        if (marker < 0)
        {
            return text;
        }

        var exponent = int.Parse(text.AsSpan(marker + 1), CultureInfo.InvariantCulture);
        if (exponent is < -6 or >= 21)
        {
            var sign = exponent < 0 ? string.Empty : "+";
            return $"{text[..marker]}e{sign}{exponent.ToString(CultureInfo.InvariantCulture)}";
        }

        var prefix = number < 0 ? "-" : string.Empty;
        var digits = text[prefix.Length..marker].Replace(".", string.Empty, StringComparison.Ordinal);
        var point = exponent + 1;
        if (point <= 0)
        {
            return $"{prefix}0.{new string('0', -point)}{digits}";
        }

        return point >= digits.Length
            ? $"{prefix}{digits}{new string('0', point - digits.Length)}"
            : $"{prefix}{digits[..point]}.{digits[point..]}";
    }
}
