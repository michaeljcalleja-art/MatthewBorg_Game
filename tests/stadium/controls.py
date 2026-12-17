"""Check the actual event handlers in Chromium with a deterministic simulation clock."""
from render import browser,server,sync_playwright
def check(b,url,w,h):
    mobile=w<1000
    p=b.new_page(viewport=dict(width=w,height=h),has_touch=mobile,is_mobile=mobile)
    issues=[]
    p.on('pageerror',lambda e:issues.append(str(e)))
    p.on('console',lambda m:issues.append(m.text) if m.type in ('warning','error') and 'GPU stall due to ReadPixels' not in m.text else None)
    p.goto(url+'harness.html?scene=bench&tier='+('low' if mobile else 'high'))
    p.wait_for_function('capture.ready',polling=50,timeout=30000)
    def press(id):
        button=p.locator('#'+id)
        if mobile:button.tap()
        else:button.click()
    press("orbit")
    p.evaluate('updateView(.1);capture.render()')
    assert p.evaluate('g.auto&&g.view&&g.seatFov===60&&g.yaw>Math.PI&&capture.venueRender.draws>0')
    press("otherBench")
    assert p.evaluate('g.awayView&&!g.auto&&g.seatIndex===1&&g.sitting')
    def drag(points):
        if mobile:
            cdp=p.context.new_cdp_session(p)
            for j,coords in enumerate(points):
                cdp.send("Input.dispatchTouchEvent",dict(type='touchMove' if j else 'touchStart',touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(coords)]))
            cdp.send("Input.dispatchTouchEvent",dict(type="touchEnd",touchPoints=[]))
            cdp.detach()
        else:
            p.mouse.move(*points[0][0]);p.mouse.down()
            for pt in points[1:]:p.mouse.move(*pt[0])
            p.mouse.up()
        p.evaluate('for(let i=0;i<48;i++) updateView(1/30)')
    drag([[(w*.37,h*.52)],[(w*.65,h*.39)]])
    assert p.evaluate('g.yaw>3.8&&g.lookPitch>5&&orbitPointer===null'),p.evaluate('[g.yaw,g.lookPitch]')
    if mobile:
        drag([[(w*.43,h*.44),(w*.57,h*.44)],[(w*.32,h*.44),(w*.68,h*.44)]])
    else:
        p.mouse.wheel(0,-300)
        p.wait_for_timeout(70)
        p.evaluate('updateView(.3)')
    assert p.evaluate('g.seatFov>=27&&g.seatFov<58'),p.evaluate('g.seatFov')
    p.evaluate('capture.render()')
    assert p.evaluate('capture.venueRender.draws>0')
    if p.locator('#motion').is_visible():
        press('motion')
        p.wait_for_function('!!motionListener',polling=25)
        p.evaluate("""()=>{
           for(const v of [90,65]){
             window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:10,beta:v,gamma:1}));
             updateView(.23)
           }
        }""")
        assert p.evaluate('!!motionListener&&g.lookPitch<sensorStart.pitch-15'),p.evaluate('[g.lookPitch,sensorStart,!!motionListener]')
    press('compass')
    p.evaluate('updateView(.1); capture.render()')
    assert p.evaluate('g.endSeat&&g.lookPitch===17&&!motionListener')
    press("orbit")
    assert p.evaluate('!g.view&&!g.awayView&&g.lookPitch===0&&g.seatFov===60&&!motionListener')
    p.evaluate('g.venue=1;enableView();updateView(.1)')
    assert not p.locator('#otherBench').is_visible()
    assert not issues,issues
    print(w,h,'two benches, drag, zoom, reset and venue isolation passed',flush=True)
    p.close()
if __name__=='__main__':
    service=server()
    with sync_playwright() as pw:
        b=browser(pw)
        for width,height in [(390,844),(844,390),(1440,900)]:
            check(b,f'http://127.0.0.1:{service.server_port}/',width,height)
        b.close()
    service.shutdown()
