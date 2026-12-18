from pathlib import Path
import json
errors=[]
folder=Path('backup_v23/midnight')
folder.mkdir(exist_ok=True,parents=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 p=pw.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']).new_page(viewport=dict(width=1380,height=900))
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.set_default_timeout(6500)
 p.goto('http://127.0.0.1:8796/')
 p.wait_for_function("!!document.querySelector('#openMic').onclick")

 def save():
  with p.expect_download() as d:p.click('#saveTake')
  return json.loads(d.value.path().read_text())
 p.click('[data-cycle-id=idle_breathe]')
 p.click('#sceneMode')
 p.fill('#frames','48');p.press('#frames','Enter')
 p.locator('.motionClip').first.click()
 n=int(p.inner_text('#frameNow').split()[1])
 assert 23<=n<=24
 p.click('#cutAction')
 p.click('[data-cycle-id=victory_dance]')
 j=save()
 print('cuts',j['actors'][0]['base'],j['actors'][0]['actions'],flush=True)
 assert j['actors'][0]['base']['cycle']=='idle_breathe'
 assert j['actors'][0]['actions'][0]['cycle']=='victory_dance'
 p.keyboard.press('Home')
 assert p.locator('[data-cycle-id=idle_breathe]').evaluate("b=>b.classList.contains('active')")
 p.keyboard.press('End')
 assert p.locator('[data-cycle-id=victory_dance]').evaluate("b=>b.classList.contains('active')")
 p.click('#joinAction')
 assert not save()['actors'][0].get('actions')
 p.click('#undoClip')
 assert save()['actors'][0]['actions']==j['actors'][0]['actions']
 path=folder/'actions.json'
 path.write_text(json.dumps(j),encoding='utf8')
 p.on('dialog',lambda d:d.accept())
 p.click('#newTake')
 p.set_input_files('#takeFile',path)
 p.wait_for_selector('.motionClip')
 p.keyboard.press('End')
 assert p.inner_text('#currentAction')=='Party Game Victory Dance'
 p.click('#takePlay')
 p.wait_for_timeout(1200)
 p.click('#takePlay')
 p.screenshot(path=str(folder/'action.png'))
 assert not errors,errors
 print('Passed split, new action, join, undo, re-open, play',flush=True)
