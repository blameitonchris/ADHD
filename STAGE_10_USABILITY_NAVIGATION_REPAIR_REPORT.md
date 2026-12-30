# Stage 10 usability and navigation repair

## What went wrong

Several feature links opened the same meal preferences panel. Voice Food Logging never reached the recorder. Suggested layouts could change a preview below the visible area, leaving the user unsure whether anything happened. Opening another dialog replaced the directory, losing the caller's place and sometimes sending ordinary browsing into the tutorial.

The Stage 10 dialogs now retain their parent and restore its controls, focus and scroll position. Browser history holds navigation identifiers only. Close, Back, browser Back, Escape and outside clicks return one level in these flows. Search, stage, category and expanded card state survive a round trip. A changing save message previously shifted the tablet scroll position by three pixels. Its height is now stable. Tutorial practice uses a separate return path and temporary data.

## Card and button audit

All nine What's New cards were opened and checked for a destination-specific control at 390 and 1024 pixels. Each Start Tutorial link was tested through the corresponding spotlight, practice screen and Return to tour. The table summarizes the related controls checked across the focused suite.

| Card | Destination and checked behavior |
| --- | --- |
| Nourish | Quick Add Food, Log a snack, weekly overview, schedule, journal, linked tools and preferences open from the hub. Saved meals can be reopened. |
| Food Journal | Review recorded meals, edit items and portions, duplicate, favorite, review ingredients for shopping, delete and check saved data. |
| Mindful Eating | Open a check-in for a new or existing meal. Review hunger, fullness and personal notes. Preferences remain separately accessible. |
| Meal Scheduling | Choose a meal and time, manage reminders, plan in Planner and log a planned meal. Device notification delivery requires separate permission testing. |
| Food & Mood | Add and edit observations, review daily and weekly records, and open preferences. Observations are personal records without medical interpretation. |
| Voice Food Logging | Speak or type, review recognized words, correct the proposed meal, cancel or save and reopen. Buying eggs enters shopping review. Eating eggs proposes food. |
| Make ADHD Yours | Check tool groups against Today, Planner, Journal, Insights, Quick actions and Settings. Hide and restore Nourish without deleting meals. |
| Customize Today | Check visibility, Energy Check-in, card order, recommended order, favorites, hidden tools, appearance and reopening Today. |
| Suggested Layouts | Simple & Focused, Daily Balance and Everything bring a preview into view. Cancel dismisses the preview. Apply, View Today, reopen and Undo exercise the saved layout. |

Optional nutrition is also reachable from Nourish and feature search. Users can enable calories, macronutrients and totals, enter values for a meal, review daily or weekly totals and hide values. Nourish settings remains the place for preferences. Hidden tools have a route to restore them.

Voice Food Logging uses Talk It Out with separate recoverable drafts. An interrupted recording can recover words received by the browser. No meal is committed until confirmation. The breakfast test checked scrambled eggs, two slices of toast and coffee, edited the drink, portion, date, time and mood, then checked saved data. Speech can mishear words and parsing can miss portions or ambiguous language. Review before saving. Typing works offline after the site has loaded.

## Verification

- Production build succeeded with a Vite large-chunk warning. No native build or distribution was involved.
- `npm test` passed 92 tests across four files.
- `node_modules/.bin/playwright test repair10 stage10 stage9 stage8.spec dictation discovery-layout update62 hands --workers=3` passed 49 Chromium tests. These include tutorial isolation, Stage 8 favorites and discovery, Stage 9 shopping and Brain Dump, and simulated permission denial and interrupted speech.
- Browser sizes were 320×568, 375×667, 390×844, 430×932, 844×390, 1024×600 and 1440×900. Additional checks included touch, keyboard dismissal, restored focus, larger text, reduced motion, light and dark themes and automated accessibility checks on selected screens.
- Firefox 153.5.1 passed four production-build round trips through Mindful Eating, Food & Mood, Voice Food Logging and Suggested Layouts.
- `node tests/restart.mjs /tmp/beforeRepair --shopping --nourish` used the previous production build as the first argument. A persistent Chromium profile retained the previous snapshot, including meal, mood, nutrition and shopping data through update and offline restart. The old cache retired and offline shopping edits worked.
- These are focused browser checks. They do not cover every combination of settings, assistive technology or operating system. WebKit downloads were blocked with HTTP 403. Real iPhone Safari, microphone quality, background interruption, VoiceOver and device reminder delivery still need physical testing. No real user's library was used.

## Source and help

- `src/ui/` — context.tsx, Discover.tsx, Stage10.tsx, Nourish.tsx, Talk.tsx, Draft.tsx, Yours.tsx, Learn.tsx, PracticeSession.tsx and chapters.ts.
- `src/core/` — nourish.ts and talk.ts. Presentation changes are in `src/style.css`.
- `tests/` — repair10.spec.ts, stage10.spec.ts, dictation.spec.ts, hands.spec.ts and restart.mjs.
- [Nourish guide](NOURISH_USER_GUIDE.md), [personalization guide](MAKE_ADHD_YOURS_GUIDE.md), [voice reference](VOICE_COMMAND_REFERENCE.md) and [README](README.md).
- Public file verification uses `.github/workflows/verify-pages.yml` and `docs/stage10/pages.sha256`.

