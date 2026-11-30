// The movement's overlay: title and the observed beat rate top left, the escapement trace and going-train panels,
// the transport bottom left, the legend top centre, the escapement state, train speeds and beat chart on the right,
// camera / cutaway / overlay toggles bottom right, the focus chips bottom centre, and callouts with thin leaders
// into the movement. Fixed 1600 x 900 CSS layout; update(s) redraws every live part from the frame's state.
import {W, balanceA, escapeA, GEAR} from './kin.js';

export const C = {ink: '#16181b', mute: '#8b8f95', faint: '#c9ccd0', line: '#e1e3e6', panel: 'rgba(248,248,249,.94)', red: '#d6182b', blue: '#3d8fe0', grey: '#5d6670', orange: '#f05a23', brass: '#c9a24d', blued: '#2c55b8'};
export const CAMS = ['hero', 'balance', 'escape', 'train', 'barrel', 'crown'];
export const CUTS = ['glass', 'section', 'solid'];
export const OVERLAYS = ['callouts', 'arrows', 'isolate', 'refract', 'charts'];
const BEAT_MAX = 6; // real-time beats per second; the sliders observe slower or at speed
const mod = (a, m) => ((a % m) + m) % m;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.pn{position:absolute;background:${C.panel};border:1px solid ${C.line};box-shadow:0 1px 2px rgba(20,22,26,.04)}
.cp{font-size:9.6px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;white-space:nowrap}
.mu{color:${C.mute}}
.tb{position:absolute;height:19px;padding:0 7px;display:flex;align-items:center;justify-content:center;font-size:8.8px;font-weight:600;letter-spacing:.9px;text-transform:uppercase;border:1px solid ${C.line};background:#fff;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:block;font-size:11.5px;font-weight:600;letter-spacing:.1px}
.call span{display:block;font-size:8.6px;font-weight:500;letter-spacing:1.4px;color:${C.mute};text-transform:uppercase;margin-top:2px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.red};opacity:0;z-index:49}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };

  // ------------------------------------------------------------ title and beat rate
  add(`<div style="position:absolute;left:35px;top:33px;width:43px;height:3px;background:${C.red}"></div>`);
  add(`<div style="position:absolute;left:35px;top:47px;font-size:24px;font-weight:700;letter-spacing:-.2px">Mechanical <span style="color:${C.red}">Watch</span></div>`);
  add(`<div class="cp" style="position:absolute;left:35px;top:81px;font-weight:500;letter-spacing:1.7px;font-size:9.4px">21600 BPH &nbsp;\u2022&nbsp; 17 JEWELS &nbsp;\u2022&nbsp; MANUAL WIND</div>`);
  const rateBig = add(`<div style="position:absolute;left:33px;top:103px;font-size:56px;font-weight:800;letter-spacing:-3.2px;color:${C.red};line-height:1"></div>`);
  add(`<div style="position:absolute;left:255px;top:141px;font-size:11px;font-weight:500">BEATS / S</div>`);
  add(`<div style="position:absolute;left:35px;top:166px;width:247px;height:6px;border:1px solid ${C.faint};border-top:none"></div>`);
  add(`<div style="position:absolute;left:35px;top:174px;width:247px;height:9px;background:#e6e7e9"></div>`);
  const rateFill = add(`<div style="position:absolute;left:35px;top:174px;height:9px;background:${C.red}"></div>`);
  add(`<div class="cp mu" style="position:absolute;left:35px;top:188px;font-size:9px;font-weight:500">0</div>`);
  add(`<div class="cp" style="position:absolute;left:196px;top:188px;font-size:9px;font-weight:500;color:${C.ink}">6 AT REAL TIME</div>`);
  add(`<div style="position:absolute;left:35px;top:206px;width:247px;height:1px;background:${C.faint}"></div>`);
  add(`<div style="position:absolute;left:35px;top:213px;font-size:12.5px;font-weight:500">Escapement</div>`);

  // ------------------------------------------------------------ the escapement trace
  add(`<div class="pn" style="left:35px;top:274px;width:247px;height:208px"></div>`);
  add(`<div class="cp" style="position:absolute;left:46px;top:286px;font-weight:700">THE ESCAPEMENT</div>`);
  const escAng = add(`<div class="cp mu" style="position:absolute;right:${1600 - 271}px;top:286px;font-weight:500"></div>`);
  const esc = add(`<svg style="position:absolute;left:46px;top:303px" width="226" height="130"></svg>`);
  add(`<div style="position:absolute;left:46px;top:440px;width:226px;height:1px;background:${C.line}"></div>`);
  add(`<div style="position:absolute;left:46px;top:447px;font-size:9.5px;color:${C.mute};font-family:'JetBrains Mono',monospace">T = 1 beat = 1/6 s &nbsp;\u00b7&nbsp; \u00b1270\u00b0 SWING</div>`);
  add(`<div style="position:absolute;left:46px;top:461px;font-size:9.5px;color:${C.mute}">the balance decides <b style="color:${C.ink}">when</b> a beat ends</div>`);

  // ------------------------------------------------------------ going train
  add(`<div class="pn" style="left:35px;top:490px;width:247px;height:192px"></div>`);
  add(`<div class="cp" style="position:absolute;left:46px;top:502px;font-weight:700">GOING TRAIN</div>`);
  add(`<div class="cp mu" style="position:absolute;right:${1600 - 271}px;top:502px;font-weight:500">TOP VIEW</div>`);
  const gt = add(`<svg style="position:absolute;left:46px;top:526px" width="226" height="130"></svg>`);
  add(`<div style="position:absolute;left:46px;top:654px;width:226px;height:1px;background:${C.line}"></div>`);
  add(`<div style="position:absolute;left:46px;top:661px;font-size:9.5px;color:${C.mute}">5760 : 1 &nbsp;\u00b7&nbsp; the barrel turns <b style="color:${C.ink}">once in 8 hours</b></div>`);

  // ------------------------------------------------------------ transport
  add(`<div class="pn" style="left:35px;top:774px;width:259px;height:111px"></div>`);
  const btn = {};
  btn.pause = add(`<div class="tb" style="left:45px;top:782px;width:99px;height:26px;background:${C.red};color:#fff;border-color:${C.red};font-size:9.6px">\u275a\u275a &nbsp;PAUSE</div>`);
  btn.back = add(`<div class="tb" style="left:149px;top:782px;width:66px;height:26px;font-size:9.6px">\u22121 BEAT</div>`);
  btn.fwd = add(`<div class="tb" style="left:219px;top:782px;width:66px;height:26px;font-size:9.6px">+1 BEAT</div>`);
  add(`<div class="cp" style="position:absolute;left:45px;top:818px;font-weight:500">BEAT RATE</div>`);
  const speedVal = add(`<div class="cp" style="position:absolute;right:${1600 - 284}px;top:818px;font-weight:700"></div>`);
  const SL = {x: 46, w: 238};
  add(`<div style="position:absolute;left:${SL.x}px;top:836px;width:${SL.w}px;height:2px;background:#e1e3e6"></div>`);
  const speedKnob = add(`<div style="position:absolute;top:831px;width:9px;height:11px;margin-left:-4.5px;background:${C.red}"></div>`);
  add(`<div class="cp" style="position:absolute;left:45px;top:851px;font-weight:500">PLAYBACK</div>`);
  const playVal = add(`<div class="cp" style="position:absolute;right:${1600 - 284}px;top:851px;font-weight:700"></div>`);
  add(`<div style="position:absolute;left:${SL.x}px;top:869px;width:${SL.w}px;height:2px;background:#e1e3e6"></div>`);
  const playKnob = add(`<div style="position:absolute;top:864px;width:9px;height:11px;margin-left:-4.5px;background:${C.red}"></div>`);

  // ------------------------------------------------------------ legend
  add(`<div class="cp" style="position:absolute;left:598px;top:36px;display:flex;gap:16px;font-weight:500;font-size:9.6px">
    ${[['BRASS WHEEL', C.brass], ['STEEL', C.grey], ['RUBY JEWEL', C.red], ['BLUED SPRING', C.blued]].map(([n, c]) => `<span><i style="display:inline-block;width:15px;height:2.4px;background:${c};vertical-align:middle;margin-right:6px"></i>${n}</span>`).join('')}</div>`);

  // ------------------------------------------------------------ escapement state
  add(`<div class="pn" style="left:1318px;top:36px;width:245px;height:209px"></div>`);
  add(`<div class="cp" style="position:absolute;left:1329px;top:47px;font-weight:500">ESCAPEMENT</div>`);
  const beatCt = add(`<div class="cp mu" style="position:absolute;right:${1600 - 1552}px;top:47px;font-weight:500"></div>`);
  const phaseBig = add(`<div style="position:absolute;left:1329px;top:61px;font-size:24px;font-weight:700"></div>`);
  const phaseList = add(`<div style="position:absolute;left:1329px;top:97px"></div>`);
  add(`<div style="position:absolute;left:1329px;top:165px;width:224px;height:1px;background:${C.line}"></div>`);
  const stepBig = add(`<div style="position:absolute;left:1328px;top:173px;font-size:36px;font-weight:800;letter-spacing:-1.6px;color:${C.red};line-height:1"></div>`);
  const stepUnit = add(`<div style="position:absolute;top:197px;font-size:10.5px;font-weight:500;letter-spacing:1px;line-height:1.35">/ BEAT<br><span style="color:${C.mute};letter-spacing:1.5px">ESCAPE WHEEL ADVANCES</span></div>`);
  add(`<div style="position:absolute;left:1329px;top:228px;width:224px;height:5px;background:#e6e7e9"></div>`);
  const stepFill = add(`<div style="position:absolute;left:1329px;top:228px;height:5px;background:${C.red}"></div>`);

  // ------------------------------------------------------------ train speeds
  add(`<div class="pn" data-g="charts" style="left:1318px;top:252px;width:245px;height:184px"></div>`);
  add(`<div class="cp" data-g="charts" style="position:absolute;left:1329px;top:263px;font-weight:700">TRAIN SPEEDS</div>`);
  add(`<div class="cp mu" data-g="charts" style="position:absolute;right:${1600 - 1552}px;top:263px;font-weight:500">ONE REVOLUTION</div>`);
  const speeds = add(`<div data-g="charts" style="position:absolute;left:1329px;top:286px;width:224px"></div>`);
  speeds.innerHTML = GEAR.map(([name, teeth, revS]) => {
    const rev = 1 / (revS / 6);
    const txt = rev >= 3600 ? `${Math.round(rev / 3600)} H` : rev >= 60 ? `${(rev / 60).toFixed(1).replace(/\.0$/, '')} MIN` : `${rev.toFixed(rev < 10 ? 1 : 0)} S`;
    return `<div class="cp" style="height:27px;display:flex;align-items:center;justify-content:space-between;font-weight:500;border-bottom:1px solid ${C.faint}"><span>${name} <b style="color:${C.mute}">\u00b7 ${teeth}T</b></span><span style="color:${C.ink}">${txt}</span></div>`;
  }).join('');

  // ------------------------------------------------------------ beat chart
  add(`<div class="pn" data-g="charts" style="left:1318px;top:443px;width:245px;height:150px"></div>`);
  add(`<div class="cp" data-g="charts" style="position:absolute;left:1329px;top:455px;font-weight:700">BALANCE &amp; ESCAPE</div>`);
  const bcLeg = add(`<div class="cp mu" data-g="charts" style="position:absolute;right:${1600 - 1552}px;top:455px;font-weight:500">\u00b13 BEATS</div>`);
  const bc = add(`<svg data-g="charts" style="position:absolute;left:1326px;top:470px" width="232" height="120"></svg>`);

  // ------------------------------------------------------------ camera, cutaway, overlays
  add(`<div class="pn" style="left:1296px;top:720px;width:268px;height:165px"></div>`);
  const group = (title, keys, y, labels) => {
    add(`<div class="cp mu" style="position:absolute;left:1305px;top:${y}px;font-weight:500">${title}</div>`);
    let x = 1305;
    let yy = y + 15;
    keys.forEach((k) => {
      const w = Math.round(labels[k].length * 6.2 + 14);
      if (x + w > 1556) {
        x = 1305;
        yy += 23;
      }
      btn[k] = add(`<div class="tb" style="left:${x}px;top:${yy}px;width:${w}px">${labels[k]}</div>`);
      x += w + 4;
    });
  };
  const L = Object.fromEntries([...CAMS, ...CUTS, ...OVERLAYS].map((k) => [k, k.toUpperCase()]));
  L.crown = 'CROWN';
  group('CAMERA', CAMS, 727, L);
  group('CUTAWAY', CUTS, 771, L);
  group('OVERLAYS', OVERLAYS, 815, L);

  // ------------------------------------------------------------ the focus chips
  add(`<div class="cp mu" style="position:absolute;left:0;right:0;top:795px;text-align:center;font-weight:500"><span style="color:${C.ink}">THE MOVEMENT</span> &nbsp;\u2014 &nbsp;CLICK TO FOCUS</div>`);
  const fo = add(`<div style="position:absolute;left:0;right:0;top:813px;text-align:center"></div>`);
  add(`<div class="cp mu" style="position:absolute;left:0;right:0;top:852px;text-align:center;font-weight:500">ONE TICK EVERY 1/6 SECOND \u2014 21600 BEATS EVERY HOUR</div>`);
  add(`<div class="cp" style="position:absolute;left:0;right:0;top:874px;text-align:center;font-weight:500;color:${C.faint}">DRAG TO ORBIT &nbsp;\u00b7&nbsp; SCROLL TO ZOOM &nbsp;\u00b7&nbsp; H HIDES THE OVERLAY</div>`);
  const focusBtn = {};
  for (const [name, view] of FOCUS) {
    focusBtn[name] = add(`<div class="tb" style="position:relative;display:inline-block;margin:0 3px;height:22px;padding:0 9px;font-size:9.2px" data-view="${view}">${name}</div>`);
    fo.appendChild(focusBtn[name]);
  }

  // ------------------------------------------------------------ callouts, the pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const focusSpot = (i) => {
    const r = focusBtn[FOCUS[i][0]].getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  const knobX = (v) => SL.x + v * SL.w;

  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };

  return {
    spots,
    focusSpot,
    speedKnob: (v) => [knobX(v), 836],
    playKnob: (v) => [knobX(v), 869],
    btn,
    focusBtn,
    root: ui,
    update(s) {
      rateBig.textContent = s.rate.toFixed(2);
      rateFill.style.width = `${((s.rate / BEAT_MAX) * 247).toFixed(1)}px`;
      speedVal.textContent = `${s.rate.toFixed(2)} BEAT/S`;
      speedKnob.style.left = `${knobX(s.rateK).toFixed(1)}px`;
      playVal.textContent = s.playText;
      playKnob.style.left = `${knobX(s.playK).toFixed(1)}px`;
      btn.pause.innerHTML = s.paused ? '\u25b6 &nbsp;PLAY' : '\u275a\u275a &nbsp;PAUSE';

      // the escapement: the balance sine and the escape wheel's staircase over a \u00b11.5 beat window
      {
        const X = (u) => 8 + ((u - (s.beat - 1.5)) / 3) * 210;
        const YB = (u) => 62 - (balanceA(u) / 270) * 40;
        const YE = (u) => 118 - ((escapeA(u) % 360) / 360) * 46;
        let path = '';
        for (let u = s.beat - 1.5; u <= s.beat + 1.5; u += 0.02) path += `${path ? 'L' : 'M'}${X(u).toFixed(1)} ${YB(u).toFixed(1)}`;
        let steps = '';
        for (let u = s.beat - 1.5; u <= s.beat + 1.5; u += 0.02) steps += `${steps ? 'L' : 'M'}${X(u).toFixed(1)} ${YE(u).toFixed(1)}`;
        esc.innerHTML = `<line x1="8" y1="62" x2="218" y2="62" stroke="${C.faint}" stroke-width="1"/>
          <line x1="8" y1="22" x2="218" y2="22" stroke="${C.faint}" stroke-width="1"/><line x1="8" y1="102" x2="218" y2="102" stroke="${C.faint}" stroke-width="1"/>
          <line x1="${X(s.beat)}" y1="14" x2="${X(s.beat)}" y2="122" stroke="${C.line}" stroke-width="1"/>
          <path d="${steps}" fill="none" stroke="${C.grey}" stroke-width="1.6"/>
          <path d="${path}" fill="none" stroke="${C.blued}" stroke-width="2"/>
          <circle cx="${X(s.beat).toFixed(1)}" cy="${YB(s.beat).toFixed(1)}" r="3.2" fill="${C.red}"/>`;
        escAng.innerHTML = `<b style="color:${C.ink}">${Math.round(balanceA(s.beat))}\u00b0</b> BALANCE`;
      }

      // the going train: every wheel at its true relative speed
      {
        const cy = 58;
        const xs = [30, 82, 134, 176, 208];
        const rs = [17, 14, 14, 15, 8];
        const ang = [s.theta / 480, s.theta / 60, s.theta / 8, s.theta, 12 * s.theta];
        let h = `<line x1="${xs[0]}" y1="${cy}" x2="${xs[4]}" y2="${cy}" stroke="${C.faint}" stroke-width="1"/>`;
        const ticks = (cx, r, n, rot) => {
          let t = '';
          for (let i = 0; i < Math.min(n, 24); i++) {
            const a = ((rot + (i * 360) / n) * Math.PI) / 180;
            t += `<line x1="${(cx + Math.cos(a) * (r - 2)).toFixed(1)}" y1="${(cy - Math.sin(a) * (r - 2)).toFixed(1)}" x2="${(cx + Math.cos(a) * (r + 2)).toFixed(1)}" y2="${(cy - Math.sin(a) * (r + 2)).toFixed(1)}" stroke="${C.ink}" stroke-width="1.1"/>`;
          }
          return t;
        };
        GEAR.forEach(([name, teeth, revS], i) => {
          h += `<circle cx="${xs[i]}" cy="${cy}" r="${rs[i]}" fill="#fff" stroke="${C.ink}" stroke-width="1.3"/>${ticks(xs[i], rs[i], teeth, -ang[i])}
            <text x="${xs[i]}" y="${cy + rs[i] + 12}" font-size="7" text-anchor="middle" fill="${C.ink}" font-weight="600">${teeth}T</text>
            <text x="${xs[i]}" y="${cy + rs[i] + 21}" font-size="6.2" text-anchor="middle" fill="${C.mute}">${name.slice(0, 6)}</text>`;
        });
        h += `<text x="113" y="122" font-size="7.4" text-anchor="middle" fill="${C.mute}" letter-spacing="1.2">8 : 1 &nbsp;\u2192&nbsp; 7.5 : 1 &nbsp;\u2192&nbsp; 12 : 1</text>`;
        gt.innerHTML = h;
      }

      // escapement state
      const imp = mod(s.beat, 1) < 0.28;
      beatCt.innerHTML = `<b style="color:${C.ink}">${Math.floor(s.beat)}</b> BEATS`;
      phaseBig.textContent = imp ? 'Impulse' : 'Locked';
      phaseBig.style.color = imp ? C.red : C.ink;
      phaseList.innerHTML = ['IMPULSE', 'DROP', 'LOCK']
        .map((n, i) => `<div class="cp" style="height:16.5px;display:flex;align-items:center;gap:10px;font-weight:500;color:${(imp && i === 0) || (!imp && i === 2) ? C.ink : C.mute}"><i style="display:block;width:31px;height:2px;background:${(imp && i === 0) || (!imp && i === 2) ? C.red : C.line}"></i>${n}</div>`)
        .join('');
      const escNow = escapeA(s.beat);
      const stepP = mod(escNow, 12) / 12;
      stepBig.textContent = '12\u00b0';
      stepUnit.style.left = `${1334 + stepBig.getBoundingClientRect().width + 8}px`;
      stepFill.style.width = `${(stepP * 224).toFixed(1)}px`;

      // balance & escape chart
      {
        const X = (u) => 10 + ((u - (s.beat - 3)) / 6) * 212;
        const YB = (u) => 54 - (balanceA(u) / 270) * 34;
        let path = '';
        for (let u = s.beat - 3; u <= s.beat; u += 0.03) path += `${path ? 'L' : 'M'}${X(u).toFixed(1)} ${YB(u).toFixed(1)}`;
        bc.innerHTML = `<line x1="10" y1="54" x2="222" y2="54" stroke="${C.faint}" stroke-width="1"/>
          <line x1="10" y1="20" x2="222" y2="20" stroke="${C.faint}" stroke-width="1"/><line x1="10" y1="88" x2="222" y2="88" stroke="${C.faint}" stroke-width="1"/>
          <path d="${path}" fill="none" stroke="${C.blued}" stroke-width="2"/>
          <circle cx="${X(s.beat).toFixed(1)}" cy="${YB(s.beat).toFixed(1)}" r="3" fill="${C.red}"/>
          <text x="12" y="112" font-size="6.5" fill="${C.mute}">THE BALANCE SWINGS \u00b1270\u00b0 THREE TIMES A SECOND</text>`;
        bcLeg.innerHTML = `\u00b13 BEATS`;
      }

      // the focus chips: the current camera lit
      for (const [name, view] of FOCUS) {
        const on = s.cam === view || (s.cam === 'hero' && view === 'balance');
        const el2 = focusBtn[name];
        el2.style.background = on ? C.red : '#fff';
        el2.style.color = on ? '#fff' : C.ink;
        el2.style.borderColor = on ? C.red : C.line;
      }

      // toggles
      for (const k of CAMS) {
        const on = s.cam === k;
        btn[k].style.background = on ? C.ink : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.ink : C.line;
      }
      for (const k of CUTS) {
        const on = s.cut === k;
        btn[k].style.background = on ? C.ink : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.ink : C.line;
      }
      for (const k of OVERLAYS) {
        const on = !!s.overlays[k];
        btn[k].style.background = on ? C.red : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.red : C.line;
      }

      // callouts
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${lx.toFixed(1)},${(ly + 16).toFixed(1)} ${(lx + c.w).toFixed(1)},${(ly + 16).toFixed(1)}" fill="none" stroke="${C.mute}" stroke-width=".8" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 10).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}

export const FOCUS = [
  ['BALANCE', 'balance'],
  ['ESCAPEMENT', 'escape'],
  ['TRAIN', 'train'],
  ['BARREL', 'barrel'],
];
