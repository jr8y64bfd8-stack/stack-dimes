"""The Full Game unlock in Will It Clear?, with a pretend App Store in place of the app's native code.
Run with python tests/clear-fullgame.py after pip install playwright (system Chromium if present).
The real purchase is checked against Apple's practice store on GitHub's Mac (will-it-clear-app/ios-tests).
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright

# Stands in for window.ClearNative.store from will-it-clear-app/native.js.
SHOP = """
window.__shop={owned:false,refunded:false,price:'$0.99',next:null,listeners:[]};
window.ClearNative={store:{
  status:async()=>({owned:__shop.owned,refunded:__shop.refunded}),
  price:async()=>({price:__shop.price}),
  buy:async()=>{const n=__shop.next;__shop.next=null;
    if(n==='pending')return {owned:false,state:'pending'};
    if(n==='cancel')return {owned:false,state:'cancelled'};
    if(n==='offline')throw Object.assign(new Error('No internet'),{code:'offline'});
    __shop.owned=true;__shop.refunded=false;return {owned:true};},
  restore:async()=>({owned:__shop.owned,refunded:__shop.refunded}),
  onChange:cb=>{__shop.listeners.push(cb);}
}};
window.__send=s=>{Object.assign(__shop,s);__shop.listeners.forEach(f=>f({owned:__shop.owned,refunded:__shop.refunded}));};
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def press_start(page):
    page.wait_for_function("document.querySelector('#title') && document.querySelector('#prompt').textContent.length > 0")
    if page.evaluate("document.querySelector('#title').open"):
        page.tap("#title-start")
        expect(page.locator("#title")).to_be_hidden(timeout=3000)


def check_app(page, base):
    page.add_init_script(SHOP)
    page.goto(base)
    press_start(page)
    # Free: Arcade and Daily Run. Locked: the other four, with a lock on the front-screen buttons.
    expect(page.locator("#launch-rush")).to_have_class("paid")
    expect(page.locator("#launch-duel")).to_have_class("paid")
    expect(page.locator("#launch-daily")).not_to_have_class("paid")
    page.tap("#launch-rush")
    expect(page.locator("#full")).to_be_visible()
    expect(page.locator("#full-lead")).to_contain_text("Beam Rush is part of the Full Game")
    expect(page.locator("#full-buy-label")).to_have_text("Unlock for $0.99")
    expect(page.locator("#full-restore")).to_be_visible()
    assert not page.evaluate("document.querySelector('#rush-game').open")
    # Cancelled, offline and a family OK that hasn't come yet: nothing opens, and it says why.
    for state, words in (("cancel", ""), ("offline", "Can’t reach the App Store"), ("pending", "Waiting on an OK")):
        page.evaluate(f"__shop.next='{state}'")
        page.tap("#full-buy")
        page.wait_for_function("!document.getElementById('full-buy').disabled")
        expect(page.locator("#full-say")).to_have_text(words) if not words else expect(page.locator("#full-say")).to_contain_text(words)
        expect(page.locator("#full")).to_be_visible()
    # The family says yes later: it opens by itself and starts Beam Rush.
    page.evaluate("__send({owned:true})")
    expect(page.locator("#full")).to_be_hidden()
    expect(page.locator("#rush-game")).to_be_visible()
    assert page.evaluate("localStorage.getItem('will-it-clear.full')") == "1"
    page.evaluate("document.getElementById('rush-game').close()")
    expect(page.locator("#launch-rush")).not_to_have_class("paid")
    print("App: locks, price, cancel, offline, waiting on a parent, then unlocked passed")

    # Opened again: remembered at once, no lock flashes.
    page.reload()
    press_start(page)
    expect(page.locator("#launch-duel")).not_to_have_class("paid")
    page.tap("#menu")
    expect(page.locator("#hub-modes .mode-card.full")).to_have_count(0)
    expect(page.locator("#hub-modes .mode-card.paid")).to_have_count(0)
    page.evaluate("document.getElementById('hub').close()")
    # Apple refunds it: the locks come back.
    page.evaluate("__send({owned:false,refunded:true})")
    expect(page.locator("#launch-rush")).to_have_class("paid")
    assert page.evaluate("localStorage.getItem('will-it-clear.full')") is None
    print("App: remembered after a restart, refund locks it again passed")

    # The menu: one Full Game card at the top, the paid modes say Full Game and open it.
    page.tap("#menu")
    expect(page.locator("#hub-modes .mode-card").first).to_have_class("mode-card full")
    expect(page.locator("#hub-modes .mode-card.full em")).to_have_text("$0.99")
    expect(page.locator("#hub-modes .mode-card.paid")).to_have_count(3)
    page.locator("#hub-modes .mode-card.quick").tap()
    expect(page.locator("#full")).to_be_visible()
    expect(page.locator("#full-lead")).to_contain_text("Quick Call")
    # Bought on another device: Restore finds it.
    page.evaluate("__shop.owned=true;__shop.refunded=false")
    page.tap("#full-restore")
    expect(page.locator("#full")).to_be_hidden()
    expect(page.locator("#launch-rush")).not_to_have_class("paid")
    print("App: menu card, paid mode cards and Restore passed")


def check_web(page, base):
    # Today: no store and no App Store address, so everything stays open on the web.
    page.goto(base)
    press_start(page)
    expect(page.locator("#launch-rush")).not_to_have_class("paid")
    page.tap("#launch-rush")
    expect(page.locator("#rush-game")).to_be_visible()
    expect(page.locator("#full")).to_be_hidden()
    page.evaluate("document.getElementById('rush-game').close()")
    page.tap("#menu")
    expect(page.locator("#hub-modes .mode-card.full")).to_have_count(0)
    print("Web today: every mode open passed")


def check_web_after_launch(page, base):
    # The day the app is out (STORE_URL set): the same locks, with a link instead of a Buy button.
    page.add_init_script("window.WIC_STORE_URL='https://apps.apple.com/app/id0000000000'")
    page.goto(base)
    press_start(page)
    expect(page.locator("#launch-duel")).to_have_class("paid")
    page.tap("#launch-duel")
    expect(page.locator("#full")).to_be_visible()
    expect(page.locator("#full-buy")).to_be_hidden()
    expect(page.locator("#full-restore")).to_be_hidden()
    expect(page.locator("#full-store")).to_have_attribute("href", "https://apps.apple.com/app/id0000000000")
    page.tap("#full-later")
    expect(page.locator("#full")).to_be_hidden()
    # Arcade and Daily Run still play.
    page.tap("#launch-daily")
    page.wait_for_function("document.querySelector('#mode-chip') && !document.querySelector('#mode-chip').hidden")
    print("Web after launch: locks with an App Store link, free modes still play passed")


def main():
    root = Path(__file__).resolve().parents[1] / "will-it-clear-arcade"
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium") or which("google-chrome"))
        try:
            for test in (check_app, check_web, check_web_after_launch):
                context = browser.new_context(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True, device_scale_factor=2)
                page = context.new_page()
                page.set_default_timeout(8000)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
                test(page, f"http://127.0.0.1:{server.server_port}/")
                assert not errors, errors
                context.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
