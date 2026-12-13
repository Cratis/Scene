// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Scene.Model.Common;

namespace Cratis.Scene.Model.Outlets;

/// <summary>
/// Binds a command input to a value supplied by the action's context.
/// </summary>
/// <param name="Name">The command input to fill.</param>
/// <param name="Binding">The binding that supplies its value.</param>
public record ActionInputParameter(string Name, BindingExpression Binding);
