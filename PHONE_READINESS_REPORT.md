# ADHD — All Days Have Direction

## Update 6 · Device review checklist

Desktop Chromium and Linux WebKitGTK provide evidence about the implementation. Neither reproduces all iOS policies. No physical iPhone or installed iOS PWA was used. Safari and a Home Screen app can use separate storage. Do not assume a missing trip was deleted. Return to the original browser, URL and profile first.

For a private iPhone test, use the authenticated preview in regular Safari. Create **Shopping Trip** in **Planner → Smart Errand Bundling**. Save a Walmart and a Big Y list, reopen, check items, lock the phone, relaunch, then try Airplane Mode after an online load. Test an interrupted edit and backup download. Record iOS version, app launch method and exact messages. Use test data. Avoid clearing site storage or importing into a real library. See [Update 6](UPDATE_6_RELIABILITY_REPORT.md) for the full protocol.

## Update 5 · Phone readiness report

*Your day. Your path. Your pace.*

### 1. Assessment

**Ready for supervised phone testing with disposable examples. Hold public rollout until the device checklist passes.** The production build ran in isolated desktop Chromium profiles. No user profile, deployment or GitHub branch was modified by this review. Use an independent alarm or calendar for important commitments.

### 2. Mobile compatibility

Test coverage includes Today, Planner, Focus, Journal, Insights, Settings and Projects. Checks opened Focus Rescue, Brain Dump, Just Two Minutes, Reset my day, Time budget, Body Double, Scenes, Weekly reflection and Life Balance Garden offline. The layout test checked page, dialog, sheet and navigation widths at 320×640, 390×844, 844×390 and 768×1024. The navigation suite also covered 1366 px. A separate touch-emulated 320 px check with larger text showed six 51×66 px navigation targets.

Changes include display cutout padding, 44 px minimum height for common mobile controls, larger form text, scrollable dialogs and keyboard viewport resizing where supported. Dialog cleanup now closes the native dialog before removal, restoring keyboard focus in the Journal test. Reduced motion remains available by setting and OS preference. Charts retain adjacent text values. Automated accessibility checks cover Today, task editor and Settings. They cannot establish full screen-reader or motor accessibility. Native keyboards, notches, zoom and scroll comfort need human review.

### 3. Installation

