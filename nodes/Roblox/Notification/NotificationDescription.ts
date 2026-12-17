import type { INodeProperties } from 'n8n-workflow';

const notificationBody = `={{ ((parametersValue) => {
	const parameters =
		parametersValue === "" || parametersValue === undefined
			? {}
			: typeof parametersValue === "string"
				? JSON.parse(parametersValue)
				: parametersValue;

	if (parameters === null || Array.isArray(parameters) || typeof parameters !== "object") {
		throw new Error("notificationParametersJson must be a JSON object");
	}

	return {
		source: {
			universe: "universes/" + $parameter["universeId"],
		},
		payload: {
			type: "MOMENT",
			messageId: $parameter["notificationMessageId"],
			...(Object.keys(parameters).length > 0 ? { parameters } : {}),
			...($parameter["notificationLaunchData"]
				? { joinExperience: { launchData: $parameter["notificationLaunchData"] } }
				: {}),
			...($parameter["notificationAnalyticsCategory"]
				? { analyticsData: { category: $parameter["notificationAnalyticsCategory"] } }
				: {}),
		},
	};
})($parameter["notificationParametersJson"]) }}`;

export const notificationOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['notification'],
			},
		},
		options: [
			{
				name: 'Cancel Scheduled Notification',
				value: 'cancel_scheduled_notification',
				description: 'Cancel a scheduled experience notification that has not been sent yet',
				action: 'Cancel scheduled notification',
				routing: {
					request: {
						method: 'POST',
						url: '=/cloud/v2/notifications/{{ $parameter["notificationId"] }}:cancel',
					},
				},
			},
			{
				name: 'Create User Notification',
				value: 'create_user_notification',
				description: 'Create a notification for a Roblox user',
				action: 'Create user notification',
				routing: {
					request: {
						method: 'POST',
						url: '=/cloud/v2/users/{{ $parameter["userId"] }}/notifications',
						body: notificationBody,
					},
				},
			},
			{
				name: 'Get Notification Opt-In',
				value: 'get_notification_opt_in',
				description: 'Check whether a user is opted in to notifications from a universe',
				action: 'Get notification opt in',
				routing: {
					request: {
						method: 'GET',
						url: '/cloud/v2/notification-opt-in',
						qs: {
							user: '={{ "users/" + $parameter["userId"] }}',
							universe: '={{ "universes/" + $parameter["universeId"] }}',
						},
					},
				},
			},
			{
				name: 'List Scheduled Notifications',
				value: 'list_scheduled_notifications',
				description: 'List scheduled experience notifications for a user in a universe',
				action: 'List scheduled notifications',
				routing: {
					request: {
						method: 'GET',
						url: '/cloud/v2/notifications',
						qs: {
							filter:
								'={{ \'universe == "universes/\' + $parameter["universeId"] + \'" && user == "users/\' + $parameter["userId"] + \'" && state == \' + $parameter["notificationState"] }}',
							pageSize: '={{ $parameter["notification_list_query"].pageSize }}',
							pageToken: '={{ $parameter["notification_list_query"].pageToken }}',
						},
					},
				},
			},
		],
		default: 'create_user_notification',
	},
];

export const notificationFields: INodeProperties[] = [
	{
		displayName: 'User ID',
		name: 'userId',
		type: 'string',
		default: '',
		required: true,
		description: 'The Roblox user ID that will receive the notification',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: [
					'create_user_notification',
					'get_notification_opt_in',
					'list_scheduled_notifications',
				],
			},
		},
	},
	{
		displayName: 'Universe ID',
		name: 'universeId',
		type: 'string',
		default: '',
		required: true,
		description: 'The source Roblox universe ID',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: [
					'create_user_notification',
					'get_notification_opt_in',
					'list_scheduled_notifications',
				],
			},
		},
	},
	{
		displayName: 'Notification Message ID',
		name: 'notificationMessageId',
		type: 'string',
		default: '',
		required: true,
		description: 'The Creator Dashboard notification-string asset ID',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['create_user_notification'],
			},
		},
	},
	{
		displayName: 'Notification Parameters',
		name: 'notificationParametersJson',
		type: 'json',
		default: '{}',
		description: 'Optional notification parameter values using stringValue or int64Value objects',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['create_user_notification'],
			},
		},
	},
	{
		displayName: 'Launch Data',
		name: 'notificationLaunchData',
		type: 'string',
		default: '',
		description: 'Optional launch data for the joined experience (maximum 200 bytes)',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['create_user_notification'],
			},
		},
	},
	{
		displayName: 'Analytics Category',
		name: 'notificationAnalyticsCategory',
		type: 'string',
		default: '',
		description: 'Optional category used to group notification analytics',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['create_user_notification'],
			},
		},
	},
	{
		displayName: 'Notification ID',
		name: 'notificationId',
		type: 'string',
		default: '',
		required: true,
		description: 'The scheduled notification ID',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['cancel_scheduled_notification'],
			},
		},
	},
	{
		displayName: 'State',
		name: 'notificationState',
		type: 'string',
		default: 'Scheduled',
		required: true,
		description: 'The notification state to list',
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['list_scheduled_notifications'],
			},
		},
	},
	{
		displayName: 'Query Options',
		name: 'notification_list_query',
		type: 'collection',
		default: {},
		displayOptions: {
			show: {
				resource: ['notification'],
				operation: ['list_scheduled_notifications'],
			},
		},
		options: [
			{
				displayName: 'Page Size',
				name: 'pageSize',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 10,
				description: 'Maximum number of notifications to return',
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
