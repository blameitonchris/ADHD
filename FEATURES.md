# Feature checklist

## Stage 10 · Nourish & Make ADHD Yours

- Food Journal, favorite portions and meals, photos, opt-in nutrition, prompts, daily and weekly summaries.
- Meal planning with repeat days, per-task alerts, snoozes and a separate log. Talk It Out review and selected ingredients for shopping.
- Central visibility switches, keyboard reordering, layout previews and the original three favorites.
- Nine discovery cards, a 24-lesson guide and a 12-step practice route.

## Stage 9 · Voice Everywhere

- Talk It Out recognizes multi-store lists, quantities and proposed moves. Review before saving. Brain Dump can pass editable text to a new capture.
- Shopping review supports store changes, check and undo, quantities and guarded removal. Existing trips remain in Smart Errand Bundling.
- Six searchable cards, 16 lessons and nine connected practice steps explain local tools and external requirements.
- Native Shortcuts compile in the unsigned development build. Alexa and account sync are unactivated. See [availability and testing](STAGE_9_VOICE_EVERYWHERE_REPORT.md).

## Stage 8 · development branch

- Today → My Favorites lets you pin up to three tools, reorder them, restore defaults or hide the row.
- Planner → Smart Errand Bundling → saved trip has labeled checkboxes, visible completed items and a collected total. Individual checks and stop completion remain independent.
- Settings → Help & Support includes Gentle Comeback, Report a Problem, Apple Calendar information and Sync & Devices. The native calendar preview needs user permission. The web retains calendar export. Sync status is local only.
- Show Me Around → Stage 8 has nine lessons. Make ADHD Your Own connects six steps. What’s New adds six searchable cards with availability information.

[Stage 8 test guide](docs/stage8/TESTING.md) · [Safety Net and backup instructions](docs/stage8/LOCAL_DATA.md)

## Apple extension preview

The iPhone target includes small, medium and large Home Screen widgets, circular, inline and rectangular Lock Screen widgets, a focus Live Activity with Dynamic Island presentations, seven App Shortcuts, optional device-owner authentication and optional on-device note suggestions. See [privacy and practice](IPHONE_PRIVACY_AND_TUTORIAL.md) for prerequisites and fallbacks. Device testing is pending.

## iPhone development build

- Optional native local alerts for scheduled tasks, preparation, transitions, focus and follow-ups. Generic previews by default.
- Confirm a shopping stop from one location fix or a saved point. Set a radius and review or remove arrival alerts.
- Settings shows permission states and opens iOS Settings. The Safety Net distinguishes app storage from Safari. Export uses the share sheet.
- [Using ADHD on Your iPhone](IPHONE_PRIVACY_AND_TUTORIAL.md) retains 15 guided steps. Make the Most of Your iPhone adds 14 lessons and From Siri to Your Lock Screen adds seven. Find them in What’s New. Real delivery and recording still need device tests. The following browser features remain available on the website.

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

## Stage 6 · Show Me Around

- A permanent compass opens search, common questions, What’s New, an eight-step introduction and thirteen chapters with 86 guided stops.
- The spotlight highlights real controls. The example outing lets you try checking an item without changing your own shopping list.
- Pause, continue, restart chapters and see completed chapters. Progress travels in compatible backups.
- Open How it works on a What’s New card for a chapter shortcut. Try it takes you to the tool itself.

## Update 6 · Reliability and discovery

- Store-specific checklists, quantities, check and uncheck, reorder, edit, remove, separate stop completion and explicit save. Existing free-text errand lists remain visible.
- Saved, active, paused and finished outings in one place. Confirm deletion of an unscheduled saved outing without deleting individual errands.
- Commit confirmations, failure recovery and conflict-safe exports. Draft prompts in outing, errand, task, project, journal, project note and Brain Dump editors.
- Local search, stage and category filters, real feature links and eight optional tour steps. Open them again in Settings.
- JSON and gzip carry the snapshot including drafts, shopping items and tour preference. Backups are private, unencrypted files.

## Stage 5 · The Personal Journey

- [x] Adventure Map with four illustrated routes, live project milestones, task and step references, optional media and manual effort notes.
- [x] Smart Errand Bundling with linked occurrences, saved outings, ordered stops, entered travel minutes, itinerary controls and single activity scheduling.
- [x] Little Wins Vault with manual capture, favorites, search, filtering, optional prompts and chapter links.
- [x] Personal Operating Manual with ordered sections, live references, pinned and archived entries, text export and confirmed deletion.
- [x] Your Life in Chapters with selected memories, editable dates, cover photos, text view, recaps and selective plain text export.
- [x] Auto appearance with custom local times, resume and clock changes. Existing manual modes remain available.

## Stage 4 · The Life Companion

- [x] My Life menu and five independent visibility switches.
- [x] Life Compass with opt-in mappings, priority, target shares, overlapping time accounting, previous periods and accessible text.
- [x] Future Me with date and milestone delivery, optional early opening, media, archive and private alerts.
- [x] Habit Laboratory with personal observations, pause, findings and confirmed conversion to routines and Playbook entries.
- [x] Routine Builder with essential steps, short alternatives, daily or weekday plans, guided focus, progress and history.
- [x] Connection Keeper with optional dates, private reminders, photos, profile export and Planner links.
- [x] Versioned local records and inclusive JSON and gzip backups.

## Stage 3 · The Intelligent Companion

