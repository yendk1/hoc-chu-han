"""Gộp dữ liệu bài học (content/*.json) thành file JS cho app và danh sách câu cần tạo âm thanh.

Cách dùng:   python tools/build.py            # tạo data/index.js, data/u*.js, data/tts_jobs.json
             python tools/build.py --check    # chỉ kiểm tra dữ liệu, in cảnh báo
Sau đó:      python tools/gen_tts.py           # tạo file MP3 còn thiếu (cần: pip install edge-tts)
"""
import json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONTENT, DATA = os.path.join(ROOT, 'content'), os.path.join(ROOT, 'data')
CHECK_ONLY = '--check' in sys.argv

VOICES = {
    'en': 'en-GB-SoniaNeural',   # giọng mặc định: từ, câu ví dụ, bài đọc
    'm': 'en-GB-RyanNeural',     # nam
    'g': 'en-GB-MaisieNeural',   # bạn gái nhỏ
    'f': 'en-GB-LibbyNeural',    # nữ (cô giáo, mẹ…)
    't': 'en-GB-ThomasNeural',   # nam 2
    'vi': 'vi-VN-HoaiMyNeural',
}
UNIT_LOOK = {
    1: ('🏫', '#2f6fed'), 2: ('🏠', '#f78c1f'), 3: ('🤝', '#e84393'), 4: ('🏘️', '#06a77d'),
    5: ('🏞️', '#16a085'), 6: ('🧧', '#e5484d'), 7: ('📺', '#8e44ad'), 8: ('⚽', '#0aa1c2'),
    9: ('🌍', '#d4a017'), 10: ('🚀', '#5f6caf'), 11: ('♻️', '#2fbf71'), 12: ('🤖', '#6b7392'),
}
ORDER = [1, 2, 3, 'R1', 4, 5, 6, 'R2', 7, 8, 9, 'R3', 10, 11, 12, 'R4']

MALE = set('''phong duy nick nam minh khang tom mark hung duong mike jack ben phuc kien hai long quan bill paul peter daniel max huy son tuan bao
tony john david kevin dad father grandpa grandfather mr boy man waiter policeman tim jim harry james oliver tung dung hieu vinh hoang dat trung
quang thanh tai lam khoa nguyen bob ken carlos tommy adam robert michael chris alex sam dave ali'''.split())
FEMALE = set('''vy mai mi elena linh hoa lan ann anna chau trang ha nga mira lucy linda alice susan kate lisa mary sarah emma thu ngoc huong
mum mother mom grandma grandmother mrs ms miss girl woman hien tien phuong thao yen nhung my nhi giang quynh hanh van huyen jane amy laura
sophie jenny julia helen nancy rose anne lily mia sue tina hana kim'''.split())
ADULT = re.compile(r'^(mr|mrs|ms|miss|teacher|mum|mother|mom|dad|father|grand|interviewer|presenter|host|guide|reporter|tour|shop|waiter|man|woman|travel|agent|announcer|dr|doctor)', re.I)


def plain(s):
    s = re.sub(r'<[^>]+>', '', str(s or '')).replace('**', '')
    return re.sub(r'\s+', ' ', s).strip()


def tts_text(s):
    s = re.sub(r'_{2,}', ' ... ', plain(s))
    return re.sub(r'\s+', ' ', s).strip()


def voice_for(sp, order):
    name = re.sub(r'[^a-z ]', '', (sp or '').lower()).strip()
    first = name.split(' ')[0] if name else ''
    if ADULT.match(name):
        return 'f' if re.match(r'^(mrs|ms|miss|mum|mother|mom|grand(ma|mother)|woman)', name) else ('m' if re.match(r'^(mr|dad|father|grand(pa|father)|man)', name) else 'f')
    if first in MALE:
        return 'm'
    if first in FEMALE:
        return 'g'
    return ['m', 'g', 't', 'f'][order % 4]


class Jobs:
    def __init__(self):
        self.seen, self.list = set(), []

    def add(self, text, lang='en', vo=None):
        t = tts_text(text)
        if not t or not re.search(r'[A-Za-zÀ-ỹ]', t):
            return
        if lang == 'en' and re.search(r'\(\d+\)|\.\.\.', t):   # câu có chỗ trống → không đọc
            return
        key = (lang, vo or lang, t)
        if key not in self.seen:
            self.seen.add(key)
            self.list.append([lang, vo or lang, t])


def warn(msg):
    print('  ⚠', msg)


