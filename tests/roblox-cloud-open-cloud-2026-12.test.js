const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { Tournament } = require('@n8n/tournament');

require.extensions['.ts'] = (module, filename) => {
	const source = fs.readFileSync(filename, 'utf8');
	const { outputText } = ts.transpileModule(source, {
		compilerOptions: {
			esModuleInterop: true,
			module: ts.ModuleKind.CommonJS,
			target: ts.ScriptTarget.ES2019,
		},
		fileName: filename,
	});
	module._compile(outputText, filename);
};

const root = path.resolve(__dirname, '..');
const { RobloxCloud } = require(path.join(root, 'nodes/Roblox/RobloxCloud.node.ts'));
const generic = require(path.join(root, 'nodes/Roblox/GenericFunctions.ts'));

const properties = new RobloxCloud().description.properties;

const evaluate = (expression, $parameter) =>
	typeof expression === 'string' && expression.startsWith('=')
		? new Tournament((error) => {
				throw error;
			}).execute(expression.slice(1), {
				JSON,
				Object,
				Array,
				String,
				Number,
				Math,
				encodeURIComponent,
				$parameter,
			})
		: expression;

const operationsFor = (resource) => {
	const parameter = properties.find(
		(property) =>
			property.name === 'operation' && property.displayOptions?.show?.resource?.includes(resource),
	);
	assert.ok(parameter, `${resource} operation parameter should exist`);
	return Object.fromEntries(parameter.options.map((option) => [option.value, option]));
};

const fieldNames = (resource, operation) =>
	properties
		.filter((property) => {
			const show = property.displayOptions?.show;
			return (
				property.name !== 'operation' &&
				show?.resource?.includes(resource) &&
				(!show.operation || show.operation.includes(operation))
			);
		})
		.map((property) => property.name);

const request = (resource, operation, method, parameters, expectedUrl) => {
	const option = operationsFor(resource)[operation];
	assert.ok(option, `${resource}.${operation} should exist`);
	const req = option.routing.request;
	assert.equal(req.method, method, `${operation} method`);
	assert.equal(evaluate(req.url, parameters), expectedUrl, `${operation} url`);
	const qs = Object.fromEntries(
		Object.entries(req.qs || {})
			.map(([key, value]) => [key, evaluate(value, parameters)])
			.filter(([, value]) => value !== undefined && value !== ''),
	);
	return { qs, body: req.body === undefined ? undefined : evaluate(req.body, parameters) };
};

const resources = properties.find((property) => property.name === 'resource').options;
for (const resource of ['advertising', 'creatorStoreProduct', 'customRequest', 'matchmaking']) {
	assert.ok(
		resources.some((option) => option.value === resource),
		`${resource} should be a resource`,
	);
}

// Notifications (Stable)
let r = request(
	'notification',
	'list_scheduled_notifications',
	'GET',
	{
		universeId: '1',
		userId: '2',
		notificationState: 'Scheduled',
		notification_list_query: { pageSize: 5 },
	},
	'/cloud/v2/notifications',
);
assert.deepEqual(r.qs, {
	filter: 'universe == "universes/1" && user == "users/2" && state == Scheduled',
	pageSize: 5,
});
r = request(
	'notification',
	'get_notification_opt_in',
	'GET',
	{ universeId: '1', userId: '2' },
	'/cloud/v2/notification-opt-in',
);
assert.deepEqual(r.qs, { user: 'users/2', universe: 'universes/1' });
request(
	'notification',
	'cancel_scheduled_notification',
	'POST',
	{ notificationId: 'abc' },
	'/cloud/v2/notifications/abc:cancel',
);
assert.ok(fieldNames('notification', 'get_notification_opt_in').includes('userId'));

