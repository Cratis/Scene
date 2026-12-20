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

// Any thrown value as text; some values (an object without a prototype, a throwing toString) cannot be converted.
function textOf(value: unknown): string {
    try {
        return String(value);
    } catch {
        return `a thrown ${typeof value}`;
    }
}

const horizontalSpace = String.raw`[^\S\r\n\u2028\u2029]*`;
const keyBoundary = String.raw`(?<![\w.-])`;
const credentialKey = 'token|secret|password|passwd|pwd|passphrase|api[ _-]?key|private[ _-]?key|connection[ _-]?string|credentials';
const sasKey = 'shared[ _-]?access[ _-]?signature';
const connectionKey = `user[ _-]?(?:id|name)|uid|account[ _-]?key|shared[ _-]?access[ _-]?key(?:[ _-]?name)?|${sasKey}`;
const fieldStart = String.raw`${keyBoundary}(["']?)((?:(?:access|id|refresh)[ _-]?)?token|(?:client[ _-]?)?secret|${credentialKey}|${connectionKey}|[\w-]+)\1${horizontalSpace}([:=])${horizontalSpace}`;
const credentialWord = new RegExp(`(?:^|[ _-])(?:${credentialKey})(?=$|[ _-])`, 'i');
const compactCredential = /^(?:(?:access|id|refresh)token|clientsecret)$/i;
const connectionField = new RegExp(`^(?:${connectionKey})$`, 'i');
const sasField = new RegExp(`^${sasKey}$`, 'i');
const queryField = /^(?:key|sig|signature|code)$/i;
const headerField = /^(?:authorization|cookie|set-cookie|x-principal[\w-]*)$/i;
const quotedValue = /"(?:\\[^\r\n\u2028\u2029]|[^"\\\r\n\u2028\u2029])*"|'(?:\\[^\r\n\u2028\u2029]|[^'\\\r\n\u2028\u2029])*'/y;
const unquotedValue = /[^;,}\r\n\u2028\u2029]+/y;
const queryValue = /[^\s&;"'#,}\])]+/y;
const privateKeyPem = /-----BEGIN ((?:[A-Z0-9]+ )*PRIVATE KEY)-----(?:(?!-----BEGIN )[\s\S])*?-----END \1-----/g;

function isCredentialKey(key: string): boolean {
    const words = key.replace(/([A-Z])([A-Z][a-z])/g, '$1_$2').replace(/([a-z0-9])([A-Z])/g, '$1_$2');
    return compactCredential.test(key) || credentialWord.test(words);
}

function fieldValue(text: string, field: RegExpExecArray): { length: number; replacement: string } | undefined {
    const [, , key, separator] = field;
    const isConnectionField = separator === '=' && connectionField.test(key);
    const isQueryField = separator === '=' && queryField.test(key);
    const canBeUnquoted = isCredentialKey(key) || isConnectionField || isQueryField;
    if (!canBeUnquoted && !headerField.test(key)) return undefined;

    const start = field.index + field[0].length;
    quotedValue.lastIndex = start;
    const quoted = quotedValue.exec(text)?.[0];
    if (quoted) return { length: quoted.length, replacement: `${quoted[0]}[redacted]${quoted[0]}` };
    if (!canBeUnquoted) return undefined;

    // Keep other query parameters, except where ampersands are part of a SAS value.
    const inQuery = text[field.index - 1] === '?' || text[field.index - 1] === '&';
    const pattern = isQueryField || (inQuery && !sasField.test(key)) ? queryValue : unquotedValue;
    pattern.lastIndex = start;
    const value = pattern.exec(text)?.[0];
    return value && value.trim() !== '[redacted-pem]' ? { length: value.length, replacement: '[redacted]' } : undefined;
}

function redactCredentialFields(text: string): string {
    const fields = new RegExp(fieldStart, 'gi');
    const parts: string[] = [];
    let copiedThrough = 0;
    // Classify keys before consuming their values; an ordinary label can precede a sensitive field.
    for (let field = fields.exec(text); field; field = fields.exec(text)) {
        const value = fieldValue(text, field);
        if (!value) continue;
        parts.push(text.slice(copiedThrough, fields.lastIndex), value.replacement);
        fields.lastIndex += value.length;
        copiedThrough = fields.lastIndex;
    }
    return parts.length ? parts.join('') + text.slice(copiedThrough) : text;
}

// Well-known key prefixes of the major providers: GitHub, OpenAI/Anthropic, Slack, AWS, Stripe, Google, GitLab, npm, Hugging Face, SendGrid, Shopify,
// PyPI, DigitalOcean, Mailgun, Atlassian, Postman and Linear.
const providerKey = new RegExp(String.raw`\b(?:${[
    String.raw`gh[pousr]_[A-Za-z0-9]{20,}`,
    String.raw`github_pat_[A-Za-z0-9_]{20,}`,
    String.raw`sk-[A-Za-z0-9_-]{20,}`,
    String.raw`xox[abposr]-[A-Za-z0-9-]{10,}`,
    String.raw`xapp-[A-Za-z0-9-]{10,}`,
    String.raw`(?:AKIA|ASIA|AROA|AIDA|AGPA|ANPA|ANVA|AIPA)[0-9A-Z]{16}`,
    String.raw`(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]{10,}`,
    String.raw`whsec_[A-Za-z0-9]{20,}`,
    String.raw`AIza[0-9A-Za-z_-]{35}`,
    String.raw`ya29\.[0-9A-Za-z_-]{20,}`,
    String.raw`gl(?:pat|dt|rt|ptt|cbt|oas|soat)-[A-Za-z0-9_-]{20,}`,
    String.raw`npm_[A-Za-z0-9]{36}`,
    String.raw`hf_[A-Za-z0-9]{30,}`,
    String.raw`SG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}`,
    String.raw`shp(?:at|ss|ca|pa)_[a-fA-F0-9]{32}`,
    String.raw`pypi-[A-Za-z0-9_-]{50,}`,
    String.raw`do[opr]_v1_[a-f0-9]{64}`,
    String.raw`key-[0-9a-f]{32}`,
    String.raw`ATATT3[A-Za-z0-9_=-]{20,}`,
    String.raw`PMAK-[a-f0-9]{24}-[a-f0-9]{34}`,
    String.raw`lin_api_[A-Za-z0-9]{40}`,
].join('|')})`, 'g');

