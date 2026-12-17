import type { INodeProperties } from 'n8n-workflow';
import { jsonObjectPreSend } from '../GenericFunctions';

const productUrl = '=/cloud/v2/creator-store-products/{{ $parameter["creatorStoreProductId"] }}';

// Roblox requires exponent -9: 4.99 USD becomes { significand: 4990000000, exponent: -9 }.
const priceExpression = (value: string) => `(() => {
	const cents = Math.round(Number(${value}) * 100);
	return {
		currencyCode: "USD",
		quantity:
			cents === 0 ? { significand: 0, exponent: 0 } : { significand: cents * 10000000, exponent: -9 },
	};
})()`;

const createBody = `={{ {
	[$parameter["creatorStoreAssetType"]]: String($parameter["creatorStoreProductId"]),
	basePrice: ${priceExpression('$parameter["creatorStorePriceUsd"]')},
	published: $parameter["creatorStorePublished"],
} }}`;

const toolboxUrl = '/toolbox-service';

const categoryOptions = [
	{ name: 'Audio', value: 'Audio' },
	{ name: 'Decal', value: 'Decal' },
	{ name: 'Font Family', value: 'FontFamily' },
	{ name: 'Mesh Part', value: 'MeshPart' },
	{ name: 'Model', value: 'Model' },
	{ name: 'Place', value: 'Place' },
	{ name: 'Plugin', value: 'Plugin' },
	{ name: 'Video', value: 'Video' },
];

const searchBody = `={{ (() => {
	const options = $parameter["creator_store_search_options"] || {};
	const raw = options.additionalJson;
	const extra = raw === undefined || raw === "" ? {} : typeof raw === "string" ? JSON.parse(raw) : raw;
	const body = {
		searchCategoryType: $parameter["creatorStoreCategory"],
		...($parameter["creatorStoreQuery"] ? { query: $parameter["creatorStoreQuery"] } : {}),
		...Object.fromEntries(
			Object.entries({
				userId: options.userId,
				groupId: options.groupId,
				maxPageSize: options.maxPageSize,
				pageToken: options.pageToken,
				sortCategory: options.sortCategory,
				sortDirection: options.sortDirection,
				includeOnlyVerifiedCreators: options.includeOnlyVerifiedCreators,
				minPriceCents: options.minPriceCents,
				maxPriceCents: options.maxPriceCents,
			}).filter(([, value]) => value !== undefined && value !== ""),
		),
		...extra,
	};
	return body;
})() }}`;

const saveTargets = `String($parameter["creatorStoreSaveIds"])
	.split(",")
	.map((id) => id.trim())
	.filter((id) => id.length > 0)
	.map((id) => ({ targetType: $parameter["creatorStoreCategory"], targetId: Number(id) }))`;

const updateFields = '($parameter["creator_store_update_fields"] || {})';

const updateBody = `={{ (() => {
	const fields = ${updateFields};
	return {
		...(fields.priceUsd !== undefined ? { basePrice: ${priceExpression('fields.priceUsd')} } : {}),
		...(fields.published !== undefined ? { published: fields.published } : {}),
	};
})() }}`;

const updateMask = `={{ (() => {
	const fields = ${updateFields};
	return [
		...(fields.priceUsd !== undefined ? ["basePrice"] : []),
		...(fields.published !== undefined ? ["published"] : []),
	].join(",");
})() }}`;

