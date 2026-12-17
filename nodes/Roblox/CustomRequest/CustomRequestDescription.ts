import type { INodeProperties } from 'n8n-workflow';
import { customRequestPreSend } from '../GenericFunctions';

const show = {
	show: {
		resource: ['customRequest'],
	},
};

export const customRequestOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show,
		options: [
			{
				name: 'Send Request',
				value: 'send_request',
				description:
					'Call any Open Cloud endpoint on apis.roblox.com with your API key, including Beta and Experimental ones',
				action: 'Send a custom API request',
				routing: {
					request: {
						method: 'GET',
						url: '/',
					},
					send: {
						preSend: [customRequestPreSend],
					},
				},
			},
		],
		default: 'send_request',
	},
];

export const customRequestFields: INodeProperties[] = [
	{
		displayName:
			'Calls any endpoint in the <a href="https://create.roblox.com/docs/cloud/reference">Open Cloud reference</a>. Your API key needs the scopes that endpoint lists.',
		name: 'customRequestNotice',
		type: 'notice',
		default: '',
		displayOptions: show,
	},
	{
		displayName: 'Method',
		name: 'customMethod',
		type: 'options',
		options: [
			{ name: 'DELETE', value: 'DELETE' },
			{ name: 'GET', value: 'GET' },
			{ name: 'PATCH', value: 'PATCH' },
			{ name: 'POST', value: 'POST' },
			{ name: 'PUT', value: 'PUT' },
		],
		default: 'GET',
		displayOptions: show,
	},
	{
		displayName: 'Path',
		name: 'customPath',
		type: 'string',
		default: '',
		required: true,
		placeholder: '/cloud/v2/universes/123/places/456',
		description:
			'The endpoint path on apis.roblox.com. For endpoints on other Roblox hosts, such as groups.roblox.com, enter the full https URL.',
		displayOptions: show,
	},
	{
		displayName: 'Query Parameters',
		name: 'customQueryJson',
		type: 'json',
		default: '{}',
		description: 'Query string parameters as a JSON object, for example {"maxPageSize": 10}',
		displayOptions: show,
	},
	{
		displayName: 'Send Body',
		name: 'customSendBody',
		type: 'boolean',
		default: false,
		description: 'Whether to send a JSON request body',
		displayOptions: {
			show: {
				resource: ['customRequest'],
				customMethod: ['PATCH', 'POST', 'PUT'],
			},
		},
	},
	{
		displayName: 'Body',
		name: 'customBodyJson',
		type: 'json',
		default: '{}',
		description: 'The JSON request body',
		displayOptions: {
			show: {
				resource: ['customRequest'],
				customMethod: ['PATCH', 'POST', 'PUT'],
				customSendBody: [true],
			},
		},
	},
];
