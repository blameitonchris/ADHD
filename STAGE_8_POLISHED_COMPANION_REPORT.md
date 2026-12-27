# Stage 8 — The Polished Companion

## Stage 9 addendum

[Voice Everywhere](STAGE_9_VOICE_EVERYWHERE_REPORT.md) adds shopping App Intents. [Unsigned compile run](https://github.com/blameitonchris/ADHD/actions/runs/52185310862) succeeded. Physical Siri testing and signing remain pending. Earlier test results below describe their original builds.

This is a development preview on `stage8/polished`. Production remains on GitHub Pages. No Apple signing, TestFlight distribution, app submission, new service or purchase was performed. The separate Android project was untouched.

[Shopping](docs/stage8/shopping.png) · [Favorites](docs/stage8/favorites.png) · [Return prompt](docs/stage8/return.png) · [Hands-on guide](docs/stage8/TESTING.md) · [Backup and sync design](docs/stage8/LOCAL_DATA.md)

## What changed

- **Shopping.** Native HTML checkboxes with associated labels replace completion switches for purchases and stops. The label is a 46 CSS pixel minimum target. A checkmark, muted text and strikethrough confirm completion without moving the row. The progress indicator counts named items at existing stops, excluding drafts. The existing done flag, stop state, quantities, destinations, reminders and save path remain authoritative. Settings still use switches.
- **My Favorites.** The compact Today row offers three editable shortcuts, with fourteen supported destinations. Move up or down, remove, replace, hide or reset through Settings → Help & Support. Hidden tools are skipped. Planner keeps the seven direct actions and Add task above Projects. Its labeled group preserves existing keyboard and spotlight targets.
- **Gentle Comeback.** Foreground activity on this device sets a local timestamp. After 3, 7 or 14 days the optional Today card offers review, a lighter plan or normal use. Dismissing the offer records no scheduling changes. Review covers earlier flexible items, the past month of repeating work, upcoming fixed items over the next week, active or held projects, unfinished outings, reminders and opted-in follow-ups. Use existing task editing, project archive and scheduling controls. The two-priority shortlist is temporary. It links to Momentum, Time budget, Simplify My Day, Reset, What-If, Friction Detective and project handoff. There is no automatic rescheduling or mass archive.
- **Report a Problem.** Available in Help & Support and Safety Net. Preview and edit before copying, saving a text file or using supported sharing. The category and typed text are included. Optional details add Stage 8, platform, a limited browser or OS token, minute-level time and connectivity. A user can still type private information. No automatic sending, journal scan, location, credentials or library dump. On iPhone the file path uses the system activity sheet. Actual clipboard and Telegram delivery depend on device permissions and installed apps.
- **Calendar.** In the native build, Connect Apple Calendar requests event access on iOS 16 or full access on iOS 17 and newer. No source is automatically selected. EventKit expands occurrences and omits canceled events. The app reads from 31 days before today through the coming year, refreshes on foreground, changes and a five-minute visible poll, and replaces its in-memory projection. Identifier and start distinguish occurrences. Titles default to Busy. Planner distinguishes external events, including free and all-day entries. Busy intervals feed overlap detection, replanning, budget and What-If. Mission Ready and At a Glance can display appointments. Widgets can receive the next busy time for today with sharing enabled. No calendar writes. Manual refresh or disconnect is available. The web provides an explanation and retains calendar file export. Device-side permission, recurrence and time-zone behavior still require verification.
- **Local data.** Stage 8 adds optional preferences without changing v3 or requiring a library reset. Existing backup validation, revision checks and delayed success reporting remain. Unsupported v3 fields fail closed. Native permissions and external calendars are device-specific. Local metadata records changed keys and deletions in the same IndexedDB transaction. No remote backend is configured. Sync & Devices explains the current state, including how to move a backup manually. Review the [provider decision and activation contract](docs/stage8/LOCAL_DATA.md) before enabling any cloud connection.
- **Discovery.** Six Stage 8 cards bring What’s New to 28 cards, newest stage first. Search covers nine everyday questions. The nine-lesson Stage 8 chapter and six-step Make ADHD Your Own walk-through append to the existing tour. Practice examples reset between steps. Completing a lesson does not add its example to the library. Introductory iPhone guidance remains read-only where appropriate.
- **Evidence.** Restored the referenced original screenshots and phone checklists for Updates 6.1 and 6.2 and Stages 6 and 7. Removed links to untracked large galleries, PDFs and logs. Historical evidence is labeled separately. The three new captures are actual app views in Chromium using a disposable library. No Apple screenshots were fabricated.

## Simulator reliability

The earlier [successful build](https://github.com/blameitonchris/ADHD/actions/runs/51881661710) established a short smoke launch. [Run 51882138809](https://github.com/blameitonchris/ADHD/actions/runs/51882138809) and [run 51883161909](https://github.com/blameitonchris/ADHD/actions/runs/51883161909) ran into the old time limit around launch. The earlier evidence did not isolate the exact Apple service involved.

The [workflow](.github/workflows/iphone.yml) inventories actual installed iPhones, selects an available one, validates packages, compiles unsigned app and extension binaries, checks simulator app services, runs Swift checks and uploads compiler evidence early. A separate smoke step installs and launches the app and checks process survival. Each shopping phase launches a new process in the same container, waits for a WKWebView result file, captures a screenshot and checks an explicit success marker. The original 55-minute job limit was exceeded twice. Revision 8137161 adds per-command timeouts for simctl, optional screenshots after assertions, simulator shutdown, stale-file checks and a 35-minute job limit. Artifact retention is two days. The JavaScript harness is copied only into the CI simulator build and its host is gated to debug simulator builds.

The earlier queued run 51975576416 was canceled before execution to let the combined build proceed. [Stage 8 build ca302c8](https://github.com/blameitonchris/ADHD/actions/runs/51976659708) passed native compilation, embedded widget verification, simulator boot, Swift checks, install, smoke launch, trip creation, editing and final verification across launches. The run checked Walmart and Big Y, all seven items, two renamed items and two checked items. GitHub showed successful uploads. Direct artifact download here returned HTTP 403, so no claim relies on visually inspecting the simulator screenshots.

**The job as a whole was canceled.** All three shopping phases succeeded, then GitHub reported the timeout during final cleanup. [Expanded run d628d4a](https://github.com/blameitonchris/ADHD/actions/runs/51978420065) also compiled both binaries and passed Swift, launch, create and edit. It confirmed the flexible task and fixed appointment survived the first restart and recorded a paused timer. The final verification step had no conclusion when the job timed out. The exact stalled operation could not be identified. A screenshot or stuck simulator service is possible. A passing JavaScript harness cannot establish native timer restoration. [Follow-up run 8137161](https://github.com/blameitonchris/ADHD/actions/runs/52007554680) exercises the timeout and cleanup changes.

## Measurements

[Raw measurements](docs/stage8/benchmark.json) are ten alternating pairs of fresh Chromium profiles at 390 × 844 using local production builds, reduced motion, the same dependencies and no network throttling. Run `node scripts/stage8-compare.mjs /path/to/stage7/dist` with the baseline built from cdd7b31. Durations include browser automation. Medians are rounded. Small differences may reflect run-to-run variation.

| Metric | Stage 7 | Stage 8 |
|---|---:|---:|
| Initial decoded JS bytes | 686,939 | 672,019 |
| All app JS chunks, bytes | 686,939 | 714,862 |
| First welcome, ms | 396 | 383 |
| Open Planner, ms | 88 | 87 |
| Open errands, ms | 69 | 68 |
| Offline reload, ms | 151 | 160 |
| Open guide offline, ms | 80 | 112 |
| Reported JS heap, bytes | 6,251,878 | 6,348,995 |

The initial bundle shrank by 14,920 bytes. The complete offline cache includes additional code. Insights, Show Me Around and support panels load on demand. The spotlight and its target mount together. A preliminary run exposed a 389 ms median for the first offline guide open. Transitioning to the guide while its code loads reduced that delay, although the final median remained above Stage 7. Vite still warns about the main chunk exceeding 500 kB. No battery, native startup or whole-app speedup claim follows from these browser results.

## Validation and limits

| Check on the updated development branch | Result |
|---|---|
| TypeScript and production web build | Passed |
| Core and Stage 8 unit tests | 66 passed |
| Chromium production suite | 116 passed including both additional accessibility scenarios |
| iPhone notification and projection unit tests | 6 passed |
| Capacitor asset sync and bridge tests | Passed in Chromium with synthetic responses |
| Simulator harness logic in Chromium | Create, edit, verify passed with tasks and paused timer |
| Real macOS runs | See the [native verification matrix](APPLE_NATIVE_FEATURE_MATRIX.md) for individual results and timeouts |
| Physical iPhone and TestFlight | No device or signed build tested |
| Local Markdown links | No missing relative file paths among 31 tracked Markdown files. External availability and anchors were outside this file check. |

To reproduce the browser checks run `npm ci`, `npm run build`, `npm test` and `npm run test:e2e` with Chromium installed. For the iPhone asset checks use `npm run ios:sync`, `TZ=America/New_York npm run ios:test` and `CHECK_SIM_SCRIPT=1 node tests/iphone.mjs`. Native compilation requires [the macOS workflow](IPHONE_CLOUD_BUILD.md). The Stage 8 label is xcode-27. The exact Xcode patch, simulator model and OS version could not be recovered from the two canceled jobs. Do not infer them from an older successful build.

- The web build, Capacitor sync and local iPhone asset build ran on Linux. The Swift evidence comes solely from GitHub's macOS runner. The last web navigation adjustment postdates the simulator dispatch. It changes React navigation scheduling only.
- The browser regressions cover separate profiles, process exit, concurrent tabs, quota failures, retries, archive restoration with photos and recordings, legacy migrations, multi-store checklists, offline lazy chunks and isolated tutorial progress. The Stage 7 → 8 service-worker upgrade test preserved the snapshot and offline image and retired the former cache. Restart tests confirmed reminder catch-up and a private letter. Simulated safe areas passed at 320 × 568, 390 × 844 and 844 × 390. Connected spotlight positioning passed at six viewport sizes.
- Desktop Firefox 153.5.1 at 1024 × 437 and WebKitGTK at 390 × 844 each completed the 101-step tour on the preceding web build. The WebKit script initially checked the lazy feedback form too early. It passed after waiting for the actual dialog. These are desktop engines. They do not certify iOS Safari or VoiceOver.
- The application uses native checkbox semantics, labeled progress, keyboard controls, current-page announcements and dismissible dialogs. The shopping screen returns through Smart Errand Bundling and My Journey on Escape. The accessibility tests check each level, both themes, larger text, keyboard activation, target heights, axe rules and dialog bounds at four phone sizes and landscape.
- The simulated iOS bridge covered permission denial, source selection, duplicate filtering, generic versus visible titles, disconnect, location review, backup, lock cancellation and model fallback. The scheduling and projection tests use synthetic events and credentials-free fixtures. No Apple account, real device, live calendar or external messaging service was used.
- Local reconciliation tests exercise two independent copies, edits, deletions, duplicate and stale revisions, conflicts, malformed input, restore and metadata privacy. No real cloud login, transfer, conflict UI, account recovery or remote attachment retry has been verified. Local history stores latest markers only.

## Next actions

1. Review this branch privately. Try Show Me Around → Browse chapters → Make ADHD Your Own. Use a sample library and verify the saved trip after reopening.
2. Use the [device checklist](docs/stage8/TESTING.md) for signed device work. Confirm Apple Developer membership, registered app and widget IDs, App Group and signing profiles first. Validate data migration, permissions and all device-only integrations before any beta. Apple enrollment and signing access are unverified.
3. Review [the sync design](docs/stage8/LOCAL_DATA.md). Continue using private file backups until authenticated transfers are authorized, implemented and tested.
4. Obtain separate approval before publishing the website, purchasing services or distributing an Apple build. The production branch and Android app remain unchanged.
