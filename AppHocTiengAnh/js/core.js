/* English 6 – lõi dùng chung: tiện ích, lưu tiến độ, âm thanh, ôn tập ngắt quãng (SRS), nạp dữ liệu bài. */
(function () {
'use strict';
const E = window.E6 = window.E6 || {};
const IDX = window.ENG6_INDEX || { units: [], words: [] };
E.units = E.units || {};          // dữ liệu từng unit, nạp dần (data/uN.js gọi E6.register)

/* ---------- tiện ích DOM ---------- */
E.$ = (s, r = document) => r.querySelector(s);
E.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
E.esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// cho phép <u>, <b>, <i>, <br> trong dữ liệu, còn lại escape; **đậm** → <b>
E.rich = s => E.esc(s).replace(/&lt;(\/?)(u|b|i|br)&gt;/g, '<$1$2>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
E.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
E.pick = (a, n) => E.shuffle(a).slice(0, n);
E.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
E.debounce = (f, ms) => { let t; return (...x) => { clearTimeout(t); t = setTimeout(() => f(...x), ms); }; };
E.plain = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
// so khớp đáp án: bỏ hoa/thường, dấu câu cuối, khoảng trắng thừa, dấu nháy cong
E.norm = s => E.plain(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/\s*([,.!?;:])\s*/g, '$1 ').replace(/[.!?]+\s*$/, '').replace(/\s+/g, ' ').trim();
E.sameAns = (given, accepted) => { const g = E.norm(given); return [].concat(accepted).some(a => E.norm(a) === g); };

/* ---------- toast & modal ---------- */
let toastT;
E.toast = (msg, ms = 2200) => { const t = E.$('#toast'); t.innerHTML = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); };
/* ---------- nút Back của điện thoại ----------
 * Mỗi lớp nổi (hộp thoại, bảng tra từ) thêm 1 bước lịch sử: bấm Back sẽ đóng lớp đó trước,
 * rồi mới quay về trang trước. Mỗi trang (#/...) là một bước lịch sử riêng nên Back = về trang trước. */
const OV = []; let skipPop = 0;
E.histDepth = () => (history.state && history.state.d) || 0;
E.ovOpen = close => { if (OV.includes(close)) return; OV.push(close); try { history.pushState({ d: E.histDepth(), ov: 1 }, ''); } catch (e) {} };
// lớp nổi được đóng bằng nút trong app → bỏ bước lịch sử của nó
E.ovDone = close => { const i = OV.indexOf(close); if (i < 0) return; OV.splice(i, 1); if (history.state && history.state.ov) { skipPop++; history.back(); } };
E.ovReset = () => { OV.length = 0; };   // chuyển trang: các lớp nổi tự đóng
window.addEventListener('popstate', () => {
  if (skipPop) { skipPop--; return; }
  if (OV.length) { OV.pop()(); return; }
  if (history.state && history.state.ov) history.back();   // bước thừa của lớp nổi đã đóng → lùi tiếp
});
const hideModal = () => { E.$('#modal').hidden = true; document.body.classList.remove('modal-open'); };
E.modal = (title, html, onOpen) => {
  const m = E.$('#modal'); E.$('#modalTitle').innerHTML = title; const b = E.$('#modalBody'); b.innerHTML = html;
  if (m.hidden) { m.hidden = false; E.ovOpen(hideModal); }
  document.body.classList.add('modal-open'); if (onOpen) onOpen(b); return b;
};
// route = true khi đóng do chuyển trang (không lùi lịch sử)
E.closeModal = route => { if (E.$('#modal').hidden) return; hideModal(); if (route) E.ovReset(); else E.ovDone(hideModal); };
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) E.closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !E.$('#modal').hidden) E.closeModal(); });

