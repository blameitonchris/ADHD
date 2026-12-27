# Siri and shopping

**Native iPhone development preview.** The unsigned app compiled in [GitHub Actions](https://github.com/blameitonchris/ADHD/actions/runs/52185310862). Siri discovery, speech, lock behavior and physical-device launch still require testing. The browser and Home Screen web app cannot register these actions.

## For a tester with an authorized installation

1. Open the native app once. Create a sample trip with two stores under Planner → Smart Errand Bundling. Existing Safari data stays separate.
2. Open Shortcuts, tap +, add an action and search for All Days Have Direction. Choose Add Shopping Item, supply a name or Ask Each Time, and name the shortcut. Try tapping it before using its name with Siri. Exact voice recognition varies.
3. Unlock the phone. Check the proposed name, select a trip and destination, adjust the quantity and confirm. A shortcut opens review. Wait for the app’s save confirmation. Cancel with Close to leave the list unchanged.
4. Try Read Shopping List to view remaining items in the app. It does not speak your list. Try Mark Item Purchased, Undo Purchased Item, Select Shopping Destination to move an item, Remove Shopping Item, Create Shopping Trip and Open Shopping Trip. Open Shopping Trips and Talk It Out remain available. Choose between matches explicitly. Removing an item needs another confirmation.
5. Test reopening, a cold launch, repeated requests, cancel, denied authentication, long values, offline mode, two similar store names and another app update. Check the checkbox and export a backup after each important change. Siri itself may need internet access. Local review uses the existing app library.

## For the project partner

Check enrollment and agreements in the [Apple Developer account](https://developer.apple.com/account/). Invite the developer with appropriate team, signing and App Store Connect access. Never send passwords, private keys or codes in chat. Confirm the app and widget bundle IDs, matching App Group, entitlements, capabilities and deployment targets. App Intents start on iOS 16. The actual supported minimum is the app target and its dependencies.

Use [the release guide](HOW_TO_TEST_AND_RELEASE_ADHD_ON_IPHONE.md) to prepare signing on a trusted Mac or authorized cloud runner with protected signing storage. Use an approved development profile and registered iPhone or a separately authorized internal TestFlight build. Keep signing separate from voice-check.yml. No certificates, enrollment, tester invitations, uploads or store submission are included here.
