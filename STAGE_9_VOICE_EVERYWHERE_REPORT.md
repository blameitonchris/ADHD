# Stage 9 · Voice Everywhere

The public web edition adds reviewed shopping capture, list management and guided practice. No account is required. The Amazon skill, cloud shopping and signed native app have **not** been activated or distributed.

## What changed

| Area | Implementation and limits |
| --- | --- |
| Talk It Out | Local parsing of multi-store requests, quantities, named trips, moves, weekdays and reminders. Check names, quantities, stores, date, shared trip and travel estimates in review. A reminder needs a confirmed time. Missing destinations need a choice. Duplicate pending items within a stop block the proposed save. Speech recognition depends on platform and consent. |
| Brain Dump | Pass text into a new capture while retaining the recoverable draft. Finish an existing Talk It Out draft first. Keep original text optionally when saving. Audio attachments stay separate. |
| Smart Errand Bundling | Review remaining items by store, add or edit quantities, move between stops on the same trip, check, undo, remove, manage names, stops and trip states. Choose the same trip to group new lists. Review saved outings to reorder stops and schedule. No route, traffic, stock or travel time is inferred. |
| Companion tools | Existing outing IDs, stop IDs, product IDs, project links and checkmarks stay authoritative. Friction Detective can add supplies to saved trips. What-If Machine, Planner and Mission Ready use the existing scheduling and preparation flow. Project and Memory Bridge links remain local. No inferred project creation or automatic preparation completion. |
| Voice center | Settings → Voice Assistants & Connections offers real local review and guides to device or service requirements. Safety Net and Sync & Devices distinguish device saves from account state. |
| Education | 16 lessons under Stage 9 and nine under From Kitchen to Shopping Trip. Each practice screen starts fresh. The complete web guide now has 126 steps. Earlier chapters retain IDs and positions. Six searchable cards bring What’s New to 34. |
| Siri | Eight additional foreground App Intents in Companion.swift with authentication, validated parameters and three new shortcut phrases. Shopping review uses the normal commit path. Read shows a list in the app. Open Shopping Trips and Talk It Out reuse existing routes. No unattended writes. |
| Alexa | English custom interaction model, conversation handler and separate ASK Lambda. Add, read, paginate, check, undo, move, remove, create, list, rename, manage destinations, finish, reopen, delete, help and cancel. Exact examples and missing-store responses are in the command guide. One account per linked library. Names off by default. |
| Connected Shopping | Optional HTTPS browser client and separate shopping API. Cognito authorization code and PKCE, state/redirect checks, short-lived in-memory credentials, refresh and revocation paths. Distinct clients, scopes, JWT verification, per-subject partition and rate limit, strict projection, DynamoDB conditional revisions and recent request IDs. The ASK endpoint also requires a skill-restricted trigger. |
| Offline and conflicts | Local writes stay in the existing library. A separate checkpoint tracks confirmed account data. After login the panel fetches on open, reconnect and refresh. Upload and apply require explicit approval. Independent trips merge. Divergent trips require a choice. Account use after restart needs sign-in. No silent background synchronization. |
| Data | No migration of existing saved lists. Additional proposal fields are optional. No transfer of notes, addresses, coordinates, full database, recordings or journal content. Only explicitly selected shopping data may be shared in a configured edition. The web release has no configured service and restricts connections to its own origin. |

## Evidence