/* ---------- lưu tiến độ (localStorage) ---------- */
const KEY = 'eng6-v1';
const blank = () => ({ srs: {}, ex: {}, xp: 0, days: {}, streak: { last: '', n: 0 }, seen: {}, set: { showVi: true, rate: 1, autoPlay: true, bilingual: false } });
let S; try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = blank(); }
S.set = Object.assign(blank().set, S.set);
E.state = S;
let saveT; E.save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 150); };
E.today = (off = 0) => { const d = new Date(Date.now() + off * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
E.addXP = n => {
  S.xp += n; const t = E.today(); S.days[t] = (S.days[t] || 0) + n;
  if (S.streak.last !== t) {
    S.streak.n = S.streak.last === E.today(-1) ? S.streak.n + 1 : 1; S.streak.last = t;
  }
  E.save(); E.updateTop();
};
E.updateTop = () => {
  const st = E.$('#streak'), xp = E.$('#xp'); if (!st) return;
  const alive = S.streak.last === E.today() || S.streak.last === E.today(-1);
  st.textContent = '🔥 ' + (alive ? S.streak.n : 0); xp.textContent = '⭐ ' + S.xp;
  const due = E.srsDue().length, b = E.$('#dueBadge'); if (b) { b.hidden = !due; b.textContent = due > 99 ? '99+' : due; }
};

/* ---------- ôn tập ngắt quãng (hộp Leitner) ---------- */
const DAY = 864e5, GAP = [0, 0.007, 1, 3, 7, 15, 30];  // hộp 1 ≈ 10 phút
E.wkey = (u, w) => u + '|' + w;
E.srsGet = k => S.srs[k];
E.srsGrade = (k, ok) => {
  const c = S.srs[k] || { b: 0, d: 0, r: 0, w: 0 };
  if (ok) { c.b = Math.min(c.b + 1, 6); c.r++; } else { c.b = 1; c.w++; }
  c.d = Date.now() + GAP[c.b] * DAY; S.srs[k] = c; E.save(); E.updateTop(); return c;
};
E.srsDue = () => { const now = Date.now(); return Object.keys(S.srs).filter(k => S.srs[k].d <= now); };
E.srsLevel = k => { const c = S.srs[k]; return !c ? 0 : c.b; };   // 0 mới · 1–2 đang học · 3–4 nhớ · 5–6 thuộc lòng
E.wordsOf = u => (IDX.words || []).filter(w => String(w[3]) === String(u));

/* ---------- nạp dữ liệu unit ---------- */
const loading = {};
E.register = d => { E.units[String(d.id)] = d; };
E.loadUnit = id => {
  id = String(id);
  if (E.units[id]) return Promise.resolve(E.units[id]);
  if (loading[id]) return loading[id];
  const meta = (IDX.units || []).find(u => String(u.id) === id);
  if (!meta) return Promise.reject(new Error('Không có bài ' + id));
  return loading[id] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'data/' + meta.file + '?v=' + (IDX.ver || 1);
    s.onload = () => E.units[id] ? ok(E.units[id]) : no(new Error('Dữ liệu lỗi'));
    s.onerror = () => { delete loading[id]; no(new Error('Không tải được dữ liệu (mất mạng?)')); };
    document.head.appendChild(s);
  });
};
E.meta = id => (IDX.units || []).find(u => String(u.id) === String(id));