- [x] Help Me Decide ranks real open activities and estimated steps with reasons, an optional linked strategy and room to recharge.
- [x] Memory Bridge combines linked history, notes, pinned attachments, unfinished steps and a project timer. Next Time notes are stored in Journal.
- [x] Personal Playbook stores searchable, editable, pinnable strategies with tool links and optional private reflections.
- [x] Simplify My Day protects commitments, shows original and proposed times, and supports cancel, confirmation and immediate undo.
- [x] Waiting Mode supports presets, custom minutes, an adjustable buffer and linked focus history.
- [x] Optional tool switches and versioned local settings are included in both backup formats.

## Update 5 · Phone readiness

- [x] Mobile safe-area spacing, larger touch controls and scrollable dialogs. Phone installation guide in Settings.
- [x] Scoped offline shell, waiting-update notice and restart test. Installed phone behavior still needs real-device tests.
- [x] Browser permission status, generic system alerts after successful persistence, timestamp catch-up and quiet hours.
- [x] Dated JSON and optional gzip export with embedded attachments, validated preview, duplicate checks and replacement confirmation.
- [x] Optional persistent storage request, storage failure recovery and privacy guidance.
- [x] Journal pagination, deferred media loading, cached calculations and slower idle updates.
- [ ] Physical iPhone and Android acceptance. See [phone readiness](PHONE_READINESS_REPORT.md).

## Stage 2 · Immersive Companion

- [x] Quiet or guided virtual Body Double linked to tasks, projects and saved sessions.
- [x] Smart schedule suggestions with energy ranking, protected commitments, transition gaps, cutoff, preview and immediate undo.
- [x] Five offline scenes, user-started ambient sound, volume and stop.
- [x] Selective partner update preview, clipboard, supported native sharing and local reminder drafts.
- [x] Optional lifetime garden with five illustrated groups and accessible time totals.

## Stage 1 · Everyday Intelligence

- [x] Focus Rescue with session context, unfinished steps, notes and the next fixed appointment.
- [x] Brain Dump with voice, editing, splitting, conversion, processing and archiving.
- [x] Time budget with waking hours, overlap accounting, activity details and overload guidance.
- [x] Optional local estimation coach with sample counts and editable suggestions.
- [x] Adjustable momentum timer with completion, stop and extension choices.
- [x] Optional transition checklist, break timer and next activity review.
- [x] Weekly reflection with project time, milestones, repeated postponements, optional prompts and Journal integration.
- [x] Version 3 backup and migration from both earlier formats.

## Update 2

- [x] Expandable step progress, optional minute estimates, manual check-off history and linked timers.
- [x] Energy and priority ranking capped by the next fixed appointment, with explanations.
- [x] Repeating global prompts with pause, finish, switch and extension controls. Adjustable advance warnings and planned versus elapsed time.
- [x] Planner projects with milestones, status, dates, activity links, focus, media notes, history, time totals and reversible archiving.
- [x] Recorded days, seven-day comparisons, category and project summaries and repeated postponements.
- [x] Optional context-aware Today guidance using deterministic rules.
- [x] Version 1 data and backup migration, historical version 2 export and offline project use.

## The day

- [x] Today opens first with a local date, time-based greeting, optional encouraging text and a labeled sample plan. Profile setup lets you personalize the greeting, theme and categories, clear samples and add a first task.
- [x] The featured activity shows its time window and planned duration. During a session it shows the live countdown, progress and elapsed time. Upcoming events show the wait until they begin.
- [x] Today's timeline has completion counts, activity details, an anytime list and a progress bar. Add tasks or start a standalone timer directly from Today.
- [x] Reset my day protects fixed activities, current focus, completed items and journal history. Reorder and shorten flexible activities, skip or postpone, preview the result, apply it and undo immediately.
- [x] Optional energy suggestions use task duration, available time and a self-selected energy level.

## Planning and focus

- [x] Day and week navigation, fixed appointments, flexible or untimed tasks, editing, date and time changes, overlap warnings, priority, notes, personal categories, icons and colors.
- [x] Repeat on selected weekdays every 1–52 weeks with an optional end date. Edit or delete an occurrence or the repeating plan. Existing exceptions and recorded history are protected.
- [x] Create, rename, reorder, check off, time and remove small steps.
- [x] One persistent focus session, pause, resume, stop with confirmation, finish early, extend by 5, 10, 15 or custom minutes and check in when planned time ends.
- [x] Optional focus interval prompts and five-minute warning, transition notices, task-specific lead times, inbox, quiet hours, optional chime and browser alerts where supported.
- [x] Single-event calendar export for external reminders. Read [the limitations](README.md#reminders-and-important-appointments) before relying on alerts.

## Reflection and local data

- [x] Completed, partial, postponed and skipped outcomes. Optional actual duration and free-form reflection. Resume partial progress or plan another linked session.
- [x] General and task-linked journal entries, editing, confirmed deletion, activity filters and timestamped session history.
- [x] Local photos and short microphone recordings in supported browsers, including permission failure messages and backup transfer.
- [x] Optional Insights for selected dates, with planned and actual totals, completed count, category breakdown and daily patterns.
- [x] Local IndexedDB storage, JSON export, validated import with replacement confirmation and confirmed erasure.
- [x] Installable manifest, icons, locally bundled fonts, production offline cache and connection indicator.

## Usability and checks

- [x] Forest and cream palette, dark theme, adjustable type, keyboard controls, dialog focus handling and reduced motion.
- [x] Automated logic and Chromium workflow tests, including screen-size checks, offline reload, permission failures and selected accessibility scans.
- [ ] Real-device testing, assistive technology review and real-world notification delivery checks remain on the [roadmap](ROADMAP.md).
