"""Run with Playwright against a local Studio server. Uses an isolated browser and does not save to the cast."""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright
from xml.etree import ElementTree as ET
with sync_playwright() as pw:
 b=pw.chromium.launch()
 p=b.new_page(viewport=dict(width=1440,height=900))
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.stack))
 p.goto(os.getenv('STUDIO_URL','http://127.0.0.1:8796'))
 p.wait_for_function('!!document.querySelector("#modeDirect").onclick && !document.body.inert')
 def tab(t):p.locator('#directPane nav button',has_text=t).first.click()
 def save(k='#projectSave'):
  with p.expect_download() as dl:p.click(k)
  return json.loads(dl.value.path().read_text(encoding='utf8'))
 p.select_option('#examples','StudioTour')
 p.wait_for_selector('#sceneBar')
 p.click('#modeDirect')
 p.click('#drLayer')
 tab('Timing')
 p.select_option('#drEase','bezier');p.click('#drSegment')
 tab('Pose');p.click('#drFeet');p.select_option('#drMesh','torso');p.click('#drWarp')
 tab('Face');p.locator('.drPad').first.click(position={'x':90,'y':50})
 tab('Effects');p.locator('#drFx button',has_text='Dizzy stars').click()
 tab('Camera');p.select_option('#drShot','Two shot');p.get_by_role('button',name='Stage shot').click()
 p.click('#drNewPlane');p.click('#artExamples');p.wait_for_selector('#artAssets button:nth-child(6)')
 with p.expect_download() as dl:p.click('#artSvg')
 assert len(ET.parse(dl.value.path()).getroot())>4
 p.locator('#artAssets button',has_text='Midnight ferns').click();p.click('#artUse')
 doc=save()
 assert doc['stage']['planes'] and doc['stage']['camera']['0']['z']!=1
 d=doc['actors'][0]['direction']
 assert d['layers'][-1]['motion']=='act_hello_wave' and d['segments']['0']['ease']=='bezier' and d['keys']['turn']
 assert d['pins']['foot_l'] and d['mesh']['torso']['keys'] and d['effects'][-1]['name']=='Dizzy stars'
 tab('Script');p.click('#drDraft');p.wait_for_selector('#drOpen:enabled',timeout=60000)
 p.on('dialog',lambda d:d.accept());p.click('#drOpen');p.wait_for_selector('#drNotes button')
 p.click('#modeMusic');p.click("summary:has-text('Cartoon sound accents')")
 p.click('#cueHit');p.click('#cueApply')
 assert save()['music']['accents'][0][0]==0
 p.click('#openArt')
 p.locator('#artAssets button',has_text='Lagoon · open').click()
 p.click('#artUse');p.wait_for_selector('#creator[open]')
 p.wait_for_function("document.querySelector('#creator [role=status]').textContent==='Ready'")
 for name in ['Lagoon · blink','Berry · happy','Star wand']:
  p.click('#ccDraw');p.locator('#artAssets button',has_text=name).click();p.click('#artUse')
  p.wait_for_function("document.querySelector('#creator [role=status]').textContent==='Ready'")
 recipe=save('#ccExport')
 assert len(recipe['art'])==4 and len(recipe['parts']['eye']['variants'])==3
 assert not errors,errors
 b.close()
 print('Acting, camera, pose, effects, timing, script, music, multiple substitutions and vector export passed.')

