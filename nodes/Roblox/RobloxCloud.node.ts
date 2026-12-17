import { INodeType, INodeTypeDescription, NodeConnectionType } from 'n8n-workflow';

import { groupOperations, groupFields } from './Group/GroupDescription';
import { userOperations, userFields } from './User/UserDescription';
import { universeOperations, universeFields } from './Universe/UniverseDescription';
import { placeOperations, placeFields } from './Place/PlaceDescription';
import { engineOperations, engineFields } from './Engine/EngineDescription';
import { configOperations, configFields } from './Config/ConfigDescription';
import { teamCreateOperations, teamCreateFields } from './TeamCreate/TeamCreateDescription';
import { storageOperations, storageFields } from './Storage/StorageDescription';
import {
	luauExecutionOperations,
	luauExecutionFields,
} from './LuauExecution/LuauExecutionDescription';
import { notificationOperations, notificationFields } from './Notification/NotificationDescription';
import { analyticsOperations, analyticsFields } from './Analytics/AnalyticsDescription';
import { assetOperations, assetFields } from './Asset/AssetDescription';
import {
	developerProductOperations,
	gamePassOperations,
	monetizationFields,
} from './Monetization/MonetizationDescription';
import { secretOperations, secretFields } from './Secret/SecretDescription';
import {
	serverManagementOperations,
	serverManagementFields,
} from './ServerManagement/ServerManagementDescription';
import { advertisingOperations, advertisingFields } from './Advertising/AdvertisingDescription';
import { creatorStoreOperations, creatorStoreFields } from './CreatorStore/CreatorStoreDescription';
import {
	customRequestOperations,
	customRequestFields,
} from './CustomRequest/CustomRequestDescription';
import { matchmakingOperations, matchmakingFields } from './Matchmaking/MatchmakingDescription';
export class RobloxCloud implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Roblox Cloud',
		name: 'robloxCloud',
		icon: 'file:roblox.svg',
		group: ['transform'],
		usableAsTool: true,
		version: 1.5,
		subtitle: '={{ $parameter["operation"] + ": " + $parameter["resource"] }}',
		description:
			'Access Roblox Open Cloud APIs for groups, users, universes, places, assets, storage, and more',
		defaults: {
			name: 'Roblox Cloud',
		},
		inputs: [NodeConnectionType.Main],
		outputs: [NodeConnectionType.Main],
		requestDefaults: {
			baseURL: 'https://apis.roblox.com',
			headers: {
				'Content-Type': 'application/json',
				Accept: 'application/json',
			},
		},
		credentials: [
			{
				name: 'robloxCloudApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Advertising',
						value: 'advertising',
					},
					{
						name: 'Analytics',
						value: 'analytics',
					},
					{
						name: 'Asset',
						value: 'asset',
					},
					{
						name: 'Config',
						value: 'config',
					},
					{
						name: 'Creator Store',
						value: 'creatorStoreProduct',
					},
					{
						name: 'Custom API Request',
						value: 'customRequest',
					},
					{
						name: 'Developer Product',
						value: 'developerProduct',
					},
					{
						name: 'Engine',
						value: 'engine',
					},
					{
						name: 'Game Pass',
						value: 'gamePass',
					},
					{
						name: 'Group',
						value: 'group',
					},
					{
						name: 'Luau Execution',
						value: 'luauExecution',
					},
					{
						name: 'Matchmaking',
						value: 'matchmaking',
					},
					{
						name: 'Notification',
						value: 'notification',
					},
					{
						name: 'Place',
						value: 'place',
					},
					{
						name: 'Secret',
						value: 'secret',
					},
					{
						name: 'Server Management',
						value: 'serverManagement',
					},
					{
						name: 'Storage',
						value: 'storage',
					},
					{
						name: 'Team Create',
						value: 'teamCreate',
					},
					{
						name: 'Universe',
						value: 'universe',
					},
					{
						name: 'User',
						value: 'user',
					},
				],
				default: 'group',
			},
			...advertisingOperations,
			...advertisingFields,

			...creatorStoreOperations,
			...creatorStoreFields,

			...customRequestOperations,
			...customRequestFields,

			...analyticsOperations,
			...analyticsFields,

			...assetOperations,
			...assetFields,

			...developerProductOperations,
			...gamePassOperations,
			...monetizationFields,

			...secretOperations,
			...secretFields,

			...serverManagementOperations,
			...serverManagementFields,

			...configOperations,
			...configFields,

			...teamCreateOperations,
			...teamCreateFields,

			...storageOperations,
			...storageFields,

			...engineOperations,
			...engineFields,

			...groupOperations,
			...groupFields,

			...luauExecutionOperations,
			...luauExecutionFields,

			...matchmakingOperations,
			...matchmakingFields,

			...notificationOperations,
			...notificationFields,

			...userOperations,
			...userFields,

			...universeOperations,
			...universeFields,

			...placeOperations,
			...placeFields,
		],
	};
}
