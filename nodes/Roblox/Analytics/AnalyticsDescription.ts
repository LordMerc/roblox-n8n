import type { INodeProperties } from 'n8n-workflow';
import { jsonObjectPreSend } from '../GenericFunctions';

const validateDocument = {
	preSend: [jsonObjectPreSend([{ name: 'dashboardDocumentJson', label: 'Dashboard Document' }])],
};

const analyticsUrl = '=/analytics-query-api/v1/universes/{{ $parameter["universeId"] }}';

const dashboardsUrl =
	'=/analytics-custom-dashboards/v1/universes/{{ $parameter["universeId"] }}/custom-dashboards';
const dashboardUrl = `${dashboardsUrl}/{{ $parameter["dashboardId"] }}`;

const parseJson = (parameter: string) =>
	`(typeof $parameter["${parameter}"] === "string" ? JSON.parse($parameter["${parameter}"] || "{}") : $parameter["${parameter}"])`;

const dashboardMetadataPatch = `(() => {
	const fields = $parameter["dashboard_metadata"] || {};
	return Object.fromEntries(
		Object.entries({ name: fields.name, description: fields.description, isPinned: fields.isPinned })
			.filter(([, value]) => value !== undefined && value !== ""),
	);
})()`;

const analyticsBody = (includeBreakdown: boolean) => `={{ (() => {
	const options = $parameter["analytics_options"] || {};
	const list = (value) =>
		(value || "")
			.split(",")
			.map((entry) => entry.trim())
			.filter((entry) => entry.length > 0);
	const filterValue = options.filterJson;
	const filter =
		filterValue === undefined || filterValue === ""
			? []
			: typeof filterValue === "string"
				? JSON.parse(filterValue)
				: filterValue;
	if (!Array.isArray(filter)) {
		throw new Error("Filter must be a JSON array");
	}
	const toUtc = (value) => {
		const text = String(value || "");
		return /([zZ]|[+-]\\d\\d:?\\d\\d)$/.test(text) ? text : text + "Z";
	};
	const granularity = $parameter["analyticsGranularity"];
	const groups = list(${includeBreakdown ? 'options.breakdown' : '$parameter["analyticsDimensions"]'});
	return {
		metric: $parameter["analyticsMetric"],
		startTime: toUtc($parameter["analyticsStartTime"]),
		endTime: toUtc($parameter["analyticsEndTime"]),
		...(granularity ? { granularity } : {}),
		...(groups.length > 0 ? { ${includeBreakdown ? 'breakdown' : 'dimensions'}: groups } : {}),
		...(filter.length > 0 ? { filter } : {}),
		...(options.limit ? { limit: options.limit } : {}),
	};
})() }}`;

