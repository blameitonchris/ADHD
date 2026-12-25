# Source recovery

**Repository** — [blameitonchris/ADHD](https://github.com/blameitonchris/ADHD). The default source branch is main. The live site uses gh-pages at the root.

## What happened

The original /workspace/ADHA checkout on work at 9b81807 had the editable React and TypeScript tree on disk but outside the published commit history. Remote main ended at d8b0a085d9acbbaca6aaed8faec78d755168bb85. Its three commits tracked the README, with later changes for instructions and the renamed URL. The repository name change did not remove a tracked source tree. The history does not establish why those files had never been added. The compiled Pages site was never the only surviving copy.

## Repair and evidence

1. Inspected working files, history, remote branches, Pages configuration and deployment automation. GitHub used branch publishing with the Pages build service. There was no source deployment workflow triggered by main. Left the original checkout and separate Android project alone.
2. Created a separate worktree at /workspace/ADHD on local source-recovery from origin/main. Preserved README guidance. Copied the editable Stage 7 implementation including mobile footer fixes, assets, storage, tests, chapters, feature registry, configuration, lockfile and reports. Excluded builds, local data, screenshots from older test runs, dependencies, logs and credentials.
3. Committed [15c5f9d](https://github.com/blameitonchris/ADHD/commit/15c5f9d05aa903b3c2c0c771e8ccd76e219be124). A separate clone installed with npm ci, passed all 60 core tests and built successfully. A recursive comparison against the pre-recovery local production dist found no differences. This comparison was against the local release build. Remote Pages was left in place.
4. Fast-forwarded GitHub main and verified a new GitHub clone before Apple implementation. Added the native target and tests in [970bf45](https://github.com/blameitonchris/ADHD/commit/970bf454a94a1531193fc2d4415d65f42f36b11f). Documentation follows on main. No force push, branch deletion or history rewrite.
5. The gh-pages branch and latest successful Pages build remained e110cf85a72189a522bd28783b3c25d11bdff649. No production release was requested or made.

## Staying recoverable

Start future work from a fresh clone of main. Do not publish from the old untracked worktree. Check git status before and after a change, commit new source and tests together, then verify a fresh clone periodically. Keep private backups separately. Git contains code and approved assets only. It cannot restore user libraries, signing identities or unpublished historical revisions. Recheck Pages settings before future releases and publish only an explicitly approved web build.
