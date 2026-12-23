// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

using Cratis.Screenplay.Diagnostics;

namespace Cratis.Scene.Screenplay.Forward;

/// <summary>
/// The exception that is thrown when a directive cannot stand beside a screen's top-level <c language="csharp">template</c>
/// directive. A screen is either a flat list of directives, or one <c language="csharp">template</c> reference with at most one
/// title beside it; anything else fails loudly rather than being silently dropped.
/// </summary>
public class UnsupportedScreenContent : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="UnsupportedScreenContent"/> class.
    /// </summary>
    /// <param name="screenName">The name of the screen with the unsupported directive mix.</param>
    public UnsupportedScreenContent(string screenName)
        : base($"Screen '{screenName}' mixes a top-level template directive with other top-level directives, which is not yet supported")
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="UnsupportedScreenContent"/> class for a known directive.
    /// </summary>
    /// <param name="screenName">The name of the screen.</param>
    /// <param name="location">Where the directive that cannot stand beside the template is.</param>
    public UnsupportedScreenContent(string screenName, SourceLocation location)
        : base($"Screen '{screenName}' mixes a top-level template directive with other top-level directives, which is not yet supported (line {location.Line}, column {location.Column})") => Location = location;

    /// <summary>
    /// Gets where the directive that cannot stand beside the template is; null when not known.
    /// </summary>
    public SourceLocation? Location { get; }
}
