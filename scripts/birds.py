"""Curate short phrases from public-domain recordings by G. McGrane.
Only the cleaned, mono delivery track is used at run time.
"""
import hashlib, subprocess
from pathlib import Path
folder = Path('references/audio')
folder.mkdir(exist_ok=True)
species = dict(cardinal='Northern_Cardinal', robin='American_Robin', wren='Carolina_Wren', titmouse='Tufted_Titmouse')

def source(key):
    path=folder/(key+'.ogg')
    if not path.exists():
        name=species[key]+'.ogg'
        digest=hashlib.md5(name.encode()).hexdigest()
        url=f'https://upload.wikimedia.org/wikipedia/commons/{digest[0]}/{digest[:2]}/{name}'
        subprocess.run(['curl','-fsSL','--max-time','40','--retry','2','-o',str(path.with_suffix('.part')),url],check=True)
        path.with_suffix('.part').rename(path)
    return path

# Intervals include natural attacks and tails. Use an independent, local noise
# estimate for each call. The originals vary considerably in wind and gain.
phrases={
 'cardinal':[(48.15,50.52),(70.38,73.44),(99.34,103.28),(124.03,127.23),(158.55,161.17),(184.7,188.36),(223.23,225.63),(252.28,254.87)],
 'robin':[(2.91,6.8),(12.29,16.54),(19.75,23.95),(31.15,33.88),(41.75,44.63)],
 'titmouse':[(.12,2.21),(34.84,36.97),(55.38,57.3),(60.2,63.9),(67.86,69.55),(113.56,115.94),(118.7,120.63)],
 'wren':[(1.22,3.22),(4.62,7.07),(19.14,22.05),(31.46,34.12),(44.5,46.95),(171.29,173.46),(217.42,220.29),(226.89,229.32)]
}

def build():
    import numpy as np
    import json
    from scipy import signal, ndimage
    sr=24000
    def clean(y):
        # Smooth time-frequency attenuation retains natural pitch sweeps.
        f,t,X=signal.stft(y,sr,nperseg=600,noverlap=480)
        power=np.abs(X)**2
        local=ndimage.gaussian_filter(power,(1.2,1.85))
        floor=np.percentile(local,22,axis=1,keepdims=True)
        floor=np.maximum(floor,.000017*local.max())
        gain=local/(local+12*floor)
        gain*=np.clip((f[:,None]-950)/480,0,1)*np.clip((8100-f[:,None])/1850,0,1)
        gain=ndimage.gaussian_filter(gain,(1.1,1.25))
        _,y=signal.istft(X*gain**1.75,sr,nperseg=600,noverlap=480)
        envelope=ndimage.gaussian_filter1d(np.mean(y.reshape(-1,120)**2,axis=1),4)
        y*=np.repeat(envelope/(envelope+envelope.max()*.0012),120)
        y/=max(np.max(np.abs(y))/.68,np.sqrt(np.percentile(envelope,91))/.19)
        fade=np.sin(np.linspace(0,np.pi*.5,int(.14*sr)))**2
        y[:len(fade)]*=fade
        y[-len(fade):]*=fade[::-1]
        return y
    track=[np.zeros(sr//5)]
    clips=[]
    for k,slices in phrases.items():
        raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(source(k)),'-ar',str(sr),'-ac','1','-f','f32le','-'])
        audio=np.frombuffer(raw,dtype='<f4')
        for a,b in slices:
            call=clean(audio[round(a*sr):round(b*sr)])
            clips.append([k,round(sum(map(len,track))/sr,4),round(len(call)/sr,4)])
            track.extend([call,np.zeros(sr//5)])
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','56k','public/assets/birdsong.mp3'],input=np.concatenate(track).astype('<f4').tobytes(),check=True)
    Path('src/calls.json').write_text('[\n '+',\n '.join(map(json.dumps,clips))+'\n]\n')
if __name__=='__main__':build()
