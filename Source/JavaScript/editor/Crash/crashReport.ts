// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

/** What a boundary knows about the thing it guards. Only the surface and a plain component identifier go into the prefilled issue. */
export interface CrashContext {
    /** A developer-supplied label for what stopped: `The preview`, `The screen editor`, `Play`. Included in the public issue URL. */
    surface: string;

    /** The component that threw, when known. Otherwise it is read from React's component stack. Only plain identifiers appear in the issue summary. */
    component?: string | undefined;

    /** The template being drawn or edited. Included in the technical detail, not the issue URL. */
    template?: string | undefined;

    /** The screen being drawn or edited. Included in the technical detail, not the issue URL. */
    screen?: string | undefined;

    /** Extra technical detail (ids, node names), not included in the issue URL. Never supply secrets. */
    details?: Readonly<Record<string, string | undefined>>;
}

/** Where the report is filed. */
export const crashReportIssuesUrl = 'https://github.com/Cratis/StudioIssues/issues/new';

const horizontalSpace = String.raw`[^\S\r\n\u2028\u2029]*`;
const keyBoundary = String.raw`(?<![\w.-])`;
const assignment = `${horizontalSpace}[:=]${horizontalSpace}`;
const equals = `${horizontalSpace}=${horizontalSpace}`;
const passwordKey = 'password|passwd|pwd';
const credentialKey = `(?:(?:access|id|refresh)[ _-]?)?token|(?:client[ _-]?)?secret|${passwordKey}|(?:x-)?api[ _-]?key|private[ _-]?key|connection[ _-]?string|credentials`;
const sasKey = 'shared[ _-]?access[ _-]?signature';
const connectionKey = `user[ _-]?(?:id|name)|uid|account[ _-]?key|shared[ _-]?access[ _-]?key(?:[ _-]?name)?|${sasKey}`;
const equalsOnlyKey = `${connectionKey}|key|sig|signature|code`;

const quotedOrBare = (keys: string) => `(?:${keys}|"(?:${keys})"|'(?:${keys})')`;
const headerKey = String.raw`authorization|cookie|set-cookie|x-principal[\w-]*`;
const quotedAssignment = `${quotedOrBare(`${credentialKey}|${headerKey}`)}${assignment}|${quotedOrBare(equalsOnlyKey)}${equals}`;
const quotedValue = (quote: string) => String.raw`${quote}(?:\\[^\r\n\u2028\u2029]|[^${quote}\\\r\n\u2028\u2029])*${quote}`;
const connectionField = `${horizontalSpace}(?:${connectionKey}|${passwordKey})${equals}`;
const connectionValue = String.raw`(?!\s)[^&;"'\r\n\u2028\u2029]+`;

const redactions: readonly [RegExp, string][] = [
    // Match entire quoted values before passes that could swallow a closing quote.
    [new RegExp(String.raw`${keyBoundary}(${quotedAssignment})(?=(["']))(?:${quotedValue('"')}|${quotedValue("'")})`, 'gi'), '$1$2[redacted]$2'],
    [/(?<![\w+.-])([a-z][a-z0-9+.-]*:\/\/)[^:\s/@?#"'<>]*:[^\s/@?#"'<>]*@/gi, '$1[redacted]@'],
    [/\bBearer[^\S\r\n\u2028\u2029]+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]'],
    [/\bBasic[^\S\r\n\u2028\u2029]+[A-Za-z0-9+/]+={0,2}/gi, 'Basic [redacted]'],
    [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, '[redacted-jwt]'],
    // Indented header continuations belong to the cookie, but JavaScript stack frames do not.
    [/\b(cookie|set-cookie)[^\S\r\n\u2028\u2029]*[:=][^\r\n\u2028\u2029]*(?:(?:\r\n|[\r\n\u2028\u2029])[ \t]+(?![ \t]|at[ \t])[^\r\n\u2028\u2029]*)*/gi, '$1: [redacted]'],
    [/\b(authorization|x-principal[\w-]*)[^\S\r\n\u2028\u2029]*[:=][^\S\r\n\u2028\u2029]*[^\s,;]+(?:[^\S\r\n\u2028\u2029]+[^\s,;]+)?/gi, '$1: [redacted]'],
    // A SAS value can itself have ampersand-separated fields; it is not an ordinary query value.
    [new RegExp(String.raw`${keyBoundary}(${sasKey}${equals})(?:SharedAccessSignature[^\S\r\n\u2028\u2029]+)?[^\s;"',}\])]+`, 'gi'), '$1[redacted]'],
    // Allow spaces inside semicolon-delimited values, scanning only from field boundaries.
    [new RegExp(`(^${connectionField})${connectionValue}(?=;)`, 'gim'), '$1[redacted]'],
    [new RegExp(`(;${connectionField})${connectionValue}`, 'gi'), '$1[redacted]'],
    [new RegExp(String.raw`${keyBoundary}((?:${credentialKey})${assignment}|(?:${equalsOnlyKey})${equals})(?!\[redacted\])[^\s&;"'#,}\])]+`, 'gi'), '$1[redacted]'],
    [/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16})\b/g, '[redacted-key]'],
    [/(\/(?:Users|home)\/|\b[a-z]:[\\/]Users[\\/])[^\\/\r\n\u2028\u2029]+(?=[\\/])/gi, '$1[user]'],
    [/(?<![\p{L}\p{M}\p{N}._%+'-])[\p{L}\p{M}\p{N}._%+'-]+@[\p{L}\p{M}\p{N}-]+(?:\.[\p{L}\p{M}\p{N}-]+)+/gu, '[redacted-email]'],
];

/**
 * Redacts recognized credentials, email addresses and home-directory user names from technical details.
 *
 * @param text Any text.
 * @returns The text with the secrets replaced.
 */
export function redactSecrets(text: string): string {
    return redactions.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), text);
}

