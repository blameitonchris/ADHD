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

## Quick Tour follow-up

The existing Quick Tour now follows a dinner idea through nine stops. Allow about two minutes at your own pace. Start from Today, Show Me Around or Settings → Replay Tour.

| Stop | What the spotlight shows | Connection to the next step |
| --- | --- | --- |
| 1. Today & At a Glance | Today's timeline or the date when the timeline is hidden | Check the day before capturing a thought. |
| 2. Talk It Out & Brain Dump | Talk It Out in Planner | Review dinner ideas before adding a task. |
| 3. Planner | Add task | Fit dinner around appointments. |
| 4. Focus | Quick focus | Check the pantry one small job at a time. |
| 5. Smart Errand Bundling | The shopping tool in Planner | Group missing ingredients by store. |
| 6. Nourish | Nourish in Settings | Schedule dinner or record it in Food Journal. |
| 7. Journal & Insights | New entry | Reflect on what helped and review activity history. |
| 8. Make ADHD Yours | Personalization in Settings | Keep useful tools close by. |
| 9. Safety Net & What’s New | The Safety Net | Locate backups, recovery and more help. |

The final card reads “Your day. Your path. Your pace.” Return to Today completes the introduction. Show Me Around still offers individual chapters and hands-on practice. Quick Tour is read-only even when practice is selected. Hidden tools stay hidden. The guide explains restoration using existing Settings controls. A separate resume link retains a paused detailed guide when the Quick Tour starts.

### Checks for this update

- 92 unit tests passed. The focused Chromium regression run passed all 22 cases in hands, repair10 and update62, including all 162 detailed steps, offline progress, isolated practice and Stage 10 links.
- After the final copy and style adjustments, all five quickTour browser tests passed. These covered Simple & Focused, Daily Balance, Everything and a custom layout hiding timeline, Energy Check-in, Talk It Out, Brain Dump, shopping, Nourish and Insights. They compared exported records and preferences before and after, excluding tutorial progress and export time. No microphone or notification request was detected.
- Checked Next, Back, Escape, pause, reload, resume, skip, completion, previous guide resumption, keyboard focus, accessible dialog names and descriptions, light and dark themes, motion preferences, visible targets and card placement. Chromium coverage included 320×568, 375×667, 390×844, 768×1024 and 1024×437. Firefox 153.5.1 also completed all nine stops and returned to Today at 1024×437 without clipped card text.
- The duration is an estimate. Screen reader announcements and physical iPhone behavior still need human verification.

Source commit `217aa88f0e3fd7b83996d363cfb4e36ab3b3dfc1` on stage10/usability. [GitHub Pages release](https://github.com/blameitonchris/ADHD/actions/runs/52635880428) at `95d5d4682c006bb91516292f62d1cc3321d44159` uses cache `3052a35bab4fc275`. The verification manifest covers 19 public files.
