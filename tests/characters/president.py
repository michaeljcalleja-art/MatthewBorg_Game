"""Loopback-only render review. Run from the repository root."""
import sys,json,argparse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'graphics'))
import capture
root=Path('docs/characters/president')
cli=argparse.ArgumentParser()
cli.add_argument('stage', choices=['before','after'])
cli.add_argument('--dist',type=Path)
cli.add_argument('--dump',type=Path)
args=cli.parse_args()
if args.dist:capture.dist=args.dist.resolve()
if args.stage == 'after':
    from PIL import Image
    atlas = capture.dist / 'cast'
    with Image.open(atlas / 'president-relief.webp') as relief:
        assert relief.size == (2048, 2048)
    with Image.open(atlas / 'president.webp') as face:
        assert face.size == (2048, 2048)
        # Both sides of the neck cross an old black gutter when turning.
        for x in (488, 1560):
            red = face.crop((x-8,1159,x+9,1183)).getchannel("R")
            assert red.getextrema()[0] > 115, f"Empty neck UVs at {x}"
dest=root/args.stage
dest.mkdir(parents=True,exist_ok=True)
http=capture.server()
with capture.sync_playwright() as pw:
 b=capture.browser(pw)
 for name,w,h,dpr,tier in [('desktop',1920,1080,1,'high'),('phone',390,844,3,'medium')]:
    p=b.new_page(viewport=dict(width=w,height=h),is_mobile=dpr>1,has_touch=dpr>1,device_scale_factor=dpr)
    errors=[]
    p.on('pageerror',lambda e: (print(str(e),flush=True),errors.append(str(e))))
    p.on('console',lambda m: errors.append(m.text) if m.type in ('warning','error') and 'GPU stall due to ReadPixels' not in m.text else None)
    p.goto(f'http://127.0.0.1:{http.server_port}/harness.html?scene=office&frame=0&tier={tier}&preset=golden')
    p.wait_for_function('capture.ready',timeout=90000,polling=100)
    print(name,p.evaluate("""()=>{let c=document.querySelector('#hearingCanvas');return [c.clientWidth,c.clientHeight,c.width,c.height,c.dataset.backend]}"""),flush=True)
    p.screenshot(path=dest/(name+'.png'))
    if args.dump and dpr==1:
        args.dump.write_text(json.dumps(p.evaluate("""()=>{let {polo,info}=Cast.officeRig();return [Array.from(polo.vertices),Array.from(polo.indices),info.count]}""")))
    assert not errors,errors
    p.close()
 b.close()
http.shutdown()
