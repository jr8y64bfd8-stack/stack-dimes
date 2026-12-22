"""Run with python tests/clear-browser.py after pip install playwright.
Uses system Chromium if present, otherwise run python -m playwright install chromium.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_arcade(page):
    page.wait_for_function("document.querySelector('#prompt').textContent.includes('Will')")
    for width, height in ((320, 568), (430, 932), (390, 844)):
        page.set_viewport_size(dict(width=width, height=height))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        for control in ("#menu", "#scene", "#inspect", "#guess", "#action"):
            expect(page.locator(control)).to_be_in_viewport(ratio=0.99)
        print(f"Arcade layout {width}x{height} passed")
    page.set_viewport_size(dict(width=844, height=390))
    expect(page.locator(".rotate-note")).to_be_visible()
    page.set_viewport_size(dict(width=390, height=844))

    page.tap("#menu")
    page.tap("#shift-link")
    expect(page.locator(".shift-days span")).to_have_count(7)
    page.tap("#tab-play")
    page.uncheck("#blood")
    page.select_option("#drive-pace", "scenic")
    page.locator("#music-volume").press("Home")
    page.locator("#effects-volume").press("End")
    page.locator("#effects-volume").press("ArrowLeft")
    page.tap("#hub .close")
    for _ in range(2):
        page.tap("#inspect")
        expect(page.locator("#lens")).to_be_visible()
        page.tap("#inspect")
    expect(page.locator("#peeks")).to_have_text("2")

    slider = page.locator("#guess")
    slider.tap(position=dict(x=2, y=18))
    expect(slider).to_have_value("-6")
    page.reload()
    expect(slider).to_have_value("-6")
    expect(page.locator("#peeks")).to_have_text("2")
    page.tap("#menu")
    expect(page.locator("#blood")).not_to_be_checked()
    expect(page.locator("#drive-pace")).to_have_value("scenic")
    expect(page.locator("#music-volume")).to_have_value("0")
    expect(page.locator("#effects-volume")).to_have_value("99")
    page.select_option("#drive-pace", "fast")
    page.tap("#hub .close")
    print("Touch slider, peek budget and saved preferences passed")

    # Read the generated target without changing the run or skipping any animation.
    gap = page.evaluate("""async () => {
        const {currentRound, SAVE_KEY} = await import('./engine.js')
        return currentRound(JSON.parse(localStorage.getItem(SAVE_KEY))).inches
    }""")
    for _ in range(int((gap + 6) * 2)):
        slider.press("ArrowRight")
    assert float(slider.input_value()) == gap
    page.tap("#action")
    expect(slider).to_be_disabled()
    page.keyboard.press("Space")
    expect(slider).to_be_enabled(timeout=10000)
    expect(page.locator("#score")).to_have_text("100")
    expect(page.locator("#round")).to_have_text("001")
    slider.tap(position=dict(x=2, y=18))
    expect(page.locator("#round")).to_have_text("002")
    page.tap("#launch-daily")
    expect(page.locator("#round")).to_have_text("1/10")
    page.tap("#menu")
    page.tap(".mode-card.arcade")
    expect(page.locator("#round")).to_have_text("002")
    expect(page.locator("#score")).to_have_text("100")
    print("Exact call, input lock, slide to advance and mode restore passed")

    page.tap("#menu")
    page.tap(".mode-card.quick")
    expect(page.locator("#q-hit")).to_be_visible()
    expect(page.locator("#over")).to_be_visible(timeout=15000)
    expect(page.locator("#over-score")).to_have_text("0")
    expect(page.locator("#over-shift")).to_contain_text("Night Shift")
    page.tap("#again")
    expect(page.locator("#q-hit")).to_be_enabled()
    expect(page.locator("#over")).to_be_hidden()
    print("Quick Call timeout, results and retry passed")


def check_rush(page):
    # Check the normal animation before exercising instant settlement.
    page.tap("#launch-rush")
    page.tap("#rush-action")
    expect(page.locator("#rush-action")).to_be_disabled()
    expect(page.locator("#rush-action")).to_have_text("Next bridge")
    page.tap("#rush-game .tool")
    page.emulate_media(reduced_motion="reduce")
    page.tap("#launch-rush")
    action = page.locator("#rush-action")
    expect(action).to_be_in_viewport(ratio=0.99)
    page.wait_for_function("parseFloat(document.querySelector('#rush-marker').style.left) < 90")
    for i in range(8):
        expect(action).to_have_text("Stop beam")
        page.tap("#rush-action")
        expect(page.locator("#rush-round")).to_have_text(f"{i+1} / 8")
        expect(action).to_have_text("Next bridge" if i < 7 else "Race again")
        if i < 7:
            page.tap("#rush-action")
    score = page.locator("#rush-score").inner_text()
    expect(page.locator("#rush-prize")).to_be_visible()
    page.tap("#rush-action")
    expect(page.locator("#rush-score")).to_have_text("0")
    page.tap("#rush-game .tool")
    expect(page.locator("#round")).to_have_text("001")
    page.reload()
    page.tap("#menu")
    page.tap(".mode-card.rush")
    expect(page.locator("#rush-best")).to_have_text(score)
    print("Beam Rush touch, retry, saved best and return to Arcade passed")
    page.tap("#rush-game .tool")
    peaks = page.evaluate("""async () => {
        const {createSynthwave} = await import('./audio.js')
        const ctx = new OfflineAudioContext(2,44100*6,44100)
        const song = createSynthwave(ctx,ctx.destination)
        song.render(32)
        const buffer = await ctx.startRendering()
        const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
        let peak = 0, width = 0
        for(let i=0;i<l.length;i++){
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
          width = Math.max(width, Math.abs(l[i]-r[i]))
        }
        return [peak,width]
    }""")
    assert 0 < peaks[0] < 1 and peaks[1] > 0, peaks
    print("Stereo soundtrack intro passed")


def check_watch(page):
    page.tap("#go")
    page.tap("#clear" if page.evaluate("__wic.gap() > 0") else "#hit")
    page.wait_for_function("__wic.round() === 2")
    assert page.evaluate("__wic.score() === 1")
    page.tap("#hit" if page.evaluate("__wic.gap() > 0") else "#clear")
    page.wait_for_function("__wic.phase() === 'over'")
    page.reload()
    expect(page.locator("#best")).to_have_text("1")
    print("Watch 184x224 correct call, failure and saved best passed")


def main():
    root = Path(__file__).resolve().parents[1] / "will-it-clear-arcade"
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            for test, path, width, height in (
                (check_arcade, "", 390, 844), (check_rush, "", 320, 568), (check_watch, "watch.html", 184, 224)
            ):
                page = browser.new_page(viewport=dict(width=width, height=height),
                                        is_mobile=True, has_touch=True, device_scale_factor=2)
                page.set_default_timeout(8000)
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
                page.goto(f"http://127.0.0.1:{server.server_port}/{path}")
                test(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
