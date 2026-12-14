'use strict';
// filmkit/refsheet.js — R4 model sheet: a reference spec drawn to scale for checking by eye.
//   node refsheet.js <id | path/to/spec.json> [reference.png|jpg] [out.png]
// Draws: the side elevation on a metre grid, waterline/ground, sourced dimensions, a 1.8 m person for
// scale, every ESTIMATED part outlined in orange with its reason listed, the conflicts between sources,
// and (if given) your reference image below at the same width. Writes out/refs/<id>.png.
// Before a spec is used in a shot, LOOK at this sheet next to a real photo or plan: shape, proportions,
// feature count and placement. Then fix the spec's points, cite a source per part, and set status
// "verified" only when no part is estimated.

const fs = require('fs'), path = require('path');
const PR = require('./props.js'), R = require('./rig2.js');
const CL = (() => { for (const m of ['@napi-rs/canvas', '/opt/npm-tools/node_modules/@napi-rs/canvas']) { try { return require(m); } catch (e) {} } throw new Error('npm i @napi-rs/canvas'); })();
const FONT = 'DejaVu Sans, Arial, sans-serif';
try { const f = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'); CL.GlobalFonts.registerFromPath(f, 'DejaVu Sans'); } catch (e) {}

async function sheet(specArg, refImg, outFile) {
  const spec = PR.load(specArg, [path.join(process.cwd(), 'refs')]);
  const v = PR.validate(spec), ext = PR.extent(spec.parts);
  const W = 2000, M = 100, s = (W - 2 * M) / ext.w, objH = ext.h * s;
  const notes = [...v.errs.map(e => '✗ ' + e), ...v.est.map(e => 'ESTIMATED  ' + e), ...(spec.conflicts || []).map(c => 'CONFLICT  ' + c),
    ...Object.entries(spec.sources || {}).map(([k, s2]) => `${k}  ${s2.title || ''}  ${s2.url || ''}`)];
  let img = null; if (refImg) img = await CL.loadImage(fs.readFileSync(refImg));
  const imgH = img ? Math.round((W - 2 * M) * img.height / img.width) + 60 : 0;
  const H = Math.round(140 + objH + 120 + notes.length * 30 + 40 + imgH);
  const cv = CL.createCanvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1d1b22'; ctx.font = `bold 40px ${FONT}`; ctx.fillText(`${spec.name || spec.id} — ${spec.view || 'side elevation'}   [${spec.status || 'draft'}]`, M, 60);
  ctx.font = `24px ${FONT}`; const G = ext.w > 20 ? 10 : ext.w > 2 ? 1 : 0.05, GL = G >= 1 ? G + ' m' : (G * 100) + ' cm';
  ctx.fillText(`scale ${s.toFixed(2)} px/m · grid ${GL} · ${Object.entries(spec.dims).map(([k, d]) => `${k} ${d.m} m (${d.src})`).join(' · ')}`, M, 100);
  const top = 140, baseY = top + (ext.y1 - (spec.base === 'draught' ? spec.dims.draught.m : spec.base || 0)) * s;
  const SC = PR.scene({ pxPerM: s, x0: M, baseY });
  const yOf = ym => baseY - (ym - (spec.base === 'draught' ? spec.dims.draught.m : spec.base || 0)) * s;
  // water / ground below the base line
  ctx.fillStyle = spec.base === 'draught' ? 'rgba(70,110,150,0.25)' : 'rgba(120,100,70,0.2)'; ctx.fillRect(0, baseY, W, yOf(ext.y0) - baseY + 10);
  // metre grid
  ctx.strokeStyle = 'rgba(60,70,90,0.18)'; ctx.lineWidth = 1; ctx.font = `18px ${FONT}`; ctx.fillStyle = '#556';
  for (let i = 0, xm = 0; xm <= ext.w + 1e-6; xm = ++i * G) { const x = M + xm * s; ctx.beginPath(); ctx.moveTo(x, top - 10); ctx.lineTo(x, yOf(ext.y0) + 10); ctx.stroke(); if (i % 5 === 0) ctx.fillText(+(xm).toFixed(2) + ' m', x + 3, yOf(ext.y0) + 30); }
  for (let i = 0, ym = 0; ym <= ext.y1 + 1e-6; ym = ++i * G) { const y = yOf(ym); ctx.beginPath(); ctx.moveTo(M - 10, y); ctx.lineTo(W - M + 10, y); ctx.stroke(); ctx.fillText(+(ym).toFixed(2) + ' m', 10, y + 6); }
  SC.draw(ctx, spec, { atM: 0 });
  // estimated parts: orange dashed outline
  ctx.setLineDash([10, 6]); ctx.lineWidth = 3; ctx.strokeStyle = '#ff6a1a';
  for (const p of spec.parts.filter(p => p.est)) { ctx.beginPath(); p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(M + (x - ext.x0) * s, yOf(y)) : ctx.moveTo(M + (x - ext.x0) * s, yOf(y)))); if (!p.line) ctx.closePath(); ctx.stroke(); }
  ctx.setLineDash([]);
  // base line + sourced height and length markers
  ctx.strokeStyle = '#1d4f7a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, baseY); ctx.lineTo(W, baseY); ctx.stroke();
  ctx.fillStyle = '#1d4f7a'; ctx.font = `bold 22px ${FONT}`; ctx.fillText(spec.base === 'draught' ? `waterline (draught ${spec.dims.draught.m} m)` : 'ground', W - M - 300, baseY - 8);
  const hY = yOf(spec.dims.height.m); ctx.strokeStyle = '#a3262a'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(M - 20, hY); ctx.lineTo(W - M, hY); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#a3262a'; ctx.fillText(`sourced height ${spec.dims.height.m} m${spec.dims.height.note ? ' (' + spec.dims.height.note + ')' : ''}`, M, hY - 8);
  // a 1.8 m person for scale, standing on the base line at the left
  // (for small props a 1.8 m person would cover the sheet: draw a 10 cm scale bar and state the ratio)
  if (1.8 * s < objH * 1.5) {
    const C = R.character({ id: 'scale' }), k = SC.figureK(1.8);
    R.draw(ctx, C, 0, R.motion({ x: M + 30, y: baseY, k: Math.max(k, 0.02), yaw: 0 }));
    ctx.fillStyle = '#1d1b22'; ctx.font = `18px ${FONT}`; ctx.fillText('1.8 m person', M + 10, baseY + 24);
  } else {
    const bar = 0.1 * s; ctx.fillStyle = '#1d1b22'; ctx.fillRect(M, baseY + 30, bar, 8);
    ctx.font = `20px ${FONT}`; ctx.fillText(`10 cm · a 1.8 m person is ${(1.8 / spec.dims.height.m).toFixed(1)}× this object's height (a hand is ~0.19 m long)`, M, baseY + 66);
  }
  // notes
  let y = yOf(ext.y0) + 80; ctx.font = `22px ${FONT}`;
  for (const n of notes) { ctx.fillStyle = /^✗/.test(n) ? '#b00020' : /^ESTIMATED/.test(n) ? '#c2410c' : /^CONFLICT/.test(n) ? '#7c3aed' : '#334'; ctx.fillText(n.slice(0, 160), M, y); y += 30; }
  if (img) { ctx.fillStyle = '#1d1b22'; ctx.font = `bold 24px ${FONT}`; ctx.fillText('REFERENCE: ' + path.basename(refImg), M, y + 30); ctx.drawImage(img, M, y + 50, W - 2 * M, imgH - 60); }
  const out = outFile || path.join(process.cwd(), 'out', 'refs', spec.id + '.png');
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, cv.toBuffer('image/png'));
  console.log(`wrote ${out}\n${v.errs.length ? v.errs.join('\n') : 'R1/R2: shape matches the sourced dimensions'}${v.est.length ? `\n${v.est.length} estimated part(s) — status stays draft until each is sourced` : ''}`);
  return v;
}
if (require.main === module) sheet(process.argv[2], process.argv[3], process.argv[4]).then(v => process.exit(v.errs.length ? 1 : 0)).catch(e => { console.error(e.message); process.exit(1); });
module.exports = { sheet };
