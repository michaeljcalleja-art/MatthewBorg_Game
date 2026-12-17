"""Local production-rig turntable, portrait, speech and expression review."""
import sys,base64,io
from PIL import Image,ImageDraw,ImageFont
errors=[]
from pathlib import Path
sys.path.insert(0,str(Path.cwd()/'tests/graphics'))
import capture
def open_studio(b,url,size=800,tier="high"):
    p=b.new_page(viewport={"width":size,"height":size})
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    p.route('**/studio',lambda route:route.fulfill(content_type='text/html',body='<button id="pictures"></button><button id="start"></button><canvas id="portrait"></canvas>'))
    p.goto(url+'studio')
    src=next(capture.dist.glob('match-*.js')).read_text().split('// The match can stay paused')[0]
    p.add_script_tag(content=src)
    print(p.evaluate('''async ([size,tier])=>{
     Look.cfg.tier=tier; Look.setup(); await Cast.prepare();
     const rig=Cast.officeRig(), j=officeCharacter(rig,true), shirts=officeClothes(rig);
     const pic=async url=>{let im=new Image();im.src=url;await im.decode();return im};
     let face=await pic("cast/president.webp");
     let cv=document.getElementById("portrait");cv.width=cv.height=size;
     let bg=officeMesh();bg.box(0,1,-3.9,14,9,.02,0xdf9362);bg.box(0,1,3.8,14,9,.02,0xdf9362); for(let side of [-1,1])bg.box(side*4,1,0,.02,9,10,0xdf9362);
     let tex=[face,shirts.black,shirts.face,shirts.blue,shirts.black,await pic("cast/president-relief.webp")];
     let gpu=officeGPU(cv,[{...bg.pack(),startOfCasters:bg.indices.length},j],tex);

     window.shoot=({angle=0,close=false,t=.0,expression='neutral',shape='rest',open})=>{
       j.animate(t,t,0,false,0,{expression,shape,open,portrait:true});
       let f=close?[0,1.29,-.71]:[0,1.126,-.70], d=close?1.52:2.86;
       const a=angle*Math.PI/180, eye=[d*Math.sin(a),f[1]+(close?0:.1),f[2]+d*Math.cos(a)];
       const matrix=OfficeMath.view(eye,f,close?14.8:16.1,1);
       gpu.render({matrix,eye}); gpu.backlog(); return cv.toDataURL()
     }
     return j.data.length/12
    }''',[size,tier]))
    return p
def shot(p,**opts):
    data=p.evaluate('opts=>shoot(opts)',opts)
    return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')

def sheet(frames,cols,title,path):
    dark='#0d192b'
    w=frames[0][1].width
    h=w+37
    span=cols*(w+6)+10
    height=72+h*((len(frames)+cols-1)//cols)
    canvas=Image.new("RGB",(span,height),dark)
    draw=ImageDraw.Draw(canvas)
    font=ImageFont.truetype('DejaVuSans-Bold.ttf',22)
    draw.text((10,20),title,font=font,fill='#ff9140')
    font=ImageFont.truetype('DejaVuSans.ttf',16)
    for i,(name,frame) in enumerate(frames):
        x,y=(i%cols)*(w+6)+8,64+i//cols*h
        canvas.paste(frame,(x,y))
        draw.text((x+4,y+w+6),name,font=font,fill='white')
    canvas.save(path,quality=95,subsampling=0)
    print(path,flush=True)

if __name__=='__main__':
    dest=Path('docs/characters/president/after')
    dest.mkdir(parents=True,exist_ok=True)
    http=capture.server()
    url=f'http://127.0.0.1:{http.server_port}/'
    with capture.sync_playwright() as pw:
        b=capture.browser(pw)
        p=open_studio(b,url,800)
        shot(p).save(dest/'portrait.png')
        shot(p,close=True).save(dest/'head.png')
        p.close()
        p=open_studio(b,url,448)
        angles=range(0,360,45)
        sheet([(str(a)+'°',shot(p,angle=a,close=True)) for a in angles],4,
              '01    Head turntable    /    45° camera steps',dest/'turntable.jpg')
        moods=['neutral','stern','angry','exasperated','amused']
        shapes=['rest','closed','open','wide','round','pursed','teeth','dental']
        sheet([(m.title(),shot(p,expression=m,close=True)) for m in moods],5,
              '02    Expressions    /    Full strength',dest/'expressions.jpg')
        sheet([(s.title(),shot(p,shape=s,close=True)) for s in shapes],4,
              '03    Speech    /    Natural opening',dest/'speech.jpg')
        sheet([(s.title(),shot(p,shape=s,open=1,close=True)) for s in shapes],4,
              '04    Speech    /    Jaw held fully open',dest/'jaw.jpg')
        p.close()
        p=open_studio(b,url,240)
        sheet([(m.title()+'  ·  '+s,shot(p,shape=s,expression=m,open=1,close=True))
               for m in moods for s in shapes],8,
              '05    Expressions × speech    /    Jaw held fully open',dest/'combined.jpg')
        b.close()
    http.shutdown()
    assert not errors,errors
