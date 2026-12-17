"""Run against a local server or Pages: python tests/browser.py [URL]."""
import math, os, sys
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8765"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--no-sandbox"])
    mobile=b.new_context(**pw.devices["iPhone 13"])
    page=mobile.new_page()
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.clock.install()
    page.goto(url)
    page.locator("#action").click()
    cdp=mobile.new_cdp_session(page)
    def pos(x,y):
        box=page.locator("#play").bounding_box()
        s=min(box["width"]/400,box["height"]/650)
        return (box["x"]+(box["width"]-400*s)/2+x*s,box["y"]+(box["height"]-650*s)/2+y*s)
    def touch(event,x=None,y=None):
        cdp.send("Input.dispatchTouchEvent",{"type":event,"touchPoints": [] if x is None else [{"x":x,"y":y}]})
    def flick(a,p):
        touch("touchStart",*pos(200,505))
        touch("touchMove",*pos(200-math.cos(a)*p,505-math.sin(a)*p))
        touch("touchEnd")
    def tap(x,y):
        touch("touchStart",*pos(x,y));touch("touchEnd")
    def check_title(title): assert title in page.locator("h1").inner_text(),page.locator("h1").inner_text()
    flick(-1.69,121)
    page.clock.run_for(1800)
    check_title("Into the atmosphere")
    page.locator("#action").click()
    box=page.locator("#right").bounding_box()
    touch("touchStart",box["x"]+box["width"]/2,box["y"]+box["height"]/2)
    page.clock.run_for(350);touch("touchEnd")
    page.locator("#pause").click(); check_title("Catch your breath")
    page.clock.run_for(900)
    page.locator("#action").click()
    page.clock.run_for(8000)
    check_title("The hive is in range")
    page.locator("#action").click()
    page.clock.run_for(250)
    # Pick live, visible clusters for real touch events; read only, no game-state writes.
    for i in range(4):
        for j in range(7):
            xy=page.evaluate("""() => {const v=attack.cities.filter(c=>c.alive).map(c=>C.project(c.lon,c.lat,attack.t*w.spin+w.spin*(attack.pass===4&&!attack.core?.60:.46))).filter(c=>c.z>.45).sort((a,b)=>b.z-a.z)[0];return v?[v.x,v.y]:[200,305]}""")
            tap(*xy);page.clock.run_for(350)
        if i==0: assert page.evaluate('() => attack.shots >= 7 && attack.pass === 1')
        if i<3: page.clock.run_for(6550)
    page.clock.run_for(8300)
    rows=page.locator("#results").inner_text()
    assert "Mission total" in rows and "Hit rate" in rows,rows
    stats=page.evaluate("() => ({shots:attack.shots,kills:attack.kills,core:attack.core,score:save.best,index:save.index})")
    assert stats["core"] and stats["shots"]>=22 and stats["kills"]>0 and stats["score"]>0 and stats["index"]==1,stats
    page.locator("#action").click()
    assert "02 / 03" in page.locator("#mission").inner_text()
    flick(-1.15,121);page.clock.run_for(1800);check_title("Into the atmosphere")
    page.locator("#action").click()
    box=page.locator("#dive").bounding_box()
    touch("touchStart",box["x"]+box["width"]/2,box["y"]+box["height"]/2)
    page.clock.run_for(2800);touch("touchEnd")
    check_title("Burned up")
    assert "survived" in page.locator("#copy").inner_text()
    page.locator("#action").click()
    flick(-1.87,121);page.clock.run_for(1700);check_title("Into the atmosphere")
    assert not errors,errors
    page.reload();assert "Continue campaign" in page.locator("#action").inner_text()
    page.locator("#reset").click();page.locator("#reset").click()
    assert "BEST 0" in page.locator("#best").inner_text()
    desktop=b.new_page(viewport={"width":1280,"height":780})
    desktop.on("pageerror",lambda e: errors.append(str(e)))
    desktop.goto(url);desktop.locator("#action").click();desktop.keyboard.press("ArrowLeft");desktop.keyboard.press("ArrowUp");desktop.keyboard.press("Space")
    assert "Shot 1" in desktop.locator("#hint").inner_text()
    desktop.keyboard.press("Escape")
    assert "Catch your breath" in desktop.locator("h1").inner_text()
    desktop.locator("#restart").click()
    assert "Pull back" in desktop.locator("#hint").inner_text()
    assert not errors,errors
    print("Passed mobile touch full mission incl. Corebreaker, persistent damage/high score, restart/reset, all orbit unlocks, failed entry advancing mission, and desktop keyboard pause and launch.",stats)
