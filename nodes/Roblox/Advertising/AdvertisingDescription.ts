import type { INodeProperties } from 'n8n-workflow';
import { jsonObjectPreSend } from '../GenericFunctions';

const validateJson = {
	preSend: [jsonObjectPreSend([{ name: 'adAdditionalJson', label: 'Additional Fields (JSON)' }])],
};

const adsUrl = '/ads-management/v1';

const list = (value: string) =>
	`String(${value} || "").split(",").map((entry) => entry.trim()).filter((entry) => entry.length > 0)`;

const usdToMicros = (value: string) => `String(Math.round(Number(${value}) * 1000000))`;

const toUtc = (value: string) => `(() => {
	const text = String(${value} || "");
	return /([zZ]|[+-]\\d\\d:?\\d\\d)$/.test(text) ? text : text + "Z";
})()`;

const parseJsonObject = (value: string) => `(() => {
	const raw = ${value};
	const parsed = raw === undefined || raw === "" ? {} : typeof raw === "string" ? JSON.parse(raw) : raw;
	if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") {
		throw new Error("Additional Fields (JSON) must be a JSON object");
	}
	return parsed;
})()`;

const createCampaignBody = `={{ {
	name: $parameter["adCampaignName"],
	targetUniverseId: String($parameter["adUniverseId"]),
	objective: $parameter["adObjective"],
	paymentType: $parameter["adPaymentType"],
	budget: {
		type: $parameter["adBudgetType"],
		amountMicros: ${usdToMicros('$parameter["adBudgetUsd"]')},
	},
	schedule: {
		startTime: ${toUtc('$parameter["adStartTime"]')},
		durationInDays: $parameter["adDurationInDays"],
	},
	creativeAssetIds: ${list('$parameter["adCreativeAssetIds"]')},
	...${parseJsonObject('$parameter["adAdditionalJson"]')},
} }}`;

const updateCampaignBody = `={{ (() => {
	const fields = $parameter["ad_campaign_update_fields"] || {};
	const schedule = {
		...(fields.startTime ? { startTime: ${toUtc('fields.startTime')} } : {}),
		...(fields.durationInDays !== undefined ? { durationInDays: fields.durationInDays } : {}),
	};
	return {
		...(fields.name ? { name: fields.name } : {}),
		...(fields.status ? { status: fields.status } : {}),
		...(fields.budgetUsd !== undefined ? { budget: { amountMicros: ${usdToMicros('fields.budgetUsd')} } } : {}),
		...(Object.keys(schedule).length > 0 ? { schedule } : {}),
		...(fields.creativeAssetIds ? { creativeAssetIds: ${list('fields.creativeAssetIds')} } : {}),
		...(fields.autoReloadAdCreditEnabled !== undefined
			? { autoReloadAdCreditEnabled: fields.autoReloadAdCreditEnabled }
			: {}),
		...${parseJsonObject('$parameter["adAdditionalJson"]')},
	};
})() }}`;

const groupIdQs = '={{ $parameter["ad_options"].groupId }}';

