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

 p.fill('#lineName','Opening line')
 p.press('#lineName','Enter')
 p.click('#autoTrim')
 p.click('#normalizeLine')
 a=save()['actors'][0]
 print('origin',a['offset'],a['audioIn'],a['audioFrames'],a['gain'])
 assert a['name']=='Opening line' and a['offset']==5 and a['audioIn']>0 and a['audioFrames']<48
 assert a['gain']>100
 file=dict(name='other.wav',mimeType='audio/wav',buffer=base64.b64decode(j['actors'][1]['audio']))
 assert p.is_checked('#appendFile')
 p.set_input_files('#voiceFile',file)
 p.wait_for_selector('.actorTrack:first-child .sceneClip[data-line="1"]',timeout=20000)
 a=save()['actors'][0]
 assert a['lines'][0]['audio']==j['actors'][1]['audio'] and a['audio']==j['actors'][0]['audio']
 assert a['lines'][0]['offset']==5+a['audioFrames']
 p.select_option('#linePicker','0')
 p.click('#generate')
 p.wait_for_function("!document.querySelector('#editStatus').textContent.includes('Analyzing')",timeout=20000)
 after=save()['actors'][0]
 assert after['audioIn']==a['audioIn'] and after['audioFrames']==a['audioFrames'] and after['gain']==a['gain']
 p.click('#clipReset')
 assert p.input_value('#clipLength')=='48'
 assert not errors,errors
 print('Passed trim quiet, normalize, rename, import append, reanalysis and restore')