## Web deployment

Source branch `stage10/usability` at `8fb7ab0c9358fe492b0442617fa198dd8351f17a` follows `35fb1ce`. The [GitHub Pages deployment](https://github.com/blameitonchris/ADHD/actions/runs/52627842712) advances gh-pages from `e33c8cd` to `b2582d20374328f5d6319dec5d81a798e0f65897`. Previous versioned assets remain available during upgrades. New cache identifier is `78cd345f4cce6102`.

GitHub Pages reported a successful build and deployment of the [live website](https://blameitonchris.github.io/ADHD/). The release verification workflow checks the public page and all 18 supporting files against the tested build.

## Quick Tour rebuild

The previous nine stops named features but left beginners to work out which controls to use. The same Quick Tour entry now teaches 20 steps in page order. A library trip connects the task editor, timer, check-in and Journal. The invitation on Today, Show Me Around and Settings → Replay Tour open the same sequence. There is no time limit.

### Lessons and spotlights

The target column names the actual data-guide attribute on the example page or panel. New targets cover the overview, grouped controls, timer, check-in, history, summaries and appearance. The existing individual control targets are shared with the detailed guides.

| Step | Page | Skill and action | Target |
| --- | --- | --- | --- |
| 1 | Today | Read the date, current activity and timeline. An empty day is expected. | overview |
| 2 | Today | Use Add task to name a library trip, choose tomorrow and allow 20 minutes. | add |
| 3 | Today | Open the Quick actions menu to find shortcuts. | quick |
| 4 | Today | Review an optional suggestion with Help Me Decide. | decide |
| 5 | Today | Preview flexible changes before applying or closing Reset my day. | reset |
| 6 | Planner | Locate Today’s tasks, change dates and switch between Day and Week. | planViews |
| 7 | Planner | Preview Add task, leave the start time open, save and learn where to edit. | add |
| 8 | Planner | Compare Flexible and Fixed in the editor and locate repeats and smaller steps. | taskType |
| 9 | Planner | Find project, errand and budget tools and locate Meal Schedule above the calendar. | planningTools |
| 10 | Focus | Set an activity and minutes with Quick focus. | focus |
| 11 | Focus | See Pause, Finish, Extend and Stop on a frozen example. Learn when Resume appears. | sessionControls |
| 12 | Focus | See Partially completed selected and learn how Save progress records time. | results |
| 13 | Journal | Write a note, link an activity and understand attachments and local storage. | add |
| 14 | Journal | Save a loose thought or review suggestions through Talk It Out. | dump |
| 15 | Journal | Filter by activity and entry type and locate Weekly reflection. | historyFilters |
| 16 | Insights | Compare planned time, recorded time and activity count. | summaryCards |
| 17 | Insights | Select a date range and end date to review patterns. | insightRange |
| 18 | Settings | Choose appearance and locate text, motion, privacy and reminder controls. | appearance |
| 19 | Settings | Preview layouts, favorites and hiding or restoring tools without erasing records. | yours10 |
| 20 | Settings | Locate Export backup, learn about private files and replacement on import, and find more help. | export |

Finish opens a completion card with Go to Today and Explore More Features. The second opens Show Me Around. The Complete Guided Tour, individual chapters and practice screens are still available.

### Privacy and progress

QuickPreview renders the real screens with temporary records and a frozen clock. Nothing on those pages can save to the real library. The guide uses an empty day, an example trip and note, a timer example and zeroed summaries. Hidden tools are shown as examples with restoration instructions. The guide leaves visibility, order, favorites and permissions alone. The separate practice session discards changes on return. Optional note practice omits the media controls.

Pause or Escape saves the current step. Reopen Show Me Around and select Continue My Tour. A previously paused detailed guide has its own resume link. Version 2 maps earlier Quick Tour positions 1–9 to steps 1, 14, 7, 10, 9, 9, 15, 19 and 20 respectively, preserving completion and chapter history. Both earlier shopping and meal stops map to the planning tools overview.

### Verification

- Production build succeeded. All 92 unit tests passed. All 33 focused Chromium tests passed across quickTour, hands, update62 and repair10.
- Completed the tour at 320×568, 375×667, 390×844, 430×932, 768×1024, 1024×437 and 1440×900. Reviewed browser screenshots and adjusted positioning and narrow-screen summaries. Firefox 153.5.1 also completed all 20 steps and returned to Today at 1024×437.
- Checked light and dark appearance, larger text, reduced motion, accessible names and descriptions, step and section announcements in markup, keyboard activation, Escape, focus restoration, button visibility and spotlight overlap. Long instructions can scroll inside the card while navigation stays available.
- Tested step 12 pause and reload, Back to 11, Next to 13, Skip, Replay, both completion routes, optional practice returns, migration from a saved Journal step and restoration of a paused detailed tour.
- Compared exported test libraries excluding guide progress and export time. Covered empty offline use, existing records, active Focus, private notes, presets and custom hidden tools. No microphone or notification prompts were triggered. The full guided chapters and Stage 10 navigation, meal capture, layouts and directory returns passed regression checks.
- Browser testing cannot verify physical iPhone Safari, VoiceOver speech or real-device touch comfort. No native build or external service was published.

### Release

Source commit `1b1351968c6887f0ea743a258fa7f3480d0add85` on stage10/usability. [GitHub Pages deployment](https://github.com/blameitonchris/ADHD/actions/runs/52668690299) at `029bf4859a30e512a0e4c7d6abec3ba67399440f` uses cache `7be9a3381e1a8f94`. The release manifest covers the home page and 18 supporting files.

## Complete Guided Tour reorganization

The former web tour followed all 162 entries in the order chapters were added. It sent users back to Planner after Focus for projects and back to Today after Journal for personal tools. Later releases repeated the same introductions.

The previous order was Welcome → Planning → Shopping → Focus → Projects → Journal → Personal growth → Relationships → Insights → Personalization and backups → Proactive Companion → From Obstacle to Progress → Everyday Companion → Polished Companion → Make ADHD Your Own → Voice Everywhere → From Kitchen to Shopping Trip → Nourish & Make ADHD Yours → Make Your Day Your Own. The native catalog also placed its three iPhone chapters after Everyday Companion.

The new 127-lesson web sequence is defined independently in `src/ui/course.ts`. Lessons start with the main page and work toward more specialized uses. The final lesson in each of the first five sections introduces the next section.

| Section | Lessons | What changed |
| --- | --- | --- |
| Today | 1–23 | Start with the day, timeline and shortcuts. Group suggestions, getting unstuck, personal growth, relationships and Future Me with everyday decisions. |
| Planner | 24–56 | Teach dates and tasks first. Move projects ahead of Focus and group schedule adjustments, preparation, shopping and meal planning here. |
| Focus | 57–70 | Follow a session from choosing an activity to recording the outcome. Cover environments, Body Double and breaks without leaving Focus. |
| Journal | 71–92 | Bring Brain Dump and the full Talk It Out review flow together. Include activity history, project notes, memories, personal reflection and Food Journal. |
| Insights | 93–102 | Explain totals, trends, project time, life balance and optional Nourish summaries together. |
| Settings | 103–127 | Consolidate appearance, layouts, favorites, privacy, backups and platform guidance. Distinguish the website from native or unconfigured integrations. |

The 20-step Quick Tour retains its own route. Browse chapters and feature search keep the full catalog. Search also finds new course titles. Show Me Around → Real-World Walkthroughs offers the spaghetti dinner, thought capture, kitchen to shopping and personalization journeys separately. Native Siri practice remains conditional on the native build.

The course shows the section, lesson within that section and overall step. Continue resumes by lesson ID. A frozen table translates previous web and native positions, including the saved previous guide. Consolidated topics resume at their closest lesson. Unknown IDs fall back to Today. Restart resets the course position. Existing individual chapter records remain intact and advancing through the course never checks off individual chapters.

Examples render with their own records and no access to normal save actions. Practice runs separately, and sensitive settings are read-only. Hidden tools use sample screens with restoration hints. The user's visibility choices remain unchanged.

### Verification and limits

TypeScript and Vite production build passed. All 92 unit tests passed. Across the focused Chromium runs 40 distinct browser checks passed. The main run passed 37 of 38. A 375px directory test timed out waiting for Settings and passed alone on the final build. Two additional phone tests covered touch search, keyboard Back, Escape, Skip, the chapter directory and three optional journeys.

- Checked every lesson and spotlight forward at 320, 390, 768 and 1366 CSS pixels. Exercised every previous lesson at 768. Tested the empty presets and a custom dark, large-text library with hidden tools, tasks, a project, shopping, notes, Focus history and a meal. Compared non-tutorial records before and after.
- Checked optional practice at 390 and 1024, offline navigation, keyboard focus, interruption, restart, old Projects progress and mapping coverage for 162 web and 198 native positions. The final exit correction was retested through the entire offline and custom flows, including focus on Today and return to Show Me Around.
- Exercised Quick Tour, chapter navigation, Stage 10 feature cards, practice backups, dinner, thought capture, shopping, personalization, Siri and Alexa guidance, and the web iPhone setup entry point. These were browser checks with emulated viewports and touch. No physical device, native build, screen reader or external voice service was tested.

GitHub Pages deployed [0211062b7a53c0b0023146bcd1cded2da3bcfebf](https://github.com/blameitonchris/ADHD/commit/0211062b7a53c0b0023146bcd1cded2da3bcfebf) from source `4239ad4`. [Deployment run](https://github.com/blameitonchris/ADHD/actions/runs/52758504771). The release manifest covers all 19 production files.
