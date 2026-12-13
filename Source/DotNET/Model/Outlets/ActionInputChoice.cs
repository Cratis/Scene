// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Model.Outlets;

/// <summary>
/// Offers values from a list query for one command input.
/// </summary>
/// <param name="Property">The command input to fill.</param>
/// <param name="Query">The list query that supplies the choices.</param>
/// <param name="Show">The result row property displayed to the user, not the value submitted to the command.</param>
public record ActionInputChoice(string Property, string Query, string Show);
