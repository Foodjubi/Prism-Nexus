"""Original seamless-ish procedural material surfaces. No external images."""
from PIL import Image,ImageFilter
import math,random
from pathlib import Path
out=Path('assets/v43');out.mkdir(exist_ok=True)
for name,base,accent in [('standard',(216,222,221),(249,250,247)),('volcanic',(42,28,25),(210,95,49)),('snow',(184,211,226),(248,255,255)),('ocean',(19,57,65),(77,163,167))]:
 rng=random.Random(301);w,h=384,192;im=Image.new('RGB',(w,h));pix=im.load()
 for y in range(h):
  for x in range(w):
   v=math.sin(x*.038+math.sin(y*.047)*2)+.55*math.sin(y*.071+x*.013)+.4*math.sin(x*.095-y*.08)
   vein=max(0,1-abs(v)*5)**3; brush=math.sin(y*2.9+x*.006)*.025+rng.uniform(-.035,.035)
   shine=(math.sin(y/h*math.pi)*.09-.035)+brush
   mix=vein*(.27 if name!='volcanic' else .45)
   pix[x,y]=tuple(max(0,min(255,round(b*(1+shine)+(a-b)*mix))) for b,a in zip(base,accent))
 im.save(out/(name+'-material.jpg'),quality=88)