// Place instances
const instance = { universeId: '1', placeId: '2', instanceId: 'root', operationId: 'op' };
request('place', 'get_instance', 'GET', instance, '/cloud/v2/universes/1/places/2/instances/root');
r = request(
	'place',
	'list_instance_children',
	'GET',
	{ ...instance, instance_list_query: { maxPageSize: 20 } },
	'/cloud/v2/universes/1/places/2/instances/root:listChildren',
);
assert.deepEqual(r.qs, { maxPageSize: 20 });
r = request(
	'place',
	'update_instance',
	'PATCH',
	{
		...instance,
		instanceUpdateMask: 'engineInstance.Details.Script.Source',
		instanceBodyJson: '{"engineInstance":{"Details":{"Script":{"Source":"x"}}}}',
	},
	'/cloud/v2/universes/1/places/2/instances/root',
);
assert.deepEqual(r.qs, { updateMask: 'engineInstance.Details.Script.Source' });
assert.deepEqual(r.body, { engineInstance: { Details: { Script: { Source: 'x' } } } });
request(
	'place',
	'get_instance_operation',
	'GET',
	instance,
	'/cloud/v2/universes/1/places/2/instances/root/operations/op',
);
for (const name of ['universeId', 'placeId', 'instanceId']) {
	assert.ok(fieldNames('place', 'update_instance').includes(name), `${name} shown for instances`);
}

// Translate text
r = request(
	'universe',
	'translate_text',
	'POST',
	{
		universeId: '9',
		translateText: 'Hello',
		translateSourceLanguage: '',
		translateTargetLanguages: 'es-es, fr-fr,',
	},
	'/cloud/v2/universes/9:translateText',
);
assert.deepEqual(r.body, { text: 'Hello', targetLanguageCodes: ['es-es', 'fr-fr'] });

// Asset permissions
r = request(
	'asset',
	'grant_asset_permissions',
	'PATCH',
	{
		permissionSubjectType: 'Universe',
		permissionSubjectId: 42,
		permissionAction: 'Use',
		permissionAssetIds: '10, 11',
		permissionGrantToDependencies: true,
	},
	'/asset-permissions-api/v1/assets/permissions',
);
assert.deepEqual(r.body, {
	subjectType: 'Universe',
	subjectId: '42',
	action: 'Use',
	requests: [
		{ assetId: 10, grantToDependencies: true },
		{ assetId: 11, grantToDependencies: true },
	],
});

// Creator Store
r = request(
	'creatorStoreProduct',
	'create_creator_store_product',
	'POST',
	{
		creatorStoreProductId: '555',
		creatorStoreAssetType: 'pluginAssetId',
		creatorStorePriceUsd: 4.99,
		creatorStorePublished: true,
	},
	'/cloud/v2/creator-store-products',
);
assert.deepEqual(r.body, {
	pluginAssetId: '555',
	basePrice: { currencyCode: 'USD', quantity: { significand: 4990000000, exponent: -9 } },
	published: true,
});
r = request(
	'creatorStoreProduct',
	'update_creator_store_product',
	'PATCH',
	{ creatorStoreProductId: '555', creator_store_update_fields: { priceUsd: 0 } },
	'/cloud/v2/creator-store-products/555',
);
assert.deepEqual(r.qs, { updateMask: 'basePrice' });
assert.deepEqual(r.body, {
	basePrice: { currencyCode: 'USD', quantity: { significand: 0, exponent: 0 } },
});
request(
	'creatorStoreProduct',
	'get_creator_store_product',
	'GET',
	{ creatorStoreProductId: '555' },
	'/cloud/v2/creator-store-products/555',
);

