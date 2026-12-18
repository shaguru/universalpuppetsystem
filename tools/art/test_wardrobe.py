from pathlib import Path
import json,sys
out=Path('backup_v23/midnight')
out.mkdir(parents=True,exist_ok=True)
errors=[]
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 p=pw.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']).new_page(viewport=dict(width=1380,height=900))
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.set_default_timeout(6500)
 p.goto('http://127.0.0.1:8796/')
 p.wait_for_function("!!document.querySelector('#openMic').onclick")

 def ready():
  p.wait_for_selector('#creator [role=status]:has-text("Ready")')
 def recipe():
  with p.expect_download() as d:p.click('#ccExport')
  return json.loads(d.value.path().read_text(encoding='utf8'))
 def slot(k):
  p.click('[data-slot='+k+']')
 def part(k):
  p.click('#ccGrid [data-source=studio_w_'+k+']')
 p.click('#openCreator');ready()
 p.set_input_files('#ccFile','exports/Lotus.recipe.json')
 p.wait_for_timeout(400)
 ready()
 assert recipe()['name']==json.loads(Path('exports/Lotus.recipe.json').read_text(encoding='utf8'))['name']
 p.click('#ccBlank')
 p.click('#ccDice');ready()
 first=recipe()
 assert not any(c.get('hidden') for c in first['parts'].values())
 slot('hair_front')
 p.check('#ccLock')
 slot('torso')
 p.select_option('#ccFilter','Formal')
 p.click('#ccGrid [data-source^=studio_w_torso_tops_17_]')
 ready()
 p.click('#ccFavorite')
 p.select_option('#ccFilter','Favorites')
 assert p.locator('#ccGrid button').count()==1
 p.select_option('#ccStyle','Showtime')
 p.click('#ccDice');ready()
 second=recipe()
 assert first['parts']['hair_front']==second['parts']['hair_front']
 p.click('#ccOutfit');ready()
 third=recipe()
 for k in ['head_base','eye','brow','mouth','hair_front','hair_back','beard']:
  assert second['parts'][k]==third['parts'][k],k
 p.click('#ccUndo');ready()
 assert second==recipe()
 p.click('#ccRedo');ready()
 assert third==recipe()
 p.click('#ccUnlock')
 slot('leg')
 p.select_option('#ccFilter','Shorts')
 assert p.locator('#ccGrid button').count()==50
 part('leg_shorts_2_1')
 slot('torso')
 p.fill('#ccSearch','bikini')
 assert p.locator('#ccGrid button').count()==25
 part('torso_swim_1_1')
 ready()
 beach=recipe()
 for k in ['torso','leg','arm','hip']:
  assert beach['parts'][k]['source'].endswith('swim_1_1')
 slot('headgear')
 p.fill('#ccSearch','flamingo')
 part('headgear_hat_18_1')
 p.select_option('#ccView','three_quarter')
 p.select_option('#ccMotion','walk_happy')
 ready()
 p.wait_for_timeout(220)
 p.screenshot(path=str(out/'creator_test.png'))
 assert not errors,errors
 print('Passed v3.2 recipe, blank start, randomized wardrobe, locks, favorites, undo/redo, match, hats and motion preview.')
