"""Loopback-only paired in-game captures. Requires Chromium, Playwright and Pillow.

Run from the root of the checkout. Use --dist for the unmodified build.
The standard harness resets each scene with the same seed. The extra shots
exercise both camera directions, the technical area and the reverse cuts.
"""
import argparse
from pathlib import Path
import sys

sys.path.insert(0, str(Path.cwd() / "tests/graphics"))
import capture

# Each item uses an existing scene, offset in 30 Hz frames, then a camera or
# pose adjustment. The actions run only inside the local browser harness.
EXTRA = {
    "lap": ("wide", 0, "Object.assign(g,{lookPitch:-67,yaw:Math.PI,awayView:false}); capture.render()"),
    "lap-away": ("wide", 0, "Object.assign(g,{lookPitch:-67,yaw:Math.PI,awayView:true}); capture.render()"),
    "victor": ("bench", 0, "g.venue=venue=1;capture.render()"),
    "bench-reply": ("nicky", 0, "g.answered=true;capture.render()"),
    "walk": ("touchline", 0, "draw(g,.016,1.3,1.0)"),
    "run": ("touchline", 0, "g.route={};draw(g,.016,3.8,1.0)"),
    "coach-reverse": ("coach", 39, ""),
    "contact": ("trip", -61, ""),
    "whistle-start": ("whistle", -34, ""),
    "room": ("office", 0, 'Hearing.freeze(.96,"room")'),
    "report": ("office", 0, 'Hearing.freeze(.96,"file")'),
    "grounds": ("title", 0, "choose()"),
    "help": ("title", 0, '$("help").click()'),
}
for clip in ["clap", "rant"]:
    for place, scene in [("bench", "bench"), ("standing", "touchline")]:
        EXTRA[place+"-"+clip] = (
            scene, 0, 'Object.assign(g,{action:"'+clip+'",cool:1.6});capture.render()'
        )
for seat, label in [(0, "coach"), (2, "players"), (3, "physio")]:
    EXTRA["seat-"+label] = ("bench", 0, f"g.sitting=false;sit({seat});capture.render()")
for place, scene in [("seated", "nicky"), ("standing", "argument")]:
    EXTRA[place+"-answer"] = (scene, 0, '$("nice").click();g.sceneTime=.51;capture.render()')
EXTRA["office-orbit"] = ("office", 0, "Hearing.freeze(.96,50)")


def collect(browser, args, port, view, width, height, dpr, tier):
    dest = Path("docs/characters/main") / args.stage / view
    dest.mkdir(parents=True, exist_ok=True)
    page = browser.new_page(
        viewport=dict(width=width, height=height), is_mobile=dpr > 1,
        has_touch=dpr > 1, device_scale_factor=dpr,
    )
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    paths = []
    ready = False
    for name in args.only or (capture.scenes + list(EXTRA)):
        key, frame, action = EXTRA.get(name, (name, 0, ""))
        path = dest / (name+".jpg")
        paths.append(path)
        if args.resume and path.is_file():
            continue
        print(view, name, flush=True)
        if not ready:
            page.goto(f"http://127.0.0.1:{port}/harness.html?scene={key}&frame={frame}&tier={tier}&preset=golden")
            page.wait_for_function("capture.ready", polling=100)
            ready = True
        else:
            page.evaluate("""async ([name,frame])=>{
                capture.frame=frame; capture.scene=name;
                document.querySelector("#shade").hidden=true;
                await setup(name);
            }""", [key, frame])
        if action:
            page.evaluate("async ()=>{"+action+";await loadImages();await nextPaint();await nextPaint()}")
        assert not errors, errors
        page.screenshot(path=path, type="jpeg", quality=93, animations="disabled")
        assert not errors, errors
    page.close()
    if not args.only:
        capture.sheet(paths, dest.parent / (view+".jpg"), 6)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("stage", choices=["before", "after"])
    cli.add_argument("--dist", type=Path)
    cli.add_argument("--view", choices=["desktop", "phone"])
    cli.add_argument("--only", nargs="+", choices=capture.scenes+list(EXTRA))
    cli.add_argument("--resume", action="store_true")
    args = cli.parse_args()
    if args.dist:
        capture.dist = args.dist.resolve()
    http = capture.server()
    views = [("phone", 390, 844, 3, "medium"), ("desktop", 1920, 1080, 1, "high")]
    try:
        with capture.sync_playwright() as pw:
            browser = capture.browser(pw)
            for view in views:
                if not args.view or args.view == view[0]:
                    collect(browser, args, http.server_port, *view)
            browser.close()
    finally:
        http.shutdown()


if __name__ == "__main__":
    main()