// Analytics custom dashboards
const dash = {
	universeId: '7',
	dashboardId: 'd1',
	dashboard_list_query: {},
	dashboard_metadata: {},
};
const dashBase = '/analytics-custom-dashboards/v1/universes/7';
request('analytics', 'list_custom_dashboards', 'GET', dash, `${dashBase}/custom-dashboards`);
request('analytics', 'get_custom_dashboard', 'GET', dash, `${dashBase}/custom-dashboards/d1`);
request(
	'analytics',
	'get_pinned_custom_dashboard',
	'GET',
	dash,
	`${dashBase}/custom-dashboards/pinned`,
);
request(
	'analytics',
	'get_custom_dashboard_capabilities',
	'GET',
	dash,
	`${dashBase}/custom-dashboards/capabilities`,
);
r = request(
	'analytics',
	'create_custom_dashboard',
	'POST',
	{
		...dash,
		dashboardName: 'Ops',
		dashboardDescription: '',
		dashboardDocumentJson: '{"pages":[]}',
	},
	`${dashBase}/custom-dashboards`,
);
assert.deepEqual(r.body, { name: 'Ops', document: { pages: [] } });
r = request(
	'analytics',
	'update_custom_dashboard_metadata',
	'PATCH',
	{ ...dash, dashboardEtag: 'e1', dashboard_metadata: { isPinned: true, name: '' } },
	`${dashBase}/custom-dashboards/d1/metadata`,
);
assert.deepEqual(r.body, { expectedHeadEtag: 'e1', patch: { isPinned: true } });
r = request(
	'analytics',
	'publish_custom_dashboard',
	'POST',
	{ ...dash, dashboardEtag: '', dashboardDocumentJson: { pages: [1] } },
	`${dashBase}/custom-dashboards/d1/publish`,
);
assert.deepEqual(r.body, { document: { pages: [1] } });
r = request(
	'analytics',
	'delete_custom_dashboard',
	'POST',
	{ ...dash, dashboardEtag: '' },
	`${dashBase}/custom-dashboards/d1/delete`,
);
assert.deepEqual(r.body, {});
r = request(
	'analytics',
	'validate_custom_dashboard_document',
	'POST',
	{ ...dash, dashboardDocumentJson: '{}' },
	`${dashBase}/custom-dashboard-documents/validate`,
);
assert.deepEqual(r.body, { document: {} });

// Advertising
const ads = '/ads-management/v1';
r = request(
	'advertising',
	'list_campaigns',
	'GET',
	{ ad_options: { targetUniverseIds: '1, 2', maxPageSize: 10 } },
	`${ads}/campaigns?targetUniverseIds=1&targetUniverseIds=2`,
);
assert.deepEqual(r.qs, { maxPageSize: 10 });
request('advertising', 'list_campaigns', 'GET', { ad_options: {} }, `${ads}/campaigns`);
r = request(
	'advertising',
	'create_campaign',
	'POST',
	{
		adCampaignName: 'Launch',
		adUniverseId: 123,
		adObjective: 'PLAYS',
		adPaymentType: 'ADS_CREDIT',
		adBudgetType: 'DAILY',
		adBudgetUsd: 5,
		adStartTime: '2027-01-01T00:00:00',
		adDurationInDays: 7,
		adCreativeAssetIds: '11,12',
		adAdditionalJson: '{"targeting":{"countries":["US"]}}',
	},
	`${ads}/campaigns`,
);
assert.deepEqual(r.body, {
	name: 'Launch',
	targetUniverseId: '123',
	objective: 'PLAYS',
	paymentType: 'ADS_CREDIT',
	budget: { type: 'DAILY', amountMicros: '5000000' },
	schedule: { startTime: '2027-01-01T00:00:00Z', durationInDays: 7 },
	creativeAssetIds: ['11', '12'],
	targeting: { countries: ['US'] },
});
r = request(
	'advertising',
	'update_campaign',
	'PATCH',
	{
		adCampaignId: 'c1',
		ad_campaign_update_fields: { status: 'PAUSED', budgetUsd: 2.5, durationInDays: 0 },
		adAdditionalJson: '{}',
	},
	`${ads}/campaigns/c1`,
);
assert.deepEqual(r.body, {
	status: 'PAUSED',
	budget: { amountMicros: '2500000' },
	schedule: { durationInDays: 0 },
});
r = request(
	'advertising',
	'batch_get_campaign_status',
	'POST',
	{ adCampaignIds: 'a, b' },
	`${ads}/campaigns:batchGetStatus`,
);
assert.deepEqual(r.body, { campaignIds: ['a', 'b'] });
request('advertising', 'get_campaign', 'GET', { adCampaignId: 'c1' }, `${ads}/campaigns/c1`);
request(
	'advertising',
	'get_billing_account',
	'GET',
	{ adBillingAccountId: 'b1' },
	`${ads}/billing-accounts/b1`,
);
r = request(
	'advertising',
	'list_billing_accounts',
	'GET',
	{ ad_options: { groupId: '5' } },
	`${ads}/billing-accounts`,
);
assert.deepEqual(r.qs, { groupId: '5' });
r = request(
	'advertising',
	'get_campaign_options',
	'GET',
	{ ad_options: { universeId: '9' } },
	`${ads}/campaign-options`,
);
assert.deepEqual(r.qs, { universeId: '9' });
request(
	'advertising',
	'list_advertisable_universes',
	'GET',
	{ ad_options: {} },
	`${ads}/advertisable-universes`,
);
request('advertising', 'list_creatives', 'GET', { ad_options: {} }, `${ads}/creatives`);
request(
	'advertising',
	'get_creative',
	'GET',
	{ adCreativeId: '77', ad_options: {} },
	`${ads}/creatives/77`,
);
r = request(
	'advertising',
	'update_creative',
	'PATCH',
	{ adCreativeId: '77', ad_options: {}, ad_creative_update_fields: { isArchived: true } },
	`${ads}/creatives/77`,
);
assert.deepEqual(r.body, { isArchived: true });