- Node 24.22.3. TypeScript checks for the app, tests and service passed. The separate Lambda bundle built locally. All 76 Vitest cases passed, including controlled Alexa envelopes, pagination and permissions, tenant isolation, conditional updates, replay, conflicts, failed persistence, PKCE state, refresh and explicit upload. Fixtures exercise application logic. No live AWS, Cognito, Amazon development skill or Echo test ran.
- Browser regression run against the first production candidate passed 115 of 116. The extra shopping summary counted as a suggestion. It now uses an aside. The final targeted run passed 20 of 21, including the prior failure, all-chapter offline spotlight, search, microphone denial and sharing checks. The new Brain Dump test encountered the expected Resume Draft gate. After adding that action all three Stage 9 browser cases passed. All 119 distinct tests passed across runs. The full suite was not repeated after focused fixes.
- Hands-on tests exercised every step at 390 and 1024 pixels and the quick route at 320. Phone testing included 320px large-text dark mode, all six new cards, keyboard checks for earlier dialogs and no external network requests during offline grocery review. Screen reader and real device checks remain open.
- Verified a Stage 8 to Stage 9 persistent Chromium restart under /ADHD/, cache retirement, offline shopping edit, retained notes and unchanged data. Tested the seven-item Walmart and Big Y scenario, checkboxes, retries, multi-tab conflicts, backup and restore. Tested four parsed products, quantity, purchase and restored checkmark on the final build.
- [Unsigned GitHub Actions check](https://github.com/blameitonchris/ADHD/actions/runs/52185310862) at d04f9b5 completed successfully on xcode-27. The widget type-check, project validation and app plus embedded widgets compile steps passed with the new Swift source. The exact Xcode patch could not be read because log and artifact download hosts denied access. The workflow deliberately skipped boot and simulator runtime testing. This run predates the final web bridge. Later Capacitor sync, six iPhone logic tests and the synthetic bundle harness passed, including an injected add-item route, cancellation, 36 practice steps, reminders and backup restoration. No Siri hardware test or final integrated signed build ran.
- Official examples consulted include [Amazon’s request utilities](https://github.com/alexa/alexa-skills-kit-sdk-for-nodejs/blob/2.0.x/ask-sdk-core/lib/util/RequestEnvelopeUtils.ts) and [Apple’s App Intent sample](https://github.com/apple/sample-backyard-birds/blob/main/Widgets/Backyard/ResupplyBackyardIntent.swift). Direct developer documentation hosts were blocked in this environment. Recheck current console and linking rules before activation.

## Activation and open work

1. Try the [web app](https://blameitonchris.github.io/ADHD/) with [these commands](VOICE_COMMAND_REFERENCE.md). Review the transcript, especially compound product names and ambiguous dates. Typed input stays local. Keyboard or speech services can have their own data policies.
2. Follow [Connected Shopping](CONNECTED_SHOPPING_SETUP.md) only after approving infrastructure and expected cost. Test provider authorization, account recovery and deletion, network failures, two real users, retention and rate limits. The web client is prepared for configuration. Native account authentication and Keychain integration remain open.
3. Follow [Alexa setup](ALEXA_SETUP_GUIDE.md) for a private test. Validate the invocation name, locale model, speaker permissions and OAuth callbacks. No Amazon certification, publication or invites were attempted.
4. Follow [Siri setup](SIRI_SHOPPING_GUIDE.md) with the project partner. Verify membership, signing and access. Compile the integrated candidate and test cold launch, spoken commands, passcode, duplicate handling, offline edits and relaunch on an iPhone. No signing, TestFlight upload, purchase or enrollment occurred.

## Web release

Source [9a62535](https://github.com/blameitonchris/ADHD/commit/9a625359986b5873dd56884c02216c88ced97198) on stage9/voice-everywhere follows Stage 8 source 5999381. The main branch and separate Android project were left intact. [Pages deployment](https://github.com/blameitonchris/ADHD/actions/runs/52186977227) succeeded at [eb062aa](https://github.com/blameitonchris/ADHD/commit/eb062aa70eeb9ed77485590662880fc207a9a688) over 3de15ee. Cache build 2c4520715709f56b replaces b6535975a1295345. Index and worker bytes matched the Pages branch. The local proxy blocked direct public requests.

[Independent public verification](https://github.com/blameitonchris/ADHD/actions/runs/52187057804) succeeded from a GitHub-hosted Linux runner. The live homepage and all 18 other release files matched the [tested SHA-256 manifest](docs/stage9/pages.sha256).

## iPhone dictation correction

[Interruption recovery report](docs/stage9/DICTATION_RECOVERY.md) covers the screen wake lock, recoverable speech drafts, storage confirmation, browser tests and remaining physical phone checks.
