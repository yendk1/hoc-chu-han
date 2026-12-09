/* Luyện tập từ vựng: thẻ ghi nhớ (SRS), đố nhanh, luyện viết, đố âm, lật thẻ.
   Một "từ" có dạng {w, vi, ipa, u, emoji, pos, ex:[{en,vi}], mem} */
(function () {
'use strict';
const E = window.E6, esc = E.esc, rich = E.rich;
const POS = { n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ', prep: 'giới từ', phr: 'cụm từ', conj: 'liên từ', pron: 'đại từ' };
E.POS = POS;
E.fromVocab = (v, u) => ({ w: v.w, vi: v.vi, ipa: v.ipa, u, emoji: v.emoji, pos: v.pos, ex: v.ex || [], mem: v.mem, col: v.col });
E.fromIndex = r => ({ w: r[0], vi: r[1], ipa: r[2], u: r[3], emoji: r[4], pos: r[5], ex: r[6] ? [{ en: r[6], vi: r[7] }] : [], mem: r[8] });
const levelTxt = b => ['🆕 Mới', '🌱 Đang học', '🌱 Đang học', '🌿 Nhớ', '🌿 Nhớ', '🌳 Thuộc lòng', '🌳 Thuộc lòng'][b || 0];
E.levelTxt = levelTxt;

/* ---------- thẻ từ chi tiết (popup) ---------- */
E.wordCard = (v, u) => {
  const k = E.wkey(u, v.w);
  return `<div class="wcard">
    <div class="wc-top"><span class="wc-emoji">${v.emoji || '📝'}</span><div><div class="wc-w">${esc(v.w)} ${E.spk(v.w)} <button class="spk slow" data-say="${esc(v.w)}" data-rate="0.6" title="Nghe chậm">🐢</button> ${E.mic(v.w)}</div>
    <div class="wc-ipa">${esc(v.ipa || '')} ${v.pos ? `<span class="pos">${POS[v.pos] || v.pos}</span>` : ''}</div></div></div>
    <div class="wc-vi">${esc(v.vi)} ${E.spk(v.vi, 'vi')}</div>
    ${v.mem ? `<div class="mem">💡 <b>Mẹo nhớ:</b> ${rich(v.mem)}</div>` : ''}
    ${(v.col || []).length ? `<div class="col"><b>Cụm từ hay gặp:</b> ${v.col.map(c => `<span class="chip sm">${esc(c)} ${E.spk(c)}</span>`).join(' ')}</div>` : ''}
    ${(v.ex || []).length ? `<div class="wc-ex"><b>Ví dụ:</b>${v.ex.map(x => `<div class="line"><div class="en">${hl(x.en, v.w)} ${E.spk(x.en)} ${E.mic(x.en)}</div><div class="vi">${esc(x.vi || '')} ${x.vi ? E.spk(x.vi, 'vi') : ''}</div></div>`).join('')}</div>` : ''}
    <div class="wc-lv">Mức nhớ: <b>${levelTxt(E.srsLevel(k))}</b></div></div>`;
};
E.showWord = (v, u) => { E.modal('📖 Từ mới', E.wordCard(v, u)); E.say(v.w); };
// tô đậm từ trong câu ví dụ
function formsRe(w) {
  const base = w.toLowerCase().trim(); const parts = base.split(/\s+/);
  if (parts.length > 1) return new RegExp('\\b(' + parts.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+') + '\\w*)', 'i');
  const b = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), stem = b.replace(/e$/, '').replace(/y$/, '');
  return new RegExp('\\b(' + b + '(s|es|d|ed|ing|er|est)?|' + stem + '(ies|ied|ier|iest|ing|ed)|' + b + b.slice(-1) + '(ed|ing|er|est))\\b', 'i');
}
E.formsRe = formsRe;
function hl(s, w) {
  s = String(s || ''); const m = s.match(formsRe(w));
  if (!m) return E.tapWords(s);
  const a = m.index, b = a + m[0].length;
  return E.tapWords(s.slice(0, a)) + '<mark>' + E.tapWords(m[0]) + '</mark>' + E.tapWords(s.slice(b));
}
E.hlWord = hl;

/* ---------- 1. Thẻ ghi nhớ (Leitner) ---------- */
E.flashcards = (box, words, opt = {}) => {
  const now = Date.now();
  const due = words.filter(v => { const c = E.srsGet(E.wkey(v.u, v.w)); return c && c.d <= now; });
  const fresh = words.filter(v => !E.srsGet(E.wkey(v.u, v.w)));
  let queue = opt.all ? E.shuffle(words) : E.shuffle(due).concat(fresh.slice(0, opt.newMax || 10));
  if (!queue.length) {
    box.innerHTML = `<div class="empty">🎉 Em đã ôn hết các thẻ đến hạn!<br><small>Thẻ sẽ quay lại đúng lúc em sắp quên (sau 1, 3, 7, 15, 30 ngày).</small><br><button class="btn primary" data-all>Ôn lại tất cả ${words.length} từ</button></div>`;
    box.querySelector('[data-all]').onclick = () => E.flashcards(box, words, { ...opt, all: true }); return;
  }
  let rev = opt.reverse || false, i = 0, ok = 0, again = 0; const total = queue.length;
  const draw = () => {
    if (i >= queue.length) {
      box.innerHTML = `<div class="empty">🏁 Xong lượt ôn!<br><b>${ok}</b> thẻ nhớ ngay · <b>${again}</b> lần cần ôn lại.<br><small>Quay lại vào ngày mai để ôn đúng lúc nhé – đó là bí quyết nhớ lâu!</small><br><button class="btn primary" data-again>Ôn tiếp</button></div>`;
      box.querySelector('[data-again]').onclick = () => E.flashcards(box, words, opt); E.confetti(box.firstChild); return;
    }
    const v = queue[i], k = E.wkey(v.u, v.w), lv = E.srsLevel(k);
    box.innerHTML = `<div class="fc-bar"><span>Thẻ ${Math.min(i + 1, total)}/${total}${queue.length > total ? ' (+' + (queue.length - total) + ' ôn lại)' : ''}</span><span class="sp"></span>
      <label class="tgl"><input type="checkbox" ${rev ? 'checked' : ''} data-rev> Nhìn nghĩa → nhớ từ</label></div>
      <div class="fc" tabindex="0"><div class="fc-in">
        <div class="fc-face front">${rev
          ? `<div class="fc-emoji">${v.emoji || '💭'}</div><div class="fc-vi">${esc(v.vi)}</div><div class="hint">Từ tiếng Anh là gì?</div>`
          : `<div class="fc-emoji">${v.emoji || '📝'}</div><div class="fc-w">${esc(v.w)}</div><div class="hint">Nghĩa là gì? Chạm để lật thẻ</div>`}
          <div class="fc-lv">${levelTxt(lv)}</div></div>
        <div class="fc-face back">
          <div class="fc-w sm">${esc(v.w)} ${E.spk(v.w)}</div><div class="wc-ipa">${esc(v.ipa || '')} ${v.pos ? `<span class="pos">${POS[v.pos] || v.pos}</span>` : ''}</div>
          <div class="fc-vi">${esc(v.vi)}</div>
          ${v.mem ? `<div class="mem">💡 ${rich(v.mem)}</div>` : ''}
          ${v.ex && v.ex[0] ? `<div class="line"><div class="en">${hl(v.ex[0].en, v.w)} ${E.spk(v.ex[0].en)}</div><div class="vi">${esc(v.ex[0].vi || '')}</div></div>` : ''}
        </div></div></div>
      <div class="fc-btns"><button class="btn bad big" data-g="0" disabled>😕 Chưa nhớ</button><button class="btn good big" data-g="1" disabled>😄 Nhớ rồi</button></div>`;
    const fc = box.querySelector('.fc'), flip = () => { fc.classList.add('flipped'); E.$$('[data-g]', box).forEach(b => b.disabled = false); E.say(v.w); };
    fc.onclick = e => { if (e.target.closest('[data-say]')) return; fc.classList.contains('flipped') ? fc.classList.remove('flipped') : flip(); };
    fc.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } };
    if (!rev && E.state.set.autoPlay) E.say(v.w);
    box.querySelector('[data-rev]').onchange = e => { rev = e.target.checked; draw(); };
    E.$$('[data-g]', box).forEach(b => b.onclick = () => {
      const good = b.dataset.g === '1'; E.srsGrade(k, good);
      if (good) { ok++; E.addXP(1); } else { again++; queue.push(v); }
      i++; draw();
    });
  };
  draw();
};

