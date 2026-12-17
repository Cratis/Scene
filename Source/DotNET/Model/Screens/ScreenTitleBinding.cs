// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Cratis.Scene.Model.Screens;

/// <summary>
/// Where a screen takes its heading and breadcrumb title from: a property of a query the screen already loads
/// (<c language="screenplay">titleFrom</c> in <c language="csharp">screenplay-ui/1</c>).
/// </summary>
/// <param name="Data">The name of the query the screen loads.</param>
/// <param name="Property">The dotted path of the property in that query's result that holds the title.</param>
public record ScreenTitleBinding(string Data, string Property);
