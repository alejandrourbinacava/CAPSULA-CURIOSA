from PIL import Image, ImageDraw, ImageFont
import json, numpy as np
W,H=1280,720; RED=(238,43,55); INK=(17,17,17)
scenes=[l.rstrip(chr(10)).split(chr(9)) for l in open('per/list.tsv',encoding='utf8') if l.strip()]
labels=["4 horas","8 horas","12 horas","16 horas","24 horas","36 horas","2 días","3 días","5 días","1 semana"]
# paleta apagada al estilo de la competencia
muted=["#B5473F","#D08A3A","#6E8F45","#4F7FA8","#6E4F8C","#D9B44A","#3F8C8A","#B5607A","#3F4F86","#8C6A4A"]
def recolor(im,old,new,tol=60):
    a=np.array(im.convert('RGB')).astype(int); o=np.array(old); n=np.array(new)
    d=np.sqrt(((a-o)**2).sum(axis=2)); m=d<tol
    a[m]=n; return Image.fromarray(a.astype('uint8'))
h2=lambda c: tuple(int(c[i:i+2],16) for i in (1,3,5))
img=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(img)
t1,t2="SIN COMER ","HORA A HORA"; size=120
while True:
    f=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf',size); w=d.textlength(t1,font=f)+d.textlength(t2,font=f); bb=f.getbbox("SH")
    if w<=W-30 and (bb[3]-bb[1])<=0.15*H: break
    size-=2
TH=int(0.16*H); x=(W-w)/2; ty=(TH-(bb[3]-bb[1]))/2-bb[1]+4
d.text((x,ty),t1,font=f,fill=INK); d.text((x+d.textlength(t1,font=f),ty),t2,font=f,fill=RED)
GAP=8; M=10; D=int((W-2*M-4*GAP)/5); LF=ImageFont.truetype('C:/Windows/Fonts/seguibl.ttf',27); LH=34
top=TH+4; rows=[top, top+D+LH+6]
for k,(sid,col,_) in enumerate(scenes):
    r,c=divmod(k,5); cx=M+c*(D+GAP); cy=rows[r]
    sc=Image.open(f'per/{sid}.png').convert('RGB')
    Z=int(D*1.04); s2=sc.resize((Z,Z),Image.LANCZOS); off=(Z-D)//2; s2=s2.crop((off,off-int(D*0.03),off+D,off+D-int(D*0.03)))
    m=Image.new('L',(D*4,D*4),0); ImageDraw.Draw(m).ellipse((0,0,D*4-1,D*4-1),fill=255); m=m.resize((D,D),Image.LANCZOS)
    img.paste(s2,(cx,cy),m)
    ring=Image.new('RGBA',(D*4,D*4),(0,0,0,0)); ImageDraw.Draw(ring).ellipse((2,2,D*4-3,D*4-3),outline=(17,17,17,255),width=5*4); ring=ring.resize((D,D),Image.LANCZOS); img.paste(ring,(cx,cy),ring)
    lw=d.textlength(labels[k],font=LF); d.text((cx+(D-lw)/2,cy+D+1),labels[k],font=LF,fill=INK)
img.save('miniatura_ayuno_v3.png'); img.save('miniatura_ayuno_v3.jpg',quality=93); img.resize((320,180),Image.LANCZOS).save('miniatura_ayuno_v3_320.png')
s=Image.new('RGB',(1280+40+320,720),(230,230,230)); s.paste(img,(0,0)); s.paste(img.resize((320,180),Image.LANCZOS),(1320,0)); s.save('preview_v3.png')
print(size,D,rows,rows[1]+D+LH)
