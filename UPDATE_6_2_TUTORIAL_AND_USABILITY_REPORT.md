# ADHD — All Days Have Direction

## Evidence note

The linked screenshots are original historical captures recovered from the project archives. Full galleries and historical run logs are omitted from this repository. For current UI and checks see the [Stage 8 test guide](docs/stage8/TESTING.md).
## Update 6.2 · Show Me Around

View 68 phone screenshots in one PDF (historical archive only) · Browse full-size PNGs (historical archive only) · [Physical iPhone checklist](evidence62/iPhone-checklist.md)

### 1. Navigation

Choose **Show Me Around** after Insights. On a small screen the compass has its own row below the familiar navigation buttons. It stays available after finishing or dismissing the tour. If Insights is hidden, the compass remains.

### 2. Tutorial hub

Choose Quick Tour, Complete Guided Tour or Browse chapters. Continue My Tour returns to the last open step. Restart a chapter by choosing its name again. Starting another path changes the resume point while preserving completed chapters. Search for help accepts familiar words such as shopping, reminders, rest and backups. Open the indicated page to use the real app or select Guide me for the matching explanation. Common questions answer eight everyday problems.

### 3. How the spotlight works

The app scrolls the real control into view. A gold outline, shaded background and pointer connect it to a floating card. The card moves above or below the target and its text scrolls separately when space is tight. Controls remain available when a feature is disabled or missing. Check Settings to enable optional tools. An unsupported blur effect falls back to dimming.

For maintainers, src/ui/chapters.ts defines the routes, targets and instructions. src/ui/useGuide.ts manages progress. src/ui/Spotlight.tsx measures data-guide targets, watches scrolling, resizing and the visual viewport, and uses a native dialog above the active sheet. src/ui/Learn.tsx renders the hub and reuses app forms with isolated example data. Add a chapter entry and a stable target to extend the guide. Keep destructive actions outside practice.

### 4. Quick Tour

Eight stops cover Today, Planner, shopping, Focus, Projects, Journal, Insights and backup export. The same introduction is available through Settings → Replay Tour.

### 5. Complete Guided Tour

|Chapter|Steps|What to try|
|---|---:|---|
|Welcome to ADHD|3|Read the timeline and get help choosing one task.|
|Planning your day|11|Create a flexible activity, keep a fixed appointment, break work into steps and adjust a busy day.|
|Shopping trips and errands|11|Build two store lists, save without scheduling, find the trip, check purchases and edit.|
|Focus and time awareness|7|Choose a timer, scenes, Body Double, Focus Rescue or a two-minute start.|
|Projects and long-term goals|6|Connect daily work to milestones, Memory Bridge and Adventure Map.|
|Journaling, memories and reflection|7|Capture thoughts, reflect, keep wins and create letters or chapters.|
|Personal growth and life balance|8|Explore energy, Life Compass, the garden, experiments, routines and personal strategies.|
|Relationships and everyday life|3|Remember important dates and plan time together without granting contact access.|
|Insights and progress|3|Compare planned and logged time, dates and categories.|
|Personalization, privacy and backups|7|Adjust appearance, review reminder limits, export, restore safely and reopen offline.|

### 6. Feature-specific walkthroughs

The full path has 66 steps. Some advanced options are explained at their entry point because they require a project, a recorded session or another prerequisite. The tour never starts a real timer, saves the demonstration outing, changes a theme or sends a message. By default Next advances. With Hands-on practice enabled, tapping eligible highlights advances the example. The Paper towels step actually toggles the sample switch. The full editor is intentionally protected during the lesson. Try it and search links open the real app outside practice.

### 7. What’s New

All 16 Stage 3–5 entries retain their search, filters and direct links. Expand How it works → Explore this chapter for a walkthrough. The separate hub search includes earlier tools and questions about scheduling, privacy and backups.

### 8. First-time invitation

Today offers Start Quick Tour, Explore Everything, What’s New and Maybe Later. No automatic walkthrough starts. Existing dismissal or completion preferences are respected. Selecting Maybe Later leaves the permanent compass available.

### 9. Mobile screenshots

The 17-page gallery (historical archive only) shows the running Chromium build at 320 × 568 and 390 × 844 in light mode, plus 375 × 812 and 430 × 932 in dark mode. The smallest and largest use larger text. These are phone-sized desktop captures with synthetic data. The final landscape-only spacing change does not affect these portrait views.

[Today](evidence62/screens/390-today.png) · [Planner](evidence62/screens/375-planner.png) · [New trip](evidence62/screens/390-new-trip.png) · [Add item](evidence62/screens/375-list.png) · [Check an item](evidence62/screens/320-checks.png) · [Focus](evidence62/screens/430-focus.png) · [Projects](evidence62/screens/390-project.png) · [Resume](evidence62/screens/375-resume.png)

### 10. Accessibility findings

