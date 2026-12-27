# Apple feature matrix

## Stage 9 addendum

[Voice Everywhere](STAGE_9_VOICE_EVERYWHERE_REPORT.md) adds shopping App Intents. [Unsigned compile run](https://github.com/blameitonchris/ADHD/actions/runs/52185310862) succeeded. Physical Siri testing and signing remain pending. Earlier test results below describe their original builds.

## Stage 8 evidence

See the [current report](STAGE_8_POLISHED_COMPANION_REPORT.md) and [physical test plan](docs/stage8/TESTING.md). The following rows describe individual successful steps despite two canceled workflow conclusions. The earlier matrix below remains historical.

| Feature | Source | Native compiled | Automated evidence | iOS simulator | Physical | TestFlight | Blockers |
|---|---|---|---|---|---|---|---|
| App and extension | Yes | Yes | Swift checks and launch | Passed both builds | No | No | Signed installation and upgrade |
| Multi-store checklists | Yes | Yes | Chromium, WKWebView | Three launches passed in 51976659708 | No | No | VoiceOver and actual hardware |
| Flexible task and appointment | Yes | Yes | Restart checks in 51978420065 | Create and first reopen passed | No | No | Final job timeout |
| Timer | Yes | Yes | Browser and Swift labels | Start and pause passed, resumed state unconfirmed in 51978420065 | No | No | Verify resume on relaunch |
| Apple Calendar | Yes | Yes | Synthetic bridge and availability calculations | No live EventKit calendar checked | No | No | iOS 16 event access or 17+ full access, device testing |
| WidgetKit and ActivityKit | Yes | Yes | Stale state, labels, redaction, time zone | Swift checks only | No | No | Signed group, system UI and Island |
| Notifications and arrival | Yes | Yes | Request logic and permission mocks | Delivery unverified | No | No | User consent and actual destination |
| Siri, lock and models | Yes | Yes | Simulated bridge and review flow | No system interaction | No | No | Compatible hardware, authorization and model |
| Feedback and preferences | Yes | Yes | Browser tests | No native sharing check | No | No | Files, clipboard, share sheet |
| Sync | Local metadata | Local code bundled | Revision and conflict decisions | No cloud | No | No | Authorized private backend and identity |

## Earlier Phase C+D evidence

Evidence from [GitHub Actions](https://github.com/blameitonchris/ADHD/actions/runs/51881661710) on Xcode 27.1, build 27A9275, Apple Swift 6.4. The launch check is for 50f97da. The [expanded implementation](https://github.com/blameitonchris/ADHD/actions/runs/51883161909) also passed compilation and Swift checks at bfccbd5. UI simulations use a separate Chromium process. No signed device or Apple account access was provided.

| Feature | Minimum supported OS/hardware | Implemented | Compiled | Simulator tested | Physical device tested | Needs permission | Needs Apple account access | Remaining limitations |
|---|---|---|---|---|---|---|---|---|
| Capacitor app | iPhone iOS 16 | Yes | Yes | Installed and launched | No | No | Signing only | Older iOS versions pending |
| App Group file | iOS 16 | Yes | Yes | Snapshot logic only | No | Sharing opt-in | Group and profiles | Check signed cross-process access and revocation |
| Home Screen widgets | iOS 16 | Small, medium, large | Yes | SDK type check only | No | User adds widget | Signed group | Visual sizes, tinting, deep links and refresh budget |
| Lock Screen widgets | iOS 16 | Inline, circular, rectangular | Yes | SDK type check only | No | User adds widget | Signed group | Redaction and locked visibility |
| Focus Live Activity | iOS 16.2+ in this app | Yes | Yes | State labels only | No | User preference and iOS authorization | Signing for phone | Stale state, dismissal and recovery |
| Dynamic Island | iOS 16.2+, compatible iPhone | Three presentations | Yes | No visual check | No | Live Activities | Signing for phone | Verify compact and expanded layouts |
| Foundation Models | iOS 26+, compatible hardware, region, language, enabled model | Structured suggestions | Yes | No inference | No | Explicit request | Signing for phone | Accuracy, refusal, availability and latency |
| App Intents | iOS 16, Siri or Shortcuts | Seven actions | Yes | No Siri invocation | No | Siri settings as applicable | Signing for phone | Confirm discovery and cold/warm routing |
| Private Access | iOS 16, passcode or supported biometrics | Whole app | Yes | No biometric prompt | No | Face ID consent where required | Signing for phone | Check app switcher and passcode fallback |
| Local reminders | iOS 16 | Yes | Yes | No system delivery check | No | Notifications | Signing for phone | Lock Screen and background delivery |
| Location and arrivals | iOS 16, location services | Yes | Yes | No real location | No | When In Use, precise and notifications for entries | Signing for phone | Entry timing and repeated entries |
| Backups | iOS 16 | Yes | Yes | No Files round trip | No | User chooses destination | Signing for phone | Stress large media and interrupted exports |
| Tutorial and search | iOS 16 | 36 iPhone steps | Web assets built | Browser automation only | No | None in practice | Signing for phone | VoiceOver, Dynamic Type, touch and keyboard |
| Shopping across restarts | iOS 16 | Two stores, seven items | Yes | Full sequence unconfirmed | No | None for shopping lists | Signing for phone | Confirm saves, edits and checkmarks after relaunch on iOS |
| TestFlight | Signed device build | Preparation only | No distribution archive | No | No | Owner approval | Membership, profiles and App Store Connect | No upload or invitation |
