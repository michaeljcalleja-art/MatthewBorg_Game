"""Measure the 85 mm match lens and backing store on the real pitch canvas."""
import argparse
import json
from pathlib import Path
from capture import browser, server, sync_playwright


# Test-only instrumentation. Send a sphere's tangent contour through the same
# projection and canvas transform as the live posed actor. The sphere centre is
# on the actor optical axis. Its silhouette lies at z = r² / camera distance.
INSPECT = r"""
document.addEventListener("DOMContentLoaded", () => {
  const draw = Cast.draw, project = projectPortrait;
  Cast.draw = function(ctx, x, y, k, id, clip, t, a, kit, shot, ...args) {
    if (ctx.canvas.id !== "pitch" || id !== 1 || typeof shot !== "string")
      return [x, y]; // Isolate Matt, avoid drawing the entire stadium cast.
    let result;
    projectPortrait = (xyz, ox, oy, scale, d) => {
      project(xyz, ox, oy, scale, d);
      const points = [], r = .127, z = r * r / d;
      const tangent = Math.sqrt(r * r - z * z);
      for (let i=0; i<256; i++){
        const angle=i*Math.PI/128;
        points.push(ox + scale*tangent*Math.cos(angle),
                    oy + scale*(tangent*Math.sin(angle)-matchLens.eye), z*scale);
      }
      project(points, ox, oy, scale, d);
      // Include results from the rendered mesh, checking the same alignment
      // before and after orientation changes for the hero LOD.
      const posed = [];
      for(let j=0; j<xyz.length; j+=33)
        posed.push((xyz[j]-ox)/scale, (xyz[j+1]-oy)/scale);
      result = {points, d, scale, ox, oy, posed};
    };
    let hand;
    try {
      hand=draw(ctx, x, y, k, id, clip, t, a, kit, shot, ...args);
    } finally { projectPortrait=project; }
    if (!result) return hand; // Cached pose. Each measured shot uses a new serial.
    const {points, d, scale, ox, oy, posed}=result, cv=ctx.canvas;
    const css = cv.getBoundingClientRect();
    const transform=ctx.getTransform();
    ctx.save();
    ctx.fillStyle="#000";
    ctx.fillRect(0,0,css.width,css.height);
    ctx.fillStyle="#fff";
    ctx.beginPath();
    for(let i=0;i<points.length;i+=3)
      ctx.lineTo(x + k*(points[i]-ox)/scale, y + k*(points[i+1]-oy)/scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const w=cv.width, h=cv.height, px=ctx.getImageData(0,0,w,h).data;
    let left=w,right=-1,top=h,bottom=-1;
    for(let i=0;i<px.length;i+=4) if (px[i]>127){
      const X=(i>>2)%w,Y=((i>>2)/w)|0;
      left=Math.min(left,X);right=Math.max(right,X);
      top=Math.min(top,Y);bottom=Math.max(bottom,Y);
    }
    const sw=right-left+1,sh=bottom-top+1;
    window.observation = {
      shot, posed, css: [css.width, css.height], backing: [w,h],
      diameterCSS:[(points[0]-points[384])*k/scale,(points[193]-points[577])*k/scale],
      sphere:[sw,sh], diameter: (2*.127*k*d/Math.sqrt(d*d-.127**2))*w/css.width,
      distance:d, focal:d*24/matchLens.span[shot],
      aspectError:Math.abs(transform.a*css.width/w/(transform.d*css.height/h)-1)
    };
    return hand;
  };
});
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    http = server()
    url = f"http://127.0.0.1:{http.server_port}/harness.html?scene=bench&tier=medium&venue=1"
    report, errors, reference = [], [], {}
    with sync_playwright() as pw:
        client = browser(pw)
        for dpr, sizes in [(1, [(1920,1080)]), (3, [(390,844), (844,390), (390,844)])]:
            page = client.new_page(viewport=dict(width=sizes[0][0],height=sizes[0][1]),
                                   device_scale_factor=dpr, is_mobile=dpr>1, has_touch=dpr>1)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
            page.add_init_script(INSPECT)
            page.goto(url)
            page.wait_for_function("capture.ready",polling=80,timeout=90000)
            for i, (w,h) in enumerate(sizes):
                if i:
                    page.set_viewport_size(dict(width=w,height=h))
                    page.evaluate("async () => {await nextPaint(); await nextPaint()}")
                for shot in ["bench","portrait","dialogue","coach"]:
                    result = page.evaluate("""shot => {
                        Look.setup();
                        window.observation=null;
                        g.sitting = shot === "bench" || shot === "portrait";
                        g.chat = shot === "portrait" ? 23 : shot === "dialogue" ? 5 : null;
                        g.scene = shot === "coach" ? {id:"exit", t:3.88} : null;
                        capture.render();
                        return window.observation;
                    }""",shot)
                    assert result and result["shot"] == shot, result and result["shot"]
                    assert result["css"] == [w,h], result["css"]
                    assert result["backing"] == [w*dpr,h*dpr], result["backing"]
                    x,y=result["sphere"]
                    assert min(x,y)>30 and abs(x-y)<=1 and abs(x-result["diameter"])<=1.1,(x,y)
                    dx,dy=result["diameterCSS"]
                    assert abs(dx-dy)<1e-6 and abs(dx*dpr-result["diameter"])<1e-6,(dx,dy)
                    assert result["aspectError"] < 1e-6
                    assert abs(result["focal"]-85)<.01
                    pose=result.pop("posed")
                    ref=reference.setdefault(shot,pose)
                    assert len(ref)==len(pose) and len(pose)>300, (len(ref),len(pose))
                    drift=max(abs(a-b) for a,b in zip(pose,ref))
                    assert drift < 1e-5, drift
                    result.update(dpr=dpr, maxPoseDriftMetres=drift)
                    print(w,h,shot,"sphere",x,y,"drift",drift,flush=True)
                    report.append(result)
            page.close()
        client.close()
    http.shutdown()
    assert not errors, errors
    if args.out:
        args.out.write_text(json.dumps(report,indent=2)+"\n")


if __name__=="__main__":
    main()
