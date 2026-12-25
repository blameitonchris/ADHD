# Update 6 · Reliability, data protection and feature discovery

**Private review build · ADHD — All Days Have Direction**

The modern web app is ready for review. No deployment or GitHub push was made. The Android 4.2.2 project was left untouched. All tests used isolated browser profiles, local copies of the software and synthetic data.

## What happened and what we could verify

An iPhone tester planned to visit Walmart and Big Y. After trying to save, he could not find the trip or its shopping items. He also had difficulty locating the recent features.

**The cause on that phone remains unknown.** We did not access the device or its storage. We reproduced a gap in the previous interface. It offered one free-text shopping list per individual errand. An outing grouped existing errands by ID. It lacked purchase records, quantities and individual checkmarks. A user had to create errands before creating an outing. Saving the outing and placing it on a calendar were separate actions.

A local copy of the previous live release (6376345) successfully saved and reopened both text lists in Chromium. We did not reproduce disappearance of that saved trip. The recent Journal heading change affected styling. The sample-day change affected scheduling. We found no evidence linking those changes to missing shopping information.

The investigation also identified two independent reliability issues.

- The errand and outing forms changed screens immediately after requesting a save. An immediate transition could look like a successful write. These editors now wait for the database transaction before navigating.
- In the prior write sequence, a synchronous exception while queuing the snapshot write could leave the revision claim queued alone. That could block a retry. The new code aborts the transaction and accounts for pending requests. A forced synchronous quota exception followed by retry preserved one outing.

A different browser, Home Screen installation, private session, out-of-date cached interface, interrupted save or actual storage failure are still possible on the tester’s device. Return to the original address and launch method first. Export any existing data before attempting recovery. The app cannot recover data the browser has already removed.

## Shopping trips and retrieval

1. Open **Planner → Smart Errand Bundling → New shopping trip**. Individual errands and grouping existing errands are still available.
2. Name the outing, choose **Add destination**, enter a store and use **Add item** for each purchase. Quantities are optional. Add another store in the same form.
3. Use **Save outing**. After confirmation, return through **Planner → Smart Errand Bundling → Saved outings**. All statuses appear together, including paused and completed trips. A trip needs no calendar time to appear here.
4. Use the individual switches to check or uncheck purchases. Changes save automatically. Use **Edit shopping lists** to rename, reorder, add or remove purchases. Removing a purchase keeps the outing. A separate stop switch marks the whole errand complete.
5. Start, pause or resume through the outing controls. Schedule separately when needed. Stop order is manual. There is no routing or location tracking. New stores start with a 15-minute estimate. Existing scheduled or active routes keep their stops locked while allowing list edits.

An unscheduled saved outing with no pending draft can be deleted after confirmation. The underlying errands stay. Finishing keeps the outing in history. Existing shopping notes remain visible as written. The app does not guess how to split old text into new items.

## How the application protects a save

The existing IndexedDB database remains at version 1 with the same local store and snapshot key. The data schema remains version 3. This update adds optional fields. No object store recreation, data reset or destructive migration is needed. Previous schema 1 and 2 records still use the existing in-memory upgrade path. An unrecognized snapshot stops loading without writing a replacement.

The series link for a scheduled outing, linked Planner occurrences and errand IDs remain intact. Each new purchase is nested under one outing and references a stop in that outing. The schema checks IDs, stop membership and duplicate records. Repeated item names are allowed. The form commits new destinations, the outing, purchases and removal of the matching draft as one snapshot. The browser tests independently reopened the stored records to verify the result.

- **Saving…** means a write is pending. **Saved successfully** follows a completed transaction. Background draft and tour writes suppress routine success notices. IndexedDB completion cannot prevent future eviction or loss of the device.
- Priority forms guard against duplicate submissions. On write failure the app retains the pending copy, shows an explanation and offers export and, when safe, **Retry**. A closed database handle is released so retry can reopen it.
- If another tab has a newer revision, the stale tab cannot overwrite it. Export its copy separately. Check the more recent tab before reloading. No automatic merge takes place.
- A failed draft shows a warning and allows editing, export or another save. During testing, an earlier error dialog could obstruct final submission after an automatic draft conflict. The final build uses an inline draft warning.

