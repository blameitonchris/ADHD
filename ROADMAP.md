# Roadmap

## Stage 10 follow-up

Check the installed iPhone web app with VoiceOver, keyboard dictation, time-zone changes, low storage, photo formats and notification permissions. Verify native alert reconciliation on device before any signed release. Keep sensitive tracking optional. Retain local-only defaults.

## Stage 9 follow-up

Validate the [account setup](CONNECTED_SHOPPING_SETUP.md) with two sandbox users after approval. Verify Amazon invocation, consent, recovery, expiry, security and household behavior. Test Shortcuts on the partner’s authorized iPhone. Prepare native secure sign-in separately. Certification, paid infrastructure and distribution each require owner approval.

## Stage 8 release gates

Follow the [Stage 8 report](STAGE_8_POLISHED_COMPANION_REPORT.md) and [Stage 8 test guide](docs/stage8/TESTING.md). Complete signed phone testing, accessibility review, Calendar permission and recurrence checks, notification delivery, upgrade and app-group tests before release. Profile Planner navigation on older phones. Keep synchronization local until a provider, identity model, private storage and recovery tests are approved. See [Safety Net and backup instructions](docs/stage8/LOCAL_DATA.md). Website deployment and Apple distribution require separate approval.

## Apple milestones

1. Use the [cloud simulator workflow](IPHONE_CLOUD_BUILD.md) for unsigned validation.
2. Test the new widget, Live Activity, Siri, model and lock integrations on signed hardware. Review privacy and energy use with a large library.
3. Finalize the app, extension and group identifiers before an authorized [TestFlight beta](APPLE_STORE_READINESS_CHECKLIST.md).

## Stage 7 follow-up

Test speech consent, interruptions, offline launch, keyboard and VoiceOver on physical iPhones in Safari and installed mode. Measure large-library draft performance and test more everyday phrases.

[Stage 7 verification](STAGE_7_EVERYDAY_COMPANION_REPORT.md) · [Widget feasibility](NATIVE_WIDGET_ROADMAP.md)

## Update 6.2 · Device validation

1. Follow the [iPhone checklist](evidence62/iPhone-checklist.md) on a separately approved test hostname. Verify spotlight placement under rotation, large Dynamic Type, VoiceOver and keyboard changes.
2. Repeat resume and practice in Safari and from the installed icon. Check that each environment retains its own progress. Measure long-session save time with a large media library.
3. Keep new chapter steps in src/ui/chapters.ts. Use stable data-guide attributes, add a missing-target test and include new optional features in search.

## Reliability follow-up

1. Repeat the shopping scenario in iPhone Safari and as an installed Home Screen app. Test each library independently with synthetic data.
2. Test app switching, termination, accessibility with VoiceOver, older iOS versions, low storage and real offline relaunch. Check backup downloads in Files.
3. Measure memory and save latency with large draft attachments. Consider separate media storage and split bundles only after testing upgrade and offline behavior.
4. Evaluate more draft editors and an optional cross-editor recovery list. Keep protecting newer edits and never auto-merge libraries.

## Stage 5 follow-up

1. Review maps with long routes, large text, keyboard navigation and physical phone screen readers. Measure initial load, memory and battery use on lower-end hardware.
2. Evaluate splitting the growing JavaScript bundle while preserving complete offline precaching and safe updates.
3. Consider multi-day outing support with explicit conflict previews. Keep routing and location access optional.
4. Explore local print layouts and selected-media chapter exports with separate attachment consent and exact previews.
5. Test archive transfer between physical browsers, especially different audio codecs.

## Stage 4 review

1. Check the five My Life tools on physical devices, including large text, screen readers, voice recording, and offline reopen after sleep.
2. Explore per-occurrence area mappings, more precise pause intervals and calendar-month comparisons.
3. Test the largest expected private archives on constrained phones. Consider optional encrypted backups with a carefully designed recovery experience.
4. Evaluate custom short-step durations, conflict previews and day-specific template overrides before adding more scheduling complexity.

## Stage 3 review

1. Review the five tools with realistic schedules on small phones and tablets. Check announcement order with VoiceOver and TalkBack.
2. Test large project histories and backup transfer between physical devices. Confirm browser-specific audio playback.
3. Evaluate a longer undo window with revision checks and user-selected deferral dates. Keep every schedule change opt-in.
4. Consider a project-wide view of older incomplete occurrences and explicit estimates for milestones if users need them.

## Update 5 release gates

