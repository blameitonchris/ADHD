# ADHD — All Days Have Direction

## Evidence note

The linked screenshots are original historical captures recovered from the project archives. Full galleries and historical run logs are omitted from this repository. For current UI and checks see the [Stage 8 test guide](docs/stage8/TESTING.md).
## Update 6.1 · Final verification

**Decision** — The shopping workflow passed desktop testing. Physical iPhone reliability remains unverified. The owner subsequently authorized updating the existing live site. No separate deployment, storage reset, Android changes or real library tests were performed.

**Release verification** — GitHub Pages marked build 1498064491 built and deployment 8806995235 successful for [commit f4d36b2](https://github.com/blameitonchris/ADHD/commit/f4d36b25ac057550e35d31d8a31a7a5b11c2c09b) at [the live site](https://blameitonchris.github.io/ADHD/). All 16 production files matched the remote Git tree. The previous hashed JS and CSS remain available for older clients. The local preview returned HTTP 200 and the shopping guide opened. The workspace network blocked direct live requests, so the public interface could not be independently opened here.

Phone review, 18 pages (historical archive only) · Interactive gallery (historical archive only) · [iPhone checklist](evidence61/iPhone-checklist.md) · [Owner preview](https://7c429914dde881918a4086dd173a0cef--3000--preview.chatgpt.site/)

## 1. Original Shopping Incident

A tester entered a Walmart and Big Y trip on an iPhone and later could not find the trip or groceries. We have no record of a successful database commit, the exact screen sequence or which app window he reopened. The old workflow could leave two separate errands instead of one saved trip. It could also leave an editor before a write finished. Either explains how the screen could look finished without a saved outing. Neither proves what happened that day. The prior desktop reproduction retained its data.

## 2. Root-Cause Analysis

|Finding and impact|Evidence|Correction and verification|Remaining uncertainty|
|---|---|---|---|
|Confirmed usability issue. A user could save errands without grouping them.|Stage 5 build 6376345, Journey Errands required an existing errand for New outing.|Update 6 introduced direct creation. Update 6.1 adds instructions and a named receipt. Exact trip test passed.|The original errands may still exist.|
|Confirmed limitation. Free text offered no separately checked purchases.|ErrandForm stored a shopping note. The old outing referenced stops.|TripForm stores individual items linked by stop ID. Both upgrade runs preserved old notes.|Old notes stay free text to avoid guessing how to split them.|
|Confirmed write risk. Leaving an editor early could hide a failed or interrupted write.|Old form navigation preceded transaction completion. An unsuccessful write can lose the latest edit.|Update 6 waits for acknowledgement on trip and errand commits. Delayed confirmation, quota and retry tests passed.|No evidence of a write failure on that phone.|
|Confirmed retry defect. A synchronous exception could consume a revision without storing the new snapshot.|storage.persist queued a unique revision claim before put. A synchronous throw could leave that claim active.|Update 6 aborts and observes both requests. Injected quota error then retry retained a single trip.|Actual device quota unknown.|
|Confirmed intermittent conflict during restart. An alert blocked use.|One Update 6 run recorded ConstraintError, abort and conflict. See section 5.|6.1 recognizes identical automatic reminder writes only. Stale user edits still block.|The exact competing writer and any connection to shopping are unknown.|
|Plausible visibility or storage issue.|Safari, private tabs, profiles and an installed app can have different stores. Device storage pressure and interruption are possible.|Check each original context without changing data. Export independently.|No phone inspection, eviction evidence or proof of deletion.|

## 3. Code-Level Corrections

- In src/ui/Journey.tsx, Errands adds an optional four-step guide. TripForm submits the new errands, outing, stop references, items and draft removal together. Trip displays the actual saved name and location from the completion callback. An unscheduled trip has a null series. No store names are invented.
- In src/ui/Draft.tsx, useDraft.commit locks repeat submissions. Draft saves normally wait 300 ms and attempt to flush on hide, pagehide and editor exit. Recovery checks the source, schema and validity. This protects committed drafts only.
- In src/ui/context.tsx, Provider.save serializes writes and calls completion handlers after persistence. In src/core/storage.ts, persist validates a snapshot and commits the revision claim and snapshot in one IndexedDB transaction. beginWrite releases a closed connection for retry. The new matchingRevision check is described below.
- Five additional editors now wait before returning. These are AreaForm, LabForm and RoutineForm in src/ui/Life.tsx and ManualEntry and Manual.edit in src/ui/Journey.tsx. The Stage 4 and 5 tests cover normal editing. The delay injection targeted shopping. No claim of exhaustive fault injection across every editor is made. Inline checkmarks can appear immediately while saving and remain subject to the global error warning.
- In src/ui/Discover.tsx, Finder and Tour simplify cards, filters and tour actions. src/style.css spaces controls and stacks the narrow filters.

## 4. Walmart and Big Y Test Evidence

Final Chromium results (historical archive only) · [Exact assertions](tests/update61.spec.ts) · [Failure tests](tests/update6.spec.ts)

Chromium 156 on Linux, persistent isolated profile, 375 × 812 touch viewport, synthetic data. The final bundle was index-CeKwGzP4.js. All 30 requested steps completed.

|Steps and expected behavior|Observed result|
|---|---|
|1–8. Planner → Smart Errand Bundling → New shopping trip. Enter Shopping Trip and the two destinations.|Pass. Walmart had Dog food, Paper towels, Laundry detergent. Big Y had Milk, Eggs, Bread, Vegetables.|
|9–11. Submit four times rapidly while delaying delivery of transaction completion by 1.3 seconds. Expect a single saved trip and no early success.|Pass. Save stayed disabled in the editor. Saved successfully and Shopping Trip saved appeared after acknowledgement. This delayed the completion signal, not physical disk I/O.|
|12–19. Visit Journal, return through Saved outings, refresh and reopen, then close Chromium and relaunch with the same profile.|Pass. All seven items under their correct stores every time, initially unchecked. No appointment needed.|
|20–25. Check Paper towels and Eggs. Edit Dog food to Dry food with quantity 2 bags and Milk to Whole milk. Save and reload.|Pass. Both checks, both names and quantity survived. Laundry detergent, Bread and Vegetables remained unchanged. Five items remained unchecked.|
|26–27. Disconnect after caching and reload.|Pass. Both lists, all seven items and their states remained accessible.|
|28–30. Export offline, restore in an empty separate browser context, reopen, reload and export again.|Pass. Exactly one unscheduled outing. All seven checks and associations matched. The entire journey object was deeply equal after restoration.|

### Fault tests

The following Chromium checks used isolated libraries. Each row gives the expected protection and the observed result. Test names and durations are in the final log.

|Fault and responsible path|Expected protection and result|
|---|---|
|Abort after task put, persist and Provider.save|Pass. Storage failed appeared. Retry and reload yielded one task.|
|Synchronous quota error on outing put, persist|Pass. Market remained in the editor, Unable to save appeared, no success message. Retry survived reload.|
|Denied database open or unknown snapshot, load|Pass. Startup warned and preserved stored data instead of initializing over it.|
|Closed database handle, beginWrite|Pass. Alert then successful retry using a reopened connection.|
|Failed journal draft, useDraft and Provider.save|Pass. Warning and unfinished export available. Text remained editable. Final saved note survived reload.|
|Exit during shopping edit, useDraft|Pass. After a 900 ms wait, browser restart offered Resume shopping trip and Resume Draft with the saved fields. Immediate OS termination remains unverified.|
|Changed outing after draft, useDraft|Pass. Checking Apples invalidated the older Oranges edit. Unsafe resume was unavailable.|
|Two tabs edit the same trip, persist|Pass. Stale tab warned and offered Export this copy. First committed Dry food survived reload.|
|Repeated submissions, TripForm and useDraft.commit|Pass. One outing, one set of stops, no duplicates. See steps 9–11.|

## 5. Intermittent Save Warning Investigation

Update 6 events (historical archive only) · First corrected run (historical archive only) · Final run (historical archive only) · [Harness](tests/timing61.mjs)

A fresh persistent desktop profile started at 10:05 with a sealed letter and a 10:20 appointment due for a reminder at 10:15. After saving, the browser closed and reopened at 10:35. We checked the inbox, reloaded, restarted and advanced to the next day to check letter privacy. Time was simulated. Process exits were real.

|Delay before submit / restart delay, ms|Update 6|6.1 first and final runs|
|---|---|---|
|0 / 0|Conflict blocked Reminders|Pass / Pass|
|0 / 1000|Pass|Pass / Pass|
|800 / 0|Pass|Pass / Pass|
|800 / 1000|Pass|Pass / Pass|

The warning was reproduced once. The logged unique-key failure fits an already consumed revision. It did not identify the writer. Successful transactions preceded the abort. This gives stronger evidence for competing writes than a failed database open. Varying the draft delay and termination interval did not isolate a sufficient trigger. The timing runs did not require a worker update. Separate upgrade tests passed. Neither result rules out a timing interaction.

On a conflict during automatic reminder catch-up, Provider.save now rereads the existing snapshot using matchingRevision. Only if the whole validated proposal exactly matches the saved data and remains the latest local proposal does it adopt the stored revision and suppress repeat delivery. It never writes a merge or recreates missing data. Two tabs starting from the same appointment and catching up in turn showed one in-app entry each, no alert and one entry after reload. This checks stale snapshots, not simultaneous hardware writes or OS notification delivery. Different edits still warn. The original intermittent problem is **partially explained, not proven eliminated**. Diagnostics record event types and error classes in the test harness only.

## 6. iPhone and Safari Compatibility

- Desktop Chromium tested phone dimensions, touch, quota injection, reload, offline mode, persistent profiles, updates and draft recovery. Inset checks (historical archive only) simulated 47/34 and 20/0 pixel top/bottom insets with larger text. Search and Destination could scroll into view with 245 pixels removed for a keyboard.
- Desktop WebKitGTK on Linux (historical archive only) created both stores and seven items at 390 × 844, checked the first item, exited, reopened with the local server stopped and reopened online. Both reads showed all seven and the first checkbox true. WebKit ignored the interactive-widget viewport hint. The real iPhone keyboard must be checked.
- No iOS simulator, physical Safari or installed iPhone app was used. Real suspension, forced termination, device storage pressure, safe areas, Home Screen updates and keyboard behavior need device testing.

**Finding a missing trip safely** — Open the original device, browser profile and original link. Check Planner → Smart Errand Bundling → Saved outings and Individual errands, including old notes. Repeat from the original Home Screen icon. A different profile or installation can have its own library. Do not assume synchronization. Export each relevant library separately before any import. Keep any open private session open. Never clear website data, reinstall, replace data or reset a library to troubleshoot.

## 7. What's New Visual Review

[Invitation](evidence61/screens/390-00-invitation.png) · [Dark directory](evidence61/screens/375-01-directory.png) · [Stage 3](evidence61/screens/390-stage-3.png) · [Stage 4](evidence61/screens/390-stage-4.png) · [Stage 5](evidence61/screens/390-stage-5.png) · [Search](evidence61/screens/320-02-search.png) · [Details](evidence61/screens/430-03-details.png) · [Try it](evidence61/screens/390-04-open.png)

The gallery contains 72 real app captures across 320 × 568 light enlarged, 375 × 812 dark, 390 × 844 light and 430 × 932 dark enlarged. The first nine pages cover discovery and shopping. Shorter labels and stacked narrow filters address clipped text. Search remains above the cards. How it works expands examples and location. Try it stays directly available. All 16 tools opened offline in the directory test. On the shortest screen the filters still require scrolling to see the first full card. No horizontal page or open-dialog overflow was detected. Light and dark screenshots are visual evidence, not formal contrast certification.

## 8. Guided Tour Visual Review

[Today](evidence61/screens/390-tour-1.png) · [Planner](evidence61/screens/390-tour-2.png) · [Shopping](evidence61/screens/320-tour-3.png) · [Focus](evidence61/screens/375-tour-4.png) · [Projects](evidence61/screens/390-tour-5.png) · [People](evidence61/screens/390-tour-6.png) · [Journal](evidence61/screens/430-tour-7.png) · [Backups](evidence61/screens/390-tour-8.png) · [Finish](evidence61/screens/390-tour-end.png)

Measured visibility (historical archive only) records controls, direct action, underlying target and target label. All 32 step views had the highlighted direct action and navigation visible. The explanation sits in page flow. At 320 × 568 enlarged, the underlying page control was not fully visible initially on steps 2–8. Scroll to see it or use the highlighted action to leave and try the tool. The other sizes showed both. Next, Back, Skip, Finish, dismissal, replay from Settings and heading focus were exercised. Finish returns to Today. Export confirmed completion state, unchanged sample series count and no added outings. The tour stores a preference. It does not require creating records.

## 9. Shopping Workflow Improvements

Open Planner → Smart Errand Bundling → New shopping trip. Name the trip. Use Add destination for each store and Add item for each product under that store. Tap Save outing and wait for the named confirmation. Calendar scheduling is optional. Return to Saved outings, open the named trip and choose Edit shopping lists. Checkmarks save automatically. A saved draft offers Resume shopping trip. [How to plan a shopping trip](evidence61/screens/430-05-guide.png) can be opened and closed at any time.

## 10. Backup and Data Safety

serializeBackup exports the complete library. inspectBackup and readBackup validate versions and structure. Unit tests (historical archive only) cover unsupported versions, duplicate and corrupt records. The section 4 restore used a separate empty library and compared the complete journey after re-export. No restore was attempted on user data.

Stage 5 upgrade (historical archive only) and Update 6 upgrade (historical archive only) both passed. The waiting worker activated after old clients closed. Only the new scoped cache remained. The saved snapshot matched before editing, paused focus was available, and the journal image decoded offline. Adding Dog treats offline kept the original stops, notes and IDs. The first Update 6 test comparison incorrectly treated an empty items array as a mismatch against the absent legacy field. The corrected assertion verifies an initially empty list, one new item and equality of all remaining trip fields. No app data conversion was needed.

## 11. Performance

Production build (historical archive only) succeeded. JavaScript was 572.02 kB minified, 175.02 kB gzip, versus approximately 571.34 / 174.84 kB previously. The 500 kB warning remains. Cards render when the directory opens. Collapsing details reduces visual density. No measured startup speedup is claimed. Splitting the bundle was deferred to avoid changing offline module availability during a reliability release.

## 12. Outstanding Risks

The phone incident has no definitive cause. An abrupt kill before a draft commits can lose the newest text. Separate storage contexts, private browsing, device eviction and local-only storage remain significant. An exact duplicate reminder is handled, but other conflicts intentionally interrupt writes. Keep the window open and export an unsaved copy if warned. Backups contain private data and should stay private.

## 13. Release Readiness

|Area|Status|
|---|---|
|Build, validation, backup parsing|Verified. 52 unit tests passed.|
|Shopping, faults, offline use, backup restore, upgrades|Verified in the stated desktop environments. 75 browser tests (historical archive only) passed before final filter and copy polish. 17 targeted tests (historical archive only) passed again on the final build. Counts overlap.|
|Phone layouts, keyboard space and insets|Verified only in simulated testing. Short-screen scrolling remains.|
|Safari and installed iPhone experience|Needs physical iPhone testing.|
|Exact incident attribution and complete elimination of warning|Incomplete.|
|Separate public staging|Not created. Requires separate approval.|

## 14. Recommended Next Steps

Use the [physical iPhone checklist](evidence61/iPhone-checklist.md) before relying on the app for irreplaceable data. Repeat the two-store trip, edits, restart, offline reopening, lock/unlock, draft interruption, backup export and missed reminder in Safari and from the Home Screen. Check the actual keyboard and tour controls. Capture a sanitized error and time if anything fails.

**Safe staging recommendation** — The cloud preview is owner-only. A second path under the same GitHub Pages hostname can share IndexedDB. Prefer a separate free static HTTPS hostname with a stable address for the duration of testing. A different GitHub Pages organization hostname is also viable. A temporary address that changes on each build makes retesting local data harder.

1. After separate approval, create a test-only static site on its own hostname. No backend or paid plan is required.
2. Build with a persistent TEST banner, disposable-data and no-sync notice, separate database name, cache prefix, manifest ID and worker scope limited to that site.
3. Upload only the built web files. Confirm the hostname, banner, offline reopening and absence of production records in a fresh test profile.
4. Send only that test link and the checklist. Use synthetic data. Retire the test site after review. Production and test libraries should never be merged automatically.

Your day. Your path. Your pace.
