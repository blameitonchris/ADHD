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
struct AddPlan: AppIntent {
    static var title: LocalizedStringResource = "Add a task"
    static var description = IntentDescription("Open a task draft. Review it before saving.")
    static var openAppWhenRun = true
    @Parameter(title: "Task") var task: String
    func perform() async throws -> some IntentResult {
        let value = task.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $task.needsValueError("Use a task name up to 160 characters.")
        }
        await ShortcutRoute.send("add:" + value)
        return .result()
    }
}
struct StartSession: AppIntent {
    static var title: LocalizedStringResource = "Start a focus session"
    static var description = IntentDescription("Review the duration, then press Start focus.")
    static var openAppWhenRun = true
    @Parameter(title: "Minutes", default: 25) var minutes: Int
    func perform() async throws -> some IntentResult {
        guard (1...1440).contains(minutes) else { throw $minutes.needsValueError("Choose 1 to 1440 minutes.") }
        await ShortcutRoute.send("start:" + String(minutes))
        return .result()
    }
}
struct OpenToday: AppIntent {
    static var title: LocalizedStringResource = "Open today's plan"
    static var openAppWhenRun = true
    func perform() async throws -> some IntentResult {
        await ShortcutRoute.send("Today")
        return .result()
    }
}
struct OpenShopping: AppIntent {
    static var title: LocalizedStringResource = "Open shopping trips"
    static var openAppWhenRun = true
    func perform() async throws -> some IntentResult {
        await ShortcutRoute.send("shopping")
        return .result()
    }
}

@available(iOS 26, *)
@Generable
struct DraftLines {
    @Guide(description: "Up to ten short, plain text actions. One action per string.")
    var lines: [String]
}


// Review in the foreground so edits use the same durable commit as manual shopping.
private struct ShoppingRequest: Encodable {
    let action: String
    let value: String

    @MainActor func open() throws {
        let data = try JSONEncoder().encode(self)
        ShortcutRoute.send("shopping9:" + String(decoding: data, as: UTF8.self))
    }
}

struct ShoppingAdd: AppIntent {
    static var title: LocalizedStringResource = "Add Shopping Item"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Item") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "add", value: value).open()
        return .result()
    }
}

struct ShoppingRead: AppIntent {
    static var title: LocalizedStringResource = "Read Shopping List"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    func perform() async throws -> some IntentResult {
        try await ShoppingRequest(action: "read", value: "").open()
        return .result()
    }
}

struct ShoppingCheck: AppIntent {
    static var title: LocalizedStringResource = "Mark Item Purchased"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Item") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "check", value: value).open()
        return .result()
    }
}

struct ShoppingUndo: AppIntent {
    static var title: LocalizedStringResource = "Undo Purchased Item"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Item") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "undo", value: value).open()
        return .result()
    }
}

struct ShoppingRemove: AppIntent {
    static var title: LocalizedStringResource = "Remove Shopping Item"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Item") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "remove", value: value).open()
        return .result()
    }
}

struct ShoppingMove: AppIntent {
    static var title: LocalizedStringResource = "Select Shopping Destination"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Item") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "move", value: value).open()
        return .result()
    }
}

struct ShoppingCreate: AppIntent {
    static var title: LocalizedStringResource = "Create Shopping Trip"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Trip name") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "create", value: value).open()
        return .result()
    }
}

struct ShoppingOpen: AppIntent {
    static var title: LocalizedStringResource = "Open Shopping Trip"
    static var description = IntentDescription("Open the shopping list in the app. Review changes before saving.")
    static var openAppWhenRun = true
    static var authenticationPolicy: IntentAuthenticationPolicy { .requiresAuthentication }
    @Parameter(title: "Trip name") var input: String
    func perform() async throws -> some IntentResult {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.isEmpty, value.utf16.count <= 160 else {
            throw $input.needsValueError("Enter a name up to 160 characters.")
        }
        try await ShoppingRequest(action: "open", value: value).open()
        return .result()
    }
}

struct DirectionShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: ShoppingAdd(), phrases: ["Add a shopping item in \(.applicationName)"], shortTitle: "Add Shopping Item", systemImageName: "cart.badge.plus")
        AppShortcut(intent: ShoppingRead(), phrases: ["Review my shopping list in \(.applicationName)"], shortTitle: "Read Shopping List", systemImageName: "list.bullet")
        AppShortcut(intent: ShoppingCheck(), phrases: ["Mark a purchase in \(.applicationName)"], shortTitle: "Mark Item Purchased", systemImageName: "checkmark.circle")
        AppShortcut(intent: AddPlan(), phrases: ["Add a task in \(.applicationName)"], shortTitle: "Add a task", systemImageName: "plus.circle")
        AppShortcut(intent: StartSession(), phrases: ["Start focus in \(.applicationName)"], shortTitle: "Start focus", systemImageName: "play.circle")
        AppShortcut(intent: OpenToday(), phrases: ["Open today in \(.applicationName)"], shortTitle: "Open today", systemImageName: "calendar")
        AppShortcut(intent: OpenShopping(), phrases: ["Open shopping in \(.applicationName)"], shortTitle: "Shopping trips", systemImageName: "cart")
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
                let instructions: String
                switch call.getString("mode") {
                case "break": instructions = "Break the named activity into small, concrete steps."
                case "stuck": instructions = "Suggest small next steps for the stated obstacle. Do not diagnose. Where relevant suggest Momentum Mode, Mission Ready or Smart Errand Bundling."
                case "schedule": instructions = "Select the IDs of the most important activities in schedule order. Return only IDs exactly as supplied. Do not invent any."
                default: instructions = "Organize only the tasks present in this note. Keep stores, dates, quantities and durations as given."
                }
                let session = LanguageModelSession(model: SystemLanguageModel.default, instructions: instructions)
                let result = try await session.respond(to: text, generating: DraftLines.self)
                let lines = result.content.lines.prefix(10).map { String($0.prefix(160)) }
                call.resolve(["text": lines.joined(separator: "\n")])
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
                        var day = DaySnapshot(updated: Date(), remaining: call.getInt("remaining") ?? 0,
                            next: call.getDouble("next").map { Date(timeIntervalSince1970: $0 / 1000) },
                            name: call.getString("name"), finish: finish, pausedSeconds: paused)
                        day.timeOnly = call.getBool("timeOnly") == true
                        day.current = call.getString("current")
                        day.currentEnd = call.getDouble("currentEnd").map { Date(timeIntervalSince1970: $0 / 1000) }
                        day.fixed = call.getDouble("fixed").map { Date(timeIntervalSince1970: $0 / 1000) }
                        guard day.valid(at: Date()) else { call.reject("Invalid summary."); return }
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
                let state = FocusAttributes.ContentState(finish: finish, pausedSeconds: paused,
                    title: call.getString("activityTitle"), start: call.getDouble("start").map { Date(timeIntervalSince1970: $0 / 1000) })
                let content = ActivityContent(state: state, staleDate: finish)
                var found = false
                for item in Activity<FocusAttributes>.activities {
                    if active && item.attributes.session == id && !found {
                        found = true
                        await item.update(content)
                    } else { await item.end(nil, dismissalPolicy: .immediate) }
                }
                if active && !found, ActivityAuthorizationInfo().areActivitiesEnabled, let id {
                    do {
                        _ = try Activity.request(attributes: FocusAttributes(session: id), content: content, pushType: nil)
                    } catch { issues.append("Could not start Live Activity. Check iPhone settings.") }
                }
            }
            call.resolve(["message": issues.joined(separator: " ")])
        }
    }
}
