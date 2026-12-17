import type { INodeProperties } from 'n8n-workflow';
import { jsonObjectPreSend, placeFilePreSend } from '../GenericFunctions';

export const placeOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['place'],
			},
		},
		options: [
			{
				name: 'Get Instance (Beta)',
				value: 'get_instance',
				description:
					'Get a data model instance, such as a script, and its properties. Returns an operation; the instance is in response once done is true.',
				action: 'Get instance',
				routing: {
					request: {
						method: 'GET',
						url: '=/cloud/v2/universes/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}/instances/{{ $parameter["instanceId"] }}',
					},
				},
			},
			{
				name: 'Get Instance Operation (Beta)',
				value: 'get_instance_operation',
				description:
					'Poll the operation returned by Get Instance, List Instance Children, or Update Instance',
				action: 'Get instance operation',
				routing: {
					request: {
						method: 'GET',
						url: '=/cloud/v2/universes/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}/instances/{{ $parameter["instanceId"] }}/operations/{{ $parameter["operationId"] }}',
					},
				},
			},
			{
				name: 'Get Place',
				value: 'get_place',
				description: 'Get details of a place',
				action: 'Get place',
				routing: {
					request: {
						method: 'GET',
						url: '=/cloud/v2/universes/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}',
					},
				},
			},
			{
				name: 'List Instance Children (Beta)',
				value: 'list_instance_children',
				description:
					'List the child instances of a data model instance (use root for the top). Returns an operation; the children are in response once done is true.',
				action: 'List instance children',
				routing: {
					request: {
						method: 'GET',
						url: '=/cloud/v2/universes/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}/instances/{{ $parameter["instanceId"] }}:listChildren',
						qs: {
							maxPageSize: '={{ $parameter["instance_list_query"].maxPageSize }}',
							pageToken: '={{ $parameter["instance_list_query"].pageToken }}',
						},
					},
				},
			},
			{
				name: 'Publish Place (Beta)',
				value: 'publish_place',
				description:
					'Upload an .rbxl or .rbxlx file as a new version of a place, and optionally publish it',
				action: 'Publish place',
				routing: {
					request: {
						method: 'POST',
						url: '=/universes/v1/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}/versions',
						qs: {
							versionType: '={{ $parameter["placeVersionType"] }}',
						},
					},
					send: {
						preSend: [placeFilePreSend],
					},
				},
			},
			{
				name: 'Update Instance (Beta)',
				value: 'update_instance',
				description:
					'Update properties of a data model instance, such as script source. Returns a long-running operation.',
				action: 'Update instance',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/cloud/v2/universes/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}/instances/{{ $parameter["instanceId"] }}',
						qs: {
							updateMask: '={{ $parameter["instanceUpdateMask"] }}',
						},
						body: '={{ typeof $parameter["instanceBodyJson"] === "string" ? JSON.parse($parameter["instanceBodyJson"]) : $parameter["instanceBodyJson"] }}',
					},
					send: {
						preSend: [jsonObjectPreSend([{ name: 'instanceBodyJson', label: 'Instance (JSON)' }])],
					},
				},
			},
			{
				name: 'Update Place',
				value: 'update_place',
				description: 'Update details of a place',
				action: 'Update place',
				routing: {
					request: {
						method: 'PATCH',
						url: '=/cloud/v2/universes/{{ $parameter["universeId"] }}/places/{{ $parameter["placeId"] }}',
						qs: {
							updateMask: '={{ Object.keys($parameter["place_update_mask"] || {}).join(",") }}',
						},
						body: '={{ $parameter["place_update_mask"] }}',
					},
				},
			},
		],
		default: 'get_place',
	},
];

export const placeFields: INodeProperties[] = [
	{
		displayName: 'Universe ID',
		name: 'universeId',
		type: 'string',
		default: '',
		required: true,
		description: 'The Universe ID of the place',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: [
					'get_place',
					'publish_place',
					'update_place',
					'get_instance',
					'get_instance_operation',
					'list_instance_children',
					'update_instance',
					'get_user_restriction_universe',
					'get_user_restrictions_universe',
					'update_user_restriction_universe',
				],
			},
		},
	},
	{
		displayName: 'Place ID',
		name: 'placeId',
		type: 'string',
		default: '',
		required: true,
		description: 'The Place ID to retrieve or update',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: [
					'get_place',
					'publish_place',
					'update_place',
					'get_instance',
					'get_instance_operation',
					'list_instance_children',
					'update_instance',
				],
			},
		},
	},
	{
		displayName: 'Version Type',
		name: 'placeVersionType',
		type: 'options',
		options: [
			{
				name: 'Published',
				value: 'Published',
				description: 'Save the file and publish it so new servers use it',
			},
			{
				name: 'Saved',
				value: 'Saved',
				description: 'Save the file as a new version without publishing it',
			},
		],
		default: 'Published',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['publish_place'],
			},
		},
	},
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		default: 'data',
		required: true,
		description:
			'Name of the input binary field holding the place file. Files ending in .rbxlx are sent as XML; anything else is sent as binary .rbxl.',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['publish_place'],
			},
		},
	},
	{
		displayName: 'Update Fields',
		name: 'place_update_mask',
		default: {},
		type: 'collection',
		description: 'The fields to update in the place',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['update_place'],
			},
		},
		options: [
			{
				displayName: 'Display Name',
				name: 'displayName',
				type: 'string',
				default: '',
				description: 'The display name of the place',
			},
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				description: 'The description of the place',
			},
			{
				displayName: 'Server Size',
				name: 'serverSize',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 150,
				},
				default: 10,
				description: 'The maximum number of players allowed in the place',
			},
		],
	},
	{
		displayName: 'Instance ID',
		name: 'instanceId',
		type: 'string',
		default: 'root',
		required: true,
		description: 'The instance ID. Use root for the top of the data model.',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: [
					'get_instance',
					'get_instance_operation',
					'list_instance_children',
					'update_instance',
				],
			},
		},
	},
	{
		displayName: 'Operation ID',
		name: 'operationId',
		type: 'string',
		default: '',
		required: true,
		description:
			'The operation ID returned by Get Instance, List Instance Children, or Update Instance',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['get_instance_operation'],
			},
		},
	},
	{
		displayName: 'Update Mask',
		name: 'instanceUpdateMask',
		type: 'string',
		default: '',
		placeholder: 'engineInstance.Details.Script.Source',
		description: 'Comma-separated list of fields to update',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['update_instance'],
			},
		},
	},
	{
		displayName: 'Instance (JSON)',
		name: 'instanceBodyJson',
		type: 'json',
		default:
			'{\n  "engineInstance": {\n    "Details": {\n      "Script": {\n        "Source": "print(\'hello\')"\n      }\n    }\n  }\n}',
		required: true,
		description: 'The instance resource with the properties to change',
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['update_instance'],
			},
		},
	},
	{
		displayName: 'Query Options',
		name: 'instance_list_query',
		type: 'collection',
		default: {},
		displayOptions: {
			show: {
				resource: ['place'],
				operation: ['list_instance_children'],
			},
		},
		options: [
			{
				displayName: 'Max Page Size',
				name: 'maxPageSize',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 200 },
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Page Token',
				name: 'pageToken',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				description: 'Token from a previous response to get the next page',
			},
		],
	},
];