// Server management
request(
	'serverManagement',
	'list_client_session_logs',
	'GET',
	{ universeId: '1', placeId: '2', jobId: 'j', clientSessionId: 's', server_query: {} },
	'/server-management/v1/universes/1/places/2/game-servers/j/client-sessions/s/logs',
);
r = request(
	'serverManagement',
	'shutdown_game_server',
	'POST',
	{ placeId: '2', jobId: 'j', privateServerId: '' },
	'/matchmaking-api/v1/game-instances/shutdown',
);
assert.deepEqual(r.body, { placeId: 2, gameId: 'j' });
assert.ok(fieldNames('serverManagement', 'shutdown_game_server').includes('jobId'));

// Group invitations and payouts live on groups.roblox.com
const groups = { groupId: '5', invitationId: '9', invitationRoleId: '3', invitationUserId: '4' };
const groupOp = (operation, method, expected) => {
	request('group', operation, method, { ...groups, invitation_list_query: {} }, expected);
	assert.equal(
		operationsFor('group')[operation].routing.request.baseURL,
		'https://groups.roblox.com',
	);
};
groupOp('list_invitations', 'GET', '/v2/groups/5/invitations');
groupOp('get_invitation', 'GET', '/v2/groups/5/invitations/9');
groupOp('revoke_invitation', 'DELETE', '/v2/groups/5/invitations/9');
groupOp('list_role_invitations', 'GET', '/v2/groups/5/roles/3/invitations');
groupOp('get_user_invitation', 'GET', '/v2/groups/5/users/4/invitation');
r = request(
	'group',
	'respond_to_invitation',
	'PATCH',
	{ ...groups, invitationStatus: 'Declined' },
	'/v2/groups/5/invitations/9',
);
assert.deepEqual(r.body, { status: 'Declined' });
request(
	'group',
	'get_universe_payouts',
	'GET',
	{ payoutUniverseId: '8' },
	'/v1/universes/8/payouts',
);

