"""Compare the two scratch-buffer implementations with the same posed mesh.

Pass the dist exported from phase 5 first. Hash the raw canvas samples in
each test page. This only tests renderer changes that should preserve pixels.
"""
import argparse
from pathlib import Path
import sys
sys.path.insert(0, str(Path.cwd()/"tests/graphics"))
import capture

PROBE = r"""async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 760;
    const c = canvas.getContext("2d", {willReadFrequently:true});
    const result = {};
    async function draw(actor, clip, size, angle, direct) {
        g.view=direct;
        c.clearRect(0,0,600,760);
        const point = Cast.draw(c,300,692,size,actor,clip,.53,angle,0,0.12);
        const data = c.getImageData(0,0,600,760).data;
        if(!data.some(x=>x))throw Error("Empty actor "+actor);
        const hash = await crypto.subtle.digest("SHA-256",data);
        result[[actor,clip,size,angle,direct].join("/")] = [point,Array.from(new Uint32Array(hash))];
    }
    for (let id=0;id<18;id++) {
        await draw(id,"walk",42,.4,true);
        await draw(id,"sit",118,.58,true);
        await draw(id,"argue",280,-.6,true);
    }
    for (const clip of ["sit","sit-talk","walk","exit","clap","tumble","bottle","kick","trip","rant","glare","argue"]) {
        for(const direct of [true,false])await draw(1,clip,300,clip==="exit"?Math.PI:.2,direct);
    }
    return result;
}"""


def read(client, dist):
    capture.dist = dist.resolve()
    http = capture.server()
    page = client.new_page(viewport={"width": 750, "height": 470})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
    try:
        page.goto(f"http://127.0.0.1:{http.server_port}/harness.html?scene=bench&venue=1&tier=high")
        page.wait_for_function("capture.ready",polling=80,timeout=90000)
        data = page.evaluate(PROBE)
        assert not errors, errors
        return data
    finally:
        page.close()
        http.shutdown()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline",type=Path)
    parser.add_argument("current",type=Path,nargs="?",default=Path("dist"))
    args=parser.parse_args()
    with capture.sync_playwright() as pw:
        browser = capture.browser(pw)
        before = read(browser,args.baseline)
        after = read(browser,args.current)
        browser.close()
    assert len(before)==78 and before.keys()==after.keys()
    diff=[key for key, value in before.items() if value!=after[key]]
    assert not diff,diff
    print(len(before),"identical canvas hashes and wrist positions across all 18 rigs")


if __name__=="__main__":
    main()
