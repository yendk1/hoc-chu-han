import zipfile,sys,os,re,wave,lameenc,io
import numpy as np
zips,out=sys.argv[1:-1],sys.argv[-1]
for z in zips:
    vol='1' if 'p 1-' in z or 'Tập 1' in z or 'T\u1eadp 1' in z else '2'
    zf=zipfile.ZipFile(z)
    for n in zf.namelist():
        m=re.search(r'Track (\d+)\.wav$',n)
        if not m: continue
        dst=os.path.join(out,f'v{vol}-t{int(m.group(1)):02d}.mp3')
        if os.path.exists(dst): continue
        w=wave.open(io.BytesIO(zf.read(n)))
        ch,sw,sr,nf=w.getnchannels(),w.getsampwidth(),w.getframerate(),w.getnframes()
        a=np.frombuffer(w.readframes(nf),dtype=np.int16)
        if ch==2: a=((a[0::2].astype(np.int32)+a[1::2])//2).astype(np.int16)
        e=lameenc.Encoder(); e.set_bit_rate(56); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2)
        open(dst,'wb').write(e.encode(a.tobytes())+e.flush())
        print(dst, round(nf/sr,1),'s', flush=True)