// 3D thumbnails live on thumbnails.roblox.com
r = request('user', 'get_avatar_3d', 'GET', { userId: '1' }, '/v1/users/avatar-3d');
assert.deepEqual(r.qs, { userId: '1' });
assert.equal(
	operationsFor('user').get_avatar_3d.routing.request.baseURL,
	'https://thumbnails.roblox.com',
);
r = request('user', 'get_outfit_3d', 'GET', { outfitId: '2' }, '/v1/users/outfit-3d');
assert.deepEqual(r.qs, { outfitId: '2' });
r = request(
	'asset',
	'get_asset_3d_thumbnail',
	'GET',
	{ assetId: '3', assetUseGltf: false },
	'/v1/assets-thumbnail-3d',
);
assert.deepEqual(r.qs, { assetId: '3' });

// Creator Store search and saves
r = request(
	'creatorStoreProduct',
	'search_creator_store',
	'POST',
	{
		creatorStoreCategory: 'Audio',
		creatorStoreQuery: 'rain',
		creator_store_search_options: { maxPageSize: 10, additionalJson: '{"tags":["ambient"]}' },
	},
	'/toolbox-service/v2/assets:search',
);
assert.deepEqual(r.body, {
	searchCategoryType: 'Audio',
	query: 'rain',
	maxPageSize: 10,
	tags: ['ambient'],
});
request(
	'creatorStoreProduct',
	'get_creator_store_asset',
	'GET',
	{ creatorStoreProductId: '7' },
	'/toolbox-service/v2/assets/7',
);
r = request(
	'creatorStoreProduct',
	'create_save',
	'POST',
	{ creatorStoreCategory: 'Model', creatorStoreSaveIds: '7' },
	'/toolbox-service/v1/saves',
);
assert.deepEqual(r.body, { targetType: 'Model', targetId: 7 });
r = request(
	'creatorStoreProduct',
	'delete_save',
	'DELETE',
	{ creatorStoreCategory: 'Model', creatorStoreSaveIds: '7' },
	'/toolbox-service/v1/saves',
);
assert.deepEqual(r.qs, { targetType: 'Model', targetId: '7' });
r = request(
	'creatorStoreProduct',
	'bulk_delete_saves',
	'POST',
	{ creatorStoreCategory: 'Plugin', creatorStoreSaveIds: '1,2' },
	'/toolbox-service/v1/saves:bulkDelete',
);
assert.deepEqual(r.body, {
	targets: [
		{ targetType: 'Plugin', targetId: 1 },
		{ targetType: 'Plugin', targetId: 2 },
	],
});
r = request(
	'creatorStoreProduct',
	'list_saves',
	'GET',
	{ creator_store_saves_query: { limit: 5 } },
	'/toolbox-service/v1/saves',
);
assert.deepEqual(r.qs, { limit: 5 });

