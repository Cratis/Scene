// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

import { BindingMode, BindingSourceKind, ComponentDescriptor, DesignTimeActionPlacement, PropertyDescriptor, PropertyValueType, QueryResultShape } from '@cratis/scene.model';
import { componentRegistryKey, describeComponents } from '@cratis/scene.react';
import { cratisComponentsAnatomy } from './cratisComponentsAnatomy';
import { cratisComponentsMetadata } from './cratisComponentsMetadata';

// The package name, spelled out so describing components does not pull every adapter (and its UI dependencies) in
// with it; the bundle's validation checks each key against the manifest.
const key = (name: string) => componentRegistryKey('Cratis.Components', name);

/**
 * The properties every query-bound data table shares: which query feeds it, and the few settings that shape how
 * it shows the result.
 *
 * `query` is a `QueryReference`, so an editor binds it to a host-supplied query candidate and validates the
 * arguments against it. What is stored is a `QueryBinding`; a plain query name - what screens carried before
 * bindings existed - is still read, as a binding with no explicit connections. The columns are not properties:
 * they are the `content` slot's children, edited as nodes.
 */
const dataTableProperties: PropertyDescriptor[] = [
    {
        path: 'query', label: 'Query', group: 'Data', valueType: PropertyValueType.QueryReference, editorKind: 'queryBinding',
        description: 'The collection query that feeds the table.',
        constraints: { required: true, resultShapes: [QueryResultShape.Collection] },
    },
    { path: 'emptyMessage', label: 'Empty message', group: 'Content', valueType: PropertyValueType.String, default: '' },
    {
        path: 'dataKey', label: 'Row identity', group: 'Data', valueType: PropertyValueType.String, editorKind: 'resultField',
        description: 'The result field that identifies a row.',
    },
    {
        path: 'globalFilterFields', label: 'Searchable fields', group: 'Data', valueType: PropertyValueType.Object, editorKind: 'resultFieldList',
        description: 'The result fields the table\'s search box looks in.',
    },
    {
        path: 'selectedItem', label: 'Selected item', group: 'Outputs', valueType: PropertyValueType.Object, readOnly: true,
        output: true, bindingMode: BindingMode.OneWay,
        description: 'The currently selected row, or null after selection is cleared.',
    },
];

const commandFormProperties: PropertyDescriptor[] = [
    {
        path: 'command', label: 'Command', group: 'Command', valueType: PropertyValueType.String, editorKind: 'commandBinding',
        constraints: { required: true },
        description: 'The Arc command proxy rendered through the native command form runtime.',
    },
    {
        path: 'mode', label: 'Mode', group: 'Layout', valueType: PropertyValueType.Enum,
        choices: [{ value: 'auto', label: 'Auto' }, { value: 'manual', label: 'Manual' }], default: 'auto',
        description: 'Auto follows command metadata; manual renders explicit inputs inside the same native form boundary.',
    },
    { path: 'columns', label: 'Legacy columns', group: 'Layout', valueType: PropertyValueType.Number, default: 1, description: 'Backward-compatible column count used when no typed layout metadata is authored.' },
    { path: 'layout', label: 'Layout', group: 'Layout', valueType: PropertyValueType.Object, editorKind: 'commandFormLayout', description: 'Typed command-form geometry: columns, gaps and field placements. Independent of auto/manual field generation.' },
    {
        path: 'widthSizeClass', label: 'Width size class', group: 'Layout', valueType: PropertyValueType.Enum, default: 'Regular',
        choices: [{ value: 'Regular', label: 'Regular' }, { value: 'Compact', label: 'Compact' }],
        description: 'The width size class the host evaluated. At Compact the fields of a manual form stack in one column in reading order.',
    },
    { path: 'fieldWidths', label: 'Legacy field widths', group: 'Layout', valueType: PropertyValueType.Object, editorKind: 'fieldWidths' },
    {
        path: 'inputs', label: 'Fields', group: 'Layout', valueType: PropertyValueType.Collection, editorKind: 'commandFields',
        acceptedBindingKinds: [BindingSourceKind.DataContext, BindingSourceKind.ComponentProperty],
        item: {
            label: 'Field',
            properties: [
                { path: 'property', label: 'Property', group: 'Field', valueType: PropertyValueType.String },
                { path: 'type', label: 'Type', group: 'Field', valueType: PropertyValueType.Enum, choices: [{ value: 'string', label: 'String' }, { value: 'guid', label: 'Guid' }] },
                { path: 'label', label: 'Label', group: 'Field', valueType: PropertyValueType.String },
                { path: 'column', label: 'Legacy column', group: 'Layout', valueType: PropertyValueType.Number },
                { path: 'width', label: 'Legacy width token', group: 'Layout', valueType: PropertyValueType.String },
                { path: 'placement', label: 'Placement', group: 'Layout', valueType: PropertyValueType.Object, editorKind: 'commandFormFieldPlacement' },
            ],
        },
    },
    {
        path: 'exclude', label: 'Excluded fields', group: 'Command', valueType: PropertyValueType.Collection,
        item: { label: 'Excluded field', properties: [{ path: 'property', label: 'Property', group: 'Field', valueType: PropertyValueType.String }] },
    },
    { path: 'submitLabel', label: 'Submit label', group: 'Content', valueType: PropertyValueType.String, default: 'Submit' },
];

