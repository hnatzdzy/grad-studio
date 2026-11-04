"""Deeper no-JS audit: installed Chrome/Edge, offline files, real clicks and keys.
No page content/styles are injected. JS evaluation reads the DOM as DevTools does.
"""
import argparse
import hashlib
import json
import re
from datetime import datetime
from itertools import combinations
from pathlib import Path
from urllib.parse import urljoin, unquote
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGES = ['index','scheduling','appointment']
WIDTHS = [360,768,1280]

def lum(rgb):
    values = [v/255 for v in rgb]
    return sum(weight*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v,weight in zip(values,[.2126,.7152,.0722]))

def contrast(fg,bg):
    a,b=sorted([lum(fg),lum(bg)])
    return round((b+.05)/(a+.05),2)

def parse_rgb(value):
    return [float(v) for v in re.findall(r'[\d.]+',value)[:3]]

def tab_until(page,tag,text):
    for step in range(80):
        page.keyboard.press('Tab')
        value=page.evaluate('''() => {const e=document.activeElement,s=getComputedStyle(e),r=e.getBoundingClientRect(); return {tag:e.tagName,text:e.textContent.trim(),id:e.id,outline:s.outlineStyle,outlineWidth:s.outlineWidth,outlineColor:s.outlineColor,top:r.top,bottom:r.bottom};}''')
        if value['tag']==tag and text in value['text']:
            return value
    raise AssertionError(f'Keyboard could not reach {tag}: {text}')

