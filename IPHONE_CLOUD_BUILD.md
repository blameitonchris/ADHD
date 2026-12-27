# Build from Linux with GitHub Actions

## Stage 9 addendum

[Voice Everywhere](STAGE_9_VOICE_EVERYWHERE_REPORT.md) adds shopping App Intents. [Unsigned compile run](https://github.com/blameitonchris/ADHD/actions/runs/52185310862) succeeded. Physical Siri testing and signing remain pending. Earlier test results below describe their original builds.

## Stage 8 workflow

Run on the development branch. Inspect compiler-and-swift for inventory and early checks, then simulator-evidence for diagnostics and screenshots. Artifacts expire after two days. Each shopping phase launches the app in the same simulator container and requires an explicit result from WKWebView. The script is bundled only by the simulator workflow. Use `CHECK_SIM_SCRIPT=1 node tests/iphone.mjs` after `npm run ios:sync` to debug the script in Chromium. Only the GitHub job runs the actual simulator.

[Stage 8 report](STAGE_8_POLISHED_COMPANION_REPORT.md)

You can check the Swift build without owning a Mac. The hosted runner is temporary. It cannot provide an interactive phone or install the app on your friend's iPhone.

1. Open [iPhone simulator](https://github.com/blameitonchris/ADHD/actions/workflows/iphone.yml). Choose **Run workflow**, select the revision you want to check and run it. This button becomes available when the workflow is on main. Pushing relevant changes to iphone/cloud-cd also runs it. No deployment happens from this workflow.
2. Open the job and inspect the runner inventory, versions, npm install, React, Capacitor sync and native checks. The command used by the runner is in [scripts/ios-simulator.sh](scripts/ios-simulator.sh). It resolves Swift Package Manager dependencies and uses the iOS Simulator SDK with signing disabled. The extension is an explicit dependency of App.
3. Under Artifacts, download **simulator-evidence** within two days. Check build.log, devices.json and the Xcode result bundle. If the simulator tests ran, look for checks.txt and smoke.txt. Check launch.png for the first screen. The simulator-only QA harness uses a fresh app, a synthetic shopping trip, and separate create, edit and verify launches. Look for shopping.txt and three matching screenshots when that check runs. The harness is excluded from device builds. A process check alone cannot establish that every feature works.
4. If a job waits for a Mac, check its status before retrying. For a compiler error open the first error annotation. For a missing runtime, compare devices.json against the supported deployment target and GitHub's [current image](https://github.com/actions/runner-images/blob/main/images/macos/xcode-27-arm64-Readme.md). The script selects an available iPhone from the standard installed iOS runtimes, preferring iPhone 17.

The [standard public repository runner](https://docs.github.com/en/billing/concepts/product-billing/github-actions) uses the xcode-27 label, with no larger runner or purchased plan. The job is skipped on private copies. Check billing and artifact retention before changing runner class, visibility or storage. Logs are public. Use only synthetic records. No App Store signing materials are read or uploaded.

## What you can test on Linux

Use Node 24. Run npm ci, npm test, npm run build and npm run test:e2e. Install Playwright Chromium if needed. Run npm run ios:sync followed by TZ=America/New_York npm run ios:test to inspect the phone-sized Chromium simulation. This uses fake system responses. The real compiler runs separately in Actions.

## Signing and TestFlight later

The current bundle IDs are provisional. Before inviting testers, obtain authorization to enroll in the [Apple Developer Program](https://developer.apple.com/programs/enroll/). Choose individual or eligible organization enrollment, enable two-factor authentication and complete Apple’s identity and agreement steps. Do not send account passwords to a developer.

Register two explicit IDs for the app and widget and one shared App Group. Current placeholders are io.github.blameitonchris.direction, io.github.blameitonchris.direction.widgets and group.io.github.blameitonchris.direction. Update the Xcode target configurations, Capacitor config, Shared.entitlements and DaySnapshot.group together if they change. Enable the same group for both targets. Match version and build numbers. Personal Team signing should not be relied on for App Groups.

For development on a registered phone use a development identity and a profile for each target. For TestFlight, create the app record in App Store Connect, obtain distribution signing and matching App Store profiles for both targets, and select an authorized team. A separate, approval-gated macOS workflow can archive for generic iOS, validate the entitlements and export a signed build. Keep certificates and profiles in protected secret storage and import into a temporary keychain only in that separate job. Never expose them to a public branch build. App Store Connect automation needs a restricted key with appropriate access. The current workflow cannot sign, upload or invite anyone.

Complete the [review checklist](APPLE_STORE_READINESS_CHECKLIST.md), then request separate approval before uploading. External TestFlight may need Beta App Review. Confirm consent and capture device results before describing hardware features as verified.
