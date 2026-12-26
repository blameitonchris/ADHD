# Stage 7 — The Everyday Companion

## Evidence note

The linked screenshots are original historical captures recovered from the project archives. Full galleries and historical run logs are omitted from this repository. For current UI and checks see the [Stage 8 test guide](docs/stage8/TESTING.md).

**ADHD — All Days Have Direction**  
Your day. Your path. Your pace.

## Try it in one minute

1. Open **Today → Quick actions → Talk It Out**. Type “Tomorrow call Sam for 10 minutes at 2 pm, and buy apples at the market”.
2. Choose **Organize My Thoughts**. Check the date and time, then the store. Edit, remove or save a single item, or confirm both. Until approval only the draft is stored.
3. Look in **Planner** for the call and **Planner → Smart Errand Bundling → Saved outings** for the apples. An outing can be scheduled separately.
4. Choose **Today → Quick actions → At a Glance**. The call appears when it is next in your schedule. Open **Settings → Always in View** to show names or choose the startup screen.
5. To practice without changing your schedule, choose **Show Me Around → Try From Thought to Action**.

## Talk It Out

Access also appears in Planner, Brain Dump and blank task and project forms. The original text stays available during review. Discard suggestions to edit the text before saving. Save draft to return later, or save directly to Brain Dump. After individual approval the remaining draft excludes saved proposals. To keep the original after final approval, enable the Brain Dump option. Edit saved records in their destination tools.

**Speech and consent.** The app checks standard SpeechRecognition and webkitSpeechRecognition. It requests local processing only when the browser reports an available US English pack and exposes processLocally. It does not install a pack. Other recognition requires accepting the external-processing warning before starting. Browser permission is separate. Stop to edit the text or cancel to revert that listening session. Closing the screen aborts recognition. No paid service, API key or app-operated upload was added. Browser services can process audio externally after consent. Keyboard dictation follows device policies. Typing works locally. Voice note opens the existing Brain Dump recorder where supported and stores audio separately without transcription.

**How suggestions work.** The English rules in src/core/talk.ts recognize common actions, selected conjunctions, simple shopping lists, stores, explicit durations, today, tomorrow, ISO dates and explicit times. Use separate lines for complex requests. A date can carry forward to following items. Check it when changing days. “At three” needs confirmation. Missing task durations require a choice. A reminder uses the chosen start time. Notifications depend on permissions, app state and quiet hours. The parser can miss unfamiliar wording, punctuation, compound store names and dates. Review up to 100 proposals per batch. The editable capture limit is 20,000 characters. This is rule-based parsing and no generative AI is connected.

**Connections.** Choose Save as to change the destination. A task can link to an active project. Save a new project first if you want to link another suggestion to it. Preparation appends a Mission Ready step and Obstacle records a Friction Detective entry against a chosen activity or project. Try “Routine: Morning, wash, dress, feed cat” to review the step order. What-If Machine compares openings against saved activities. Check other unsaved proposals separately. New shopping stops use the displayed 15-minute estimate. A new trip groups shopping by date. Existing saved outings can be selected.

## Always in View