def check_ex(ex, where):
    t = ex.get('type')
    items = ex.get('items', [])
    if t == 'match':
        p = ex.get('pairs', [])
        if len(p) < 2: warn(f'{where}: match < 2 pairs')
        if len({x[0] for x in p}) != len(p) or len({x[1] for x in p}) != len(p): warn(f'{where}: match has duplicate sides')
        return
    if t not in ('mcq', 'fill', 'tf', 'order', 'rewrite', 'sort', 'speak'):
        warn(f'{where}: unknown type {t}')
    if not items: warn(f'{where}: no items')
    for k, it in enumerate(items):
        w = f'{where}#{k + 1}'
        if t == 'mcq':
            if not isinstance(it.get('a'), int) or not (0 <= it['a'] < len(it.get('opts', []))): warn(f'{w}: bad mcq answer')
        elif t == 'fill':
            if not it.get('a'): warn(f'{w}: fill without answers')
            if not isinstance(it.get('a'), list): it['a'] = [it['a']]
            if str(it.get('q', '')).count('___') == 0 and not re.search(r'_{3,}', str(it.get('q', ''))): warn(f'{w}: fill without ___')
            if len(re.findall(r'_{3,}', str(it.get('q', '')))) > 1: warn(f'{w}: fill with >1 blanks')
        elif t == 'tf':
            if not isinstance(it.get('a'), bool): warn(f'{w}: tf answer not bool')
        elif t == 'order':
            if not it.get('a'): warn(f'{w}: order without a')
        elif t == 'rewrite':
            if not it.get('a'): warn(f'{w}: rewrite without a')
            if not isinstance(it.get('a'), list): it['a'] = [it['a']]
        elif t == 'sort':
            if not isinstance(it, list) or it[1] not in ex.get('groups', []): warn(f'{w}: sort item group mismatch {it}')


def process(d, jobs):
    uid = d['id']
    where = f'unit {uid}'
    # từ vựng
    seen = set()
    for v in d.get('vocab', []):
        if v['w'].lower() in seen: warn(f'{where}: duplicate vocab {v["w"]}')
        seen.add(v['w'].lower())
        jobs.add(v['w']); jobs.add(v.get('vi'), 'vi')
        for x in v.get('ex', []): jobs.add(x.get('en')); jobs.add(x.get('vi'), 'vi')
        for c in v.get('col', []): jobs.add(c)
        if not v.get('ipa'): warn(f'{where}: {v["w"]} missing ipa')
        if len(v.get('ex', [])) < 2: warn(f'{where}: {v["w"]} has <2 examples')
    for p in d.get('phrases', []): jobs.add(p.get('en')); jobs.add(p.get('vi'), 'vi')
    pr = d.get('pron') or {}
    for s in pr.get('sounds', []):
        for w in s.get('words', []): jobs.add(w)
    for x in pr.get('sentences', []): jobs.add(x.get('en')); jobs.add(x.get('vi'), 'vi')
    if pr.get('tongueTwister'): jobs.add(pr['tongueTwister'].get('en')); jobs.add(pr['tongueTwister'].get('vi'), 'vi')
    for g in d.get('grammar', []):
        for f in g.get('forms', []):
            if f.get('ex'): jobs.add(f['ex'].get('en'))
        for u in g.get('uses', []):
            if u.get('ex'): jobs.add(u['ex'].get('en'))
        for m in g.get('mistakes', []): jobs.add(m.get('right'))
        for k, ex in enumerate(g.get('practice', [])): check_ex(ex, f'{where} grammar {g.get("id")} p{k}')
    mm = d.get('mindmap') or {}
    if mm:
        jobs.add(mm.get('center'))
        for b in mm.get('branches', []):
            jobs.add(re.sub(r'^[^A-Za-z]+', '', b.get('label', '')))
            for it in b.get('items', []): jobs.add(it)
    # bài học: gán giọng cho từng nhân vật
    tracks = set()
    for L in d.get('lessons', []):
        for b in L.get('blocks', []):
            if b.get('track'): tracks.add(b['track'])
            if b.get('kind') == 'dialogue':
                sps = []
                for ln in b.get('lines', []):
                    sp = ln.get('sp') or ''
                    if sp not in sps: sps.append(sp)
                vmap, used = {}, []
                for i, sp in enumerate(sps):
                    v = voice_for(sp, i)
                    if v in used:   # 2 người cùng giới → đổi giọng thứ hai
                        alt = {'m': 't', 'g': 'f', 'f': 'g', 't': 'm'}[v]
                        v = alt if alt not in used else v
                    used.append(v); vmap[sp] = v
                for ln in b.get('lines', []):
                    ln['vo'] = vmap.get(ln.get('sp') or '', 'en')
                    jobs.add(ln.get('en'), 'en', ln['vo']); jobs.add(ln.get('vi'), 'vi')
                    for w in re.findall(r"[A-Za-z][A-Za-z'’-]*", plain(ln.get('en'))): jobs.add(w)
            for key in ('paras', 'items'):
                for p in b.get(key, []) or []:
                    jobs.add(p.get('en')); jobs.add(p.get('vi'), 'vi')
                    for w in re.findall(r"[A-Za-z][A-Za-z'’-]*", plain(p.get('en'))): jobs.add(w)
    for k, ex in enumerate(d.get('exercises', [])):
        check_ex(ex, f'{where} ex{k} [{ex.get("src")}] {ex.get("sec", "")}')
        if ex.get('track'): tracks.add(ex['track'])
        p = ex.get('passage')
        if p and not re.search(r'_{2,}|\(\d+\)', p.get('en', '')): jobs.add(p.get('en'))
        if ex.get('type') == 'speak':
            for it in ex.get('items', []):
                for m in it.get('model', []) or []: jobs.add(m.get('en')); jobs.add(m.get('vi'), 'vi')
        if ex.get('type') in ('order', 'match', 'mcq'):
            for it in ex.get('items', []) if ex.get('type') == 'order' else []:
                jobs.add(it.get('a'))
            for pr_ in ex.get('pairs', []) if ex.get('type') == 'match' else []:
                if re.match(r'^[A-Za-z]', plain(pr_[0])): jobs.add(pr_[0])
    return sorted(tracks)


