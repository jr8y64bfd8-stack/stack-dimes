import Capacitor
import StoreKit

/// The one thing to buy: the Full Game (Road Trip, Beam Rush, Quick Call and Bridge Duel). Paid once,
/// no subscription. The game's side of this is fullgame.js. Apple keeps the record of who paid,
/// so it works with no signal and no server, and the app never sees a name or a card.
@objc(FullGamePlugin)
public class FullGamePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FullGamePlugin"
    public let jsName = "FullGame"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "price", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    static let fullGame = "com.willitclear.app.fullgame"
    private var watching: Task<Void, Never>?

    public override func load() {
        // A purchase can land later: a parent says yes, a bank checks it first, it was bought on
        // another device, or Apple refunds it. Keep listening and tell the game.
        watching = Task { [weak self] in
            for await update in Transaction.updates {
                guard case .verified(let sale) = update, sale.productID == Self.fullGame else { continue }
                await sale.finish()
                let state = await Self.state()
                self?.notifyListeners("change", data: state)
            }
        }
    }

    deinit { watching?.cancel() }

    static func state() async -> [String: Any] {
        guard case .verified(let sale) = await Transaction.latest(for: fullGame) else { return ["owned": false, "refunded": false] }
        let refunded = sale.revocationDate != nil
        return ["owned": !refunded, "refunded": refunded]
    }

    /// Whether it's paid for. Apple keeps that on the device, so it answers at once, even with no signal.
    @objc func status(_ call: CAPPluginCall) {
        Task { call.resolve(await Self.state()) }
    }

    /// The price in the player's own currency. This one asks the App Store, so it can take a while.
    @objc func price(_ call: CAPPluginCall) {
        Task { call.resolve(["price": (try? await Product.products(for: [Self.fullGame]))?.first?.displayPrice ?? ""]) }
    }

    @objc func buy(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [Self.fullGame]).first else {
                    return call.reject("The App Store has nothing for sale right now", "unavailable")
                }
                let answer: Product.PurchaseResult
                if #available(iOS 17.0, *), let scene = self.bridge?.viewController?.view.window?.windowScene {
                    answer = try await product.purchase(confirmIn: scene)
                } else {
                    answer = try await product.purchase()
                }
                switch answer {
                case .success(.verified(let sale)):
                    await sale.finish()
                    call.resolve(["owned": true])
                case .success(.unverified(_, let why)): call.reject("Apple couldn't verify it: \(why.localizedDescription)", "failed")
                case .pending: call.resolve(["owned": false, "state": "pending"])
                case .userCancelled: call.resolve(["owned": false, "state": "cancelled"])
                @unknown default: call.reject("Didn't understand the App Store", "failed")
                }
            } catch StoreKitError.networkError { call.reject("No internet", "offline")
            } catch { call.reject(error.localizedDescription, "failed") }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do {
                try await AppStore.sync()
                call.resolve(await Self.state())
            } catch StoreKitError.userCancelled { call.resolve(["owned": false, "state": "cancelled"])
            } catch StoreKitError.networkError { call.reject("No internet", "offline")
            } catch { call.reject(error.localizedDescription, "failed") }
        }
    }
}
