'use strict';
// filmkit/text.js — captions, labels and cards, with the layout rules built in:
//   * every label/card claims its box; two boxes touching in one frame throws ("text overlap")
//   * no text under 30 px (phone screens)
//   * captions sit in the band guards.js protects (CAP_TOP..CAP_BOT); at most two lines, 54→30 px
//
//   const TX = require('../../text.js'); const tx = TX.create();
//   tx.begin(t) once per frame (the engine does this), then tx.label(...), tx.cards(...), tx.captions(...)

const { clamp, bump, ramp } = require('./util.js');
const G = require('./guards.js');

const darkInk = c => { const m = /^#([0-9a-f]{6})$/i.exec(c || ''); if (!m) return false; const n = parseInt(m[1], 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) < 90; };
function create(o = {}) {
  const W = o.W || 1920, H = o.H || 1080, FONT = o.font || 'CapFont, DejaVu Sans, Arial, sans-serif', MINCAP = o.minCap || 0;
  const COL = Object.assign({ text: '#ffffff', pale: '#c9d4e8', warm: '#ffd9a8', hot: '#ff8a4c', panel: 'rgba(8,12,24,0.88)', edge: 'rgba(255,214,150,0.5)' }, o.colors || {});
  const font = size => `bold ${size}px ${FONT}`;
  let RECTS = [], T_NOW = 0;
  const begin = t => { RECTS = []; T_NOW = t; };
  function claim(name, x, y, w, h) {
    if (x > W || x + w < 0 || y > H) return;
    for (const r of RECTS) if (x < r.x + r.w && r.x < x + w && y < r.y + r.h && r.y < y + h) throw new Error(`text overlap at t=${T_NOW.toFixed(2)}: "${name}" vs "${r.name}"`);
    RECTS.push({ name, x, y, w, h });
  }
  function outlined(ctx, txt, x, y, size, col, align, alpha) {
    if (size < 30) throw new Error(`text < 30px at t=${T_NOW.toFixed(2)}: "${txt}"`);
    ctx.save(); ctx.globalAlpha *= alpha == null ? 1 : alpha; ctx.font = font(size); ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    if (!darkInk(col)) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(txt, x, y); }   // dark ink on paper takes no black outline (it smeared the letters)
    ctx.fillStyle = col || COL.text; ctx.fillText(txt, x, y); ctx.restore();
  }
  function wrap(ctx, txt, maxW, size) {
    if (size) ctx.font = font(size);
    const ws = String(txt).split(' '), out = []; let cur = '';
    for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (ctx.measureText(tr).width > maxW && cur) { out.push(cur); cur = w; } else cur = tr; }
    out.push(cur); return out;
  }
  const measure = (ctx, txt, size) => { ctx.font = font(size); return ctx.measureText(txt).width; };
  // a label that claims its box (skipped when nearly invisible)
  function label(ctx, name, txt, x, y, size, col, a, align) {
    if (a < 0.02) return;
    const w = measure(ctx, txt, size), x0 = align === 'center' ? x - w / 2 - 8 : align === 'right' ? x - w - 8 : x - 8;
    if (a > 0.15) claim(name, x0, y - size * 0.6, w + 16, size * 1.2);
    outlined(ctx, txt, x, y, size, col, align, a);
  }
  function panel(ctx, x, y, w, h, a) {
    ctx.save(); ctx.globalAlpha *= a * 0.9; ctx.fillStyle = COL.panel; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COL.edge; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h); ctx.restore();
  }

  // ── captions: the line being spoken, locked to the measured clip ──
  function captions(ctx, T, t) {
    const L = T.LINES; let act = -1;
    for (let i = 0; i < L.length; i++) { if (t >= L[i].t) act = i; else break; }
    if (act < 0) return;
    const c = L[act], nextT = act + 1 < L.length ? L[act + 1].t : Infinity, gap = nextT - (c.t + c.max);
    const tEnd = gap <= 5.8 ? Math.min(nextT - 0.18, c.t + c.max + 5.6) : c.t + c.max + 1.5;
    const a = clamp(Math.min((t - c.t) / 0.03, (tEnd - t) / 0.12, 1), 0, 1); if (a <= 0) return;   // fade-in 0.03 s (effectively instant, so a line is never half-faded while the voice speaks), fade-out 0.12 s
    let fs = 30, ls = null;
    for (const s of [54, 48, 42, 36, 30]) { const l = wrap(ctx, c.txt, 1380, s); if (l.length <= 2) { fs = s; ls = l; break; } }
    if (!ls) throw new Error(`caption too long for two lines at 30 px (t=${t.toFixed(2)}): "${c.txt}" — shorten the line or split the sentence`);
    if (MINCAP && fs < MINCAP) throw new Error(`caption ${fs} px is below minCap ${MINCAP} px at t=${t.toFixed(2)}: "${c.txt}" — never shrink captions: split the sentence into two cues`);
    if (ls.length === 2) {                                                       // no orphan words: rebalance the two lines
      const ws = c.txt.split(' '); let bi = -1, bd = Infinity;
      for (let i = 1; i < ws.length; i++) {
        const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' ');
        const wa = measure(ctx, a, fs), wb = measure(ctx, b, fs);
        if (Math.max(wa, wb) > 1380) continue;
        const d = Math.abs(wa - wb); if (d < bd) { bd = d; bi = i; }
      }
      if (bi > 0) ls = [ws.slice(0, bi).join(' '), ws.slice(bi).join(' ')];
    }
    const lh = Math.round(fs * 1.22), y0 = 968 - (ls.length - 1) * Math.round(lh / 2);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a; ctx.textAlign = 'center';   // full opacity whatever a shot left behind (old builds faded captions with the scene) ctx.textBaseline = 'middle'; ctx.font = font(fs);
    ls.forEach((ln, i) => { ctx.lineJoin = 'round'; ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.strokeText(ln, W / 2, y0 + i * lh); ctx.fillStyle = c.hot ? COL.hot : COL.text; ctx.fillText(ln, W / 2, y0 + i * lh); });
    ctx.restore();
    if (y0 - fs / 2 < G.CAP_TOP - 1 || y0 + (ls.length - 1) * lh + fs / 2 > G.CAP_BOT + 1) throw new Error('captions left the protected band — CAP_TOP/CAP_BOT in guards.js and text.js disagree');
  }

  // ── cards ──
  function small(ctx, key, txt, a) {                                             // top-left fact card
    let fs = Math.max(30, Math.min(44, Math.floor(44 * 980 / Math.max(1, measure(ctx, txt, 44)))));
    let ls = [txt], w = measure(ctx, txt, fs);
    if (w > 980) { fs = 30; ls = wrap(ctx, txt, 980, 30); w = Math.max(...ls.map(l => measure(ctx, l, 30))); }
    const h = 56 + ls.length * (fs + 10);
    claim('card ' + key, 50, 110, w + 68, h);
    panel(ctx, 50, 110, w + 68, h, a);
    ls.forEach((ln, k) => outlined(ctx, ln, 84, 110 + 28 + fs / 2 + k * (fs + 10), fs, COL.pale, 'left', a));
  }
  function quote(ctx, key, txt, src, a, o = {}) {                               // centred quote with its source
    const pw = o.narrow ? 760 : 1280, fs = 46, lh = 58, cx = W / 2;
    const ls = wrap(ctx, txt, pw - 80, fs), bh = 62 + ls.length * lh + (src ? 70 : 48), by = o.y || 268;
    claim('quote ' + key, cx - pw / 2, by - 8, pw, bh + 16);
    panel(ctx, cx - pw / 2, by, pw, bh, a);
    ls.forEach((ln, k) => outlined(ctx, ln, cx, by + 58 + k * lh, fs, '#ffe9c4', 'center', a));
    if (src) outlined(ctx, '— ' + src, cx, by + bh - 32, 30, COL.pale, 'center', a * 0.9);
  }
  function chip(ctx, txt, a) {                                                   // top-right chapter chip
    if (!txt || a < 0.02) return;
    const w = measure(ctx, txt, 30), bx = Math.max(40, W - 40 - (w + 76));
    claim('chip', bx - 6, 144, w + 88, 76); panel(ctx, bx, 150, w + 76, 64, a);
    outlined(ctx, txt, bx + 38, 182, 30, COL.pale, 'left', a);
  }
  function title(ctx, t, o) {                                                    // full-frame title over the opening
    const a = bump(t, o.t0, o.t1, 0.18); if (a < 0.02) return;
    ctx.save(); ctx.globalAlpha *= 0.55 * a; ctx.fillStyle = 'rgb(4,6,14)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    const ls = wrap(ctx, o.title, 1340, 78), y0 = 430;
    claim('title', 160, y0 - 74, 1600, ls.length * 92 + 16);
    ls.forEach((ln, k) => outlined(ctx, ln, W / 2, y0 + k * 92, 78, '#f4ecd8', 'center', a));
    if (o.tag) label(ctx, 'title tag', o.tag, W / 2, y0 + ls.length * 92 + 28, 40, COL.hot, a, 'center');
  }
  // end card: the channel wordmark (brand.js) on top, the episode's lines, the handle at the bottom.
  // lines: [{ txt, size, col, pulse }] — the CTA and the sources; the brand is added automatically.
  function endCard(ctx, a, lines, o = {}) {
    if (a < 0.02) return;
    const B = o.brand === false ? null : require('./brand.js');
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgb(6,9,18)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    let y = B ? 260 : 290; const top = y - 70;
    if (B) {
      const fs = 92, sp = 22, chars = [...B.name];                                  // letter-spaced wordmark
      ctx.save(); ctx.font = font(fs); const cw = chars.map(c => ctx.measureText(c).width), tw = cw.reduce((p, w) => p + w, 0) + sp * (chars.length - 1); ctx.restore();
      let x = W / 2 - tw / 2; chars.forEach((c, i) => { outlined(ctx, c, x + cw[i] / 2, y, fs, COL.text, 'center', a); x += cw[i] + sp; });
      ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = COL.warm;                     // the lamp: a short warm rule under the name
      ctx.fillRect(W / 2 - 90, y + fs / 2 + 22, 180, 5); ctx.restore();
      y += fs / 2 + 22 + 5 + 64;
    }
    lines.forEach(l => { const s = l.size || 44; outlined(ctx, l.txt, W / 2, y, s, l.col || COL.warm, 'center', a * (l.pulse ? 0.75 + 0.25 * Math.sin(T_NOW * 3) : 1)); y += s + 36; });
    if (B) { y += 18; outlined(ctx, B.handle, W / 2, y, 36, COL.pale, 'center', a); y += 36; }
    claim('end card', 0, top, W, y - top);
    if (y > 890) throw new Error(`end card reaches y ${Math.round(y)} — into the caption band (G3): use fewer or smaller lines`);
  }
  // CARDS: [{ at: /opening words/, span: n cues (default 1), kind: 'small'|'quote', txt, src, narrow }]
  // each card starts on the first word of its sentence and ends where the next card starts
  function cards(ctx, T, t, CARDS) {
    const timed = CARDS.map(c => { const [s, k] = T.cueOf(c.at); const t0 = T.cueT(s, k); const last = Math.min(k + (c.span || 1) - 1, T.CUES[s].length - 1); return Object.assign({ t0, t1: T.cueEnd(s, last) }, c); }).sort((a, b) => a.t0 - b.t0);
    timed.forEach((c, i) => {
      const t1 = i + 1 < timed.length ? Math.min(c.t1, timed[i + 1].t0) : c.t1;
      if (t < c.t0 || t > t1 || t1 <= c.t0 + 0.25) return;
      const a = bump(t, c.t0, t1, Math.min(0.2, (t1 - c.t0) * 0.3)); if (a < 0.02) return;
      if (c.kind === 'quote') quote(ctx, i, c.txt, c.src, a, c); else small(ctx, i, c.txt, a);
    });
  }
  return { begin, claim, outlined, wrap, measure, label, panel, captions, small, quote, chip, title, endCard, cards, COL, font, W, H };
}

module.exports = { create };
