# Stage 5 · The Personal Journey

This is a review build of the original web application. The public website and Jelly Bean project are unchanged. Preview storage is separate from live-site storage. A fresh sample day in the preview does not indicate that your live data disappeared.

## How to try it

Open **Today → Quick actions → My Journey**, or look for My Journey in Journal and Insights. The six main destinations remain the same. Settings → My Journey hides individual tools without deleting their records. It also controls grouping suggestions, milestone and task prompts, and the optional favorite shown in Weekly Reflection.

### Adventure Map

Go to Planner → Projects and open a project, then choose Adventure Map. Alternatively, start in My Journey and choose a project or create one. Give the map a name, destination and optional date. Choose Enchanted Forest, Mountain Expedition, Ocean Voyage or Golden Road. The scenery is drawn locally with scalable vector graphics. The number markers lead to the same milestones that are listed below the map. Completed markers and route segments turn gold.

Add, rename, reorder and complete milestones. The map and project use the same milestone IDs and completion flags. You can link a task or step from a linked activity, attach a photo or recording, and note estimated or actual minutes. Task links provide context. They do not automatically check off a project milestone. Manual effort notes do not add time to Insights. Project focus uses the existing session history. Memory Bridge opens the same map. The Garden and Weekly Reflection provide access to My Journey.

### Smart Errand Bundling

Open Planner → Smart Errand Bundling. Add individual errands or open a Planner activity and choose Mark as errand. For repeating activities only that occurrence is linked. Its title, priority, estimate and status come from the original item. Add destination, address, deadline, shopping list, notes and any expected travel minutes. Suggested groups use normalized destination labels, shared deadlines or matching categories. Suggestions consider group size and total duration. They do not infer distance or optimize routes.

Choose stops, reorder them, save an outing and optionally schedule it as one activity. Scheduling requires confirmation and accepts flexible, open linked stops on the same day outside active focus. Inside the daily plan, the booking stands in for its linked stops. This lets Time Budget, reminders, Decision Helper and Waiting Mode work with one estimate. Fixed appointments stay separate. An optional alert is available ten minutes before departure. Check for conflicts in Planner.

Start, pause and resume manage the checklist. Use Track outing time for a separate deliberate focus session. Checking off stops adds no additional focus minutes. Finish closes the outing and keeps incomplete errands available. Unfinished linked stops reappear in Planner, with their minutes subtracted from the displayed outing estimate. Finish focus before finishing an outing. Changing a booked estimate, deleting the booking or moving it to another date in Planner can change which stops appear separately. Check the itinerary after such edits. The app uses no GPS, external directions or travel estimates of its own.

### Little Wins Vault

Save a dated achievement with a description, reflection, life area, project, reached milestone or media. Search by text, filter by area or favorites, and use the reminder button to revisit up to three recent matches. Older favorites do not appear in Weekly Reflection unless you enable that option. The optional save prompts appear inside completed activity details and reached map milestones. Nothing is saved from a suggestion without your action. Start a chapter from a win or pick that win in another chapter.

### My Personal Operating Manual

Open the manual from My Journey or My Personal Playbook. Create a section with a custom name or choose an example. Reorder and rename sections. Add, pin, edit, archive, restore and search entries. The entry text is yours. A live reference displays the current Playbook strategy, routine, experiment or saved preference. The optional idea inside the manual offers an existing setting for review. You must save the entry yourself. Removing a source leaves an unavailable reference. Text export includes archived entries and current linked text. Confirmed deletion removes the manual and leaves the sources alone.

### Your Life in Chapters

Create a dated chapter, write an introduction and reflection, and choose memories explicitly. Search and select journal entries, weekly reflections stored in Journal, wins, reached project milestones, completed activities, recorded sessions and available Future Me letters. Unavailable sources are marked rather than reconstructed. The picker does not import connection profiles. Review intentionally selected titles, notes and media for sensitive information.

Reorder or remove links, edit dates, archive chapters, and choose month or year grouping. The first photo attached directly to the chapter becomes its cover. Text-only view hides the artwork and media. Recaps count available selected records by type. They do not infer feelings or count records as distinct real-world events. Export one chapter at a time. Title and date always appear, and each additional text item starts unchecked. Review the exact text before saving. The export contains no audio or photos. Nothing is automatically shared.

### Automatic appearance

Settings → Appearance offers Light, Dark and Auto. Auto uses local wall time. Defaults are 07:00 for light and 19:00 for dark. You can change either time, including a daylight window spanning midnight. The two times must differ. A single timer targets the next change. The app also uses its existing foreground clock, focus and visibility handling to recognize sleep, clock, time-zone and daylight saving changes. It reuses the existing design tokens, no location or network lookup. Existing manual selections are preserved. A suspended page can update when it resumes.

## Storage, privacy and offline behavior

The web snapshot stays at version 3. The new journey section has its own version 1. When missing, the validator supplies empty collections in memory. The next ordinary save writes them with the existing revision checks. The prior companion and life sections remain separate. Preferences store the theme and optional lightAt and darkAt times. The app does not force Auto during migration.

Maps key additional information by project and milestone ID. Errands refer to occurrence keys. Outings hold ordered stop IDs and the booking reference. Manual and chapter links resolve existing records without copying their media. Changed sources therefore change the linked view. Before editing or deleting originals, keep a full backup if you want to preserve their previous content.

The existing JSON and compressed backups include these records, visibility options and direct attachments. Import checks structure, dates, identifiers, duplicate records, stop membership and media formats and sizes. Review counts and confirm replacement. Restoration replaces rather than merges. Only restore trusted files. Older clients may discard new fields. Export a dated copy before switching builds and keep it safe outside the browser. Local data and files are not encrypted by this app. Browser cleanup, quota limits or device loss can cause data loss. Load the production build online to populate the offline cache before disconnecting.

## Accessibility and performance

The maps have numbered controls and a text list with explicit completion states. The chapter view has a text alternative. The new dialogs use the existing keyboard and touch controls, typography and motion preferences. No animation is necessary to read progress. The SVG maps add no external image requests. The build emitted a size warning for the main JavaScript file, about 551 kB before compression and 167 kB gzip. Large media archives and long lists can still use considerable memory. Real-phone speed, battery life, physical screen readers and browser-specific audio playback remain unverified.

## Boundaries and next steps

Stop order is manual. No traffic, routing, external maps or automatic location collection is included. The trip checklist and focus timer are independent. Scheduled trips cover a single day. Chapter and handbook exports are readable plain text. Designed PDF and selective media exports are deferred. The full backup remains the way to transfer attachments. Priorities for follow-up are physical-device checks, bundle splitting with offline coverage, longer itinerary tests and private print layouts. See ROADMAP.md.

## Verification results

- Production build and TypeScript checks passed. All 51 Vitest tests passed, including schedule boundaries, overnight appearance, recurring errands, time accounting, missing references and a combined backup round trip with synthetic photo and audio data.
- All 55 Playwright tests passed in desktop Chromium, including 48 earlier regression cases. Stage 5 coverage included milestone editing and persistence, trip scheduling and resumption, win photos, selective chapter export, compressed backup restoration after erasure, the manual, 320 and 768 pixel layouts, a menu accessibility scan, time-zone changes and simulated daylight saving transitions.
- One additional browser migration test passed. A Stage 4 IndexedDB fixture kept dark mode, personal records and Future Me media through the first Stage 5 edit, reload and export. These tests used isolated data.
- Separate restart and reopen scripts passed for offline images, service worker updates, cache retirement, saved records, missed reminders and sealed letters.
