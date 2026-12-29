# Stage 10 · Nourish & Make ADHD Yours

[Open the app](https://blameitonchris.github.io/ADHD/) · [Nourish guide](NOURISH_USER_GUIDE.md) · [Personalization guide](MAKE_ADHD_YOURS_GUIDE.md)

## Release scope

This web release builds on the Stage 9 dictation fix at `40147819262e4b217c7b296b6ac198cb9c9fb17b`. Development is on `stage10/nourish`. The public Pages source is the root of `gh-pages`. The previous Pages revision was `06d23c783a1de3e7c36d60a7dbeedf6b2ef54330`. No history rewrite, new paid service, Alexa activation, native publication or Android change is involved.

## What changed

- **Nourish** opens from Settings, Quick actions, an optional Today card or My Favorites. Journal links to Food Journal. Entries can include multiple foods, local dates and times, amounts, portions, servings, a photo, notes and favorite portions. Editing, reuse, date filtering, draft recovery and confirmed deletion use the existing local library.
- **Optional observations** include manually entered calories and macronutrients, food influences, hunger, fullness, intention and free-text mood. The user chooses which prompts, measurements and summaries to see. Daily and trailing seven-day views can show plans, snack counts, days logged, entered totals, times, foods, feelings and notes. These are descriptive counts without dietary targets or medical interpretation.
- **Meal Schedule** uses ordinary Planner tasks and occurrence overrides, including flexible durations, repeats and linked food records. A planned task never means food was consumed. Task reminder time, master reminders, tool visibility and the relevant meal or snack opt-in gate alerts. The inbox supports log, skip, reschedule and a ten-minute snooze. Rescheduling changes the reminder identity. The catch-up window is 12 hours and late alerts are silent. Quiet hours still apply. The website needs an active app for reliable delivery.
- **Voice and shopping** reuse Talk It Out, editable Brain Dump handoff, the existing shopping review model and trip editor. Recognition uses optional English rules. Ambiguous times need review. A recorded meal, a planned occasion and a purchase request follow separate paths. Only selected shopping fields enter a trip. Existing tools remain available for planning time, preparation, obstacles, routines, experiments and personal strategies. These links do not infer a shopping list, routine or medical need.
- **Make ADHD Yours** coordinates existing preference lists with additional per-tool visibility and an ordered Today card list. Current activity, navigation and recovery remain reachable. Simple & Focused, Daily Balance and Everything preview changes and allow immediate undo. A custom order places optional cards after current activity. My Favorites retains its three slots and hidden selections. Hiding a card leaves reminders alone. Hiding Nourish pauses its task alerts and leaves the plans in Planner.
- **Discovery** adds nine Stage 10 cards, everyday search phrases, routes to restore hidden tools, common questions, earlier lesson edits, 24 spotlight lessons and the 12-step Make Your Day Your Own exercise. Earlier chapter IDs remain in place. Practice resets its sample per step. It does not persist meals or personal settings.

## Data and privacy

The validated version 3 library accepts optional version 1 Nourish and layout sections. Old libraries use defaults without a destructive conversion. New meal tasks carry an optional category. The existing storage transaction, change ledger, draft controls, Safety Net and JSON/gzip backup paths are reused. The importer checks identity, layout order, dates, numeric syntax and attachments. Restore replaces a library after confirmation. Older builds should not be used to resave newer backups.

No new network endpoint was added. Connected Shopping continues to project shopping fields only. A user-approved ingredient is ordinary shopping information. Planner titles and preparation steps can be visible through existing schedule features. Device dictation may involve a platform speech service. Local storage and backups are sensitive and do not provide app-level encryption. Multiple photos can consume browser storage. Keep verified private backups.

## Checks

- Production TypeScript and Vite build. Vite reports a large JavaScript chunk. The offline cache includes the full application.
- 92 unit tests passed, including old libraries, invalid imports, duplicate saves, a 500-meal round trip, recurring schedules, midnight snoozes, privacy and retained preferences.
- Chromium coverage across the release included everyday flows, all previous tutorial targets, keyboard and touch, larger text, reduced motion, narrow and landscape layouts, all themes, offline writes and reopening, backup replacement, draft interruption and storage failures. Automated axe checks covered the new hub, meal editor, personalization panel and Today controls in light and dark. Screens were also inspected at 375 × 720.
- The upgrade harness opened a persistent profile on the previous build, installed the update under /ADHD/, retired the old cache and checked offline shopping data.
- Capacitor bundle sync, six iPhone logic tests and a simulated bridge in Chromium cover software integration. These checks do not demonstrate native Swift compilation or iOS device behavior.

## Remaining checks

Test the installed Home Screen web app on physical iPhones with VoiceOver, keyboard dictation, browser suspension, system notifications, quiet hours, photo selection and low storage. Check travel, daylight-saving clock changes and native pending alerts on devices. Entries preserve the local date and wall time chosen. The two occurrences of a repeated autumn hour have no distinct time-zone offset. Unsupported photos such as HEIC require conversion. No on-device accessibility, battery or background-delivery claim is made. No simulator, signed build, TestFlight or store submission was requested for this release.

## Web deployment

- Tested source [ff86242](https://github.com/blameitonchris/ADHD/commit/ff86242c2e304cdaac4a9edd025ee571586cb0ed) on the Stage 10 branch.
- Pages revision [e33c8cd38589fa7807c2be50a34c79f2935d1cd7](https://github.com/blameitonchris/ADHD/commit/e33c8cd38589fa7807c2be50a34c79f2935d1cd7) advances the existing branch and retains old hashed assets for open clients. [Pages deployment](https://github.com/blameitonchris/ADHD/actions/runs/52576469679).
- [Public file verification](docs/stage10/pages.sha256) covers 19 files, including the service worker and cache version `97500aa57723565f`. The verification job fetches public content and checks each digest. It has read-only access.
- All 134 browser cases passed across several runs during implementation. The final production bundle passed the 14-case Stage 10, Stage 9 and directory layout rerun, 92 unit tests and the separate persistent-profile upgrade test. The iPhone bundle sync and synthetic checks were repeated after final edits.
