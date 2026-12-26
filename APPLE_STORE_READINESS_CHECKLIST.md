# Before TestFlight and the App Store

## Stage 8 · outstanding review

- [ ] Run the [Stage 8 test guide](docs/stage8/TESTING.md) on signed hardware including accessibility, app upgrades and system share destinations.
- [ ] Review EventKit access strings, calendar privacy, widget time projection, local history, reports and deletion. Confirm actual SDK data flows and update disclosures before submission.
- [ ] Replace draft listing images with approved device captures. Omit any claim of cloud sync. Confirm owner, support and privacy URLs, signing and separate release approval.

## Additional checks for the widget extension

- [ ] Register the extension identifier and shared App Group. Verify both provisioning profiles, embedded extension signature, minimum OS and matching versions in the archive.
- [ ] Review lock screen data exposure, cached widget snapshots and the Face ID purpose string. Verify passcode fallback, cancellation, reboot and returning from other apps.
- [ ] Review model availability, unsupported language and refusal behavior, App Shortcuts phrases and private disclosure. Ensure public screenshots match supported hardware.
- [ ] Run the [cloud checks](IPHONE_CLOUD_BUILD.md) and sign only in a separately authorized distribution environment.

**Current status** — source only. No enrollment, reservation, signing, Apple submission or review.

## Owner and identity

- [ ] Choose individual enrollment for a personal seller name or organization enrollment for a legal entity. Verify legal authority, D‑U‑N‑S number if required, two-factor authentication and local terms. Obtain approval for membership costs.
- [ ] Confirm name, branding rights, fonts, photos, audio and licenses. Check for naming conflicts. Register a final unique bundle identifier. Match Xcode, Capacitor and App Store Connect. Keep the app origin and identifier stable after launch.
- [ ] Set up the team, development and distribution certificates, devices and provisioning profiles. Use Xcode automatic signing where practical. Keep private keys and App Store Connect credentials in a trusted keychain or secret store.

## Product and privacy

- [ ] Compile, run and profile on supported phones. Verify permission denial, backgrounding, launch, accessible controls, backups and offline use. Check the latest required SDK and [submission requirements](https://developer.apple.com/news/upcoming-requirements/).
- [ ] Review [App Review guideline 4.2](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality). Show reviewers how to plan offline, run a persistent focus timer, set a local reminder, confirm an errand region and share a backup. Make the app useful even with permissions denied. A bundled website alone risks rejection. Acceptance is Apple's decision.
- [ ] Verify launch artwork and opaque 1024 px icon on devices. Capture real supported-size screenshots with fictional records. No medical diagnosis or guaranteed reminder claims.
- [ ] Publish a privacy policy and support page, link both in the app and listing and provide monitored contact details. Review precise and approximate location, audio, photos, notes, identifiers, diagnostics, device backups, third-party SDKs and user-directed exports. Check Info.plist purpose strings against actual prompts. Generate the Xcode privacy report, verify SDK signatures, privacy manifests and required-reason APIs. Complete App Privacy answers from actual data flows. Reassess tracking consent if practices change.
- [ ] Complete export compliance, age rating, content rights, accessibility information, pricing, territories, category, description, keywords, copyright, review contact, version and build numbers in App Store Connect.

## Beta and release

- [ ] Archive and validate. After approval upload to TestFlight, invite internal testers, review crashes and privacy reports, then prepare external testing and Beta App Review. Include clear test instructions and permission fallbacks.
- [ ] Fix release blockers and repeat restore and upgrade tests. Supply App Review with offline setup and sample task and location instructions. Explain no account is required.
- [ ] Obtain release approval before submission. Choose manual or phased release, keep the source tag and archive, monitor feedback and crashes, prepare a compatible corrective release and support data recovery.
