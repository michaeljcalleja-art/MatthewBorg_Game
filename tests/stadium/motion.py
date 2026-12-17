"""Time a short changing-view sequence in the same page as the scene driver."""
from pathlib import Path
import sys,json
from render import server,browser,sync_playwright
import capture
def spin(b,url):
    p=b.new_page(viewport=dict(width=1280,height=720))
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(url+'harness.html?scene=wide&tier=high&camera=fixed')
    p.wait_for_function('capture.ready',polling=40,timeout=40000)
    result=p.evaluate("""async()=>{
        const sample=[];
        g.auto=true;
        for(let i=0;i<14;i++){
            await nextPaint();
            const start=performance.now();
            g.yaw+=.028;
            capture.render(1/30);
            // Flush the match canvas once per sample to include the GL to
            // canvas transfer. This is a conservative readback stress test.
            document.querySelector('#pitch').getContext('2d').getImageData(0,0,1,1);
            if(i>=2)sample.push(performance.now()-start);
        }
        return {ms:sample.map(t=>+t.toFixed(2)),mean:sample.reduce((a,b)=>a+b,0)/sample.length};
    }""")
    assert not errors,errors
    p.close()
    return result
if __name__=='__main__':
    results={}
    with sync_playwright() as pw:
        b=browser(pw)
        for name,path in zip(['before','after'],sys.argv[1:3]):
            capture.dist=Path(path).resolve()
            service=server()
            results[name]=spin(b,f'http://127.0.0.1:{service.server_port}/')
            service.shutdown()
            print(name,results[name],flush=True)
        b.close()
    Path(sys.argv[3]).write_text(json.dumps(results,indent=2)+'\n')
