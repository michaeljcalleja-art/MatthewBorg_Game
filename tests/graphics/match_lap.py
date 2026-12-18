"""Verify the seated first-person pass uses one native 2K suit upload."""
import argparse
from pathlib import Path
from capture import browser, server, sync_playwright

INSPECT = r"""
const proto = WebGL2RenderingContext.prototype;
const upload = proto.texImage2D;
window.suitState = {uploads:[]};
proto.texImage2D = function(...args) {
  const img = args[5];
  if (img instanceof ImageData && this.getParameter(this.ACTIVE_TEXTURE)===this.TEXTURE9){
    window.suitGL=this;
    suitState.uploads.push([img.width,img.height,img.data===Cast.venueRig().dressed[1].tex]);
  }
  return upload.apply(this,args);
};
document.addEventListener("DOMContentLoaded", () => {
  const bake = stadiumLineup;
  stadiumLineup = (scene,images) => {
    const result = bake(scene,images);
    const lap = scene.groups.filter(row=>row.zone.startsWith("lap"));
    const {indices, data} = scene.shapes[lap[0].key];
    const v = Cast.venueRig().dressed[1].vertices;
    suitState.shared = lap.every(row => row.key === lap[0].key && row.data[15] === 26+1/1024);
    suitState.count = lap.length;
    suitState.nativeUV = indices.every(i =>
      v[11*i+3]===data[12*i+6] && v[11*i+4]===data[12*i+7] && v[11*i+4]<1);
    suitState.triangles = indices.length/3;
    return result;
  };
});
"""

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, help="Optional screenshot directory")
    args = parser.parse_args()
    if args.out:
        args.out.mkdir(exist_ok=True, parents=True)
    http = server()
    with sync_playwright() as pw:
        client = browser(pw)
        cases = [(390, 844, 3, "low"), (1920, 1080, 1, "high")]
        for width, height, dpr, tier in cases:
            errors = []
            page = client.new_page(
                viewport=dict(width=width, height=height),
                device_scale_factor=dpr, is_mobile=dpr > 1, has_touch=dpr > 1,
            )
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text)
                    if m.type in ("warning", "error") and "GPU stall due to ReadPixels" not in m.text else None)
            page.add_init_script(INSPECT)
            page.goto(f"http://127.0.0.1:{http.server_port}/harness.html?scene=bench&tier={tier}")
            page.wait_for_function("capture.ready", timeout=120000, polling=100)
            assert page.evaluate("suitState.uploads.length") == 0
            page.evaluate("() => {enableView(); g.lookPitch=-70; g.seatFov=67; capture.render()}")
            page.wait_for_timeout(200)
            page.evaluate("capture.render()")
            if args.out:
                page.screenshot(path=args.out / f"lap-{tier}.jpg", quality=95)
            page.evaluate("""() => {
                g.awayView=true;
                g.yaw+=.15;
                capture.render();
                g.yaw-=.04;
                capture.render();
            }""")
            state = page.evaluate("""() => {
                const gl = suitGL;
                gl.activeTexture(gl.TEXTURE9);
                const ext = gl.getExtension("EXT_texture_filter_anisotropic");
                return {
                    ...suitState,
                    error:gl.getError(),
                    af:ext ? gl.getTexParameter(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT) : null,
                    units:gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS),
                    mipmap:gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)===gl.LINEAR_MIPMAP_LINEAR
                }
            }""")
            print(tier, state, flush=True)
            assert not errors, errors
            assert state["shared"] and state["count"] == 34 and state["nativeUV"]
            assert state["uploads"] == [[2048, 2048, True]]
            assert state["error"] == 0 and state["mipmap"]
            page.close()
        client.close()
    http.shutdown()


if __name__ == "__main__":
    main()
