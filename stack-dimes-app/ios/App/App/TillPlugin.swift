import Capacitor
import StoreKit

/// The one thing to buy: the full shop. Paid once, no subscription. The game's side of this is buy.js.
/// Apple keeps the record of who paid. The app only asks, and never sees a name or a card.
@objc(TillPlugin)
public class TillPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "TillPlugin"
    public let jsName = "Till"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    static let fullShop = "com.stackdimes.app.fullshop"
    private var watching: Task<Void, Never>?

    public override func load() {
        // A purchase can land later: a parent says yes, a bank checks it first, it was made on another phone, or Apple refunds it
        watching = Task { [weak self] in
            for await update in Transaction.updates {
                guard case .verified(let sale) = update, sale.productID == Self.fullShop else { continue }
                await sale.finish()
                let state = await Self.state()
                self?.notifyListeners("change", data: state)
            }
        }
    }

    deinit { watching?.cancel() }

    static func state() async -> [String: Any] {
        guard case .verified(let sale) = await Transaction.latest(for: fullShop) else { return ["owned": false, "refunded": false] }
        let refunded = sale.revocationDate != nil
        return ["owned": !refunded, "refunded": refunded]
    }

    @objc func status(_ call: CAPPluginCall) {
        Task {
            var state = await Self.state()
            state["price"] = (try? await Product.products(for: [Self.fullShop]))?.first?.displayPrice ?? ""
            call.resolve(state)
        }
    }

    @objc func buy(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [Self.fullShop]).first else {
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
                case .success(.unverified): call.reject("Apple couldn't verify it", "failed")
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

/// The game's screen, with the till added to it
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TillPlugin())
    }
}
