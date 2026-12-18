"""Measure complete office frames. Read one pixel for GPU completion."""
import sys,json,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'graphics'))
import capture
if len(sys.argv)>1:capture.dist=Path(sys.argv[1]).resolve()
http=capture.server()
with capture.sync_playwright() as pw:
 b=capture.browser(pw)
 print(b.version,flush=True)
 for tier in ['low','medium','high','ultra']:
    p=b.new_page(viewport=dict(width=1920,height=1080))
    p.on('pageerror',lambda e: print(e,flush=True))
    p.goto(f'http://127.0.0.1:{http.server_port}/harness.html?scene=office&frame=0&tier={tier}&preset=golden')
    p.wait_for_function('capture.ready',timeout=90000,polling=100)
    result=p.evaluate("""async ()=>{
      const cv=document.querySelector('#hearingCanvas'),gl=cv.getContext('webgl2');
      if(!gl)throw Error('WebGL unavailable');
      const pixel=new Uint8Array(4),frame=[];
      const draw=gl.drawElements.bind(gl);
      let submitted=0;
      gl.drawElements=(...args)=>{submitted++;return draw(...args)};
      for(let i=0;i<7;i++){
        await nextPaint();
        submitted=0;
        const start=performance.now();
        Hearing.freeze(.4+.133*i,'fixed');
        for(let retry=0;!submitted&&retry<60;retry++){
          await nextPaint();
          Hearing.freeze(.4+.133*i,'fixed');
        }
        if(!submitted)throw Error('Frame missed');
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if(i>1)frame.push(performance.now()-start);
      }
      return [cv.width,cv.height,frame.map(Math.round),Math.round(10000*frame.length/frame.reduce((a,b)=>a+b))/10]
    }""")
    print(tier,result,flush=True)
    p.close()
 b.close()
http.shutdown()
