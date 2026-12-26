# Stage 6 · The Proactive Companion

## Evidence note

The linked screenshots are original historical captures recovered from the project archives. Full galleries and historical run logs are omitted from this repository. For current UI and checks see the [Stage 8 test guide](docs/stage8/TESTING.md).

## Start with one goal

Choose **Show Me Around → Try the connected walkthrough**. You start with a spaghetti dinner and no pasta sauce. Each gold spotlight opens an example. Choose **Return to tour** when you’re ready, then **Next**. Back revisits a stop. Pause saves your place for Continue My Tour. Skip Tour exits. Replay the lesson from the same button.

1. **Friction Detective** opens Help Me Get Unstuck. Choose missing supplies and type Pasta sauce. On a real task or project, you can select several reasons, save a note and later edit, resolve or delete the obstacle. The history counts only reasons you saved.
2. **Smart Errand Bundling** shows a prepared Grocery trip example. Choose the Grocery store destination and confirm Add to Shopping List. In your library, save a destination first. Confirming adds the item to that store and links its ID to a preparation step for the selected project or activity.
3. **What-If Machine** compares openings for the grocery trip. From a saved trip or Planner, pick an outing, new activity or flexible task. Adjust the earliest start. Expand Day preview for the order of events. Review, then apply or go back. Undo is available immediately.
4. **Mission Ready** shows the purchased sauce. Check it when you have it, get out a pot and save. A scheduled trip or purchase alone does not complete preparation. For appointments, choose a timed activity first, add a template and edit each step’s minutes. Add travel and a buffer. A 3 pm appointment with 20 minutes of preparation, 30 of travel and 10 of buffer starts at 2 pm. Reminders need app reminders enabled. Quiet hours apply to external alerts.
5. **Memory Bridge** opens Pick Up Where You Left Off. Read the completed pasta measurement and Next time note to find the next action. For real work, open the original project to review saved notes, milestones and available attachments.

Each stop loads a separate example so skipping a step or changing a practice value cannot damage your library. The next stop illustrates the expected result. Practice edits do not carry forward. Opening Try it from the real directory uses your library.

## Finding tools and protecting data

Quick actions includes the planning tools. Planner includes comparisons and readiness. Task and project details offer help with obstacles and preparation. Settings lets you hide optional tools. What’s New lists 20 entries across Stages 3–6. Search for “I need supplies” or “Did my information save?” Open How it works to start the relevant guide. The connected lesson is separate from that count. The eight-step Quick Tour stays short. Two chapters extend the existing tour to 75 steps without renumbering the old ones.

**Settings → Privacy & backups → The Safety Net** explains local saves, pending writes, device storage protection, browser connection status and recovery. Check the original browser, installed app, saved outings, drafts and errors first. Do not clear data. A browser-local timestamp records a Settings download request only. Verify the file yourself. Backup prompts are optional on Today. No automatic upload, sync or encryption is provided.

The existing version 3 IndexedDB snapshot gains optional proactive records for obstacles, preparation lists, templates, visibility and reminder frequency. Older libraries can omit this field. Backup import validates the new records and rejects unknown top-level records. JSON and compressed exports use the existing full-library format. Restore replaces the library. Export your current copy first. Keep the same browser and load online once to cache the app before going offline.

## Evidence and limits

- Production build and TypeScript checks passed. The build still reports a large JavaScript bundle warning.
- 56 unit tests passed, including overlapping appointments, blocked schedules, preparation timing, reminder deduplication and older data.
- The first Chromium run passed 82 of 84 tests. The landscape readiness spotlight was too large and an older shopping search test assumed only one result. Both passed after targeting the actual checkbox and the intended search card. All three new browser tests also passed. These results span multiple runs.
- Complete offline tour, hands-on tests at 390 and 1024 pixels, Quick Tour at 320 pixels, pause/reload/back, disposable sample isolation, linked supplies, schedule cancellation, apply and undo, template storage, JSON export and restore were exercised. The Walmart and Big Y regression verified seven items through reload and restart.
- [Phone evidence](stage6-screens/) covers 320 × 568 and 390 × 844 in light mode, 375 × 812 and 430 × 932 in dark mode. The checks measured horizontal overflow and Next visibility. [Supply example](stage6-screens/390-Light-supply.png) · [Readiness](stage6-screens/375-Dark-prepare.png) · [Schedule](stage6-screens/430-Dark-compare.png)
- Physical iPhone Safari, installed Home Screen behavior, VoiceOver, real notifications and storage eviction still need [device checks](PHONE_READINESS_REPORT.md). Browser caching cannot guarantee permanent storage or locked-screen delivery.
- Comparisons place one activity within today's waking hours. Other scheduled tasks remain protected. Free time excludes preparation and transition buffers. Untimed tasks do not reserve time. The tool does not optimize a whole week, automatically reprioritize all tasks, or calculate routes. Use Reset my day for broader rearrangement. Previews are temporary.
- Cross-tool handoffs are user-directed. Some require reopening a project or saving a destination first. Save checklist changes before leaving. New forms do not have automatic draft recovery. No diagnostic-file export was added. Future work includes multi-day comparisons, additional handoffs, and testing long lists on older phones.
