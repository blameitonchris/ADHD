import EventKit
import UIKit
import WebKit
import ActivityKit
import FoundationModels
import AVFoundation
import CoreLocation
import UserNotifications
import Capacitor

final class DirectionController: CAPBridgeViewController {
    #if DEBUG && targetEnvironment(simulator)
    private var testing = false
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !testing, let phase = ProcessInfo.processInfo.environment["DIRECTION_SHOP_TEST"],
              ["create", "edit", "verify"].contains(phase),
              let url = Bundle.main.url(forResource: "shopping", withExtension: "js", subdirectory: "public"),
              let script = try? String(contentsOf: url, encoding: .utf8) else { return }
        testing = true
        Task { @MainActor in
            let result = FileManager.default.temporaryDirectory.appendingPathComponent(phase + ".txt")
            var report = "FAIL initial page"
            for _ in 0..<300 {
                try? await Task.sleep(nanoseconds: 100_000_000)
                guard let view = self.webView, view.url?.scheme == "capacitor",
                      let ready = try? await view.evaluateJavaScript("document.querySelector('button') !== null") as? Bool,
                      ready else { continue }
                do {
                    let response = try await view.callAsyncJavaScript(script, arguments: ["phase": phase], in: nil, contentWorld: .page)
                    report = response as? String ?? "FAIL missing result"
                } catch { report = "FAIL " + String(describing: error) }
                break
            }
            try? report.write(to: result, atomically: true, encoding: .utf8)
        }
    }
    #endif

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        bridge?.registerPluginInstance(DirectionPlugin())
    }
}

@objc(DirectionPlugin)
final class DirectionPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate, NotificationHandlerProtocol {
    let identifier = "DirectionPlugin"
    let jsName = "Direction"
    let pluginMethods: [CAPPluginMethod] = ["calendar", "status", "authorize", "locate", "settings", "reconcile", "exportFile", "protect", "suggest", "companion"]
        .map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    private let center = UNUserNotificationCenter.current()
    private lazy var gps: CLLocationManager = {
        let manager = CLLocationManager()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
        return manager
    }()
    private var pending: CAPPluginCall?
    private var locating = false

