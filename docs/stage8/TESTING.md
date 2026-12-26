# Stage 8 verification guide

## Try the preview

Use a sample library. Open Show Me Around → Browse chapters → Stage 8 — The Polished Companion, then Make ADHD Your Own. Each practice step starts with isolated examples. Return to tour and choose Next. Practice cannot share a report or request calendar access.

1. On Today, tap My Favorites. Move Smart Errand Bundling up, remove a pin, add Brain Dump and save. Reopen. Check hidden tools and restore defaults through Settings → Help & Support.
2. Start a shopping trip. At Walmart add Dog food, Paper towels and Laundry detergent. At Big Y add Milk, Eggs, Bread and Vegetables. Enter a quantity, save and wait for confirmation. Reopen. Check Paper towels by its label, undo with Space, then check it and Eggs. Confirm 2 of 7, edit the first items to Dry food and Whole milk, restart offline and confirm both checks and quantity. Restore the export on a separate test profile.
3. In Gentle Comeback, choose a return interval. After time away, review an old flexible task, leave a fixed appointment alone, open a project or outing and try two priorities. Dismiss and reopen. Verify no automatic moves and no repeated prompt.
4. Open Report a Problem from Settings or The Safety Net. Edit the message, add optional details, verify the preview and cancel sharing. Verify a local file, clipboard and system share to a private destination only with permission. Exclude sensitive details.
5. Check Sync & Devices while offline. Follow [the backup guide](LOCAL_DATA.md). Cloud transfer remains unavailable.
6. Repeat in both themes with larger text, reduced motion, keyboard navigation and landscape. On hardware, use VoiceOver for checkboxes, totals, modal focus, return buttons, selected page and save errors. Check keyboard clearance and one-handed reach.

## Signed iPhone and TestFlight gates

Use a signed development build first. No authorization to upload or invite testers is implied.

- Install fresh, upgrade over a synthetic library and cold launch offline. Export and restore to a separate test install. Repeat the two-store trip above with the phone locked between stops.
- Deny calendar access, then enable it from iPhone Settings. Choose only one test calendar. Verify hidden titles, opt-in titles, free versus busy, repeated events, all-day events, overlap across midnight, DST, time-zone changes, edits, cancellations, revocation and disconnect. Check Planner, budget, scheduling alternatives and widget redaction.
- Schedule, edit and cancel a notification. Verify a single delivery. Test arrival only at a personally confirmed real destination with consent. Check denied, approximate and disabled permissions, background delivery and removal.
- Verify signed App Group sharing, each widget size, stale states, private mode and cold/warm deep links. Start focus, pause, resume, extend, lock, relaunch, finish and cancel. Check exactly one Live Activity and test Dynamic Island on supported hardware.
- Test Siri and Shortcuts review, cancellation and duplicate prevention. Test unavailable and available on-device models, refusal and manual fallback. Verify Private Access, passcode fallback, cancellation and app switcher redaction.
- Check report cancellation and file delivery, device storage pressure, battery and launch time. Record device, iOS version, build, steps, expected and observed behavior. Redact screenshots before sharing.

## Evidence

[Shopping checklist](shopping.png) · [Favorites](favorites.png) · [Return prompt](return.png). These are Chromium captures at 390 × 844 with synthetic data. Run `node scripts/stage8-screens.mjs` after building to regenerate them. The return prompt uses a simulated gap of four days. No physical iPhone was used.