/* ---------- 2. Đố nhanh từ vựng ---------- */
E.quiz = (box, words, opt = {}) => {
  if (words.length < 4) { box.innerHTML = '<div class="empty">Cần ít nhất 4 từ để làm đố vui.</div>'; return; }
  const N = Math.min(opt.n || 10, words.length), qs = E.pick(words, N).map(v => makeQ(v, words)).filter(Boolean);
  let i = 0, right = 0;
  const draw = () => {
    if (i >= qs.length) {
      const pct = Math.round(right / qs.length * 100);
      box.innerHTML = `<div class="empty"><div class="stars">${'⭐'.repeat(pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0)}</div><b>${right}/${qs.length}</b> câu đúng!<br><button class="btn primary" data-again>Chơi lại</button></div>`;
      box.querySelector('[data-again]').onclick = () => E.quiz(box, words, opt); if (pct === 100) E.confetti(box.firstChild); E.addXP(pct >= 70 ? 5 : 0); return;
    }
    const q = qs[i];
    box.innerHTML = `<div class="quiz"><div class="qz-bar"><div style="width:${i / qs.length * 100}%"></div></div><div class="qz-n">Câu ${i + 1}/${qs.length} · ${q.kind}</div>
      <div class="qz-q">${q.html}</div><div class="qz-opts">${q.opts.map((o, k) => `<button class="opt big" data-k="${k}">${esc(o)}</button>`).join('')}</div><div class="qz-fb"></div></div>`;
    if (q.play) setTimeout(() => E.say(q.play), 250);
    box.querySelector('.qz-opts').onclick = e => {
      const b = e.target.closest('.opt'); if (!b || box.querySelector('.opt.right')) return;
      const k = +b.dataset.k, ok = k === q.a; b.classList.add(ok ? 'right' : 'wrong'); box.querySelectorAll('.opt')[q.a].classList.add('right');
      E.srsGrade(E.wkey(q.v.u, q.v.w), ok); if (ok) { right++; E.addXP(1); }
      box.querySelector('.qz-fb').innerHTML = `${ok ? '✅ Chính xác!' : '❌ Chưa đúng'} · <b>${esc(q.v.w)}</b> ${esc(q.v.ipa || '')} = ${esc(q.v.vi)} ${E.spk(q.v.w)}<br><button class="btn primary" data-next>Tiếp ›</button>`;
      E.say(q.v.w);
      box.querySelector('[data-next]').onclick = () => { i++; draw(); };
    };
  };
  draw();
};
function makeQ(v, all) {
  const others = n => E.pick(all.filter(x => x.w !== v.w && x.vi !== v.vi), n);
  const kinds = ['listen', 'en2vi', 'vi2en'];
  const ex = (v.ex || []).find(x => formsRe(v.w).test(x.en)); if (ex) kinds.push('gap', 'gap');
  const kind = kinds[Math.random() * kinds.length | 0];
  const mk = (opts, a) => { const sh = E.shuffle(opts.map((o, i) => [o, i])); return { opts: sh.map(x => x[0]), a: sh.findIndex(x => x[1] === 0) }; };
  if (kind === 'listen') { const o = mk([v.w, ...others(3).map(x => x.w)]); return { v, kind: '🎧 Nghe và chọn từ', html: `<button class="spk big" data-say="${esc(v.w)}">🔊</button><div class="hint">Nghe rồi chọn từ đúng</div>`, play: v.w, ...o }; }
  if (kind === 'en2vi') { const o = mk([v.vi, ...others(3).map(x => x.vi)]); return { v, kind: '🇬🇧 → 🇻🇳 Chọn nghĩa', html: `<div class="qz-big">${v.emoji || ''} ${esc(v.w)}</div><div class="ipa">${esc(v.ipa || '')}</div>`, play: v.w, ...o }; }
  if (kind === 'vi2en') { const o = mk([v.w, ...others(3).map(x => x.w)]); return { v, kind: '🇻🇳 → 🇬🇧 Chọn từ', html: `<div class="qz-big">${v.emoji || ''} ${esc(v.vi)}</div>`, ...o }; }
  const o = mk([v.w, ...others(3).map(x => x.w)]);
  const s = esc(ex.en).replace(formsRe(v.w), '<span class="blank">______</span>');
  return { v, kind: '✏️ Chọn từ điền vào câu', html: `<div class="qz-sent">${s}</div><div class="vi">${esc(ex.vi || '')}</div>`, ...o };
}

