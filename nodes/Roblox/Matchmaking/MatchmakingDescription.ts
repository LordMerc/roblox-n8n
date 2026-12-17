import type { INodeProperties } from 'n8n-workflow';
import { jsonObjectPreSend } from '../GenericFunctions';

const mmUrl = '/matchmaking-api/v1/matchmaking';
const configUrl = `=${mmUrl}/scoring-configuration/{{ $parameter["scoringConfigurationId"] }}`;

const jsonObject = (parameter: string) => `(() => {
	const raw = $parameter["${parameter}"];
	const parsed = raw === undefined || raw === "" ? {} : typeof raw === "string" ? JSON.parse(raw) : raw;
	if (parsed === null || Array.isArray(parsed) || typeof parsed !== "object") {
		throw new Error("JSON fields must be JSON objects");
	}
	return parsed;
})()`;

// Builds a MatchmakingAttributeValue such as { type: "Number", numericValue: 5 }.
const attributeValue = `(() => {
	const type = $parameter["mmDataType"];
	const raw = $parameter["mmDefaultValue"];
	if (type === "Bool") return { type, boolValue: String(raw).toLowerCase() === "true" };
	if (type === "Number") return { type, numericValue: Number(raw) };
	return { type, stringValue: String(raw) };
})()`;

const hasDefault =
	'$parameter["mmDefaultValue"] !== undefined && $parameter["mmDefaultValue"] !== ""';

const signalBody = `={{ {
	scoringConfigurationId: $parameter["scoringConfigurationId"],
	signalConfiguration: {
		name: $parameter["mmSignalName"],
		weight: $parameter["mmSignalWeight"],
		customSignalType: $parameter["mmSignalType"],
		...${jsonObject('mmSignalJson')},
	},
} }}`;

// Update sends only the fields the user set, so a weight change does not overwrite the settings.
const signalUpdateBody = `={{ (() => {
	const fields = $parameter["mm_signal_update_fields"] || {};
	return {
		scoringConfigurationId: $parameter["scoringConfigurationId"],
		signalConfiguration: {
			name: $parameter["mmSignalName"],
			...(fields.weight !== undefined ? { weight: fields.weight } : {}),
			...(fields.customSignalType ? { customSignalType: fields.customSignalType } : {}),
			...${jsonObject('mmSignalJson')},
		},
	};
})() }}`;

const weightsBody = (create: boolean) => `={{ {
	${create ? 'universeId: Number($parameter["universeId"]), template: $parameter["mmTemplate"],' : 'scoringConfigurationId: $parameter["scoringConfigurationId"],'}
	...($parameter["mmName"] ? { name: $parameter["mmName"] } : {}),
	...${jsonObject('mmWeightsJson')},
} }}`;

const validateJson = jsonObjectPreSend([
	{ name: 'mmWeightsJson', label: 'Weights (JSON)' },
	{ name: 'mmAttributeJson', label: 'Additional Fields (JSON)' },
	{ name: 'mmSignalJson', label: 'Signal Settings (JSON)' },
]);

const op = (
	name: string,
	value: string,
	description: string,
	method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
	url: string,
	extra: Record<string, unknown> = {},
) => ({
	name: `${name} (Beta)`,
	value,
	description,
	action: name.charAt(0) + name.slice(1).toLowerCase(),
	routing: {
		request: {
			method,
			url,
			...extra,
		},
		...(extra.body ? { send: { preSend: [validateJson] } } : {}),
	},
});

