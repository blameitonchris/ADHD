# ADHD — All Days Have Direction

## Stage 10 · Nourish & Make ADHD Yours

Open [the web app](https://blameitonchris.github.io/ADHD/) and choose **Settings → Nourish** or **Settings → Make ADHD Yours**. Use Show Me Around for a guided example. The [usability repair](STAGE_10_USABILITY_NAVIGATION_REPAIR_REPORT.md) is on `stage10/usability`, based on `stage10/nourish`.

[Meal guide](NOURISH_USER_GUIDE.md) · [Dashboard guide](MAKE_ADHD_YOURS_GUIDE.md) · [Release report](STAGE_10_NOURISH_PERSONALIZATION_REPORT.md)

## Stage 9 · Voice Everywhere

Open **Settings → Voice Assistants & Connections**. Try “I need bread from Walmart and milk from Big Y” in Talk It Out. Choose Organize My Thoughts, review the stores, and confirm. Show Me Around includes a 16-lesson chapter and From Kitchen to Shopping Trip. The source branch is stage9/voice-everywhere.

[Report](STAGE_9_VOICE_EVERYWHERE_REPORT.md) · [Voice examples](VOICE_COMMAND_REFERENCE.md) · [Siri preview](SIRI_SHOPPING_GUIDE.md) · [Alexa setup](ALEXA_SETUP_GUIDE.md) · [Connected Shopping](CONNECTED_SHOPPING_SETUP.md)

The web app works locally. Alexa and cloud shopping require separate activation. Siri requires a native build. The service folder is built separately and stays out of Pages.

## Stage 8 · The Polished Companion · development preview

This branch adds shopping checkboxes, My Favorites on Today, Gentle Comeback after time away, private problem reports and two new guided chapters. Open Settings → Help & Support to configure them. The iPhone target includes an optional read-only Apple Calendar bridge. Cloud sync is unavailable. Export a private backup when switching devices.

[Stage 8 report](STAGE_8_POLISHED_COMPANION_REPORT.md) · [Stage 8 test guide](docs/stage8/TESTING.md) · [Safety Net and backup instructions](docs/stage8/LOCAL_DATA.md)

To review locally, use Node 24, run `npm ci`, `npm run build` and `npm run preview`. Use `npm test` for core and Stage 8 tests, and `npm run test:e2e` for the browser suite with Chromium installed. The public site link below refers to production.

*Your day. Your path. Your pace.*

**[Open the app](https://blameitonchris.github.io/ADHD/)** · Free to use in your browser · No account required

All Days Have Direction is a daily planner, focus timer, and journal for people who want a little help starting tasks, finding their place after interruptions, and adjusting plans as the day changes.

## Source and development

The editable Stage 7 project lives on **main**. See `src/core` for planning and storage, `src/ui` for the interface and tutorial, `public` for bundled assets and `tests` for verification. Use Node 24 and npm. Run `npm ci`, then `npm run dev`. For production run `npm test`, `npm run build`, then `npm run test:e2e` with Chromium installed. Set CHROMIUM_PATH if necessary. Use `npm run preview` to inspect the built PWA.

## iPhone development preview

The [Xcode project](ios/App/App.xcodeproj) bundles the shared interface locally. It starts empty in its own library, with optional native alerts and confirmed shopping destinations. The live browser app keeps its existing sample day and browser storage. The [unsigned Xcode 27.1 build](https://github.com/blameitonchris/ADHD/actions/runs/51881661710) compiled and launched on an iPhone 17 simulator. Signing and physical device tests remain pending. Native features are separate from the website.

[Cloud builds from Linux](IPHONE_CLOUD_BUILD.md) · [Phase C+D report](APPLE_PHASES_C_D_COMPLETION_REPORT.md) · [Feature matrix](APPLE_NATIVE_FEATURE_MATRIX.md) · [Beta checklist](TESTFLIGHT_BETA.md) · [Release guide](HOW_TO_TEST_AND_RELEASE_ADHD_ON_IPHONE.md) · [Listing and privacy drafts](APPLE_STORE_DRAFTS.md)

With Node 24 and dependencies installed, run `npm run ios:sync` then `npm run ios:test` for the simulated bridge tests. Install Chromium with `npx playwright install chromium` if needed. On a Mac use Xcode 27+ and `npm run ios:open`. The app targets iOS 16+.

[First iPhone build](HOW_TO_BUILD_ADHD_FOR_IPHONE.md) · [Permissions and walkthrough](IPHONE_PRIVACY_AND_TUTORIAL.md) · [Apple engineering report](APPLE_PHASES_A_B_NATIVE_FOUNDATION_REPORT.md) · [GitHub recovery](GITHUB_SOURCE_RECOVERY_REPORT.md)

## Stage 7 · The Everyday Companion

- **Today → Quick actions → Talk It Out** accepts typed or spoken thoughts. Try “Tomorrow call Sam for 10 minutes at 2 pm and buy apples at the market”. Choose **Organize My Thoughts** and review each suggestion. Check dates, stores, durations and links before approving. Reopen the tool to recover an unfinished draft.
- **Today → Quick actions → [At a Glance](https://blameitonchris.github.io/ADHD/#glance)** shows the current timer and upcoming plans. Choose **Settings → Always in View** for startup and privacy. Today stays the default.
- **Show Me Around → Try From Thought to Action** practices with isolated examples. Select Stage 7 in What’s New for direct links.
- Typing works offline after the initial load. Browser speech may involve external processing and requires consent when local processing is uncertain. Audio notes are separate. Backups can contain private drafts, retained text and media. Keep them secure.

[Stage 7 report and mobile test instructions](STAGE_7_EVERYDAY_COMPANION_REPORT.md) · [Native widget roadmap](NATIVE_WIDGET_ROADMAP.md)

## Stage 6 · The Proactive Companion

Choose **Show Me Around → Try the connected walkthrough**. In five stops, **From Obstacle to Progress** follows a spaghetti dinner from a missing jar of sauce through a grocery trip and back to the kitchen. Tap the gold outline to try a tool. Return to tour and choose Next. Each step loads a fresh example. The tour saves progress only.

For your own project, open **Planner → Projects**, select the project and choose **Help Me Get Unstuck**. Choose supplies and enter the missing ingredient. Pick a saved outing and destination. If needed, create and save an outing first. Confirm **Add to Shopping List**. The saved trip opens. Use **What-If Machine** to compare times before committing. After shopping, return to the project, choose **Mission Ready**, check off the sauce and save the checklist. **Pick Up Where You Left Off** opens Memory Bridge.

Use **Settings → Privacy & backups → The Safety Net** before moving devices. An export request does not prove the file was stored. Find it in Downloads and keep it private. A backup contains notes, obstacles, media, checklists and other local data. Use a Stage 7 compatible app to restore it. Restore replaces the current library. No automatic synchronization is provided.

[Stage 6 guide, testing and screenshots](STAGE_6_PROACTIVE_COMPANION_REPORT.md)

## Show Me Around · Stage 6

Open **Show Me Around** from the navigation menu. On a phone look for the compass row below the main buttons.

- **Quick Tour** introduces the essentials in 20 steps.
- **Complete Guided Tour** teaches one area at a time. Start on Today, plan tasks and shopping in Planner, run a Focus session, find notes and Talk It Out in Journal, review Insights, then customize Settings. Each lesson shows your section and overall progress.
- **Browse chapters** or search for a feature to study a single topic. **Real-World Walkthroughs** lets you practice connected tasks such as planning a grocery trip.

Use **Back** for the previous lesson. **Pause** or press Escape to leave. Choose **Continue My Tour** to pick up where you left off. **Restart Complete Guided Tour** starts at Today and keeps your separate chapter records. If you paused before the reorganization, your old lesson may now be grouped with a similar topic.

The Complete Guided Tour uses sample screens even with an empty library. A hidden tool can appear in an example without changing your settings. To use it afterward, follow the setup hint in the lesson.

When a lesson shows a page, look for the gold outline in the top menu on desktop or the bottom bar on a phone. On desktop, Settings is the gear beside the bell. Follow the directions under each lesson title to find the tool yourself later.

On your first visit to a supported page or tool, **How to use this** opens with a short explanation and a first action. Select that heading to hide or reopen the tip. This browser remembers which tips it showed. Tour examples do not mark them as seen.

**Hands-on practice** opens the highlighted tool in a disposable practice session. Choose Return to tour to stay on the same lesson. Only Next moves the tour forward. You can check and uncheck Paper towels directly on the spotlight. Practice changes disappear when you return. Backup, export, reminder and phone settings are read-only during the tour. Opening a real tool from search or Try it takes you out of the tutorial. The usual save rules apply there.

[Spotlight walkthrough and verification](UPDATE_6_2_TUTORIAL_AND_USABILITY_REPORT.md)

## Shopping and recovery

Open **Planner → Smart Errand Bundling → New shopping trip**. Name the outing, add a destination and use **Add item** for each purchase. Repeat for the next store. Choose **Save outing** and wait for the confirmation. Find your trip under **Saved outings** even if it has no calendar time. Check items off as you go. Choose **Edit shopping lists** to change names, quantities or order. The store completion switch is separate from the groceries.

Return to the same editor to resume, review or discard an interrupted draft. Drafts remain local. Before switching browsers or updating, export a private copy under **Settings → Privacy & backups**. Restore Update 6 exports only in an Update 6 compatible build. Earlier builds can omit new fields. A Home Screen installation, Safari tab and a separate preview may each show a different library.

**Settings → What's New** searches features by name or purpose. **Replay Tour** starts the optional 20-step Quick Tour. The invitation at the bottom of Today can be dismissed.

See the [Update 6 reliability report](UPDATE_6_RELIABILITY_REPORT.md) for the shopping test, storage limits and iPhone checklist. See the [6.1 investigation](UPDATE_6_1_FINAL_VERIFICATION_REPORT.md) for the original incident and remaining uncertainty.

*Your day. Your path. Your pace.*

A private, mobile-friendly daily planner, focus timer and journal. It runs in a browser with no account or application server. Progress, breaks, creative time and changes of plan all have a place here.

## Stage 5 · The Personal Journey

Open **Today → Quick actions → My Journey**. Journal and Insights also open My Journey. Explore an Adventure Map in a project, plan errands in Planner, keep favorite wins, collect personal guidance and arrange selected memories into private chapters. Settings → My Journey lets you hide tools and choose suggestions.

Under **Settings → Appearance**, choose Light, Dark or Auto. Auto follows the device clock, with light starting at 07:00 and dark at 19:00 unless you choose different times. It does not need location or internet access. Existing appearance choices stay in place.

Export a complete backup before changing builds. Restore Stage 5 archives only with Stage 5 compatible versions. Older builds may drop unfamiliar fields or reject Auto. Never clear a browser profile as an upgrade step. See the [Stage 5 guide and test report](STAGE_5_REPORT.md).

## Stage 4 · The Life Companion

Open **Today → Quick actions → My Life**, or choose **My Life** in Planner or Insights. Explore Life Compass, Future Me, Habit Laboratory, Routine Builder and Connection Keeper. Settings → My Life hides individual tools without deleting their data. Life Compass also opens from the Garden and Weekly Reflection.

Before trying a new build, export a complete backup. This version reads older web snapshots and adds a versioned life section. Restore new exports with a Stage 4 compatible build. Older versions can strip unfamiliar fields. The preview and live site use different browser storage. Keep private copies safe, including letters and information about other people. Sealing a letter controls its display and does not encrypt it. See the [Stage 4 guide](STAGE_4_REPORT.md).

## Stage 3 · The Intelligent Companion

Choose **Help Me Decide** on Today for a short list, or open **Quick actions** to find **I Have a Few Minutes** and **Simplify My Day**. Open a project in Planner and choose **Pick Up Where You Left Off**. Find **My Personal Playbook** in Journal. Settings → Companion tools lets you hide individual tools, disable strategy suggestions and set an appointment buffer.

These tools use local records and work with the existing offline cache. No account, AI service or server is needed. Before switching builds, export your library and wait for saving to finish. Keep a second copy somewhere private. Open new backups only with a Stage 3 compatible version. A previous version could discard the new fields on save. See the [review guide and test report](STAGE_3_REPORT.md).

## Update 5 · Phone testing

See [the phone readiness report](PHONE_READINESS_REPORT.md) for the test results and a real-device checklist. This update is a local release candidate. The public link below points to the previous release.

### Install on a phone

1. Use a trusted HTTPS address. Open it online, wait for the dashboard, then reload once. A development server without the production service worker will not work offline.
2. **Android Chrome** — Open the three-dot menu, select **Install app** or **Add to Home screen** and follow the prompt. A shortcut may open a regular tab.
3. **iPhone Safari** — Open **Share → Add to Home Screen**. Select **Open as Web App** if offered and tap **Add**. Menu names, installation and notification support depend on the device and OS.
4. Launch from the icon online first. Check your data, then enable airplane mode and reopen. The planner, local reminders, journal, saved media, insights, scenes and synthesized sound use local resources. Sharing, downloading updates or opening an external service may need connectivity.
5. If an update is waiting, finish editing, wait for Saving to disappear, close all app tabs and installed windows, then reopen online.

### Backup and recovery

In **Settings → Privacy & backups**, choose **Export backup** for JSON. Where supported, **Export compressed backup** creates a gzip archive of the same JSON including inline photos and voice recordings. Both contain sensitive information. Neither is encrypted. Save a private copy away from your phone and check that the download finished. Repeat before changing devices, clearing browser storage or installing an update.

**Import backup** accepts JSON and supported gzip files. On older devices, expand the gzip file first. Review the date, counts and timer before choosing **Replace my data**. Choose **Go back** to cancel. Replacement includes settings, history and attachments. It does not merge. An active timer counts time from its original start. Re-enable browser alerts and chimes yourself. New exports carry backup format 1, data schema 3 and an ISO timestamp. Legacy versions 1–3 remain readable. Archives are limited to 128 MiB expanded. Even smaller backups may exceed available phone memory.

### Troubleshooting

- **Blank plan after installation** — Return to the original profile or browser and export there. Installed apps can have separate storage. Check that the destination is empty or backed up before replacing it.
- **No alert** — Check in-app reminders, quiet hours, browser permission and the phone’s notification settings. Tap the app to enable chimes after launch. If permission is denied, change the site setting first. For critical times use your phone’s clock.
- **Storage or tab conflict** — Export the unsaved copy. Keep the newer tab’s backup separately. Free space outside the app, close extra tabs and reload. Never clear site data as a first fix. Request persistent storage where available to reduce automatic eviction. The browser can decline.
- **Offline launch fails** — Reconnect, use the correct HTTPS address and open the installed app again. Check storage and private browsing restrictions. Do not remove the installed app before backing up.
- **Media won’t play** — Try the original browser. Codec support varies. Check microphone access only when recording. No recording is required to save text.

## Stage 2 · Immersive Companion

- Open **Focus → Body Double** with no active timer. Choose an open activity from today, a project or an independent session. Set minutes and select Quiet or Guided. A virtual lamp appears on Focus and Today. Guided prompts change at quarter intervals based on elapsed time and pause with the timer. Use Finish and Save progress as usual. Global reminder settings are independent.
- On **Focus**, select **Scenes** beside the current scene name. Deep Focus, Cozy Café, Nature Retreat, Minimal Calm and the original Valley use local artwork or gradients. Press **Play sound** for a generated, filtered noise texture. Adjust the independent volume or stop. Changing scene or leaving Focus stops sound. Returning or reloading stays silent. The timer continues independently.
- Open **Today → Reset my day**. Set a cutoff and minutes between activities. Select energy and press **Suggest an order** to sort flexible work by priority, energy fit and duration. Breaks retain their list positions. The assistant fits activities in sequence around fixed commitments and the active task. Review before and after times, reorder, edit minutes, skip or move to tomorrow. Overflow stays on today's anytime list without a timed reminder. Close to discard or select **Apply new plan**. Undo is available immediately on the confirmation sheet.
- In **Focus → Partner check-in**, choose a phrase or write one. Activity name and elapsed time from the current or most recent session are opt-in. Read the preview before copying or opening device share. Only the displayed text leaves through that action. The app has no recipient list or delivery confirmation. Plan a personal reminder separately in the task editor. Copy the message before opening the reminder draft. Normal reminder restrictions apply.
- **Insights → Life Balance Garden** opens an optional all-time scene independent of the selected reporting period. Creative time grows flowers, Learning a tree, Wellness ferns, Rest and Break a pond, and remaining categories a garden bed. Only saved session milliseconds count. Growth slows logarithmically and reaches full illustration size at ten hours per group. Totals continue indefinitely. Inactivity changes nothing. The landscape is decorative and the text list gives equivalent totals.

Stage 2 keeps snapshot version 3. Optional preferences `room` and `volume` default to Valley and 30 percent. The optional active timer field `companion` records Quiet or Guided. Existing v3 records require no rewrite. Backups include these fields. Garden elements are derived from history. Audio playback, proposed schedules and unsent messages are transient. Room and meadow illustrations were generated for this app. Garden overlays are original SVG and audio is synthesized locally with Web Audio. No live connection or third-party recordings are used.

## Stage 1 · Everyday Intelligence

Open **Today → Quick actions** when you need a starting point.

- **Focus Rescue** shows your current timer or latest session, its progress, unfinished steps, linked note and next fixed commitment. Choose whether to resume, try a step, visit Planner, reset today or take a break.
- **Brain Dump** accepts text and voice. To organize later, open **Thought inbox** or **Journal → Brain Dump**. Split one thought per line or convert a copy into a task, reminder, project or journal note. Set dates and categories in the destination editor. The original stays available until you delete it. Splitting archives the original with its media.
- **Just Two Minutes** starts a standalone step or attaches it to a task. Change the duration before starting. At the end, stop, extend or complete the step. Completing a linked step leaves the parent open.

In **Planner → Time budget**, set your waking hours. An end time at or before the start rolls into tomorrow. Expand a colored category to inspect its activities. Fixed commitments take precedence over rest and then flexible time. Untimed activities contribute to demand without consuming a slot. Logged time follows the calendar date when a session ends. Reset applies to today.

Edit a recurring activity to see the **Time estimation coach**. It takes the median of completed focus times for that activity, excludes values outside half to twice the original median and needs three remaining samples. It rounds up to five minutes. Manual logs, small steps, momentum sessions and ambiguous older records are excluded. Accepting edits the draft. Save to apply.

In **Settings → Everyday support**, disable coaching or enable **Transition rituals**. Enter one step per line and set break minutes to zero to omit the break. After saving progress, skip the checklist or review your plan. Starting a break or task always requires a choice.

Open **Insights** or **Journal → Weekly reflection** with Insights enabled. Review the last seven days, then choose **Continue to journal** to add a voice memo or save written answers. Save before opening planning ideas. Each idea opens a draft for review.

## Update 2

- **Planner → Projects → New project** opens a longer-term plan. Give it a category, dates and milestones. Under **Link activities**, select an existing activity to include its journal notes and session time across repeats and follow-ups. You can link the same activity to multiple projects. Totals reflect current links, including earlier sessions, even before the project start date.
- Open a project to check milestones, see its history, **Add note** (including photos and voice memos), or start **Project focus**. A session contributes time once it is saved. To archive a finished project, open **Edit project & links**, choose **Archived** and save. Find it under **Archive** and change its status to bring it back. Archiving leaves linked schedules untouched.
- In the task editor, **Break it down** adds small steps. The optional Min field sets the initial timer duration. Expand **Small steps** in the activity details to see progress. Checking or reopening a step creates a linked Journal record. Finishing a step leaves the parent open until you explicitly finish it.
- **Energy check-in** limits suggestions to the gap before the next fixed event. Higher priority comes first. High energy favors more demanding or longer activities within a priority, while other levels favor shorter options. Choose a suggestion to review it, or dismiss the sheet.
- **Settings → Reminders** offers a global repeating interval and adjustable advance warning for activities without their own reminder. During a check-in you can keep going, finish, pause, extend or save and switch. Closing a timed session records the elapsed time including any overrun unless you edit it. The timer keeps tracking after zero. Quiet hours suppress prompts. Use **Settings → Encouraging messages** to turn off daily guidance.
- **Insights** includes project time, days with recorded time, repeated postponements, and combined time in the built-in Rest, Break and Creative categories. Select seven days for a comparison with the preceding seven. Scheduled totals reflect the current plan. Missing time entries contribute no logged minutes.

### Updating safely

Export a backup before upgrading. Close other app tabs and reopen online to pick up the new offline cache. If you still see the previous interface, close all app windows and reopen once more. Wait for any Saving… indicator to clear before closing the app. Keep using the same address, browser and profile. Do not clear site data. Version 1 and 2 IndexedDB snapshots and JSON backups open with an empty thought inbox. Version 1 also receives an empty project list. The next save writes version 3. New backups include the inbox, settings and active timer and require this updated app. Older activities and preferences do not need to be re-entered.

## Run it on your computer

1. Install [Node.js 24 LTS](https://nodejs.org/) with npm. Download or copy the project and open a terminal in the folder containing `package.json`.
2. Install the exact dependencies and start the development server.

   ```sh
   npm ci
   npm run dev
   ```

3. Open the local address printed by Vite, normally `http://localhost:5173/`. Keep the terminal running. Press Ctrl+C there to stop it. On subsequent visits you only need `npm run dev` unless dependencies changed.

You don't need API keys or a database server. Open the app through the server. Double-clicking the HTML file won't start it correctly.

## Your first few minutes on the website

- **Today** opens with a labeled sample day. Tap **Sample day** or the profile circle for setup. Enter a name, choose a theme and categories, and turn off sample activities for a blank day. Revisit this anytime under **Settings → Setup & sample activities**. Removing samples keeps personal entries and session history.
- Choose **Add task**, give it a name and a duration, then pick a time to see reminder options. Leave the time blank for an anytime task. Choose **Fixed** for an appointment. You can also add small steps and a weekly repeat rule.
- Select **Start focus** to start timing. The number before you start is your planned focus time. Once you start, it counts down. A late start doesn't shorten your session. The next event stays on the schedule. **Quick focus** also works without a task.
- **Finish** opens a check-in. Choose a result and save. Notes and actual minutes are optional. For timed sessions, the suggested duration is captured when the check-in opens. Adjust it if you stepped away. A partial activity can continue from its details or Journal. Choose **Plan another session** in the activity details to keep the same project history across multiple days.
- **Reset my day** lets you reorder, shorten, skip or postpone open flexible activities. Review the preview, then apply or close. Undo is available immediately after applying. Busy time stays protected. Anything that won't fit stays on today's anytime list.
- Use **Planner** to select dates and edit a task or repeating plan. Fixed events move only through explicit edits. A series change keeps individual exceptions, including edited and completed occurrences. Postponing creates a linked, flexible copy on the following day, or tomorrow for an older activity.
- Try **Energy check-in** to see open flexible activities within your available minutes at or below the selected energy, including activities with no energy requirement. It doesn't estimate your health or change your plan.

## Build, test and install

```sh
npm test
npm run build
npm run preview
```

The first command tests scheduling, reminders, timers, history and backup validation. The build checks TypeScript and creates a publishable `dist/` folder. Preview serves those files locally. **Offline support is enabled in this build**, not the development server.

For automated browser tests, stop the preview server first so port 4173 is free. These tests run against the latest build in temporary browser profiles. They don't use your personal data.

```sh
npx playwright install chromium
npm run build
npm run test:e2e
```

The install step is optional with Chromium at `/usr/bin/chromium`. Set `CHROMIUM_PATH` to use a different local executable. On Linux, Playwright may also require system libraries. The browser suite covers the main workflows, simulated time, permission failures, a synthetic voice memo, offline reload, screen widths from 320 to 1366 pixels and selected automated accessibility checks.

To install, open the production version on HTTPS or localhost, allow one full load online and use your browser's **Install** or **Add to Home Screen** action. On iPhone use Safari's Share menu. Reopen once offline to confirm caching on your device. Close all open app windows and reopen online to pick up a waiting service worker update. Device support varies.

## Data and privacy

- IndexedDB stores your activities, preferences, active timer, history, journal, photos and recordings in this browser profile. The service worker caches app files. Fonts and artwork ship with the app. No ads, trackers, cloud sync or personal media uploads.
- Local data belongs to a browser **origin** (protocol, hostname and port). Development and preview usually have different stores. A new browser, device or host needs a backup transfer. Paths on a shared origin are not a security boundary. Prefer a dedicated origin for sensitive data.
- **Settings → Privacy & backups → Export backup** saves an unencrypted JSON file with your personal information. Store it somewhere private. Make a fresh backup before an import, browser cleanup or device change. Import validates the file and asks before replacing everything. Browser alerts and sound need enabling again. **Delete all local data** clears the app's records after confirmation. It doesn't remove downloaded backups or external calendar events.
- Browser storage can be cleared, evicted or lost. A storage error or conflicting write from another tab stops further edits and offers an export when possible. Use one editing tab at a time. This version keeps one local snapshot, so large media collections increase save time and backup size. Up to four attachments per note, 5 MB each. Recordings stop after two minutes. Audio format and playback depend on the browser.
- Schedules follow local wall time when you change time zones. Session history records timestamps. Elapsed time is reconstructed from timestamps and pauses, including after sleep. A manual device clock change can affect the result. Review local times around daylight-saving transitions. Overlaps are allowed. The editor warns about conflicts on the selected date and Today prioritizes current fixed events.
- This is an organizational aid. It doesn't observe other apps, restrict device use, collect location or make medical assessments.

## Reminders and important appointments

**Settings → Reminders** controls interval prompts, transition alerts, quiet hours, sound and optional browser permission. Browser permission is requested only after pressing the enable button. System notifications use generic text. The app name and alert time may still appear on a lock screen. In-app reminders show activity details. The microphone is requested only when you start a memo. Both features may require HTTPS and an installed app on some devices.

An open app evaluates reminder times, records notices and catches up on recent reminders when reopened. Quiet hours keep notices in the inbox. Background tabs may be throttled. **A closed app or sleeping phone cannot reliably sound an alarm.** Offline caching does not provide a background scheduler. For important events, open the timed activity, choose **Save to calendar (.ics)**, import that occurrence in a trusted calendar and verify its alert, or set a separate alarm. The file uses local time and the chosen lead time (15 minutes by default). It does not sync edits or cancellations.

## GitHub Pages

[Live app](https://blameitonchris.github.io/ADHD/) · [Repository](https://github.com/blameitonchris/ADHD)

GitHub Pages publishes the root of the `gh-pages` branch. Changes to main do not deploy the website. For an authorized release, run the tests and production build, then publish only the contents of `dist` and retain `.nojekyll`. Verify offline reload under `/ADHD/`. Vite uses relative links and the service worker uses the deployed folder as its scope.

## Source guide

- `src/core/model.ts` defines the saved format and validation with Zod.
- `src/core/time.ts` and `schedule.ts` handle local dates, recurring plans, individual changes, suggestions and reset previews.
- `src/core/timer.ts`, `insights.ts` and `reminders.ts` handle sessions, summaries and reminder delivery.
- `src/core/storage.ts` performs atomic IndexedDB writes, detects stale revisions and validates backups.
- `src/ui/` contains the React views, dialogs, settings and shared application state. `src/style.css` covers themes, typography and responsive layouts.
- `vite.config.ts`, `src/worker.js` and `public/` provide the offline shell, artwork, icons and manifest.
- `tests/` contains Vitest logic tests and Playwright browser checks.

See the [feature checklist](FEATURES.md) and [roadmap](ROADMAP.md) for scope and future work.
