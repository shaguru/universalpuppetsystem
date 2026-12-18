"""Exercise the Motion FX controls and real layer downloads against a running Studio."""
from pathlib import Path
import io,json,sys,tempfile,zipfile
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops

root=Path(__file__).resolve().parents[2]
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch()
    p=browser.new_page(viewport=dict(width=1400,height=900))
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.stack))
    p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8796')
    p.wait_for_function("!!document.querySelector('#modeMusic').onclick")
    def save():
        with p.expect_download() as dl:p.click('#projectSave')
        return json.loads(dl.value.path().read_text())
    def load(doc):
        p.set_input_files('#takeFile',dict(name='check.json',mimeType='application/json',buffer=json.dumps(doc).encode()))
        p.wait_for_function("!document.querySelector('#projectSave').disabled")
    def jump(f):
        p.click('#frameNow')
        p.fill('#jumpFrame',str(f))
        p.press('#jumpFrame','Enter')
        p.wait_for_function("f=>document.querySelector('#frameNow').textContent.startsWith('F '+f+' ')",arg=f)
        p.wait_for_timeout(135)
        return p.evaluate("document.querySelector('#stageCanvas').toDataURL()")
    def layers():
        p.click('#openExport')
        p.click('#renderLayers')
        p.wait_for_selector('#layerDownload:visible',timeout=140000)
        with p.expect_download() as dl:p.click('#layerDownload')
        path=Path(tmp)/dl.value.suggested_filename
        dl.value.save_as(path)
        p.keyboard.press('Escape')
        return zipfile.ZipFile(path)
    assert not p.is_checked('#fx_spring') and not p.is_checked('#fx_blur')
    p.select_option('#examples','Brake')
    p.wait_for_selector('#sceneBar')
    assert p.is_checked('#fx_spring') and p.is_checked('#fx_blur')
    p.click('#fxMenu')
    p.uncheck('#fxPreview')
    p.keyboard.press('Escape')
    target=jump(36)
    jump(49)
    assert jump(36)==target,'seek drift'
    p.click('#fxMenu')
    p.uncheck('#fx_spring')
    p.keyboard.press('Escape')
    assert jump(36)!=target
    p.click('#fxMenu')
    p.check('#fx_spring')
    p.locator('#fx_settle').press('ArrowRight')
    p.keyboard.press('Escape')
    doc=save()
    assert doc['fx']['settle']==21 and doc['fx']['blur'] and doc['fx']['spring']
    assert all('fx' not in a for a in doc['actors'])
    doc.update(frames=12,backdrop='paper')
    for idx,a in enumerate(doc['actors']):
        a['actions']=[dict(at=4,pose='idle_neutral')]
        a['root']['x']={0:300+idx*630,4:460+idx*340}
    load(doc)
    assert save()['fx']==doc['fx']
    with layers() as archive:
        m=json.loads(archive.read('manifest.json'))
        assert (m['width'],m['height'],m['frames'],m['fps'])==(1280,720,12,24)
        assert len(m['layers'])==2 and archive.testzip() is None
        assert len([f for f in archive.namelist() if f.endswith('.png')])==25
        for layer in m['layers']:
            def img(i):
                return Image.open(io.BytesIO(archive.read(layer['sequence']%i)))
            a,b=img(5),img(9)
            assert a.mode=='RGBA' and a.size==(1280,720) and a.getpixel((0,0))[3]==0
            assert a.crop((0,610,1280,660)).tobytes()==b.crop((0,610,1280,660)).tobytes()
            assert ImageChops.difference(a,b).getbbox()
    print("Passed project round trip, direct seeking, two transparent sequences, fixed feet and moving upper bodies",flush=True)
    p.click('#openExport')
    with p.expect_download(timeout=140000) as dl:p.click('#projectMovie')
    assert dl.value.path().stat().st_size>15000
    load(dict(version=1,frames=3,fps=24,base=dict(character='01_thuy_tinh',view='front',cycle='walk_happy',enable=[]),speech={},tracks={}))
    p.wait_for_selector('#sceneBar',state='hidden')
    assert not p.is_checked('#fx_spring') and not p.is_checked('#fx_blur')
    with layers() as archive:
        m=json.loads(archive.read('manifest.json'))
        assert len(m['layers'])==1 and (m['width'],m['height'],m['frames'])==(1200,1200,3)
    assert not errors,errors
    print('Passed movie, legacy take and solo layers')
    browser.close()