export const advertisingOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['advertising'],
			},
		},
		options: [
			{
				name: 'Batch Get Campaign Status (Beta)',
				value: 'batch_get_campaign_status',
				description: 'Get the delivery status of several campaigns at once',
				action: 'Batch get campaign status',
				routing: {
					request: {
						method: 'POST',
						url: `${adsUrl}/campaigns:batchGetStatus`,
						body: `={{ { campaignIds: ${list('$parameter["adCampaignIds"]')} } }}`,
					},
				},
			},
			{
				name: 'Create Campaign (Beta)',
				value: 'create_campaign',
				description:
					'Create a sponsored experience ad campaign. Use Get Campaign Options first to check eligibility.',
				action: 'Create campaign',
				routing: {
					request: {
						method: 'POST',
						url: `${adsUrl}/campaigns`,
						body: createCampaignBody,
					},
					send: validateJson,
				},
			},
			{
				name: 'Get Billing Account (Beta)',
				value: 'get_billing_account',
				description: 'Get an ads billing account',
				action: 'Get billing account',
				routing: {
					request: {
						method: 'GET',
						url: `=${adsUrl}/billing-accounts/{{ $parameter["adBillingAccountId"] }}`,
					},
				},
			},
			{
				name: 'Get Campaign (Beta)',
				value: 'get_campaign',
				description: 'Get an ad campaign and its delivery status',
				action: 'Get campaign',
				routing: {
					request: {
						method: 'GET',
						url: `=${adsUrl}/campaigns/{{ $parameter["adCampaignId"] }}`,
					},
				},
			},
			{
				name: 'Get Campaign Options (Beta)',
				value: 'get_campaign_options',
				description:
					'Get the objectives, payment types, and targeting accepted when creating a campaign, and whether an experience can be advertised',
				action: 'Get campaign options',
				routing: {
					request: {
						method: 'GET',
						url: `${adsUrl}/campaign-options`,
						qs: {
							universeId: '={{ $parameter["ad_options"].universeId }}',
							objective: '={{ $parameter["ad_options"].objective }}',
						},
					},
				},
			},
			{
				name: 'Get Creative (Beta)',
				value: 'get_creative',
				description: 'Get an image creative from the ads creative library',
				action: 'Get creative',
				routing: {
					request: {
						method: 'GET',
						url: `=${adsUrl}/creatives/{{ $parameter["adCreativeId"] }}`,
						qs: {
							groupId: groupIdQs,
						},
					},
				},
			},
			{
				name: 'List Advertisable Universes (Beta)',
				value: 'list_advertisable_universes',
				description: 'List the experiences you can advertise',
				action: 'List advertisable universes',
				routing: {
					request: {
						method: 'GET',
						url: `${adsUrl}/advertisable-universes`,
						qs: {
							groupId: groupIdQs,
						},
					},
				},
			},
			{
				name: 'List Billing Accounts (Beta)',
				value: 'list_billing_accounts',
				description: 'List your personal or group ads billing accounts',
				action: 'List billing accounts',
				routing: {
					request: {
						method: 'GET',
						url: `${adsUrl}/billing-accounts`,
						qs: {
							groupId: groupIdQs,
							maxPageSize: '={{ $parameter["ad_options"].maxPageSize }}',
							pageToken: '={{ $parameter["ad_options"].pageToken }}',
						},
					},
				},
			},
			{
				name: 'List Campaigns (Beta)',
				value: 'list_campaigns',
				description: 'List ad campaigns for your account, a group, or specific experiences',
				action: 'List campaigns',
				routing: {
					request: {
						method: 'GET',
						// The API wants targetUniverseIds repeated (a=1&a=2), so it is built into the URL.
						url: `={{ "${adsUrl}/campaigns" + (() => {
	const ids = ${list('$parameter["ad_options"].targetUniverseIds')};
	return ids.length > 0 ? "?" + ids.map((id) => "targetUniverseIds=" + encodeURIComponent(id)).join("&") : "";
})() }}`,
						qs: {
							groupId: groupIdQs,
							endedAfter: '={{ $parameter["ad_options"].endedAfter }}',
							maxPageSize: '={{ $parameter["ad_options"].maxPageSize }}',
							pageToken: '={{ $parameter["ad_options"].pageToken }}',
						},
					},
				},
			},
			{
				name: 'List Creatives (Beta)',
				value: 'list_creatives',
				description: 'List image creatives in your ads creative library',
				action: 'List creatives',
				routing: {
					request: {
						method: 'GET',
						url: `${adsUrl}/creatives`,
						qs: {
							groupId: groupIdQs,
							universeId: '={{ $parameter["ad_options"].universeId }}',
							isArchived: '={{ $parameter["ad_options"].isArchived }}',
							maxPageSize: '={{ $parameter["ad_options"].maxPageSize }}',
							pageToken: '={{ $parameter["ad_options"].pageToken }}',
						},
					},
				},
			},
			{
				name: 'Update Campaign (Beta)',
				value: 'update_campaign',
				description:
					'Pause, resume, cancel, rename, or change the budget, schedule, or creatives of a campaign',
				action: 'Update campaign',
				routing: {
					request: {
						method: 'PATCH',
						url: `=${adsUrl}/campaigns/{{ $parameter["adCampaignId"] }}`,
						body: updateCampaignBody,
					},
					send: validateJson,
				},
			},
			{
				name: 'Update Creative (Beta)',
				value: 'update_creative',
				description: 'Archive, unarchive, or reassign a creative to an experience',
				action: 'Update creative',
				routing: {
					request: {
						method: 'PATCH',
						url: `=${adsUrl}/creatives/{{ $parameter["adCreativeId"] }}`,
						qs: {
							groupId: groupIdQs,
						},
						body: `={{ (() => {
	const fields = $parameter["ad_creative_update_fields"] || {};
	return {
		...(fields.isArchived !== undefined ? { isArchived: fields.isArchived } : {}),
		...(fields.universeId ? { universeId: String(fields.universeId) } : {}),
	};
})() }}`,
					},
				},
			},
		],
		default: 'list_campaigns',
	},
];

