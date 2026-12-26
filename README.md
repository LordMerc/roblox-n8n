![Banner image](https://user-images.githubusercontent.com/10284570/173569848-c624317f-42b1-45a6-ab09-f0ea3c247648.png)

# n8n-nodes-roblox

[![npm version](https://img.shields.io/npm/v/n8n-nodes-roblox)](https://www.npmjs.com/package/n8n-nodes-roblox)
[![Total npm downloads](https://img.shields.io/npm/dt/n8n-nodes-roblox?label=total%20downloads)](https://www.npmjs.com/package/n8n-nodes-roblox)
[![Monthly npm downloads](https://img.shields.io/npm/dm/n8n-nodes-roblox?label=downloads)](https://www.npmjs.com/package/n8n-nodes-roblox)
[![License](https://img.shields.io/npm/l/n8n-nodes-roblox)](https://github.com/LordMerc/roblox-n8n/blob/master/LICENSE.md)

This project provides custom community nodes for [n8n](https://n8n.io) that integrate with the [Roblox Open Cloud API](https://create.roblox.com/docs/cloud). It allows you to connect your Roblox experience with automated workflows in n8n — including data access, place publishing, messaging, and more.

[Install](#installation) · [Quick start](#quick-start) · [npm](https://www.npmjs.com/package/n8n-nodes-roblox) · [Releases](https://github.com/LordMerc/roblox-n8n/releases) · [Roblox DevForum thread](https://devforum.roblox.com/t/105k-downloads-roblox-for-n8n-automation/3677680)

## Installation

You need a self-hosted n8n instance and an Owner or Admin account on it.

1. In n8n, go to **Instance settings > Community nodes** and select **Install**.
2. Enter `n8n-nodes-roblox` as the npm package name.
3. Accept the community node risk notice, then select **Install**.

The n8n docs cover [other ways to install community nodes](https://docs.n8n.io/integrations/community-nodes/installation/).

This adds three nodes: **Roblox Cloud**, **Roblox Cloud Trigger**, and **Roblox Legacy**.

## Quick start

This example sends a message from n8n to your live game servers.

1. Create an API key in the [Roblox Creator Dashboard](https://create.roblox.com/dashboard/credentials). Give it access to your experience with the `universe-messaging-service:publish` scope. Only add the scopes that your workflow needs.
2. In n8n, create a **Roblox Cloud API** credential and paste the key into **API Token**.
3. Add a **Roblox Cloud** node, set **Resource** to `Universe` and **Operation** to `Publish Universe Message`.
4. Enter your universe ID, a topic such as `Announcements`, and your message.
5. In your game, listen for the topic in a server script:

   ```lua
   local MessagingService = game:GetService("MessagingService")

   MessagingService:SubscribeAsync("Announcements", function(message)
   	print(message.Data)
   end)
   ```

6. Run the workflow while a live server is running.

To start a workflow from Roblox instead, use **Roblox Cloud Trigger**. It polls for new group audit log entries or group join requests.

## Features

- Community node package for n8n
- Built-in authentication with Open Cloud API keys
- Modular support for Roblox API endpoints
- Example nodes for querying and automating Roblox experiences
- Configs Open Cloud support for reading, staging, publishing, and restoring experience configs
- User subscription lookup support for subscription products
- Team Create Open Cloud support for settings, active sessions, team test shutdowns, and membership removal
- Storage Open Cloud support for data stores, memory store queues, memory store sorted maps, memory store flush operations, and ordered data stores
- Luau Execution Open Cloud support for creating tasks, polling task state, reading logs, and creating binary inputs
- Group Forum Open Cloud support for listing forum categories, posts, and comments
- Bans and Blocks Open Cloud support for universe-level and place-level user restrictions
- Assets Open Cloud support for uploading and updating assets from n8n binary data, versions, rollback, archive, and quotas (Beta)
- Place publishing from an `.rbxl` or `.rbxlx` binary file (Beta)
- Developer product and game pass management, including icon uploads (Beta)
- Server management for listing game servers, reading server logs, and forecasting and launching restarts (Beta)
- Analytics queries for metric time series and dimension values (Beta)
- Universe secrets management with built-in libsodium sealed-box encryption (Beta)
- User inventory lookups for ownership checks (Beta)
- Scheduled notification listing and cancelling, and notification opt-in checks
- Place data model instances: read, list children, and update properties such as script source (Beta)
- Text translation, Creator Store products, search, and saves, and batch asset permission grants (Beta)
- Sponsored ad campaigns, creatives, and billing accounts (Beta)
- Custom analytics dashboards (Beta)
- Matchmaking scoring configurations, custom signals, and player/server attributes (Beta)
- Group invitations, group universe payouts, 3D avatar/outfit/asset thumbnails, client session logs, and game server shutdown (Beta)
- A Custom API Request resource that calls any Open Cloud endpoint with your API key, including Experimental ones not yet built into the node

> ℹ️ Operations marked **(Beta)** in the node call Roblox endpoints that Roblox labels Beta. They work with API keys today, but Roblox may change them.

> ✅ Ideal for developers using Roblox + automation tools like n8n to build dashboards, pipelines, and custom tools.

## Current Nodes and Arguments

- `Roblox Cloud`
  - `Advertising` (Beta): operations `list_campaigns`, `get_campaign`, `create_campaign`, `update_campaign`, `batch_get_campaign_status`, `get_campaign_options`, `list_advertisable_universes`, `list_billing_accounts`, `get_billing_account`, `list_creatives`, `get_creative`, `update_creative`. Arguments: `adCampaignId`, `adCampaignIds`, `adBillingAccountId`, `adCreativeId`, create fields (`adCampaignName`, `adUniverseId`, `adObjective`, `adPaymentType`, `adBudgetType`, `adBudgetUsd` (converted to micro-USD), `adStartTime`, `adDurationInDays`, `adCreativeAssetIds`), `ad_campaign_update_fields`, `adAdditionalJson` (merged into the body, for `targeting`, `video`, `billingAccountId`), `ad_creative_update_fields`, `ad_options` (`groupId`, `universeId`, `objective`, `targetUniverseIds`, `endedAfter`, `isArchived`, `maxPageSize`, `pageToken`).
  - `Analytics` (Beta): custom dashboard operations `list_custom_dashboards`, `get_custom_dashboard`, `get_pinned_custom_dashboard`, `get_custom_dashboard_capabilities`, `create_custom_dashboard`, `publish_custom_dashboard`, `update_custom_dashboard_metadata`, `delete_custom_dashboard`, `validate_custom_dashboard_document` (arguments `dashboardId`, `dashboardName`, `dashboardDescription`, `dashboardDocumentJson`, `dashboardEtag`, `dashboard_metadata`, `dashboard_list_query`), plus query operations `query_metrics`, `query_dimension_values`, `get_metrics_operation`, `get_dimension_values_operation`. Arguments: `universeId`, `operationId`, `analyticsMetric`, `analyticsStartTime`, `analyticsEndTime` (times without an offset are treated as UTC), `analyticsGranularity`, `analyticsDimensions` (comma-separated), `analytics_options` (`breakdown`, `filterJson`, `limit`). Queries can return a long-running operation; poll it with the matching Get Operation call.
  - `Asset` (Beta): operations `create_asset`, `update_asset`, `get_asset`, `get_asset_operation`, `list_asset_versions`, `get_asset_version`, `rollback_asset_version`, `archive_asset`, `restore_asset`, `list_asset_quotas`, `grant_asset_permissions`, `get_asset_3d_thumbnail`. Arguments: `assetId`, `assetVersionNumber`, `operationId`, `userId`, `assetType` (`Animation`, `Audio`, `Decal`, `Image`, `Mesh`, `Model`, `Video`), `assetDisplayName`, `assetDescription`, `assetCreatorType`, `assetCreatorId`, `assetCreateOptions` (`assetPrivacy`, `expectedPrice`), `assetUpdateJson` (metadata; the update mask is built from its keys), `assetUpdateContent`, `binaryPropertyName`, `assetContentType`, `assetReadMask`, `asset_versions_query` (`maxPageSize`, `pageToken`), `asset_quota_query` (`filter`, `maxPageSize`, `pageToken`), `permissionAssetIds`, `permissionSubjectType`, `permissionSubjectId`, `permissionAction`, `permissionGrantToDependencies`, `assetUseGltf`. Create and Update return an operation; poll it with `get_asset_operation`.
  - `Config`: operations `get_config_values`, `get_config_full`, `get_config_draft`, `update_config_draft`, `reset_config_draft`, `overwrite_config_draft`, `publish_config_draft`, `list_config_revisions`, `restore_config_revision`. Arguments: `universeId`, `repository`, `entriesJson`, `previousDraftHash`, `draftHash`, `publishMessage`, `deploymentStrategy`, `revisionId`, `config_revision_filters` (`endTime`, `maxPageSize`, `searchKey`, `skip`, `sortKey`, `sortOrder`, `startTime`).
  - `Creator Store` (Beta): operations `create_creator_store_product`, `get_creator_store_product`, `update_creator_store_product`, `get_creator_store_asset`, `search_creator_store`, `list_saves`, `create_save`, `delete_save`, `bulk_delete_saves`. Arguments: `creatorStoreProductId` (asset ID), `creatorStoreAssetType`, `creatorStorePriceUsd`, `creatorStorePublished`, `creator_store_update_fields` (`priceUsd`, `published`), `creatorStoreCategory`, `creatorStoreQuery`, `creatorStoreSaveIds`, `creator_store_search_options`, `creator_store_saves_query`.
  - `Custom API Request`: operation `send_request`. Arguments: `customMethod`, `customPath` (a path on apis.roblox.com, or a full `https://*.roblox.com` URL for endpoints on other Roblox hosts), `customQueryJson`, `customSendBody`, `customBodyJson`. Use it for any endpoint in the Open Cloud reference that the node does not have a built-in operation for yet. Your API key needs the scopes that endpoint lists.
  - `Developer Product` (Beta): operations `create_developer_product`, `get_developer_product`, `list_developer_products`, `update_developer_product`. Arguments: `universeId`, `productId`, `productName`, `productFields` (`name`, `description`, `price`, `isForSale`, `isRegionalPricingEnabled`, `isManagedPricingEnabled`, `storePageEnabled`), `productImageBinaryProperty`, `product_list_query` (`pageSize`, `pageToken`).
  - `Engine`: operation `get_operation`. Arguments: `operationPath`.
  - `Game Pass` (Beta): operations `create_game_pass`, `get_game_pass`, `list_game_passes`, `update_game_pass`. Arguments: `universeId`, `gamePassId`, `productName`, `productFields` (`name`, `description`, `price`, `isForSale`, `isRegionalPricingEnabled`, `isManagedPricingEnabled`), `productImageBinaryProperty`, `product_list_query` (`pageSize`, `pageToken`).
  - `Group`: operations `accept_join_request`, `assign_member_role`, `decline_join_request`, `get_audit_log`, `get_group`, `get_group_policies`, `get_join_requests`, `get_manageable_groups`, `get_memberships`, `get_pending_groups`, `get_role`, `get_roles`, `get_settings`, `list_forum_categories`, `list_forum_comments`, `list_forum_posts`, `unassign_member_role`, `update_description`, `update_member_role`, `update_notification_preference`, `update_settings`, and Beta `list_invitations`, `list_role_invitations`, `get_invitation`, `get_user_invitation`, `respond_to_invitation`, `revoke_invitation`, `get_universe_payouts` (these call groups.roblox.com). Arguments: `groupId`, `joinRequestId`, `membershipId`, `forumCategoryId`, `postId`, `userId`, `roleId`, `description`, `groupPolicyGroupIds`, `arguments_memberships` (`maxPageSize`, `pageToken`, `filter`), `group_join_requests_query` (`maxPageSize`, `pageToken`, `filter`), `group_roles_query` (`maxPageSize`, `pageToken`), `group_forum_categories_query` (`maxPageSize`, `pageToken`, `filter`), `group_forum_posts_query` (`maxPageSize`, `pageToken`, `filter`, `view`), `group_forum_comments_query` (`maxPageSize`, `pageToken`, `filter`), `group_audit_log_query` (`actionType`, `userId`, `limit`, `cursor`, `sortOrder`), `group_settings_update`, and `group_notification_preference`.
  - `Matchmaking` (Beta): scoring configuration operations (`list_scoring_configurations`, `get_scoring_configuration`, `create_scoring_configuration`, `update_scoring_configuration`, `delete_scoring_configuration`, `get_default_weights`, `generate_mock_servers`, `list_configured_places`, `set_place_scoring_configuration`, `remove_place_scoring_configuration`), custom signals (`create_custom_signal`, `update_custom_signal`, `delete_custom_signal`), attributes (`list_player_attributes`, `create_player_attribute`, `update_player_attribute`, `delete_player_attribute`, `list_server_attributes`, `create_server_attribute`, `update_server_attribute`, `delete_server_attribute`), and `get_feature_flags`. Arguments: `universeId`, `placeId`, `scoringConfigurationId`, `mmAttributeId`, `mmName`, `mmTemplate`, `mmWeightsJson`, `mmDataType`, `mmDefaultValue`, `mmAttributeJson`, `mmSignalName`, `mmSignalType`, `mmSignalWeight`, `mmSignalJson`, `mm_mock_options`.
  - `Luau Execution`: operations `create_session_task_binary_input`, `create_session_task`, `create_session_task_for_version`, `get_session_task`, `list_session_task_logs`. Arguments: `universeId`, `placeId`, `versionId`, `luauExecutionSessionId`, `taskId`, `binaryInputSize`, `script`, `timeout`, `binaryInput`, `enableBinaryOutput`, `luauExecutionTaskView`, `luau_execution_task_logs_query` (`maxPageSize`, `pageToken`, `view`).
  - `Notification`: operations `create_user_notification`, `list_scheduled_notifications`, `cancel_scheduled_notification`, `get_notification_opt_in`. Arguments: `notificationId`, `notificationState` (default `Scheduled`), `notification_list_query` (`pageSize`, `pageToken`), `userId` (destination user), `universeId` (source universe), `notificationMessageId` (Creator Dashboard notification-string asset ID), `notificationParametersJson` (optional JSON parameter values using `stringValue` or `int64Value` objects), `notificationLaunchData` (optional, maximum 200 bytes), and `notificationAnalyticsCategory` (optional analytics grouping category).
  - `Place`: operations `get_place`, `publish_place` (Beta), `update_place`, and Beta instance operations `get_instance`, `list_instance_children`, `update_instance`, `get_instance_operation` (Get Instance, List Instance Children, and Update Instance return long-running operations; poll them with `get_instance_operation`). Arguments: `instanceId` (`root` for the top of the data model), `instanceUpdateMask`, `instanceBodyJson`, `instance_list_query` (`maxPageSize`, `pageToken`), `operationId`, `universeId`, `placeId`, `placeVersionType` (`Published` or `Saved`), `binaryPropertyName` (files ending in `.rbxlx` are sent as XML, anything else as binary `.rbxl`), `place_update_mask` (`displayName`, `description`, `serverSize`).
  - `Secret` (Beta): operations `list_secrets`, `get_public_key`, `create_secret`, `update_secret`, `delete_secret`. Arguments: `universeId`, `secretId`, `secretContentMode` (`plaintext` encrypts for you with the universe public key; `encrypted` sends content you already sealed), `secretContent`, `secretKeyId` (only for pre-encrypted content), `secretDomain`, `secret_list_query` (`limit`, `cursor`).
  - `Server Management` (Beta): operations `list_game_servers`, `list_game_server_logs`, `list_client_session_logs`, `get_game_server_filter_options`, `list_restarts`, `forecast_restart`, `launch_restart`, `shutdown_game_server`. Arguments: `universeId`, `placeId`, `placeVersionNumber`, `jobId`, `clientSessionId`, `privateServerId`, `filterOptionsFilter`, `server_query` (`filter`, `maxPageSize`, `orderBy`, `pageToken`), `restart_options` (`bleedOffDurationMinutes`, `placesJson`, `attributesJson`).
  - `Storage`: operations include data store control (`list_data_stores`, `delete_data_store`, `undelete_data_store`, `snapshot_data_stores`), data store entries and scoped entries (`list`, `get`, `create`, `update`, `delete`, `increment`, `list revisions`), memory store queues (`create`, `read`, `discard`), memory store sorted maps (`list`, `get`, `create`, `update`, `delete`), memory store flush (`flush_memory_store`, `get_memory_store_flush_operation`), and ordered data store entries (`list`, `get`, `create`, `update`, `delete`, `increment`). Arguments: `universeId`, `dataStoreId`, `scopeId`, `entryId`, `queueId`, `sortedMapId`, `itemId`, `orderedDataStoreId`, `operationId`, `dataStoreEntryJson`, `incrementDataStoreEntryJson`, `memoryStoreQueueItemJson`, `discardMemoryStoreQueueItemsJson`, `memoryStoreSortedMapItemJson`, `orderedDataStoreEntryJson`, `incrementOrderedDataStoreEntryJson`, query/update collections for list, create, read, and update operations (`filter`, `maxPageSize`, `pageToken`, `showDeleted`, `id`, `allowMissing`, `allOrNothing`, `count`, `invisibilityWindow`, `orderBy`).
  - `Team Create`: operations `close_team_test_session`, `get_active_session_members`, `get_many_team_create_settings`, `get_team_create_settings`, `remove_team_create_membership`, `update_team_create_settings`. Arguments: `placeId`, `gameId`, `team_create_pagination` (`cursor`, `limit`), `universeId`, `isEnabled`, `userId`, `universeIds`.
  - `Universe`: operations `generate_speech_asset`, `get_place_user_restriction`, `get_universe`, `get_user_restriction_universe`, `get_user_restrictions_universe`, `list_place_user_restrictions`, `list_user_restriction_logs`, `publish_universe_message`, `restart_universe_servers`, `translate_text` (Beta), `update_universe`, `update_place_user_restriction`, `update_user_restriction_universe`. Arguments: `universeId`, `placeId`, `userRestrictionId`, `topic`, `message`, `user_restrictions_query` (`maxPageSize`, `pageToken`), `arguments_list_user_restriction_logs` (`filter`, `maxPageSize`, `pageToken`), `idempotencyKeyKey`, `idempotencyKeyFirstSent`, `universeUpdateMask` (required comma-separated writable fields), `universeUpdateJson` (required JSON object containing only writable fields), `userRestrictionUpdateMask`, `user_restriction_game_join_restriction` (`active`, `displayReason`, `duration`, `excludeAltAccounts`, `privateReason`, `startTime`), `speechText`, `speechStyleFields` (`pitch`, `speed`, `voiceId`).
  - `User`: operations `generate_thumbnail`, `get_thumbnail_operation`, `get_subscription`, `get_user`, `list_inventory_items` (Beta), `get_avatar_3d` (Beta), `get_outfit_3d` (Beta). Arguments: `userId`, `outfitId`, `operationId`, `universeId`, `subscriptionProductId`, `subscriptionId`, `view`, `arguments_thumbnail_generation` (`size`, `format`, `shape`), `inventory_items_query` (`filter`, `maxPageSize`, `pageToken`).
- `Roblox Legacy`
  - `Legacy Place`: operations `get_favorites_count`, `get_universe_products`. Arguments: `universeId`, `universeIds`.
  - `Legacy User`: operations `get_username_history`, `get_usernames_from_user_ids`. Arguments: `userId`, `arguments_username_history` (`limit`, `cursor`, `sortOrder`), `arguments_user_names_from_user_ids` (`userIds`, `excludeBannedUsers`).
- `Roblox Cloud Trigger`
  - Events: `Group Audit Log Entry`, `Group Join Request`. Arguments: `eventType`, `groupId`, audit-log filters `actionType`, `userId`, `limit`, and join-request page size `maxPageSize`.

## API Key Scopes

Each resource needs its own scopes on your Roblox API key. Open a section to see them.

<details>
<summary>Group</summary>

The Group resource uses the existing Roblox Cloud API key credential. Group Forum category, post, and comment list operations require `group-forum:read`. Join request reads require `group:read`; accepting and declining join requests, updating group memberships, assigning roles, and unassigning roles require `group:write`. Listing or getting roles can use `group:read` to include non-guest role permissions. Audit log, description, settings, group policy, manageable groups, and pending groups operations require `legacy-group:manage`; notification preference updates require `legacy-user:manage`. Roblox's current Groups reference does not list an additional API-key scope for Get Group or List Group Memberships. Cookie-only Group ban and unban endpoints are unsupported by this API-key node; it does not store or transmit a `.ROBLOSECURITY` cookie.

</details>

<details>
<summary>Configs</summary>

The Config resource uses the existing Roblox Cloud API key credential. Published config, full config, draft, and revision reads require the `universe:read` scope. Draft changes, draft reset, publish, and revision restore require the `universe:write` scope.

</details>

<details>
<summary>Notification</summary>

The Create User Notification operation uses the existing Roblox Cloud API key credential and requires the `user.user-notification:write` scope.

</details>

<details>
<summary>User Subscription</summary>

The Get Subscription user operation requires either `universe:write` or `universe.subscription-product.subscription:read`.

</details>

<details>
<summary>Universe</summary>

Update Universe uses the existing Roblox Cloud API key credential and requires the `universe:write` scope. Supply only writable fields in `universeUpdateJson` and list those fields in `universeUpdateMask`; after updating, re-read the universe to verify the mutation, as Roblox recommends.

</details>

<details>
<summary>Bans and Blocks</summary>

The universe and place user restriction operations use the existing Roblox Cloud API key credential. Listing and getting user restrictions, and listing user restriction logs, require `universe.user-restriction:read`. Updating universe-level or place-level user restrictions requires `universe.user-restriction:write`. Roblox also documents Group ban and blocked-keyword endpoints on the Bans and Blocks page, but they require legacy cookie authentication and are unsupported by the `RobloxCloudApi` API-key credential.

</details>

<details>
<summary>Team Create</summary>

The Team Create resource uses the existing Roblox Cloud API key credential and requires the `legacy-team-collaboration:manage` scope.

</details>

<details>
<summary>Storage</summary>

The Storage resource uses the existing Roblox Cloud API key credential. Standard data store control operations use `universe-datastores.control:list`, `universe-datastores.control:delete`, and `universe-datastores.control:snapshot`. Standard entry operations use `universe-datastores.objects:list`, `universe-datastores.objects:read`, `universe-datastores.objects:create`, `universe-datastores.objects:update`, `universe-datastores.objects:delete`, and `universe-datastores.versions:list`. Memory store queues use `memory-store.queue:add`, `memory-store.queue:dequeue`, and `memory-store.queue:discard`; memory store sorted maps use `memory-store.sorted-map:read` and `memory-store.sorted-map:write`; memory store flush uses `memory-store:flush`. Ordered data store reads require `universe.ordered-data-store.scope.entry:read`; ordered data store writes require `universe.ordered-data-store.scope.entry:write`.

</details>

<details>
<summary>Luau Execution</summary>

The Luau Execution resource uses the existing Roblox Cloud API key credential. Creating session tasks and binary inputs requires `universe.place.luau-execution-session:write`. Reading session tasks and logs requires `universe.place.luau-execution-session:read`; Roblox also allows those reads with `universe.place.luau-execution-session:write`.

</details>

<details>
<summary>Asset and Place Publishing</summary>

Asset reads (`get_asset`, versions, operations, quotas) require `asset:read`. Creating, updating, rolling back, archiving, and restoring assets require `asset:read` and `asset:write`. Uploads come from an n8n binary field, up to 20 MB per file. Publish Place requires `universe-places:write` and is limited by Roblox to 30 requests per minute per API key owner.

</details>

<details>
<summary>Developer Product and Game Pass</summary>

Developer product reads require `developer-product:read` and writes require `developer-product:write`. Game pass reads require `game-pass:read` and writes require `game-pass:write`. To attach an icon, put the image in an n8n binary field and enter its name in `productImageBinaryProperty`.

</details>

<details>
<summary>Server Management and Analytics</summary>

Listing game servers, reading server logs, getting filter options, listing restarts, and forecasting restarts require `universe:read`. Launching a restart requires `universe:write`. Analytics queries and their operations require `universe.analytics:read`.

</details>

<details>
<summary>Secrets</summary>

Listing secrets and getting the public key require `universe.secret:read`. Creating, updating, and deleting secrets require `universe.secret:write`. In plain-text mode the node fetches the universe public key and encrypts the content with a libsodium sealed box (using `tweetnacl` and `blakejs`) before sending it, so the plain value never leaves n8n unencrypted.

</details>

<details>
<summary>Inventory</summary>

List Inventory Items requires `user.inventory-item:read` unless the user has made their inventory public.

</details>

<details>
<summary>December 2026 Endpoint</summary>

Scheduled notification listing and opt-in checks require `user.user-notification:read`; cancelling requires `user.user-notification:write`. Place instance reads require `universe.place.instance:read` and updates require `universe.place.instance:write`. Translate Text requires `universe:write`. Grant Asset Permissions requires `asset-permissions:write`. Creator Store products need `creator-store-product:read` or `creator-store-product:write`; Creator Store search and asset details need `creator-store-product:read`; saves need `creator-store-save:read` or `creator-store-save:write`. Advertising reads need `ad.campaign:read` (`ad.billing:read` for billing accounts) and campaign or creative changes need `ad.campaign:write`. Custom dashboards need `universe.analytics.dashboard:read` or `universe.analytics.dashboard:write`. Matchmaking needs `universe.matchmaking-configuration:read` or `universe.matchmaking-configuration:write`. Group invitations need `group:read` or `group:write`, and universe payouts need `group.payout:read`. 3D thumbnails need `thumbnail:read`. Client session logs need `universe:read` and Shut Down Game Server needs `universe:write`.

</details>

## Development

### Prerequisites

Before getting started, ensure you have the following:

- [Git](https://git-scm.com/downloads)
- [Node.js](https://nodejs.org/) (v20 or higher recommended)
- [n8n installed globally](https://docs.n8n.io/getting-started/installation/)
  ```bash
  npm install -g n8n
  ```

### Setup

1. Clone this repository:

   ```bash
   git clone https://github.com/LordMerc/roblox-n8n.git
   cd roblox-n8n
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start developing or customizing your own nodes within the `/nodes` and `/credentials` directories.

4. Run linter checks:
   ```bash
   npm run lint       # Check for issues
   npm run lintfix    # Auto-fix common issues
   ```

### Running Locally

To test your custom node within your local n8n environment, follow the official guide here:  
👉 [Run your node locally](https://docs.n8n.io/integrations/creating-nodes/test/run-node-locally/)

## Roblox Open Cloud API Docs

Learn more about the endpoints and features available from Roblox's Open Cloud platform:  
📚 [Roblox Cloud Documentation](https://create.roblox.com/docs/cloud)

## Contributing

If you improve or expand functionality, feel free to open a PR! This is a community project meant to accelerate Roblox ↔ automation use cases.

Found a bug or need an endpoint? [Open an issue](https://github.com/LordMerc/roblox-n8n/issues).

## License

[MIT License](LICENSE.md)
