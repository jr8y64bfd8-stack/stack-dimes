import StoreKitTest
import WebKit
import XCTest

/// Buys, refunds and waits on a parent's OK for the Whole Line in the real app, against Apple's practice
/// store. No Apple account and no money. It presses the game's own buttons, so it checks the whole way
/// from the lock on stop 9 to StoreKit and back.
final class WholeLineTests: XCTestCase {
    var store: SKTestSession!

    override func setUpWithError() throws {
        store = try SKTestSession(configurationFileNamed: "WholeLine")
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
        XCTFail("\(what): wanted \"\(want)\", got \"\(got)\". Game: \(await game()). Store: \(sales())"); throw XCTSkip("Stopped at: \(what)")
    }

    /// What the game and Apple's practice store look like, for the failure message
    @MainActor func game() async -> String {
        (try? await js("""
        const t = id => document.getElementById(id);
        return JSON.stringify({card: !t('line').hidden, says: t('lineSay').innerText, button: t('lineBuy').innerText, playing: document.body.classList.contains('on'), remembered: localStorage.getItem('rft-line')})
        """)) ?? "no answer"
    }

    func sales() -> String {
        store.allTransactions().map { "\($0.productIdentifier) state \($0.state.rawValue)" }.joined(separator: ", ")
    }

    static let ready = "const p = document.getElementById('play'); return String(!!p && !p.disabled)"
    static let locked = "return String(document.querySelectorAll('.tile')[8]?.classList.contains('paid'))"
    static let playing = "return String(document.body.classList.contains('on'))"

    /// Freshly opened, with nothing remembered on the phone, looking at the list of stops
    @MainActor func start() async throws {
        try await until("The game opens", Self.ready, is: "true", seconds: 240)
        _ = try await js("localStorage.removeItem('rft-line'); return 'ok'")
        _ = try? await js("setTimeout(() => location.reload(), 50); return 'ok'")
        try await Task.sleep(nanoseconds: 1_500_000_000)
        try await until("The game opens again", Self.ready, is: "true", seconds: 240)
        _ = try await js("document.getElementById('roomsBtn2').click(); return 'ok'")
    }

    @MainActor func openCard() async throws {
        try await until("Stop 9 is locked", Self.locked, is: "true")
        _ = try await js("document.querySelectorAll('.tile')[8].click(); return 'ok'")
        try await until("Apple's price shows", "return document.getElementById('lineBuy').innerText", is: "$0.99")
    }

    func testBuyThenRefund() async throws {
        try await start(); try await openCard()
        _ = try await js("document.getElementById('lineBuy').click(); return 'ok'")
        try await until("Stop 9 starts", Self.playing, is: "true", seconds: 60)
        try await until("The game remembers", "return String(localStorage.getItem('rft-line'))", is: "1")
        _ = try await js("document.getElementById('menuBtn').click(); document.getElementById('roomsBtn').click(); return 'ok'")
        let sale = try XCTUnwrap(store.allTransactions().first); try store.refundTransaction(identifier: sale.identifier)
        try await until("A refund locks it again", Self.locked, is: "true", seconds: 45)
    }

    func testNewPhone() async throws {
        try await start(); try await openCard()
        _ = try await js("document.getElementById('lineBuy').click(); return 'ok'"); try await until("Stop 9 starts", Self.playing, is: "true", seconds: 60)
        try await start()      // wipes what the game remembered, but Apple still knows
        try await until("It opens by itself", Self.locked, is: "false", seconds: 45)
    }

    func testAskAParent() async throws {
        store.askToBuyEnabled = true
        try await start(); try await openCard()
        _ = try await js("document.getElementById('lineBuy').click(); return 'ok'")
        try await until("It says it's waiting", "return document.getElementById('lineSay').innerText", is: "Waiting on an OK")
        let ask = try XCTUnwrap(store.allTransactions().first); try store.approveAskToBuyTransaction(identifier: ask.identifier)
        try await until("The parent's yes opens it", Self.playing, is: "true", seconds: 60)
    }
}