export const analyticsOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['analytics'],
			},
		},
		options: [
			{
				name: 'Create Custom Dashboard (Beta)',
				value: 'create_custom_dashboard',
				description: 'Create a custom analytics dashboard from a dashboard document',
				action: 'Create custom dashboard',
				routing: {
					request: {
						method: 'POST',
						url: dashboardsUrl,
						body: `={{ {
	name: $parameter["dashboardName"],
	...($parameter["dashboardDescription"] ? { description: $parameter["dashboardDescription"] } : {}),
	document: ${parseJson('dashboardDocumentJson')},
} }}`,
					},
					send: validateDocument,
				},
			},
			{
				name: 'Delete Custom Dashboard (Beta)',
				value: 'delete_custom_dashboard',
				description: 'Delete a custom analytics dashboard',
				action: 'Delete custom dashboard',
				routing: {
					request: {
						method: 'POST',
						url: `${dashboardUrl}/delete`,
						body: '={{ $parameter["dashboardEtag"] ? { expectedHeadEtag: $parameter["dashboardEtag"] } : {} }}',
					},
				},
			},
			{
				name: 'Get Custom Dashboard Capabilities (Beta)',
				value: 'get_custom_dashboard_capabilities',
				description: 'Get the metrics and widgets that custom dashboards support for a universe',
				action: 'Get custom dashboard capabilities',
				routing: {
					request: {
						method: 'GET',
						url: `${dashboardsUrl}/capabilities`,
					},
				},
			},
			{
				name: 'Get Custom Dashboard (Beta)',
				value: 'get_custom_dashboard',
				description: 'Get the latest published snapshot of a custom dashboard',
				action: 'Get custom dashboard',
				routing: {
					request: {
						method: 'GET',
						url: dashboardUrl,
					},
				},
			},
			{
				name: 'Get Dimension Values Operation (Beta)',
				value: 'get_dimension_values_operation',
				description: 'Get the result of a long-running dimension values query',
				action: 'Get dimension values operation',
				routing: {
					request: {
						method: 'GET',
						url: `${analyticsUrl}/operations/dimension-values/{{ $parameter["operationId"] }}`,
					},
				},
			},
			{
				name: 'Get Metrics Operation (Beta)',
				value: 'get_metrics_operation',
				description: 'Get the result of a long-running metrics query',
				action: 'Get metrics operation',
				routing: {
					request: {
						method: 'GET',
						url: `${analyticsUrl}/operations/metrics/{{ $parameter["operationId"] }}`,
					},
				},
			},
			{
				name: 'Get Pinned Custom Dashboard (Beta)',
				value: 'get_pinned_custom_dashboard',
				description: 'Get the pinned custom dashboard for a universe',
				action: 'Get pinned custom dashboard',
				routing: {
					request: {
						method: 'GET',
						url: `${dashboardsUrl}/pinned`,
					},
				},
			},
			{
				name: 'List Custom Dashboards (Beta)',
				value: 'list_custom_dashboards',
				description: 'List custom dashboard metadata for a universe',
				action: 'List custom dashboards',
				routing: {
					request: {
						method: 'GET',
						url: dashboardsUrl,
						qs: {
							pageSize: '={{ $parameter["dashboard_list_query"].pageSize }}',
							pageToken: '={{ $parameter["dashboard_list_query"].pageToken }}',
						},
					},
				},
			},
			{
				name: 'Publish Custom Dashboard (Beta)',
				value: 'publish_custom_dashboard',
				description: 'Publish a new document version of a custom dashboard',
				action: 'Publish custom dashboard',
				routing: {
					request: {
						method: 'POST',
						url: `${dashboardUrl}/publish`,
						body: `={{ (() => {
	const metadataPatch = ${dashboardMetadataPatch};
	return {
		...($parameter["dashboardEtag"] ? { expectedHeadEtag: $parameter["dashboardEtag"] } : {}),
		document: ${parseJson('dashboardDocumentJson')},
		...(Object.keys(metadataPatch).length > 0 ? { metadataPatch } : {}),
	};
})() }}`,
					},
					send: validateDocument,
				},
			},
			{
				name: 'Query Dimension Values (Beta)',
				value: 'query_dimension_values',
				description: 'Get the values that dimensions such as platform or country take for a metric',
				action: 'Query dimension values',
				routing: {
					request: {
						method: 'POST',
						url: `${analyticsUrl}/dimension-values`,
						body: analyticsBody(false),
					},
				},
			},
			{
				name: 'Query Metrics (Beta)',
				value: 'query_metrics',
				description: 'Query time series data for a metric such as daily active users or revenue',
				action: 'Query metrics',
				routing: {
					request: {
						method: 'POST',
						url: `${analyticsUrl}/metrics`,
						body: analyticsBody(true),
					},
				},
			},
			{
				name: 'Update Custom Dashboard Metadata (Beta)',
				value: 'update_custom_dashboard_metadata',
				description: 'Rename, describe, or pin a custom dashboard',
				action: 'Update custom dashboard metadata',
				routing: {
					request: {
						method: 'PATCH',
						url: `${dashboardUrl}/metadata`,
						body: `={{ {
	...($parameter["dashboardEtag"] ? { expectedHeadEtag: $parameter["dashboardEtag"] } : {}),
	patch: ${dashboardMetadataPatch},
} }}`,
					},
				},
			},
			{
				name: 'Validate Custom Dashboard Document (Beta)',
				value: 'validate_custom_dashboard_document',
				description: 'Check a dashboard document for errors without saving it',
				action: 'Validate custom dashboard document',
				routing: {
					request: {
						method: 'POST',
						url: '=/analytics-custom-dashboards/v1/universes/{{ $parameter["universeId"] }}/custom-dashboard-documents/validate',
						body: `={{ { document: ${parseJson('dashboardDocumentJson')} } }}`,
					},
					send: validateDocument,
				},
			},
		],
		default: 'query_metrics',
	},
];

const queryOperations = ['query_dimension_values', 'query_metrics'];

const granularityOptions = [
	{ name: 'One Minute', value: 'OneMinute' },
	{ name: 'Half Hour', value: 'HalfHour' },
	{ name: 'One Hour', value: 'OneHour' },
	{ name: 'One Day', value: 'OneDay' },
	{ name: 'One Week', value: 'OneWeek' },
	{ name: 'One Month', value: 'OneMonth' },
	{ name: 'None', value: 'None' },
];

