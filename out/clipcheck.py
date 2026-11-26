import json,sys,os,subprocess
from PIL import Image
ep=sys.argv[1]; num=ep[:3]
d=json.load(open(f'episodes/{ep}/scenes.json',encoding='utf8'))
cl=[e for e in d['elements'] if e.get('type')=='clip']
items=[]
for e in cl:
    t=round(e['in']+min(1.6,(e['out']-e['in'])*0.6),2); items.append((t,e))
# dedupe times
times=sorted(set(t for t,_ in items))
if '--analyze' not in sys.argv:
    print(' '.join(map(str,times)))
else:
    bad=[]
    for t,e in items:
        f=f"out/qa/cc_{num}_{str(t).replace('.','_')}.png"
        if not os.path.exists(f): continue
        im=Image.open(f).convert('L'); W,H=im.size; s=W/1920
        b=e['box']; x0=int((b['cx']-b['w']/2+15)*s); y0=int((b['cy']-b['h']/2+15)*s); x1=int((b['cx']+b['w']/2-15)*s); y1=int((b['cy']+b['h']/2-15)*s)
        reg=im.crop((x0,y0,x1,y1)); px=list(reg.getdata()); m=sum(px)/len(px)
        if m<9: bad.append((t,e['src'].split('/')[-1],round(m,1)))
    print(ep,len(items),'clips; negros:',bad)
