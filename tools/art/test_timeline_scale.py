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

 p.click('#keyDetails')
 p.click('#zoomIn');p.click('#zoomIn')
 p.click('#frameNow');p.fill('#jumpFrame','51');p.press('#jumpFrame','Enter')
 p.click('#insert')
 p.locator('#tracksArea').evaluate("e=>e.scrollLeft=1700")
 p.wait_for_timeout(200)
 def read():
  return p.evaluate("""()=>{
  const lanes=document.querySelector('#lanes'),c=lanes.getContext('2d'),d=c.getImageData(0,24,lanes.width,1).data
  const x=d.findIndex((v,i)=>i%4===0&&v===255&&d[i+1]===115&&d[i+2]===135)/8
  const left=lanes.getBoundingClientRect().left,needle=document.querySelector('#clipNeedle').getBoundingClientRect().left
  return [x+left,needle,lanes.getBoundingClientRect().top+80]
 }""")
 x,target,y=read()
 print('playheads',x,target,y)
 assert abs(x-target)<1
 dx=p.locator('#timeRuler').bounding_box()['width']/109
 p.mouse.move(x,y)
 p.mouse.down();p.mouse.move(x+3*dx,y,steps=4);p.mouse.up()
 a=save()['actors'][0]
 print('root keys',a['root']['x'])
 assert '54' in a['root']['x'] and '51' not in a['root']['x']
 assert not errors,errors
 print('Passed zoom and key lane alignment')
