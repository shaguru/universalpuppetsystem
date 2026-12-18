"""Run from the Studio root with a local server on 8796, or pass its URL."""
import json,tempfile,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
tmp=tempfile.TemporaryDirectory()
root=Path(tmp.name)
with sync_playwright() as pw:
 b=pw.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport=dict(width=1470,height=920))
 errors=[]
 def err(e):
  print(e.stack[:360],flush=True);errors.append(e.stack)
 p.on('pageerror',err)
 p.set_default_timeout(6000)
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8796')
 p.wait_for_function('!!document.querySelector("#modeMusic").onclick')
 def shot(tag,page=p):
  page.wait_for_timeout(300)
  page.screenshot(path=str(root/(tag+'.png')))
 def save():
  with p.expect_download() as d:p.click('#saveTake')
  return json.loads(d.value.path().read_text())
 def detach(key):
  p.click('#layoutMenu')
  with p.expect_popup(timeout=5000) as w:p.click('#pop_'+key)
  t=w.value;t.on('pageerror',err);t.set_default_timeout(5000);t.wait_for_selector('.floatHeader')
  return t
 p.set_input_files('#takeFile','exports/Studio34/Comedy_scene.json')
 p.wait_for_selector('#scoreClip')
 p.click('#modeMusic')
 assert p.input_value('[data-cue=seed]')=='865'
 assert p.is_disabled('#cueRevert')
 p.click('#cuePreview')
 p.wait_for_selector('#cuePreview:has-text("Stop")')
 shot('Score')
 p.click('#cuePreview')
 p.click('[data-mood=mystery]')
 p.click('#cueDice')
 p.select_option('[data-cue=form]','theme')
 p.fill('[data-cue=frames]','85')
 p.click('#cueApply')
 c=save()['music']
 assert c['frames']==85 and c['form']=='theme' and c['mood']=='mystery',c
 def drag(edge,delta):
  bb=p.locator('#scoreClip'+(' i[data-edge='+edge+']' if edge else '')).bounding_box()
  x,y=bb['x']+bb['width']/2,bb['y']+bb['height']/2
  p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+delta*p.locator('#scoreRail').bounding_box()['width']/109,y,steps=6);p.mouse.up()
 drag('start',12)
 c=save()['music']
 assert (c['offset'],c['frames'],c['source'],c['sourceFrames'])==(12,73,12,85),c
 drag('',7);drag('end',-5)
 project=save()
 c=project['music']
 assert (c['offset'],c['frames'],c['source'])==(19,68,12),c
 p.click('#cueMute')
 assert save()['music']['muted']
 p.click('#cueRemove')
 assert not save().get('music')
 p.click('#cueRevert')
 assert save()['music']['muted']
 p.click('#cueMute')
 assert save()['music']==c
 p.focus('#scoreClip');p.keyboard.press('ArrowRight')
 assert save()['music']['offset']==20
 p.focus('#scoreClip');p.keyboard.press('ArrowLeft')
 assert save()['music']==c
 with p.expect_download() as wav:p.click('#cueWav')
 data=wav.value.path().read_bytes()
 assert data[:4]==b'RIFF' and len(data)==68*4000+44
 p.set_input_files('#takeFile',{'name':'roundtrip.json','mimeType':'application/json','buffer':json.dumps(project).encode()})
 p.wait_for_timeout(500)
 assert save()['music']==c
 p.click('#takePlay');p.wait_for_timeout(670)
 print('Playback',p.inner_text('#frameNow'),p.inner_text('#takePlay'))
 p.click('#takePlay')
 p.set_viewport_size(dict(width=1080,height=720));p.emulate_media(color_scheme='dark')
 shot('darkMusic')
 p.click('#layoutMenu');shot('smallMenu')
 assert not errors,errors
 b.close()
