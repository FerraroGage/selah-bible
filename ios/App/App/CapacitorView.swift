import SwiftUI
import Capacitor
import WidgetKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        SelahBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Registers the app's own native plugins with the Capacitor bridge.
class SelahBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
    }
}

/// Receives the widget snapshot from the web app, stores it in the shared App Group
/// container, and asks WidgetKit to redraw. The widget extension reads the same key.
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "consumeRoute", returnType: CAPPluginReturnPromise),
    ]
    static let appGroup = "group.app.selah.bible"

    @objc func update(_ call: CAPPluginCall) {
        guard let json = call.getString("json") else { return call.reject("json is required") }
        UserDefaults(suiteName: Self.appGroup)?.set(json, forKey: "selah_widget_json")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    /// On iOS, widget taps arrive as selah:// links handled in JavaScript, so there is nothing queued here.
    @objc func consumeRoute(_ call: CAPPluginCall) {
        call.resolve(["route": NSNull()])
    }
}
