import Foundation
import ActivityKit

struct DaySnapshot: Codable, Equatable {
    static let group = "group.io.github.blameitonchris.direction"
    static var file: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?
            .appendingPathComponent("day-v1.json")
    }
    let updated: Date
    let remaining: Int
    let next: Date?
    let name: String?
    let finish: Date?
    let pausedSeconds: Int?

    var current: String? = nil
    var currentEnd: Date? = nil
    var fixed: Date? = nil
    var timeOnly = false
    var zone = TimeZone.current.identifier

    func valid(at date: Date) -> Bool {
        remaining >= 0 && zone == TimeZone.current.identifier &&
            (name?.count ?? 0) <= 70 && (current?.count ?? 0) <= 70 &&
            Calendar.current.isDate(updated, inSameDayAs: date) && date >= updated &&
            date.timeIntervalSince(updated) < 6 * 3600
    }

    var label: String {
        if timeOnly { return "Today" }
        if pausedSeconds != nil { return "Focus paused" }
        if let finish { return finish <= Date() ? "Check focus" : "Focus" }
        return remaining == 1 ? "1 task left" : "\(remaining) tasks left"
    }
}

struct FocusAttributes: ActivityAttributes {
    let session: String
    struct ContentState: Codable, Hashable {
        let finish: Date?
        let pausedSeconds: Int?
        var title: String? = nil
        var start: Date? = nil
        var label: String { pausedSeconds == nil ? "Focus" : "Paused" }
    }
}
