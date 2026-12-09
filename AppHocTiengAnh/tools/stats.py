"""In thống kê nội dung từng bài (content/*.json)."""
import json,glob,os,sys,collections
sys.stdout.reconfigure(encoding='utf-8')
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in sorted(glob.glob(os.path.join(ROOT,'content','*.json'))):
    d=json.load(open(f,encoding='utf-8'))
    src=collections.Counter(); its=collections.Counter(); types=collections.Counter()
    for e in d.get('exercises',[]):
        n=len(e.get('pairs',e.get('items',[]))); src[e.get('src')]+=1; its[e.get('src')]+=n; types[e.get('type')]+=1
    tr=sorted({b.get('track') for L in d.get('lessons',[]) for b in L.get('blocks',[]) if b.get('track')})
    print(f"{d['id']:>3} {d.get('title','')[:28]:28} vocab={len(d.get('vocab',[])):3} gram={len(d.get('grammar',[]))} lessons={len(d.get('lessons',[]))} blocks={sum(len(L.get('blocks',[])) for L in d.get('lessons',[]))} ex={dict(src)} items={dict(its)} types={dict(types)} tracks={tr}")