1. Run the [phone test checklist](PHONE_READINESS_REPORT.md) on Android Chrome, iPhone Safari and installed versions. Record OS, browser, device and outcomes. Check downloaded backups in Files and cross-device audio playback.
2. Measure memory and battery on a midrange phone with a realistic journal. Investigate chunked media storage and recovery before supporting large archives. Keep existing records until migration and restore are verified.
3. Review dedicated hosting and HTTP response headers. Test an update over an existing install in staging before publishing.
4. Decide whether reliable closed-app reminders justify native scheduling or consent-based push. No service, fees or accounts are enabled here.

## After Stage 2

- Test audio routing, interruption recovery and native share sheets on physical iOS and Android devices. Review the garden with users who rely on custom categories.
- Future shared sessions would need a separate authenticated service. Keep local timers independent. Offer expiring invitations, mutual acceptance, per-session permission for each visible field and clear indicators of who is connected. Let either participant leave, block or revoke access immediately. Expire presence when disconnected and delete temporary session data. Never upload journals, recordings, location or calendars for this feature.
- For future partner delivery, require explicit recipient approval and confirmation of each outgoing message. Keep notification consent separate. Distinguish sending, confirmed delivery and failure. Current sharing only opens the system share sheet or copies plain text.

## After Stage 1

All seven Everyday Intelligence tools are available for private review. Before wider release, test real-device recording in Brain Dump and weekly reflections, check whether coaching appears often enough and gather feedback on the transition checklist. Consider draft recovery for unfinished reflections and clearer hobby reporting for custom categories.

## Continuing work from Update 2

- Try the global focus interval on real devices before adding per-activity overrides. Task-specific scheduled reminders already work independently.
- Gather feedback on projects before adding milestone deadlines or dependencies. Current activity links include the full activity history. Date-limited links would need explicit rules for past time.
- Consider separate recreation tags for custom categories. Current summaries use the built-in Rest, Break and Creative categories to avoid guessing what a task means to someone.

## Before broader use

1. **Test on physical devices.** Try installation, cold launch offline, sleep and wake during a focus session, microphone and photo permissions, sound and notification delivery on iOS Safari and Android Chrome. Check Safari and Firefox media playback. Automated Chromium checks cannot establish device behavior.
2. **Review accessibility with users.** Test VoiceOver, TalkBack, keyboard-only use, large display scaling and contrast over landscape artwork. Ask people who find transitions difficult to try onboarding and a mid-day reset. Automated checks cover only a subset of accessibility.
3. **Harden large journals and recovery.** Separate media blobs from the main snapshot, add storage estimates, incremental backups and migration tests for future versions. Current JSON backups include media and can become large. Consider an opt-in encrypted backup after designing a safe recovery experience.
4. **Expand scheduling.** Add optional monthly rules, holiday exclusions, explicit time zones for travel, move-one-and-following edits and conflict review across a series. Keep fixed appointments protected. Current recurring rules follow the local week and preserve per-day changes.
5. **Improve multi-tab editing.** Offer a live refresh and a review of conflicting changes. Currently the app stops a stale tab from overwriting the current revision and offers export and reload.

## Features needing explicit privacy decisions

- **Reliable background reminders.** Review native scheduling on the user's device first. A server push option would require a backend, device subscriptions, consent, secure deletion and delivery testing. The current browser app reconciles timestamps while open and after wake. Use a separate alarm or import the calendar event for important commitments.
- **Optional location prompts.** Keep permission handling outside the planner. A future opt-in native provider could turn a saved-place transition into a reminder candidate with an ID, time and message, then use the inbox and quiet-hour delivery logic in `src/core/reminders.ts`. Avoid storing a travel history or exposing coordinates in notification text. Provide revocation and deletion before enabling the feature. No location permission is requested today.
- **Calendar integration and device sync.** Calendar read/write access and cross-device storage would introduce external services and conflict handling. The first version supports one-way event files and manual JSON transfer. Keep local-only operation available.
- **Optional planning assistance.** Start with reusable step templates. Consider AI suggestions only with explicit consent, data minimization and user review. Never move a fixed event automatically or infer a diagnosis.

## Stage 6 follow-up

Validate the connected Dinner walkthrough on physical iPhones. Extend single-activity comparisons to multi-day proposals, with explicit review of each moved task. Measure checklist performance on large recurring calendars. See the [current limits](STAGE_6_PROACTIVE_COMPANION_REPORT.md).
