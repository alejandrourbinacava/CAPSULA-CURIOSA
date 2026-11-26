import json,subprocess,sys
ep,video=sys.argv[1],sys.argv[2]
d=json.load(open(f'episodes/{ep}/scenes.json',encoding='utf8'))
bad=[]
for e in d['elements']:
    if e.get('type')!='clip': continue
    b=e['box']; t=(e['in']+0.8+min(e['out'],e['in']+9)-0.4)/2
    x,y,w,h=int(b['cx']-b['w']/2+20),int(b['cy']-b['h']/2+20),int(b['w']-40),int(b['h']-40)
    r=subprocess.run(['ffmpeg','-v','error','-ss',str(t),'-i',video,'-frames:v','1','-vf',f'crop={w}:{h}:{x}:{y},scale=32:18,format=gray','-f','rawvideo','-'],capture_output=True)
    v=r.stdout; m=sum(v)/len(v) if v else -1
    if m<14: bad.append((round(t,1),e['src'].split('/')[-1],round(m)))
print(len(bad),'clips oscuros/negros:'); [print(' ',x) for x in bad]