export const analyticsFields: INodeProperties[] = [
	{
		displayName: 'Universe ID',
		name: 'universeId',
		type: 'string',
		default: '',
		required: true,
		description: 'The universe ID to query',
		displayOptions: {
			show: {
				resource: ['analytics'],
			},
		},
	},
	{
		displayName: 'Operation ID',
		name: 'operationId',
		type: 'string',
		default: '',
		required: true,
		description: 'The operation ID returned by a previous query',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['get_dimension_values_operation', 'get_metrics_operation'],
			},
		},
	},
	{
		displayName: 'Metric',
		name: 'analyticsMetric',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'DailyActiveUsers',
		description: 'The metric to query. See the Roblox analytics metrics reference for names.',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: queryOperations,
			},
		},
	},
	{
		displayName: 'Start Time',
		name: 'analyticsStartTime',
		type: 'dateTime',
		default: '',
		required: true,
		description:
			'The inclusive start of the time range. Times without an offset are treated as UTC.',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: queryOperations,
			},
		},
	},
	{
		displayName: 'End Time',
		name: 'analyticsEndTime',
		type: 'dateTime',
		default: '',
		required: true,
		description: 'The exclusive end of the time range',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: queryOperations,
			},
		},
	},
	{
		displayName: 'Granularity',
		name: 'analyticsGranularity',
		type: 'options',
		options: granularityOptions,
		default: 'OneDay',
		required: true,
		description: 'The time granularity of the data points',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['query_metrics'],
			},
		},
	},
	{
		displayName: 'Granularity',
		name: 'analyticsGranularity',
		type: 'options',
		options: [{ name: 'Not Set', value: '' }, ...granularityOptions],
		default: '',
		description: 'Optional time granularity used to resolve dimension values',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['query_dimension_values'],
			},
		},
	},
	{
		displayName: 'Dimensions',
		name: 'analyticsDimensions',
		type: 'string',
		default: '',
		placeholder: 'Platform,Country',
		description: 'Comma-separated dimension names to get values for',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['query_dimension_values'],
			},
		},
	},
	{
		displayName: 'Options',
		name: 'analytics_options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: queryOperations,
			},
		},
		options: [
			{
				displayName: 'Breakdown',
				name: 'breakdown',
				type: 'string',
				default: '',
				placeholder: 'Platform',
				description: 'Comma-separated dimensions to group results by (metrics queries only)',
			},
			{
				displayName: 'Filter (JSON)',
				name: 'filterJson',
				type: 'json',
				default: '[]',
				description:
					'JSON array of filters, for example [{"dimension": "Platform", "operation": "In", "values": ["Desktop"]}]. Operations: In, NotIn, GreaterThan, GreaterThanOrEqual, LessThan, LessThanOrEqual, Match.',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: {
					minValue: 1,
				},
				default: 50,
				description: 'Max number of results to return',
			},
		],
	},
	{
		displayName: 'Dashboard ID',
		name: 'dashboardId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: [
					'delete_custom_dashboard',
					'get_custom_dashboard',
					'publish_custom_dashboard',
					'update_custom_dashboard_metadata',
				],
			},
		},
	},
	{
		displayName: 'Name',
		name: 'dashboardName',
		type: 'string',
		default: '',
		required: true,
		description: 'The dashboard name',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['create_custom_dashboard'],
			},
		},
	},
	{
		displayName: 'Description',
		name: 'dashboardDescription',
		type: 'string',
		default: '',
		description: 'An optional dashboard description',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['create_custom_dashboard'],
			},
		},
	},
	{
		displayName: 'Dashboard Document',
		name: 'dashboardDocumentJson',
		type: 'json',
		default: '{}',
		required: true,
		description:
			'The dashboard document (pages, widgets, and queries). Use Get Custom Dashboard to see an example.',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: [
					'create_custom_dashboard',
					'publish_custom_dashboard',
					'validate_custom_dashboard_document',
				],
			},
		},
	},
	{
		displayName: 'Expected Head ETag',
		name: 'dashboardEtag',
		type: 'string',
		default: '',
		description:
			'ETag from the last read. Required when changing the name or description (ignored for pin-only changes); the change fails if the dashboard has changed since then.',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: [
					'delete_custom_dashboard',
					'publish_custom_dashboard',
					'update_custom_dashboard_metadata',
				],
			},
		},
	},
	{
		displayName: 'Metadata',
		name: 'dashboard_metadata',
		type: 'collection',
		default: {},
		placeholder: 'Add Field',
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['publish_custom_dashboard', 'update_custom_dashboard_metadata'],
			},
		},
		options: [
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Is Pinned',
				name: 'isPinned',
				type: 'boolean',
				default: false,
				description: 'Whether this is the pinned dashboard for the universe',
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
			},
		],
	},
	{
		displayName: 'Query Options',
		name: 'dashboard_list_query',
		type: 'collection',
		default: {},
		displayOptions: {
			show: {
				resource: ['analytics'],
				operation: ['list_custom_dashboards'],
			},
		},
		options: [
			{
				displayName: 'Page Size',
				name: 'pageSize',
				type: 'number',
				typeOptions: { minValue: 1 },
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
