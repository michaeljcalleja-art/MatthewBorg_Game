"""Matthew studio. Uses the locally built game and the production rig and WebGL shaders.

Run from the project root. --portraits makes the two comparison crops. --one A
or --one B is for fast fitting iterations. Without flags it draws every sheet.
No reference photos are opened or transmitted.
"""
import argparse
import base64
import io
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path.cwd() / 'tests/graphics'))
import capture

# The small setup page has no UI, so the game need not play through a match to
# inspect a particular pose. Use the existing standing clip in place of the
# hearing's seated one. Rotate the finished pose around its vertical axis so the
# same side is front-lit throughout the orbit. No camera-specific model edits.
SETUP = r"""async (tier) => {
  Look.cfg.tier = tier;
  Look.setup();
  Look.cfg.motion = false;
  await Cast.prepare();
  const cv = document.getElementById("portrait");
  const rig = Cast.officeRig(), shirts = officeClothes(rig);
  const photo = async url => {
    const im = new Image();
    im.src = url;
    await im.decode();
    return im;
  };
  // Keep the framebuffer transparent in the studio. These are the game's
  // meshes, materials and shaders. Only the empty background is suppressed.
  const gl=cv.getContext('webgl2', {alpha:true, depth:true, antialias:true,
                                     premultipliedAlpha:true});
  if (!gl) throw Error("The portrait studio needs WebGL 2");
  const clear=gl.clearColor.bind(gl);
  gl.clearColor=()=>clear(0,0,0,0);
  const tex = [await photo("cast/president.webp"), shirts.black, shirts.face,
               shirts.blue, shirts.black, await photo("cast/president-relief.webp")];
  if (shirts.relief) tex.push(shirts.relief);
  const bg = {...officeMesh().pack(), startOfCasters:0};
  const page = document.createElement('canvas');
  const brush = page.getContext('2d');
  function finish(view) {
    if (view === 'cover') return cv.toDataURL();
    page.width = cv.width;
    page.height = cv.height;
    const colors = view === 'A' ?
      [[0,'#a9ddf3'],[.306,'#a3d8f3'],[.348,'#ddd2bd'],[.426,'#afa28f'],[.49,'#7eb3d6'],[1,'#629dc4']] :
      view === 'B' ? [[0,'#805e47'],[.38,'#a48266'],[1,'#37261f']] :
      [[0,'#3f5069'],[.46,'#8193a6'],[1,'#33455b']];
    const g = brush.createLinearGradient(0,0,0,cv.height);
    for(const [at,color] of colors) g.addColorStop(at,color);
    brush.fillStyle = g;
    brush.fillRect(0,0,cv.width,cv.height);
    brush.drawImage(cv,0,0);
    return page.toDataURL();
  }
  let gpu, actor, oldGlasses;
  window.shoot = ({angle=0, view="head", width=512, height=width, t=3,
                    glasses=view!=="B", expression="warm", shape, open}) => {
    if (cv.width !== width || cv.height !== height) {
      cv.width=width; cv.height=height;
    }
    if (!gpu || oldGlasses !== glasses) {
      if (gpu) gpu.destroy();
      const model = Cast.officeRig(glasses);
      const clips = {...model.info.clips};
      clips.sit = clips.shrug = clips.nervous = view === "cover" ? clips.clap : clips.idle;
      // For the cover only, turn the original clapping clip's head toward
      // the title, around its neck joint. All head-space bones, including
      // eyeballs and the lower jaw, share the same rigid adjustment.
      const motion=view === "cover" ? model.motion.slice() : model.motion;
      if (view === "cover") {
        const [start,count] = clips.clap;
        const yaw = -.53, roll = .155;
        for (let frame=0; frame<count; ++frame) {
          const base = start + frame*model.info.count*12;
          const pivot = [0,4,8].map(row=>{
            const i=base+5*12+row;
            return 1.575*motion[i+2]+motion[i+3];
          });
          for (let bone=5; bone<34; ++bone) for (let q=0; q<4; ++q) {
            const j=base+bone*12+q;
            const [px,py,pz]=q===3 ? pivot : [0,0,0];
            const x=motion[j]-px, y=motion[j+4]-py, z=motion[j+8]-pz;
            const dx=x*Math.cos(yaw)-y*Math.sin(yaw);
            motion[j] = px+dx*Math.cos(roll)+z*Math.sin(roll);
            motion[j+4] = py+x*Math.sin(yaw)+y*Math.cos(yaw);
            motion[j+8] = pz-dx*Math.sin(roll)+z*Math.cos(roll);
          }
        }
      }
      actor = officeCharacter({...model, motion, info:{...model.info, clips}}, false);
      if (!glasses && typeof mainPerformance !== "function") {
        const bare=[];
        for (let k=0;k<actor.indices.length;k+=3) {
          const material=actor.data[actor.indices[k]*12+8];
          if (![7,14,15].includes(material)) bare.push(...actor.indices.subarray(k,k+3));
        }
        actor.indices = new Uint32Array(bare);
      }
      gpu = officeGPU(cv,[bg,actor],tex);
      if (!gpu) throw Error("The portrait studio needs WebGL 2");
      oldGlasses = glasses;
    }
    if (typeof mainPerformance !== "function") expression = "neutral";
    actor.animate(t,t,0,true,0,{expression,shape,open,portrait:true,target:view==="cover"?-.75:0});
    const v = actor.data;
    for (let k=0; k<v.length; k+=12) {
      v[k] = -v[k];
      v[k+2] = .821-v[k+2];
      v[k+3] = -v[k+3];
      v[k+5] = -v[k+5];
    }
    // A uses an eye-level 85 mm portrait lens. B approximates the shorter
    // selfie distance and raised camera. Offset each sensor without scaling
    // either axis, to reproduce the asymmetric placement in the references.
    const [y,z,d,mm,rise,sx,sy] = {
      A: [1.681,.145,2.715,85,0,-.18,.493],
      B: [1.681,.145,.846,39,8,.164,.538],
      head: [1.674,.066,1.34,85,0,0,0],
      body: [.9,.02,6.99,85,0,0,0],
      cover: [1.435,.11,3.012,85,0,0,0],
    }[view];
    const a=angle*Math.PI/180, b=rise*Math.PI/180;
    const eye=[d*Math.sin(a)*Math.cos(b), y+d*Math.sin(b), z+d*Math.cos(a)*Math.cos(b)];
    const matrix = OfficeMath.view(eye,[0,y,z],360/Math.PI*Math.atan(12/mm),width/height,sy);
    for(let i=0; i<16; i+=4) matrix[i]+=sx*matrix[i+3];
    gpu.render({matrix,eye});
    return finish(view);
  };
  return {face: shirts.face.width, suit: shirts.blue.width, relief: shirts.relief?.width};
}"""


