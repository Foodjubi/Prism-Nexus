from PIL import Image,ImageDraw,ImageFont
import math,os
root=os.path.join(os.path.dirname(__file__),'../assets/v4')
S=768;cx=cy=S/2;n=Image.new('RGBA',(S,S));p=n.load()
for y in range(S):
 for x in range(S):
  r=math.hypot(x-cx,y-cy);a=(math.degrees(math.atan2(y-cy,x-cx))+112.5)%360;i=int(a//45)
  if r>379:continue
  if r>353:
   v=int(155+65*math.cos(r*.32)+28*math.cos(math.radians(a*2)));c=(max(20,min(255,v)),max(25,min(255,v+5)),max(26,min(255,v+7)),255)
  elif r>338:c=(46,51,54,255)
  elif r>86:
   q=(a%45)/45
   if q<.013 or q>.987:c=(209,218,220,255)
   else:
    base=[(230,232,230),(40,49,54),(205,215,215),(56,73,78),(225,229,226),(33,46,54),(189,200,202),(63,94,98)][i]
    k=.88+.16*(1-r/338)+.065*math.cos(math.radians(a*3));c=tuple(min(255,max(0,int(v*k))) for v in base)+(255,)
  else:
   v=int(152+72*math.sin(r*.15));c=(v,min(v+8,255),min(v+11,255),255)
  p[x,y]=c
d=ImageDraw.Draw(n);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',31)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
for i,t in enumerate(['5K','7,5K','10K','15K','25K','50K','100K','AURA']):
 a=math.radians(-90+i*45);x=cx+235*math.cos(a);y=cy+235*math.sin(a);d.text((x,y),t,font=font,anchor='mm',fill=(20,28,30) if i%2==0 else (246,246,243))
for i in range(32):
 a=math.radians(i*360/32);x=cx+365*math.cos(a);y=cy+365*math.sin(a);d.ellipse((x-3,y-3,x+3,y+3),fill=(255,247,218))
d.ellipse((cx-72,cy-72,cx+72,cy+72),fill=(38,49,55),outline=(205,212,214),width=4);d.text((cx,cy-9),'PRISM',font=font,anchor='mm',fill='white');d.text((cx,cy+22),'N E X U S',font=small,anchor='mm',fill=(204,217,222))
n.save(os.path.join(root,'wheel.png'),optimize=True)
