"""Simulated CLI replies and microphone. Run in a fresh browser against STUDIO_URL."""
import os,json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=1450,height=932))
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.on('dialog',lambda d:d.accept())
 p.set_default_timeout(12000)
 p.add_init_script('''window.SpeechRecognition=class {start(){this.onresult({results:[[{transcript:'Wave hello'}]]});setTimeout(()=>this.onend(),0)} stop(){} abort(){}}''')
 plans=[];prompts=[]
 def route(r):
  data=r.request.post_data_json
  if data['action']=='plan':
   assert 'audioRef' not in data['prompt'] and 'base64' not in data['prompt']
   prompts.append(data['prompt'])
   result=dict(reply=json.dumps(plans.pop(0)),usage=dict(input=128,output=35,total=163))
  elif data['action']=='limits':result=dict(windows=[dict(minutes=300,used=12),dict(minutes=10080,used=34)])
  else:result=dict(status='Ready')
  r.fulfill(json=result)
 p.route('**/api/assistant',route)
 p.goto(os.getenv('STUDIO_URL','http://127.0.0.1:8796'))
 p.wait_for_selector('#assistant',state='attached')
 def save():
  with p.expect_download() as e:p.click('#projectSave')
  return json.loads(e.value.path().read_text())
 def ask(*ops):
  plans.append(dict(reply='Plan',actions=list(ops)))
  p.fill('#agentText','Test')
  p.click('#askAgent');p.wait_for_selector('#askAgent:enabled')
 p.click('#openAgent');p.click('#dictate')
 assert p.input_value('#agentText')=='Wave hello'
 assert '10080' not in p.text_content('#agentLimits') and '34%' in p.text_content('#agentLimits')
 p.select_option('#provider','gemini')
 p.select_option('#agentModel','gemini-4-neon')
 ask(dict(op='move',x=841),dict(op='bad'))
 assert not p.locator('#applyAgent').count()
 ask(dict(op='move',at=0,x=-220),dict(op='move',at=35,x=622),dict(op='motion',id='walk_happy'),dict(op='motion',id='wave_hello',at=35),dict(op='add',character='02_my_nuong'),dict(op='set',id=0,at=0),dict(op='set',id=1,at=35),dict(op='camera',follow=1,at=35,z=1.2),dict(op='face',name='Shock',at=24),dict(op='music',random='all',timbre='marimba'),dict(op='seek',at=35))
 p.click('#applyAgent');p.wait_for_selector('#agentUndo:enabled')
 doc=save()
 assert len(doc['actors'])==2 and doc['music']['timbre']=='marimba' and len(doc['stage']['sets'])==2
 assert doc['actors'][0]['root']['x']['0']==-220
 p.click('#agentUndo');p.wait_for_selector('#agentUndo:disabled')
 assert len(save()['actors'])==1
 ask(dict(op='move',x=200))
 p.click('#closeAgent');p.locator('#actorScale').fill('65');p.locator('#actorScale').press('Tab');p.click('#openAgent');p.click('#applyAgent')
 assert 'changed' in p.text_content('#agentStatus'),p.text_content('#agentStatus')
 p.click('#closeAgent')
 print('Speech, limits, multi-edit, validation, undo and stale edit checks passed.',flush=True)
 p.click('#modeMusic')
 def config():
  return dict(mood=p.locator('[data-mood][aria-pressed="true"]').get_attribute('data-mood'))|p.eval_on_selector_all('[data-cue]',"els=>Object.fromEntries(els.map(e=>[e.dataset.cue,e.value]))")
 p.select_option('[data-cue=timbre]','reed');p.check('[data-keep=timbre]')
 for name,keys in [('band','chords low kit'),('tune','seed'),('rhythm','groove swing'),('harmony','changes'),('all','chords low kit seed groove swing changes'),('surprise','chords low kit seed groove swing changes mood key')]:
  p.select_option('#shuffleMode',name)
  before=config();p.click('#cueDice');after=config()
  assert all(after[k]!=before[k] for k in keys.split()) and after['timbre']=='reed'
  if name!='surprise':assert all(before[k]==after[k] for k in before if k not in keys.split())
  p.click('#undoDice');assert before==config()
 p.click('#cueDice');p.click('#cueApply')
 music=save()['music']
 p.click('#modeCast')
 p.locator('.char-card').nth(1).click(modifiers=['Control'])
 p.wait_for_function("document.querySelector('#actors').options.length===2")
 p.click('#dropActor');assert len(save()['actors'])==1
 p.click('#clearCast');p.wait_for_selector('#emptyCast');p.click('#restoreCast')
 assert save()['music']==music
 p.click('#dropActor');p.wait_for_selector('#emptyCast')
 p.locator('.char-card').nth(2).click()
 p.wait_for_selector('#emptyCast',state='hidden')
 doc=save()
 assert len(doc['actors'])==1 and doc['music']==music and doc['actors'][0]['base']['character']=='08_au_co'
 print('Six shuffles, locks, revert, remove, clear and restore passed.',flush=True)
 p.click('#openAgent')
 data=dict(reply='Long test',mood='comedy',cast=[dict(slug=k,engine='Paradee',voice='af_heart',pitch=0,speed=1) for k in ['01_thuy_tinh','02_my_nuong']],shots=[dict(actor=i%2,set=i%4,seconds=10,camera='wide',motion='walk_happy',line='',beat=str(i)) for i in range(30)])
 outline='Jade meets the rivals. '*65+'The waiter saves the day.'
 plans.append(dict(reply=outline,actions=[]))
 p.fill('#agentText','Write a two-minute story about Jade')
 p.click('#askAgent');p.wait_for_selector('#askAgent:enabled')
 p.fill('#agentText','Unsent notes')
 handoff=p.locator('.toStoryboard').last
 plans.append({});handoff.click();p.wait_for_selector('#askAgent:enabled')
 assert 'retry' in p.locator('.agentProblem').last.inner_text()
 assert 'Build storyboard' in p.inner_text('#askAgent')
 plans.append(data);handoff.click()
 p.wait_for_selector('#storyboard[open]')
 assert outline in prompts[-1] and 'two-minute story' in prompts[-1] and 'Unsent notes' not in prompts[-1]
 assert p.input_value('#agentText')=='Unsent notes'
 assert p.inner_text('#sbNext')=='Approve cast'
 p.click('#sbClose');p.click('#reviewStory');p.click('#sbClose')
 assert save()['actors']==doc['actors']
 p.click('#resetChat');assert p.locator('.toStoryboard').count()==0
 print('Full story transfer, retry, draft review, scene and unsent text preservation passed.',flush=True)
 plans.append(data);p.fill('#agentText','5 minutes');p.click('#askAgent')
 p.wait_for_selector('#storyboard[open]')
 for i in range(4):p.click('#sbNext')
 p.wait_for_selector('#storyboard',state='hidden')
 long=save()
 assert long['frames']==7200 and len(long['stage']['sets'])==30 and len(long['stage']['camera'])==30
 p.keyboard.press('End');p.wait_for_timeout(300)
 assert '7199' in p.text_content('#frameNow')
 p.click('#modeDirect');p.click('#directPane nav button:has-text("Camera")')
 assert p.locator('#drSetCuts .drEvent').count()==30
 p.click('#drCutSet');assert len(save()['stage']['sets'])==31
 p.click('#drUndo');assert len(save()['stage']['sets'])==30
 p.click('#drShowHere');assert save()['actors'][0]['direction']['visible']['7199']
 p.click('#drClearHere');assert '7199' not in save()['actors'][0]['direction']['visible']
 print('Five-minute project, camera, backgrounds and manual cut undo passed.',flush=True)
 assert not errors,errors
 b.close()
