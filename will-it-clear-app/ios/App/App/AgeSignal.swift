import UIKit
import Capacitor
#if canImport(DeclaredAgeRange)
import DeclaredAgeRange
#endif

// Some places require apps to check a player's age (Texas SB 2420 for new Apple Accounts, and
// similar laws in Utah and Louisiana). Apple shares an age range through the Declared Age Range
// API. The game asks only where Apple says it's required, uses one age gate (13), and keeps the
// answer in memory: under 13, or not shared there, cartoon blood stays off. See native.js.
@objc(AgeSignalPlugin)
public class AgeSignalPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AgeSignalPlugin"
    public let jsName = "AgeSignal"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "check", returnType: CAPPluginReturnPromise)
    ]

    @objc func check(_ call: CAPPluginCall) {
        #if canImport(DeclaredAgeRange)
        if #available(iOS 26.2, *) {
            Task { @MainActor in
                do {
                    let required = try await AgeRangeService.shared.isEligibleForAgeFeatures
                    guard required else {
                        call.resolve(["status": "not-required"])
                        return
                    }
                    guard let screen = self.bridge?.viewController else {
                        call.resolve(["status": "unavailable"])
                        return
                    }
                    let response = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, in: screen)
                    switch response {
                    case .declinedSharing:
                        call.resolve(["status": "declined"])
                    case .sharing(let range):
                        var answer: [String: Any] = ["status": "sharing"]
                        if let lower = range.lowerBound { answer["lower"] = lower }
                        if let upper = range.upperBound { answer["upper"] = upper }
                        call.resolve(answer)
                    @unknown default:
                        call.resolve(["status": "unknown"])
                    }
                } catch {
                    call.resolve(["status": "error", "message": error.localizedDescription])
                }
            }
            return
        }
        #endif
        call.resolve(["status": "unavailable"])
    }
}
