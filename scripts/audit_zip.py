"""Extract the final ZIP into a new ignored directory, verify Git and run its flow.
Nothing is deleted. Every extracted path is checked to stay inside that directory.
"""
import argparse
import json
import subprocess
import uuid
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('archive')
args=parser.parse_args()
archive=Path(args.archive).resolve(strict=True)
cache=(ROOT/'.pa2-tools').resolve()
cache.mkdir(exist_ok=True)
destination=(cache/('zip-audit-'+uuid.uuid4().hex[:8])).resolve()
assert destination.is_relative_to(cache)
destination.mkdir()
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for member in z.infolist():
        target=(destination/member.filename).resolve()
        assert target.is_relative_to(destination),member.filename
    z.extractall(destination)
checkout=destination/ROOT.name
fsck=subprocess.run(['git','fsck','--full'],cwd=checkout,text=True,capture_output=True,encoding='utf-8')
assert fsck.returncode==0,fsck.stderr
head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=checkout,text=True).strip()
source_head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
assert head==source_head,(head,source_head)
status=subprocess.check_output(['git','status','--porcelain'],cwd=checkout,text=True)
assert not status.strip(),status
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    for width in [360,768,1280]:
        context=browser.new_context(java_script_enabled=False,offline=True,viewport={'width':width,'height':900})
        page=context.new_page()
        page.goto((checkout/'index.html').as_uri())
        page.get_by_role('link',name='Xem studio xử lý yêu cầu').click()
        admin_ok=page.url.endswith('/scheduling.html')
        page.get_by_role('button',name='Tạo booking').click()
        appointment_ok=page.url.split('?')[0].endswith('/appointment.html')
        page.locator('.payment > summary').click()
        payment_ok=page.locator('.payment').get_attribute('open') is not None
        assert admin_ok and appointment_ok and payment_ok
        results.append({'width':width,'admin':admin_ok,'appointment':appointment_ok,'paymentDisclosure':payment_ok})
        context.close()
    browser.close()
print(json.dumps({'archive':str(archive),'extractedTo':str(checkout),'gitFsckPassed':True,'gitHead':head,'cleanExtractedWorkingTree':True,'offlineNoJsFlows':results},ensure_ascii=False,indent=2))
