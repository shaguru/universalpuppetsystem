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
 p.uncheck('#magnet')
 second=p.locator('.voiceClip').nth(1)
 drag(second,5)
 assert p.input_value('#actors')=='1'
 assert int(p.input_value('#offset'))==j['actors'][1]['offset']+5,save()['actors'][1]['offset']
 p.click('#clipGap')
 assert p.input_value('#clipStart')=='53'
 drag(second,4,'in');drag(second,-3,'out')
 assert int(p.input_value('#clipLength'))==j['actors'][1]['audioFrames']-7
 value('gain',78);value('fadeIn',4);value('fadeOut',3)
 p.click('#undoClip');assert p.input_value('#fadeOut')=='0'
 p.click('#redoClip');assert p.input_value('#fadeOut')=='3'
 second.click()
 assert p.is_enabled('#splitLine')
 p.click('#splitLine')
 assert p.locator('.voiceClip').count()==3
 p.click('#deleteLine');p.click('#undoClip')
 motion=p.locator('.motionClip').first
 drag(motion,-20,'out')
 drag(motion,6,'in')
 drag(motion,4)
 assert p.input_value('#clipStart')=='10'
 p.click('#nextF')
 p.keyboard.press('ArrowLeft')
 p.click('#keyDetails')
 p.select_option('#channel','head_base')
 p.click('#insert')
 p.click('#keyDetails')
 p.click('#zoomIn');p.click('#zoomRead')
 assert not errors,errors
 t=save()
 a,b=t['actors']
 assert a['motion']==dict(start=10,source=6,length=j['frames']-26),a['motion']
 assert 'head_base' in a['tracks']
 assert b['gain']==78 and b['audioIn']==4 and b['offset']==57 and b['lines'][0]['fadeOut']==3
 assert b['lines'][0]['offset']==b['offset']+b['audioFrames']
 assert b['lines'][0]['audioRef']==[1,0] and 'audio' not in b['lines'][0]
 path=out/'trim_scene.json'
 path.write_text(json.dumps(t),encoding='utf8')
 p.on('dialog',lambda d:d.accept())
 p.click('#newTake')
 load(path)
 assert len(save()['actors'][1]['lines'])==1
 assert save()['actors']==t['actors']
 p.click('#takePlay');p.wait_for_timeout(800);p.click('#takePlay')
 print(p.inner_text('#frameNow'),p.inner_text('#editStatus'),errors,flush=True)
 p.screenshot(path=str(out/'trim.png'))
 assert not errors,errors
 p.click('#openMic');p.click('#recordMic')
 p.wait_for_selector('#recordMic:has-text("Stop")')
 p.wait_for_timeout(950)
 p.click('#recordMic')
 p.wait_for_selector('#mic p:has-text("Original ready")')
 p.click('#syncFX')
 p.wait_for_selector('#mic',state='hidden',timeout=30000)
 u=save()['actors'][0]
 assert u['audio']==a['audio'] and u['lines'][0]['audio'] and u['lines'][0]['offset']>=53
 print('Passed drag inactive actor, close gap, trims, fades, undo/redo, split, root key, motion, save/load, playback and mic append.',flush=True)
