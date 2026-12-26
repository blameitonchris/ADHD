# Real phone widgets for All Days Have Direction

Today you can bookmark [At a Glance](https://blameitonchris.github.io/ADHD/#glance), choose it on startup, or use the app shortcut on devices that support it. The page recalculates your time when you come back. The phone can suspend a web page at any time.

## iPhone

Apple requires a signed app with a [WidgetKit extension](https://developer.apple.com/documentation/widgetkit/). The iPhone target now embeds [SwiftUI widgets](ios/App/Widgets/Widgets.swift) for three Home Screen and three Lock Screen families. With user consent the app writes a small, privacy-filtered snapshot to an App Group shared with its extension. Use a timeline of scheduled changes and system date displays. Apple controls refresh budgets. Test redaction while locked, time changes, low power, expired data and return links on real phones. Distribution would require signing, TestFlight testing and App Store review for a public release.

## Modern Android

Build a modern Android package with an [App Widget provider](https://developer.android.com/develop/ui/views/appwidgets/overview) using Glance or RemoteViews. The phone launcher hosts a resizable Home Screen view. A tap can open the correct screen. Any pause or resume control should verify the current timer ID and revision first. Refresh on app changes and use system scheduling for later updates. Android limits periodic updates and background work. Test multiple launchers, reboots and battery saver before distributing a signed package. The separate Jelly Bean app is outside this plan.

## Keeping your information safe

Neither widget can simply open the website’s private IndexedDB. Even a packaged web view may start with separate storage. First build an optional import with a preview and explicit consent. Decide which library owns edits before allowing changes from a widget. Share only the selected label, next event time, paused state, timestamp, expiry and revision in protected device storage. Hide titles by default. Exclude audio, transcripts, notes and backups. Clear the snapshot on reset or opt-out. Show when data is stale.

Start with a read-only prototype for one platform. Verify that saving a change updates the widget and that old information disappears. Consider interactive controls only after conflict handling and privacy checks pass. No native app, external sync or store submission was started.
