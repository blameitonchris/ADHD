# Safety Net, backups and future sync

## Stage 10 backup contents

Version 3 libraries accept optional version 1 Nourish and personalization sections. Meal plans live alongside Planner tasks. JSON and gzip backups include mood, food, photos, optional nutrition, drafts, selected layouts and favorites without encryption. Verify the downloaded file and keep a separate copy before restoring. Restore replaces the current library. Use the latest version when restoring Stage 10 data. An older reader may drop unfamiliar fields.

## Stage 9 · Safety Net

The current site remains local. Saved successfully confirms the device write. Waiting to sync indicates differences from the last account checkpoint. Synced requires server confirmation and a local save. Sync error means refresh and compare before retrying. Not connected means there is no active connection. The account service is unconfigured. Check the exported file independently. See [Connected Shopping](../../CONNECTED_SHOPPING_SETUP.md).

## Move a library now

1. On each device, use Settings → Privacy & backups → The Safety Net. Finish open edits and check for save warnings. Keep a failing tab open and export a rescue copy.
2. Export a complete backup from each device. Find the dated file in Files or Downloads. Save the two originals separately. They can contain journals, recordings, photographs and saved locations. Keep them private. Gzip compression offers no encryption.
3. Transfer the selected file privately. Import on the destination and check the counts and date before confirming. Import replaces that library, including its focus state. If both copies changed, retain both and resolve differences manually first.
4. Reopen in the same browser profile or app. Verify appointments, outings, checks, media, tutorial progress and pins. Re-enable notifications, sharing and arrival reminders deliberately. Calendar selection and last-open time stay on the device. Safari, installed web apps and native storage can differ.

## What exists

Sync & Devices displays local status only. No accounts, data transfer, cloud queue or remote conflict resolution are active. No data is sent for analytics. An export request cannot establish delivery. The original IndexedDB revision guard still rejects a stale tab. A successful transaction stores both validated v3 data and version 1 change metadata. Missing metadata is initialized on the next save. Older v1 and v2 migration paths remain. Unrecognized v3 fields stop import or opening before replacing the saved data. Keep the original file and open it with a compatible version.

[Local ledger](../../src/core/changes.ts) tracks IDs and order separately for identifiable collections. Nested items stay with their parent. Settings form one unit. Drafts, active timers and pending notices stay local. A changed key receives the transaction revision, previous revision and deletion bit. Unchanged media is compared without copying payloads into the ledger. Deletion markers survive ordinary restores. Explicit erasure starts a fresh history. Backup files intentionally exclude sync metadata. This ledger records latest state per key, without a history of private content or a network queue. Unknown ancestry requires review even if one copy has a later clock.

## Provider decision

| Option | Access and recovery | Trade-offs |
|---|---|---|
| CloudKit private database | Signed app, enabled iCloud container, entitlements, Apple ID and iCloud recovery | Apple ecosystem fit. Validate quotas, storage errors, account switching, encryption scope and record limits before selection. |
| CloudKit JS to the same container | Provision a web token restricted to authorized domains, sign in through iCloud on each browser, handle expired sessions | No implicit Safari session. Validate cross-browser authentication, callbacks, content security policy and private record parity. Current web policy allows only same-origin connections. |
| Authenticated portable backend | Choose a provider, authenticated user IDs, per-user database and object rules, recovery and deletion procedures | Broader browser compatibility. Requires operator, hosting, retention policy, region, quota and cost approval. Free tiers can expire. |

No configured authenticated service or signed container was available for this work. No provider was purchased. Require TLS, restricted per-user access, protected device tokens, audited encryption at rest and explicit consent. End-to-end encryption would need a separate key recovery and device enrollment design. Never put a server key in the client.

## Activation contract

- Approve a provider, budget and privacy terms. Provision an isolated development container, registered identifiers, Apple team and signed profiles for CloudKit or scoped test accounts for a hosted backend. Validate identity and explicit connection consent before reading or uploading. Require a backup before pairing.
- Compare each device's first snapshot with a staged remote inventory. Treat unrelated libraries as conflicts. Bind cursors to owner, library, schema generation and device. Do not upload raw settings, permissions, calendar references, private drafts or live timers. Define portable preference fields first.
- Add a durable outbox and last acknowledged base per record in the same write transaction. Key requests by library, key and revision. Upload authorized attachments separately in resumable chunks. Validate byte counts, hashes, MIME types and owner before referencing them. Retry interruption with backoff, pause on quota or expired authentication, and acknowledge only confirmed writes.
- Fetch changes into staging, validate schemas and cross-record links, then compare ancestry. Identical repeats are idempotent. Ignore proven stale predecessors. Direct successors are candidates for a conditional commit. Preserve both divergent versions, including edit versus delete, until the owner chooses a result. Show previews, allow export of both, recheck revisions and never resolve by wall clock. Apply linked changes atomically with the cursor. Keep local wall dates for schedules and absolute instants for sessions.
- Retain tombstones until enrolled devices acknowledge them. Require a full rescan for replaced devices. Pause on restore or unknown versions. Reconcile manually before resuming. Disconnect stops transfers, clears tokens and leaves the local library intact. Handle remote deletion separately.
- Before enabling, test two signed-in devices plus another user for isolation, attachment interruption, session expiry, offline concurrent edits, replay, deletion, restore, device replacement and account recovery. Show provider, last success, queued count, conflict choices and disconnect only when backed by real state.