const show = (operation: string[]) => ({
	show: {
		resource: ['advertising'],
		operation,
	},
});

const createOnly = show(['create_campaign']);

export const advertisingFields: INodeProperties[] = [
	{
		displayName: 'Campaign ID',
		name: 'adCampaignId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show(['get_campaign', 'update_campaign']),
	},
	{
		displayName: 'Campaign IDs',
		name: 'adCampaignIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: '123, 456',
		description: 'Comma-separated campaign IDs',
		displayOptions: show(['batch_get_campaign_status']),
	},
	{
		displayName: 'Billing Account ID',
		name: 'adBillingAccountId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show(['get_billing_account']),
	},
	{
		displayName: 'Creative Asset ID',
		name: 'adCreativeId',
		type: 'string',
		default: '',
		required: true,
		description: 'The Roblox image asset ID of the creative',
		displayOptions: show(['get_creative', 'update_creative']),
	},
	{
		displayName: 'Campaign Name',
		name: 'adCampaignName',
		type: 'string',
		default: '',
		required: true,
		displayOptions: createOnly,
	},
	{
		displayName: 'Universe ID',
		name: 'adUniverseId',
		type: 'string',
		default: '',
		required: true,
		description: 'The experience to advertise',
		displayOptions: createOnly,
	},
	{
		displayName: 'Objective',
		name: 'adObjective',
		type: 'options',
		options: [
			{ name: 'Engagement', value: 'ENGAGEMENT' },
			{ name: 'Plays', value: 'PLAYS' },
			{ name: 'Robux Spend', value: 'ROBUX_SPEND' },
		],
		default: 'PLAYS',
		displayOptions: createOnly,
	},
	{
		displayName: 'Payment Type',
		name: 'adPaymentType',
		type: 'options',
		options: [
			{ name: 'Ads Credit', value: 'ADS_CREDIT' },
			{ name: 'Credit Card', value: 'CREDIT_CARD' },
			{ name: 'Fiat Wallet', value: 'FIAT_WALLET' },
			{ name: 'Invoice', value: 'INVOICE' },
		],
		default: 'ADS_CREDIT',
		description: 'Must be a payment type the billing account supports',
		displayOptions: createOnly,
	},
	{
		displayName: 'Budget Type',
		name: 'adBudgetType',
		type: 'options',
		options: [
			{ name: 'Daily', value: 'DAILY' },
			{ name: 'Lifetime', value: 'LIFETIME' },
		],
		default: 'DAILY',
		description: 'Cannot be changed after the campaign is created',
		displayOptions: createOnly,
	},
	{
		displayName: 'Budget (USD)',
		name: 'adBudgetUsd',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 5,
		required: true,
		description: 'Budget in US dollars. Must be at least the minimum campaign budget.',
		displayOptions: createOnly,
	},
	{
		displayName: 'Start Time',
		name: 'adStartTime',
		type: 'dateTime',
		default: '',
		required: true,
		description: 'When the campaign starts serving (UTC)',
		displayOptions: createOnly,
	},
	{
		displayName: 'Duration (Days)',
		name: 'adDurationInDays',
		type: 'number',
		typeOptions: { minValue: 0, maxValue: 3650 },
		default: 7,
		required: true,
		description:
			'0 means no end date (DAILY budgets only). LIFETIME budgets need a positive value.',
		displayOptions: createOnly,
	},
	{
		displayName: 'Creative Asset IDs',
		name: 'adCreativeAssetIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: '123456, 234567',
		description: 'Comma-separated Open Cloud image asset IDs to advertise',
		displayOptions: createOnly,
	},
	{
		displayName: 'Update Fields',
		name: 'ad_campaign_update_fields',
		type: 'collection',
		default: {},
		placeholder: 'Add Field',
		displayOptions: show(['update_campaign']),
		options: [
			{
				displayName: 'Add Creative Asset IDs',
				name: 'creativeAssetIds',
				type: 'string',
				default: '',
				description: 'Comma-separated image asset IDs to append to the campaign',
			},
			{
				displayName: 'Auto Reload Ad Credit',
				name: 'autoReloadAdCreditEnabled',
				type: 'boolean',
				default: false,
				description: 'Whether ad credit is reloaded automatically when it runs low',
			},
			{
				displayName: 'Budget (USD)',
				name: 'budgetUsd',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 5,
				description:
					'New budget amount. Decreases on a running campaign take effect at the next midnight.',
			},
			{
				displayName: 'Duration (Days)',
				name: 'durationInDays',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 3650 },
				default: 7,
				description: 'Only allowed before the campaign starts. 0 means no end date.',
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Start Time',
				name: 'startTime',
				type: 'dateTime',
				default: '',
				description: 'Only allowed before the campaign starts',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Active', value: 'ACTIVE' },
					{ name: 'Cancelled (Permanent)', value: 'CANCELLED' },
					{ name: 'Paused', value: 'PAUSED' },
				],
				default: 'PAUSED',
			},
		],
	},
	{
		displayName: 'Additional Fields (JSON)',
		name: 'adAdditionalJson',
		type: 'json',
		default: '{}',
		description:
			'Extra campaign fields merged into the request body, such as targeting, video, billingAccountId, or idempotencyKey',
		displayOptions: show(['create_campaign', 'update_campaign']),
	},
	{
		displayName: 'Update Fields',
		name: 'ad_creative_update_fields',
		type: 'collection',
		default: {},
		placeholder: 'Add Field',
		displayOptions: show(['update_creative']),
		options: [
			{
				displayName: 'Is Archived',
				name: 'isArchived',
				type: 'boolean',
				default: true,
				description: 'Whether the creative is archived',
			},
			{
				displayName: 'Universe ID',
				name: 'universeId',
				type: 'string',
				default: '',
				description: 'Experience to associate the creative with',
			},
		],
	},
	{
		displayName: 'Options',
		name: 'ad_options',
		type: 'collection',
		default: {},
		placeholder: 'Add Option',
		displayOptions: show([
			'get_campaign_options',
			'get_creative',
			'list_advertisable_universes',
			'list_billing_accounts',
			'list_campaigns',
			'list_creatives',
			'update_creative',
		]),
		options: [
			{
				displayName: 'Ended After',
				name: 'endedAfter',
				type: 'dateTime',
				default: '',
				description:
					'List Campaigns only: include campaigns with no end time or an end time at or after this time',
			},
			{
				displayName: 'Group ID',
				name: 'groupId',
				type: 'string',
				default: '',
				description: "Use a group's ads account instead of your personal one",
			},
			{
				displayName: 'Is Archived',
				name: 'isArchived',
				type: 'boolean',
				default: false,
				description: 'Whether to list archived creatives (List Creatives only)',
			},
			{
				displayName: 'Max Page Size',
				name: 'maxPageSize',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Objective',
				name: 'objective',
				type: 'options',
				options: [
					{ name: 'Engagement', value: 'ENGAGEMENT' },
					{ name: 'Plays', value: 'PLAYS' },
					{ name: 'Robux Spend', value: 'ROBUX_SPEND' },
				],
				default: 'PLAYS',
				description: 'Get Campaign Options only: limit options to this objective',
			},
			{
				displayName: 'Page Token',
				name: 'pageToken',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				description: 'Token from a previous response to get the next page',
			},
			{
				displayName: 'Target Universe IDs',
				name: 'targetUniverseIds',
				type: 'string',
				default: '',
				description:
					'List Campaigns only: comma-separated experience IDs (up to 10) to list campaigns for across billing accounts',
			},
			{
				displayName: 'Universe ID',
				name: 'universeId',
				type: 'string',
				default: '',
				description:
					'Get Campaign Options: check this experience for eligibility. List Creatives: filter by experience.',
			},
		],
	},
];