// Home folders with any run of separators (JSON-escaped backslashes, doubled slashes), on a drive or a network share (`\\server\homes$\name`).
// A name followed by a separator may contain spaces; a name at the end of the path stops at the first character a path name cannot end with.
// Matching starts only at the beginning of a separator run, so a long run of separators is scanned once. An encoded separator (%2F, %5C) ends the
// name, so the raw pass keeps the rest of the path.
const homeFolder = /(?<![\\/])([\\/]+(?:users|homes?)\$?[\\/]+|(?<![\\/])[\\/]+profiles\$[\\/]+)(?:(?:(?!%(?:2f|5c))[^\\/:\r\n\u2028\u2029"'<>])+(?=[\\/]|%(?:2f|5c))|(?:(?!%(?:2f|5c))[^\\/:\s"'<>()[\]{},;&?#])+)/gi;

// A per-user hidden share: `\\server\name$` or `//server/name$`.
const hiddenUserShare = /((?<![\\/])(?:\\{2}|\\{4}|\/\/)[^\\/\s"']+[\\/]+)[^\\/\s"'$]+(?=\$)/g;

const percentEncoded = /(?:%[0-9A-Fa-f]{2})+/g;

const utf8 = new TextDecoder();

// Decodes each percent-encoded run; bytes that are not valid UTF-8 become replacement characters instead of stopping the rest of the run from decoding.
function percentDecoded(text: string): string {
    return text.replace(percentEncoded, run => {
        try {
            return decodeURIComponent(run);
        } catch {
            return utf8.decode(Uint8Array.from(run.slice(1).split('%'), hex => parseInt(hex, 16)));
        }
    });
}

function redactOnce(text: string): string {
    const redacted = redactCredentialFields(text.replace(privateKeyPem, '[redacted-pem]'));
    return redactions.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), redacted);
}

const redactions: readonly [RegExp, string][] = [
    [/(?<![\w+.-])([a-z][a-z0-9+.-]*:\/\/)[^:\s/@?#"'<>]*:[^\s/@?#"'<>]*@/gi, '$1[redacted]@'],
    [/\bBearer[^\S\r\n\u2028\u2029]+[A-Za-z0-9._~+/=%-]+/gi, 'Bearer [redacted]'],
    [/\bBasic[^\S\r\n\u2028\u2029]+[A-Za-z0-9+/%]+={0,2}/gi, 'Basic [redacted]'],
    [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]*/g, '[redacted-jwt]'],
    // Indented header continuations belong to the cookie, but JavaScript stack frames do not.
    [/\b(cookie|set-cookie)[^\S\r\n\u2028\u2029]*[:=][^\r\n\u2028\u2029]*(?:(?:\r\n|[\r\n\u2028\u2029])[ \t]+(?![ \t]|at[ \t])[^\r\n\u2028\u2029]*)*/gi, '$1: [redacted]'],
    [/\b(authorization|x-principal[\w-]*)[^\S\r\n\u2028\u2029]*[:=][^\S\r\n\u2028\u2029]*[^\s,;]+(?:[^\S\r\n\u2028\u2029]+[^\s,;]+)?/gi, '$1: [redacted]'],
    [providerKey, '[redacted-key]'],
    [homeFolder, '$1[user]'],
    [hiddenUserShare, '$1[user]'],
    [/(?<![\p{L}\p{M}\p{N}._%+'-])[\p{L}\p{M}\p{N}._%+'-]+@[\p{L}\p{M}\p{N}-]+(?:\.[\p{L}\p{M}\p{N}-]+)*\.\p{L}{2,}(?![\p{L}\p{M}\p{N}_-]|\.[\p{L}\p{M}\p{N}-])/gu, '[redacted-email]'],
];

/**
 * Redacts recognized credentials, email addresses and home-directory user names from technical details. The text is redacted as it is, then
 * percent-decoded and redacted again, twice at most (for double encoding): redacting before decoding keeps a value whose encoded delimiters would
 * otherwise split it, and redacting after decoding catches the encoded forms.
 *
 * @param text Any text.
 * @returns The text with the secrets replaced.
 */
export function redactSecrets(text: string): string {
    let current = redactOnce(text);
    for (let round = 0; round < 2 && /%[0-9A-Fa-f]{2}/.test(current); round++) {
        current = redactOnce(percentDecoded(current));
    }
    return current;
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
    const failure = error instanceof Error ? error : new Error(textOf(error));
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

    /** A summary of what stopped and the error type, without filing or clipboard instructions. */
    summary: string;

    /** The full technical detail, redacted. */
    details: string;
}

/** Turns a report into the address that opens it for filing. */
export type CrashReportLinkBuilder = (request: CrashReportRequest) => string;

const issueFormLink = (request: CrashReportRequest): string => {
    const body = `${request.summary}\n\nThe full technical detail was copied to the clipboard by "Report this error": paste it below.`;
    return `${crashReportIssuesUrl}?title=${encodeURIComponent(request.title)}&body=${encodeURIComponent(body)}&labels=${encodeURIComponent('bug')}`;
};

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

/**
 * What a boundary writes to the console: the surface and the redacted error type and message, never the raw error, because a host may forward console
 * output to telemetry.
 *
 * @param error The error that was caught.
 * @param surface The label of what stopped.
 * @returns The console line.
 */
export function crashLogMessage(error: unknown, surface: string): string {
    try {
        const failure = error instanceof Error ? `${error.name}: ${error.message}` : textOf(error);
        return `Crash caught by the boundary of ${surface}: ${redactSecrets(failure)}`;
    } catch {
        return `Crash caught by the boundary of ${surface}.`;
    }
}
