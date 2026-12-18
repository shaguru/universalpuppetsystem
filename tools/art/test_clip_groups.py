from pathlib import Path
import json,tempfile,base64
root=Path.cwd()
out=root/'backup_v23/midnight'
out.mkdir(exist_ok=True,parents=True)
errors=[]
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
 def load(path):
  p.set_input_files('#takeFile',path)
  p.wait_for_selector('.voiceClip')
 def drag(track,f,edge=None):
  b=track.bounding_box()
  r=p.locator('#timeRuler').bounding_box()
  x=b['x']+({'in':4,'out':b['width']-4}.get(edge,b['width']/2))
  y=b['y']+11
  dx=r['width']*f/int(p.input_value('#frames'))
  p.mouse.move(x,y)
  p.mouse.down()
  p.mouse.move(x+dx,y,steps=6)
  p.mouse.up()
 def value(id,v):
  p.fill('#'+id,str(v));p.press('#'+id,'Enter')
 load('exports/conversation.json')
 j=save()
 print('Initial',[(a['offset'],a['audioFrames']) for a in j['actors']],flush=True)

 p.select_option('#moveLineTo','1')
 assert p.input_value('#actors')=='1'
 assert not save()['actors'][0]['audio']
 assert save()['actors'][1]['lines'][0]['audio']==j['actors'][0]['audio']
 p.click('#undoClip')
 assert save()['actors']==j['actors']
 p.click('#redoClip')
 assert not save()['actors'][0]['audio']
 p.click('#undoClip')
 p.click('#duplicateLine')
 assert save()['actors'][0]['lines'][0]['offset']==53
 p.check('#linkActor')
 p.click('#clipLater')
 a=save()['actors'][0]
 print('linked',a['motion'],a['offset'],a['lines'][0]['offset'])
 assert a['motion']['start']==1 and a['offset']==6 and a['lines'][0]['offset']==54
 p.select_option('#actors','1')
 p.click('#undoClip')
 assert p.input_value('#actors')=='0'
 assert save()['actors'][0]['offset']==5
 p.click('#redoClip')
 assert save()['actors'][0]['offset']==6
 p.click('#undoClip')
 p.click('#undoClip')
 assert save()['actors']==j['actors']
 p.uncheck('#linkActor')
 p.click('#frameNow');p.fill('#jumpFrame','11');p.press('#jumpFrame','Enter')
 p.click('#splitLine')
 p.select_option('#linePicker','0')
 p.click('#playClip')
 p.wait_for_timeout(750)
 assert 'F 10 ' in p.inner_text('#frameNow')
 p.check('#repeatClip');p.click('#playClip');p.wait_for_timeout(850)
 assert p.inner_text('#takePlay')=='Pause'
 p.click('#takePlay')
 p.keyboard.press('g')
 assert p.locator('.stageFocus').count()==1
 p.keyboard.press('t')
 assert not p.is_visible('#tracksArea')
 p.keyboard.press('t')
 p.keyboard.press('g')
 assert p.is_visible('#tracksArea')
 assert not errors,errors
 print('Passed transfer, duplicate, undo after switching actor, redo, link, range playback, loop, focus and compact modes.')