Changes are concentrated in src/core/model.ts, src/core/storage.ts, src/ui/context.tsx, src/ui/Draft.tsx and the existing editors, especially src/ui/Journey.tsx. The original service worker and scoped cache strategy are retained. Install caches the versioned production assets. An update waits for old windows to close. Activation retires old caches for the same scope. Database records are separate from cached app files. If an update is waiting, finish saves, close all windows, allow a moment for activation, then reopen online. Clearing site data can erase a library.

## Draft recovery

The app stores one draft per editor and target for shopping outings and lists, errands, tasks, projects, project notes, regular journal entries and Brain Dump. It waits about 300 ms after edits and attempts to flush on page hiding, leaving the editor or switching apps. Reopen the same editor to get **Resume Draft**, **Review Draft** and **Discard Draft**. Discard requires confirmation. An unfinished new trip changes the shopping shortcut to **Resume shopping trip**.

The recovery check compares the saved source with the version used to start editing and validates the proposed form. Stale or invalid drafts can be reviewed and exported without automatically overwriting a newer record. Drafts stay separate from completed entries. The app removes the corresponding draft on final save. Specialized editors such as letters and custom reflection forms do not all have this protection. A crash before the draft write completes can lose the latest input. Live recordings cannot be recovered until captured.

## What's New and Explore ADHD

The invitation under Today can be dismissed. Settings keeps **What's New** and **Replay Tour** available. The local directory includes examples, paths and actions. Search by name or need, such as shopping, rest, journal or “I forgot what I was working on”. Filter by stage and category. Hidden tools lead to Settings. Project-dependent actions explain how to select or create a project.

| Stage | Verified destinations |
| --- | --- |
| 3 | Help Me Decide, Memory Bridge, My Personal Playbook, Simplify My Day, I Have a Few Minutes |
| 4 | Life Compass, Future Me, Habit Laboratory, Routine Builder, Connection Keeper |
| 5 | Adventure Map, Smart Errand Bundling, Little Wins Vault, My Personal Operating Manual, Your Life in Chapters, Automatic Light/Dark Mode |

The eight-step tour uses the actual Today, Planner, Focus, Journal and Settings pages, highlights relevant controls when present and moves keyboard focus to each step. Direct actions leave the tour to let the user try a tool. Skipping, postponing, starting and finishing are remembered. The guide writes its preference without creating sample personal records.

## Verification results

| Check | Result |
| --- | --- |
| Production build and TypeScript | Passed. Main JavaScript 571.34 kB, 174.84 kB gzip. Vite issued a size warning. |
| Vitest | 52 passed, including legacy outing round trip, duplicate and invalid stop references, drafts, tour state, earlier schedules and media. |
| Playwright in desktop Chromium | 70 passed together. One additional startup test passed separately for an unsupported snapshot, for 71 distinct browser tests. |
| Browser exit and reopen | The final reminder and sealed-letter checks passed with persistent profiles. |
| Upgrade from the previous Pages build | Passed under /ADHD/ with a paused timer, journal photo, old shopping text and existing IDs. An offline edit added a purchase without changing the prior stop records. |
| Linux WebKitGTK 2.52.6 | Created the two lists at a 390-pixel window width, checked the first item, exited and reopened with the local server stopped. Both lists, all seven item names and the checked state were present offline and again online. |
| iPhone Safari and installed iOS app | No physical iPhone testing. Desktop WebKit uses a different browser shell and storage environment. |

### Shopping test results

The persistent Chromium test used a 375 × 812 touch-enabled viewport. It created **Shopping Trip** with Walmart (Dog food, Paper towels, Laundry detergent) and Big Y (Milk, Eggs, Bread, Vegetables). It verified each list after navigation, reload, full browser exit and reopen, and an offline reload. It changed Dog food to Dry food and Milk to Whole milk offline, checked Paper towels and Eggs, then reloaded. Both edits, item-to-store assignments, the two checkmarks and the quantity “2 bags” survived JSON export and import into a separate profile.

