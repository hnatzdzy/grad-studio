"""Reproducible sRGB contrast calculations for the final CSS palette."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def rgb(color):
    return [int(color[i:i+2],16)/255 for i in [1,3,5]]

def luminance(color):
    values = [v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4 for v in rgb(color)]
    return sum(a*b for a,b in zip(values,[0.2126,0.7152,0.0722]))

def ratio(fg,bg):
    a,b=sorted([luminance(fg),luminance(bg)])
    return round((b+0.05)/(a+0.05),2)

pairs=[]
for bg in ['#faf6f0','#fffdfa','#f1e8dc']:
    for fg in ['#2b2118','#6d6054','#83551f','#744d1b']:
        pairs.append((fg,bg,'body, labels, links, or disabled controls'))
for bg in ['#fffdf9','#fffdfa']:
    for fg in ['#7b746d','#8b7149','#8e6126','#756e67']:
        pairs.append((fg,bg,'booking page text (prototype colour, lightened only as far as 4.5:1 allows)'))
pairs.append(('#756e67','#faf6f0','booking page muted text on the cream page background'))
pairs.append(('#8e6126','#f4ece3','booking page shoot icon on its tinted circle'))
pairs += [('#ffffff','#83551f','primary button and sent message'),('#ffffff','#744d1b','hovered primary button'),('#c9a46a','#2b2118','hero gold on espresso'),('#365b3c','#e9efdf','success notice'),('#963c2c','#faeee8','conflict notice'),('#ffffff','#2b2118','selected day and flow step'),('#ffffff','#403121','hero secondary button hover'),('#ffffff','#544f4a','hero white text, conservative bound'),('#e6bc7c','#544f4a','hero gold text, conservative bound')]
pairs += [('#6d6054','#f4ece3','studio form labels on the form panel'),('#83551f','#f4ece3','studio topic pill and eyebrow on the form panel'),('#963c2c','#f0c9bd','studio clash slot text on its darker stripe'),('#2b2118','#e2d3bf','studio agreed slot text'),('#83551f','#efe6d8','studio selected conversation text'),('#6d6054','#efe6d8','studio selected conversation preview'),('#365b3c','#e9efdf','studio agreed pill'),('#83551f','#faf6f0','studio advising pill')]
result = {'method':'WCAG sRGB luminance contrast, threshold 4.5:1 for every solid palette pair. Text over the photo hero is measured separately from real rendered pixels by scripts/check_hero_contrast.py (checks/hero-contrast.json); the two hero rows below are an older conservative bound kept for reference.', 'pairs':[{'foreground':f,'background':b,'use':u,'ratio':ratio(f,b),'pass':ratio(f,b)>=4.5} for f,b,u in pairs]}
(ROOT/'checks/contrast-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(result,indent=2))
assert all(row['pass'] for row in result['pairs'])