/**
 * What can be edited on the `Cratis.Components` package's components.
 *
 * Only the query-bound tables are described so far; the form, dialog and editor composites carry
 * Arc proxy classes by name and are configured through their own tooling. A package adds a descriptor here the
 * same way it adds a component to the manifest.
 */
const toolbarButtonProperties: PropertyDescriptor[] = [
    { path: 'title', label: 'Label', group: 'Content', valueType: PropertyValueType.String, description: 'The accessible name and tooltip.' },
    { path: 'icon', label: 'Icon', group: 'Content', valueType: PropertyValueType.Icon, editorKind: 'icon' },
    { path: 'text', label: 'Text', group: 'Content', valueType: PropertyValueType.String, description: 'Short text shown instead of the icon.' },
    { path: 'active', label: 'Active', group: 'Presentation', valueType: PropertyValueType.Boolean, default: false },
    {
        path: 'tooltipPosition', label: 'Tooltip position', group: 'Presentation', valueType: PropertyValueType.Enum, default: 'right',
        choices: [{ value: 'top', label: 'Top' }, { value: 'right', label: 'Right' }, { value: 'bottom', label: 'Bottom' }, { value: 'left', label: 'Left' }],
    },
    {
        path: 'destination', label: 'Destination', group: 'Navigation', valueType: PropertyValueType.Destination,
        description: 'The screen, slice or dialog the button opens - executed by the enclosing navigation host.',
    },
];

const choicesOf = (names: string[]) => names.map(value => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) }));

const tagProperties: PropertyDescriptor[] = [
    { path: 'value', label: 'Value', group: 'Content', valueType: PropertyValueType.String, description: 'The text the tag shows.' },
    {
        path: 'severity', label: 'Severity', group: 'Presentation', valueType: PropertyValueType.Enum,
        choices: choicesOf(['secondary', 'success', 'info', 'warn', 'danger', 'contrast']),
    },
    { path: 'rounded', label: 'Rounded', group: 'Presentation', valueType: PropertyValueType.Boolean, default: false },
    { path: 'icon', label: 'Icon', group: 'Content', valueType: PropertyValueType.Icon, editorKind: 'icon' },
];

const contentProperty = (path: string, label: string, valueType: PropertyValueType, description?: string): PropertyDescriptor =>
    ({ path, label, group: 'Content', valueType, ...(description === undefined ? {} : { description }) });

const ariaLabelProperty: PropertyDescriptor = {
    path: 'ariaLabel', label: 'Accessible name', group: 'Accessibility', valueType: PropertyValueType.String,
    description: 'The name assistive technology announces when there is no visible label.',
};
const disabledProperty: PropertyDescriptor = { path: 'disabled', label: 'Disabled', group: 'State', valueType: PropertyValueType.Boolean, default: false };

const inputTextProperties: PropertyDescriptor[] = [
    contentProperty('value', 'Value', PropertyValueType.String, 'The text the field starts with.'),
    contentProperty('placeholder', 'Placeholder', PropertyValueType.String),
    ariaLabelProperty,
    disabledProperty,
    { path: 'readOnly', label: 'Read only', group: 'State', valueType: PropertyValueType.Boolean, default: false },
    { path: 'invalid', label: 'Invalid', group: 'State', valueType: PropertyValueType.Boolean, default: false },
];

const inputTextareaProperties: PropertyDescriptor[] = [
    contentProperty('value', 'Value', PropertyValueType.String, 'The text the field starts with.'),
    contentProperty('placeholder', 'Placeholder', PropertyValueType.String),
    { path: 'rows', label: 'Rows', group: 'Presentation', valueType: PropertyValueType.Number, default: 4 },
    { path: 'cols', label: 'Columns', group: 'Presentation', valueType: PropertyValueType.Number },
    ariaLabelProperty,
    disabledProperty,
];

const checkboxProperties: PropertyDescriptor[] = [
    contentProperty('label', 'Label', PropertyValueType.String, 'The text beside the box; it also names the checkbox.'),
    { path: 'checked', label: 'Checked', group: 'State', valueType: PropertyValueType.Boolean, default: false },
    ariaLabelProperty,
    disabledProperty,
];

