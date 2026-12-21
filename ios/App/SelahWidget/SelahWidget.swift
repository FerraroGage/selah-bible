// WidgetKit extension for Selah. Add it in Xcode as a new "Widget Extension" target named
// SelahWidget, replace the generated Swift file with this one, and enable the App Group
// "group.app.selah.bible" on BOTH the App target and this target. See docs/IOS.md.
import WidgetKit
import SwiftUI

struct Snapshot: Decodable {
    struct Day: Decodable { let date: String; let ref: String; let text: String }
    struct Pinned: Decodable { let ref: String; let text: String }
    struct Continue: Decodable { let ref: String; let url: String }
    let content: String
    let style: String
    let days: [Day]
    let pinned: Pinned?
    let `continue`: Continue?
}

struct VerseEntry: TimelineEntry {
    let date: Date
    let label: String
    let text: String
    let ref: String
    let night: Bool
    let route: String
}

struct Provider: TimelineProvider {
    private func load() -> Snapshot? {
        guard let json = UserDefaults(suiteName: "group.app.selah.bible")?.string(forKey: "selah_widget_json"),
              let data = json.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(Snapshot.self, from: data)
    }

    private func entry(for date: Date) -> VerseEntry {
        let placeholder = VerseEntry(date: date, label: "Verse of the day",
                                     text: "The LORD is my shepherd; I shall not want.", ref: "Psalm 23:1", night: false, route: "/today")
        guard let s = load() else { return placeholder }
        let night = s.style == "night"
        if s.content == "pinned", let p = s.pinned {
            return VerseEntry(date: date, label: "Pinned", text: p.text, ref: p.ref, night: night, route: "/today")
        }
        if s.content == "continue", let c = s.continue {
            return VerseEntry(date: date, label: "Continue reading", text: c.ref, ref: "Tap to open where you left off",
                              night: night, route: String(c.url.drop(while: { $0 == "#" })))
        }
        let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; f.locale = Locale(identifier: "en_US_POSIX")
        let key = f.string(from: date)
        let day = s.days.first(where: { $0.date == key }) ?? s.days.last
        return VerseEntry(date: date, label: "Verse of the day", text: day?.text ?? placeholder.text,
                          ref: day?.ref ?? placeholder.ref, night: night, route: "/today")
    }

    func placeholder(in context: Context) -> VerseEntry { entry(for: Date()) }
    func getSnapshot(in context: Context, completion: @escaping (VerseEntry) -> Void) { completion(entry(for: Date())) }

    /// One entry per day for the next week, each switching at local midnight.
    func getTimeline(in context: Context, completion: @escaping (Timeline<VerseEntry>) -> Void) {
        let cal = Calendar.current
        let start = cal.startOfDay(for: Date())
        var entries = [entry(for: Date())]
        for i in 1...7 { if let d = cal.date(byAdding: .day, value: i, to: start) { entries.append(entry(for: d)) } }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct VerseWidgetView: View {
    var entry: VerseEntry
    @Environment(\.widgetFamily) var family

    var paper: Color { entry.night ? Color(red: 0.086, green: 0.078, blue: 0.067) : Color(red: 0.984, green: 0.973, blue: 0.949) }
    var ink: Color { entry.night ? Color(red: 0.91, green: 0.88, blue: 0.835) : Color(red: 0.141, green: 0.129, blue: 0.11) }
    var muted: Color { entry.night ? Color(red: 0.70, green: 0.667, blue: 0.608) : Color(red: 0.369, green: 0.341, blue: 0.306) }
    var accent: Color { entry.night ? Color(red: 0.851, green: 0.541, blue: 0.455) : Color(red: 0.541, green: 0.184, blue: 0.141) }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(entry.label.uppercased())
                .font(.system(size: 10, weight: .semibold)).tracking(1.3).foregroundStyle(accent)
            Text(entry.text)
                .font(.system(size: family == .systemSmall ? 14 : 17, design: .serif))
                .foregroundStyle(ink).minimumScaleFactor(0.6)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            Text(entry.ref).font(.system(size: 11, weight: .medium)).foregroundStyle(muted).lineLimit(1)
        }
        .containerBackground(paper, for: .widget)
        .widgetURL(URL(string: "selah://open?route=\(entry.route)"))
    }
}

struct LockScreenView: View {
    var entry: VerseEntry
    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(entry.text).font(.system(size: 12, design: .serif)).lineLimit(3)
            Text(entry.ref).font(.system(size: 10, weight: .semibold)).lineLimit(1)
        }
        .containerBackground(.clear, for: .widget)
        .widgetURL(URL(string: "selah://open?route=\(entry.route)"))
    }
}

@main
struct SelahWidgets: WidgetBundle {
    var body: some Widget {
        SelahVerseWidget()
        SelahLockWidget()
    }
}

struct SelahVerseWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SelahVerse", provider: Provider()) { VerseWidgetView(entry: $0) }
            .configurationDisplayName("Selah")
            .description("Verse of the day, a pinned verse, or where you left off. Choose in the app’s Settings.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct SelahLockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "SelahLock", provider: Provider()) { LockScreenView(entry: $0) }
            .configurationDisplayName("Selah verse")
            .description("Today’s verse on your Lock Screen.")
            .supportedFamilies([.accessoryRectangular])
    }
}
