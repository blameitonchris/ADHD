# Phase A · Apple readiness audit

## Stage 8 follow-up

This earlier assessment is historical. EventKit now reads selected calendars in the iPhone target. Apple appointments remain outside the editable task database. The simulator job separates boot, Swift tests, launch and shopping restarts. See the [Stage 8 report](STAGE_8_POLISHED_COMPANION_REPORT.md) for current evidence and the [Stage 8 test guide](docs/stage8/TESTING.md) for outstanding physical-device checks.

**Decision** — keep the existing React 19 application and bundle it in Capacitor. Implement the small OS-specific boundary in Swift. The site and the new app must remain independent. Audit baseline is recovered commit 15c5f9d.

| Area | Finding and required action |
|---|---|
| Rendering and routing | Vite uses relative paths. The context provider controls pages and modal sheets, with #glance for direct launch. Bundle a separate production target with no remote server. Keep the service worker and installation messaging web-only. Use native notification responses to open local records. |
| Interface | The existing viewport fits cutouts, CSS accounts for safe areas and a fixed two-row phone bar. Preserve all themes, large text, reduced motion and keyboard scrolling. Test software keyboard, VoiceOver, rotation and home indicator on real devices. |
| Local data | IndexedDB version 1 holds a versioned snapshot with optimistic revision checks. Writes queue, drafts recover, and JSON or gzip restore validates before replacing. Use WKWebView's persistent default store under a stable app origin. Initialize an empty library only on a missing snapshot. Never read or merge Safari. Eviction, uninstall and low disk remain risks. Replace blob downloads with an iOS file handoff. |
| Alerts | Browser reminders calculate due items on launch and wake. JavaScript can suspend. Compute a bounded set from committed local records and use UserNotifications for native delivery. Reconcile at startup, foreground, time changes and saves. Keep in-app catch-up. Wall dates use device time, elapsed focus uses absolute timestamps. Check DST gaps, changed recurrences and quiet hours. |
| Location | Errands have stable stop IDs and outings reference them. Names are ambiguous. Require confirmation of a measured or saved point and radius. Use one-shot Core Location with When In Use permission and system-managed region notifications. No Always request or continuous tracking. Region entry depends on accuracy, hardware, authorization, system budgets and device state. |
| Audio | Stage 7 uses browser speech detection and MediaRecorder separately. WKWebView support varies. Keep typing and keyboard dictation, gate audio capture by capability, include a microphone purpose string and avoid assuming native speech access. |
| Toolchain | Linux x86_64 has Node 24.22.3 and npm 11.19.1 but no Xcode, Swift or iOS SDK. npm latest Capacitor CLI, core and iOS are 9.2.1. CLI requires Node 24+, iOS peers with core ^9.2.0. The shipped Swift package declares Swift tools 6.0, iOS 16 and the template specifies iOS 16, Swift language mode 5. [Capacitor 9 setup](https://github.com/ionic-team/capacitor-docs/blob/main/docs/main/getting-started/environment-setup.md) specifies Xcode 27.0 minimum. Use its Swift 6 toolchain and an iOS simulator on a compatible Mac. |
| Review and testing | Verify signing, privacy manifest, microphone and location purpose strings, offline launch, notification permissions, locked alerts, real region crossings, cold taps, save errors, backups, appearance and accessibility. Demonstrate useful device integration under App Review guideline 4.2. Provide a public privacy policy and support channel. Avoid medical claims. |

The first release needs no push server, tracking SDK, account, migration, native speech service, App Group or background location mode. Use a native bridge for local alerts, one-shot fixes, Settings and export. Keep the feature directory honest about platform and test status.
