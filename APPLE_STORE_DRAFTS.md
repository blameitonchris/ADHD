# App Store drafts · Owner review required

## Stage 8 working copy

Suggested description addition after validation — Pin three everyday tools, check items off as you shop and review unfinished plans after time away. On iPhone you can choose which calendars to see alongside your plans.

Draft privacy text — If you connect Calendar, the app reads selected events to show availability and leaves Apple Calendar unchanged. Hide event titles, disconnect in Help & Support or revoke access in iPhone Settings. Your problem report is shared only through a destination you choose. Review the text for personal details first. The app stores preferences, a return timestamp and local change markers. There is no automatic cloud transfer. Confirm data handling across SDKs and third-party share destinations before finalizing privacy answers.

## Listing

**Name** — All Days Have Direction

**Subtitle** — Plan your day and find focus

**Category** — Productivity

**Keywords** — planner,focus,timer,journal,routine,reminder,shopping,task,calendar,widget,checklist

**Description**

Start with one thing. All Days Have Direction brings your daily plan, focus timer and journal together so you can see what’s next and adjust when the day changes.

Write down a thought, review suggested tasks and choose what belongs in your plan. Protect appointments, break down a project and group shopping lists by store. When you get interrupted, come back to your timer, notes and next step.

Your planner works offline. You decide when to export a backup. There’s no account to set up.

**Optional paragraph pending device verification** — Add a widget to see your next commitment, follow your focus timer on the Lock Screen or open a draft through Shortcuts. Choose optional arrival reminders and protect your planner with device authentication. On supported devices, Apple Intelligence can suggest manageable steps for you to review. Availability depends on device, settings and operating system.

**Age rating** — General productivity with private user-authored notes. No intended clinical advice, public sharing feed, gambling or violent content. Complete the current questionnaire including generative features, user content, web access and any health topics. Apple determines regional ratings. No rating or Kids Category eligibility is assumed.

## Asset plan and review notes

- The original compass artwork is in the [1024 px icon set](ios/App/App/Assets.xcassets/AppIcon.appiconset). Check final icon masks, contrast and required variants in the archive.
- Use real app screenshots with fictional content for Today, Planner, focus, the two-store trip, journal and optional settings. Capture each required display class listed in App Store Connect. The CI launch and shopping screenshots, when available, are engineering evidence. Do not use the browser mock previews as Apple screenshots. Only include system surfaces captured on a supported test device after verification.
- No preview video is required for this draft. Provide final seller identity, copyright owner, support and privacy URLs, review contact, locales, territories, price, accessibility responses and content rights. Suggested paths after owner approval are /ADHD/support/ and /ADHD/privacy/. Neither URL is published by this draft.
- Provisional audit against [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/). Recheck the current text before submission. For 2.1 test crash-free launch, restore and permission denial. For 2.3 use accurate screenshots and hardware requirements. For 4.2 demonstrate offline planning, native alerts and system extensions in the review notes. For 5.1 minimize use of precise location, make each permission optional, explain retention and sharing and avoid unexpected transfers. For 5.2 verify rights to all names, fonts, images, audio and third-party libraries. Avoid claims of medical treatment or guaranteed alert delivery. Check all links and remove beta copy before review.

## Draft privacy policy

**Controller, effective date and contact** — To be supplied by the owner before publication.

All Days Have Direction stores your plans, journal entries, routines, activity history, shopping lists, settings, drafts and any media you add in the app on your device. Your Safari library is separate. The app has no account or automatic app-managed cloud sync. Operating-system backups and services you choose may keep copies.

If you enable notifications, iOS receives scheduling information and, if you allow it, activity or store names. With location access the app requests a reading when you ask. It stores a point and radius after confirmation and can ask iOS to notify you on entry. It does not create a continuous movement history. You can remove saved points and change permissions in Settings. Old backups and delivered alerts may still contain earlier information.

Optional widgets use a shared local file containing a limited day summary. Names are optional. A Live Activity may display focus time and an optional title. Someone looking at your device may see cached content. Planner lock uses Apple's device authentication. The app receives the result, not biometric templates. This lock controls viewing and does not encrypt exported files or secure external screen surfaces.

Microphone access supports audio notes where available. Keyboard dictation and Siri follow your system settings. Browser speech recognition may involve a separate service under the web version’s consent flow. The native note assistant requests the on-device Foundation Models model only for the input or displayed plan you choose. No external model provider is configured. Check suggestions before saving them.

Your data stays until you edit or delete it, replace it by importing a backup, remove the app or lose local storage. To erase records, export a copy first if needed, turn off optional sharing and reminders, then use Settings → Privacy & backups → Delete all local data. Remove exported copies, notifications, shared files and operating-system backups separately. The device lock may remain set. If you contact support, share only the minimum details necessary. The owner must define support retention, deletion requests and applicable legal rights before publication.

## Draft App Privacy answers

| Data or capability | Current design | Evidence still required |
|---|---|---|
| Identifiers, advertising and tracking | No advertising or tracking service configured | Inspect network traffic and every SDK in the release archive |
| Notes, tasks, audio, photos, contact names and precise location | User-entered, locally processed, optional exports | Verify file protection, background behavior, device backups and external sharing |
| Diagnostics and support | TestFlight or voluntary reports may reach Apple and the developer | Confirm analytics settings, support providers, retention and linkage |
| Siri, keyboard dictation, local model | OS services and an explicit on-device model request | Check platform policies, enabled languages, data flows and unsupported-device behavior |
| Dependencies | React, Capacitor, bundled fonts, icons, validation and local persistence | Review privacy manifests, required-reason APIs, SDK signatures, notices and release logging |

No final “Data Not Collected” answer has been selected. Review the [App Privacy definitions](https://developer.apple.com/app-store/app-privacy-details/) and actual off-device flows before completing disclosures. Never include private schedules in logs or test artifacts.

## Draft support page

**Need help?** Start with Show Me Around or the Safety Net. If records appear missing, return to the original browser or app and check whether the last save completed. Do not uninstall until you verify a backup. If saving fails, check available storage and export a private copy. To recover, inspect the backup totals before replacing the library.

For delayed alerts, check notifications, Focus, quiet hours, Precise Location and the selected point. Reopen the planner after travel. For an old widget, open the app, confirm sharing and allow time for iOS to update. If on-device suggestions are unavailable, type your note and choose Organize My Thoughts. If Face ID fails, use the system passcode option. Support cannot recover device credentials.

**Contact** — Owner must supply a monitored email or support form. Include app version, device model, OS, steps and a redacted error. Never send passwords, signing files, private backups or location details.
