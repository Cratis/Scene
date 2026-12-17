// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using System.Text.Json;

namespace Cratis.Scene.Model.Editing;

/// <summary>
/// Replaces the default items of an outlet on the layout or template being edited.
/// </summary>
/// <param name="Owner">The layout or template.</param>
/// <param name="Outlet">The name of the outlet.</param>
/// <param name="Defaults">The new default items, in order.</param>
public record SetOutletDefaultsEdit(
    string Owner,
    string Outlet,
    JsonElement Defaults) : SceneEdit;
