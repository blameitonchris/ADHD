# All Days Have Direction · TestFlight plan

## Stage 8 candidate · no distribution

Use the [Stage 8 test guide](docs/stage8/TESTING.md) in addition to this plan. Focus on checkbox persistence, calendar permission changes, unexpected reminders, safe upgrades and offline reopening. Report through Settings → Help & Support → Report a Problem. Remove personal text and inspect the preview before sharing. Signing, upload and tester invitations remain pending.

**Draft beta information** — Build 1.0 (1) is the current development version. No beta was uploaded, approved or distributed. Confirm the next unused number in App Store Connect before signing. Set CURRENT_PROJECT_VERSION to that number in both targets. Increment it for every later upload.

**Beta description** — Plan a day, start a focus session and pick up where you left off. Please try a shopping trip, a small plan and one interruption. Check which iPhone features are available on your phone. Use made-up information.

**Build notes** — Test optional widgets, Live Activities, Shortcuts, local suggestions, planner lock and permissions. Check that shortcuts open drafts and that declining permissions leaves your core planner usable. This build has its own library separate from Safari. No login or automatic data transfer is required.

**Review notes** — Start with Today's Add task. Open Settings → What's New for the guided examples. Permission prompts follow user actions. A real entry alert requires a confirmed point and enough separation to exit and re-enter. To review without movement, create two stores, review the destination screen and leave alerts off. Apple Intelligence needs compatible language, OS, settings, hardware and model availability. Basic planning works without it. Owner must supply the legal developer name, support email, review contact and privacy policy. First external builds normally require Beta App Review. Use an approved build and obtain owner consent before inviting anyone.

## Tester checklist

Use a disposable library. Export and verify a backup before updates. Never remove an installation that has the only copy of your records.

- [ ] Launch online and again in airplane mode. Check that the new library starts empty. Add, edit and reschedule an activity. Relaunch and verify it. Run Show Me Around and skip, pause and resume practice.
- [ ] Allow or decline notifications. Change access in Settings and return. Check appointment, preparation and focus alerts on a locked phone. Check generic versus named previews, quiet hours, time-zone changes, repeated tasks, editing and deletion.
- [ ] Save a shopping trip. At Walmart add dog food, paper towels and laundry detergent. At Big Y add milk, eggs, bread and vegetables. Close and reopen. Check paper towels and eggs. Edit dog food to dry food and milk to whole milk. Reopen offline and confirm all seven items, names and checks under the correct stores.
- [ ] At a safe, known location confirm your actual reading, radius and arrival alert. Test denial and approximate access. Leave and re-enter on foot when safe. Open the alert, finish the stop and verify cancellation. Do not send coordinates in feedback.
- [ ] Join the App Group through an authorized signed build. Try all widget sizes, no schedule, generic summaries, times only and optional names. Edit an appointment and check the refresh. Tap with the app open and closed. Compare your timeline after a time-zone change.
- [ ] In Shortcuts try Add a task, Start focus, Check my day, Open today, Shopping trips and Talk It Out. Confirm a 25-minute focus session. Pause, resume, extend, lock and reopen. Compare At a Glance with the Live Activity and Dynamic Island if supported. Finish and cancel separate sessions. Verify removal.
- [ ] On a supported device review an ambiguous Talk It Out note, cancel suggestions, approve a corrected item, add a single suggested step and query a schedule. Confirm the original is preserved and invented dates never get silently saved. Repeat with Apple Intelligence off. Check manual entry.
- [ ] Turn on Private Access. Cancel a prompt, test passcode fallback and background the app with Journal open. Inspect the app switcher. Check backups, widget visibility and alerts separately.
- [ ] Export to Files and find the file. Restore a disposable copy. Test a newer build over the previous build without uninstalling. Verify drafts, photos, timers and privacy choices. Confirm restore resets optional sharing.
- [ ] Check large text, VoiceOver, reduced motion, contrast, dark and light themes, keyboard and touch reachability. Report slow screens or excessive battery use. Developers should profile startup, large libraries, memory pressure, low storage, model latency and energy with Instruments before a release.

## Feedback form

- iPhone model and iOS version
- App version and build number
- What you were doing, including relevant permission choices
- What happened and what you expected
- Can you repeat it? Include steps and any error text
- Optional screenshot with names, notes, locations and account information covered

Send through TestFlight feedback. Never send a backup or private journal. Developers should triage unexpected disclosure, missing data, duplicate writes and crashes before expanding the beta.
