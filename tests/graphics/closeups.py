"""Reproduce the cropped, high-DPI phone view from the match and hearing.
Run once with --baseline DIST and once with the current static build.
"""
import argparse
from pathlib import Path
import capture


def check(page, url, dest, baseline):
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('console', lambda m: issues.append(m.text)
            if m.type in ('warning', 'error') and 'GPU stall due to ReadPixels' not in m.text else None)
    page.goto(url + 'harness.html?scene=bench&camera=fixed&tier=medium&preset=winter&frame=0')
    page.wait_for_function('capture.ready', timeout=90000, polling=100)
    width, height, backend = page.evaluate('''() => {
        const pitch = document.getElementById("pitch");
        return [pitch.width, pitch.height, Cast.closeRenderer || "cpu"];
    }''')
    if not baseline:
        assert width >= 2 * 394 and height >= 2 * 696
        assert backend == "webgl2"
    print("Match canvas", width, height, backend, flush=True)
    for scene in ["bench", "nicky", "liam", "coach", "office"]:
        if scene != "bench":
            page.evaluate("""async scene => {
                capture.scene=scene;
                await setup(scene);
            }""", scene)
        if scene in ("nicky", "liam"):
            # Check both directions through the real camera, including the
            # hand-off to Matt, on top of the rig-level pose assertions.
            if not baseline:
                for answer in (False, True):
                    calls = page.evaluate("""answer => {
                        const draw=Cast.draw;
                        const calls=[];
                        Cast.draw=(ctx,x,y,k,id,clip,t,angle,...more)=>{
                            if(ctx.canvas.id==="pitch")calls.push({x,y,k,id,clip,angle});
                            return draw(ctx,x,y,k,id,clip,t,angle,...more);
                        };
                        const saved=g.answered;
                        try {
                            g.answered=answer;
                            capture.render();
                        } finally {
                            g.answered=saved;
                            Cast.draw=draw;
                        }
                        return calls;
                    }""", answer)
                    matt, partner = calls
                    direction = -1 if scene == "nicky" else 1
                    assert matt["id"] == 1 and partner["id"] == (16 if direction == -1 else 17)
                    assert (partner["x"] - matt["x"]) * direction >= .61 * matt["k"]
                    assert partner["y"] == matt["y"]
                    assert partner["angle"] * direction < 0 < matt["angle"] * direction
                    assert (matt if answer else partner)["clip"] == "sit-talk"
            page.evaluate('g.sceneTime=1.84; capture.render()')
        assert not issues, issues
        page.screenshot(path=dest/(scene+'.jpg'), quality=94, animations='disabled')
        print(scene, flush=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument('dest', type=Path)
    cli.add_argument('--baseline', type=Path)
    args = cli.parse_args()
    args.dest.mkdir(exist_ok=True, parents=True)
    if args.baseline:
        capture.dist = args.baseline.resolve()
    http = capture.server()
    with capture.sync_playwright() as pw:
        browser = capture.browser(pw)
        page = browser.new_page(viewport={'width': 394, 'height': 696},
                                is_mobile=True, has_touch=True, device_scale_factor=3)
        check(page, f'http://127.0.0.1:{http.server_port}/', args.dest, args.baseline)
        browser.close()
    http.shutdown()
