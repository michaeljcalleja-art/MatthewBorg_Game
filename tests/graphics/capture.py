"""Loopback-only scene driver. Requires Playwright Python, Chromium, and Pillow."""
import argparse, functools, json, os, shutil, threading, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[2]
dist=root/'dist'
here=Path(__file__).parent
scenes="bench wide chat nicky liam squad solo touchline gantry orbit away east far west argument booking kick throw trip lecture whistle award card coach tunnel office reply verdict title menu pause seats map result".split()
benchmarks="bench orbit touchline trip".split()
class Server(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        path=urllib.parse.urlsplit(self.path).path
        if path=='/harness.html':
            source=(dist/'index.html').read_text().replace('<body>','<body><script>'+ (here/'harness.js').read_text()+'</script>')
            mime='text/html'
        elif path.startswith('/match-') and Path(path).name==path[1:] and path.endswith('.js'):
            source=(dist/path[1:]).read_text().replace('const print = jersey(', 'if(typeof capture!=="undefined"){capture.triangles+=tri.length/3;capture.pixels=pixels}const print = jersey(')
            mime='text/javascript'
        elif path=='/favicon.ico':self.send_response(204);self.end_headers();return
        else:return super().do_GET()
        data=source.encode()
        self.send_response(200);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
def server(port=0):
    http=ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Server,directory=str(dist)))
    threading.Thread(target=http.serve_forever,daemon=True).start()
    return http
def browser(p):
    return p.chromium.launch(headless=True,executable_path=shutil.which("chromium") or None,args=['--disable-dev-shm-usage','--disable-gpu'])
def sheet(paths,out,cols=5):
    w,h=252,142
    with Image.open(paths[0]) as source:
        if source.height>source.width:w,h=176,round(176*source.height/source.width)
    dst=Image.new("RGB",(cols*w,((len(paths)+cols-1)//cols)*(h+15)),'#131a24')
    draw=ImageDraw.Draw(dst)
    for i,path in enumerate(paths):
        x=i%cols*w;y=i//cols*(h+15)
        dst.paste(Image.open(path).convert('RGB').resize((w,h),Image.Resampling.LANCZOS),(x,y))
        draw.text((x+4,y+h),path.stem,fill="white")
    dst.save(out,quality=88)
def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('dest',nargs='?',default='before')
    cli.add_argument('--scenes',nargs='+',default=scenes)
    cli.add_argument('--serve',type=int)
    cli.add_argument('--bench',action='store_true')
    cli.add_argument('--bench-only',action='store_true')
    cli.add_argument('--tier',default="high")
    cli.add_argument('--preset',default="golden")
    cli.add_argument('--camera',default='fixed')
    cli.add_argument('--tone',default="aces")
    cli.add_argument('--frame',default=0,type=int)
    cli.add_argument('--width',default=1920,type=int)
    cli.add_argument('--height',default=1080,type=int)
    a=cli.parse_args();http=server(a.serve or 0);url=f'http://127.0.0.1:{http.server_port}/harness.html'
    if a.serve:
        print(url+'?scene=wide&tier=high&frame=20&preset=golden',flush=True)
        threading.Event().wait()
    out=root/'docs/graphics'/a.dest;out.mkdir(parents=True,exist_ok=True)
    errors=[]
    with sync_playwright() as p:
        b=browser(p)
        page=b.new_page(viewport={'width':a.width,'height':a.height},device_scale_factor=1)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type in ('error','warning') and 'GPU stall due to ReadPixels' not in e.text else None)
        paths=[]
        def open_scene(name,tier):
            page.goto(url+'?'+urllib.parse.urlencode(dict(scene=name,camera=a.camera,tier=tier,frame=a.frame,preset=a.preset,tone=a.tone)))
            try:page.wait_for_function("capture.ready",timeout=15000,polling=50)
            except Exception:print(errors);raise
            if errors:raise RuntimeError(errors)
        if not a.bench_only:
            for scene in a.scenes:
                open_scene(scene,a.tier)
                path=out/(scene+'.jpg')
                page.screenshot(path=path,type='jpeg',quality=86,animations='disabled')
                paths.append(path);print(scene,end=' ',flush=True)
            sheet(paths,out/'contact.jpg')
        if a.bench or a.bench_only:
            results={'version':b.version,'size':[a.width,a.height],"bytes":sum(f.stat().st_size for f in dist.rglob('*') if f.is_file()),'tiers':{}}
            for tier in ['low','medium','high','ultra']:
                data={}
                for scene in benchmarks:
                    open_scene(scene,tier)
                    data[scene]=page.evaluate("capture.measure(24)")
                    data[scene]['payload']=page.evaluate("performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.encodedBodySize,performance.getEntriesByType('navigation')[0].encodedBodySize)")
                    stats=page.evaluate("capture.venueRender||null")
                    if stats:
                        data[scene]['lastBuildGlDraws']=stats['lastDraws']
                        data[scene]['lastBuildTriangles']=stats['lastTriangles']
                        data[scene]['stadiumBuilds']=stats['frames']
                    print(tier,scene,data[scene]['fps'],flush=True)
                results['tiers'][tier]=data
                (out/'metrics.json').write_text(json.dumps(results,indent=2)+'\n')
        b.close()
    http.shutdown()
    if errors:raise RuntimeError(errors)
if __name__=='__main__':main()
