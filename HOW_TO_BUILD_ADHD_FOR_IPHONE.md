# Run All Days Have Direction on an iPhone

**Using Linux?** Start with [Build from Linux with GitHub Actions](IPHONE_CLOUD_BUILD.md). You can use a hosted Mac without owning one. The local steps below are optional. This version has an extension with a shared App Group. To sign the complete app on a phone you need matching entitlements on both targets. A free Personal Team may not support those capabilities.

**First milestone** — open an empty planner in the iPhone simulator. No purchase, signing certificate or Apple Developer Program membership is needed for this step. An iPhone cannot install this source archive directly.

## 1. Prepare the Mac

Linux can build the app interface and copy it into the project. Only Apple's tools on macOS compile the Swift code, link Apple's frameworks, run Simulator and sign an installable app.

1. Use a Mac supported by [Xcode 27.0 or newer](https://developer.apple.com/support/xcode/). This is the [Capacitor 9 minimum](https://github.com/ionic-team/capacitor-docs/blob/main/docs/main/getting-started/environment-setup.md). Install Xcode from the Mac App Store or Apple Developer downloads. Open it once and accept the license. In Xcode Settings install an iOS simulator runtime under Components or Platforms and choose the matching Command Line Tools under Locations.
2. Install Node.js 24 from [nodejs.org](https://nodejs.org/). It includes npm, the tool that installs the project's libraries. Open Terminal, run each line below, and wait for each to finish. Accept the developer tools installer if Git is missing.

```sh
xcodebuild -version
node -v
git clone --branch main https://github.com/blameitonchris/ADHD.git
cd ADHD
npm ci
npm run ios:sync
npm run ios:open
```

If using the source ZIP, unzip it, type `cd ` in Terminal, drag the extracted folder containing package.json onto the window and hit Return. Skip the clone and cd lines above. Run the last three commands. The sync command builds local assets and connects the Swift package. Run it again after interface changes. If Xcode says it cannot find capacitor-ios or public, close Xcode and repeat these commands from the project root. Never run cap add again on this existing project.

## 2. Run a simulated phone

In Xcode choose the **App** scheme in the top bar, an available **iPhone simulator** as the destination and the triangle Run button. Wait for packages to load and the phone to launch. The project targets iPhone with iOS 16 or later. Use a runtime actually supported by your Xcode. Try Today, create a task, close and reopen, then use Settings → What's New → Using ADHD on Your iPhone. Switch networking off and relaunch. If compilation fails, save the first red error in the Issue navigator with your Xcode version. A successful sync alone cannot establish a successful build.

## 3. Try your own iPhone

1. In Xcode Settings → Accounts add your Apple Account. Connect the unlocked phone by cable, trust the Mac and enable Developer Mode if requested under Privacy & Security on the phone.
2. Select the blue App project → App target → Signing & Capabilities. Choose **Automatically manage signing** and a team that supports App Groups. Repeat for DirectionWidgets. Signing identifies who built the binary. Xcode creates a certificate and a provisioning profile that permits this phone to run it.
3. The identifier `io.github.blameitonchris.direction` is provisional. If unavailable, choose a unique personal test identifier in Xcode for local testing. Changing identifiers creates a separate app library. Before distribution agree on the final identity, update capacitor.config.ts and both Xcode configurations, and keep them stable. Keep account details, certificates and profiles out of Git.
4. Select the phone instead of Simulator and press Run. Trust the developer under Settings → General → VPN & Device Management if prompted. Development profiles expire and may need rebuilding. Keep a private backup before reinstalling.
5. Follow [device checks](APPLE_PHASES_A_B_NATIVE_FOUNDATION_REPORT.md#physical-iphone-checks). Use test data. Record iOS version, model, access choices and actual outcomes.

## 4. Automated alternative

On a Mac, run `./scripts/ios-simulator.sh` from the root for an unsigned build. It installs locked dependencies and invokes xcodebuild. For GitHub Actions, use a manually dispatched job with read-only contents permission on a macOS runner that lists Xcode 27+ and an iOS simulator SDK. Check out main, select that Xcode, set up Node 24 and run the script. No signing secrets are needed. Check runner availability and included minutes first. A trusted self-hosted Mac or rented Mac with Xcode can run the same script. No cloud job or paid service was started.

## 5. Later, invite testers

Check your team capabilities before planning a physical device build. TestFlight and App Store distribution require paid Apple Developer Program enrollment. When ready, follow the [release checklist](APPLE_STORE_READINESS_CHECKLIST.md). After enrolling, register the final identifier, create its App Store Connect record, select your team, set a unique build number and choose a generic physical iOS destination. Use Product → Archive, then Organizer → Validate App. Only with release approval choose Distribute App → App Store Connect. Add beta instructions, compliance answers and testers in TestFlight. External testing can require Beta App Review. Never send signing keys to testers.
