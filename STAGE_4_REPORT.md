# Stage 4 · The Life Companion

This is a private review build of the original web app. No GitHub push, public deployment or Android project change was made. The preview uses a separate browser storage location from the live site.

## Getting started

Open Today → Quick actions → My Life. Planner and Insights also offer My Life. The six primary destinations are unchanged. Settings → My Life lets you hide each tool independently. Hiding keeps records intact and stops new letter or connection alerts for that tool. Existing Planner items remain on your schedule. An active guided timer can still be finished.

### Life Compass

Add a custom area or choose an optional starter. Set a color, Low, Medium or High priority and, if useful, an intended percentage. Combined targets cannot exceed 100%. Choose categories and activity groups, including projects. You can also assign a group in Activity details. Edit, reorder or hide areas at any time. Mappings apply retrospectively. A direct link takes priority over project membership, then the category applies. Conflicting project areas and unknown links without a mapping appear as unassigned.

Choose the last seven or thirty days. Select a sector or its matching numbered button. Every row shows recorded time, percentage, planned time, intention and difference from the preceding equal period. The compass includes hidden time in the denominator. Only recorded sessions contribute to actual time. Elapsed minutes are placed immediately before the recorded end, clipped to the period and counted once. Earlier intervals take precedence in overlaps. Individual pause boundaries are unavailable, so this is an estimate for overlapping paused sessions. Planned minutes are summed separately by activity date, excluding skipped and postponed occurrences.

Weekly Reflection and Life Balance Garden link here. Garden keeps its existing lifetime category totals. Suggestions are opt-in, based on high priority and an explicit target. Dismiss turns them off. Open Planner, Help Me Decide, Connection Keeper or the Playbook to act on your own priorities.

### Future Me

Write to yourself with text, a photo or a short recording. Choose a local date, an interval in days or months, or an actual project milestone. Month ends clamp to the final available date. A milestone requires a recorded checkmark. If a linked milestone disappears, edit the letter to select another. The library checks on return, so passing a date while the app is closed still makes a letter available. You can allow early opening, archive, restore, edit or delete. Opening is recorded separately from readiness.

The reminder inbox shows only a generic message. Editing a sealed letter requires acknowledging that it reveals the contents. A seal is a personal preference. Anyone with access to the browser or a backup may be able to read it.

### Habit Laboratory

Create a trial, choose an activity or routine if useful, and enter dates, frequency, questions and notes. Start a focus session, open routines or prepare an editable Planner activity. Check in when you like. Record how it felt, helpfulness, a rating or a voice note. The dots represent entries, with filled dots for tries. The summary counts distinct local dates tried and helpful responses among tries. These are personal observations. No streak, diagnosis or causal inference is calculated.

An end date prompts review. You control pause, resume and completion. Save a finding to revisit it later. Confirm to copy it to the Personal Playbook, or convert the experiment to a one-step manual routine and edit it. The saved conversion link prevents a second conversion. Conversion never schedules a task by itself.

### Routine Builder

Add and reorder steps. Set notes, optional minutes, energy, icon, category and area. A short option uses only essential steps. Save a version creates an independent manual copy. Daily and weekday schedules use a single recurring Planner series, with the full duration feeding the time budget. Untimed steps reserve one minute. Manual routines have no scheduled event. Use the builder for routine schedule edits. Check Planner for conflicts before starting. Changing a repeating template can alter generated past plans, while saved exceptions and focus history are retained.

Start from the builder or a scheduled activity. The guided view uses the shared Focus timer, shows the next step, offers pause and skip, and saves a snapshot of step outcomes with the session. Close the guide and use Continue routine to return. A zero countdown waits for your choice. Stopping records time and leaves the activity open. Skipped steps result in partial progress. The regular Focus option tracks a single session without step guidance. Momentum and optional transition rituals remain available. Simplify My Day can shorten a selected flexible routine only when you choose that option and confirm the revised plan.

### Connection Keeper

Enter only information you want to store. Add names, notes, photos, preferences, annual dates and optional weekly reminders. February 29 falls on February 28 in non-leap years. Upcoming dates and the next 30 days of plans are shown. Alerts are generic, with at most one per person per day. Quiet hours suppress browser alerts and sound. Use Plan time to open an editable activity with a neutral default title. Only recorded sessions count toward a mapped area. No address book, location, calls or communication history are accessed. Nothing is sent to other people.

Profile export saves a standalone JSON file. Delete removes the profile and future profile alerts. Separately saved Planner items, previous generic notices, recorded sessions and external copies stay intact. Use the complete backup for restoration.

## Local data and offline use

The existing version 3 web snapshot has a new life section at version 1. A missing section receives empty defaults during validation. The next normal save commits it using the existing IndexedDB revision checks. Older migrations and the Stage 3 companion section remain intact. Guided timers and sessions have optional guide snapshots. IDs connect groups, projects, milestones and profiles. The importer checks structure, duplicate IDs within collections, dates, category references, media formats and attachment sizes. Both JSON and compressed archives include the new records. Inspect counts before confirming replacement. Import replaces the entire local library and does not merge records.

Load the production app online once to cache it. These tools then work locally without accounts or external APIs. Alerts depend on browser support, permission and the app being able to run. Connection reminders are checked on their local day. Closed browsers and sleeping devices cannot guarantee delivery. Audio recording and playback depend on the browser and permissions. Local storage may be cleared, and storage limits can interrupt saving. Keep dated private backups outside the browser. There is no app-level encryption.

## Remaining review

Physical phones, tablets, screen readers and large real-world media libraries still need hands-on testing. Future work could include per-occurrence area assignments, precise pause intervals, custom short durations and enhanced schedule conflict review. See ROADMAP.md.

## Verification results

- The production build and TypeScript checks succeeded. All 38 Vitest checks passed. New tests cover time overlap and percentages, trusted recorded milestones, date arithmetic, observation counts, routine shortening, history, reminder privacy, missing-section migration and new backup records.
- 48 distinct Playwright checks passed in desktop Chromium. The full 47-test run included all 42 previous checks plus five new offline feature workflows. One additional compressed-backup test then passed separately. It saved a photo and synthetic voice memo in a Future Me letter and a private profile, exported a gzip backup, cleared only the disposable test profile, restored it offline and compared the attachment data and profile.
- Layout checks included simulated phone, tablet and desktop sizes. An automated accessibility scan passed on the compass dialog. No physical devices or assistive technology users were tested.
- Separate persistent browser checks passed for cache replacement, offline reopening, reminder catch-up, and a private letter across restart and simulated date advancement. A first selector matched both a reminder and the menu. The corrected test specifically selected the menu and passed.
- Reproduce with npm run build, npm test and npm run test:e2e. For the separate browser checks run node tests/restart.mjs and, with the production output served locally on port 3000, node tests/reopen.mjs.
