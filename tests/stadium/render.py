"""Reproducible cameras for Ta' Qali. Run from the repository root."""
import sys,json,math,base64,argparse,time
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'graphics'))
from capture import browser,server,sync_playwright,root
spec=json.loads((root/'stadiums/centenary.spec.json').read_text())
def run(dest,shots,scale=1):
    dest=Path(dest)
    dest.mkdir(parents=True,exist_ok=True)
    http=server()
    with sync_playwright() as pw:
        b=browser(pw)
        page=b.new_page()
        page.on('pageerror',lambda e:print('ERROR',str(e)[:350],flush=True))
        page.on('console',lambda e:print(e.text[:260]) if e.type in ('error','warning') and 'GPU stall due to ReadPixels' not in e.text else None)
        page.goto(f'http://127.0.0.1:{http.server_port}/')
        page.add_script_tag(path=str(here/'studio.js'))
        page.evaluate('prepareVenue()')
        for name,camera in shots.items():
            args=dict(camera)
            for i in ('width','height'):args[i]=int(args[i]*scale)
            start=time.time()
            data,stats=page.evaluate('args=>studioFrame(args)',args)
            path=dest/(str(name)+('.png' if args.get('png') else '.jpg'))
            path.write_bytes(base64.b64decode(data))
            print(path.name,stats,round(time.time()-start,2),flush=True)
        b.close()
    http.shutdown()
def photos():
    return {k:dict(eye=eye,target=at,fov=f,width=w,height=h,weather=condition,corner=k=='5') for k,(eye,at,f,w,h,condition) in spec['photos'].items()}
if __name__=='__main__':
    cl=argparse.ArgumentParser()
    cl.add_argument('dest')
    cl.add_argument('--scale',type=float,default=1.)
    opt=cl.parse_args()
    run(opt.dest,photos(),opt.scale)
