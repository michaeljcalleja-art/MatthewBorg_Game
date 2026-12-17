"""End-to-end controls on the unmodified game. Use a temporary web server."""
from capture import server,browser,sync_playwright
import sys

def inspect(b,url,width,height):
    mobile=width<1000
    p=b.new_page(viewport={"width":width,"height":height},has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
    errors=[]
    p.set_default_timeout(11000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda e:errors.append(e.text) if e.type in ['warning','error'] else None)
    def press(query):
        obj=p.locator(query).first
        if mobile:obj.tap()
        else:obj.click()
    try:
        p.goto(url)
        p.wait_for_function('document.querySelector("#start")?.textContent==="Kick off"')
        press('#pictures')
        p.locator('.looks select').nth(0).select_option("rain" if mobile else "afternoon")
        p.locator('.looks select').nth(1).select_option("low" if mobile else "high")
        press('#go')
        press('#start')
        press('button:has-text("Victor")' if mobile else '#go')
        p.wait_for_function('g?.t>0')
        if mobile:press('#talk')
        else:p.keyboard.press("t")
        assert p.locator('#speaker').inner_text().lower().startswith('nicky')
        press('#rude')
        press('#continue')
        if mobile:press('#sit')
        else:p.keyboard.press("e")
        p.wait_for_function('!g.sitting')
        press('#squad')
        assert p.locator('.portraits button').count()==54
        press('.portraits button:has-text("Liam")')
        assert 'liam' in p.locator('#speaker').inner_text().lower()
        press('#nice')
        press('#continue')
        press('#orbit')
        p.wait_for_function('g.view&&g.yaw>.02')
        press('#orbit')
        if mobile:
            box=p.locator('#joy').bounding_box()
            p.touchscreen.tap(box['x']+box['width']*.84,box['y']+box['height']*.5)
            cdp=p.context.new_cdp_session(p)
            def touch(kind,dx=0):
                cdp.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[] if kind=="touchEnd" else [{"x":box['x']+box['width']*(.5+dx),"y":box["y"]+box["height"]*.5}]})
            touch("touchStart")
            touch("touchMove",.38)
            p.wait_for_function("g.x>.12")
            touch("touchEnd")
            p.wait_for_function("jx===0")
        else:
            p.keyboard.down("d")
            p.wait_for_function("g.x>.12")
            p.keyboard.up("d")
        press('#pause')
        press('button:has-text("Graphics settings")')
        p.locator('.looks select').nth(0).select_option("night")
        press('#go')
        p.wait_for_function("active && Look.light.lamps")
        press('#squad')
        if not mobile: p.keyboard.press("Tab")
        last=p.locator('.portraits button').last
        last.scroll_into_view_if_needed()
        if mobile:last.tap()
        else:last.click()
        assert p.evaluate('g.chat')==53
        press('#nice')
        press('#continue')
        press('#mischief')
        press('button:has-text("Trip")')
        p.wait_for_function('g.scene?.id==="exit" && g.scene.cue===3',timeout=24000)
        assert 'liam' in p.locator('#stripTitle').inner_text().lower()
        p.wait_for_function('g.hearing',timeout=24000)
        assert not p.locator("#joy").is_visible() and not p.locator("#talk").is_visible()
        press('#sorry')
        press('#officeNext')
        press('#officeNext')
        p.wait_for_function('document.querySelector("#go")?.textContent==="Play again"')
        press('#go')
        p.wait_for_function("active&&g.sitting&&g.cards===0")
        assert not errors,errors
        print(width,height,"touch" if mobile else "keyboard","passed, from kick-off to replay",flush=True)
    except Exception:
        print(errors,p.url,p.locator('body').inner_text()[:440],flush=True)
        raise
    finally:p.close()

if __name__=="__main__":
    service=server()
    url=sys.argv[1] if len(sys.argv)>1 else f"http://127.0.0.1:{service.server_port}/"
    with sync_playwright() as p:
        b=browser(p)
        for w,h in [(390,844),(1440,900),(844,390)]:inspect(b,url,w,h)
        b.close()
    service.shutdown()
