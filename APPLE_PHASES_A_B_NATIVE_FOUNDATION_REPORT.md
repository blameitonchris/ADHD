# All Days Have Direction · Apple foundation

## Stage 8 follow-up

This earlier assessment is historical. EventKit now reads selected calendars in the iPhone target. Apple appointments remain outside the editable task database. The simulator job separates boot, Swift tests, launch and shopping restarts. See the [Stage 8 report](STAGE_8_POLISHED_COMPANION_REPORT.md) for current evidence and the [Stage 8 test guide](docs/stage8/TESTING.md) for outstanding physical-device checks.

**Status** — Editable source recovered on GitHub. Capacitor project generated, populated and tested at the interface and scheduling layers. The Swift code awaits its first Xcode build. There is no installable or signed iPhone build yet.

## Source and architecture

[Recovery evidence](GITHUB_SOURCE_RECOVERY_REPORT.md) · [Readiness audit](APPLE_READINESS_AUDIT.md) · [Beginner build instructions](HOW_TO_BUILD_ADHD_FOR_IPHONE.md)

The original source survived in the local checkout outside the README-only main history. Main now contains the Stage 7 baseline at 15c5f9d and Apple implementation at 970bf45. The public site continues to use gh-pages at e110cf8. A clean clone from GitHub reproduced the builds and simulated checks without changing tracked files. No production deployment, changes to the old Android project, account enrollment, migration or cloud service.

| Location | Responsibility |
|---|---|
| src/core and src/ui | Shared React 19 interface, local records, planning, timers, journal, feature directory, tutorial, reporting and backups |
| vite.config.ts and capacitor.config.ts | Website builds to dist with a worker. Separate iphone mode targets Safari 16 and copies dist-iphone into the app. No remote server or service worker required. |
| ios/App/App.xcodeproj and CapApp-SPM | iPhone target App, iOS 16+, SwiftUI host, Swift Package Manager connection to npm-installed Capacitor. CLI, core and iOS pinned at 9.2.1. |
| ios/App/App | Compass icon, launch screen, Info.plist, scene and application delegates, CapacitorView and custom DirectionPlugin.swift |
| src/core/iphone.ts and device.ts | Convert committed data to a bounded request list. Load the native bridge only in iPhone mode, serialize requests and report failures. |
| src/ui/IPhone.tsx | Permission center, confirmed regions, route handling and status refresh |

The app uses the provisional identifier **io.github.blameitonchris.direction**. No identifier was registered. The same fonts, imagery, themes, touch controls, safe-area CSS and reduced-motion rules are retained. Check the virtual keyboard, home indicator and system text sizes on hardware.

## Alerts and destinations

The existing model remains authoritative. Stable identifiers cover task occurrences, repeating appointments, transitions, Mission Ready preparation, Connection Keeper follow-ups, focus warnings, check-ins and completion. The Swift bridge reconciles owned pending requests via UNUserNotificationCenter, removes obsolete IDs, replaces changes and checks the resulting count. Active time uses persisted timestamps. Wall-time alerts use local dates converted to intervals at reconciliation. Travel while suspended may leave old times until the next refresh. Open after time-zone changes.

The rolling window covers today through day 14. At most 60 requests are submitted, including up to 12 unique entry regions. These are conservative app budgets below the historical 64 local notification and 20 monitored region limits. iOS can impose tighter limits. Regions take priority, followed by earliest alerts. Reopen to refill. No guaranteed wake or unlimited queue. Launch, foreground, significant time changes, manual refresh and relevant successful saves trigger reconciliation. Draft typing and tour progress do not reschedule. The in-app inbox handles foreground time reminders. Native delivery can be delayed or suppressed by iOS settings, Focus or device state.

One-shot CLLocationManager readings use When In Use authorization. No polling or Always entitlement. Review a point and radius of 100, 250, 500 or 1000 meters before saving. Reuse is explicit. A confirmed region on an errand references a saved outing and its existing shopping list. Enabled regions require precise authorization, sufficient accuracy, available services, an unfinished stop and notification access. Quiet hours suspend all arrival triggers because system region entries cannot be filtered by time at delivery. Repeated entry can alert again. Exact duplicate points are suppressed. Nearby overlapping circles can still fire separately. The bridge uses UNLocationNotificationTrigger, preserves unchanged regions and routes warm or cold taps to the trip, with Planner fallback if deleted. Device testing must establish background behavior with the requested permission.

## Library, privacy and learning

