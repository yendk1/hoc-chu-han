/* Sơ đồ tư duy: nhánh trái/phải quanh chủ đề trung tâm, vẽ bằng SVG.
   E6.mindmap(container, {center, branches:[{label,labelVi,emoji,items:[]}]}, {lookup(item)->{vi,ipa}|null, onLeaf(item), mode:'show'|'vi'|'hide'}) */
(function () {
'use strict';
const E = window.E6;
const COLORS = ['#ef476f', '#f78c1f', '#06a77d', '#2f6fed', '#8e44ad', '#0aa1c2', '#d4a017', '#e84393', '#16a085', '#5f6caf'];
const NS = 'http://www.w3.org/2000/svg';
let ctx;
function tw(text, font) { ctx = ctx || document.createElement('canvas').getContext('2d'); ctx.font = font; return ctx.measureText(text).width; }
const F_LEAF = '600 14px "Be Vietnam Pro", system-ui, sans-serif', F_VI = '400 12px "Be Vietnam Pro", system-ui, sans-serif', F_BR = '700 15px "Be Vietnam Pro", system-ui, sans-serif', F_C = '800 18px "Be Vietnam Pro", system-ui, sans-serif';

E.mindmap = function (box, mm, opt = {}) {
  const mode = opt.mode || 'show';
  const wide = box.clientWidth >= 720;
  const showVi = mode !== 'show-en';
  const ROW = showVi ? 44 : 32, GAPB = 16;
  const br = (mm.branches || []).map((b, i) => {
    const items = (b.items || []).map(it => {
      const info = opt.lookup ? opt.lookup(it) : null;
      const en = String(it), vi = info && info.vi ? info.vi : '';
      const w = Math.max(tw(en, F_LEAF), showVi && vi ? tw(vi, F_VI) : 0) + 22;
      return { en, vi, w: Math.min(Math.max(w, 60), 300) };
    });
    const label = (b.emoji ? b.emoji + ' ' : '') + b.label;
    const bw = Math.max(tw(label, F_BR), b.labelVi ? tw(b.labelVi, F_VI) : 0) + 26;
    return { ...b, i, label, items, bw: Math.min(bw, 260), h: Math.max(items.length * ROW, 50), color: COLORS[i % COLORS.length] };
  });
  // chia nhánh sang 2 bên cho cân
  const L = [], R = []; let hl = 0, hr = 0;
  br.forEach(b => { if (!wide || hr <= hl) { R.push(b); hr += b.h + GAPB; } else { L.push(b); hl += b.h + GAPB; } });
  const H = Math.max(hl, hr, 120) + 40;
  const cw = Math.min(Math.max(tw(mm.center, F_C) + 36, 130), 240);
  const maxB = side => side.reduce((m, b) => Math.max(m, b.bw), 0), maxLeaf = side => side.reduce((m, b) => Math.max(m, ...b.items.map(x => x.w), 0), 0);
  const GAP1 = 46, GAP2 = 34;
  const wL = L.length ? maxB(L) + GAP1 + GAP2 + maxLeaf(L) + 10 : 10;
  const wR = R.length ? maxB(R) + GAP1 + GAP2 + maxLeaf(R) + 10 : 10;
  const cx = wL + cw / 2 + 10, cy = H / 2, W = cx + cw / 2 + wR + 10;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.classList.add('mm-svg');
  const el = (tag, at, parent = svg) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); parent.appendChild(n); return n; };
  const curve = (x1, y1, x2, y2, color, wdt) => { const mx = (x1 + x2) / 2; el('path', { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, stroke: color, 'stroke-width': wdt, fill: 'none', 'stroke-linecap': 'round', opacity: .85 }); };

  function side(list, dir, total) {
    let y = cy - total / 2 + GAPB / 2;
    for (const b of list) {
      const by = y + b.h / 2;
      const bx1 = dir > 0 ? cx + cw / 2 + GAP1 : cx - cw / 2 - GAP1;          // mép trong của nhánh
      const bxOuter = bx1 + dir * b.bw;
      curve(dir > 0 ? cx + cw / 2 - 4 : cx - cw / 2 + 4, cy, bx1, by, b.color, 5);
      const g = el('g', { class: 'mm-branch', tabindex: 0 });
      el('rect', { x: Math.min(bx1, bxOuter), y: by - 22, width: b.bw, height: 44, rx: 14, fill: b.color }, g);
      const t = el('text', { x: (bx1 + bxOuter) / 2, y: b.labelVi ? by - 3 : by + 5, 'text-anchor': 'middle', class: 'mm-bt' }, g); t.textContent = b.label;
      if (b.labelVi) { const t2 = el('text', { x: (bx1 + bxOuter) / 2, y: by + 14, 'text-anchor': 'middle', class: 'mm-bv' }, g); t2.textContent = b.labelVi; }
      g.addEventListener('click', () => E.say(b.label.replace(/^[^A-Za-z]+/, '')));
      // lá
      b.items.forEach((it, k) => {
        const ly = y + k * ROW + ROW / 2 + (b.h - b.items.length * ROW) / 2;
        const lx1 = bxOuter + dir * GAP2;
        curve(bxOuter, by, lx1, ly, b.color, 2);
        const lg = el('g', { class: 'mm-leaf' + (mode === 'hide' ? ' hidden-en' : ''), tabindex: 0 });
        const rx = dir > 0 ? lx1 : lx1 - it.w;
        el('rect', { x: rx, y: ly - ROW / 2 + 3, width: it.w, height: ROW - 6, rx: 9, fill: '#fff', stroke: b.color, 'stroke-width': 1.6 }, lg);
        const te = el('text', { x: rx + it.w / 2, y: showVi && it.vi ? ly - 2 : ly + 5, 'text-anchor': 'middle', class: 'mm-lt', fill: '#1d2540' }, lg);
        te.textContent = mode === 'hide' ? '❓ ' + '•'.repeat(Math.min(it.en.length, 8)) : it.en;
        if (showVi && it.vi) { const tv = el('text', { x: rx + it.w / 2, y: ly + 14, 'text-anchor': 'middle', class: 'mm-lv' }, lg); tv.textContent = it.vi; }
        lg.addEventListener('click', () => {
          if (lg.classList.contains('hidden-en')) { lg.classList.remove('hidden-en'); te.textContent = it.en; E.say(it.en); return; }
          if (opt.onLeaf) opt.onLeaf(it.en); else E.say(it.en);
        });
      });
      y += b.h + GAPB;
    }
  }
  side(R, 1, hr); side(L, -1, hl);
  // trung tâm (vẽ sau cùng để nằm trên)
  const cg = el('g', { class: 'mm-center' });
  el('rect', { x: cx - cw / 2, y: cy - 34, width: cw, height: 68, rx: 34, fill: '#1d2540' }, cg);
  const ct = el('text', { x: cx, y: cy + 6, 'text-anchor': 'middle', class: 'mm-ct' }, cg); ct.textContent = mm.center;
  cg.addEventListener('click', () => E.say(mm.center));
  box.innerHTML = ''; box.appendChild(svg);
  return svg;
};
})();