/* ---------- âm thanh ---------- */
// Tên file = băm FNV của "ngôn ngữ|giọng|câu" (giống tools/build.py)
const enc = new TextEncoder();
function fnv(str, seed) { let h = seed >>> 0; for (const b of enc.encode(str)) { h ^= b; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
const VOICES = IDX.voices || { en: 'en-GB-SoniaNeural', vi: 'vi-VN-HoaiMyNeural' };
E.ttsText = s => E.plain(s).replace(/_{2,}/g, ' ... ').replace(/\s+/g, ' ').trim();
E.audioId = (text, lang, vo) => { const v = VOICES[vo || lang] || VOICES[lang]; const s = lang + '|' + v + '|' + E.ttsText(text); return fnv(s, 0x811c9dc5) + fnv(s, 0x050c5d1f); };
E.audioUrl = (text, lang, vo) => 'audio/' + lang + '/' + E.audioId(text, lang, vo) + '.mp3';

let cur = null, curDone = null, seqToken = 0;
function stopCur() {
  if (cur) { try { cur.pause(); } catch (e) {} cur.onended = cur.onerror = null; cur = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
  const d = curDone; curDone = null; if (d) d(false);
  E.$$('.speaking').forEach(x => x.classList.remove('speaking'));
}
E.stopAudio = () => { seqToken++; stopCur(); };
let voicesCache = null;
function synthVoice(lang) {
  if (!window.speechSynthesis) return null;
  voicesCache = voicesCache && voicesCache.length ? voicesCache : speechSynthesis.getVoices();
  const want = lang === 'vi' ? /^vi/i : /^en[-_](GB|US)/i;
  const list = voicesCache.filter(v => want.test(v.lang));
  return list.find(v => /natural|online|google/i.test(v.name)) || list[0] || null;
}
if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { voicesCache = speechSynthesis.getVoices(); };
function synth(text, lang, rate) {
  return new Promise(done => {
    if (!window.speechSynthesis) { E.toast('Thiết bị không có giọng đọc.'); return done(false); }
    const u = new SpeechSynthesisUtterance(E.ttsText(text)); const v = synthVoice(lang);
    u.lang = lang === 'vi' ? 'vi-VN' : 'en-GB'; if (v) u.voice = v; u.rate = rate;
    u.onend = () => done(true); u.onerror = () => done(false);
    curDone = done; speechSynthesis.speak(u);
  });
}
// phát 1 câu/từ. opts: {lang:'en'|'vi', vo:'m'|'f'|..., rate, el (phần tử để tô sáng)}
E.say = (text, opts = {}) => {
  stopCur(); seqToken++;
  return playOne(text, opts);
};
function playOne(text, opts) {
  const lang = opts.lang || 'en', rate = opts.rate || S.set.rate || 1;
  if (!E.ttsText(text)) return Promise.resolve(true);
  if (opts.el) opts.el.classList.add('speaking');
  const fin = r => { if (opts.el) opts.el.classList.remove('speaking'); return r; };
  return new Promise(done => {
    const a = new Audio(E.audioUrl(text, lang, opts.vo)); cur = a; curDone = done;
    a.playbackRate = rate; if ('preservesPitch' in a) a.preservesPitch = true;
    a.onended = () => { cur = null; curDone = null; done(true); };
    a.onerror = () => { cur = null; curDone = null; synth(text, lang, rate * (lang === 'en' ? 0.9 : 1)).then(done); };
    a.play().catch(err => { if (err && err.name === 'NotAllowedError') { cur = null; curDone = null; done(false); } });
  }).then(fin);
}
// phát lần lượt nhiều câu (Nghe cả bài). items: [{text, lang, vo, el}]
E.playSeq = async (items, onStep) => {
  stopCur(); const my = ++seqToken;
  for (let i = 0; i < items.length; i++) {
    if (my !== seqToken) return false;
    const it = items[i]; if (onStep) onStep(i, it);
    if (it.el) it.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const ok = await playOne(it.text, it);
    if (my !== seqToken || ok === false && !cur && my !== seqToken) return false;
    await new Promise(r => setTimeout(r, it.gap || 350));
  }
  return my === seqToken;
};
E.seqRunning = () => seqToken;

/* nút loa dùng chung: <button class="spk" data-say="text" data-lang="en" data-vo=".."> */
E.spk = (text, lang = 'en', extra = '', vo = '') => text ? `<button class="spk ${lang === 'vi' ? 'vi' : ''} ${extra}" data-say="${E.esc(E.plain(text))}" data-lang="${lang}"${vo ? ` data-vo="${vo}"` : ''} aria-label="Nghe ${lang === 'vi' ? 'tiếng Việt' : 'tiếng Anh'}" title="${lang === 'vi' ? 'Nghe tiếng Việt' : 'Nghe'}">${lang === 'vi' ? '🇻🇳' : '🔊'}</button>` : '';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  E.say(b.dataset.say, { lang: b.dataset.lang || 'en', vo: b.dataset.vo, el: b, rate: b.dataset.rate ? +b.dataset.rate : undefined });
});

/* ---------- trình phát băng sách (Track CD) ---------- */
const P = { a: new Audio(), loop: false, rates: [0.75, 0.9, 1, 1.15] };
P.a.preload = 'metadata';
const fmt = t => isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00';
E.playTrack = (vol, n, label) => {
  E.stopAudio();
  const src = 'audio/book/v' + vol + '-t' + String(n).padStart(2, '0') + '.mp3';
  const pl = E.$('#player'); pl.hidden = false; document.body.classList.add('has-player');
  E.$('#plTitle').textContent = '🎧 Track ' + n + (label ? ' · ' + E.plain(label) : '');
  if (!P.a.src.endsWith(src)) P.a.src = src;
  P.a.playbackRate = P.rates[P.ri == null ? (P.ri = 2) : P.ri];
  P.a.play().catch(() => E.toast('Chưa có file âm thanh Track ' + n));
};
function bindPlayer() {
  const a = P.a, tg = E.$('#plToggle'), sk = E.$('#plSeek');
  a.onplay = () => tg.textContent = '⏸'; a.onpause = () => tg.textContent = '▶';
  a.ontimeupdate = () => { if (!sk.dragging) sk.value = a.duration ? a.currentTime / a.duration * 1000 : 0; E.$('#plCur').textContent = fmt(a.currentTime); };
  a.onloadedmetadata = () => E.$('#plDur').textContent = fmt(a.duration);
  a.onended = () => { if (P.loop) { a.currentTime = 0; a.play(); } };
  tg.onclick = () => a.paused ? a.play() : a.pause();
  sk.oninput = () => { sk.dragging = true; }; sk.onchange = () => { sk.dragging = false; if (a.duration) a.currentTime = sk.value / 1000 * a.duration; };
  E.$('#plBack').onclick = () => a.currentTime = Math.max(0, a.currentTime - 5);
  E.$('#plRate').onclick = e => { P.ri = (P.ri + 1) % P.rates.length; a.playbackRate = P.rates[P.ri]; e.target.textContent = P.rates[P.ri] + '×'; };
  E.$('#plLoop').onclick = e => { P.loop = !P.loop; e.target.classList.toggle('on', P.loop); };
  E.$('#plClose').onclick = () => { a.pause(); E.$('#player').hidden = true; document.body.classList.remove('has-player'); };
}
document.addEventListener('click', e => { const b = e.target.closest('[data-track]'); if (b) { e.preventDefault(); E.playTrack(b.dataset.vol, b.dataset.track, b.dataset.label); } });
E.trackBtn = (vol, n, label) => n ? `<button class="track-btn" data-vol="${vol}" data-track="${n}" data-label="${E.esc(E.plain(label || ''))}" title="Nghe băng sách giáo khoa">🎧 Track ${n}</button>` : '';

/* ---------- nhận diện giọng nói (đọc thử) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
E.canListen = !!SR;
E.listen = () => new Promise((ok, no) => {
  if (!SR) return no(new Error('Trình duyệt chưa hỗ trợ (dùng Chrome / Edge).'));
  const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 5;
  let done = false;
  r.onresult = e => { done = true; ok(Array.from(e.results[0]).map(x => x.transcript)); };
  r.onerror = e => { done = true; no(new Error(e.error === 'not-allowed' ? 'Hãy cho phép dùng micro.' : e.error === 'no-speech' ? 'Chưa nghe thấy gì, thử lại nhé.' : 'Lỗi micro: ' + e.error)); };
  r.onend = () => { if (!done) no(new Error('Chưa nghe thấy gì, thử lại nhé.')); };
  r.start();
});
// chấm: so từng từ giữa câu mẫu và câu nói được
E.scoreSpeech = (target, alts) => {
  const tw = E.norm(target).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
  let best = { pct: 0, words: tw.map(w => ({ w, ok: false })), heard: alts[0] || '' };
  for (const alt of alts) {
    const hw = new Set(E.norm(alt).replace(/[^a-z0-9' ]/g, ' ').split(/\s+/));
    const words = tw.map(w => ({ w, ok: hw.has(w) || hw.has(w.replace(/'s$/, '')) }));
    const pct = Math.round(words.filter(x => x.ok).length / Math.max(1, tw.length) * 100);
    if (pct > best.pct) best = { pct, words, heard: alt };
  }
  return best;
};
// nút micro: <button class="mic" data-mic="câu mẫu">
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mic]'); if (!b) return;
  e.preventDefault(); E.stopAudio();
  const target = b.dataset.mic, out = b.parentElement.querySelector('.mic-out') || (() => { const d = document.createElement('div'); d.className = 'mic-out'; b.parentElement.appendChild(d); return d; })();
  b.classList.add('rec'); out.innerHTML = '🎙️ Đang nghe… hãy đọc to';
  try {
    const alts = await E.listen(); const s = E.scoreSpeech(target, alts);
    const face = s.pct >= 90 ? '🌟 Tuyệt vời!' : s.pct >= 70 ? '👍 Khá tốt!' : s.pct >= 40 ? '🙂 Cố thêm chút nữa!' : '💪 Nghe mẫu rồi thử lại nhé!';
    out.innerHTML = `<b>${face} ${s.pct}%</b> · ${s.words.map(x => `<span class="${x.ok ? 'ok' : 'bad'}">${E.esc(x.w)}</span>`).join(' ')}<br><small>Máy nghe được: “${E.esc(s.heard)}”</small>`;
    if (s.pct >= 70) E.addXP(2);
  } catch (err) { out.innerHTML = '⚠️ ' + E.esc(err.message); }
  b.classList.remove('rec');
});
E.mic = text => E.canListen ? `<button class="mic" data-mic="${E.esc(E.plain(text))}" title="Đọc thử – máy chấm phát âm">🎤</button>` : '';

/* ---------- tra từ nhanh ---------- */
let WMAP = null;
E.wordMap = () => {
  if (WMAP) return WMAP; WMAP = new Map();
  for (const w of IDX.words || []) { const k = w[0].toLowerCase(); if (!WMAP.has(k)) WMAP.set(k, w); }
  return WMAP;
};
E.lookup = word => {
  const m = E.wordMap(); let w = word.toLowerCase().replace(/[^a-z'-]/g, '').replace(/'s$/, '');
  if (!w) return null;
  const tries = [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ied$/, 'y'), w.replace(/(.)\1ing$/, '$1'), w.replace(/(.)\1ed$/, '$1'), w.replace(/er$/, ''), w.replace(/est$/, ''), w.replace(/ier$/, 'y'), w.replace(/iest$/, 'y')];
  for (const t of tries) if (m.has(t)) return m.get(t);
  return null;
};
// biến câu tiếng Anh thành các từ bấm được để tra nghĩa
E.tapWords = s => E.rich(s).replace(/(^|[\s(>“;‘/])([A-Za-z][A-Za-z'’-]*)(?![A-Za-z'’\u00C0-\u1EF9])/g, (m, p, w) => `${p}<span class="tw">${w}</span>`);
/* Từ điển mọi từ trong bài (data/gloss.js: từ → [phiên âm, nghĩa, từ loại, ghi chú dạng từ]) – nạp khi cần */
let glossP = null;
E.loadGloss = () => glossP || (glossP = window.ENG6_GLOSS ? Promise.resolve(window.ENG6_GLOSS) : new Promise(ok => {
  const s = document.createElement('script'); s.src = 'data/gloss.js?v=' + (IDX.ver || 1);
  s.onload = () => ok(window.ENG6_GLOSS || {}); s.onerror = () => { glossP = null; ok({}); };
  document.head.appendChild(s);
}));
E.POS = { n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ', prep: 'giới từ', pron: 'đại từ', conj: 'liên từ', det: 'từ hạn định', num: 'số từ', int: 'thán từ', modal: 'động từ khuyết thiếu', name: 'tên riêng', abbr: 'viết tắt', phr: 'cụm từ', 'phr v': 'cụm động từ' };
const posTxt = p => { const k = String(p || '').replace(/[().]/g, '').trim().toLowerCase(); return E.POS[k] || k; };
const hidePop = () => { const p = E.$('#wpop'); if (p) p.classList.remove('show'); };
E.closeWordPop = () => { const p = E.$('#wpop'); if (p && p.classList.contains('show')) { hidePop(); E.ovDone(hidePop); } };
async function wordPop(t) {
  const raw = t.textContent.replace(/’/g, "'"), key = raw.toLowerCase().replace(/^[-']+|[-']+$/g, '');
  const pop = E.$('#wpop') || (() => { const d = document.createElement('div'); d.id = 'wpop'; d.className = 'wpop'; document.body.appendChild(d); return d; })();
  const G = await E.loadGloss();
  const exact = E.wordMap().get(key), g = G[key], base = exact || (g ? null : E.lookup(key)) || (g && g[3] ? E.lookup(key) : null);
  // ưu tiên: từ mới của bài (có phiên âm chuẩn sách) → từ điển bài đọc → đoán theo từ gốc
  const ipa = exact ? exact[2] : g ? g[0] : base ? base[2] : '';
  const vi = exact ? exact[1] : g ? g[1] : base ? base[1] : '';
  const pos = posTxt(exact ? exact[5] : g ? g[2] : base ? base[5] : '');
  const note = !exact && g && g[3] ? g[3] : '';
  const sayW = exact ? exact[0] : key === 'i' ? 'I' : key;
  const card = base || exact;
  pop.innerHTML = `<button class="wp-x" aria-label="Đóng">✕</button>
    <div class="wp-head"><b class="wp-w">${E.esc(exact ? exact[0] : raw)}</b>${pos ? `<span class="wp-pos">${E.esc(pos)}</span>` : ''}</div>
    ${ipa ? `<div class="wp-ipa" title="Phiên âm (giọng Anh – Anh)">${E.esc(ipa)}</div>` : ''}
    <div class="wp-btns"><button class="btn sm primary" data-say="${E.esc(sayW)}">🔊 Nghe</button><button class="btn sm" data-say="${E.esc(sayW)}" data-rate="0.6">🐢 Nghe chậm</button>${E.mic(sayW)}</div>
    ${vi ? `<div class="wp-vi">${E.esc(vi)}</div>` : '<div class="muted">Chưa có nghĩa của từ này – em nghe phát âm nhé.</div>'}
    ${note ? `<div class="wp-note">📝 ${E.esc(note)}</div>` : ''}
    ${card ? `<button class="wp-more" data-wu="${E.esc(card[3])}" data-ww="${E.esc(card[0])}">📖 ${exact ? 'Xem thẻ từ đầy đủ' : 'Từ gốc: <b>' + E.esc(card[0]) + '</b>'} · Unit ${E.esc(card[3])} ›</button>` : ''}`;
  pop.style.left = '0px'; pop.style.top = '0px'; pop.classList.add('show');
  const r = t.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  const below = r.bottom + 6 + ph < window.innerHeight - 70 || r.top < ph + 70;
  pop.style.left = Math.min(window.innerWidth - pw - 8, Math.max(8, r.left + r.width / 2 - pw / 2)) + 'px';
  pop.style.top = (below ? r.bottom + 6 : r.top - ph - 6) + window.scrollY + 'px';
  E.ovOpen(hidePop);
  E.say(sayW);
}
document.addEventListener('click', e => {
  const t = e.target.closest('.tw');
  if (t) { e.stopPropagation(); E.$$('.tw.sel').forEach(x => x.classList.remove('sel')); t.classList.add('sel'); wordPop(t); return; }
  const more = e.target.closest('.wp-more');
  if (more) {
    E.closeWordPop();
    E.loadUnit(more.dataset.wu).then(u => { const v = (u.vocab || []).find(x => x.w === more.dataset.ww); if (v && E.showWord) E.showWord(E.fromVocab(v, u.id), u.id); }).catch(err => E.toast(err.message));
    return;
  }
  if (e.target.closest('.wp-x') || (!e.target.closest('.wpop') && E.$('#wpop'))) { E.$$('.tw.sel').forEach(x => x.classList.remove('sel')); E.closeWordPop(); }
});

/* ---------- bật / tắt bản dịch tiếng Việt ----------
 * Khung chứa có lớp .hide-vi = đang tắt dịch toàn bộ. Mỗi câu có nút 🌐 Dịch riêng (lớp vi-on / vi-off). */
E.viBtn = () => '<button class="vi-tg" data-vitg title="Bật / tắt bản dịch câu này">🌐 Dịch</button>';
const lineViShown = ln => ln.classList.contains('vi-on') || (!ln.classList.contains('vi-off') && (ln.classList.contains('show-vi') || !ln.closest('.hide-vi')));
E.setViAll = (scope, on) => {
  scope.classList.toggle('hide-vi', !on);
  E.$$('.line', scope).forEach(l => l.classList.remove('vi-on', 'vi-off'));
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-vitg]'); if (!b) return;
  e.stopPropagation(); const ln = b.closest('.line'); if (!ln) return;
  const show = !lineViShown(ln); ln.classList.remove('vi-on', 'vi-off'); ln.classList.add(show ? 'vi-on' : 'vi-off');
});

/* ---------- khởi động ---------- */
document.addEventListener('DOMContentLoaded', () => { bindPlayer(); E.updateTop(); });
})();