[At a Glance](https://blameitonchris.github.io/ADHD/#glance) reads the existing schedule, open items and Focus timer. It prioritizes active focus, then current scheduled work. Up next looks at today and tomorrow and can fall back to the next fixed event. The appointment preview uses the existing recurring-event lookup. Compact focus, pause, resume, quick task entry and Talk It Out use the same records. The foreground clock uses timestamps and recalculates after returning. A closed or suspended page cannot guarantee live updates.

Today remains the default. Startup, compact layout, names, appointment titles, notes, countdown, appointment visibility and actions are optional. Names and notes start hidden. Categories and times can still be visible. The privacy controls apply to this view, not access to the rest of the app. The manifest offers a #glance shortcut on supporting launchers. A bookmark works independently. See [native widget roadmap](NATIVE_WIDGET_ROADMAP.md) for WidgetKit, modern Android and private data sharing.

## Learning and discovery

The 13th chapter adds 11 steps to the earlier 75. The eight-step Quick Tour remains available. Separate lessons and the seven-step connected walkthrough use isolated sample data, including a paused timer. Practice never starts the microphone. The original chapters retain their order and have related guidance. What’s New now derives its count from 22 records, with a Stage 7 filter, descriptions, examples, links and tutorial launches. Search also recognizes ordinary requests like “what’s next?” and “help me organize my thoughts”.

## Saving, backups and offline use

The existing version 3 snapshot accepts an optional glance preference. Older libraries open without an automatic startup change. A Talk It Out draft uses the existing drafts collection. Reopen the same tool to recover it. Safety Net shows storage status and draft count. Approved records and draft removal share a validated IndexedDB transaction. Confirmation follows commit. Repeated clicks are guarded, and matching open tasks and repeated pending shopping items have duplicate checks. On failure keep the tab open, retry when offered or export a copy. Another tab’s newer revision must be resolved before replacing data.

Load online once before trying offline. Typed organization, existing plans, timers and the tutorial work from cached files and local data. Recognition may require connectivity. Settings exports include drafts, approved records, preferences, retained originals and saved audio. Backups are private, unencrypted files. Keep them safe, verify the download and export the current library before restoring, since import replaces it. Use Stage 7 or later to preserve the new preferences. Separate browser profiles and installed apps can have separate libraries.

## Verification

| Check | Observed result |
|---|---|
| Production | TypeScript and Vite passed. The JavaScript bundle is about 670 kB before compression. Vite emitted a chunk-size warning. |
| Unit and data | 60 tests passed, including local date rollover, ambiguous time, routine order, duplicate prevention, linked projects, preparatory steps, obstacles, migration and backup round trips. |
| Existing browser suite | 87 tests passed in Chromium during implementation. Coverage includes offline edits, timers, reminders, Journal, Stage 6, earlier migrations, backup restore and all spotlight steps. |
| Final targeted rerun | 16 passed, including five Stage 7 tests and 11 tutorial and Stage 6 regressions. These overlap with the earlier suite. |
| Two-store regression | Walmart and Big Y retained all seven items under the correct stops across navigation, reload and process restart. Checks, edits, quantity and restored outing data passed. |
| Voice and recovery | Simulated local recognition, cancellation, editing, denied access and unsupported speech passed. Offline capture, no external page requests in that test, quota failure, retry and double-click protection passed. No real voice recordings were used. |
| Glance | Startup and privacy, offline reload, suspend/resume simulation, compact mode, appointment update and a running timer across capture passed. The existing Auto theme tests passed. |
| Desktop WebKitGTK | At 390 × 844 the typed two-item plan was reviewed and saved, then At a Glance opened. WebKit ignored the interactive-widget viewport hint. |
| Phone layouts | 64 Chromium screenshots across four sizes and two themes. No horizontal document or dialog overflow was reported by the capture script. Long forms and small-screen instructions can scroll. |

The first permission-denial test caught a disabled text editor after an immediate error. The corrected test passed. The sample sentence also uncovered a stray proposal before “appointment” which is now covered by a regression test.

### Screenshots and reproduction

[Capture](screens7/Dark-375-capture.png) · [Transcript](screens7/Light-390-transcript.png) · [Review](screens7/Light-390-review.png) · [Glance](screens7/Dark-390-glance.png) · [Compact](screens7/Light-320-compact.png) · [Privacy](screens7/Dark-430-privacy.png) · [Tutorial](screens7/Dark-320-tour.png) · [What’s New](screens7/Light-375-news.png)

Use npm test, npm run build and npm run test:e2e. Serve dist on port 3000 and run node tests/screens7.mjs with Chromium installed at /usr/bin/chromium. The script uses synthetic data at 320 × 568, 375 × 812, 390 × 844 and 430 × 932 in Light and Dark.

### Still to verify

Chromium emulation and desktop WebKit do not establish iPhone compatibility. Test Safari and a separately installed Home Screen app on real hardware. Use synthetic text, deny and allow microphone access, stop and cancel speech, check keyboard dictation and background interruptions, rotate with the keyboard open, try VoiceOver and larger text, reopen offline and verify backup files in Files. Check launcher support separately on Android. External recognition behavior, actual local speech availability, physical device permissions and locked-screen behavior remain unverified.

Next priorities are device testing, performance measurements on large media libraries, and better recognition of everyday wording using reviewed examples. Native widgets, automatic background updates and cross-device sync are deferred. No changes were made to the Jelly Bean project.
