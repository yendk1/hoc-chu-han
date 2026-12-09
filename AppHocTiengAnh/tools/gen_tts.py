"""Tạo file MP3 (giọng Microsoft Neural qua edge-tts) cho mọi từ / câu trong data/tts_jobs.json.

Cách dùng:   pip install edge-tts
             python tools/build.py      # tạo danh sách câu
             python tools/gen_tts.py    # chỉ tạo file còn thiếu
Tên file = băm FNV-1a của "ngôn ngữ|giọng|câu" — trùng với hàm E6.audioId trong js/core.js.
"""
import asyncio, json, os, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from build import VOICES  # noqa: E402


def fnv(s, seed):
    h = seed
    for b in s.encode('utf-8'):
        h ^= b
        h = (h * 16777619) & 0xFFFFFFFF
    return '%08x' % h


def audio_id(text, lang, vo):
    s = f'{lang}|{VOICES.get(vo or lang, VOICES[lang])}|{text}'
    return fnv(s, 0x811c9dc5) + fnv(s, 0x050c5d1f)


async def one(sem, lang, vo, text, stats):
    path = os.path.join(ROOT, 'audio', lang, audio_id(text, lang, vo) + '.mp3')
    if os.path.exists(path) and os.path.getsize(path) > 0:
        stats['skip'] += 1; return
    rate = '-8%' if lang == 'en' else '+0%'
    if lang == 'en' and len(text.split()) <= 3: rate = '-15%'      # từ đơn đọc chậm, rõ
    async with sem:
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text, VOICES.get(vo, VOICES[lang]), rate=rate).save(path)
                if os.path.getsize(path) > 0:
                    stats['ok'] += 1
                    if stats['ok'] % 200 == 0: print('  …', stats['ok'], flush=True)
                    return
            except Exception as e:  # mạng chập chờn → thử lại
                err = e
            await asyncio.sleep(1 + attempt * 2)
        stats['fail'] += 1
        print('  ✗', lang, vo, text[:60], err if 'err' in dir() else '')
        if os.path.exists(path) and os.path.getsize(path) == 0: os.remove(path)


async def main():
    jobs = json.load(open(os.path.join(ROOT, 'data', 'tts_jobs.json'), encoding='utf-8'))
    for lang in ('en', 'vi'):
        os.makedirs(os.path.join(ROOT, 'audio', lang), exist_ok=True)
    stats = {'ok': 0, 'skip': 0, 'fail': 0}
    sem = asyncio.Semaphore(8)
    await asyncio.gather(*(one(sem, l, v, t, stats) for l, v, t in jobs))
    print(f'Tạo mới {stats["ok"]}, đã có {stats["skip"]}, lỗi {stats["fail"]} / {len(jobs)}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    asyncio.run(main())