def sheet(frames, columns, title, path):
    width, height = frames[0][1].size
    rows = (len(frames) + columns - 1) // columns
    canvas = Image.new("RGB", (columns * (width + 6) + 10, 72 + rows * (height + 37)), "#0d192b")
    draw = ImageDraw.Draw(canvas)
    heading = ImageFont.truetype("DejaVuSans-Bold.ttf", 22)
    label = ImageFont.truetype("DejaVuSans.ttf", 16)
    draw.text((10,20), title, font=heading, fill="#ff9140")
    for i, (name, image) in enumerate(frames):
        x = i % columns * (width + 6) + 8
        y = 64 + (i // columns) * (height + 37)
        canvas.paste(image, (x, y))
        draw.text((x+4, y+height+6), name, font=label, fill="white")
    canvas.save(path, quality=95, subsampling=0)
    print(path, flush=True)


def render(p, args):
    def shot(**opts):
        data = p.evaluate("opts => shoot(opts)", opts)
        mode = "RGBA" if opts.get("view") == "cover" else "RGB"
        return Image.open(io.BytesIO(base64.b64decode(data.split(",")[1]))).convert(mode)

    dest = args.out
    dest.mkdir(parents=True, exist_ok=True)
    if args.cover:
        path = dest / "cover.png"
        shot(view="cover", width=args.width or 1500, angle=args.angle,
             t=(args.frame-12)/23).save(path)
        print(path, flush=True)
        return
    for view, width in [('A', 1280), ('B', 720)]:
        if args.one and args.one != view or args.sheets:
            continue
        path = dest / f'portrait-{view}.png'
        shot(view=view, width=args.width or width).save(path)
        print(path, flush=True)
    if args.one or args.portraits:
        return
    angles = range(0, 360, 45)
    moods = ['warm', 'neutral', 'protest', 'shout', 'sheepish', 'amused']
    shapes = ['rest', 'closed', 'open', 'wide', 'round', 'pursed', 'teeth', 'dental']
    shot(width=800).save(dest/'head.png')
    sheet([(f"{a}°", shot(angle=a, width=448)) for a in angles], 4,
          "01    Head turntable    /    45° camera steps", dest/'turntable.jpg')
    sheet([(f"{a}°", shot(angle=a, view='body', width=336, height=736)) for a in angles], 4,
          "02    Standing turntable    /    45° camera steps", dest/'body.jpg')
    sheet([(m.title(), shot(expression=m, width=448)) for m in moods], 3,
          "03    Expressions    /    Full strength", dest/'expressions.jpg')
    sheet([(s.title(), shot(shape=s, expression='neutral', width=448)) for s in shapes], 4,
          "04    Speech    /    Natural opening", dest/'speech.jpg')
    sheet([(s.title(), shot(shape=s, open=1, expression="neutral", width=448)) for s in shapes], 4,
          "05    Speech    /    Maximum opening stress test", dest/"open.jpg")
    sheet([(m.title()+'  ·  '+s, shot(shape=s, expression=m, width=240)) for m in moods for s in shapes], 8,
          "06    Expressions × speech    /    All combinations", dest/'combined.jpg')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path)
    parser.add_argument('--out', type=Path, default=Path('docs/characters/main/after'))
    what = parser.add_mutually_exclusive_group()
    what.add_argument('--one', choices=['A','B'])
    what.add_argument('--portraits', action='store_true')
    what.add_argument('--sheets', action='store_true')
    what.add_argument('--all', action='store_true')
    what.add_argument('--cover', action='store_true')
    parser.add_argument('--frame', type=int, default=20)
    parser.add_argument('--angle', type=float, default=-16)
    parser.add_argument('--width', type=int, help="Override the portrait resolution for quick comparisons")
    parser.add_argument('--tier', default='high')
    args = parser.parse_args()
    if args.dist:
        capture.dist = args.dist.resolve()
    errors = []
    http = capture.server()
    url = f'http://127.0.0.1:{http.server_port}/studio'
    try:
        with capture.sync_playwright() as pw:
            browser = capture.browser(pw)
            p = browser.new_page(viewport={"width":800, "height":800})
            p.on('pageerror', lambda e: errors.append(str(e)))
            p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            p.route('**/studio', lambda r: r.fulfill(
                content_type='text/html', body='<button id="pictures"></button><button id="start"></button><canvas id="portrait"></canvas>'))
            p.goto(url)
            script = next(capture.dist.glob('match-*.js')).read_text().split('// The match can stay paused')[0]
            p.add_script_tag(content=script)
            print(p.evaluate(SETUP, args.tier), flush=True)
            render(p, args)
            browser.close()
    finally:
        http.shutdown()
    assert not errors, errors


if __name__ == '__main__':
    main()
