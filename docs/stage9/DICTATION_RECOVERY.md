# Talk It Out on iPhone · interruption recovery

## What happened

When the page became hidden, the old Speak control called abort. A browser can discard its unfinished recognition buffer on abort. The previous code also rebuilt the segment from every result list, including shortened interim lists. It could leave an empty or incomplete draft, and its interruption message gave no indication of whether storage had succeeded. We cannot determine which words the reporting phone delivered or recover audio that the browser never transcribed.

## How to use the fix

Open Today → Quick actions → Talk It Out. Type or tap Speak. Review the browser processing notice. Your keyboard microphone is another option where available. If the screen locks or you leave the app, come back to the same Safari session or Home Screen installation. Check the last words. Tap Speak to append another segment. Stop listening keeps the captured text. Cancel listening discards the current segment and restores the earlier text.

Wait for **Draft saved on this device** or use **Save draft**. If saving fails, keep the screen open, copy the text or export the unfinished copy, and retry. Reopen Talk It Out to continue. **Save to Brain Dump** creates a separate note. **Organize My Thoughts** leads to editable suggestions. Audio-only voice notes are separate. Safari and a Home Screen installation may use different storage.

## Code and limits

- The visible page requests an optional screen wake lock during speech. Device policy, battery restrictions or the browser can refuse or release it. Stop, interruption, errors, cancel and unmount release the lock, including grants that arrive late. The phone can still be locked intentionally.
- Each segment has a fixed text prefix. Confirmed slots are retained and interim slots are replaced as the browser revises its cumulative result list. Older timestamps, empty withdrawals, repeated results and callbacks from previous sessions cannot erase newer text.
- Hidden, pagehide and freeze events request stop once. Recognition can return final words before ending. If the browser provides no end callback, a short watchdog clears the session. Speech does not restart automatically. Mobile operating systems can suspend the page before any callback or disk write completes.
- Recognized changes enter the existing local draft write queue immediately, including interim words. The confirmation compares the current draft against the latest committed IndexedDB snapshot. A storage failure leaves the editor available and displays a warning. No new speech provider, background recorder, database migration or account connection was added.

## Verification

The production build passed 76 unit and fixture tests and 18 focused Chromium browser tests covering normal capture and correction, Stop, Cancel, delayed and empty results, refusal, switching away and returning, multiple segments, wake lock availability and late release, failed local writes and retry, offline reload, saved notes, Stage 9 shopping, and tour navigation. Browser tests inject speech and wake lock events. They do not use a real microphone.

## Physical iPhone checklist

Repeat in Safari and in the installed Home Screen app. Close all older app windows and reopen online first to install the release. Use a disposable sample note.

1. Check permission denial and keyboard fallback. Then allow speech where supported. Speak two sentences and wait for the words to appear.
2. Test normal Auto-Lock with and without Low Power Mode. Check for a screen-awake indicator only when granted. Use the side button to lock manually. Unlock and compare the draft with what was visible.
3. Switch apps while speaking. Return and resume with another sentence. Check that the previous text appears once. Stop, wait for confirmation, close the app completely and reopen it.
4. Save to Brain Dump. Verify the new note and an earlier unrelated note. Repeat with two stores and review Organize My Thoughts. Test offline typing and draft retrieval. Actual speech availability and final-word delivery depend on iOS, network and browser settings.

[Five mobile WebKit checks](https://github.com/blameitonchris/ADHD/actions/runs/52416943379) passed with a Playwright iPhone profile and simulated recognition and wake lock events. The Stage 9 upgrade test also preserved existing trip notes, offline edits and service worker cache replacement across a browser restart. Physical iPhone Safari, Home Screen, power policy, actual microphone and side-button behavior remain unverified. No native simulator suite or distribution was required.

The web release uses [source 8d324b7](https://github.com/blameitonchris/ADHD/commit/8d324b79f6b71b30299800fac12040966c7211e4), [Pages revision 06d23c7](https://github.com/blameitonchris/ADHD/commit/06d23c783a1de3e7c36d60a7dbeedf6b2ef54330) and cache 6dca1751a3cb421a.