/* ---------- 3. Luyện viết ---------- */
const WMODES = [
  ['dict', '🎧 Nghe – viết từ'], ['tiles', '🔤 Ghép chữ cái'], ['copy', '✍️ Chép từ 3 lần'], ['gap', '🧩 Điền từ vào câu'], ['sent', '📝 Nghe – viết câu'],
];
E.WMODES = WMODES;
E.writing = (box, words, mode = 'dict') => {
  let list = E.shuffle(words);
  if (mode === 'gap' || mode === 'sent') list = list.filter(v => (v.ex || []).length);
  if (!list.length) { box.innerHTML = '<div class="empty">Chưa có dữ liệu cho chế độ này.</div>'; return; }
  list = list.slice(0, 10);
  let i = 0, right = 0;
  const next = () => { i++; draw(); };
  const result = ok => { if (ok) { right++; E.addXP(2); } };
  const draw = () => {
    if (i >= list.length) {
      box.innerHTML = `<div class="empty">✍️ Hoàn thành! Đúng <b>${right}/${list.length}</b>.<br><button class="btn primary" data-again>Luyện tiếp</button></div>`;
      box.querySelector('[data-again]').onclick = () => E.writing(box, words, mode); return;
    }
    const v = list[i];
    const head = `<div class="qz-bar"><div style="width:${i / list.length * 100}%"></div></div><div class="qz-n">Từ ${i + 1}/${list.length}</div>`;
    if (mode === 'copy') {
      box.innerHTML = `${head}<div class="wr"><div class="wr-model"><span class="fc-emoji">${v.emoji || ''}</span> <b class="big-w">${esc(v.w)}</b> ${E.spk(v.w)}<div class="ipa">${esc(v.ipa || '')}</div><div class="vi">${esc(v.vi)}</div></div>
        ${[1, 2, 3].map(n => `<input class="wr-in" data-n="${n}" placeholder="Lần ${n}: gõ lại từ" autocomplete="off" autocapitalize="off" spellcheck="false">`).join('')}
        <div class="wr-fb"></div></div>`;
      const ins = E.$$('.wr-in', box); ins[0].focus(); E.say(v.w);
      ins.forEach((inp, k) => inp.oninput = () => {
        const ok = E.norm(inp.value) === E.norm(v.w); inp.classList.toggle('right', ok);
        if (ok) { if (k === 1) box.querySelector('.wr-model .big-w').style.visibility = 'hidden'; if (ins[k + 1]) ins[k + 1].focus(); else { result(true); box.querySelector('.wr-fb').innerHTML = `✅ Tuyệt! Lần 3 em đã viết mà không nhìn mẫu. <button class="btn primary" data-n>Từ tiếp ›</button>`; box.querySelector('[data-n]').onclick = next; E.say(v.w); } }
      });
      box.querySelector('.wr').insertAdjacentHTML('beforeend', '<p class="hint">Mẹo: vừa gõ vừa đọc to từng chữ cái. Lần 3 từ mẫu sẽ bị che để em tự nhớ.</p>');
      return;
    }
    if (mode === 'tiles') {
      const letters = E.shuffle(v.w.split('').map((c, k) => [c, k]).filter(x => x[0] !== ' '));
      box.innerHTML = `${head}<div class="wr"><div class="wr-model"><span class="fc-emoji">${v.emoji || ''}</span> <span class="vi big">${esc(v.vi)}</span> ${E.spk(v.w)}</div>
        <div class="tiles-ans">${v.w.split('').map(c => c === ' ' ? '<span class="tile-sp"></span>' : '<span class="tile-slot"></span>').join('')}</div>
        <div class="tiles">${letters.map(([c]) => `<button class="tile">${esc(c)}</button>`).join('')}</div><div class="row"><button class="btn ghost sm" data-undo>⌫ Xoá</button></div><div class="wr-fb"></div></div>`;
      E.say(v.w); const slots = E.$$('.tile-slot', box); const used = [];
      const target = v.w.replace(/ /g, '');
      box.querySelector('.tiles').onclick = e => {
        const t = e.target.closest('.tile'); if (!t || t.disabled) return; const s = slots[used.length]; if (!s) return;
        s.textContent = t.textContent; t.disabled = true; used.push(t);
        if (used.length === slots.length) {
          const ok = used.map(x => x.textContent).join('').toLowerCase() === target.toLowerCase();
          box.querySelector('.tiles-ans').classList.add(ok ? 'right' : 'wrong'); result(ok);
          box.querySelector('.wr-fb').innerHTML = `${ok ? '✅ Đúng rồi!' : '❌ Đáp án: <b>' + esc(v.w) + '</b>'} ${E.spk(v.w)} <button class="btn primary" data-n>Tiếp ›</button>`;
          box.querySelector('[data-n]').onclick = next; E.say(v.w);
        }
      };
      box.querySelector('[data-undo]').onclick = () => { const t = used.pop(); if (!t) return; t.disabled = false; slots[used.length].textContent = ''; box.querySelector('.tiles-ans').classList.remove('wrong', 'right'); };
      return;
    }
    if (mode === 'dict' || mode === 'gap' || mode === 'sent') {
      let target = v.w, prompt = '', play = v.w;
      if (mode === 'dict') prompt = `<button class="spk big" data-say="${esc(v.w)}">🔊</button> <button class="spk slow" data-say="${esc(v.w)}" data-rate="0.6">🐢</button><div class="vi big">${v.emoji || ''} ${esc(v.vi)}</div><div class="letters">${v.w.split('').map(c => c === ' ' ? '&nbsp;&nbsp;' : '_').join(' ')}</div>`;
      if (mode === 'gap') {
        const ex = v.ex.find(x => formsRe(v.w).test(x.en)) || v.ex[0]; const m = ex.en.match(formsRe(v.w));
        target = m ? m[0] : v.w; play = '';
        prompt = `<div class="qz-sent">${esc(ex.en).replace(m ? m[0] : '@@', `<span class="blank">${esc(target[0])}${'_'.repeat(Math.max(target.length - 1, 1))}</span>`)}</div><div class="vi">${esc(ex.vi || '')}</div><div class="hint">Gợi ý: ${esc(v.vi)} ${v.emoji || ''}</div>`;
      }
      if (mode === 'sent') { const ex = v.ex[Math.random() * v.ex.length | 0]; target = ex.en; play = ex.en; prompt = `<button class="spk big" data-say="${esc(ex.en)}">🔊</button> <button class="spk slow" data-say="${esc(ex.en)}" data-rate="0.65">🐢</button><div class="vi">${esc(ex.vi || '')}</div><div class="hint">Nghe và viết lại cả câu (có thể nghe nhiều lần)</div>`; }
      box.innerHTML = `${head}<div class="wr"><div class="wr-model">${prompt}</div>
        ${mode === 'sent' ? '<textarea class="wr-in" rows="2" spellcheck="false" placeholder="Gõ câu em nghe được…"></textarea>' : '<input class="wr-in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ từ vào đây…">'}
        <div class="row"><button class="btn primary" data-chk>Kiểm tra</button>${mode !== 'sent' ? '<button class="btn ghost" data-hint>💡 Gợi ý chữ cái</button>' : ''}</div><div class="wr-fb"></div></div>`;
      const inp = box.querySelector('.wr-in'); inp.focus(); if (play) setTimeout(() => E.say(play), 200);
      let hints = 0, done = false;
      const hb = box.querySelector('[data-hint]'); if (hb) hb.onclick = () => { hints++; inp.value = target.slice(0, hints); inp.focus(); };
      const chk = () => {
        if (done) { next(); return; }
        if (!inp.value.trim()) return inp.focus();
        const ok = E.norm(inp.value) === E.norm(target); done = true; inp.readOnly = true; inp.classList.add(ok ? 'right' : 'wrong');
        let diff = '';
        if (!ok && mode === 'sent') { const g = E.norm(inp.value).split(' '); diff = '<div class="diff">' + E.norm(target).split(' ').map((w, k) => `<span class="${g[k] === w ? 'ok' : 'bad'}">${esc(w)}</span>`).join(' ') + '</div>'; }
        if (!ok && mode !== 'sent') { const g = inp.value.trim().toLowerCase(); diff = '<div class="diff">' + target.split('').map((c, k) => `<span class="${(g[k] || '') === c.toLowerCase() ? 'ok' : 'bad'}">${esc(c)}</span>`).join('') + '</div>'; }
        result(ok && hints === 0); if (mode !== 'sent') E.srsGrade(E.wkey(v.u, v.w), ok && hints < 2);
        box.querySelector('.wr-fb').innerHTML = `${ok ? (hints ? '👍 Đúng (có dùng gợi ý)' : '✅ Chính xác!') : '❌ Chưa đúng. Đáp án:'} <b>${esc(target)}</b> ${E.spk(target)}${diff}<button class="btn primary" data-n>Tiếp ›</button>`;
        box.querySelector('[data-n]').onclick = next; E.say(target);
      };
      box.querySelector('[data-chk]').onclick = chk;
      inp.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); chk(); } };
    }
  };
  draw();
};