The manifest uses ADHD as its short name, the full product title, standalone display, matching colors and relative identity, start and scope. The 192 and 512 px compass icons ship locally. The 512 px icon declares maskable support. Actual launcher cropping is unverified. The service worker runs in production on HTTPS or localhost. Installation is optional. See **Settings → On your phone** or the [installation steps](README.md#install-on-a-phone). Android and iOS installation flows have not been run.

### 4. Reminder findings

| Scenario | Evidence and limits |
| --- | --- |
| Open app | In-app appointment, interval prompt and timer checks passed. A stubbed service-worker notification call contained generic text. OS display and sound remain unverified. |
| Reload and offline | The inbox retained a single due appointment. Offline catch-up passed with a controlled clock. |
| Hidden tab | Unverified. Headless Chromium still reported a visible tab when another tab was brought forward. A headed test could not open the display. |
| Closed browser | A real Chromium exit and relaunch with a simulated missed time produced one inbox event, including after another reload. No test proves delivery while closed. |
| Sleep, screen lock, device restart | Unverified. The wake test advanced time and sent a visibility event. A desktop browser restart is different from rebooting a phone. |
| Permission denied or API absent | Simulated denial and missing API left in-app access available. Granting permission in the test harness does not reproduce a phone prompt. |
| Schedule changes | Logic checks include recurring dates, edited and deleted occurrences, lead times, overnight quiet hours, paused timers and duplicate suppression. |

The app checks local timestamps on launch, page return and regular ticks. Idle and hidden checks target 15-second boundaries. A visible running timer uses one-second ticks. Browser throttling can delay or stop these checks. Missed appointment reminders less than 12 hours old can enter the inbox. Alerts older than a minute are suppressed. Quiet hours suppress outward alerts and chimes. Multiple simultaneous notices are saved together, with at most one outward alert for the batch. A timer check-in can still appear on return. Delivery now follows the successful IndexedDB write. A conflicting tab cannot issue a second system alert for a failed write. Already-recorded messages are history. External calendar copies do not track later edits or cancellations.

**Important reminders** — Use the phone clock or save a timed activity to a calendar and check the alert there. A native implementation could schedule local OS notifications without a server, at the cost of platform development, store membership, permission handling and ongoing testing. Web Push would require a subscription service, server-side scheduling, connectivity, consent, subscription deletion, hosting and monitoring. Costs vary with volume and provider. Neither guarantees exact delivery under all OS policies. No paid service, native component or backend was added.

### 5. Data persistence

The existing IndexedDB database and version 3 snapshot remain in place. Series and exceptions include repeating activities, appointments, steps and reminders. The same snapshot stores active timers, sessions, projects and milestone history, categories, energy, notices, preferences, thoughts and journal entries including reflections and media. Garden growth is derived from saved time. Versions 1 and 2 migrate in memory on read. The next regular save writes the current structure.

Atomic revision claims reject stale writers. A malformed saved snapshot stops loading instead of creating sample records over it. A simulated quota failure left the committed plan intact and offered export of the unsaved copy. A separate update and restart check compared the entire fixture including paused timer and photo. Persistent storage is opt-in where available. Permission can be declined and no browser guarantees permanent storage.

### 6. Backup completeness

JSON includes inline base64 photos and audio. The optional gzip archive contains the same JSON. Backup format 1 adds an ISO export time alongside data version 3. Legacy exports still import. Validation checks structure, supported versions, category references, duplicate record IDs, attachment type and encoding constraints and active task links. The preview shows record and media counts and timer state. Import replaces after confirmation. It never merges. Browser alerts and chimes default off after restoration.

Representative tests restored JSON photos and project links. The gzip test canceled once, then restored a task-linked photo and synthetic microphone recording offline. Both media strings matched their originals, the image decoded and audio played. This verifies those examples, not every codec or file. Validation is not a signature or proof of authenticity. Files are unencrypted. Only import trusted copies. The gzip reader limits expansion to 128 MiB. Plain JSON is read into memory. Large files can exhaust phone memory. See [recovery guidance](README.md#backup-and-recovery).

### 7. Privacy and security

No analytics, ad SDK, remote fonts, embedded service credentials or automatic personal uploads were identified in the reviewed client. The offline workflow recorded no off-origin HTTP requests. Hosting providers still see ordinary requests for the site. Playback is local. Microphone access follows a recording action. Clipboard and supported share sheets receive selected text. System previews hide activity names, though the app title and timing may still be visible. In-app text, shared messages and calendar files can contain private details.

React renders imported text as text. The import test included markup that remained inert. The production HTML includes a no-referrer policy and a same-origin content security policy allowing local data and blob media, inline styles, and no plugins, frames or form submissions. GitHub Pages does not expose arbitrary response header configuration. A dedicated host could additionally enforce frame-ancestors, nosniff and restrictive Permissions-Policy headers. Other paths on the same origin share browser storage access. Local storage is not app-level encryption. No end-to-end encryption, HIPAA certification or medical-device claim is made.

The production dependency audit reported zero known advisories at review time. This is not an independent security assessment.

### 8. Offline functionality and updates

The worker caches 15 build resources including fonts, artwork, manifest, scripts and styles. Personal records remain in IndexedDB. Only listed local resources and the app shell are served from this cache. The update test served the previous build and candidate at the same local /ADHD/ path, waited for installation, closed the old client, checked scope and removal of the prior cache, restarted Chromium and verified offline photo access. New updates display a waiting notice without forcing a reload.

Offline tests covered activity creation, editing, focus completion, journal history, project operations, Brain Dump, Rescue, Insights, garden, scene assets and sound controls. Reset opened offline. Its apply and undo flow was tested separately. Browser offline simulation does not reproduce OS eviction or a phone cold start.

### 9. Performance

The production output is 1,627,929 bytes before transfer compression. JavaScript grew from 437,975 to 444,144 bytes. Vite reported 135.32 kB gzip for the new bundle. No new dependency was introduced. Idle updates dropped from once per second to roughly four per minute. The journal renders 40 records at a time, defers image decoding and avoids audio metadata preloads. A 600-entry fixture displayed 40 then 80 entries. Journal sorting, garden totals and Insights calculations reuse results across clock ticks. Sound is user-started and its audio context closes on stop or leaving Focus.

The whole snapshot is still validated and written on saves. Revision markers accumulate, and large media data can increase memory and storage pressure. No battery, physical phone latency or sustained load benchmark was performed.

### 10. Tests performed

| Check | Result |
| --- | --- |
| TypeScript and production build | Passed |
| Vitest | 29 passed |
| Playwright browser suite | 36 passed in desktop Chromium 156 on Linux |
| Separate upgrade and restart script | 1 passed |
| Separate missed-reminder reopen script | 1 passed |
| Physical phones and installed mobile apps | 0 tested |

The two standalone checks are separate from the Playwright suite. Regression tests include the previous 26 unit and 28 browser cases. Run npm test, npm run build and npm run test:e2e. Run node tests/restart.mjs with an optional prior build directory. Without one it simulates a prior worker version. For node tests/reopen.mjs serve dist on localhost port 3000. Both scripts use disposable profiles. Playwright WebKit downloads were blocked by network policy. No Safari, Firefox or Android browser result is inferred.

### 11. Real-device checklist

Run on Android Chrome and iPhone Safari, then repeat from installed icons where offered. Use sample data in a separate profile. Record device, OS, browser, installation mode, expected and observed time, permission and battery setting.

1. Load online, install using the README, relaunch, rotate and switch between all six sections. Check the keyboard, last field, save and cancel buttons, notches and navigation at increased text size. Try VoiceOver or TalkBack and reduced motion.
2. Create a timed activity with a five-minute lead. Repeat once in the foreground, once with another tab open, once with the phone locked, then with the browser closed. Separately test sleep and a device reboot. Inspect the inbox after reopening. Record missed or late alerts and check for duplicates. Never use an important appointment for this test.
3. Deny notifications, grant in site settings if supported, then try quiet hours, an edited appointment and a cancellation. Check previews on the lock screen. Verify ordinary phone alarm fallback.
4. Start and pause timers, sleep the phone, resume and compare to a clock. Test an incoming call while recording and while playing sound. Check that the microphone indicator turns off after canceling.
5. Add a photo, memo, project, thought and reflection. Export, check the files and restore to an isolated browser profile. Confirm links, playback and counts. Never replace a primary profile just to test.
6. Open once online, then relaunch in airplane mode. Edit, save, reopen and confirm data. Reconnect, test a staged update and check that no records changed. Repeat with a larger journal on a midrange device.

### 12. Remaining issues

OS alert delivery, mobile audio formats, virtual keyboards, launcher behavior, storage eviction, cross-device file transfer, real background throttling and battery usage remain unverified. Private browsing and separate installed profiles can isolate or discard data. Use one editing tab at a time.

### 13. Before public rollout

Complete the device checklist, fix any data loss, blocked controls or privacy exposure, and repeat backup restoration and upgrade checks on staging. Keep the reminder limitation visible. Review large-journal memory and dedicated-origin hosting before wider use. Release only after explicit approval.

## Stage 6 iPhone checks remaining

1. Use an empty test library in Safari. Export important information before testing. Never clear browser data to troubleshoot.
2. Open Show Me Around and try the connected walkthrough. Tap each gold highlight. Turn the phone sideways and verify that Next and Return to tour remain reachable. Pause and reopen.
3. Try VoiceOver, larger text and reduced motion. Repeat in the installed app, which may have separate storage.
4. Add pasta sauce to a saved destination. Reload and check both the trip and Mission Ready. Confirm a suggested time and undo it.
5. Export via Settings. Find the file in Files and verify the preview in an empty test library. Check offline reopening after loading online. Do not rely on background or locked-screen alerts.