The native library starts empty in persistent WKWebView IndexedDB, independent of Safari. No automatic migration or synchronization. Atomic saves use revision checks, recoverable drafts and existing validation. The Safety Net shows storage context, save feedback and completed share activity. Protected temporary files feed the iOS share sheet. Verify the actual file in Files. Restore requires consent and disables native alerts and arrivals. Exports may contain coordinates and media. Deletion, space pressure, interruption or changing app identity can cause data loss.

[Permissions and tutorial](IPHONE_PRIVACY_AND_TUTORIAL.md) covers the iPhone-only 15-step spotlight and What's New preview. Practice does not authorize, acquire a position or schedule practice reminders. Microphone permission is optional for supported recording. Talk It Out keeps typed input and optional keyboard dictation. No native transcription or external AI was enabled. Always in View uses saved times on resume. No widget, Live Activity or speech recognition permission.

## Verification

| Check | Result |
|---|---|
| Linux, Node 24.22.3 and npm 11.19.1 | Clean GitHub clone, npm ci, TypeScript, both Vite builds and Capacitor sync passed. Both builds warned about chunks above 500 kB. |
| Existing tests | 60 core tests and 97 Chromium end-to-end tests passed. Coverage includes main pages, projects, Stage 6, Stage 7 speech scenarios, timers, offline reload, spotlight, storage faults, draft recovery, backup and restore. Walmart and Big Y kept all seven items under the correct stops through navigation, restart and editing. |
| Scheduling tests | Four additional Vitest cases passed in America/New_York covering permissions, privacy, recurring and edited times, DST, cancellations, prep, focus, caps, disabled services, duplicate and invalid points and restore. |
| Phone-sized Chromium | 390 × 844 bundled assets with external requests blocked and a simulated plugin. Passed empty launch, tutorial targets, safe practice, permission denial, synthetic fix, confirmation, pause and resume, reopening, notification route, deletion, export and restore, and focus countdown after simulated wake. |
| Project inspection | Xcode project parsed with the xcode npm parser. App target, Swift source membership, property list, storyboard XML, asset references, opaque 1024 px icon, local package link and absence of bundled worker checked. |
| Native build, iOS Simulator and physical phone | **Unverified**. This Linux environment has no Xcode, Apple SDK or simulator. Swift compilation, WKWebView behavior, Apple prompts, actual delivery, region crossings and signing all remain open. |

The clean-clone synthetic run reached its first checked screen in about 0.8 seconds. This includes test overhead and does not predict device launch speed. Measure startup, responsiveness, energy and memory with Instruments. Pay particular attention to the large bundle, long recurring schedules and base64 export of media libraries, which can hold multiple copies in memory. No battery or physical device performance measurements are claimed.

### Browser previews with simulated data

[Permissions](docs/iphone/permissions.png) · [Guided practice](docs/iphone/tutorial.png) · [Location review](docs/iphone/review.png) · [Shopping list](docs/iphone/shopping.png)

Reproduce with npm ci, npm test, npm run build, npm run test:e2e, npm run ios:sync and TZ=America/New_York npm run ios:test. Install Playwright Chromium first if needed. Use scripts/ios-simulator.sh on a Mac for the first unsigned build.

## Physical iPhone checks

1. Build with Xcode 27+. Run on Simulator, then a phone. Test clean offline launch, upgrade, force quit, reboot, low storage, draft editing and recovery. Confirm Safari stays separate. Check share cancellation, Files save and import using disposable records.
2. Deny and grant each optional permission. Revoke in Settings, return and verify status. Check generic and detailed alerts on a locked phone. Change a repeating appointment, delete another and pause a timer. Verify no stale or duplicate requests. Test airplane mode, quiet hours, Focus, travel and DST. Tap alerts with the app open and terminated.
3. Try disabled services and approximate access. Confirm a known point, leave the region, then enter again on foot when safe. Check reception indoors, repeat entries, restart, low power, navigation to the right store and cancellation after completing or removing it. Treat unsupported delivery as a release blocker for any advertised arrival guarantee.
4. Test VoiceOver, larger text, auto appearance, landscape, small screens, software keyboard, microphone interruptions and audio playback. Measure large-library memory and responsiveness. Record device, OS, build, steps and results.

## Later work

Follow the [App Store checklist](APPLE_STORE_READINESS_CHECKLIST.md). Resolve native defects before TestFlight. WidgetKit requires a signed extension, an App Group shared with the host and a minimal redacted timeline snapshot. ActivityKit needs Live Activity configuration, a widget extension, timer updates and end handling. App Intents and Siri need explicitly authorized actions and private entity selection. Check supported devices, model availability, user consent and fallback before Foundation Models. Optional Face ID needs LocalAuthentication, a usage description, a recovery path and decisions about keychain-backed encryption and app switcher privacy. None of these extensions are included.
