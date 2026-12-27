# Connected Shopping

**Deployment pending.** The public build has no provider endpoints. It saves locally. For a second device now, export a complete backup, verify the file opens and back up the receiving library before importing. Import replaces that library.

## Choice of service

| Option | Authentication and recovery | Cost and maintenance | Data, availability and fit |
| --- | --- | --- | --- |
| Current local app | Device access and private backup files | No new hosting | Offline and private. Alexa cannot reach it while closed. |
| Supabase | Hosted Auth and recovery, Postgres row policies | Limited free capacity, possible inactivity pauses, quotas and paid upgrades | Cross-platform. Requires separate skill authorization and offline merge. |
| Firebase | Managed sign-in and password recovery | Product quotas, billing can be required for functions | Offline Firestore cache, separate linking gateway and security rules needed. |
| Cognito, Lambda, API Gateway and DynamoDB | Managed login, verified email recovery, OAuth clients | User, request, compute, storage and logging charges. Managed scaling and IAM configuration | Chosen for the direct ASK trigger, separate permissions and conditional writes. Web clients retain local offline edits. |

Free allowances vary by account, region and date. A small development test might fit allowances. Even idle storage, backups or logs can cost money. Check the [AWS calculator](https://calculator.aws/) for expected monthly users, calls, storage and logs. Set budget alerts and throttle requests before testing. Alerts do not cap charges. No infrastructure or billing was enabled here.

## After explicit approval

1. Use an owner-controlled AWS development account with MFA. Create an isolated region and least-privilege deployment role. Create a Cognito user pool with verified email, password recovery and a managed login domain. Create the resource server shopping with scopes sync and voice. Use separate clients. The web client has no secret, authorization code flow, S256 PKCE, scope shopping/sync, and the exact HTTPS app URL including trailing slash as callback. The skill client has only shopping/voice and Amazon’s exact redirect list. Enable token revocation and short token lifetimes. Do not allow wildcards. Keep public registration off until abuse controls and deletion procedures are tested. Create two test users with different verified accounts.
2. Create a DynamoDB table with string partition key subject, encryption, recovery and TTL on expiresAt for short-lived rate rows. Use an execution role limited to GetItem, PutItem and UpdateItem on this table and minimal log permissions. Restrict log retention. Keep request, header, speech, PII and body logging off.
3. From a clean branch with Node 24, run the commands below. Root dependencies supply the shared validation schema. The archive contains the bundled functions only.

       npm ci
       npm --prefix service ci
       npm --prefix service run build
       (cd service/dist && zip ../shopping.zip index.cjs)

4. Create two separate Node 22 or compatible Lambda functions from that archive. Use handlers index.shopping and index.alexa respectively. Supply POOL (pool ID), WEB_CLIENT, SKILL_CLIENT (distinct client IDs), SKILL_ID and TABLE by environment configuration. Keep private credentials in managed provider storage, rotate the Alexa client secret there and in Alexa, and use the role for database access. Grant only API Gateway permission on the first function and only the verified ASK trigger on the second.
5. Add HTTPS API Gateway HTTP API routes GET and PUT /shopping using payload v2 for the first function. Allow CORS only from the exact app origin with Authorization and Content-Type, allow OPTIONS preflight and throttle the stage. The function verifies Cognito signature, issuer, token use, client, expiration and scope. The verified subject selects the partition. Both functions share 60 authenticated requests per account per minute. Records are capped at 320,000 bytes and 100 trips.
6. Build an isolated HTTPS web preview with VITE_SHOPPING_AUTH set to the Cognito origin without a trailing slash, VITE_SHOPPING_API to the complete HTTPS shopping URL and VITE_SHOPPING_CLIENT to the public client ID. Use npm run build. Only those public values enter JavaScript. The production content policy otherwise allows same-origin connections only. Verify the callback path and CORS. Never set a secret in VITE variables. Never commit .env files or upload service archives to Pages.
7. Sign in via Settings → Voice Assistants & Connections → Connected Shopping. Select one sample outing, review the projection and confirm. Compare another browser signed into the same account, then confirm a different account cannot read or change it. Test network loss, expired tokens, denial, concurrent writes, conflicting deletes and unlinking. Follow the [Alexa guide](ALEXA_SETUP_GUIDE.md). Do not enable production until audited.
8. The iPhone app has local Shortcuts and offline shopping. For account sync on an iPhone use the configured HTTPS browser edition. Native Capacitor account sync remains disabled pending ASWebAuthenticationSession, a registered callback, Keychain storage and device review. The two libraries are separate. Back up before moving data.

## What a sync does

The selected projection contains trip IDs, labels, status, ordered store IDs and names, product IDs, quantities, names and checkmarks. A store name can itself be personal. Avoid sensitive labels. No full database, schedules, addresses, coordinates, audio, recordings, notes, passwords or journals enter the request. Existing local metadata stays local. Trip dates in spoken names are labels. No external routing or traffic API runs.

The last confirmed projection and account subject stay in a separate IndexedDB checkpoint. Local saves plus this baseline represent pending changes across restarts. Access and refresh tokens are in memory. The short-lived verifier and state use session storage. On restart reconnect to retrieve the latest data. The panel fetches on sign-in, reopening while signed in and coming online while open. Review explicitly before any upload or local replacement. No background uploader runs.

Changes to separate trips merge. For divergent edits to one trip, including deletion, compare both copies, back up, then choose the version to keep. Reapply any individual differences first. Guarded linked outings and store identity conflicts may need manual resolution. A version condition prevents stale overwrites. The last 64 request IDs protect against short-term replay. If a response is lost, refresh before retrying. Synced requires a remote response, local save and checkpoint. A sync is not a file backup.

Disconnect clears local account state and attempts refresh token revocation. Short-lived access tokens can remain valid until expiry. Disable the skill separately. Before offering live accounts, implement and verify owner identity checks for deletion, removal of the subject record and Cognito identity, backup expiry, privacy notices and support. Document retention and test incident response.
