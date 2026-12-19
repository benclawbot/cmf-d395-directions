"""Two separate Chromium clients, simulated Android viewport/touch/GNSS. No watch/phone needed."""
import json,os,shutil,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=Path(__file__).resolve().parents[1]
relay=subprocess.Popen(['node','bridge.mjs'],cwd=P,stdout=subprocess.PIPE,text=True)
try:
    relay.stdout.readline();watchurl=relay.stdout.readline().strip().split()[-1];sendurl=relay.stdout.readline().strip().split()[-1]
    assert '/watch#' in watchurl and '/send#' in sendurl
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('VELA_CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
        watch=browser.new_context();phone=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,permissions=['geolocation'],geolocation={'latitude':0,'longitude':-.002,'accuracy':8})
        w=watch.new_page();s=phone.new_page();err=[];requests=[];w.on('pageerror',lambda e:err.append(str(e)));s.on('pageerror',lambda e:err.append(str(e)));s.on('request',lambda r: requests.append(r.post_data) if r.post_data else None)
        w.goto(watchurl);s.goto(sendurl);expect(w.locator('#blank')).to_be_visible();s.locator('#start').click();expect(s.locator('#status')).to_contain_text('Connected')
        frames=[]
        for k,m,t in [(3,321,'TURN LEFT'),(1,135,'STRAIGHT'),(6,78,'TURN RIGHT')]:
            s.locator('#distance').fill(str(m));s.locator('[data-k="'+str(k)+'"]').click()
            expect(w.locator('#status')).to_have_text(t+' · '+str(m)+' m · manual')
            frames.append(w.locator('canvas').evaluate('c=>c.toDataURL()'))
        assert len(set(frames))==3
        if os.environ.get('VELA_PROOF'): w.locator('.watch').screenshot(path=os.environ['VELA_PROOF'])
        watch.set_offline(True);expect(w.locator('#blank')).to_contain_text('Disconnected')
        watch.set_offline(False);expect(w.locator('#status')).to_contain_text('TURN RIGHT · 78 m')
        expect(w.locator('#blank')).to_contain_text('Signal stale',timeout=14500);expect(w.locator('#blank')).to_be_visible()
        cues=[{'lat':0,'lon':0,'turn':3},{'lat':0,'lon':.001,'turn':6},{'lat':0,'lon':.002,'turn':13}]
        s.locator('#route').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(cues).encode()})
        expect(s.locator('#routeStatus')).to_contain_text('3 cue points ready');s.locator('#gps').click()
        phone.set_geolocation({'latitude':0,'longitude':-.002,'accuracy':8})
        try: expect(w.locator('#status')).to_have_text('TURN LEFT · 222 m · route gps')
        except: print('Geo status:',s.locator('#routeStatus').inner_text(),s.locator('#status').inner_text(),err);raise
        phone.set_geolocation({'latitude':0,'longitude':0,'accuracy':8})
        expect(w.locator('#status')).to_have_text('TURN RIGHT · 111 m · route gps')
        phone.set_geolocation({'latitude':0,'longitude':.002,'accuracy':8})
        # Must pass intermediate points in order; do not skip crossed streets or imply map matching.
        phone.set_geolocation({'latitude':0,'longitude':.001,'accuracy':8})
        expect(w.locator('#status')).to_have_text('STRAIGHT · 111 m · route gps')
        phone.set_geolocation({'latitude':0,'longitude':.002,'accuracy':8})
        expect(w.locator('#status')).to_have_text('ARRIVED · route gps')
        assert all(not any(k in json.loads(body) for k in ['lat','lon','latitude','longitude','accuracy','waypoints']) for body in requests)
        s.locator('#stop').click();expect(w.locator('#blank')).to_have_text('Waiting for phone');assert not err,err
        browser.close();print('PASS: two separate Chromium clients; mobile sender; native arrows/distances; offline/reconnect/stale; simulated GPS progression, arrival; no coordinates uploaded; explicit clear; no page errors.')
finally:
    relay.terminate();relay.wait(timeout=4)
