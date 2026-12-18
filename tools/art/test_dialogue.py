from playwright.sync_api import sync_playwright
import json,base64,tempfile
from pathlib import Path
root=Path.cwd()
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport=dict(width=1550,height=975))
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto('http://127.0.0.1:8796')
    p.wait_for_selector('[data-cycle-id] canvas')
    src=root/'exports/phat_dialogue.json'
    take=json.loads(src.read_text())
    audio=Path(tmp)/'line.wav'
    audio.write_bytes(base64.b64decode(take['audio']))
    p.set_input_files('#takeFile',src)
    p.wait_for_timeout(1200)
    print(p.inner_text('#editStatus'),errors,flush=True)
    p.click('#takePlay')
    p.wait_for_timeout(850)
    p.click('#takePlay')
    print(p.inner_text('#frameNow'),errors,flush=True)
    assert 'F 0 ' not in p.inner_text('#frameNow')
    p.screenshot(path='exports/dialogue_studio.png')
    p.locator('#sl_head_base').evaluate("(el)=>{el.value=21;el.dispatchEvent(new Event('input'))}")
    p.select_option('#handRSelect','hand_fist')
    p.click('#nextF')
    p.click('#release')
    p.click('#removeKey')
    p.click('#undoKey')
    p.set_input_files('#voiceFile',audio)
    p.wait_for_function("document.querySelector('#editStatus').textContent.includes('lip keys')",timeout=15000)
    with p.expect_download() as d:p.click('#saveTake')
    edited=json.loads(d.value.path().read_text())
    assert edited['base']['cycle']=='idle_breathe' and edited['speech']==take['speech']
    assert edited['performance']==take['performance'] and len(edited['tracks']['head_base'])==1 and 'hand_fist' in edited['tracks']['gesture_r'].values()
    p.click('#openExport')
    with p.expect_download(timeout=90000) as d:p.click('#projectMovie')
    assert d.value.path().stat().st_size>50000
    assert not errors,errors
    print('Passed audio playback, layered edits, regeneration, project and movie export')
    browser.close()