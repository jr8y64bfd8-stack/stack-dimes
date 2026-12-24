import SwiftUI
import Capacitor

// The game's own native code (AgeSignal.swift, FullGamePlugin.swift) is registered here, next to the plugins from npm.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AgeSignalPlugin())
        bridge?.registerPluginInstance(FullGamePlugin())
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
