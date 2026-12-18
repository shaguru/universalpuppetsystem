"""Smoke test against the running local Studio."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1500, "height": 945})
    errors = []
    loaded = set()
    page.on("response", lambda r: loaded.add(r.url) if r.status == 200 else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8796")
    page.wait_for_selector("[data-pose-id] canvas",timeout=8000)
    catalog=page.request.get(page.url+'api/catalog').json()['characters']
    for group in ('ALL','MyLittleAsians','VanTich'):
        count=sum(group=='ALL' or c['ip']==group for c in catalog)
        assert page.locator(f'#ipFilter option[value="{group}"]').inner_text().endswith(f'({count})')
    page.wait_for_timeout(200)
    page.screenshot(path=str(root/"exports"/"studio.png"))
    assert page.locator(".preset-btn canvas").count() == 143
    for i in [*range(1,16),0]:
        page.locator(".char-card").nth(i).click()
        page.wait_for_function("i=>document.querySelectorAll('.char-card')[i].classList.contains('active')",arg=i)
        page.locator('[data-pose-id="turnaround"]').click()
        for layer in ("limb_ink", "limb_blend"):
            assert sum(url.endswith("_"+layer+".png") for url in loaded) >= 4*min(i+1,6)
        page.locator('[data-pose-id="wave_hello"]').click()
        page.locator('[data-view="three_quarter"]').click()
        page.locator('[data-cycle-id="walk_happy"]').click()
        page.locator("#btnPlay").click()
        page.locator("#btnXray").click()
        page.locator('[data-view="front"]').click()
    page.locator('#btnFlip').click()
    for btn in ['btnExportPng','btnExportSheet']:
        page.click('#openExport')
        with page.expect_download() as event:
            page.locator('#'+btn).click()
        assert event.value.path().stat().st_size>10000
    page.locator('#btnOpenQa').click()
    # Full-cast validation opens thousands of sprite assets on a cold disk.
    page.wait_for_selector('.qa-table',timeout=150000)
    assert page.locator('.qa-table tbody tr').count()==sum(len(c['views']) for c in catalog)
    assert page.locator('.qa-fail').count()==0
    page.keyboard.press("Escape")
    page.select_option("#ipFilter","VanTich")
    page.locator(".char-card").first.click()
    page.wait_for_selector(".char-card.active")
    page.select_option("#ipFilter","MyLittleAsians")
    assert page.locator(".char-card").count() == sum(c['ip']=='MyLittleAsians' for c in catalog)
    for i in range(29):
        page.locator(".char-card").nth(i).click()
        page.wait_for_function("i=>document.querySelectorAll('.char-card')[i].classList.contains('active')",arg=i)
        page.locator('[data-view="front"]').click()
        page.locator('[data-pose-id="point_accuse"]').click()
        for motion in ("walk_happy","run_hero","victory_dance"):
            page.locator(f'[data-cycle-id="{motion}"]').click()
            page.locator("#phaseSlider").evaluate("""el=>{el.value=15;el.dispatchEvent(new Event('input'))}""")
            page.wait_for_function("""motion=> {
                const angle=parseInt(document.querySelector('#val_arm_fore_r').textContent)
                return motion==='victory_dance' ? angle>20 : angle < -65
            }""",arg=motion)
            expected="hand_fist" if motion=="run_hero" else "hand_open"
            assert page.locator("#handRSelect").input_value()==expected
        page.locator('[data-view="three_quarter"]').click()
        page.wait_for_function("()=>parseInt(document.querySelector('#val_arm_upper_l').textContent)>0")
        page.locator('[data-cycle-id="walk_sneak"]').click()
        page.locator('[data-pose-id="idle_neutral"]').click()
    browser.close()
    assert not errors, errors
    print("Passed cast, poses, both views, playback, PNG, strip, QA and IP switching")

