"""Generate original high-resolution procedural landscape layers. No external imagery."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np, math,random,os
out=os.path.join(os.path.dirname(__file__),'../assets/v51');os.makedirs(out,exist_ok=True)
W,H=900,540
rng=np.random.default_rng(5151)
def noise(w,h,scales=(8,20,50,100),amp=(.52,.25,.14,.09)):
    res=np.zeros((h,w),np.float32)
    for s,a in zip(scales,amp):
        z=Image.fromarray(np.uint8(rng.random((max(2,int(s*h/w)),s))*255))
        res+=np.asarray(z.resize((w,h),Image.Resampling.BICUBIC),np.float32)/255*a
    return res
def gradient(top,bottom):
    t=np.linspace(0,1,H)[:,None,None]
    return np.broadcast_to(np.array(top)[None,None,:]*(1-t)+np.array(bottom)[None,None,:]*t,(H,W,3)).copy()
def rgb(a):return Image.fromarray(np.uint8(np.clip(a,0,255)),'RGB')
def terrain(theme,colors):
    top,bottom,far,mid,near=colors
    a=gradient(top,bottom);n=noise(W,H)
    a+=((n-.5)*8)[:,:,None]
    im=rgb(a);d=ImageDraw.Draw(im);r=random.Random(theme)
    # Layered ridgelines: distant mist, angular high peaks, near vegetation or rock.
    for layer,(col,y,scale) in enumerate([(far,300,88),(mid,380,112),(near,470,72)]):
        pts=[(-20,H)]
        for x in range(-20,W+40,15):
            yy=y+scale*(.48*math.sin(x/87+layer*2)+.32*math.sin(x/31+layer*4)+.20*r.uniform(-1,1))
            if theme=='snow' and layer<2:yy-=abs(math.sin(x/43))*35
            pts.append((x,yy))
        pts.append((W+20,H));d.polygon(pts,fill=col)
        if theme=='snow' and layer<2:
            for i in range(2,len(pts)-3,7):
                x,y=pts[i];d.polygon([(x-30,y+22),(x,y-8),(x+31,y+23),(x+6,y+16),(x-4,y+29)],fill=(222,238,244))
        if layer==2:
            for j in range(160):
                x=r.randrange(W);yy=r.randrange(470,H);shade=tuple(max(0,min(255,c+r.randrange(-13,15))) for c in col)
                d.ellipse((x,yy,x+r.randrange(2,15),yy+r.randrange(1,5)),fill=shade)
    im.save(os.path.join(out,theme+'-terrain.jpg'),quality=92,optimize=True)
for theme,cols in {
 'standard':((18,72,126),(188,226,240),(87,138,150),(48,101,83),(30,70,55)),
 'snow':((35,86,142),(223,243,250),(130,170,191),(83,131,152),(178,211,228)),
 'volcanic':((37,21,38),(236,124,70),(109,72,67),(80,44,43),(48,27,26)),
 'ocean':((5,91,116),(166,226,219),(45,118,129),(25,102,105),(9,63,78))
}.items():terrain(theme,cols)
for name,top,bottom in [('sky',(28,103,182),(172,223,246)),('highsky',(12,41,95),(124,187,230)),('atmosphere',(8,12,35),(57,122,200)),('space',(4,7,23),(17,26,58)),('galaxy',(10,8,33),(28,15,53)),('moon',(4,8,24),(26,33,50))]:
    a=gradient(top,bottom);n=noise(W,H);yy,xx=np.mgrid[0:H,0:W]
    if name in ('space','galaxy','moon'):
        if name=='galaxy':
            band=np.exp(-((yy-(H*.73-xx*.30))/100)**2)*np.clip((n-.25)*2,0,1)
            a+=band[:,:,None]*np.array([93,52,145])[None,None,:]
            a+=np.exp(-((yy-H*.38)/90)**2)[:,:,None]*np.array([12,25,40])[None,None,:]
        im=rgb(a);d=ImageDraw.Draw(im);r=random.Random(name)
        for i in range(350):
            x,y=r.randrange(W),r.randrange(H);v=r.randint(65,240);size=2 if i%31==0 else 1;d.ellipse((x,y,x+size,y+size),fill=(v,v,min(255,v+12)))
        if name=='moon':
            radius=134;cx,cy=686,170;z=np.sqrt(np.clip(1-((xx-cx)/radius)**2-((yy-cy)/radius)**2,0,1))
            mask=(xx-cx)**2+(yy-cy)**2<radius**2
            grey=80+120*z+40*(n-.5);moon=np.stack([grey,grey*1.02,grey*1.09],axis=-1).clip(0,255).astype('uint8')
            layer=Image.fromarray(moon,'RGB');im.paste(layer,(0,0),Image.fromarray(np.uint8(mask)*255,'L'))
    else:
        a+=((n-.5)*10)[:,:,None];im=rgb(a)
    im.save(os.path.join(out,name+'.jpg'),quality=92,optimize=True)
# Tileable volumetric cloud strips: multiple chromatic noise octaves and feathered alpha.
for name in ['clouds-far','clouds-near']:
    cw,ch=900,260;yy,xx=np.mgrid[0:ch,0:cw];n=noise(cw,ch,scales=(9,22,55,120),amp=(.48,.29,.15,.08))
    blob=np.zeros((ch,cw))
    for k in range(11):
        x=(k*104+20)%cw;y=ch*(.42+.13*math.sin(k*2));rx=74+28*math.sin(k+1);ry=42+20*math.cos(k)
        dx=np.minimum(abs(xx-x),cw-abs(xx-x))
        blob=np.maximum(blob,np.exp(-((dx/rx)**2+((yy-y)/ry)**2)*.7))
    alpha=np.clip((blob*.74+n*.75-.64)*4.0,0,1)
    alpha*=np.clip((yy-5)/18,0,1)*np.clip((ch-yy-4)/18,0,1)
    light=np.clip(222+33*n-48*yy/ch,0,255)
    layers=np.stack([light*.98,light,light*1.025,alpha*(160 if name=='clouds-far' else 235)],axis=-1)
    Image.fromarray(layers.clip(0,255).astype('uint8'),'RGBA').save(os.path.join(out,name+'.png'),optimize=True)
