import StoreKitTest
import WebKit
import XCTest

/// Buys, restores and refunds the full shop in the real app, against Apple's practice store. No Apple account and no money.
/// It presses the game's own buttons, so it checks the whole way from the clipboard to StoreKit and back.
final class TillTests: XCTestCase {
    var store: SKTestSession!

    override func setUpWithError() throws {
        store = try SKTestSession(configurationFileNamed: "Till")
        store.resetToDefaultState()
        store.disableDialogs = true
        store.clearTransactions()
    }

    override func tearDown() { store.clearTransactions() }

    @MainActor func web() throws -> WKWebView {
        func find(_ v: UIView) -> WKWebView? { (v as? WKWebView) ?? v.subviews.lazy.compactMap(find).first }
        let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows)
        return try XCTUnwrap(windows.lazy.compactMap(find).first, "The game isn't on the screen")
    }

    @MainActor func js(_ code: String) async throws -> String {
        "\(try await web().callAsyncJavaScript(code, contentWorld: .page) ?? "nothing")"
    }

    @MainActor func until(_ what: String, _ code: String, is want: String, seconds: Double = 20) async throws {
        var got = ""; let end = Date().addingTimeInterval(seconds)
        repeat { got = (try? await js(code)) ?? "no answer"; if got.contains(want) { return }; try await Task.sleep(nanoseconds: 250_000_000) } while Date() < end
        XCTFail("\(what): wanted \"\(want)\", got \"\(got)\""); throw XCTSkip("Stopped at: \(what)")
    }

    @MainActor func snap(_ name: String) {
        guard let v = try? web() else { return }
        let a = XCTAttachment(image: UIGraphicsImageRenderer(bounds: v.bounds).image { _ in v.drawHierarchy(in: v.bounds, afterScreenUpdates: true) }); a.name = name; a.lifetime = .keepAlways; add(a)
    }

    static let button = "return document.getElementById('go').innerText"

    /// Somebody who's passed the four free orders, freshly opened. Not paid is written down as false, not wiped, because the app puts wiped saves back.
    /// #manual keeps the 3D still. It's slow on the build Macs, and it isn't what's being checked here
    @MainActor func start() async throws {
        try await until("The page loads", "return location.protocol + document.readyState", is: "capacitor:complete", seconds: 180)      // it starts out as an empty page
        _ = try await js("localStorage.setItem('dimes.full', 'false'); localStorage.setItem('dimes.path', JSON.stringify({ v: 1, open: false, best: { first: 95, travel: 90, tee: 88, lap: 84 }, test: {} })); location.hash = 'manual'; window.beforeReload = true; return 'ok'")
        _ = try? await js("setTimeout(() => location.reload(), 50); return 'ok'")
        try await until("The game opens", "return String(!window.beforeReload && !!(window.__sd && __sd.V && __sd.V.ready))", is: "true", seconds: 300)
    }

    @MainActor func openTill() async throws {
        try await until("Order 5 is closed", Self.button, is: "Open the full shop")
        _ = try await js("document.getElementById('go').click(); return 'ok'")
        try await until("Apple's price shows", "return document.getElementById('tillBuy').innerText", is: "$4.99")
    }

    func testBuyThenRefund() async throws {
        try await start(); try await openTill(); await snap("purchase-screen")
        _ = try await js("document.getElementById('tillBuy').click(); return 'ok'")
        try await until("Order 5 opens", Self.button, is: "Weld it")
        try await until("The game remembers", "return String(localStorage.getItem('dimes.full'))", is: "true"); await snap("bought")
        let sale = try XCTUnwrap(store.allTransactions().first); try store.refundTransaction(identifier: sale.identifier)
        try await until("A refund closes it", Self.button, is: "Open the full shop")
    }

    func testNewPhone() async throws {
        try await start(); try await openTill()
        _ = try await js("document.getElementById('tillBuy').click(); return 'ok'"); try await until("Order 5 opens", Self.button, is: "Weld it")
        try await start()      // wipes what the game remembered, but Apple still knows
        try await until("It opens by itself", Self.button, is: "Weld it")
    }

    func testAskAParent() async throws {
        store.askToBuyEnabled = true
        try await start(); try await openTill()
        _ = try await js("document.getElementById('tillBuy').click(); return 'ok'")
        try await until("It says it's waiting", "return document.getElementById('tillSay').innerText", is: "Waiting on an OK")
        let ask = try XCTUnwrap(store.allTransactions().first); try store.approveAskToBuyTransaction(identifier: ask.identifier)
        try await until("The parent's yes opens it", Self.button, is: "Weld it")
    }

    func testCardDeclined() async throws {
        store.failTransactionsEnabled = true
        try await start(); try await openTill()
        _ = try await js("document.getElementById('tillBuy').click(); return 'ok'")
        try await until("It says so", "return document.getElementById('tillSay').innerText", is: "charged")
        try await until("Still closed", "return String(localStorage.getItem('dimes.full'))", is: "false")
    }
}