const inputNumberProperties: PropertyDescriptor[] = [
    contentProperty('value', 'Value', PropertyValueType.Number, 'The number the field starts with.'),
    contentProperty('placeholder', 'Placeholder', PropertyValueType.String),
    { path: 'min', label: 'Minimum', group: 'Constraints', valueType: PropertyValueType.Number },
    { path: 'max', label: 'Maximum', group: 'Constraints', valueType: PropertyValueType.Number },
    { path: 'step', label: 'Step', group: 'Constraints', valueType: PropertyValueType.Number, default: 1 },
    { path: 'locale', label: 'Locale', group: 'Presentation', valueType: PropertyValueType.String, description: 'A BCP 47 tag that decides grouping and decimal separators.' },
    { path: 'minFractionDigits', label: 'Minimum fraction digits', group: 'Presentation', valueType: PropertyValueType.Number },
    { path: 'maxFractionDigits', label: 'Maximum fraction digits', group: 'Presentation', valueType: PropertyValueType.Number },
    { path: 'showButtons', label: 'Show buttons', group: 'Presentation', valueType: PropertyValueType.Boolean, default: false },
    ariaLabelProperty,
    disabledProperty,
];

const calendarProperties: PropertyDescriptor[] = [
    contentProperty('value', 'Value', PropertyValueType.String, 'The ISO date the field starts with.'),
    contentProperty('placeholder', 'Placeholder', PropertyValueType.String),
    { path: 'dateFormat', label: 'Date format', group: 'Presentation', valueType: PropertyValueType.String },
    { path: 'showIcon', label: 'Show icon', group: 'Presentation', valueType: PropertyValueType.Boolean, default: true },
    { path: 'showTime', label: 'Show time', group: 'Presentation', valueType: PropertyValueType.Boolean, default: false },
    ariaLabelProperty,
    disabledProperty,
];

const avatarProperties: PropertyDescriptor[] = [
    { path: 'label', label: 'Label', group: 'Content', valueType: PropertyValueType.String, description: 'The initials shown without an image, and the image\'s alternative text.' },
    { path: 'image', label: 'Image', group: 'Content', valueType: PropertyValueType.String, description: 'The URL of a picture; the label shows while there is none.' },
    { path: 'icon', label: 'Icon', group: 'Content', valueType: PropertyValueType.Icon, editorKind: 'icon' },
    {
        path: 'size', label: 'Size', group: 'Presentation', valueType: PropertyValueType.Enum, default: 'normal',
        choices: choicesOf(['normal', 'large', 'xlarge']),
    },
    {
        path: 'shape', label: 'Shape', group: 'Presentation', valueType: PropertyValueType.Enum, default: 'square',
        choices: choicesOf(['square', 'circle']),
    },
];

const messageProperties: PropertyDescriptor[] = [
    { path: 'text', label: 'Text', group: 'Content', valueType: PropertyValueType.String, description: 'The message shown.' },
    {
        path: 'severity', label: 'Severity', group: 'Presentation', valueType: PropertyValueType.Enum, default: 'info',
        choices: choicesOf(['info', 'success', 'warn', 'error', 'secondary', 'contrast']),
    },
];

const progressBarProperties: PropertyDescriptor[] = [
    { path: 'value', label: 'Value', group: 'Content', valueType: PropertyValueType.Number, description: 'Completion, 0 to 100. Without one the bar is indeterminate.' },
    { path: 'label', label: 'Label', group: 'Content', valueType: PropertyValueType.String, default: 'Progress', description: 'The accessible name: what is progressing.' },
    { path: 'showValue', label: 'Show value', group: 'Presentation', valueType: PropertyValueType.Boolean, default: true },
];

const describedCratisComponents: ComponentDescriptor[] = [
    { component: key('dataTable'), displayName: 'Data table', properties: dataTableProperties },
    { component: key('table'), displayName: 'Table', properties: dataTableProperties },
    { component: key('observableDataTable'), displayName: 'Live data table', properties: dataTableProperties },
    {
        component: key('commandForm'),
        displayName: 'Command form',
        editorKind: 'commandFormDesigner',
        properties: commandFormProperties,
        actions: [{
            id: 'Cratis.Components.commandForm.generateFields',
            label: 'Generate fields',
            placement: DesignTimeActionPlacement.Toolbar,
            availability: 'commandForm.canGenerateFields',
            description: 'Creates a deterministic editable field layout from the selected command metadata.',
        }],
    },
    { component: key('toolbarButton'), displayName: 'Toolbar button', properties: toolbarButtonProperties },
    { component: key('tag'), displayName: 'Tag', properties: tagProperties },
    { component: key('inputText'), displayName: 'Text input', properties: inputTextProperties },
    { component: key('inputTextarea'), displayName: 'Text area', properties: inputTextareaProperties },
    { component: key('checkbox'), displayName: 'Checkbox', properties: checkboxProperties },
    { component: key('inputNumber'), displayName: 'Number input', properties: inputNumberProperties },
    { component: key('calendar'), displayName: 'Date picker', properties: calendarProperties },
    { component: key('avatar'), displayName: 'Avatar', properties: avatarProperties },
    { component: key('message'), displayName: 'Message', properties: messageProperties },
    { component: key('progressBar'), displayName: 'Progress bar', properties: progressBarProperties },
];

/** The `Cratis.Components` descriptors: the hand-written ones above with every component's category, icon, keywords and design mode (CMP1). */
export const cratisComponentsDescriptors: ComponentDescriptor[] = describeComponents('Cratis.Components', describedCratisComponents, cratisComponentsMetadata, cratisComponentsAnatomy);