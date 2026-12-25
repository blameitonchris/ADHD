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

    func valid(at date: Date) -> Bool {
        Calendar.current.isDate(updated, inSameDayAs: date) && date >= updated &&
            date.timeIntervalSince(updated) < 6 * 3600
    }

    var label: String {
        if pausedSeconds != nil { return "Focus paused" }
        if finish != nil { return "Focus" }
        return remaining == 1 ? "1 task left" : "\(remaining) tasks left"
    }
}

struct FocusAttributes: ActivityAttributes {
    let session: String
    struct ContentState: Codable, Hashable {
        let finish: Date?
        let pausedSeconds: Int?
        var label: String { pausedSeconds == nil ? "Focus" : "Paused" }
    }
}