READ_LAYOUT = r"""() => {
 const visible=e=>e.checkVisibility()&&e.getBoundingClientRect().width>0;
 const css=e=>getComputedStyle(e);
 const textElements=[...document.querySelectorAll('body *')].filter(visible).filter(e=>[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
 const backgrounds=e=>{
   let n=e;
   while(n){
     if(n.classList.contains('hero')) return {color:'rgb(84,79,74)',method:'worst-case hero photo + minimum overlay'};
     const b=css(n).backgroundColor;
     if(b!=='rgba(0, 0, 0, 0)'&&b!=='transparent')return {color:b,method:'computed solid background'};
     n=n.parentElement;
   }
   return {color:'rgb(255,255,255)',method:'canvas'};
 };
 const rows=textElements.map(e=>({text:e.textContent.trim().slice(0,90),tag:e.tagName,fg:css(e).color,bg:backgrounds(e)}));
 const regions=[...document.querySelectorAll('.admin-grid > *, .appointment-grid > *, .service-grid > *')].filter(visible).map(e=>{const r=e.getBoundingClientRect();return {name:e.className,left:r.left,right:r.right,top:r.top,bottom:r.bottom};});
 return {
   clientWidth:document.documentElement.clientWidth,
   scrollWidth:document.documentElement.scrollWidth,
   pastRightEdge:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>document.documentElement.clientWidth).map(e=>e.tagName+'.'+e.className),
   clippedFieldValues:[...document.querySelectorAll('input[type=text],textarea')].filter(visible).filter(e=>e.scrollWidth>e.clientWidth||e.scrollHeight>e.clientHeight).map(e=>e.id),
   brokenImages:[...document.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),
   headings:[...document.querySelectorAll('h1,h2,h3')].filter(visible).map(e=>e.textContent.trim()),
   resources:performance.getEntriesByType('resource').map(e=>e.name),
   regions,rows
 };
}"""

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',default='interaction-results.json')
    args=parser.parse_args()
    result={'checkedAt':datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).isoformat(),'mode':'file://; offline=True; JavaScript disabled; no content/style mutation','completed':False,'pages':[],'keyboard':[],'failures':[]}
    result['sha256']={f:hashlib.sha256((ROOT/f).read_bytes()).hexdigest() for f in ['index.html','scheduling.html','appointment.html','styles.css']}
    with sync_playwright() as p:
        for channel in ['chrome','msedge']:
            browser=p.chromium.launch(channel=channel,headless=True)
            for width in WIDTHS:
                context=browser.new_context(java_script_enabled=False,offline=True,viewport={'width':width,'height':900},locale='vi-VN')
                page=context.new_page()
                for name in PAGES:
                    source=(ROOT/f'{name}.html').as_uri()
                    page.goto(source)
                    page.evaluate('document.fonts.ready')
                    page.wait_for_function('Array.from(document.images).every(i=>i.complete)')
                    links=page.locator('a[href]').evaluate_all('(a)=>a.map(e=>e.getAttribute("href"))')
                    clicked=[]
                    for index,target in enumerate(links):
                        page.goto(source)
                        if target=='#main':
                            page.keyboard.press('Tab')
                        page.locator('a[href]').nth(index).click()
                        expected=urljoin(source,target)
                        ok=unquote(page.url)==unquote(expected)
                        clicked.append({'href':target,'pass':ok})
                        if not ok: result['failures'].append(f'{channel}:{name}@{width}: click {target} opened {page.url}')
                    page.goto(source)
                    for summary in page.locator('details > summary').all():
                        summary.click()
                    data=page.evaluate(READ_LAYOUT)
                    data.update({'browser':channel,'version':browser.version,'page':name,'width':width,'linksClicked':clicked})
                    pairs={}
                    for row in data.pop('rows'):
                        key=(row['fg'],row['bg']['color'])
                        if key not in pairs:
                            pairs[key]={'fg':key[0],'bg':key[1],'ratio':contrast(parse_rgb(key[0]),parse_rgb(key[1])),'method':row['bg']['method'],'sample':row['text']}
                    data['computedTextContrast']=list(pairs.values())
                    data['overlappingRegions']=[]
                    for a,b in combinations(data.pop('regions'),2):
                        if min(a['right'],b['right'])-max(a['left'],b['left'])>1 and min(a['bottom'],b['bottom'])-max(a['top'],b['top'])>1:
                            data['overlappingRegions'].append([a['name'],b['name']])
                    for key in ['pastRightEdge','clippedFieldValues','brokenImages','overlappingRegions']:
                        if data[key]:result['failures'].append(f'{channel}:{name}@{width}: {key}={data[key]}')
                    if data['scrollWidth']!=width or data['clientWidth']!=width:result['failures'].append(f'{channel}:{name}@{width}: width mismatch')
                    if any(x['ratio']<4.5 for x in data['computedTextContrast']):result['failures'].append(f'{channel}:{name}@{width}: text contrast below 4.5')
                    if any(u.startswith(('http:','https:')) for u in data['resources']):result['failures'].append(f'{channel}:{name}: external resource')
                    if name=='appointment':
                        button=page.get_by_role('button',name='Thanh toán trực tuyến')
                        before=button.evaluate('(e)=>({bg:getComputedStyle(e).backgroundColor,fg:getComputedStyle(e).color,disabled:e.disabled})')
                        button.hover()
                        after=button.evaluate('(e)=>({bg:getComputedStyle(e).backgroundColor,fg:getComputedStyle(e).color,disabled:e.disabled})')
                        data['disabledPaymentHover']={'before':before,'after':after,'stableAppearance':before==after}
                        if before!=after:result['failures'].append(f'{channel}:appointment@{width}: disabled payment changes to active hover colors')
                    result['pages'].append(data)
                    (ROOT/'checks'/args.output).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
                page.goto((ROOT/'index.html').as_uri())
                skip=tab_until(page,'A','Đến nội dung chính')
                page.keyboard.press('Enter')
                skip_ok=page.url.endswith('#main') and skip['top']>=0 and skip['outline']=='solid'
                hero=tab_until(page,'A','Xem gói chụp')
                # Conservative contrast against the lightest possible hero background.
                focus_ratio=contrast(parse_rgb(hero['outlineColor']),[84,79,74])
                if channel=='chrome' and width==360:
                    page.screenshot(path=str(ROOT/'checks'/('focus-'+args.output.replace('.json','.png'))))
                tab_until(page,'A','Xem studio xử lý yêu cầu')
                page.keyboard.press('Enter')
                page.wait_for_url('**/scheduling.html')
                page.wait_for_load_state('domcontentloaded')
                admin_ok=page.url.endswith('/scheduling.html')
                tab_until(page,'BUTTON','Tạo booking')
                page.keyboard.press('Enter')
                page.wait_for_url('**/appointment.html*')
                page.wait_for_load_state('domcontentloaded')
                appointment_ok=page.url.split('?')[0].endswith('/appointment.html')
                summary=tab_until(page,'SUMMARY','Thanh toán cọc 30%')
                page.keyboard.press('Space')
                opened=page.locator('.payment').get_attribute('open') is not None
                page.keyboard.press('Space')
                closed=page.locator('.payment').get_attribute('open') is None
                keyboard={'browser':channel,'width':width,'skipLink':skip_ok,'heroFocus':hero,'heroFocusContrast':focus_ratio,'indexToScheduling':admin_ok,'submitToAppointment':appointment_ok,'spaceOpensDisclosure':opened,'spaceClosesDisclosure':closed,'disclosureFocusVisible':summary['outline']=='solid'}
                result['keyboard'].append(keyboard)
                if not all([skip_ok,admin_ok,appointment_ok,opened,closed,summary['outline']=='solid']):result['failures'].append(f'{channel}@{width}: keyboard failure')
                if focus_ratio<3:result['failures'].append(f'{channel}@{width}: hero focus contrast {focus_ratio} below 3')
                (ROOT/'checks'/args.output).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
                context.close()
                print(channel,width,'complete',flush=True)
            browser.close()
    result['completed']=True
    (ROOT/'checks'/args.output).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'pageRuns':len(result['pages']),'linksClicked':sum(len(x['linksClicked']) for x in result['pages']),'keyboardFlows':len(result['keyboard']),'failures':result['failures']},ensure_ascii=False,indent=2))
    raise SystemExit(bool(result['failures']))

if __name__=='__main__':
    main()
