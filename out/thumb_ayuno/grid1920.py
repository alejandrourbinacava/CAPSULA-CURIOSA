# cuadrícula 1920x1080 (la de la miniatura) con un círculo destacado opcional
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import sys
hi=int(sys.argv[1]) if len(sys.argv)>1 else -1; out=sys.argv[2] if len(sys.argv)>2 else 'grid.png'
S=1.5; W,H=1920,1080; RED=(238,43,55); INK=(17,17,17)
scenes=[l.rstrip(chr(10)).split(chr(9)) for l in open('per/list.tsv',encoding='utf8') if l.strip()]
labels=["4 horas","8 horas","12 horas","16 horas","24 horas","36 horas","2 días","3 días","5 días","1 semana"]
img=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(img)
f=ImageFont.truetype('C:/Windows/Fonts/ariblk.ttf',int(84*S)); t1,t2="SIN COMER ","HORA A HORA"
w=d.textlength(t1,font=f)+d.textlength(t2,font=f); bb=f.getbbox("SH"); TH=int(0.16*H); x=(W-w)/2; ty=(TH-(bb[3]-bb[1]))/2-bb[1]+6
d.text((x,ty),t1,font=f,fill=INK); d.text((x+d.textlength(t1,font=f),ty),t2,font=f,fill=RED)
GAP=int(8*S); M=int(10*S); D=int((W-2*M-4*GAP)/5); LF=ImageFont.truetype('C:/Windows/Fonts/seguibl.ttf',int(27*S)); LH=int(34*S)
top=TH+6; rows=[top, top+D+LH+9]; centers=[]
for k,(sid,col,_) in enumerate(scenes):
    r,c=divmod(k,5); cx=M+c*(D+GAP); cy=rows[r]; centers.append((cx+D/2,cy+D/2))
    sc=Image.open(f'per/{sid}.png').convert('RGB'); Z=int(D*1.04); s2=sc.resize((Z,Z),Image.LANCZOS); off=(Z-D)//2; s2=s2.crop((off,off-int(D*0.03),off+D,off+D-int(D*0.03)))
    if hi>=0 and k!=hi: s2=ImageEnhance.Color(ImageEnhance.Brightness(s2).enhance(0.75)).enhance(0.35)
    m=Image.new('L',(D*4,D*4),0); ImageDraw.Draw(m).ellipse((0,0,D*4-1,D*4-1),fill=255); m=m.resize((D,D),Image.LANCZOS)
    img.paste(s2,(cx,cy),m)
    ring=Image.new('RGBA',(D*4,D*4),(0,0,0,0)); col=(238,43,55,255) if k==hi else (17,17,17,255); wdt=(16 if k==hi else 5)*4
    ImageDraw.Draw(ring).ellipse((2,2,D*4-3,D*4-3),outline=col,width=wdt); ring=ring.resize((D,D),Image.LANCZOS); img.paste(ring,(cx,cy),ring)
    lw=d.textlength(labels[k],font=LF); d.text((cx+(D-lw)/2,cy+D+1),labels[k],font=LF,fill=RED if k==hi else (INK if hi<0 or k==hi else (150,150,150)))
img.save(out); print(out, [ (round(a),round(b)) for a,b in centers[:2]], D)
