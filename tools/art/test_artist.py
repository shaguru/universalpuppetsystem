"""Viewer, offline help and exports. Use a fresh browser profile against a running Studio."""
import json,os,zipfile,struct,io,sys
from playwright.sync_api import sync_playwright
def size(data):
 assert data[:8]==b'\x89PNG\r\n\x1a\n'
 return struct.unpack('>II',data[16:24])
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=1440,height=934))
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.goto(os.getenv('STUDIO_URL','http://127.0.0.1:8796'))
 p.wait_for_function('!!document.querySelector("#openGuide").onclick && !document.body.inert')
 def download(button):
  with p.expect_download(timeout=120000) as event:p.click('#'+button)
  return event.value.path().read_bytes()
 def project():return json.loads(download('projectSave'))
 def load(doc):
  p.set_input_files('#takeFile',dict(name='check.json',mimeType='application/json',buffer=json.dumps(doc).encode()))
  p.wait_for_function("!document.querySelector('#projectSave').disabled")
  p.wait_for_timeout(240)
 def still():
  p.click('#openExport')
  return download('saveScene')
 def pngzip(n,res):
  p.click('#openExport');p.click('#renderFrames')
  p.wait_for_selector('#layerDownload:visible',timeout=180000)
  data=download('layerDownload')
  with zipfile.ZipFile(io.BytesIO(data)) as z:
   assert z.testzip() is None and len(z.namelist())==n+1
   m=json.loads(z.read('manifest.json'))
   frames=[z.read(m['sequence']%i) for i in range(n)]
   assert m['fps']==24 and m['frames']==n and all(size(f)==res for f in frames)
   assert frames[0]!=frames[-1]
  p.keyboard.press('Escape')
 def drag(x,y,u,v,button='left'):
  p.mouse.move(x,y);p.mouse.down(button=button);p.mouse.move(u,v,steps=8);p.mouse.up(button=button)
  p.wait_for_timeout(200)
 def root(doc):return doc['actors'][0]['root']
 p.keyboard.press('F1')
 p.wait_for_selector('#artistGuide[open]')
 assert p.locator('#artistGuide nav button').count()>=12
 p.fill('#artistGuide input','off screen')
 assert p.locator('#guideCards article').count()>0
 assert p.locator('#guideCards details[open]').count()>0
 p.click('#guideMore');assert p.locator('#guideCards details[open]').count()==0
 p.keyboard.press('Escape')
 p.click('#openExport');assert size(download('btnExportPng'))==(1200,1200)
 p.click('#openExport');assert size(download('btnExportSheet'))==(3360,440)
 p.click('#sceneMode');p.wait_for_selector('#viewTools')
 doc=project()
 a=doc['actors'][0];a['root']=dict(x={'0':640},y={'0':570},scale={'0':.33})
 a['base']=dict(character='01_thuy_tinh',view='front',cycle='walk_happy',enable=[])
 doc.update(frames=6,backdrop='paper')
 load(doc)
 box=p.locator('#stageCanvas').bounding_box()
 cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
 k=.78*min(box['width']/1280,box['height']/720)
 drag(cx,cy+210*k,cx-767*k,cy+210*k)
 moved=project()
 assert abs(root(moved)['x']['0']+127)<6,root(moved)
 drag(cx-767*k,cy+210*k,cx,cy+210*k)
 assert abs(root(project())['x']['0']-640)<6
 before=project();image=still()
 p.mouse.move(cx,cy);p.mouse.wheel(0,195);p.wait_for_timeout(130)
 assert p.inner_text('#viewReset')!='78%'
 drag(cx,cy,cx+70,cy+30,'middle')
 p.click('#cameraView')
 drag(cx,cy,cx+100,cy)
 assert still()==image and project()==before
 p.click('#workView');p.click('#viewReset')
 print('Viewer drag, pan, zoom and camera isolation passed',flush=True)
 pngzip(6,(1280,720))
 a['root']['x']={'0':-1820,'5':150}
 doc.update(stage=dict(camera={'0':dict(x=490,y=360,z=1.35,roll=8)}))
 load(doc)
 p.wait_for_selector('#lostActor')
 before=project()
 p.click('#lostActor');p.wait_for_selector('#lostActor',state='hidden')
 p.click('#fitActors');p.wait_for_timeout(200)
 assert project()==before and size(still())==(1280,720)
 pngzip(6,(1280,720))
 load(dict(version=1,frames=4,fps=24,base=a['base'],tracks={},speech={}))
 pngzip(4,(1200,1200))
 assert not errors,errors
 print('Help, off-screen recovery, pose, strip and three PNG sequences passed')
 b.close()
