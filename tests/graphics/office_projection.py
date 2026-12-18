"""Measure the office lens and raster with a test-only sphere on the optical axis."""
import argparse
import json
from pathlib import Path
from capture import browser, server, sync_playwright


# Run the production setup and render pipeline. Only swap the triangle batch
# in this test page. The actor is still animated for the projection check.
INSPECT = r"""
document.addEventListener("DOMContentLoaded", () => {
  const office = officeGPU;
  officeGPU = (cv, actors, textures) => {
    const empty = officeMesh(), mesh = officeMesh();
    empty.box(40,40,40,1,1,1,0);
    mesh.round(0,0,0,.112,.112,.112,0xff00ff,0,160);
    const ball = mesh.pack(), base = ball.data.slice();
    const gpu = office(cv,[empty.pack(),ball],textures);
    if (!gpu) throw Error("WebGL2 required for the optical test");
    const render = gpu.render;
    gpu.render = camera => {
      const {matrix: m, focus, eye} = camera;
      for(let j=0;j<base.length;j+=12)
        for(let i=0;i<3;i++) ball.data[j+i]=base[j+i]+focus[i];
      render(camera);
      const gl=cv.getContext("webgl2"), w=cv.width, h=cv.height;
      const pixels=new Uint8Array(4*w*h);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const failure=gl.getError();
      if(failure) throw Error("Sphere framebuffer error "+failure);
      let left=w,right=0,bottom=h,top=0;
      for(let p=0;p<pixels.length;p+=4) {
        if(Math.min(pixels[p],pixels[p+2])-pixels[p+1]<36) continue;
        const x=(p>>2)%w,y=((p>>2)/w)|0;
        left=Math.min(x,left);right=Math.max(x,right);
        bottom=Math.min(y,bottom);top=Math.max(y,top);
      }
      const css = cv.getBoundingClientRect(), edge=Math.min(css.width,css.height);
      const scale = v => Math.hypot(m[v],m[v+4],m[v+8]);
      const dir = eye.map((v,i)=>v-focus[i]);
      const off = (dir[0]*m[1]+dir[1]*m[5]+dir[2]*m[9])/Math.hypot(...dir);
      const focal = Math.sqrt(Math.max(0,scale(1)**2-off**2))*css.height/2;
      const head=[],data=actors[1].data;
      for(let i=0;i<data.length;i+=12) {
        if(data[i+8]!==1||data[i+1]<1.16) continue;
        const q=j=>data[i]*m[j]+data[i+1]*m[j+4]+data[i+2]*m[j+8]+m[j+12];
        const d=q(3);
        head.push([q(0)/d*css.width/(2*edge),(q(1)/d+off)*css.height/(2*edge)]);
      }
      window.observation={
        viewport:[innerWidth,innerHeight],css:[css.width,css.height],
        backing:[w,h],sphere:[right-left+1,top-bottom+1],
        focal:Math.round(1000*focal*24/edge)/1000,
        aspectError:Math.abs(scale(0)*css.width/2/focal-1),
        eye,head
      };
    };
    return gpu;
  };
});
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--person", choices=["main","president"], default="president")
    args = parser.parse_args()
    http = server()
    scene = "reply" if args.person == "main" else "office"
    probe = INSPECT
    if args.person == "main":
        probe = probe.replace("actors[1].data", "actors[2].data").replace("data[i+8]!==1","data[i+8]!==3")
    url = f"http://127.0.0.1:{http.server_port}/harness.html?scene={scene}&frame=0&tier=high&venue=1"
    report = []
    errors = []
    reference = None
    with sync_playwright() as pw:
        client = browser(pw)
        for ratio, sizes in [(1, [(1920,1080)]), (3, [(390,844), (844,390), (390,844)])]:
            page = client.new_page(viewport=dict(width=sizes[0][0],height=sizes[0][1]),
                                   device_scale_factor=ratio, is_mobile=ratio>1, has_touch=ratio>1)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
            page.add_init_script(probe)
            page.goto(url)
            page.wait_for_function("capture.ready",polling=80,timeout=90000)
            for i, (w,h) in enumerate(sizes):
                if i:
                    page.set_viewport_size(dict(width=w,height=h))
                    page.evaluate("async () => {await nextPaint(); await Promise.allSettled(document.getAnimations().map(a=>a.finished)); capture.render()}")
                shot = page.evaluate("window.observation")
                assert shot["viewport"] == [w,h], shot["viewport"]
                assert shot["backing"] == [round(n*ratio) for n in shot["css"]]
                x, y = shot["sphere"]
                assert min(x,y)>100 and abs(x-y) <= 1, (x,y)
                assert abs(shot["focal"]-85)<.01, shot["focal"]
                assert shot["aspectError"] < 1e-6
                head = shot.pop("head")
                assert len(head)>100
                if reference is None:
                    reference = head
                assert len(head)==len(reference)
                drift=max(abs(a-b) for p,q in zip(reference,head) for a,b in zip(p,q))
                assert drift < 1e-5, drift
                shot.update(dpr=ratio,headVertices=len(head),maxCoordinateDrift=drift)
                print(w,h,ratio,"sphere",x,y,"normalized head drift",drift,flush=True)
                report.append(shot)
            page.close()
        client.close()
    http.shutdown()
    assert not errors, errors
    if args.out:
        args.out.write_text(json.dumps(report,indent=2)+"\n")


if __name__=="__main__":
    main()
