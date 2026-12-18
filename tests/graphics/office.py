"""Exercise the same room and animated meshes with WebGL unavailable."""
from capture import browser, server, sync_playwright


def check(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
            return type === 'webgl2' ? null : get.call(this, type, ...rest);
        };""")
    page.goto(url)
    page.wait_for_function('document.querySelector("#start").textContent === "Kick off"')
    page.evaluate("""() => {
        muted = true;
        start();
        Object.assign(g, {t: 81.5, venue: 1, goals: 8, reason: 'clap', cards: 2,
          cause: 'Sarcastic applause.', straight: false});
        office();
    }""")
    canvas = page.locator("#hearingCanvas")
    assert canvas.get_attribute("data-backend") == "software"
    page.wait_for_function("Hearing.preload().justin.naturalWidth > 0")
    page.keyboard.press("v")
    page.wait_for_function("document.querySelector('#office').dataset.view === 'room'")
    page.wait_for_timeout(880)
    # After the camera settles, both the frame and then the angle must change.
    def image():
        return canvas.evaluate("el => el.toDataURL('image/jpeg', .58)")
    still = image()
    page.wait_for_timeout(250)
    assert len(still) > 4000 and image() != still
    angles = set()
    for _ in range(13):
        page.keyboard.press("ArrowRight")
        page.keyboard.press("ArrowRight")
        angles.add(image())
    assert len(angles) == 13
    assert page.evaluate("g.t") == 81.5
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator("#fileView").tap()
    page.wait_for_function("""document.querySelector('#hearingCanvas').clientHeight +
        document.querySelector('#meeting').clientHeight <= innerHeight""")
    # Select the red mesh on the paper itself, independent of the HUD shortcut.
    box = canvas.bounding_box()
    page.touchscreen.tap(box["width"] * .112, box["height"] * .312)
    page.wait_for_function("document.querySelector('#officeWords').textContent.includes('corner')", timeout=7000)
    page.set_viewport_size({"width": 844, "height": 390})
    page.locator("#fileView").tap()
    assert page.locator("#hideCard").is_hidden()
    page.wait_for_function("""document.querySelector('#hearingCanvas').clientWidth +
        document.querySelector('#meeting').clientWidth <= innerWidth""")
    page.keyboard.press("2")
    assert "Matthew" in page.locator("#officeSpeaker").text_content()
    page.keyboard.press("Enter")
    assert "bibs" in page.locator("#officeWords").text_content()
    page.keyboard.press("Enter")
    assert canvas.count() == 0
    assert not errors, errors
    print("Software 3D, animated poses, full orbit, resize, red card tap and second-yellow verdict passed")


if __name__ == "__main__":
    service = server()
    with sync_playwright() as pw:
        client = browser(pw)
        check(client.new_page(viewport={"width": 1000, "height": 665}, has_touch=True),
              f"http://127.0.0.1:{service.server_port}/")
        client.close()
    service.shutdown()