export const creatorStoreOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
			},
		},
		options: [
			{
				name: 'Bulk Delete Saves (Beta)',
				value: 'bulk_delete_saves',
				description: 'Remove up to 5,000 assets from your Creator Store saves at once',
				action: 'Bulk delete saves',
				routing: {
					request: {
						method: 'POST',
						url: `${toolboxUrl}/v1/saves:bulkDelete`,
						body: `={{ { targets: ${saveTargets} } }}`,
					},
				},
			},
			{
				name: 'Create Creator Store Product (Beta)',
				value: 'create_creator_store_product',
				description:
					'Distribute an asset on the Creator Store for the first time, with a price in USD',
				action: 'Create creator store product',
				routing: {
					request: {
						method: 'POST',
						url: '/cloud/v2/creator-store-products',
						body: createBody,
					},
				},
			},
			{
				name: 'Create Save (Beta)',
				value: 'create_save',
				description: 'Save a Creator Store asset to your saves',
				action: 'Create save',
				routing: {
					request: {
						method: 'POST',
						url: `${toolboxUrl}/v1/saves`,
						body: `={{ ${saveTargets}[0] }}`,
					},
				},
			},
			{
				name: 'Delete Save (Beta)',
				value: 'delete_save',
				description: 'Remove an asset from your Creator Store saves',
				action: 'Delete save',
				routing: {
					request: {
						method: 'DELETE',
						url: `${toolboxUrl}/v1/saves`,
						qs: {
							targetType: '={{ $parameter["creatorStoreCategory"] }}',
							targetId: '={{ $parameter["creatorStoreSaveIds"] }}',
						},
					},
				},
			},
			{
				name: 'Get Creator Store Asset (Beta)',
				value: 'get_creator_store_asset',
				description: 'Get the Creator Store listing details of an asset',
				action: 'Get creator store asset',
				routing: {
					request: {
						method: 'GET',
						url: `=${toolboxUrl}/v2/assets/{{ $parameter["creatorStoreProductId"] }}`,
					},
				},
			},
			{
				name: 'Get Creator Store Product (Beta)',
				value: 'get_creator_store_product',
				description: 'Get the price, publish state, and restrictions of a Creator Store product',
				action: 'Get creator store product',
				routing: {
					request: {
						method: 'GET',
						url: productUrl,
					},
				},
			},
			{
				name: 'List Saves (Beta)',
				value: 'list_saves',
				description: 'List the assets in your Creator Store saves',
				action: 'List saves',
				routing: {
					request: {
						method: 'GET',
						url: `${toolboxUrl}/v1/saves`,
						qs: {
							targetType: '={{ $parameter["creator_store_saves_query"].targetType }}',
							keyword: '={{ $parameter["creator_store_saves_query"].keyword }}',
							sortBy: '={{ $parameter["creator_store_saves_query"].sortBy }}',
							sortDirection: '={{ $parameter["creator_store_saves_query"].sortDirection }}',
							limit: '={{ $parameter["creator_store_saves_query"].limit }}',
							page: '={{ $parameter["creator_store_saves_query"].page }}',
							hideOwnedAssets: '={{ $parameter["creator_store_saves_query"].hideOwnedAssets }}',
						},
					},
				},
			},
			{
				name: 'Search Creator Store (Beta)',
				value: 'search_creator_store',
				description: 'Search Creator Store assets such as models, audio, and plugins',
				action: 'Search creator store',
				routing: {
					request: {
						method: 'POST',
						url: `${toolboxUrl}/v2/assets:search`,
						body: searchBody,
					},
					send: {
						preSend: [
							jsonObjectPreSend([
								{
									name: 'creator_store_search_options.additionalJson',
									label: 'Additional Fields (JSON)',
								},
							]),
						],
					},
				},
			},
			{
				name: 'Update Creator Store Product (Beta)',
				value: 'update_creator_store_product',
				description: 'Change the price or publish state of a Creator Store product',
				action: 'Update creator store product',
				routing: {
					request: {
						method: 'PATCH',
						url: productUrl,
						qs: {
							updateMask,
						},
						body: updateBody,
					},
				},
			},
		],
		default: 'get_creator_store_product',
	},
];