Other tests covered duplicate names, multiple outings, an empty list, interruption, draft review, cancellation, confirmed discard, item removal, outing deletion, preservation of individual errands and refusal to resume a draft over newer checklist changes. Earlier grouped-errand tests covered scheduling, stop order, pausing, resuming, finishing and leaving one stop open.

### Storage, discovery and regression checks

Injected failures included unavailable IndexedDB, synchronous quota rejection, transaction abort, a closed database handle, delayed transaction acknowledgement, failed draft writes, a stale tab and an unsupported schema. Tests checked that delayed saves held the editor open, that failure did not produce success, and that retry did not duplicate records. The startup test compared the unsupported snapshot before and after the failed load.

Tests covered task and journal draft restoration, double submission, recovery of Brain Dump, project and errand drafts from a compressed backup, all 16 offline discovery destinations, ordinary-language search, stage filtering and the mobile tour with enlarged text, keyboard focus, Back, Skip, dismissal, replay and completion. Existing tests also covered navigation, calendar edits, timers, reminders, sessions, journal media, projects, focus tools, garden, previous companion features, automatic appearance, offline use, accessibility scans and layouts from 320 to 1366 pixels. Audio tests used synthetic media.

The Playwright WebKit browser download returned HTTP 403. The WebKit result came from a separate local WebKitGTK web view with a temporary profile and scripted UI interactions. It ignored the interactive-widget viewport hint. This leaves physical keyboard and viewport behavior to check on iOS.

Two earlier reminder restart runs encountered a save warning. Instrumented reruns and the final standalone run passed. The trigger was not isolated. One upgrade rehearsal reopened too quickly and timed out waiting for retirement of the old cache. Allowing a short interval after closing the last client passed. Repeat these timing-sensitive checks before broader release.

### Repeating the checks

From the project directory, run `npm test`, `npm run build` and `npm run test:e2e`. The standalone `node tests/reopen.mjs` uses a production server on localhost port 3000. Use `node tests/restart.mjs /path/to/previous-dist --shopping` with the Stage 5 release assets to repeat the shopping upgrade. Tests use disposable libraries. Never run destructive test steps against an existing personal profile.

## Backup and privacy

**Settings → Privacy & backups** exports the current library as JSON or supported gzip. Updates use the existing backup format. Tests verified store lists and checkmarks through browser JSON restore, drafts through gzip restore, tour preference through export and schema round trip, plus existing photos and synthetic voice recordings in media tests. Restore previews include outing, item and draft counts. Restore replaces the receiving library after confirmation. Existing safety behavior disables browser alerts and chimes on import.

Keep backups private. They contain unencrypted personal content including unfinished drafts. Use a compatible Update 6 build to restore these exports. Older app versions can omit unfamiliar fields. There is no account, automatic sync, new backend or upload. Site-data cleanup, private browsing, device loss and storage pressure can remove records. Large media and drafts increase memory and storage needs.

## iPhone acceptance check before publication

1. Use the private preview as its signed-in owner in regular Safari. A friend without access cannot use the owner-only preview. The live site is unchanged. Use dummy data and record iOS version and launch method. Keep a private backup of any existing library.
2. Open Planner → Smart Errand Bundling → New shopping trip. Enter both stores and the seven example items above. Save, wait for confirmation and return via Saved outings after visiting Journal.
3. Close and reopen Safari at the same address. Check one item per store. Rename another item. Save and reload. Leave one unfinished edit for a few seconds, switch apps, then return to the editor and review the draft.
4. After an online visit, try reopening in Airplane Mode. Reconnect and export a backup to Files. A hosted preview can require authentication when reopened. Test restoration only in an isolated empty profile.
5. If installation is available, repeat independently from the Home Screen. Safari and an installed web app may expose separate storage. A blank second library does not establish deletion. Return to the original launch method before doing anything else.
6. Try Settings → What's New → shopping and Settings → Replay Tour with VoiceOver and larger text. Capture the launch method, last successful step and exact warning if something fails. Redact private content from screenshots.

Physical iOS versions, hardware sleep and termination, actual low-space eviction, private-session retention, VoiceOver, installed-app storage separation and older Safari behavior remain unverified. Repeat the device checks and the restart scenarios before considering a wider release.
