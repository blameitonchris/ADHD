# From Linux to an iPhone beta

You can stay on Linux. A GitHub-hosted Mac runs Xcode, Apple's compiler and device simulator. A successful simulator job proves only the checks it lists. It cannot produce an installable iPhone app for a friend.

## Check a change without paying for membership

1. Open [the workflow](https://github.com/blameitonchris/ADHD/actions/workflows/iphone.yml). Choose Run workflow and select the intended branch. Read the version, build, boot and test steps separately. Download simulator-evidence while available. See [cloud setup](IPHONE_CLOUD_BUILD.md).
2. The job checks out source, installs Node packages, builds the React screens, copies them into Capacitor, resolves Swift packages, then compiles the application and widget. It uses an available iPhone simulator. No signing or distribution is included.
3. For a hands-on Xcode session on a trusted Mac, clone main, run npm ci, npm run ios:sync and npm run ios:open. This opens ios/App/App.xcodeproj. Choose App and a simulator, then Run. [Detailed local instructions](HOW_TO_BUILD_ADHD_FOR_IPHONE.md).

## Prepare a real phone build

4. An Apple Account is your login. Membership in the Apple Developer Program enables App Store and TestFlight distribution. Check [Membership details](https://developer.apple.com/account/) first. If necessary, review [enrollment](https://developer.apple.com/programs/enroll/) with the intended seller. Choose individual or verified organization enrollment, set up two-factor authentication, confirm the legal identity and check the current price. The standard US price is usually $99 per year. No purchase has been made. Keep passwords private.
5. Choose permanent app, widget and App Group IDs together. App Groups let the two programs read one small summary. Register them to the same team. Keep IDs stable across updates. Recheck profiles whenever a capability changes. A signing certificate identifies the builder. Each provisioning profile permits that signed target and its capabilities. A free personal team may lack App Groups.
6. For direct testing with a connected Mac, register the phone, enable Developer Mode, select your team on both targets, use development signing and press Run. Without a Mac, use TestFlight after the following steps. You do not need to turn on Developer Mode for TestFlight.

## Prepare a private beta from Linux

7. Create the App Store Connect record for the final identifier. Check access to Certificates, Identifiers & Profiles and App Store Connect. Choose a new build number for each upload. Keep the app and extension marketing version and build number identical. Review [beta instructions](TESTFLIGHT_BETA.md).
8. Once explicitly authorized, configure a separate protected macOS distribution job with a human approval gate. Use an ephemeral keychain, Apple Distribution identity, matching app and widget App Store profiles and a restricted App Store Connect key from protected storage. No secrets belong in code, logs or chat. This job has not been created or authorized.
9. That job should build from a reviewed tag, run npm ci and npm run ios:sync, then use xcodebuild archive with the App scheme, Release configuration and generic iOS destination. Validate the archive and embedded extension entitlements, export with app-store-connect distribution options and verify both signatures. After upload approval, use Apple's supported Xcode upload path. The equivalent interactive path is Product → Archive → Organizer → Validate App → Distribute App → App Store Connect. Wait for processing and answer compliance questions.
10. After approval to invite, select the build in App Store Connect → TestFlight. Use an internal group for eligible team users. For friends use an external group, provide beta details and review contact, submit for Beta App Review where required and wait for clearance. Then invite by email. Ask the tester to install Apple's TestFlight app, open the invitation, accept and install. Collect feedback in App Store Connect → TestFlight and use the [checklist](TESTFLIGHT_BETA.md). Do not request backups.

## Public release and updates

11. Complete the [listing drafts](APPLE_STORE_DRAFTS.md), real-device screenshots, legal contact, privacy answers, age and content questionnaires, distribution rights, countries and price. Complete the [readiness checklist](APPLE_STORE_READINESS_CHECKLIST.md). Resolve beta issues and test an upgrade without deleting the old installation.
12. With separate approval, select the validated build, set manual release, explain the permission flows to reviewers and submit for review. Respond to any questions. After approval obtain release authorization before pressing Release This Version.
13. For updates, keep the app identity and storage origin, test a private backup and in-place upgrade, bump both build numbers and the release version as appropriate, repeat beta and review, then monitor crashes and feedback. Preserve the previous tag and archive. Correct problems with a newer compatible build.