/* ---------- 4. Đố âm (nghe từ → chọn âm) ---------- */
E.soundQuiz = (box, sounds) => {
  const pool = []; sounds.forEach((s, si) => (s.words || []).forEach(w => pool.push([w, si])));
  if (sounds.length < 2 || pool.length < 4) { box.innerHTML = ''; return; }
  const qs = E.pick(pool, Math.min(10, pool.length)); let i = 0, right = 0;
  const draw = () => {
    if (i >= qs.length) { box.innerHTML = `<div class="empty">🎧 Đúng <b>${right}/${qs.length}</b>! <button class="btn primary" data-again>Chơi lại</button></div>`; box.querySelector('[data-again]').onclick = () => E.soundQuiz(box, sounds); E.addXP(right); return; }
    const [w, si] = qs[i];
    box.innerHTML = `<div class="quiz"><div class="qz-n">Câu ${i + 1}/${qs.length} · Nghe từ và chọn âm em nghe được</div>
      <div class="qz-q"><button class="spk big" data-say="${esc(w)}">🔊</button></div>
      <div class="qz-opts">${sounds.map((s, k) => `<button class="opt big ipa-opt" data-k="${k}">${esc(s.ipa)}</button>`).join('')}</div><div class="qz-fb"></div></div>`;
    setTimeout(() => E.say(w), 200);
    box.querySelector('.qz-opts').onclick = e => {
      const b = e.target.closest('.opt'); if (!b || box.querySelector('.opt.right')) return;
      const ok = +b.dataset.k === si; b.classList.add(ok ? 'right' : 'wrong'); box.querySelectorAll('.opt')[si].classList.add('right'); if (ok) right++;
      box.querySelector('.qz-fb').innerHTML = `${ok ? '✅' : '❌'} Từ <b>${rich(w)}</b> có âm <b>${esc(sounds[si].ipa)}</b> <button class="btn primary" data-n>Tiếp ›</button>`;
      box.querySelector('[data-n]').onclick = () => { i++; draw(); };
    };
  };
  draw();
};

