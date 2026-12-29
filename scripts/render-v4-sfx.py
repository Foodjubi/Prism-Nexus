# Procedural original non-musical effects and water caustic texture.
import numpy as np, wave, os, subprocess
from PIL import Image
out=os.path.join(os.path.dirname(__file__),'../assets/v4')
rng=np.random.default_rng(20261229);rate=44100
def sound(name,duration,kind):
 t=np.arange(int(rate*duration))/rate;noise=rng.normal(size=len(t))
 if kind=='wave':
  env=np.sin(np.pi*t/duration)**1.4
  y=np.convolve(noise,np.ones(23)/23,'same')*env*1.1 + .08*np.sin(2*np.pi*(37*t+12*t*t))*env
 elif kind=='wheel':
  y=np.zeros_like(t)
  for start in [0,.17,.34,.54,.79,1.1,1.47,1.94]:
   x=t-start;e=np.maximum(x,0);sig=(np.sin(2*np.pi*1440*e)+.35*np.sin(2*np.pi*2520*e))*np.exp(-45*e)*(x>=0)
   y+=.20*sig
 else:
  y=.22*np.sin(2*np.pi*(460*t+250*t*t))*np.exp(-10*t)*np.sin(np.pi*t/duration)**.4
 y=np.clip(y,-1,1)
 path=os.path.join(out,name+'.wav')
 with wave.open(path,'wb') as w:w.setparams((1,2,rate,len(t),'NONE','not compressed'));w.writeframes((y*32767).astype('<i2').tobytes())
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',path,'-codec:a','libmp3lame','-b:a','80k',os.path.join(out,name+'.mp3')],check=True);os.remove(path)
sound('wave',1.45,'wave');sound('wheel-spin',2.2,'wheel');sound('bubble',.45,'bubble')
# Original shallow-water light caustics, pale enough for readable dark UI text.
h,w=960,640;y,x=np.mgrid[0:h,0:w];u=x/w;v=y/h
a=np.sin(21*u+9*v+2.7*np.sin(v*14));b=np.sin(24*v-8*u+2.5*np.cos(u*14));c=np.exp(-np.abs(a+b)*7)
light=np.clip(.76+.16*(1-v)+.12*c,0,1)
rgb=np.stack([light*.88,light*.98,light],axis=2)
Image.fromarray(np.uint8(rgb*255),'RGB').save(os.path.join(out,'ocean.jpg'),quality=88)
