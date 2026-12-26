import Foundation
let now = Date()
let item = DaySnapshot(updated: now, remaining: 1, next: nil, name: nil, finish: nil, pausedSeconds: 90)
let encoded = try JSONEncoder().encode(item)
let decoded = try JSONDecoder().decode(DaySnapshot.self, from: encoded)
precondition(decoded == item)
precondition(!String(decoding: encoded, as: UTF8.self).contains("name"))
print("PASS redacted snapshot round trip")
precondition(item.valid(at: now))
precondition(!item.valid(at: now.addingTimeInterval(21600)))
precondition(!item.valid(at: now.addingTimeInterval(-60)))
print("PASS reject stale or future snapshots")
precondition(item.label == "Focus paused")
let timer = FocusAttributes.ContentState(finish: now.addingTimeInterval(60), pausedSeconds: nil)
precondition(timer.label == "Focus")
print("PASS focus and pause labels")

var privateDay = item
privateDay.timeOnly = true
precondition(privateDay.label == "Today")
privateDay.zone = "Invalid"
precondition(!privateDay.valid(at: now))
print("PASS time-only mode and changed zone")
