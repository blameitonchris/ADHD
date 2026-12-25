import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            PrivatePlanner()
                .ignoresSafeArea()
                .onOpenURL { url in
                    if url.scheme == "adhd-direction", let host = url.host, ["focus", "glance"].contains(host) {
                        ShortcutRoute.send(host == "focus" ? "Focus" : "glance")
                    } else { SceneDelegateProxy.shared.handle(openURL: url) }
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}
