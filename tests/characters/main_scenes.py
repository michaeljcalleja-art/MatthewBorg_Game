"""Loopback-only paired in-game captures. Requires Chromium, Playwright and Pillow."""
from pathlib import Path
import sys,argparse
sys.path.insert(0,str(Path.cwd()/"tests/graphics"))
import capture
cli=argparse.ArgumentParser()
cli.add_argument("stage",choices=["before","after"])
cli.add_argument("--dist",type=Path)
cli.add_argument("--view",choices=["desktop","phone"])
cli.add_argument("--only",nargs="+")
cli.add_argument("--resume",action='store_true')
args=cli.parse_args()
if args.dist:capture.dist=args.dist.resolve()
# Exercises the same production draw routines and the same frozen inputs in both builds.
extra={
 'lap':('wide',0,'Object.assign(g,{lookPitch:-67,yaw:Math.PI,awayView:false}); capture.render()'),
 'lap-away':('wide',0,'Object.assign(g,{lookPitch:-67,yaw:Math.PI,awayView:true}); capture.render()'),
 'victor':('bench',0,'g.venue=venue=1;capture.render()'),
 'bench-reply':('nicky',0,'g.answered=true;capture.render()'),
 'walk':('touchline',0,'draw(g,.016,1.3,1.0)'),
 'run':('touchline',0,'g.route={};draw(g,.016,3.8,1.0)'),
 'coach-reverse':('coach',39,''),'contact':('trip',-61,''),'whistle-start':('whistle',-34,''),
 'room':('office',0,'Hearing.freeze(.96,"room")'),'report':('office',0,'Hearing.freeze(.96,"file")'),
 'grounds':('title',0,'choose()'),'help':('title',0,'$("help").click()'),
}
for clip in ['clap','rant']:
 for where,name in [('bench','bench'),('standing','touchline')]:
  extra[where+'-'+clip]=(name,0,'Object.assign(g,{action:"'+clip+'",cool:1.6});capture.render()')
names=args.only or (capture.scenes+list(extra))
http=capture.server()
errors=[]
with capture.sync_playwright() as pw:
 b=capture.browser(pw)
 for view,w,h,dpr,tier in [('phone',390,844,3,'medium'),('desktop',1920,1080,1,'high')]:
    if args.view and args.view!=view:continue
    dest=Path('docs/characters/main')/args.stage/view
    dest.mkdir(parents=True,exist_ok=True)
    p=b.new_page(viewport=dict(width=w,height=h),is_mobile=dpr>1,has_touch=dpr>1,device_scale_factor=dpr)
    p.set_default_timeout(120000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    paths=[]
    ready=False
    for name in names:
        key,frame,action=extra.get(name,(name,0,''))
        path=dest/(name+'.jpg')
        paths.append(path)
        if args.resume and path.is_file():continue
        print(view,name,flush=True)
        if not ready:
            p.goto(f'http://127.0.0.1:{http.server_port}/harness.html?scene={key}&frame={frame}&tier={tier}&preset=golden')
            p.wait_for_function('capture.ready',polling=100)
            ready=True
        else:
            p.evaluate('''async ([name,frame])=>{
                capture.frame=frame; capture.scene=name;
                document.querySelector("#shade").hidden=true;
                await setup(name);
            }''',[key,frame])
        if action:p.evaluate('async ()=>{'+action+';await loadImages();await nextPaint();await nextPaint()}')
        assert not errors,errors
        p.screenshot(path=path,type='jpeg',quality=93,animations="disabled")
        assert not errors,errors
    p.close()
    if not args.only:capture.sheet(paths,dest.parent/(view+'.jpg'),6)
 b.close()
http.shutdown()
