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
for bg in ['#faf7f2','#fffdfa','#f0e7db']:
    for fg in ['#30261e','#6d6054','#83551f','#614016']:
        pairs.append((fg,bg,'body, labels, links, or disabled controls'))
pairs += [('#ffffff','#83551f','primary button and sent message'),('#ffffff','#614016','hovered primary button'),('#365b3c','#e9efdf','success notice'),('#963c2c','#faeee8','conflict notice'),('#ffffff','#30261e','selected day and flow step'),('#ffffff','#403121','hero secondary button hover'),('#ffffff','#544f4a','hero white text, conservative bound'),('#e6bc7c','#544f4a','hero gold text, conservative bound')]
result = {'method':'WCAG sRGB luminance contrast, threshold 4.5:1 for every text pair (including large headings). Hero bound blends the brightest possible photo pixel (white) with the minimum overlay opacity 0.76 and rgb(30,23,17), rounded upward to #544f4a. All other backgrounds are solid.', 'pairs':[{'foreground':f,'background':b,'use':u,'ratio':ratio(f,b),'pass':ratio(f,b)>=4.5} for f,b,u in pairs]}
(ROOT/'checks/contrast-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(result,indent=2))
assert all(row['pass'] for row in result['pairs'])