def main():
    files = {}
    for f in glob.glob(os.path.join(CONTENT, '*.json')):
        if os.path.basename(f) == 'gloss.json':
            continue
        d = json.load(open(f, encoding='utf-8'))
        files[str(d['id'])] = d
    jobs = Jobs()
    index = {'ver': 0, 'voices': VOICES, 'units': [], 'words': []}
    os.makedirs(DATA, exist_ok=True)
    for key in ORDER:
        d = files.get(str(key))
        if not d:
            print(f'(chưa có dữ liệu {key})'); continue
        print('•', key, d.get('title'))
        tracks = process(d, jobs)
        review = str(key).startswith('R')
        nEx = len(d.get('exercises', [])) + sum(len(g.get('practice', [])) for g in d.get('grammar', []))
        nItems = sum(len(e.get('pairs', e.get('items', []))) for e in d.get('exercises', []))
        emoji, color = ('📝', '#c77d00') if review else UNIT_LOOK.get(int(key), ('📘', '#2f6fed'))
        fname = f'u{key}.js'
        index['units'].append({
            'id': d['id'], 'kind': 'review' if review else 'unit', 'vol': d.get('vol', 1), 'file': fname,
            'title': d.get('title'), 'titleVi': d.get('titleVi'), 'emoji': emoji, 'color': color,
            'nVocab': len(d.get('vocab', [])), 'nEx': nEx, 'nItems': nItems, 'tracks': tracks,
            'grammar': [{'title': g.get('title'), 'titleVi': g.get('titleVi'), 'emoji': g.get('emoji')} for g in d.get('grammar', [])],
        })
        if not review:
            for v in d.get('vocab', []):
                ex0 = (v.get('ex') or [{}])[0]
                index['words'].append([v['w'], v.get('vi', ''), v.get('ipa', ''), d['id'], v.get('emoji', ''), v.get('pos', ''), ex0.get('en', ''), ex0.get('vi', ''), v.get('mem', '')])
        if not CHECK_ONLY:
            with open(os.path.join(DATA, fname), 'w', encoding='utf-8') as fo:
                fo.write('E6.register(' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ');\n')
    # Từ điển mọi từ trong bài (bảng tra khi chạm vào từ): content/gloss.json → data/gloss.js
    gloss = {}
    gpath = os.path.join(CONTENT, 'gloss.json')
    if os.path.exists(gpath):
        gloss = json.load(open(gpath, encoding='utf-8'))
        for k, v in gloss.items():
            if not (isinstance(v, list) and len(v) == 4):
                print('  ⚠ gloss sai định dạng:', k)
            jobs.add('I' if k == 'i' else k)
    if CHECK_ONLY:
        print('Số câu cần âm thanh:', len(jobs.list)); return
    import hashlib
    gtxt = json.dumps(gloss, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    with open(os.path.join(DATA, 'gloss.js'), 'w', encoding='utf-8') as fo:
        fo.write('window.ENG6_GLOSS = ' + gtxt + ';\n')
    index['ver'] = hashlib.md5((json.dumps(index, ensure_ascii=False) + gtxt).encode()).hexdigest()[:8]
    with open(os.path.join(DATA, 'index.js'), 'w', encoding='utf-8') as fo:
        fo.write('window.ENG6_INDEX = ' + json.dumps(index, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(DATA, 'tts_jobs.json'), 'w', encoding='utf-8') as fo:
        json.dump(jobs.list, fo, ensure_ascii=False)
    print(f'Xong: {len(index["units"])} bài, {len(index["words"])} từ, {len(jobs.list)} câu cần âm thanh → data/')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