// Matchmaking
const mm = '/matchmaking-api/v1/matchmaking';
const mmParams = {
	universeId: '1',
	placeId: '2',
	scoringConfigurationId: 'cfg',
	mmAttributeId: 'attr',
	mmSignalName: 'Skill',
	mm_mock_options: {},
};
for (const [operation, method, url] of [
	['list_scoring_configurations', 'GET', `${mm}/scoring-configurations/1`],
	['list_configured_places', 'GET', `${mm}/scoring-configurations/1/places`],
	['get_scoring_configuration', 'GET', `${mm}/scoring-configuration/cfg`],
	['delete_scoring_configuration', 'DELETE', `${mm}/scoring-configuration/cfg`],
	['get_default_weights', 'GET', `${mm}/scoring-configuration/default-weights`],
	['generate_mock_servers', 'GET', `${mm}/scoring-configuration/generate-mock-servers`],
	['remove_place_scoring_configuration', 'DELETE', `${mm}/scoring-configuration/place/2`],
	['delete_custom_signal', 'DELETE', `${mm}/scoring-configuration/cfg/signals/Skill`],
	['list_player_attributes', 'GET', `${mm}/player-attributes/1`],
	['delete_player_attribute', 'DELETE', `${mm}/player-attribute/attr`],
	['list_server_attributes', 'GET', `${mm}/server-attributes/1`],
	['delete_server_attribute', 'DELETE', `${mm}/server-attribute/attr`],
	['get_feature_flags', 'GET', `${mm}/universe/1/feature-flags`],
]) {
	request('matchmaking', operation, method, mmParams, url);
}
r = request(
	'matchmaking',
	'create_scoring_configuration',
	'POST',
	{
		...mmParams,
		mmName: 'Ranked',
		mmTemplate: 'UseDefault',
		mmWeightsJson: '{"customSignalWeights":{"Skill":2}}',
	},
	`${mm}/scoring-configuration`,
);
assert.deepEqual(r.body, {
	universeId: 1,
	template: 'UseDefault',
	name: 'Ranked',
	customSignalWeights: { Skill: 2 },
});
r = request(
	'matchmaking',
	'update_scoring_configuration',
	'PATCH',
	{ ...mmParams, mmName: 'Casual', mmWeightsJson: '{}' },
	`${mm}/scoring-configuration/cfg`,
);
assert.deepEqual(r.body, { scoringConfigurationId: 'cfg', name: 'Casual' });
r = request(
	'matchmaking',
	'set_place_scoring_configuration',
	'POST',
	mmParams,
	`${mm}/scoring-configuration/place`,
);
assert.deepEqual(r.body, { placeId: 2, scoringConfigurationId: 'cfg' });
r = request(
	'matchmaking',
	'create_custom_signal',
	'POST',
	{
		...mmParams,
		mmSignalType: 'PlayerNumerical',
		mmSignalWeight: 1.5,
		mmSignalJson: '{"playerNumericalSignalConfiguration":{"maxRelevantDifference":10}}',
	},
	`${mm}/scoring-configuration/cfg/signals`,
);
assert.deepEqual(r.body, {
	scoringConfigurationId: 'cfg',
	signalConfiguration: {
		name: 'Skill',
		weight: 1.5,
		customSignalType: 'PlayerNumerical',
		playerNumericalSignalConfiguration: { maxRelevantDifference: 10 },
	},
});
r = request(
	'matchmaking',
	'update_custom_signal',
	'PATCH',
	{ ...mmParams, mm_signal_update_fields: { weight: 0.5 }, mmSignalJson: '{}' },
	`${mm}/scoring-configuration/cfg/signals/Skill`,
);
assert.deepEqual(r.body, {
	scoringConfigurationId: 'cfg',
	signalConfiguration: { name: 'Skill', weight: 0.5 },
});
r = request(
	'matchmaking',
	'create_player_attribute',
	'POST',
	{
		...mmParams,
		mmName: 'Elo',
		mmDataType: 'Number',
		mmDefaultValue: '1000',
		mmAttributeJson: '{}',
	},
	`${mm}/player-attribute`,
);
assert.deepEqual(r.body, {
	universeId: 1,
	name: 'Elo',
	dataType: 'Number',
	defaultValue: { type: 'Number', numericValue: 1000 },
});
r = request(
	'matchmaking',
	'create_server_attribute',
	'POST',
	{
		...mmParams,
		mmName: 'Mode',
		mmDataType: 'String',
		mmDefaultValue: 'ranked',
		mmAttributeJson: '',
	},
	`${mm}/server-attribute`,
);
assert.deepEqual(r.body.defaultValue, {
	sourceCase: 'Constant',
	constant: { type: 'String', stringValue: 'ranked' },
});
r = request(
	'matchmaking',
	'update_player_attribute',
	'PATCH',
	{ ...mmParams, mmDataType: 'Bool', mmDefaultValue: 'true', mmAttributeJson: '{}' },
	`${mm}/player-attribute/attr`,
);
assert.deepEqual(r.body, { attributeId: 'attr', defaultValue: { type: 'Bool', boolValue: true } });
r = request(
	'matchmaking',
	'update_server_attribute',
	'PATCH',
	{ ...mmParams, mmDataType: 'Number', mmDefaultValue: '', mmAttributeJson: '{}' },
	`${mm}/server-attribute/attr`,
);
assert.deepEqual(r.body, { attributeId: 'attr' });

