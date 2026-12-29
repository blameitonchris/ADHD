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