/* ---------- 5. Lật thẻ tìm cặp ---------- */
E.memoryGame = (box, words) => {
  const sel = E.pick(words.filter(v => v.vi.length < 40), 6);
  if (sel.length < 3) { box.innerHTML = '<div class="empty">Chưa đủ từ.</div>'; return; }
  const cards = E.shuffle(sel.flatMap((v, i) => [{ i, t: v.w, en: 1, e: v.emoji }, { i, t: v.vi }]));
  let open = [], moves = 0, found = 0; const t0 = Date.now();
  box.innerHTML = `<div class="mg-bar">Tìm cặp từ – nghĩa · <span class="mg-m">0 lượt</span></div><div class="mg">${cards.map((c, k) => `<button class="mg-c" data-k="${k}"><span class="mg-back">❓</span><span class="mg-front ${c.en ? 'en' : ''}">${c.e ? c.e + '<br>' : ''}${esc(c.t)}</span></button>`).join('')}</div>`;
  box.querySelector('.mg').onclick = e => {
    const b = e.target.closest('.mg-c'); if (!b || b.classList.contains('open') || open.length === 2) return;
    const c = cards[+b.dataset.k]; b.classList.add('open'); if (c.en) E.say(c.t); open.push([b, c]);
    if (open.length === 2) {
      moves++; box.querySelector('.mg-m').textContent = moves + ' lượt';
      const [[b1, c1], [b2, c2]] = open;
      if (c1.i === c2.i) { b1.classList.add('ok'); b2.classList.add('ok'); open = []; found++;
        if (found === sel.length) { const s = Math.round((Date.now() - t0) / 1000); box.insertAdjacentHTML('beforeend', `<div class="empty">🎉 Hoàn thành trong ${moves} lượt, ${s} giây! <button class="btn primary" data-again>Chơi lại</button></div>`); box.querySelector('[data-again]').onclick = () => E.memoryGame(box, words); E.addXP(5); }
      } else setTimeout(() => { b1.classList.remove('open'); b2.classList.remove('open'); open = []; }, 900);
    }
  };
};
})();