The guide moves focus to each heading, supplies text for the highlighted action and supports Escape, Back, Next, Pause, Skip Tour and Finish. System and app reduced-motion styles are respected. All 264 portrait step checks found the target and a separate in-bounds card. An early 320-pixel check exposed an oversized store target. Narrowing it to Paper towels fixed that problem. A short landscape check exposed a cramped paragraph. Sharing the last row between navigation and progress gave it more room. Final keyboard and simulated inset checks (historical archive only) passed at three sizes. Actual VoiceOver, Dynamic Type and physical touch comfort remain unverified.

### 11. Shopping workflow

Before editing, GitHub Pages reported the prior tested 6.1 commit f4d36b2 built. Its deployed tree matched the saved production files. Existing IndexedDB save, retry and conflict handling remain in use. A View saved outings shortcut appears when trips exist.

The exact Chromium test created Shopping Trip with Walmart holding Dog food, Paper towels and Laundry detergent, and Big Y holding Milk, Eggs, Bread and Vegetables. Four rapid submissions with a delayed completion signal produced one confirmed, unscheduled outing. All seven items were under the correct stores after leaving for Journal, returning through Saved outings, refreshing and restarting the browser. Paper towels and Eggs stayed checked, Dry food retained 2 bags and Whole milk replaced Milk. The other three products were unchanged. Offline reopening and restoration in an empty profile preserved the same journey data.

### 12. iPhone compatibility

Desktop WebKitGTK created the seven-item trip, checked the first item and reopened it both offline with the server stopped and online. Shopping log (historical archive only). WebKit tour log (historical archive only) records all 66 steps at 390 × 844. The first test required an active desktop window. The virtual desktop window was inactive, so the repeat verified the document’s active heading on each step. WebKit ignored the interactive-widget viewport hint. No simulator or physical iPhone was used.

### 13. Backups and persistence

Tutorial state is an optional field in the existing library. It records a single resume position, completed chapters, practice mode and pause or completion status. Older exports still load. Restoring an older backup clears absent tutorial preferences. The offline tour test compared exported libraries before and after, excluding export time and tutorial fields. No personal records changed. The upgrade test (historical archive only) preserved the prior snapshot, image and shopping notes during service-worker replacement and offline editing.

### 14. Automated checks

Unit suite (historical archive only) passed 53 tests, including old and new tutorial backup formats. Production type checking and bundling succeeded. The initial JavaScript chunk remains above the 500 kB warning threshold at approximately 597 kB minified and 185 kB compressed. No backend, dependency or Android package changes were required.

### 15. Browser checks

All 79 browser tests passed. After the landscape-only CSS adjustment, all 21 targeted repeats passed. See full Chromium results (historical archive only), targeted repeat (historical archive only), screen measurements (historical archive only) and reminder timings (historical archive only). The targeted run repeats cases from the full suite. All four restart timing combinations recorded one in-app missed reminder and preserved the sealed letter without exposing the message in the alert. This does not establish that the original warning can never recur.

### 16. Still to verify on a physical device

Use the [iPhone checklist](evidence62/iPhone-checklist.md) in normal Safari and separately from the installed Home Screen icon. Check real keyboard placement, app switching, locking, draft interruption, low-storage behavior, offline launch, update activation, VoiceOver, backup files and reminders. The two libraries may be separate. Do not erase storage or uninstall the app to investigate missing information.

### 17. Known limits

The original iPhone incident still has no conclusive cause. This is local storage with no automatic cloud sync. An abrupt device shutdown can interrupt an unfinished draft. If saving fails, keep the tab open and export a copy before reloading. An app that is closed or asleep cannot guarantee timely reminders. The interactive owner preview is temporary and unsuitable for a friend’s independent device test.

### 18. Release and staging recommendation

The owner authorized publishing the modern production app. No staging environment was published. Before relying on the app for important data, repeat the checklist with disposable test records on an isolated hostname.

1. After separate approval, create a free static site with a stable HTTPS hostname, for example a dedicated Cloudflare Pages project. Another path on the production hostname can still share browser storage.
2. Give that build a permanent TEST banner and disposable-data warning, distinct database and cache names, a separate manifest identity and a worker limited to the test origin. Disable any automatic import or merging.
3. Upload only built web files. Confirm a fresh library, verify the worker and test offline reopening before sending the link. Keep test and production backups separate. No paid service or backend is needed.

Your day. Your path. Your pace.

**Publication check** — GitHub Pages reported the build complete and deployment 8807771624 successful at [ADHD](https://blameitonchris.github.io/ADHD/) for [ba7b7b0](https://github.com/blameitonchris/ADHD/commit/ba7b7b0b1c189dce4a75524f10c84bd41e6845bb). All 16 local production files matched that commit. The earlier hashed assets remain available to older clients. The preview server responded with the current build. Direct requests to the public hostname returned 403 from this workspace, so the public interface was not independently inspected after deployment.

[Interactive owner preview](https://7c429914dde881918a4086dd173a0cef--3000--preview.chatgpt.site/)

Stage 6 appends two chapters, preserving the prior sequence. See the [updated tutorial and connected lesson](STAGE_6_PROACTIVE_COMPANION_REPORT.md).
