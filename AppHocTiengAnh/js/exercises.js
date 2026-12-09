/* Trình làm bài tập: mcq · fill · tf · match · order · rewrite · sort · speak
   E6.exercise(container, ex, {id, onDone(pct)}) */
(function () {
'use strict';
const E = window.E6, esc = E.esc, rich = E.rich;
const SRC = { SGK: ['📗', 'Sách giáo khoa'], SBT: ['📘', 'Sách bài tập'], 'Thêm': ['✨', 'Bài tập thêm'] };
const SKILL = { vocab: 'Từ vựng', grammar: 'Ngữ pháp', pron: 'Phát âm', reading: 'Đọc hiểu', listening: 'Nghe', writing: 'Viết', speaking: 'Nói' };
const TYPE = { mcq: 'Chọn đáp án', fill: 'Điền từ', tf: 'Đúng / Sai', match: 'Nối', order: 'Sắp xếp câu', rewrite: 'Viết lại câu', sort: 'Phân loại', speak: 'Luyện nói / viết' };
E.EX_SRC = SRC; E.EX_SKILL = SKILL; E.EX_TYPE = TYPE;
E.exCount = ex => ex.type === 'match' ? (ex.pairs || []).length : (ex.items || []).length;
const blankHtml = s => rich(s).replace(/_{3,}/g, '<span class="blank">______</span>');

E.passageHtml = (p, vol) => {
  if (!p) return '';
  const hasBlank = /_{3,}|\(\d+\)/.test(p.en || '');
  return `<div class="passage">
    ${p.title ? `<h4>${esc(p.title)}</h4>` : ''}
    <div class="p-en">${blankHtml(p.en || '').replace(/\n/g, '<br>')}</div>
    <div class="p-tools">${!hasBlank && p.en ? E.spk(p.en) : ''}${p.vi ? `<button class="btn ghost sm" data-toggle-vi>🇻🇳 Dịch</button>` : ''}</div>
    ${p.vi ? `<div class="p-vi" hidden>${rich(p.vi)}</div>` : ''}
  </div>`;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-toggle-vi]'); if (b) { const v = b.closest('.passage').querySelector('.p-vi'); v.hidden = !v.hidden; } });

E.exercise = function (box, ex, opt = {}) {
  const id = opt.id;
  const state = { total: 0, done: 0, right: 0 };
  const items = ex.items || [];
  const src = SRC[ex.src] || SRC['Thêm'];
  box.innerHTML = `<div class="ex" data-type="${ex.type}">
    <div class="ex-head">
      <div class="ex-tags"><span class="tag src">${src[0]} ${esc(ex.src || 'Thêm')}</span>${ex.skill ? `<span class="tag">${SKILL[ex.skill] || ex.skill}</span>` : ''}<span class="tag light">${TYPE[ex.type] || ex.type}</span>${ex.sec ? `<span class="tag light">${esc(ex.sec)}</span>` : ''}</div>
      <h3>${rich(ex.title || '')}</h3>
      ${ex.titleVi ? `<p class="vi-ins">👉 ${rich(ex.titleVi)}</p>` : ''}
      ${ex.track ? E.trackBtn(opt.vol || 1, ex.track, ex.sec) : ''}
    </div>
    ${E.passageHtml(ex.passage)}
    ${ex.bank && ex.bank.length ? `<div class="bank">${ex.bank.map(w => `<button class="chip" data-bank="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}
    <div class="ex-body"></div>
    <div class="ex-foot"><span class="ex-progress"></span><span class="sp"></span>
      ${['fill', 'rewrite'].includes(ex.type) ? '<button class="btn primary" data-act="checkall">✔ Kiểm tra</button>' : ''}
      <button class="btn ghost" data-act="reset">↺ Làm lại</button></div>
    <div class="ex-result" hidden></div>
  </div>`;
  const body = E.$('.ex-body', box), prog = E.$('.ex-progress', box);
  const upd = () => { prog.textContent = `Đã làm ${state.done}/${state.total} · Đúng ${state.right}`; if (state.total && state.done >= state.total) finish(); };
  const mark = ok => { state.done++; if (ok) state.right++; upd(); };
  let finished = false;
  function finish() {
    if (finished) return; finished = true;
    const pct = Math.round(state.right / state.total * 100), stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0;
    const r = E.$('.ex-result', box); r.hidden = false;
    r.innerHTML = `<div class="stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><b>${state.right}/${state.total} câu đúng (${pct}%)</b>
      <p>${pct === 100 ? 'Xuất sắc! Em làm đúng tất cả 🎉' : pct >= 70 ? 'Giỏi lắm! Xem lại các câu sai nhé.' : 'Cố lên! Đọc kĩ phần giải thích rồi làm lại nhé 💪'}</p>
      <button class="btn primary" data-act="reset">↺ Làm lại</button> ${opt.next ? '<button class="btn" data-act="next">Bài tiếp ›</button>' : ''}`;
    if (id) { const old = E.state.ex[id] || 0; E.state.ex[id] = Math.max(old, pct); }
    E.addXP(state.right + (pct >= 70 ? 5 : 0));
    if (pct === 100) confetti(r);
    if (opt.onDone) opt.onDone(pct);
  }
  box.onclick = e => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'reset') E.exercise(box, ex, opt);
    if (a.dataset.act === 'next' && opt.next) opt.next();
    if (a.dataset.act === 'checkall') E.$$('.fill-item:not(.done) [data-check], .rw-item:not(.done) [data-check]', box).forEach(b => b.click());
  };
  const R = RENDER[ex.type] || RENDER.speak;
  state.total = R(body, ex, mark, box, opt);
  upd();
};

function feedback(el, ok, right, exp) {
  el.classList.add('done', ok ? 'ok' : 'bad');
  const f = document.createElement('div'); f.className = 'fb ' + (ok ? 'ok' : 'bad');
  f.innerHTML = (ok ? '✅ Đúng rồi!' : '❌ Chưa đúng.' + (right ? ` Đáp án: <b>${rich(right)}</b>` : '')) + (exp ? `<div class="exp">💡 ${rich(exp)}</div>` : '');
  el.appendChild(f);
}
const confetti = el => { const c = document.createElement('div'); c.className = 'confetti'; c.innerHTML = '🎉✨⭐🎊🌟'.repeat(3).split('').filter(x => x.trim()).map((x, i) => `<i style="--i:${i}">${x}</i>`).join(''); el.appendChild(c); setTimeout(() => c.remove(), 2500); };
E.confetti = confetti;

const RENDER = {
  mcq(body, ex, mark) {
    const its = ex.items || [];
    body.innerHTML = its.map((it, i) => `<div class="q-item mcq-item" data-i="${i}">
      <div class="q"><span class="qn">${i + 1}</span><span>${blankHtml(it.q || '')}</span></div>
      <div class="opts">${(it.opts || []).map((o, k) => `<button class="opt" data-k="${k}"><span class="ol">${'ABCDEF'[k]}</span> ${rich(o)}</button>`).join('')}</div></div>`).join('');
    body.onclick = e => {
      const b = e.target.closest('.opt'); if (!b) return; const q = b.closest('.mcq-item'); if (q.classList.contains('done')) return;
      const it = its[+q.dataset.i], k = +b.dataset.k, ok = k === it.a;
      b.classList.add(ok ? 'right' : 'wrong'); q.querySelectorAll('.opt')[it.a].classList.add('right');
      feedback(q, ok, ok ? '' : 'ABCDEF'[it.a] + '. ' + it.opts[it.a], it.exp); mark(ok);
    };
    return its.length;
  },
  tf(body, ex, mark) {
    const its = ex.items || [];
    body.innerHTML = its.map((it, i) => `<div class="q-item tf-item" data-i="${i}"><div class="q"><span class="qn">${i + 1}</span><span>${rich(it.q)}</span></div>
      <div class="opts tf"><button class="opt" data-v="1">✔ True (Đúng)</button><button class="opt" data-v="0">✘ False (Sai)</button></div></div>`).join('');
    body.onclick = e => {
      const b = e.target.closest('.opt'); if (!b) return; const q = b.closest('.tf-item'); if (q.classList.contains('done')) return;
      const it = its[+q.dataset.i], v = b.dataset.v === '1', ok = v === !!it.a;
      b.classList.add(ok ? 'right' : 'wrong'); q.querySelector(`.opt[data-v="${it.a ? 1 : 0}"]`).classList.add('right');
      feedback(q, ok, ok ? '' : (it.a ? 'True' : 'False'), it.exp); mark(ok);
    };
    return its.length;
  },
  fill(body, ex, mark, box) {
    const its = ex.items || [];
    body.innerHTML = its.map((it, i) => {
      let q = rich(it.q || ''); const inp = `<input class="fill-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Điền vào chỗ trống" size="${Math.max(6, Math.min(24, (it.a && it.a[0] || '').length + 2))}">`;
      q = /_{3,}/.test(q) ? q.replace(/_{3,}/, inp).replace(/_{3,}/g, '<span class="blank">____</span>') : q + ' ' + inp;
      return `<div class="q-item fill-item" data-i="${i}"><div class="q"><span class="qn">${i + 1}</span><span>${q}${it.hint ? ` <span class="hint">(${rich(it.hint)})</span>` : ''}</span></div>
      <button class="btn sm" data-check>Kiểm tra</button></div>`;
    }).join('');
    let last = null;
    body.addEventListener('focusin', e => { if (e.target.matches('.fill-in')) last = e.target; });
    const check = q => {
      if (q.classList.contains('done')) return; const it = its[+q.dataset.i], inp = q.querySelector('input');
      if (!inp.value.trim()) { inp.focus(); return; }
      const ok = E.sameAns(inp.value, it.a); inp.readOnly = true; inp.classList.add(ok ? 'right' : 'wrong');
      feedback(q, ok, ok ? '' : [].concat(it.a)[0], it.exp); mark(ok);
      const nx = q.nextElementSibling && q.nextElementSibling.querySelector('input'); if (nx && !nx.readOnly) nx.focus();
    };
    body.onclick = e => { const b = e.target.closest('[data-check]'); if (b) check(b.closest('.q-item')); };
    body.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('.fill-in')) { e.preventDefault(); check(e.target.closest('.q-item')); } };
    E.$$('[data-bank]', box).forEach(c => c.onclick = () => {
      const t = last && !last.readOnly ? last : E.$$('.fill-in', body).find(x => !x.value && !x.readOnly); if (!t) return;
      t.value = c.dataset.bank; t.focus(); c.classList.add('used');
    });
    return its.length;
  },
  rewrite(body, ex, mark) {
    const its = ex.items || [];
    body.innerHTML = its.map((it, i) => `<div class="q-item rw-item" data-i="${i}"><div class="q"><span class="qn">${i + 1}</span><span>${rich(it.q || '')}</span></div>
      <div class="rw-row">${it.cue ? `<span class="cue">→ ${rich(it.cue)}</span>` : ''}<textarea class="rw-in" rows="2" placeholder="${esc(E.plain(it.cue || 'Viết câu của em…'))}" spellcheck="false"></textarea></div>
      <button class="btn sm" data-check>Kiểm tra</button></div>`).join('');
    // gõ sẵn phần đầu câu gợi ý (bỏ dấu …)
    E.$$('.rw-item', body).forEach(q => { const it = its[+q.dataset.i]; const c = E.plain(it.cue || '').replace(/(\.{3}|…|_+)\s*$/, '').trim(); if (c && !/^\(/.test(c)) q.querySelector('textarea').value = c + ' '; });
    const check = q => {
      if (q.classList.contains('done')) return; const it = its[+q.dataset.i], inp = q.querySelector('textarea');
      if (!inp.value.trim()) return inp.focus();
      const ok = E.sameAns(inp.value, it.a); inp.readOnly = true; inp.classList.add(ok ? 'right' : 'wrong');
      feedback(q, ok, ok ? '' : [].concat(it.a)[0], it.exp); mark(ok);
    };
    body.onclick = e => { const b = e.target.closest('[data-check]'); if (b) check(b.closest('.q-item')); };
    body.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches('.rw-in')) { e.preventDefault(); check(e.target.closest('.q-item')); } };
    return its.length;
  },
  order(body, ex, mark) {
    const its = ex.items || [];
    body.innerHTML = its.map((it, i) => {
      const toks = String(it.a).trim().split(/\s+/); let sh = E.shuffle(toks.map((t, k) => [t, k]));
      for (let n = 0; n < 5 && sh.every((x, k) => x[1] === k) && toks.length > 1; n++) sh = E.shuffle(sh);
      return `<div class="q-item ord-item" data-i="${i}"><div class="q"><span class="qn">${i + 1}</span>${it.vi ? `<span class="hint">💬 ${esc(it.vi)}</span>` : '<span class="hint">Sắp xếp thành câu đúng</span>'}</div>
        <div class="ord-ans" aria-label="Câu của em"></div>
        <div class="ord-pool">${sh.map(([t]) => `<button class="chip">${esc(t)}</button>`).join('')}</div>
        <div class="row"><button class="btn sm" data-check>Kiểm tra</button><button class="btn ghost sm" data-clear>Xoá</button></div></div>`;
    }).join('');
    body.onclick = e => {
      const q = e.target.closest('.ord-item'); if (!q || q.classList.contains('done')) return;
      const chip = e.target.closest('.chip'), ans = q.querySelector('.ord-ans'), pool = q.querySelector('.ord-pool');
      if (chip) { (chip.parentElement === pool ? ans : pool).appendChild(chip); return; }
      if (e.target.closest('[data-clear]')) { E.$$('.chip', ans).forEach(c => pool.appendChild(c)); return; }
      if (e.target.closest('[data-check]')) {
        if (pool.children.length) { E.toast('Hãy dùng hết các từ nhé!'); return; }
        const it = its[+q.dataset.i], s = E.$$('.chip', ans).map(c => c.textContent).join(' ');
        const ok = E.sameAns(s, [it.a].concat(it.alt || [])); ans.classList.add(ok ? 'right' : 'wrong');
        feedback(q, ok, ok ? '' : it.a, it.exp); mark(ok); if (ok) E.say(it.a);
      }
    };
    return its.length;
  },
  match(body, ex, mark) {
    const pairs = ex.pairs || [], right = E.shuffle(pairs.map((p, i) => [p[1], i]));
    body.innerHTML = `<p class="hint">Chạm một ô bên trái, rồi chạm ô tương ứng bên phải.</p><div class="match">
      <div class="m-col">${pairs.map((p, i) => `<button class="m-cell" data-l="${i}">${rich(p[0])}</button>`).join('')}</div>
      <div class="m-col">${right.map(([t, i]) => `<button class="m-cell" data-r="${i}">${rich(t)}</button>`).join('')}</div></div>`;
    let sel = null; const missed = new Set();
    body.onclick = e => {
      const c = e.target.closest('.m-cell'); if (!c || c.classList.contains('ok')) return;
      if (c.dataset.l != null) { E.$$('.m-cell.sel', body).forEach(x => x.classList.remove('sel')); sel = c; c.classList.add('sel'); if (/^[A-Za-z]/.test(E.plain(pairs[+c.dataset.l][0]))) E.say(pairs[+c.dataset.l][0]); return; }
      if (!sel) { E.toast('Chọn ô bên trái trước nhé'); return; }
      const li = +sel.dataset.l, ri = +c.dataset.r;
      if (li === ri) { sel.classList.remove('sel'); sel.classList.add('ok'); c.classList.add('ok'); mark(!missed.has(li)); sel = null; }
      else { missed.add(li); c.classList.add('shake'); setTimeout(() => c.classList.remove('shake'), 500); }
    };
    return pairs.length;
  },
  sort(body, ex, mark) {
    const its = E.shuffle((ex.items || []).map((x, i) => [x[0], x[1], i]));
    body.innerHTML = `<p class="hint">Chạm một từ, rồi chạm vào nhóm đúng.</p><div class="sort-pool">${its.map(([w, g, i]) => `<button class="chip" data-i="${i}">${rich(w)}</button>`).join('')}</div>
      <div class="sort-groups">${(ex.groups || []).map(g => `<div class="sort-g" data-g="${esc(g)}"><h5>${rich(g)}</h5><div class="sort-in"></div></div>`).join('')}</div>`;
    let sel = null;
    body.onclick = e => {
      const c = e.target.closest('.sort-pool .chip'); if (c) { E.$$('.chip.sel', body).forEach(x => x.classList.remove('sel')); sel = c; c.classList.add('sel'); return; }
      const g = e.target.closest('.sort-g'); if (!g || !sel) return;
      const it = ex.items[+sel.dataset.i], ok = it[1] === g.dataset.g;
      sel.classList.remove('sel'); sel.classList.add(ok ? 'right' : 'wrong'); sel.disabled = true;
      const target = ok ? g : E.$$('.sort-g', body).find(x => x.dataset.g === it[1]);
      if (target) target.querySelector('.sort-in').appendChild(sel);
      if (!ok) E.toast(`“${E.plain(it[0])}” thuộc nhóm <b>${esc(it[1])}</b>`);
      sel = null; mark(ok);
    };
    return its.length;
  },
  speak(body, ex, mark) {
    const its = ex.items || [];
    body.innerHTML = its.map((it, i) => `<div class="q-item sp-item"><div class="q"><span class="qn">${i + 1}</span><span>${rich(it.q || '')}</span></div>
      ${it.tipVi ? `<p class="hint">💡 ${rich(it.tipVi)}</p>` : ''}
      ${(it.model || []).length ? `<details class="model"><summary>📄 Xem bài mẫu</summary>${it.model.map(m => `<div class="line"><div class="en">${E.tapWords(m.en)} ${E.spk(m.en)} ${E.mic(m.en)}</div>${m.vi ? `<div class="vi">${rich(m.vi)}</div>` : ''}</div>`).join('')}</details>` : ''}
      <textarea class="rw-in" rows="3" placeholder="Viết / nói câu trả lời của em ở đây…"></textarea>
      <button class="btn sm" data-selfok>Em đã làm xong ✔</button></div>`).join('');
    body.onclick = e => { const b = e.target.closest('[data-selfok]'); if (!b || b.disabled) return; b.disabled = true; b.textContent = '👍 Tốt lắm!'; mark(true); };
    return its.length;
  },
};
})();