    @objc private func calendarChanged() { notifyListeners("calendarChanged", data: [:]) }
    override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(calendarChanged), name: .EKEventStoreChanged, object: nil)
        bridge?.notificationRouter.localNotificationHandler = self
        for name in [UIApplication.didBecomeActiveNotification, UIApplication.significantTimeChangeNotification,
                     NSNotification.Name.NSSystemTimeZoneDidChange] {
            NotificationCenter.default.addObserver(self, selector: #selector(refresh), name: name, object: nil)
        }
        NotificationCenter.default.addObserver(self, selector: #selector(routeReady), name: ShortcutRoute.event, object: nil)
        routeReady()
    }

    @objc private func refresh() { notifyListeners("wake", data: [:]) }

    func willPresent(notification: UNNotification) -> UNNotificationPresentationOptions {
        // The existing foreground inbox handles time alerts. Arrivals have no JS timer.
        notification.request.trigger is UNLocationNotificationTrigger ? [.banner, .sound] : []
    }

    func didReceive(response: UNNotificationResponse) {
        guard let route = response.notification.request.content.userInfo["route"] as? String else { return }
        DispatchQueue.main.async {
            self.notifyListeners("open", data: ["route": route], retainUntilConsumed: true)
        }
    }

    private func locationStatus() -> String {
        switch gps.authorizationStatus {
        case .notDetermined: return "Not requested"
        case .denied: return "Denied"
        case .restricted: return "Restricted"
        case .authorizedAlways, .authorizedWhenInUse:
            return gps.accuracyAuthorization == .fullAccuracy ? "Allowed" : "Approximate"
        @unknown default: return "Unknown"
        }
    }

    // Read only. Never request write-only access or pass notes, locations or attendees.
    private let calendarStore = EKEventStore()

    @objc func calendar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let status = EKEventStore.authorizationStatus(for: .event)
            let readable: Bool
            if #available(iOS 17, *) {
                readable = status == .fullAccess
            } else {
                readable = status == .authorized
            }
            if readable {
                self.readEvents(call)
                return
            }
            guard call.getBool("request") == true else {
                call.reject("Calendar access is off. Connect or check iPhone Settings.")
                return
            }
            let reply: (Bool, Error?) -> Void = { allowed, error in
                DispatchQueue.main.async {
                    if allowed && error == nil { self.readEvents(call) }
                    else { call.reject("Calendar access declined. Your local planner still works.") }
                }
            }
            if #available(iOS 17, *) {
                self.calendarStore.requestFullAccessToEvents(completion: reply)
            } else {
                self.calendarStore.requestAccess(to: .event, completion: reply)
            }
        }
    }

    private func readEvents(_ call: CAPPluginCall) {
        let all = calendarStore.calendars(for: .event)
        let ids = Set(call.getArray("ids") as? [String] ?? [])
        let selected = all.filter { ids.contains($0.calendarIdentifier) }
        let names = call.getBool("titles") == true
        let sources = all.map { ["id": $0.calendarIdentifier, "name": $0.title] }
        var events = [[String: Any]]()
        if !selected.isEmpty {
            let start = Date(timeIntervalSince1970: (call.getDouble("from") ?? 0) / 1000)
            let end = Date(timeIntervalSince1970: (call.getDouble("to") ?? 0) / 1000)
            guard end > start && end.timeIntervalSince(start) <= 400 * 86400 else {
                call.reject("Calendar range unavailable.")
                return
            }
            let query = calendarStore.predicateForEvents(withStart: start, end: end, calendars: selected)
            for event in calendarStore.events(matching: query) where event.status != .canceled {
                guard let a = event.startDate, let b = event.endDate, b > a else { continue }
                events.append(["id": event.calendarItemIdentifier,
                               "start": a.timeIntervalSince1970 * 1000,
                               "end": b.timeIntervalSince1970 * 1000,
                               "allDay": event.isAllDay, "busy": event.availability != .free,
                               "title": names ? (event.title ?? "Appointment") : "Busy"])
            }
        }
        call.resolve(["sources": sources, "events": events])
    }

    @objc func status(_ call: CAPPluginCall) {
        center.getNotificationSettings { settings in
            let alerts: String
            switch settings.authorizationStatus {
            case .authorized: alerts = "Allowed"
            case .provisional: alerts = "Provisional"
            case .ephemeral: alerts = "Ephemeral"
            case .denied: alerts = "Denied"
            case .notDetermined: alerts = "Not requested"
            @unknown default: alerts = "Unknown"
            }
            let mic: String
            switch AVAudioSession.sharedInstance().recordPermission {
            case .granted: mic = "Allowed"
            case .denied: mic = "Denied"
            case .undetermined: mic = "Not requested"
            @unknown default: mic = "Unknown"
            }
            let enabled = CLLocationManager.locationServicesEnabled()
            DispatchQueue.main.async {
                var model = false
                if #available(iOS 26, *) { model = SystemLanguageModel.default.isAvailable }
                var live = false
                if #available(iOS 16.2, *) { live = ActivityAuthorizationInfo().areActivitiesEnabled }
                call.resolve(["model": model, "live": live, "locked": UserDefaults.standard.bool(forKey: "privatePlanner"),
                              "group": DaySnapshot.file != nil, "notifications": alerts, "microphone": mic,
                              "location": enabled ? self.locationStatus() : "Services disabled",
                              "regions": enabled && CLLocationManager.isMonitoringAvailable(for: CLCircularRegion.self)])
            }
        }
    }

    @objc func authorize(_ call: CAPPluginCall) {
        center.requestAuthorization(options: [.alert, .sound]) { _, error in
            if let error { call.reject(error.localizedDescription) } else { call.resolve() }
        }
    }

    @objc func settings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!, options: [:]) { ok in
                if ok { call.resolve() } else { call.reject("Open iPhone Settings manually.") }
            }
        }
    }

    @objc func locate(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.pending == nil else { call.reject("Already locating."); return }
            self.pending = call
            if self.gps.authorizationStatus == .notDetermined {
                self.gps.requestWhenInUseAuthorization()
            } else { self.locationManagerDidChangeAuthorization(self.gps) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 35) { [weak self, weak call] in
                guard let self, let call, self.pending === call else { return }
                self.failLocation()
            }
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard pending != nil else { return }
        switch manager.authorizationStatus {
        case .notDetermined: break
        case .authorizedAlways, .authorizedWhenInUse:
            if !locating { locating = true; manager.requestLocation() }
        default: failLocation()
        }
    }

    private func failLocation() {
        pending?.reject("No current fix. Check Location Services or keep using the written destination.")
        pending = nil
        locating = false
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { failLocation() }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let fix = locations.last, fix.horizontalAccuracy >= 0,
              abs(fix.timestamp.timeIntervalSinceNow) < 60 else { failLocation(); return }
        pending?.resolve(["latitude": fix.coordinate.latitude, "longitude": fix.coordinate.longitude,
                          "accuracy": fix.horizontalAccuracy])
        pending = nil
        locating = false
    }

    private struct Region: Decodable {
        let latitude, longitude, radius, accuracy: Double
    }
    private struct Alert: Decodable {
        let id, route, body: String
        let sound: Bool
        let at: Double?
        let region: Region?
    }

    // The JS adapter serializes calls. Only cancel requests owned by this plugin.
    @objc func reconcile(_ call: CAPPluginCall) {
        guard let items = call.getArray("requests"),
              let bytes = try? JSONSerialization.data(withJSONObject: items),
              let alerts = try? JSONDecoder().decode([Alert].self, from: bytes),
              alerts.count <= 60, alerts.filter({ $0.region != nil }).count <= 12,
              Set(alerts.map { $0.id }).count == alerts.count else {
            call.reject("Invalid reminder batch."); return
        }
        Task { @MainActor in
            let existing = await center.pendingNotificationRequests()
            let desired = Set(alerts.map { "direction." + $0.id })
            let obsolete = existing.map { $0.identifier }.filter { $0.hasPrefix("direction.") && !desired.contains($0) }
            center.removePendingNotificationRequests(withIdentifiers: obsolete)
            var errors = 0
            for alert in alerts {
                let key = "direction." + alert.id
                let content = UNMutableNotificationContent()
                content.title = "All Days Have Direction"
                content.body = alert.body
                content.sound = alert.sound ? .default : nil
                content.userInfo = ["route": alert.route]
                let trigger: UNNotificationTrigger
                if let point = alert.region {
                    let coordinate = CLLocationCoordinate2D(latitude: point.latitude, longitude: point.longitude)
                    guard CLLocationCoordinate2DIsValid(coordinate), (100...1000).contains(point.radius),
                          point.accuracy >= 0, point.accuracy <= point.radius,
                          point.radius <= gps.maximumRegionMonitoringDistance,
                          locationStatus() == "Allowed" else {
                        center.removePendingNotificationRequests(withIdentifiers: [key])
                        errors += 1; continue
                    }
                    // Keep an unchanged region armed across launches and unrelated saves.
                    if let prior = existing.first(where: { $0.identifier == key }),
                       let trigger = prior.trigger as? UNLocationNotificationTrigger,
                       let current = trigger.region as? CLCircularRegion,
                       current.center.latitude == point.latitude, current.center.longitude == point.longitude,
                       current.radius == point.radius, prior.content.body == alert.body,
                       (prior.content.sound != nil) == alert.sound,
                       prior.content.userInfo["route"] as? String == alert.route { continue }
                    let region = CLCircularRegion(center: coordinate, radius: point.radius, identifier: key)
                    region.notifyOnEntry = true
                    region.notifyOnExit = false
                    trigger = UNLocationNotificationTrigger(region: region, repeats: true)
                } else if let time = alert.at {
                    let delay = time / 1000 - Date().timeIntervalSince1970
                    guard delay > 0 else { continue }
                    trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, delay), repeats: false)
                } else { errors += 1; continue }
                do {
                    try await center.add(UNNotificationRequest(identifier: key, content: content, trigger: trigger))
                } catch {
                    center.removePendingNotificationRequests(withIdentifiers: [key])
                    errors += 1
                }
            }
            let actual = await center.pendingNotificationRequests()
            let count = actual.filter { desired.contains($0.identifier) }.count
            if errors > 0 || count < desired.count { call.reject("Some reminders could not be scheduled.") }
            else { call.resolve(["count": count]) }
        }
    }

    @objc func exportFile(_ call: CAPPluginCall) {
        guard let name = call.getString("filename"), name.range(of: "^[a-zA-Z0-9_-]+[.][a-zA-Z0-9.]+$", options: .regularExpression) != nil,
              let encoded = call.getString("base64"), let bytes = Data(base64Encoded: encoded) else {
            call.reject("Cannot prepare file."); return
        }
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let file = dir.appendingPathComponent(name)
        do {
            try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            try bytes.write(to: file, options: [.atomic, .completeFileProtection])
        } catch { call.reject("Check available storage."); return }
        DispatchQueue.main.async {
            guard let view = self.bridge?.viewController, view.presentedViewController == nil else {
                try? FileManager.default.removeItem(at: dir)
                call.reject("Close other sheets first."); return
            }
            let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = view.view
            sheet.completionWithItemsHandler = { _, done, _, _ in
                try? FileManager.default.removeItem(at: dir)
                call.resolve(["completed": done])
            }
            view.present(sheet, animated: true)
        }
    }
}
