/* English 6 – điều hướng & các màn hình */
(function () {
'use strict';
const E = window.E6, IDX = window.ENG6_INDEX || { units: [], words: [] }, S = E.state;
const esc = E.esc, rich = E.rich, $ = E.$, $$ = E.$$;
const view = $('#view');

const TABS = [
  ['map', '🗺️', 'Tổng quan'], ['learn', '📖', 'Bài học'], ['vocab', '🔤', 'Từ vựng'], ['cards', '🃏', 'Thẻ nhớ'],
  ['write', '✍️', 'Luyện viết'], ['pron', '🗣️', 'Phát âm'], ['grammar', '📐', 'Ngữ pháp'], ['ex', '📝', 'Bài tập'], ['game', '🎮', 'Trò chơi'],
];
const RTABS = [['learn', '📖', 'Bài ôn'], ['ex', '📝', 'Bài tập'], ['cards', '🃏', 'Ôn từ'], ['game', '🎮', 'Trò chơi']];
const SEC_VI = { 'Getting Started': 'Khởi động', 'A Closer Look 1': 'Tìm hiểu kĩ 1', 'A Closer Look 2': 'Tìm hiểu kĩ 2', 'Communication': 'Giao tiếp', 'Skills 1': 'Kĩ năng 1', 'Skills 2': 'Kĩ năng 2', 'Looking Back': 'Nhìn lại', 'Project': 'Dự án', 'Language': 'Ngôn ngữ', 'Skills': 'Kĩ năng' };

/* ---------- tiện ích ---------- */
const unitWords = u => (u.vocab || []).map(v => E.fromVocab(v, u.id));
const allExercises = u => {
  const list = [];
  (u.exercises || []).forEach((ex, i) => list.push({ ex, id: `${u.id}-e${i}` }));
  return list;
};
const grammarEx = u => { const l = []; (u.grammar || []).forEach((g, gi) => (g.practice || []).forEach((ex, pi) => l.push({ ex: { skill: 'grammar', src: 'Thêm', sec: g.title, ...ex }, id: `${u.id}-g${gi}-${pi}` }))); return l; };
function unitProgress(meta) {
  const ws = E.wordsOf(meta.id); const learned = ws.filter(w => E.srsLevel(E.wkey(meta.id, w[0])) >= 3).length;
  const pre = meta.id + '-'; let sum = 0; for (const k in S.ex) if (k.startsWith(pre)) sum += S.ex[k];
  const exPct = meta.nEx ? Math.round(sum / meta.nEx) : 0;
  return { learned, total: ws.length, exPct, pct: Math.round(((ws.length ? learned / ws.length : 0) * 50) + exPct / 2) };
}
const ring = (pct, size = 46) => `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" fill="none" stroke="#e7ebf5" stroke-width="4"/><circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="${pct} 100" stroke-linecap="round" transform="rotate(-90 18 18)"/><text x="18" y="22" text-anchor="middle" font-size="10" font-weight="700" fill="#1d2540">${pct}%</text></svg>`;
function setCrumb(html) { $('#crumb').innerHTML = html || ''; }
function setNav(k) { $$('#bottomNav a').forEach(a => a.classList.toggle('active', a.dataset.nav === k)); $('#navBack').hidden = k === 'home'; }
function visit(u, tab) { S.seen[u + ':' + tab] = 1; E.save(); }

/* ---------- router ---------- */
async function route() {
  E.stopAudio(); E.closeModal(true); const wp = $('#wpop'); if (wp) wp.classList.remove('show'); E.ovReset();
  // đánh số bước lịch sử: trang mới mở = sâu hơn trang trước 1 bước (để nút ‹ biết còn trang trước hay không)
  if (!history.state || history.state.d == null) { try { history.replaceState({ d: firstRoute ? 0 : replaceNav ? lastDepth : lastDepth + 1 }, ''); } catch (e) {} }
  lastDepth = E.histDepth(); firstRoute = false; replaceNav = false;
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  window.scrollTo(0, 0);
  try {
    if (!parts.length) return home();
    if (parts[0] === 'u') return await unitView(parts[1], parts[2] || 'map', parts.slice(3));
    if (parts[0] === 'srs') return srsView();
    if (parts[0] === 'dict') return dictView(parts[1] || '');
    if (parts[0] === 'grammar') return grammarAll();
    if (parts[0] === 'me') return meView();
    if (parts[0] === 'guide') return guideView();
    home();
  } catch (err) { console.error(err); view.innerHTML = `<div class="empty">⚠️ ${esc(err.message)}<br><a class="btn" href="#/">Về trang chủ</a></div>`; }
}
let lastDepth = 0, firstRoute = true, replaceNav = false;
window.addEventListener('hashchange', route);
// Nút ‹ trên thanh trên cùng (iPhone không có nút Back): về trang trước; nếu mở thẳng trang này thì về trang cha
function upLink() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (p[0] === 'u' && p.length > 3) return `#/u/${p[1]}/${p[2]}`;
  const m = p[0] === 'u' && E.meta(p[1]), first = m && m.kind === 'review' ? 'learn' : 'map';
  if (m && p[2] && p[2] !== first) return `#/u/${p[1]}/${first}`;
  return '#/';
}
$('#navBack').onclick = () => E.histDepth() > 0 ? history.back() : (replaceNav = true, location.replace(upLink()));

/* ---------- Trang chủ ---------- */
function home() {
  setNav('home'); setCrumb('');
  const due = E.srsDue().length, lastU = S.lastUnit && E.meta(S.lastUnit);
  const card = m => {
    const p = unitProgress(m), rv = m.kind === 'review';
    return `<a class="ucard ${rv ? 'review' : ''}" href="#/u/${m.id}/${rv ? 'learn' : 'map'}" style="--c:${m.color || '#2f6fed'}">
      <div class="uc-emoji">${m.emoji || '📘'}</div>
      <div class="uc-txt"><small>${rv ? 'ÔN TẬP' : 'UNIT ' + m.id}</small><b>${esc(m.title)}</b><span>${esc(m.titleVi || '')}</span>
      ${rv ? '' : `<span class="uc-meta">🔤 ${p.learned}/${p.total} từ đã nhớ · 📝 ${m.nEx} bài tập</span>`}</div>
      <div class="uc-ring" style="color:${m.color || '#2f6fed'}">${ring(p.pct)}</div></a>`;
  };
  const vol = v => IDX.units.filter(u => u.vol === v).map(card).join('');
  const hour = new Date().getHours(), hi = hour < 11 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  view.innerHTML = `
    <section class="hero">
      <div><h1>${hi}! 👋</h1><p>Mỗi ngày 15 phút: <b>nghe – nói – viết – ôn</b>, em sẽ giỏi tiếng Anh lớp 6!</p>
        <div class="hero-btns">
          <a class="btn primary big" href="#/srs">🃏 Ôn từ hôm nay ${due ? `<b class="badge">${due}</b>` : ''}</a>
          ${lastU ? `<a class="btn big" href="#/u/${lastU.id}/${S.lastTab || 'map'}">▶ Học tiếp ${lastU.kind === 'review' ? esc(lastU.title) : 'Unit ' + lastU.id}</a>` : ''}
          <a class="btn ghost" href="#/guide">💡 Cách học để nhớ lâu</a>
          ${!isStandalone() && location.protocol.startsWith('http') ? '<button class="btn ghost" id="homeInstall">📲 Cài app lên điện thoại</button>' : ''}
        </div></div>
      <div class="hero-art">🦉📚</div>
    </section>
    ${!IDX.units.length ? '<div class="empty">Chưa có dữ liệu bài học. Chạy <code>python tools/build.py</code>.</div>' : ''}
    <h2 class="vol-h">📗 Tập 1 <small>Our Communities · Our Heritage</small></h2><div class="ugrid">${vol(1)}</div>
    <h2 class="vol-h">📘 Tập 2 <small>Our World · Visions of the Future</small></h2><div class="ugrid">${vol(2)}</div>`;
  const hi2 = $('#homeInstall'); if (hi2) hi2.onclick = installHelp;
}

/* ---------- Unit ---------- */
async function unitView(id, tab, rest) {
  const meta = E.meta(id); if (!meta) throw new Error('Không tìm thấy bài ' + id);
  setNav(''); view.innerHTML = '<div class="loading">⏳ Đang mở bài…</div>';
  const u = await E.loadUnit(id);
  const rv = meta.kind === 'review', tabs = rv ? RTABS : TABS;
  if (!tabs.some(t => t[0] === tab)) { tab = tabs[0][0]; rest = []; }
  S.lastUnit = id; S.lastTab = tab; visit(id, tab);
  setCrumb(`<b>${rv ? esc(u.title) : 'Unit ' + u.id}</b><span class="hide-sm"> · ${esc(rv ? u.titleVi : u.title)}</span>`);
  view.innerHTML = `<div class="unit-head" style="--c:${meta.color || '#2f6fed'}">
      <div class="uh-emoji">${meta.emoji || '📘'}</div><div><small>${rv ? 'ÔN TẬP' : 'UNIT ' + u.id}</small><h1>${esc(u.title)}</h1><p>${esc(u.titleVi || '')}</p></div></div>
    <nav class="utabs" id="utabs">${tabs.map(([k, ic, nm]) => `<a href="#/u/${id}/${k}" class="${k === tab ? 'active' : ''}${S.seen[id + ':' + k] ? ' seen' : ''}"><span>${ic}</span>${nm}</a>`).join('')}</nav>
    <div id="pane" class="pane"></div>`;
  const act = $('#utabs .active'); if (act) act.scrollIntoView({ inline: 'center', block: 'nearest' });
  const pane = $('#pane');
  ({ map: paneMap, learn: paneLearn, vocab: paneVocab, cards: paneCards, write: paneWrite, pron: panePron, grammar: paneGrammar, ex: paneEx, game: paneGame }[tab])(pane, u, rest, meta);
}

/* ----- Tổng quan + sơ đồ tư duy ----- */
function paneMap(pane, u, rest, meta) {
  const vmap = new Map((u.vocab || []).map(v => [v.w.toLowerCase(), v]));
  const p = unitProgress(meta);
  const steps = [['map', '🗺️', 'Xem sơ đồ tư duy', 'Nhìn bức tranh toàn cảnh của bài'], ['learn', '📖', 'Học bài trong sách', 'Nghe hội thoại, đọc song ngữ'], ['vocab', '🔤', 'Học từ mới', 'Nghe, xem ví dụ, mẹo nhớ'], ['cards', '🃏', 'Thẻ ghi nhớ', 'Tự kiểm tra – ôn đúng lúc'], ['write', '✍️', 'Luyện viết', 'Nghe – viết, ghép chữ'], ['pron', '🗣️', 'Luyện phát âm', 'Âm mới + đọc thử'], ['grammar', '📐', 'Ngữ pháp', 'Công thức + mẹo + luyện'], ['ex', '📝', 'Làm bài tập', 'SGK, SBT và bài thêm'], ['game', '🎮', 'Trò chơi ôn tập', 'Vừa chơi vừa nhớ']];
  pane.innerHTML = `<div class="grid2">
    <div class="card"><h3>🎯 Bài này em sẽ học</h3><p>${rich(u.introVi || '')}</p><ul class="goals">${(u.goalsVi || []).map(g => `<li>${rich(g)}</li>`).join('')}</ul>
      <div class="prog-row">${ring(p.pct, 56)}<div>🔤 Đã nhớ <b>${p.learned}/${p.total}</b> từ<br>📝 Bài tập hoàn thành <b>${p.exPct}%</b></div></div></div>
    <div class="card"><h3>🧭 Lộ trình học gợi ý</h3><ol class="steps">${steps.map(([k, ic, t, d]) => `<li class="${S.seen[u.id + ':' + k] ? 'done' : ''}"><a href="#/u/${u.id}/${k}"><span class="st-ic">${ic}</span><span><b>${t}</b><small>${d}</small></span></a></li>`).join('')}</ol></div>
  </div>
  <div class="card mm-card"><div class="mm-head"><h3>🧠 Sơ đồ tư duy</h3>
    <div class="seg" id="mmMode"><button data-m="vi" class="on">Có nghĩa</button><button data-m="show-en">Chỉ tiếng Anh</button><button data-m="hide">🙈 Che từ – đố em</button></div></div>
    <p class="hint">Chạm vào từ để nghe và xem chi tiết. Chế độ “Che từ”: nhìn nghĩa, nhớ từ tiếng Anh rồi chạm để kiểm tra.</p>
    <div class="mm-wrap" id="mmBox"></div></div>`;
  const draw = mode => E.mindmap($('#mmBox'), u.mindmap || { center: u.title.toUpperCase(), branches: [] }, {
    mode, lookup: it => { const v = vmap.get(String(it).toLowerCase()); return v ? { vi: v.vi } : null; },
    onLeaf: it => { const v = vmap.get(it.toLowerCase()); v ? E.showWord(E.fromVocab(v, u.id), u.id) : E.say(it); },
  });
  let mode = 'vi'; draw(mode);
  $('#mmMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('#mmMode button').forEach(x => x.classList.toggle('on', x === b)); mode = b.dataset.m; draw(mode); };
  let rw = 0; const ro = new ResizeObserver(E.debounce(() => { const w = $('#mmBox') && $('#mmBox').clientWidth; if (w && Math.abs(w - rw) > 40) { rw = w; draw(mode); } }, 200));
  ro.observe($('#mmBox'));
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    pane.insertAdjacentHTML('beforeend', `<div class="card"><h3>📥 Học không cần mạng</h3><p class="hint">Tải sẵn âm thanh của bài này (từ, câu ví dụ, hội thoại, băng sách) để nghe khi không có wifi.</p><button class="btn" id="dlBtn">⬇ Tải âm thanh Unit ${u.id}</button> <span id="dlMsg" class="muted"></span></div>`);
    $('#dlBtn').onclick = () => downloadUnit(u);
  }
}
async function downloadUnit(u) {
  const urls = new Set(), add = (t, l = 'en', vo) => { if (t && E.ttsText(t)) urls.add(E.audioUrl(t, l, vo)); };
  (u.vocab || []).forEach(v => { add(v.w); add(v.vi, 'vi'); (v.ex || []).forEach(x => { add(x.en); add(x.vi, 'vi'); }); });
  (u.lessons || []).forEach(L => (L.blocks || []).forEach(b => {
    if (b.track) urls.add('audio/book/v' + u.vol + '-t' + String(b.track).padStart(2, '0') + '.mp3');
    (b.lines || []).forEach(l => { add(l.en, 'en', l.vo); add(l.vi, 'vi'); });
    (b.paras || b.items || []).forEach(p => { add(p.en); add(p.vi, 'vi'); });
  }));
  ((u.pron || {}).sounds || []).forEach(s => (s.words || []).forEach(w => add(w)));
  const list = [...urls], msg = $('#dlMsg'), btn = $('#dlBtn'); btn.disabled = true; let n = 0, bad = 0;
  for (let i = 0; i < list.length; i += 6) {
    await Promise.all(list.slice(i, i + 6).map(x => fetch(x).then(r => { if (!r.ok) bad++; }).catch(() => bad++)));
    n = Math.min(i + 6, list.length); if (msg.isConnected) msg.textContent = `Đang tải ${n}/${list.length}…`;
  }
  if (msg.isConnected) msg.textContent = `✅ Đã tải ${list.length - bad}/${list.length} file. Giờ có thể học Unit ${u.id} khi không có mạng.`;
}

/* ----- Bài học (nghe – đọc song ngữ) ----- */
function paneLearn(pane, u, rest) {
  const L = u.lessons || [];
  if (!L.length) { pane.innerHTML = '<div class="empty">Chưa có nội dung.</div>'; return; }
  let si = E.clamp(+rest[0] || 0, 0, L.length - 1);
  const draw = () => {
    const sec = L[si];
    pane.innerHTML = `<div class="secs">${L.map((s, i) => `<a href="#/u/${u.id}/learn/${i}" class="chip ${i === si ? 'on' : ''}">${esc(s.sec)}${s.title ? ' · ' + esc(s.title) : ''}</a>`).join('')}</div>
      <div class="learn-tools">
        <button class="btn primary" id="playAll">▶ Nghe cả phần</button>
        <label class="tgl"><input type="checkbox" id="tglBi" ${S.set.bilingual ? 'checked' : ''}> Đọc song ngữ (Anh → Việt)</label>
        <button class="btn vi-all ${S.set.showVi ? 'on' : ''}" id="tglVi" title="Bật / tắt bản dịch tiếng Việt của tất cả các câu">🌐 Dịch tất cả: <b>${S.set.showVi ? 'BẬT' : 'TẮT'}</b></button>
        <label class="tgl rate">🐢<input type="range" id="rate" min="0.6" max="1.2" step="0.1" value="${S.set.rate}">🐇</label>
      </div>
      <div class="sec-head"><h2>${esc(sec.sec)}${sec.title ? ': ' + esc(sec.title) : ''}</h2><span class="muted">${esc(SEC_VI[sec.sec] || '')}${sec.page ? ' · SGK trang ' + sec.page : ''}</span></div>
      ${sec.summaryVi ? `<p class="sum">🎯 ${rich(sec.summaryVi)}</p>` : ''}
      <div class="blocks ${S.set.showVi ? '' : 'hide-vi'}" id="blocks">${(sec.blocks || []).map((b, bi) => blockHtml(b, bi, u)).join('')}</div>
      <div class="sec-nav">${si > 0 ? `<a class="btn" href="#/u/${u.id}/learn/${si - 1}">‹ ${esc(L[si - 1].sec)}</a>` : '<span></span>'}${si < L.length - 1 ? `<a class="btn primary" href="#/u/${u.id}/learn/${si + 1}">${esc(L[si + 1].sec)} ›</a>` : `<a class="btn primary" href="#/u/${u.id}/${u.vocab ? 'vocab' : 'ex'}">Tiếp: ${u.vocab ? 'Từ vựng' : 'Bài tập'} ›</a>`}</div>`;
    const blocks = $('#blocks');
    $('#tglVi').onclick = e => {
      S.set.showVi = !S.set.showVi; E.save(); E.setViAll(blocks, S.set.showVi);
      const b = e.currentTarget; b.classList.toggle('on', S.set.showVi); b.querySelector('b').textContent = S.set.showVi ? 'BẬT' : 'TẮT';
      E.toast(S.set.showVi ? '🌐 Đã hiện bản dịch của tất cả các câu' : '🙈 Đã ẩn bản dịch – bấm “🌐 Dịch” dưới câu nào để xem riêng câu đó');
    };
    $('#tglBi').onchange = e => { S.set.bilingual = e.target.checked; E.save(); };
    $('#rate').oninput = e => { S.set.rate = +e.target.value; E.save(); };
    blocks.onclick = e => {
      const pb = e.target.closest('[data-playblock]'); if (pb) playLines($$('.line', pb.closest('.block')));
    };
    $('#playAll').onclick = () => { if ($('#playAll').classList.contains('on')) { E.stopAudio(); return; } playLines($$('.line', blocks)); };
  };
  function playLines(lines) {
    const items = [];
    lines.forEach(l => { items.push({ text: l.dataset.en, lang: 'en', vo: l.dataset.vo, el: l }); if (S.set.bilingual && l.dataset.vi) items.push({ text: l.dataset.vi, lang: 'vi', el: l, gap: 500 }); });
    const pa = $('#playAll'); pa.classList.add('on'); pa.textContent = '⏹ Dừng';
    E.playSeq(items).then(() => { if (pa.isConnected) { pa.classList.remove('on'); pa.textContent = '▶ Nghe cả phần'; } });
  }
  draw();
}
function lineHtml(en, vi, extra = {}) {
  return `<div class="line ${extra.cls || ''}" data-en="${esc(E.plain(en))}" data-vi="${esc(E.plain(vi || ''))}"${extra.vo ? ` data-vo="${extra.vo}"` : ''}>
    ${extra.sp ? `<div class="sp-name">${esc(extra.sp)}</div>` : ''}
    <div class="en">${E.tapWords(en)}</div>
    <div class="ln-tools">${E.spk(en, 'en', '', extra.vo || '')}${vi ? E.viBtn() : ''}${E.mic(en)}</div>
    ${vi ? `<div class="vi">${rich(vi)} ${E.spk(vi, 'vi')}${extra.note ? `<div class="vi-note">💡 ${rich(extra.note)}</div>` : ''}</div>` : ''}</div>`;
}
function blockHtml(b, bi, u) {
  const tr = b.track ? E.trackBtn(u.vol, b.track, b.label) : '';
  const head = `<div class="bl-head"><h4>${rich(b.label || '')}</h4><span class="sp"></span>${tr}${['dialogue', 'text', 'list'].includes(b.kind) ? '<button class="btn ghost sm" data-playblock>▶ Nghe</button>' : ''}</div>`;
  if (b.kind === 'dialogue') {
    const sps = []; (b.lines || []).forEach(l => { if (l.sp && !sps.includes(l.sp)) sps.push(l.sp); });
    return `<div class="block dlg">${head}${(b.lines || []).map(l => lineHtml(l.en, l.vi, { sp: l.sp, vo: l.vo, cls: 'bub ' + (sps.indexOf(l.sp) % 2 ? 'r' : 'l') })).join('')}</div>`;
  }
  if (b.kind === 'text') return `<div class="block txt">${head}${(b.paras || []).map(p => lineHtml(p.en, p.vi, { cls: 'para' })).join('')}</div>`;
  if (b.kind === 'list') return `<div class="block lst">${head}<div class="lst-grid">${(b.items || []).map(p => lineHtml(p.en, p.vi, { cls: 'li' })).join('')}</div></div>`;
  if (b.kind === 'box') return `<div class="block box">${head}<div class="line bx"><div class="en box-en">${E.tapWords(b.en || '')}</div>${b.vi ? `<div class="ln-tools">${E.viBtn()}</div><div class="vi box-vi">${rich(b.vi)}</div>` : ''}</div></div>`;
  if (b.kind === 'audio') return `<div class="block aud">${head}${b.noteVi ? `<p>🎧 ${rich(b.noteVi)}</p>` : ''}</div>`;
  return '';
}

/* ----- Từ vựng ----- */
function paneVocab(pane, u) {
  const V = u.vocab || [], topics = [...new Set(V.map(v => v.topic).filter(Boolean))];
  let topic = '', hide = false, q = '';
  pane.innerHTML = `<div class="toolbar"><input type="search" id="vq" placeholder="🔎 Tìm từ…"><button class="btn" id="vPlay">▶ Nghe tất cả (Anh – Việt)</button>
    <label class="tgl"><input type="checkbox" id="vHide"> 🙈 Che nghĩa để tự kiểm tra</label></div>
    <div class="secs" id="vTopics"><button class="chip on" data-t="">Tất cả (${V.length})</button>${topics.map(t => `<button class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="vgrid" id="vGrid"></div>
    ${(u.phrases || []).length ? `<div class="card"><h3>💬 Mẫu câu giao tiếp hay dùng</h3>${u.phrases.map(p => lineHtml(p.en, p.vi, { note: p.noteVi, cls: 'para' })).join('')}</div>` : ''}`;
  const grid = $('#vGrid');
  const draw = () => {
    const list = V.filter(v => (!topic || v.topic === topic) && (!q || (v.w + ' ' + v.vi).toLowerCase().includes(q)));
    grid.innerHTML = list.map(v => { const lv = E.srsLevel(E.wkey(u.id, v.w)); return `<div class="vcard ${hide ? 'hide' : ''}" data-w="${esc(v.w)}" tabindex="0">
      <div class="vc-emoji">${v.emoji || '📝'}</div><div class="vc-main"><b>${esc(v.w)}</b> <span class="ipa">${esc(v.ipa || '')}</span><div class="vc-vi">${esc(v.vi)}</div></div>
      <div class="vc-side">${E.spk(v.w)}<span class="lv lv${lv}" title="${E.levelTxt(lv)}"></span></div></div>`; }).join('') || '<div class="empty">Không tìm thấy.</div>';
  };
  draw();
  $('#vq').oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
  $('#vHide').onchange = e => { hide = e.target.checked; draw(); };
  $('#vTopics').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; topic = b.dataset.t; $$('#vTopics .chip').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  grid.onclick = e => { if (e.target.closest('[data-say]')) return; const c = e.target.closest('.vcard'); if (!c) return; if (c.classList.contains('hide')) { c.classList.remove('hide'); E.say(c.dataset.w); return; } const v = V.find(x => x.w === c.dataset.w); E.showWord(E.fromVocab(v, u.id), u.id); };
  $('#vPlay').onclick = () => {
    const b = $('#vPlay'); if (b.classList.contains('on')) { E.stopAudio(); return; }
    const list = $$('.vcard', grid).map(c => V.find(x => x.w === c.dataset.w));
    const items = []; list.forEach((v, i) => { const el = $$('.vcard', grid)[i]; items.push({ text: v.w, lang: 'en', el, gap: 250 }, { text: v.vi, lang: 'vi', el, gap: 600 }); });
    b.classList.add('on'); b.textContent = '⏹ Dừng';
    E.playSeq(items).then(() => { if (b.isConnected) { b.classList.remove('on'); b.textContent = '▶ Nghe tất cả (Anh – Việt)'; } });
  };
}

/* ----- Thẻ nhớ ----- */
function paneCards(pane, u) {
  const words = u.vocab ? unitWords(u) : (u.units || []).flatMap(n => E.wordsOf(n).map(E.fromIndex));
  const lv = [0, 0, 0, 0]; words.forEach(v => { const b = E.srsLevel(E.wkey(v.u, v.w)); lv[b === 0 ? 0 : b <= 2 ? 1 : b <= 4 ? 2 : 3]++; });
  pane.innerHTML = `<div class="lv-bar"><span>🆕 Mới <b>${lv[0]}</b></span><span>🌱 Đang học <b>${lv[1]}</b></span><span>🌿 Nhớ <b>${lv[2]}</b></span><span>🌳 Thuộc lòng <b>${lv[3]}</b></span></div>
    <p class="hint">💡 Lật thẻ, tự nhớ nghĩa trước khi xem. Nhớ → thẻ quay lại sau 1, 3, 7, 15, 30 ngày. Quên → ôn lại ngay. Đây là cách <b>lặp lại ngắt quãng</b> giúp nhớ lâu nhất!</p>
    <div id="fcBox"></div>`;
  E.flashcards($('#fcBox'), words);
}

/* ----- Luyện viết ----- */
function paneWrite(pane, u, rest) {
  const mode = rest[0] || 'dict';
  pane.innerHTML = `<div class="secs">${E.WMODES.map(([k, t]) => `<a class="chip ${k === mode ? 'on' : ''}" href="#/u/${u.id}/write/${k}">${t}</a>`).join('')}</div><div class="card" id="wrBox"></div>`;
  E.writing($('#wrBox'), unitWords(u), mode);
}

/* ----- Phát âm ----- */
function panePron(pane, u) {
  const P = u.pron || {}, sounds = P.sounds || [];
  const pronEx = allExercises(u).filter(x => x.ex.skill === 'pron');
  pane.innerHTML = `<div class="sounds">${sounds.map(s => `<div class="card sound">
      <div class="snd-h"><span class="snd-ipa">${esc(s.ipa)}</span><button class="btn sm" data-seq="${esc((s.words || []).map(E.plain).join('|'))}">▶ Nghe cả dãy</button></div>
      <p>👄 ${rich(s.tipVi || '')}</p>${s.spellVi ? `<p class="muted">✏️ ${rich(s.spellVi)}</p>` : ''}
      <div class="snd-words">${(s.words || []).map(w => `<span class="chip big">${rich(w)} ${E.spk(w)}</span>`).join('')}</div></div>`).join('')}</div>
    ${(P.sentences || []).length ? `<div class="card"><h3>🗨️ Đọc câu – chú ý các âm</h3>${P.sentences.map(x => lineHtml(x.en, x.vi, { cls: 'para' })).join('')}</div>` : ''}
    ${P.tongueTwister ? `<div class="card tt"><h3>👅 Câu nói líu lưỡi</h3>${lineHtml(P.tongueTwister.en, P.tongueTwister.vi, { cls: 'para show-vi' })}<p class="hint">Đọc chậm trước, rồi nhanh dần. Bấm 🎤 để máy chấm!</p></div>` : ''}
    ${sounds.length >= 2 ? '<div class="card"><h3>🎧 Đố vui: Nghe từ – chọn âm</h3><div id="sq"></div></div>' : ''}
    ${pronEx.length ? `<div class="card"><h3>📝 Bài tập phát âm</h3>${pronEx.map(x => `<a class="ex-link" href="#/u/${u.id}/ex/${x.id.split('-e')[1]}">${esc(x.ex.title || '')} <small>${esc(x.ex.src)} · ${esc(x.ex.sec || '')}</small></a>`).join('')}</div>` : ''}
    ${!E.canListen ? '<p class="hint">ℹ️ Mở bằng Chrome hoặc Edge để dùng nút 🎤 (máy chấm phát âm).</p>' : ''}`;
  pane.onclick = e => {
    const b = e.target.closest('[data-seq]'); if (b) E.playSeq(b.dataset.seq.split('|').map(t => ({ text: t, lang: 'en', gap: 500 })));
  };
  if ($('#sq')) E.soundQuiz($('#sq'), sounds);
}

/* ----- Ngữ pháp ----- */
function grammarHtml(g) {
  const ex = x => x ? `<div class="line show-vi"><div class="en">${E.tapWords(x.en)} ${E.spk(x.en)}</div><div class="vi">${rich(x.vi || '')}</div></div>` : '';
  return `<div class="gram">
    <div class="g-head"><span class="g-emoji">${g.emoji || '📐'}</span><div><h2>${esc(g.title)}</h2><p>${esc(g.titleVi || '')}</p></div></div>
    <div class="card"><p class="g-exp">${rich(g.explainVi || '')}</p>
      ${g.table ? `<div class="tbl-wrap"><table class="g-tbl"><thead><tr>${g.table.head.map(h => `<th>${rich(h)}</th>`).join('')}</tr></thead><tbody>${g.table.rows.map(r => `<tr>${r.map(c => `<td>${rich(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}</div>
    ${(g.forms || []).length ? `<div class="card"><h3>🧩 Công thức</h3><div class="forms">${g.forms.map(f => `<div class="form"><div class="f-lbl">${rich(f.label)}</div><div class="f-pat">${rich(f.pattern)}</div>${ex(f.ex)}</div>`).join('')}</div></div>` : ''}
    ${(g.uses || []).length ? `<div class="card"><h3>🎯 Khi nào dùng?</h3>${g.uses.map(x => `<div class="use"><b>• ${rich(x.vi)}</b>${ex(x.ex)}</div>`).join('')}</div>` : ''}
    ${(g.signals || []).length ? `<div class="card"><h3>🚦 Dấu hiệu nhận biết</h3><div class="sigs">${g.signals.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div></div>` : ''}
    ${(g.notesVi || []).length ? `<div class="card"><h3>📌 Ghi nhớ</h3><ul>${g.notesVi.map(n => `<li>${rich(n)}</li>`).join('')}</ul></div>` : ''}
    ${(g.mistakes || []).length ? `<div class="card"><h3>⚠️ Lỗi hay gặp</h3>${g.mistakes.map(m => `<div class="mis"><div class="wrong">❌ ${rich(m.wrong)}</div><div class="right">✅ ${rich(m.right)} ${E.spk(m.right)}</div><small>${rich(m.whyVi || '')}</small></div>`).join('')}</div>` : ''}
    ${g.tipVi ? `<div class="tip">💡 <b>Mẹo nhớ:</b> ${rich(g.tipVi)}</div>` : ''}
  </div>`;
}
function paneGrammar(pane, u, rest) {
  const G = u.grammar || []; if (!G.length) { pane.innerHTML = '<div class="empty">Chưa có.</div>'; return; }
  let gi = E.clamp(+rest[0] || 0, 0, G.length - 1);
  const g = G[gi], prs = (g.practice || []).map((ex, pi) => ({ ex: { skill: 'grammar', src: 'Thêm', sec: g.title, ...ex }, id: `${u.id}-g${gi}-${pi}` }));
  const sgkGram = allExercises(u).filter(x => x.ex.skill === 'grammar');
  pane.innerHTML = `${G.length > 1 ? `<div class="secs">${G.map((x, i) => `<a class="chip ${i === gi ? 'on' : ''}" href="#/u/${u.id}/grammar/${i}">${x.emoji || '📐'} ${esc(x.title)}</a>`).join('')}</div>` : ''}
    ${grammarHtml(g)}
    <h3 class="mt">✏️ Luyện tập ngay</h3>${prs.map((p, i) => `<div class="card" id="gp${i}"></div>`).join('')}
    ${sgkGram.length ? `<div class="card"><h3>📝 Bài tập ngữ pháp trong SGK / SBT / bài thêm</h3>${sgkGram.map(x => `<a class="ex-link" href="#/u/${u.id}/ex/${x.id.split('-e')[1]}">${esc(x.ex.title || '')} <small>${esc(x.ex.src)} · ${esc(x.ex.sec || '')}</small>${S.ex[x.id] != null ? `<b class="score">${S.ex[x.id]}%</b>` : ''}</a>`).join('')}</div>` : ''}`;
  prs.forEach((p, i) => E.exercise($('#gp' + i), p.ex, { id: p.id, vol: u.vol }));
}

/* ----- Bài tập ----- */
function paneEx(pane, u, rest, meta) {
  const list = allExercises(u);
  if (rest[0] != null && list[+rest[0]]) {
    const i = +rest[0], x = list[i];
    pane.innerHTML = `<div class="ex-nav"><a class="btn ghost" href="#/u/${u.id}/ex">‹ Danh sách bài tập</a><span class="muted">Bài ${i + 1}/${list.length}</span>
      ${i > 0 ? `<a class="btn sm" href="#/u/${u.id}/ex/${i - 1}">‹</a>` : ''}${i < list.length - 1 ? `<a class="btn sm" href="#/u/${u.id}/ex/${i + 1}">›</a>` : ''}</div><div class="card" id="exBox"></div>`;
    E.exercise($('#exBox'), x.ex, { id: x.id, vol: u.vol, next: i < list.length - 1 ? () => location.hash = `#/u/${u.id}/ex/${i + 1}` : null });
    return;
  }
  const f = S.exFilter || { src: '', skill: '' };
  const skills = [...new Set(list.map(x => x.ex.skill).filter(Boolean))];
  const srcs = ['SGK', 'SBT', 'Thêm'].filter(s => list.some(x => x.ex.src === s));
  const draw = () => {
    const L = list.map((x, i) => ({ ...x, i })).filter(x => (!f.src || x.ex.src === f.src) && (!f.skill || x.ex.skill === f.skill));
    const groups = {}; L.forEach(x => { const k = x.ex.src || 'Thêm'; (groups[k] = groups[k] || []).push(x); });
    pane.innerHTML = `<div class="toolbar"><div class="seg" id="fSrc"><button data-v="" class="${!f.src ? 'on' : ''}">Tất cả</button>${srcs.map(s => `<button data-v="${s}" class="${f.src === s ? 'on' : ''}">${E.EX_SRC[s][0]} ${s}</button>`).join('')}</div>
      <select id="fSkill"><option value="">Mọi kĩ năng</option>${skills.map(s => `<option value="${s}" ${f.skill === s ? 'selected' : ''}>${E.EX_SKILL[s] || s}</option>`).join('')}</select></div>
      <p class="hint">📗 SGK = bài trong sách giáo khoa · 📘 SBT = sách bài tập · ✨ Thêm = bài tập bổ sung giúp em nắm chắc bài. Làm xong được chấm điểm ngay.</p>
      ${Object.keys(groups).map(k => `<h3 class="mt">${E.EX_SRC[k] ? E.EX_SRC[k][0] + ' ' + E.EX_SRC[k][1] : k}</h3><div class="exlist">${groups[k].map(x => {
        const sc = S.ex[x.id]; return `<a class="exc" href="#/u/${u.id}/ex/${x.i}"><span class="exc-n">${x.i + 1}</span><span class="exc-t"><b>${rich(x.ex.titleVi || x.ex.title || '')}</b><small>${esc(x.ex.sec || '')} · ${E.EX_TYPE[x.ex.type] || x.ex.type} · ${E.exCount(x.ex)} câu</small></span>${sc != null ? `<b class="score ${sc >= 80 ? 'good' : ''}">${sc}%</b>` : '<span class="score new">Mới</span>'}</a>`;
      }).join('')}</div>`).join('') || '<div class="empty">Không có bài phù hợp.</div>'}`;
    $('#fSrc').onclick = e => { const b = e.target.closest('button'); if (!b) return; f.src = b.dataset.v; S.exFilter = f; draw(); };
    $('#fSkill').onchange = e => { f.skill = e.target.value; S.exFilter = f; draw(); };
  };
  draw();
}

/* ----- Trò chơi ----- */
function paneGame(pane, u) {
  const words = u.vocab ? unitWords(u) : (u.units || []).flatMap(n => E.wordsOf(n).map(E.fromIndex));
  pane.innerHTML = `<div class="secs" id="gSel"><button class="chip on" data-g="quiz">⚡ Đố nhanh 10 câu</button><button class="chip" data-g="mem">🃏 Lật thẻ tìm cặp</button>${u.pron && (u.pron.sounds || []).length > 1 ? '<button class="chip" data-g="snd">🎧 Đố âm</button>' : ''}</div><div class="card" id="gBox"></div>`;
  const run = g => g === 'quiz' ? E.quiz($('#gBox'), words) : g === 'mem' ? E.memoryGame($('#gBox'), words) : E.soundQuiz($('#gBox'), u.pron.sounds);
  $('#gSel').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; $$('#gSel .chip').forEach(x => x.classList.toggle('on', x === b)); run(b.dataset.g); };
  run('quiz');
}

/* ---------- Ôn từ (toàn bộ) ---------- */
function srsView() {
  setNav('srs'); setCrumb('<b>Ôn từ hôm nay</b>');
  const learnedUnits = [...new Set(Object.keys(S.srs).map(k => k.split('|')[0]))];
  const words = (IDX.words || []).filter(w => S.srs[E.wkey(w[3], w[0])]).map(E.fromIndex);
  view.innerHTML = `<h1 class="page-h">🃏 Ôn từ hôm nay</h1>
    <p class="hint">Các từ em đã học ở mọi unit sẽ quay lại đúng lúc em sắp quên. Mỗi ngày ôn 5 phút là đủ!</p>
    ${words.length ? '<div id="fcBox"></div>' : `<div class="empty">Em chưa học từ nào. Vào một Unit → <b>🃏 Thẻ nhớ</b> để bắt đầu nhé!<br><a class="btn primary" href="#/u/${(IDX.units[0] || {}).id || 1}/cards">Bắt đầu với Unit 1</a></div>`}
    ${learnedUnits.length ? '' : ''}`;
  if (words.length) E.flashcards($('#fcBox'), words, { newMax: 0 });
}

/* ---------- Tra từ ---------- */
const unaccent = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
function dictView(q0) {
  setNav('dict'); setCrumb('<b>Tra từ</b>');
  view.innerHTML = `<h1 class="page-h">🔎 Tra từ (${(IDX.words || []).length} từ của lớp 6)</h1>
    <input type="search" id="dq" class="big-search" placeholder="Gõ tiếng Anh hoặc tiếng Việt…" value="${esc(q0)}" autofocus>
    <div id="dres" class="dres"></div>`;
  const W = (IDX.words || []).map(w => ({ w, k: unaccent(w[0] + ' | ' + w[1]) }));
  const draw = q => {
    const k = unaccent(q.trim());
    const res = !k ? W.slice(0, 60) : W.filter(x => x.k.includes(k)).sort((a, b) => (unaccent(a.w[0]).startsWith(k) ? 0 : 1) - (unaccent(b.w[0]).startsWith(k) ? 0 : 1)).slice(0, 100);
    $('#dres').innerHTML = res.map(({ w }) => `<div class="drow" data-u="${w[3]}" data-w="${esc(w[0])}"><span class="vc-emoji">${w[4] || '📝'}</span><span><b>${esc(w[0])}</b> <span class="ipa">${esc(w[2] || '')}</span><br>${esc(w[1])}</span><span class="sp"></span>${E.spk(w[0])}<span class="tag light">Unit ${w[3]}</span></div>`).join('') || '<div class="empty">Không tìm thấy.</div>';
  };
  draw(q0);
  $('#dq').oninput = E.debounce(e => draw(e.target.value), 120);
  $('#dres').onclick = async e => {
    if (e.target.closest('[data-say]')) return; const r = e.target.closest('.drow'); if (!r) return;
    const u = await E.loadUnit(r.dataset.u); const v = (u.vocab || []).find(x => x.w === r.dataset.w);
    if (v) E.showWord(E.fromVocab(v, u.id), u.id);
  };
}

/* ---------- Ngữ pháp (toàn bộ) ---------- */
function grammarAll() {
  setNav('grammar'); setCrumb('<b>Ngữ pháp lớp 6</b>');
  const units = IDX.units.filter(u => (u.grammar || []).length);
  view.innerHTML = `<h1 class="page-h">📐 Ngữ pháp tiếng Anh 6</h1><p class="hint">Toàn bộ điểm ngữ pháp cả năm học – chạm để xem công thức, mẹo nhớ và luyện tập.</p>
    <div class="card mm-card"><h3>🧠 Sơ đồ ngữ pháp cả năm</h3><div class="mm-wrap" id="gmm"></div></div>
    <div class="glist">${units.map(u => u.grammar.map((g, i) => `<a class="gcard" href="#/u/${u.id}/grammar/${i}" style="--c:${u.color}"><span class="g-emoji">${g.emoji || '📐'}</span><span><b>${esc(g.title)}</b><small>${esc(g.titleVi || '')}</small></span><span class="tag light">Unit ${u.id}</span></a>`).join('')).join('')}</div>`;
  E.mindmap($('#gmm'), { center: 'GRAMMAR 6', branches: units.map(u => ({ label: 'Unit ' + u.id, labelVi: u.title, emoji: u.emoji, items: u.grammar.map(g => g.title) })) }, {
    mode: 'show-en', onLeaf: t => { const u = units.find(x => x.grammar.some(g => g.title === t)); if (u) location.hash = `#/u/${u.id}/grammar/${u.grammar.findIndex(g => g.title === t)}`; },
  });
}

/* ---------- Tiến độ & cài đặt ---------- */
function meView() {
  setNav('me'); setCrumb('<b>Tiến độ của em</b>');
  const lv = [0, 0, 0, 0]; Object.values(S.srs).forEach(c => lv[c.b <= 0 ? 0 : c.b <= 2 ? 1 : c.b <= 4 ? 2 : 3]++);
  const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days.push([d, S.days[k] || 0]); }
  const mx = Math.max(10, ...days.map(d => d[1]));
  view.innerHTML = `<h1 class="page-h">📊 Tiến độ của em</h1>
    <div class="stats"><div class="stat"><b>⭐ ${S.xp}</b><span>điểm</span></div><div class="stat"><b>🔥 ${S.streak.n}</b><span>ngày liên tiếp</span></div><div class="stat"><b>🔤 ${lv[2] + lv[3]}</b><span>từ đã nhớ</span></div><div class="stat"><b>📝 ${Object.keys(S.ex).length}</b><span>bài tập đã làm</span></div></div>
    <div class="card"><h3>📅 14 ngày gần đây</h3><div class="bars">${days.map(([d, v]) => `<div class="bar" title="${d.toLocaleDateString('vi-VN')}: ${v} điểm"><i style="height:${v / mx * 100}%"></i><small>${d.getDate()}</small></div>`).join('')}</div></div>
    <div class="card"><h3>📚 Từng bài</h3>${IDX.units.filter(m => m.kind !== 'review').map(m => { const p = unitProgress(m); return `<a class="prow" href="#/u/${m.id}/map"><span>${m.emoji} Unit ${m.id}: ${esc(m.title)}</span><span class="pbar"><i style="width:${p.pct}%;background:${m.color}"></i></span><b>${p.pct}%</b></a>`; }).join('')}</div>
    <div class="card"><h3>⚙️ Cài đặt</h3>
      <label class="set"><input type="checkbox" id="sVi" ${S.set.showVi ? 'checked' : ''}> Mở bài học là hiện sẵn bản dịch tiếng Việt (nút “🌐 Dịch tất cả”)</label>
      <label class="set"><input type="checkbox" id="sAuto" ${S.set.autoPlay ? 'checked' : ''}> Tự phát âm khi mở thẻ từ</label>
      <label class="set"><input type="checkbox" id="sBi" ${S.set.bilingual ? 'checked' : ''}> Khi “Nghe cả phần”: đọc câu tiếng Anh rồi đọc tiếng Việt</label>
      <label class="set">Tốc độ đọc: <input type="range" id="sRate" min="0.6" max="1.2" step="0.1" value="${S.set.rate}"> <b id="sRateV">${S.set.rate}×</b> <button class="btn sm" data-say="Hello! Welcome to English six.">Thử 🔊</button></label>
      <div class="row"><button class="btn" id="bInst">📲 Cài app lên điện thoại</button></div>
      <div class="row"><button class="btn" id="bExp">⬇ Sao lưu tiến độ</button><button class="btn" id="bImp">⬆ Khôi phục</button><input type="file" id="fImp" accept=".json" hidden><button class="btn bad" id="bReset">🗑 Xoá tiến độ</button></div>
    </div>`;
  $('#sVi').onchange = e => { S.set.showVi = e.target.checked; E.save(); };
  $('#sAuto').onchange = e => { S.set.autoPlay = e.target.checked; E.save(); };
  $('#sBi').onchange = e => { S.set.bilingual = e.target.checked; E.save(); };
  $('#sRate').oninput = e => { S.set.rate = +e.target.value; $('#sRateV').textContent = S.set.rate + '×'; E.save(); };
  $('#bExp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = 'english6-tien-do-' + E.today() + '.json'; a.click(); };
  $('#bImp').onclick = () => $('#fImp').click();
  $('#bInst').onclick = installHelp;
  $('#fImp').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const d = JSON.parse(t); if (!d.srs) throw 0; localStorage.setItem('eng6-v1', t); location.reload(); } catch (x) { E.toast('File không hợp lệ'); } }); };
  $('#bReset').onclick = () => { if (confirm('Xoá toàn bộ tiến độ học? Không thể hoàn tác.')) { localStorage.removeItem('eng6-v1'); location.reload(); } };
}

