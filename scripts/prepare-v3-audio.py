import json,wave,numpy as np,subprocess,sys,os
jobs=json.load(open(sys.argv[1]));index=0;tracks=[]
for j in jobs:
 d=2 if j['sfx'] else 23 if j['key']=='electro' else 24 if j['key']=='orchestra' else 25
 with wave.open(j['path'],'rb') as w:
  sr=w.getframerate();nchan=w.getnchannels(); a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(float).reshape(-1,nchan)/32768
  for i,name in enumerate(j['pieces']):
   seg=a[int(i*d*sr):int((i*d+d)*sr)]; sec=np.array([np.sqrt(np.mean(seg[k:k+int(sr*.25)]**2)) for k in range(0,len(seg),int(sr*.25))]);active=np.where(sec>.012)[0]
   if len(active)==0:
    print('SILENT',j['key'],name);continue
   start=max(0,active[0]*.25-.10);end=min(d,(active[-1]+1)*.25+.12); dur=end-start
   if j['sfx']:out='assets/v3/audio/fx-'+str(i)+'.mp3'
   else:out='assets/v3/audio/track-'+str(index).zfill(2)+'.mp3'
   fade=min(.6,dur/4) if not j['sfx'] else min(.025,dur/5)
   filt=f'afade=t=in:st=0:d={fade},afade=t=out:st={max(0,dur-fade)}:d={fade}'
   subprocess.run(['ffmpeg','-v','error','-y','-ss',str(i*d+start),'-i',j['path'],'-t',str(dur),'-af',filt,'-codec:a','libmp3lame','-b:a','112k','-ar','44100',out],check=True)
   subprocess.run(['ffmpeg','-v','error','-i',out,'-f','null','-'],check=True)
   print(j['key'],i,round(dur,1),'sec','RMS',round(float(np.sqrt(np.mean(seg**2))),3),name,flush=True)
   if not j['sfx']:
    tracks.append({'i':index,'title':name.split(':')[0],'genre':'Jazz' if j['key'].startswith('jazz') else 'Électronique' if j['key']=='electro' else 'Orchestral','seconds':round(dur,1),'path':out});index+=1
open('assets/v3/audio/tracks.json','w').write(json.dumps(tracks,ensure_ascii=False,indent=2))