// Custom API request
const fakeContext = (parameters) => ({
	getNodeParameter: (name, fallback) => (name in parameters ? parameters[name] : fallback),
	getNode: () => ({ name: 'Roblox Cloud', type: 'robloxCloud' }),
});

(async () => {
	const base = () => ({ method: 'GET', url: '/', headers: {}, body: { stale: true } });
	let out = await generic.customRequestPreSend.call(
		fakeContext({
			customMethod: 'POST',
			customPath: 'cloud/v2/universes/1:translateText',
			customQueryJson: '{"a": 1}',
			customSendBody: true,
			customBodyJson: '{"text": "hi"}',
		}),
		base(),
	);
	assert.equal(out.method, 'POST');
	assert.equal(out.url, '/cloud/v2/universes/1:translateText');
	assert.deepEqual(out.qs, { a: 1 });
	assert.deepEqual(out.body, { text: 'hi' });

	out = await generic.customRequestPreSend.call(
		fakeContext({
			customMethod: 'GET',
			customPath: 'https://apis.roblox.com/cloud/v2/users/1?x=1',
			customQueryJson: '{}',
		}),
		base(),
	);
	assert.equal(out.url, '/cloud/v2/users/1?x=1');
	assert.equal(out.body, undefined);

	out = await generic.customRequestPreSend.call(
		fakeContext({
			customMethod: 'GET',
			customPath: 'https://groups.roblox.com/v2/groups/1/invitations',
		}),
		base(),
	);
	assert.equal(out.baseURL, 'https://groups.roblox.com');
	assert.equal(out.url, '/v2/groups/1/invitations');

	out = await generic.customRequestPreSend.call(
		fakeContext({ customMethod: 'GET', customPath: '//apis.roblox.com/x' }),
		base(),
	);
	assert.equal(out.url, '/apis.roblox.com/x');

	await assert.rejects(
		generic.customRequestPreSend.call(
			fakeContext({ customMethod: 'GET', customPath: 'https://roblox.com.evil.example/x' }),
			base(),
		),
		/only calls/,
	);

	await assert.rejects(
		generic.customRequestPreSend.call(
			fakeContext({ customMethod: 'GET', customPath: 'https://evil.example.com/x' }),
			base(),
		),
		/only calls https:\/\/\*\.roblox\.com/,
	);
	await assert.rejects(
		generic.customRequestPreSend.call(
			fakeContext({ customMethod: 'GET', customPath: '/x', customQueryJson: '[1]' }),
			base(),
		),
		/JSON object/,
	);

	// JSON object fields are validated in preSend, where the error reaches the user
	const preSendOf = (resource, operation) =>
		operationsFor(resource)[operation].routing.send.preSend[0];
	await assert.rejects(
		preSendOf('matchmaking', 'create_player_attribute').call(
			fakeContext({ mmAttributeJson: '[1]' }),
			base(),
		),
		/Additional Fields \(JSON\) must be a JSON object/,
	);
	await assert.rejects(
		preSendOf('advertising', 'create_campaign').call(
			fakeContext({ adAdditionalJson: '{bad' }),
			base(),
		),
		/must be valid JSON/,
	);
	await assert.rejects(
		preSendOf('creatorStoreProduct', 'search_creator_store').call(
			fakeContext({ creator_store_search_options: { additionalJson: '"x"' } }),
			base(),
		),
		/must be a JSON object/,
	);
	await preSendOf('analytics', 'create_custom_dashboard').call(
		fakeContext({ dashboardDocumentJson: { pages: [] } }),
		base(),
	);
	await preSendOf('place', 'update_instance').call(fakeContext({ instanceBodyJson: '{}' }), base());

	console.log('December 2026 Open Cloud endpoint tests passed');
})().catch((error) => {
	console.error(error);
	process.exit(1);
});