/* ---------- Hướng dẫn phương pháp ghi nhớ ---------- */
function guideView() {
  setNav(''); setCrumb('<b>Cách học để nhớ lâu</b>');
  const M = [
    ['🧠', 'Sơ đồ tư duy (Mind map)', 'Não nhớ hình ảnh và mối liên hệ tốt hơn danh sách dài. Mỗi Unit có sơ đồ chia từ theo nhóm chủ đề. Hãy dùng chế độ <b>“Che từ – đố em”</b>: nhìn nghĩa, nhớ từ, rồi chạm để kiểm tra.'],
    ['🃏', 'Lặp lại ngắt quãng', 'Ôn một từ đúng lúc sắp quên (sau 10 phút, 1 ngày, 3 ngày, 7 ngày, 15 ngày, 30 ngày) giúp từ đi vào trí nhớ dài hạn. App tự tính lịch – em chỉ cần vào <b>“Ôn từ hôm nay”</b> mỗi ngày.'],
    ['🙋', 'Tự kiểm tra (nhớ chủ động)', 'Cố nhớ lại nghĩa <b>trước khi</b> lật thẻ hiệu quả gấp nhiều lần so với đọc đi đọc lại. Đừng sợ sai – sai rồi sửa là nhớ lâu nhất!'],
    ['👀👂✋', 'Học bằng nhiều giác quan', 'Nhìn hình (emoji) + nghe phát âm 🔊 + nói theo 🎤 + viết ✍️. Càng nhiều giác quan, não càng có nhiều “đường” để nhớ lại.'],
    ['💬', 'Học từ trong câu', 'Mỗi từ có 3–4 câu ví dụ thông dụng. Hãy đọc to câu ví dụ và thử thay bằng thông tin của em, VD: <i>My favourite subject is <b>maths</b>.</i>'],
    ['🎨', 'Mẹo nhớ liên tưởng', 'Mỗi từ có “💡 Mẹo nhớ”: tách từ, âm gần giống tiếng Việt, hình ảnh vui. Em cũng có thể tự nghĩ ra mẹo của riêng mình – mẹo càng buồn cười càng dễ nhớ!'],
    ['🧩', 'Ngữ pháp = công thức + mẹo + luyện ngay', 'Học công thức trong bảng, đọc “Lỗi hay gặp” để tránh, nhớ “câu thần chú”, rồi làm ngay phần “Luyện tập ngay”.'],
    ['🗂️', 'Chia nhỏ (chunking)', 'Học 5–7 từ mỗi lần theo nhóm chủ đề thay vì cả danh sách. Dùng bộ lọc chủ đề trong tab Từ vựng.'],
    ['🎮', 'Vừa chơi vừa học', 'Đố nhanh, lật thẻ tìm cặp, ghép chữ cái… giúp ôn mà không chán. Mỗi câu đúng được ⭐ – giữ chuỗi 🔥 mỗi ngày nhé!'],
  ];
  view.innerHTML = `<h1 class="page-h">💡 Cách học để nhớ lâu</h1>
    <div class="card"><h3>📅 Mỗi buổi học 15–20 phút</h3><ol class="plan"><li>🃏 <b>Ôn từ hôm nay</b> (3–5 phút)</li><li>🗺️ Xem <b>sơ đồ tư duy</b> của Unit đang học</li><li>📖 <b>Nghe bài</b> trong sách, bật song ngữ nếu chưa hiểu</li><li>🔤 Học <b>5–7 từ mới</b> + đọc câu ví dụ thành tiếng</li><li>✍️ <b>Luyện viết</b> các từ vừa học</li><li>📝 Làm <b>1–2 bài tập</b> (SGK → SBT → bài thêm)</li></ol></div>
    <div class="mgrid">${M.map(([i, t, d]) => `<div class="card mtd"><div class="mtd-i">${i}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
    <div class="card"><h3>👨‍👩‍👧 Dành cho phụ huynh</h3><p>Khuyến khích con học đều mỗi ngày (chuỗi 🔥), cùng con nghe – đọc to các câu hội thoại, xem trang <a href="#/me">Tiến độ</a> để biết con đã nhớ bao nhiêu từ và làm bài tập đến đâu. Tiến độ lưu trên máy; có thể sao lưu ra file.</p></div>`;
}

/* ---------- cài app lên điện thoại ---------- */
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installPrompt = null;
function installHelp() {
  E.modal('📲 Cài English 6 lên điện thoại', `
    <p>Cài xong, app có <b>biểu tượng riêng trên màn hình chính</b>, mở toàn màn hình như app thật và <b>học được cả khi không có mạng</b>.</p>
    ${installPrompt ? '<p><button class="btn primary big" id="doInstall">📲 Cài app ngay</button></p>' : ''}
    <div class="card"><h3>🤖 Điện thoại Android</h3><ol>
      <li>Mở trang này bằng <b>Chrome</b>.</li>
      <li>Bấm nút <b>⋮</b> (góc trên bên phải).</li>
      <li>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b> → <b>Cài đặt</b>.</li></ol></div>
    <div class="card"><h3>🍎 iPhone / iPad</h3><ol>
      <li>Mở trang này bằng <b>Safari</b>.</li>
      <li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên ⬆ ở dưới màn hình).</li>
      <li>Kéo xuống, chọn <b>Thêm vào MH chính</b> → <b>Thêm</b>.</li></ol></div>
    <p class="hint">💡 Mở link từ Zalo/Messenger: hãy bấm “Mở bằng trình duyệt” (Chrome hoặc Safari) trước rồi mới cài.<br>💡 Sau khi cài: vào mỗi Unit → <b>📥 Học không cần mạng</b> để tải sẵn âm thanh.</p>`, b => {
    const d = b.querySelector('#doInstall');
    if (d) d.onclick = async () => { installPrompt.prompt(); const r = await installPrompt.userChoice; installPrompt = null; E.closeModal(); if (r && r.outcome === 'accepted') E.toast('🎉 Đã cài English 6!'); refreshInstall(); };
  });
}
E.installHelp = installHelp;
function refreshInstall() {
  const show = !isStandalone() && location.protocol.startsWith('http');
  let b = $('#btnInstall');
  if (show && !b) {
    b = document.createElement('button'); b.id = 'btnInstall'; b.className = 'pill install'; b.textContent = '📲 Cài app';
    b.onclick = () => installPrompt && !isIOS ? (async () => { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; refreshInstall(); })() : installHelp();
    $('.top-right').prepend(b);
  }
  if (!show && b) b.remove();
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; refreshInstall(); });
window.addEventListener('appinstalled', () => { installPrompt = null; const b = $('#btnInstall'); if (b) b.remove(); E.toast('🎉 Đã cài English 6 lên máy!'); });
refreshInstall();

/* ---------- khởi động ---------- */
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    // thanh báo có bản mới: ở lại đến khi bấm, không bị thông báo khác che
    const showUpdate = w => {
      if (!navigator.serviceWorker.controller) return;
      let bar = $('#updBar');
      if (!bar) {
        bar = document.createElement('div'); bar.id = 'updBar'; bar.className = 'upd-bar';
        bar.innerHTML = '<span>🎉 Đã có phiên bản mới</span><button class="btn primary sm">Cập nhật ngay</button>';
        document.body.appendChild(bar);
      }
      bar.querySelector('button').onclick = () => {
        bar.querySelector('button').textContent = 'Đang cập nhật…';
        const nw = reg.waiting || w;
        nw.addEventListener('statechange', () => { if (nw.state === 'activated') location.reload(); });
        nw.postMessage('skipWaiting');
        setTimeout(() => location.reload(), 3000);
      };
    };
    const onUpdate = w => { if (!w) return; if (w.state === 'installed') return showUpdate(w); w.addEventListener('statechange', () => { if (w.state === 'installed') showUpdate(w); }); };
    if (reg.waiting) onUpdate(reg.waiting);
    if (reg.installing) onUpdate(reg.installing);
    reg.addEventListener('updatefound', () => onUpdate(reg.installing));
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(check, 30 * 60 * 1000);
    // tải sẵn dữ liệu mọi bài + từ điển (để học offline)
    setTimeout(() => { if (navigator.serviceWorker.controller) { IDX.units.forEach(u => fetch('data/' + u.file + '?v=' + IDX.ver).catch(() => {})); E.loadGloss(); } }, 4000);
  }).catch(() => {});
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
})();