export const matchmakingOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['matchmaking'],
			},
		},
		options: [
			op(
				'Create Custom Signal',
				'create_custom_signal',
				'Add a custom signal to a scoring configuration',
				'POST',
				`${configUrl}/signals`,
				{ body: signalBody },
			),
			op(
				'Create Player Attribute',
				'create_player_attribute',
				'Define a player attribute, such as a skill rating read from a data store',
				'POST',
				`${mmUrl}/player-attribute`,
				{
					body: `={{ {
	universeId: Number($parameter["universeId"]),
	name: $parameter["mmName"],
	dataType: $parameter["mmDataType"],
	...(${hasDefault} ? { defaultValue: ${attributeValue} } : {}),
	...${jsonObject('mmAttributeJson')},
} }}`,
				},
			),
			op(
				'Create Scoring Configuration',
				'create_scoring_configuration',
				'Create a matchmaking scoring configuration with signal weights',
				'POST',
				`${mmUrl}/scoring-configuration`,
				{ body: weightsBody(true) },
			),
			op(
				'Create Server Attribute',
				'create_server_attribute',
				'Define a server attribute that custom signals can compare against',
				'POST',
				`${mmUrl}/server-attribute`,
				{
					body: `={{ {
	universeId: Number($parameter["universeId"]),
	name: $parameter["mmName"],
	dataType: $parameter["mmDataType"],
	...(${hasDefault} ? { defaultValue: { sourceCase: "Constant", constant: ${attributeValue} } } : {}),
	...${jsonObject('mmAttributeJson')},
} }}`,
				},
			),
			op(
				'Delete Custom Signal',
				'delete_custom_signal',
				'Remove a custom signal from a scoring configuration',
				'DELETE',
				`${configUrl}/signals/{{ $parameter["mmSignalName"] }}`,
			),
			op(
				'Delete Player Attribute',
				'delete_player_attribute',
				'Delete a player attribute definition',
				'DELETE',
				`=${mmUrl}/player-attribute/{{ $parameter["mmAttributeId"] }}`,
			),
			op(
				'Delete Scoring Configuration',
				'delete_scoring_configuration',
				'Delete a scoring configuration',
				'DELETE',
				configUrl,
			),
			op(
				'Delete Server Attribute',
				'delete_server_attribute',
				'Delete a server attribute definition',
				'DELETE',
				`=${mmUrl}/server-attribute/{{ $parameter["mmAttributeId"] }}`,
			),
			op(
				'Generate Mock Servers',
				'generate_mock_servers',
				'Generate mock servers with random signal values to test a scoring configuration',
				'GET',
				`${mmUrl}/scoring-configuration/generate-mock-servers`,
				{
					qs: {
						count: '={{ $parameter["mm_mock_options"].count }}',
						capacity: '={{ $parameter["mm_mock_options"].capacity }}',
						playerAge: '={{ $parameter["mm_mock_options"].playerAge }}',
						playerPlayHistory: '={{ $parameter["mm_mock_options"].playerPlayHistory }}',
						isPlayerVoiceChatEnabled:
							'={{ $parameter["mm_mock_options"].isPlayerVoiceChatEnabled }}',
					},
				},
			),
			op(
				'Get Default Weights',
				'get_default_weights',
				'Get the default weights for the built-in matchmaking signals',
				'GET',
				`${mmUrl}/scoring-configuration/default-weights`,
			),
			op(
				'Get Feature Flags',
				'get_feature_flags',
				'Get the customized matchmaking feature flags for a universe',
				'GET',
				`=${mmUrl}/universe/{{ $parameter["universeId"] }}/feature-flags`,
			),
			op(
				'Get Scoring Configuration',
				'get_scoring_configuration',
				'Get a scoring configuration',
				'GET',
				configUrl,
			),
			op(
				'List Configured Places',
				'list_configured_places',
				'List the places in a universe that use a scoring configuration',
				'GET',
				`=${mmUrl}/scoring-configurations/{{ $parameter["universeId"] }}/places`,
			),
			op(
				'List Player Attributes',
				'list_player_attributes',
				'List the player attribute definitions of a universe',
				'GET',
				`=${mmUrl}/player-attributes/{{ $parameter["universeId"] }}`,
			),
			op(
				'List Scoring Configurations',
				'list_scoring_configurations',
				'List the scoring configurations of a universe',
				'GET',
				`=${mmUrl}/scoring-configurations/{{ $parameter["universeId"] }}`,
			),
			op(
				'List Server Attributes',
				'list_server_attributes',
				'List the server attribute definitions of a universe',
				'GET',
				`=${mmUrl}/server-attributes/{{ $parameter["universeId"] }}`,
			),
			op(
				'Remove Place Scoring Configuration',
				'remove_place_scoring_configuration',
				'Stop a place from using a custom scoring configuration',
				'DELETE',
				`=${mmUrl}/scoring-configuration/place/{{ $parameter["placeId"] }}`,
			),
			op(
				'Set Place Scoring Configuration',
				'set_place_scoring_configuration',
				'Make a place use a scoring configuration',
				'POST',
				`${mmUrl}/scoring-configuration/place`,
				{
					body: `={{ {
	placeId: Number($parameter["placeId"]),
	scoringConfigurationId: $parameter["scoringConfigurationId"],
} }}`,
				},
			),
			op(
				'Update Custom Signal',
				'update_custom_signal',
				'Change the weight or settings of a custom signal',
				'PATCH',
				`${configUrl}/signals/{{ $parameter["mmSignalName"] }}`,
				{ body: signalUpdateBody },
			),
			op(
				'Update Player Attribute',
				'update_player_attribute',
				'Change the default value or data store location of a player attribute',
				'PATCH',
				`=${mmUrl}/player-attribute/{{ $parameter["mmAttributeId"] }}`,
				{
					body: `={{ {
	attributeId: $parameter["mmAttributeId"],
	...(${hasDefault} ? { defaultValue: ${attributeValue} } : {}),
	...${jsonObject('mmAttributeJson')},
} }}`,
				},
			),
			op(
				'Update Scoring Configuration',
				'update_scoring_configuration',
				'Rename a scoring configuration or change its signal weights',
				'PATCH',
				configUrl,
				{ body: weightsBody(false) },
			),
			op(
				'Update Server Attribute',
				'update_server_attribute',
				'Change the default value of a server attribute',
				'PATCH',
				`=${mmUrl}/server-attribute/{{ $parameter["mmAttributeId"] }}`,
				{
					body: `={{ {
	attributeId: $parameter["mmAttributeId"],
	...(${hasDefault} ? { defaultValue: { sourceCase: "Constant", constant: ${attributeValue} } } : {}),
	...${jsonObject('mmAttributeJson')},
} }}`,
				},
			),
		],
		// eslint-disable-next-line n8n-nodes-base/node-param-default-wrong-for-options
		default: 'list_scoring_configurations',
	},
];