/**
 * Reads the nearest component out of React's component stack - the first line is the component that threw.
 *
 * @param componentStack The stack React passes to `componentDidCatch`.
 * @returns The component's name, or `undefined` when the stack names none.
 */
export function componentOfStack(componentStack: string | null | undefined): string | undefined {
    const match = /^[ \t]*at[ \t]+([A-Za-z_$][\w$.]*)(?=[ \t]*\(|[ \t]*$)/m.exec(componentStack ?? '');
    return match?.[1];
}

/**
 * The location without its query string and fragment values: a path says where the user was, and the query may carry a token.
 *
 * @param href A page address.
 * @returns The address with the query and fragment removed.
 */
export function locationWithoutSecrets(href: string): string {
    const end = href.search(/[?#]/);
    return end < 0 ? href : href.slice(0, end);
}

/** What the page knows about its environment - only what helps to reproduce a crash. */
export interface CrashEnvironment {
    href: string;
    userAgent: string;
    time: Date;
    version?: string;
}

const environmentNow = (): CrashEnvironment => ({
    href: globalThis.location?.href ?? '',
    userAgent: globalThis.navigator?.userAgent ?? '',
    time: new Date(),
});

/**
 * The technical detail of a crash, as plain text for a report: where, what, the error and the component stack - redacted.
 *
 * @param error The error that was caught.
 * @param context What the boundary knows about what it guards.
 * @param componentStack React's component stack, when there is one.
 * @param environment The page; the current one when omitted.
 * @returns The text that is copied by "Report this error".
 */
export function describeCrash(error: unknown, context: CrashContext, componentStack?: string | null, environment: CrashEnvironment = environmentNow()): string {
    const failure = error instanceof Error ? error : new Error(String(error));
    const component = context.component ?? componentOfStack(componentStack);
    const lines = [
        `Studio crash report`,
        `Time: ${environment.time.toISOString()}`,
        `Surface: ${context.surface}`,
        ...(component ? [`Component: ${component}`] : []),
        ...(context.template ? [`Template: ${context.template}`] : []),
        ...(context.screen ? [`Screen: ${context.screen}`] : []),
        ...Object.entries(context.details ?? {}).filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`),
        `Page: ${locationWithoutSecrets(environment.href)}`,
        ...(environment.version ? [`Studio: ${environment.version}`] : []),
        `Browser: ${environment.userAgent}`,
        '',
        `Error: ${failure.name}: ${failure.message}`,
        ...(failure.stack ? ['', 'Stack:', failure.stack] : []),
        ...(componentStack ? ['', 'Component stack:', componentStack.trim()] : []),
    ];
    return redactSecrets(lines.join('\n'));
}

/** What a report says before the host turns it into an address. */
export interface CrashReportRequest {
    /** The issue title. */
    title: string;

    /** The summary for the issue URL: what stopped, the error type and where to find the technical detail. */
    summary: string;

    /** The full technical detail, redacted. */
    details: string;
}

/** Turns a report into the address that opens it for filing. */
export type CrashReportLinkBuilder = (request: CrashReportRequest) => string;

const issueFormLink = (request: CrashReportRequest): string =>
    `${crashReportIssuesUrl}?title=${encodeURIComponent(request.title)}&body=${encodeURIComponent(request.summary)}&labels=${encodeURIComponent('bug')}`;

let linkBuilder: CrashReportLinkBuilder = issueFormLink;

/**
 * Lets the host decide where a report is filed. Studio hands over the address of its own report dialog, which files into the right tracker with the page
 * context attached; without a host the report opens a prefilled issue form.
 *
 * @param builder Makes the address of a report.
 */
export function configureCrashReportLinks(builder: CrashReportLinkBuilder): void {
    linkBuilder = builder;
}

// In Unicode mode, the class matches lone surrogates, not the halves of valid pairs.
const wellFormed = (text: string): string => text.replace(/[\uD800-\uDFFF]/gu, '\uFFFD');

// Shortens after redaction, and never between the two halves of a surrogate pair.
function shorten(text: string, limit: number): string {
    if (text.length <= limit) return text;
    const last = text.charCodeAt(limit - 1);
    return text.slice(0, last >= 0xd800 && last <= 0xdbff ? limit - 1 : limit);
}

const plainIdentifier = (text: string | undefined): string | undefined =>
    typeof text === 'string' && /^[A-Za-z_$][\w$]*$/.test(text) ? text : undefined;

// What a report says - title, short summary and the full redacted technical detail.
export function crashReportRequest(error: unknown, context: CrashContext, componentStack?: string | null): CrashReportRequest {
    const errorType = error instanceof Error ? plainIdentifier(error.name) : 'Error';
    const component = plainIdentifier(context.component ?? componentOfStack(componentStack));
    const title = shorten(wellFormed(`${context.surface} crashed${errorType ? `: ${errorType}` : ''}`.replace(/\s+/g, ' ')), 120);
    const summary = wellFormed([
        `${context.surface} stopped with an error.`,
        ...(component ? [`Component: ${component}`] : []),
        `Error: ${errorType ?? 'Error'}`,
        '',
        'The full technical detail was copied to the clipboard by "Report this error": paste it below.',
    ].join('\n'));
    return { title, summary, details: describeCrash(error, context, componentStack) };
}

/**
 * The address a report opens. The summary is always in it; the full detail is copied to the clipboard as well, because an address has to stay short.
 *
 * @param error The error that was caught.
 * @param context What the boundary knows about what it guards.
 * @param componentStack React's component stack.
 * @returns The address that opens the report.
 */
export function crashReportUrl(error: unknown, context: CrashContext, componentStack?: string | null): string {
    return linkBuilder(crashReportRequest(error, context, componentStack));
}