export const creatorStoreFields: INodeProperties[] = [
	{
		displayName: 'Asset ID',
		name: 'creatorStoreProductId',
		type: 'string',
		default: '',
		required: true,
		description: 'The asset ID of the Creator Store product',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: [
					'create_creator_store_product',
					'get_creator_store_asset',
					'get_creator_store_product',
					'update_creator_store_product',
				],
			},
		},
	},
	{
		displayName: 'Asset Type',
		name: 'creatorStoreAssetType',
		type: 'options',
		options: [
			{ name: 'Audio', value: 'audioAssetId' },
			{ name: 'Decal', value: 'decalAssetId' },
			{ name: 'Font Family', value: 'fontFamilyAssetId' },
			{ name: 'Mesh Part', value: 'meshPartAssetId' },
			{ name: 'Model', value: 'modelAssetId' },
			{ name: 'Plugin', value: 'pluginAssetId' },
			{ name: 'Video', value: 'videoAssetId' },
		],
		default: 'pluginAssetId',
		description: 'The kind of asset being sold',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['create_creator_store_product'],
			},
		},
	},
	{
		displayName: 'Price (USD)',
		name: 'creatorStorePriceUsd',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 2 },
		default: 0,
		description:
			'Base price in US dollars. Each asset type supports a fixed set of prices, for example plugins support 0, 4.99, 5.99, and so on.',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['create_creator_store_product'],
			},
		},
	},
	{
		displayName: 'Published',
		name: 'creatorStorePublished',
		type: 'boolean',
		default: true,
		description: 'Whether to distribute the product on the Creator Store',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['create_creator_store_product'],
			},
		},
	},
	{
		displayName: 'Update Fields',
		name: 'creator_store_update_fields',
		type: 'collection',
		default: {},
		placeholder: 'Add Field',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['update_creator_store_product'],
			},
		},
		options: [
			{
				displayName: 'Price (USD)',
				name: 'priceUsd',
				type: 'number',
				typeOptions: { minValue: 0, numberPrecision: 2 },
				default: 0,
				description: 'New base price in US dollars',
			},
			{
				displayName: 'Published',
				name: 'published',
				type: 'boolean',
				default: true,
				description: 'Whether to distribute the product on the Creator Store',
			},
		],
	},
	{
		displayName: 'Asset Type',
		name: 'creatorStoreCategory',
		type: 'options',
		options: categoryOptions,
		default: 'Model',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['bulk_delete_saves', 'create_save', 'delete_save', 'search_creator_store'],
			},
		},
	},
	{
		displayName: 'Asset ID',
		name: 'creatorStoreSaveIds',
		type: 'string',
		default: '',
		required: true,
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['create_save', 'delete_save'],
			},
		},
	},
	{
		displayName: 'Asset IDs',
		name: 'creatorStoreSaveIds',
		type: 'string',
		default: '',
		required: true,
		placeholder: '123, 456',
		description: 'Comma-separated asset IDs of the chosen type to remove from your saves',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['bulk_delete_saves'],
			},
		},
	},
	{
		displayName: 'Search Query',
		name: 'creatorStoreQuery',
		type: 'string',
		default: '',
		description: 'Search terms. Leave empty to browse the category.',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['search_creator_store'],
			},
		},
	},
	{
		displayName: 'Options',
		name: 'creator_store_search_options',
		type: 'collection',
		default: {},
		placeholder: 'Add Option',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['search_creator_store'],
			},
		},
		options: [
			{
				displayName: 'Additional Fields (JSON)',
				name: 'additionalJson',
				type: 'json',
				default: '{}',
				description:
					'Extra search fields merged into the request, such as tags, facets, audioSearchFilters, or modelSearchFilters',
			},
			{
				displayName: 'Creator Group ID',
				name: 'groupId',
				type: 'number',
				default: 0,
				description: 'Only return assets created by this group',
			},
			{
				displayName: 'Creator User ID',
				name: 'userId',
				type: 'number',
				default: 0,
				description: 'Only return assets created by this user',
			},
			{
				displayName: 'Max Page Size',
				name: 'maxPageSize',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 30,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Max Price (Cents)',
				name: 'maxPriceCents',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
			},
			{
				displayName: 'Min Price (Cents)',
				name: 'minPriceCents',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
			},
			{
				displayName: 'Only Verified Creators',
				name: 'includeOnlyVerifiedCreators',
				type: 'boolean',
				default: true,
				description: 'Whether to only include assets from verified creators',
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
				displayName: 'Sort Category',
				name: 'sortCategory',
				type: 'options',
				options: [
					{ name: 'Audio Duration', value: 'AudioDuration' },
					{ name: 'Create Time', value: 'CreateTime' },
					{ name: 'Ratings', value: 'Ratings' },
					{ name: 'Relevance', value: 'Relevance' },
					{ name: 'Top', value: 'Top' },
					{ name: 'Trending', value: 'Trending' },
					{ name: 'Updated Time', value: 'UpdatedTime' },
				],
				default: 'Relevance',
			},
			{
				displayName: 'Sort Direction',
				name: 'sortDirection',
				type: 'options',
				options: [
					{ name: 'Ascending', value: 'Ascending' },
					{ name: 'Descending', value: 'Descending' },
				],
				default: 'Descending',
			},
		],
	},
	{
		displayName: 'Query Options',
		name: 'creator_store_saves_query',
		type: 'collection',
		default: {},
		placeholder: 'Add Option',
		displayOptions: {
			show: {
				resource: ['creatorStoreProduct'],
				operation: ['list_saves'],
			},
		},
		options: [
			{
				displayName: 'Asset Type',
				name: 'targetType',
				type: 'options',
				options: categoryOptions,
				default: 'Model',
				description: 'Only list saves of this type',
			},
			{
				displayName: 'Hide Owned Assets',
				name: 'hideOwnedAssets',
				type: 'boolean',
				default: false,
				description: 'Whether to hide assets you own',
			},
			{
				displayName: 'Keyword',
				name: 'keyword',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 50,
				description: 'Max number of results to return',
			},
			{
				displayName: 'Page',
				name: 'page',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 1,
				description: 'Page number, starting from 1',
			},
			{
				displayName: 'Sort By',
				name: 'sortBy',
				type: 'options',
				options: [
					{ name: 'Creator', value: 'Creator' },
					{ name: 'Date Saved', value: 'DateSaved' },
					{ name: 'Last Modified', value: 'LastModified' },
					{ name: 'Name', value: 'Name' },
					{ name: 'Price', value: 'Price' },
					{ name: 'Ratings', value: 'Ratings' },
					{ name: 'Type', value: 'TargetType' },
				],
				default: 'DateSaved',
			},
			{
				displayName: 'Sort Direction',
				name: 'sortDirection',
				type: 'options',
				options: [
					{ name: 'Ascending', value: 'Ascending' },
					{ name: 'Descending', value: 'Descending' },
				],
				default: 'Descending',
			},
		],
	},
];
