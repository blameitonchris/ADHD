import SwiftUI
import WidgetKit
import ActivityKit

struct Entry: TimelineEntry {
    let date: Date
    let day: DaySnapshot?
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: .now, day: nil) }
    func read() -> Entry {
        let now = Date()
        guard let url = DaySnapshot.file, let data = try? Data(contentsOf: url),
              let day = try? JSONDecoder().decode(DaySnapshot.self, from: data), day.valid(at: now)
        else { return Entry(date: now, day: nil) }
        return Entry(date: now, day: day)
    }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(read()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let entry = read()
        var entries = [entry]
        if let day = entry.day {
            let midnight = Calendar.current.dateInterval(of: .day, for: entry.date)?.end ?? entry.date.addingTimeInterval(21600)
            let expiry = min(midnight, day.updated.addingTimeInterval(21600))
            for next in Set([day.next, day.currentEnd, day.fixed, day.finish].compactMap { $0 }).sorted() where next > entry.date && next < expiry {
                entries.append(Entry(date: next, day: day))
            }
            entries.append(Entry(date: expiry, day: nil))
        }
        completion(Timeline(entries: entries, policy: .after(entry.date.addingTimeInterval(1800))))
    }
}

struct Countdown: View {
    let finish: Date?
    let paused: Int?
    var body: some View {
        if let end = finish, end > Date() {
            Text(timerInterval: Date.distantPast...end, countsDown: true).monospacedDigit()
        } else if let seconds = paused {
            Text(String(format: "%d:%02d", seconds / 60, seconds % 60)).monospacedDigit()
        } else {
            Text("0:00")
        }
    }
}

struct DayView: View {
    @Environment(\.widgetFamily) private var family
    let entry: Entry
    @ViewBuilder var content: some View {
        if let day = entry.day {
            if family == .accessoryInline {
                if let next = day.next, next > entry.date { Text(next, style: .time) }
                else { Text(day.label) }
            } else if family == .accessoryCircular {
                VStack { Image(systemName: "checkmark.circle"); Text(day.timeOnly ? "Day" : "\(day.remaining)") }
                    .accessibilityLabel(day.label)
            } else {
                VStack(alignment: .leading, spacing: 4) {
                    if family != .accessoryRectangular {
                        Label("Today", systemImage: "location.north.circle.fill").font(.caption.bold()).foregroundStyle(.yellow)
                    }
                    Text((day.finish ?? .distantFuture) <= entry.date ? "Check focus" : day.label).font(.headline)
                    if (family == .systemLarge || family == .systemMedium), let end = day.currentEnd, end > entry.date {
                        Text(day.current ?? "In progress").lineLimit(1)
                    }
                    if (day.finish ?? .distantPast) > entry.date || day.pausedSeconds != nil {
                        Countdown(finish: day.finish, paused: day.pausedSeconds).font(.title2)
                    } else if let next = day.next, next > entry.date {
                        HStack { Text("Next"); Text(next, style: .time) }
                        if let name = day.name, family != .accessoryRectangular {
                            Text(name).lineLimit(2).privacySensitive()
                        }
                    } else { Text(day.remaining == 0 && !day.timeOnly ? "All clear" : "Open your day").font(.caption) }
                    if family == .systemMedium || family == .systemLarge {
                        if let fixed = day.fixed, fixed > entry.date {
                            HStack { Text("Appointment"); Text(fixed, style: .time) }.font(.caption)
                        }
                        if family == .systemLarge {
                            Divider()
                            Link("Open Focus", destination: URL(string: "adhd-direction://focus")!)
                            Link("At a Glance", destination: URL(string: "adhd-direction://glance")!)
                        }
                    }
                }.minimumScaleFactor(0.75)
            }
        } else { Label("Open Direction", systemImage: "location.north.circle") }
    }
    var body: some View {
        let view = content.privacySensitive().widgetURL(URL(string: "adhd-direction://glance"))
        let forest = Color(red: 0.08, green: 0.24, blue: 0.19)
        let home = family == .systemSmall || family == .systemMedium || family == .systemLarge
        if #available(iOS 17, *) {
            view.foregroundStyle(home ? Color.white : Color.primary).containerBackground(for: .widget) { forest }
        } else {
            view.padding(home ? 12 : 0).frame(maxWidth: .infinity, maxHeight: .infinity)
                .foregroundColor(home ? .white : .primary).background(home ? forest : Color.clear)
        }
    }
}

struct DayWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "DirectionDay", provider: Provider()) { DayView(entry: $0) }
            .configurationDisplayName("Your day")
            .description("Check focus time or your next activity. Enable sharing in Direction first.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryInline, .accessoryCircular, .accessoryRectangular])
    }
}

@available(iOS 16.2, *)
struct FocusLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FocusAttributes.self) { context in
            HStack {
                VStack(alignment: .leading) {
                    Label(context.isStale ? "Open Focus" : context.state.title ?? context.state.label, systemImage: "timer").bold().lineLimit(1)
                    if let start = context.state.start, let end = context.state.finish, start < end {
                        ProgressView(timerInterval: start...end, countsDown: false).labelsHidden().tint(.yellow)
                        HStack { Text("Ends"); Text(end, style: .time) }.font(.caption)
                    }
                }
                Spacer()
                Countdown(finish: context.state.finish, paused: context.state.pausedSeconds)
                    .font(.title2).multilineTextAlignment(.trailing)
            }.padding().activityBackgroundTint(Color(red: 0.08, green: 0.24, blue: 0.19))
                .foregroundColor(.white).widgetURL(URL(string: "adhd-direction://focus"))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Label(context.state.label, systemImage: "timer") }
                DynamicIslandExpandedRegion(.trailing) {
                    Countdown(finish: context.state.finish, paused: context.state.pausedSeconds)
                }
                DynamicIslandExpandedRegion(.bottom) { Text("All Days Have Direction").foregroundStyle(.yellow) }
            } compactLeading: {
                Image(systemName: context.state.finish == nil ? "pause.fill" : "timer")
            } compactTrailing: {
                Countdown(finish: context.state.finish, paused: context.state.pausedSeconds).frame(width: 54)
            } minimal: {
                Image(systemName: context.state.finish == nil ? "pause.fill" : "timer")
            }.widgetURL(URL(string: "adhd-direction://focus")).keylineTint(.yellow)
        }
    }
}

@main
struct DirectionWidgets: WidgetBundle {
    var body: some Widget {
        DayWidget()
        if #available(iOS 16.2, *) { FocusLive() }
    }
}
