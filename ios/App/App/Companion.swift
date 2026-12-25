import Foundation
import SwiftUI
import LocalAuthentication
import WidgetKit
import ActivityKit
import AppIntents
import FoundationModels
import Capacitor

enum ShortcutRoute {
    static let event = Notification.Name("direction.route")
    @MainActor static func send(_ page: String) {
        AppDelegate.launchRoute = page
        NotificationCenter.default.post(name: event, object: nil)
    }
}

struct OpenDay: AppIntent {
    static var title: LocalizedStringResource = "Check my day"
    static var openAppWhenRun = true
    func perform() async throws -> some IntentResult {
        await ShortcutRoute.send("glance")
        return .result()
    }
}
struct OpenFocus: AppIntent {
    static var title: LocalizedStringResource = "Open focus timer"
    static var openAppWhenRun = true
    func perform() async throws -> some IntentResult {
        await ShortcutRoute.send("Focus")
        return .result()
    }
}
struct OpenCapture: AppIntent {
    static var title: LocalizedStringResource = "Talk It Out"
    static var openAppWhenRun = true
    func perform() async throws -> some IntentResult {
        await ShortcutRoute.send("talk")
        return .result()
    }
}
struct DirectionShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: OpenDay(), phrases: ["Check my day in \(.applicationName)"], shortTitle: "Check my day", systemImageName: "sun.max")
        AppShortcut(intent: OpenFocus(), phrases: ["Open focus in \(.applicationName)"], shortTitle: "Open focus", systemImageName: "timer")
        AppShortcut(intent: OpenCapture(), phrases: ["Talk it out in \(.applicationName)"], shortTitle: "Talk It Out", systemImageName: "text.bubble")
    }
}

struct PrivatePlanner: View {
    @Environment(\.scenePhase) private var phase
    @AppStorage("privatePlanner") private var enabled = false
    @State private var unlocked = false
    @State private var checking = false
    @State private var message = "Your planner is private."
    var body: some View {
        ZStack {
            CapacitorView().ignoresSafeArea()
                .accessibilityHidden(enabled && !unlocked)
                .allowsHitTesting(!enabled || unlocked)
            if enabled && (!unlocked || phase != .active) {
                Color(red: 0.03, green: 0.12, blue: 0.09).ignoresSafeArea()
                VStack(spacing: 18) {
                    Image(systemName: "lock.fill").font(.largeTitle).foregroundStyle(.yellow)
                    Text(message)
                    Button("Unlock planner") {
                        checking = true
                        Task { @MainActor in
                            defer { checking = false }
                            do {
                                unlocked = try await LAContext().evaluatePolicy(.deviceOwnerAuthentication,
                                    localizedReason: "Unlock All Days Have Direction")
                            } catch { message = "Still locked. Try again with your device credentials." }
                        }
                    }.disabled(checking).buttonStyle(.borderedProminent)
                }.foregroundStyle(.white).padding()
            }
        }
        .onChange(of: phase) { value in
            if value == .background { unlocked = false }
        }
        .onChange(of: enabled) { value in unlocked = value }
    }
}

extension DirectionPlugin {
    @objc func routeReady() {
        guard let route = AppDelegate.launchRoute else { return }
        AppDelegate.launchRoute = nil
        notifyListeners("open", data: ["route": route], retainUntilConsumed: true)
    }

    @objc func protect(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                let ok = try await LAContext().evaluatePolicy(.deviceOwnerAuthentication,
                    localizedReason: "Confirm the change to your planner lock")
                guard ok else { call.reject("Authentication canceled"); return }
                UserDefaults.standard.set(call.getBool("enabled") == true, forKey: "privatePlanner")
                call.resolve()
            } catch { call.reject("Device authentication unavailable or canceled.") }
        }
    }

    @objc func suggest(_ call: CAPPluginCall) {
        guard #available(iOS 26.0, *), SystemLanguageModel.default.isAvailable,
              let text = call.getString("text"), !text.isEmpty, text.count <= 1500 else {
            call.reject("Use Organize My Thoughts instead."); return
        }
        Task {
            do {
                let session = LanguageModelSession(instructions: "Turn the user's notes into a short plain text task list, one action per line. Keep dates and times exactly as given. Do not infer new commitments. Return only the list.")
                let result = try await session.respond(to: text)
                call.resolve(["text": String(result.content.prefix(4000))])
            } catch { call.reject("Try a shorter note or use Organize My Thoughts.") }
        }
    }

    @objc func companion(_ call: CAPPluginCall) {
        Task { @MainActor in
            let finish = call.getDouble("finish").map { Date(timeIntervalSince1970: $0 / 1000) }
            let paused = call.getInt("paused")
            var issues = [String]()
            if let url = DaySnapshot.file {
                do {
                    if call.getBool("share") == true {
                        let day = DaySnapshot(updated: Date(), remaining: call.getInt("remaining") ?? 0,
                            next: call.getDouble("next").map { Date(timeIntervalSince1970: $0 / 1000) },
                            name: call.getString("name"), finish: finish, pausedSeconds: paused)
                        try JSONEncoder().encode(day).write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
                    } else if FileManager.default.fileExists(atPath: url.path) {
                        try FileManager.default.removeItem(at: url)
                    }
                    WidgetCenter.shared.reloadTimelines(ofKind: "DirectionDay")
                } catch { issues.append("Widget refresh failed.") }
            } else if call.getBool("share") == true { issues.append("Shared app group unavailable.") }
            if #available(iOS 16.2, *) {
                let id = call.getString("session")
                let active = id != nil && (paused != nil || (finish ?? .distantPast) > Date())
                let state = FocusAttributes.ContentState(finish: finish, pausedSeconds: paused)
                let content = ActivityContent(state: state, staleDate: finish)
                var found = false
                for item in Activity<FocusAttributes>.activities {
                    if active && item.attributes.session == id && !found {
                        found = true
                        await item.update(content)
                    } else { await item.end(nil, dismissalPolicy: .immediate) }
                }
                if active && !found, let id {
                    do {
                        _ = try Activity.request(attributes: FocusAttributes(session: id), content: content, pushType: nil)
                    } catch { issues.append("Could not start Live Activity. Check iPhone settings.") }
                }
            }
            call.resolve(["message": issues.joined(separator: " ")])
        }
    }
}
