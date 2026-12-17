"""Longer front-bench comparison. Give the pose caches a full breathing cycle."""
from pathlib import Path
import sys,json
from render import server,browser,sync_playwright
import capture

def sample(b,url,tier):
    p=b.new_page(viewport=dict(width=1920,height=1080))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url+'harness.html?scene=bench&camera=fixed&preset=golden&frame=0&tier='+tier)
    p.wait_for_function('capture.ready',polling=50,timeout=40000)
    p.evaluate('capture.measure(12)')
    timing=p.evaluate('capture.measure(120)')
    assert not errors,errors
    p.close()
    return timing

if __name__=='__main__':
    results={}
    with sync_playwright() as pw:
        b=browser(pw)
        for tier in ['low','medium','high','ultra']:
            results[tier]={}
            for name,path in zip(['before','after'],sys.argv[1:3]):
                capture.dist=Path(path).resolve()
                service=server()
                row=results[tier][name]=sample(b,f'http://127.0.0.1:{service.server_port}/',tier)
                service.shutdown()
                print(tier,name,row['frameMs'],flush=True)
            Path(sys.argv[3]).write_text(json.dumps(results,indent=2)+'\n')
        b.close()
