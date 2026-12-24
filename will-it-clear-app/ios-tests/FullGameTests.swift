import StoreKitTest
import WebKit
import XCTest

/// Buys, refunds and waits on a parent's OK for the Full Game in the real app, against Apple's practice
/// store. No Apple account and no money. It presses the game's own buttons, so it checks the whole way
/// from the lock on Beam Rush to StoreKit and back.
final class FullGameTests: XCTestCase {
    var store: SKTestSession!

    override func setUpWithError() throws {
        store = try SKTestSession(configurationFileNamed: "FullGame")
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

    static let ready = "return String(document.documentElement.classList.contains('native') && !!document.getElementById('launch-rush'))"
    static let locked = "return String(document.getElementById('launch-rush').classList.contains('paid'))"
    static let rush = "return String(document.getElementById('rush-game').open)"

    /// Freshly opened, with nothing remembered on the device and the title screen out of the way
    @MainActor func start() async throws {
        try await until("The game opens", Self.ready, is: "true", seconds: 180)
        _ = try await js("localStorage.removeItem('will-it-clear.full'); return 'ok'")
        _ = try? await js("setTimeout(() => location.reload(), 50); return 'ok'")
        try await Task.sleep(nanoseconds: 1_500_000_000)
        try await until("The game opens again", Self.ready, is: "true", seconds: 180)
        _ = try await js("const t = document.getElementById('title'); if (t && t.open) document.getElementById('title-start').click(); return 'ok'")
        try await until("The title screen is gone", "return String(!document.getElementById('title').open)", is: "true")
    }

    @MainActor func openFullGame() async throws {
        try await until("Beam Rush is locked", Self.locked, is: "true")
        _ = try await js("document.getElementById('launch-rush').click(); return 'ok'")
        try await until("Apple's price shows", "return document.getElementById('full-buy-label').innerText", is: "$0.99")
    }

    func testBuyThenRefund() async throws {
        try await start(); try await openFullGame(); await snap("full-game-screen")
        _ = try await js("document.getElementById('full-buy').click(); return 'ok'")
        try await until("Beam Rush opens", Self.rush, is: "true")
        try await until("The game remembers", "return String(localStorage.getItem('will-it-clear.full'))", is: "1"); await snap("bought")
        _ = try await js("document.getElementById('rush-game').close(); return 'ok'")
        let sale = try XCTUnwrap(store.allTransactions().first); try store.refundTransaction(identifier: sale.identifier)
        try await until("A refund locks it again", Self.locked, is: "true")
    }

    func testNewPhone() async throws {
        try await start(); try await openFullGame()
        _ = try await js("document.getElementById('full-buy').click(); return 'ok'"); try await until("Beam Rush opens", Self.rush, is: "true")
        try await start()      // wipes what the game remembered, but Apple still knows
        try await until("It opens by itself", Self.locked, is: "false")
    }

    func testAskAParent() async throws {
        store.askToBuyEnabled = true
        try await start(); try await openFullGame()
        _ = try await js("document.getElementById('full-buy').click(); return 'ok'")
        try await until("It says it's waiting", "return document.getElementById('full-say').innerText", is: "Waiting on an OK")
        let ask = try XCTUnwrap(store.allTransactions().first); try store.approveAskToBuyTransaction(identifier: ask.identifier)
        try await until("The parent's yes opens it", Self.rush, is: "true")
    }
}
