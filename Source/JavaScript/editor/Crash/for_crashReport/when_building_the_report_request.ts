// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { crashReportRequest, crashReportUrl } from '../crashReport';

describe('when building the report request', () => {
    const credential = 'fixture-value-387';
    const email = 'example.user@example.test';
    const context = {
        surface: 'The event model board',
        template: 'StorefrontShell',
        screen: 'Basket',
        details: { Target: 'Example.Target' },
    };
    const error = new TypeError(`Cannot render ${context.template} for ${email} with token=${credential}`);
    const stack = '\n    at FeatureHeaderCell (a.js:1:1)';
    const request = crashReportRequest(error, context, stack);
    const url = new URL(crashReportUrl(error, context, stack));

    it('should title the report with what stopped and the error type', () => request.title.should.contain('The event model board crashed: TypeError'));
    it('should summarize the component and the error type', () => {
        request.summary.should.contain('Component: FeatureHeaderCell');
        request.summary.should.contain('Error: TypeError');
    });
    it('should omit clipboard instructions from the request summary', () => request.summary.should.not.contain('clipboard'));
    it('should point to the clipboard for the full detail in the default issue form', () => url.searchParams.get('body')!.should.contain('clipboard'));
    it('should use the same title and summary to prefill the issue form', () => {
        url.searchParams.get('title')!.should.equal(request.title);
        url.searchParams.get('body')!.should.contain(request.summary);
    });

    const freeText = ['Cannot render', context.template, context.screen, context.details.Target, email, credential];
    const publicFields = { title: request.title, summary: request.summary, URL: decodeURIComponent(url.href) };
    Object.entries(publicFields).forEach(([field, text]) => {
        it(`should not put free text or secrets into the ${field}`, () => freeText.forEach(value => text.should.not.contain(value)));
    });
    it('should keep the full redacted error message in the technical detail', () =>
        request.details.should.contain(`Cannot render ${context.template} for [redacted-email] with token=[redacted]`));
    it('should keep the screen, extra detail and stack in the technical detail', () => {
        request.details.should.contain(context.screen);
        request.details.should.contain(context.details.Target);
        request.details.should.contain(stack.trim());
    });
    it('should not put the original credential or email into the technical detail', () => {
        request.details.should.not.contain(credential);
        request.details.should.not.contain(email);
    });
});

describe('when the error type or component name is not a plain identifier', () => {
    const error = new Error('Failed');
    error.name = 'Custom error name';
    const request = crashReportRequest(error, { surface: 'The preview', component: 'Internal component name' });
    const fromStack = crashReportRequest(error, { surface: 'The preview' }, '    at Internal-Component (a.js:1:1)');

    it('should omit the custom error name from the title', () => request.title.should.not.contain(error.name));
    it('should not use either free-text name in the summary', () => request.summary.should.not.match(/Custom error name|Internal component name/));
    it('should not publish part of a non-identifier component name from the stack', () => fromStack.summary.should.not.contain('Internal'));
});
