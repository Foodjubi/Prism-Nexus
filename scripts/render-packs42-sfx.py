import math,random,wave,struct,subprocess,pathlib
out=pathlib.Path(__file__).resolve().parents[1]/"assets/v42"
for name in ["volcanic","snow","peg"]:
 sr=44100;length=.48 if name!="peg" else .12;r=random.Random(name);buf=[]
 for i in range(int(sr*length)):
  t=i/sr;dec=math.exp(-t*(16 if name=="peg" else 7))
  if name=="volcanic":v=(.5*math.sin(2*math.pi*(145*t-55*t*t))+.19*r.uniform(-1,1)+.14*math.sin(2*math.pi*318*t))*dec
  elif name=="snow":v=(.32*math.sin(2*math.pi*1179*t)+.18*math.sin(2*math.pi*1847*t)+.11*r.uniform(-1,1))*dec
  else:v=(.5*math.sin(2*math.pi*950*t)+.25*math.sin(2*math.pi*2300*t))*dec
  buf.append(struct.pack("<h",int(18000*max(-1,min(1,v))*min(1,t/.004))))
 wav=out/(name+".wav")
 with wave.open(str(wav),"wb") as w:w.setparams((1,2,sr,0,"NONE","not compressed"));w.writeframes(b"".join(buf))
 subprocess.run(["ffmpeg","-v","error","-y","-i",str(wav),"-b:a","64k",str(out/(name+".mp3"))],check=True);wav.unlink()