const show = (operation: string[]) => ({
	show: {
		resource: ['matchmaking'],
		operation,
	},
});

const signalOps = ['create_custom_signal', 'delete_custom_signal', 'update_custom_signal'];
const attributeCreateOps = ['create_player_attribute', 'create_server_attribute'];
const attributeUpdateOps = ['update_player_attribute', 'update_server_attribute'];

export const matchmakingFields: INodeProperties[] = [
	{
		displayName: 'Universe ID',
		name: 'universeId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show([
			...attributeCreateOps,
			'create_scoring_configuration',
			'get_feature_flags',
			'list_configured_places',
			'list_player_attributes',
			'list_scoring_configurations',
			'list_server_attributes',
		]),
	},
	{
		displayName: 'Place ID',
		name: 'placeId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show(['remove_place_scoring_configuration', 'set_place_scoring_configuration']),
	},
	{
		displayName: 'Scoring Configuration ID',
		name: 'scoringConfigurationId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show([
			...signalOps,
			'delete_scoring_configuration',
			'get_scoring_configuration',
			'set_place_scoring_configuration',
			'update_scoring_configuration',
		]),
	},
	{
		displayName: 'Attribute ID',
		name: 'mmAttributeId',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show([
			...attributeUpdateOps,
			'delete_player_attribute',
			'delete_server_attribute',
		]),
	},
	{
		displayName: 'Name',
		name: 'mmName',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show([...attributeCreateOps, 'create_scoring_configuration']),
	},
	{
		displayName: 'Name',
		name: 'mmName',
		type: 'string',
		default: '',
		description: 'New name. Leave empty to keep the current name.',
		displayOptions: show(['update_scoring_configuration']),
	},
	{
		displayName: 'Template',
		name: 'mmTemplate',
		type: 'options',
		options: [
			{ name: 'Start From Default Weights', value: 'UseDefault' },
			{ name: 'None', value: 'NotApplicable' },
		],
		default: 'UseDefault',
		displayOptions: show(['create_scoring_configuration']),
	},
	{
		displayName: 'Weights (JSON)',
		name: 'mmWeightsJson',
		type: 'json',
		default: '{\n  "matchmakingSignalWeights": {},\n  "customSignalWeights": {}\n}',
		description:
			'Signal weights, for example {"matchmakingSignalWeights": {"Latency": 0.5}, "customSignalWeights": {"Skill": 1}}',
		displayOptions: show(['create_scoring_configuration']),
	},
	{
		displayName: 'Weights (JSON)',
		name: 'mmWeightsJson',
		type: 'json',
		default: '{}',
		description:
			'Weights to change, for example {"matchmakingSignalWeights": {"Latency": 0.5}}. Leave as {} to keep the current weights.',
		displayOptions: show(['update_scoring_configuration']),
	},
	{
		displayName: 'Data Type',
		name: 'mmDataType',
		type: 'options',
		options: [
			{ name: 'Bool', value: 'Bool' },
			{ name: 'Number', value: 'Number' },
			{ name: 'String', value: 'String' },
		],
		default: 'Number',
		description: 'The type of the attribute value. For updates, the type of the default value.',
		displayOptions: show([...attributeCreateOps, ...attributeUpdateOps]),
	},
	{
		displayName: 'Default Value',
		name: 'mmDefaultValue',
		type: 'string',
		default: '',
		description: 'Value used when none is found. Leave empty to not set one.',
		displayOptions: show([...attributeCreateOps, ...attributeUpdateOps]),
	},
	{
		displayName: 'Additional Fields (JSON)',
		name: 'mmAttributeJson',
		type: 'json',
		default: '{}',
		description:
			'Extra fields merged into the request, such as attributeValueLocation for player attributes or a playerAttributeReference default for server attributes',
		displayOptions: show([...attributeCreateOps, ...attributeUpdateOps]),
	},
	{
		displayName: 'Signal Name',
		name: 'mmSignalName',
		type: 'string',
		default: '',
		required: true,
		displayOptions: show(signalOps),
	},
	{
		displayName: 'Signal Type',
		name: 'mmSignalType',
		type: 'options',
		options: [
			{ name: 'Player Categorical', value: 'PlayerCategorical' },
			{ name: 'Player Numerical', value: 'PlayerNumerical' },
			{ name: 'Server Categorical', value: 'ServerCategorical' },
			{ name: 'Server Numerical', value: 'ServerNumerical' },
		],
		default: 'PlayerNumerical',
		displayOptions: show(['create_custom_signal']),
	},
	{
		displayName: 'Weight',
		name: 'mmSignalWeight',
		type: 'number',
		typeOptions: { numberPrecision: 2 },
		default: 1,
		displayOptions: show(['create_custom_signal']),
	},
	{
		displayName: 'Update Fields',
		name: 'mm_signal_update_fields',
		type: 'collection',
		default: {},
		placeholder: 'Add Field',
		displayOptions: show(['update_custom_signal']),
		options: [
			{
				displayName: 'Signal Type',
				name: 'customSignalType',
				type: 'options',
				options: [
					{ name: 'Player Categorical', value: 'PlayerCategorical' },
					{ name: 'Player Numerical', value: 'PlayerNumerical' },
					{ name: 'Server Categorical', value: 'ServerCategorical' },
					{ name: 'Server Numerical', value: 'ServerNumerical' },
				],
				default: 'PlayerNumerical',
			},
			{
				displayName: 'Weight',
				name: 'weight',
				type: 'number',
				typeOptions: { numberPrecision: 2 },
				default: 1,
			},
		],
	},
	{
		displayName: 'Signal Settings (JSON)',
		name: 'mmSignalJson',
		type: 'json',
		default: '{}',
		description:
			'Type-specific settings merged into signalConfiguration, for example {"playerNumericalSignalConfiguration": {"playerAttribute": {...}, "maxRelevantDifference": 100}}. On update, leave as {} to keep the current settings.',
		displayOptions: show(['create_custom_signal', 'update_custom_signal']),
	},
	{
		displayName: 'Options',
		name: 'mm_mock_options',
		type: 'collection',
		default: {},
		placeholder: 'Add Option',
		displayOptions: show(['generate_mock_servers']),
		options: [
			{
				displayName: 'Capacity',
				name: 'capacity',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 1000 },
				default: 10,
				description: 'Capacity of each mock server',
			},
			{
				displayName: 'Count',
				name: 'count',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 100 },
				default: 10,
				description: 'Number of mock servers to generate',
			},
			{
				displayName: 'Player Age',
				name: 'playerAge',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 18,
				description: "The joining player's age",
			},
			{
				displayName: 'Player Play History',
				name: 'playerPlayHistory',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
				description: "The joining player's play history",
			},
			{
				displayName: 'Player Voice Chat Enabled',
				name: 'isPlayerVoiceChatEnabled',
				type: 'boolean',
				default: false,
				description: 'Whether the joining player has voice chat enabled',
			},
		],
	},
];
