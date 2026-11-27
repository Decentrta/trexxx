// The bike's overlay: title and the teardown percentage top left, the workshop-order list, the fact panel, the
// transport bottom left, the legend top centre, camera and overlay toggles bottom right, the stage chips bottom
// centre, and callouts with thin leaders into the bike. Fixed 1600 x 900 CSS layout; update(s) redraws every live
// part from the frame's state.
import {CAMS, OVERLAYS, PART_COUNT, STAGES, exOf, smoother} from './kin.js';
export {CAMS, OVERLAYS};

export const C = {ink: '#16181b', mute: '#8b8f95', faint: '#c9ccd0', line: '#e1e3e6', panel: 'rgba(248,248,249,.94)', red: '#d6182b', blue: '#3d8fe0', grey: '#5d6670', orange: '#f05a23', body: '#1e2c52', steel: '#c9cbd0'};
export const FOCUS = STAGES.map(([name, a]) => [name, Math.round(a * 360) + 40]);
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

  // ------------------------------------------------------------ title and teardown percentage
  add(`<div style="position:absolute;left:35px;top:33px;width:43px;height:3px;background:${C.red}"></div>`);
  add(`<div style="position:absolute;left:35px;top:47px;font-size:24px;font-weight:700;letter-spacing:-.2px">YAMAHA <span style="color:${C.red}">MT-15</span></div>`);
  add(`<div class="cp" style="position:absolute;left:35px;top:81px;font-weight:500;letter-spacing:1.7px;font-size:9.4px">155 CC VVA SINGLE &nbsp;\u2022&nbsp; 18.5 HP &nbsp;\u2022&nbsp; 141 KG</div>`);
  const pctBig = add(`<div style="position:absolute;left:33px;top:103px;font-size:56px;font-weight:800;letter-spacing:-3.2px;color:${C.red};line-height:1"></div>`);
  add(`<div style="position:absolute;left:238px;top:141px;font-size:11px;font-weight:500">TAKEN APART</div>`);
  add(`<div style="position:absolute;left:35px;top:166px;width:247px;height:6px;border:1px solid ${C.faint};border-top:none"></div>`);
  add(`<div style="position:absolute;left:35px;top:174px;width:247px;height:9px;background:#e6e7e9"></div>`);
  const pctFill = add(`<div style="position:absolute;left:35px;top:174px;height:9px;background:${C.red}"></div>`);
  add(`<div class="cp mu" style="position:absolute;left:35px;top:188px;font-size:9px;font-weight:500">ASSEMBLED</div>`);
  add(`<div class="cp" style="position:absolute;left:190px;top:188px;font-size:9px;font-weight:500;color:${C.ink}">FULLY OFF</div>`);
  add(`<div style="position:absolute;left:35px;top:206px;width:247px;height:1px;background:${C.faint}"></div>`);
  add(`<div style="position:absolute;left:35px;top:213px;font-size:12.5px;font-weight:500">Teardown</div>`);

  // ------------------------------------------------------------ workshop order
  add(`<div class="pn" style="left:35px;top:274px;width:247px;height:246px"></div>`);
  add(`<div class="cp" style="position:absolute;left:46px;top:286px;font-weight:700">WORKSHOP ORDER</div>`);
  add(`<div class="cp mu" style="position:absolute;right:${1600 - 271}px;top:286px;font-weight:500">OUTER FIRST</div>`);
  const stageList = add(`<div style="position:absolute;left:46px;top:306px;width:224px"></div>`);
  add(`<div style="position:absolute;left:46px;top:492px;width:226px;height:1px;background:${C.line}"></div>`);
  add(`<div style="position:absolute;left:46px;top:499px;font-size:9.5px;color:${C.mute}">cowl, shrouds, running gear \u2014 the engine leaves <b style="color:${C.ink}">last</b></div>`);

  // ------------------------------------------------------------ facts
  add(`<div class="pn" style="left:35px;top:540px;width:247px;height:154px"></div>`);
  add(`<div class="cp" style="position:absolute;left:46px;top:552px;font-weight:700">THE BIKE</div>`);
  const facts = add(`<div style="position:absolute;left:46px;top:574px;width:224px"></div>`);
  facts.innerHTML = [
    ['WHEELBASE', '1335 MM'],
    ['TYRES', '110/70 \u00b7 140/70 R17'],
    ['FORK', '\u00d837 MM UPSIDE-DOWN'],
    ['BRAKES', '282 / 220 MM DISCS'],
    ['TANK', '10 L \u00b7 6-SPEED'],
  ]
    .map(([k, v]) => `<div class="cp" style="height:22.5px;display:flex;align-items:center;justify-content:space-between;font-weight:500;border-bottom:1px solid ${C.faint}"><span style="color:${C.mute}">${k}</span><span style="color:${C.ink}">${v}</span></div>`)
    .join('');

  // ------------------------------------------------------------ transport
  add(`<div class="pn" style="left:35px;top:774px;width:259px;height:111px"></div>`);
  const btn = {};
  btn.pause = add(`<div class="tb" style="left:45px;top:782px;width:99px;height:26px;background:${C.red};color:#fff;border-color:${C.red};font-size:9.6px">\u275a\u275a &nbsp;PAUSE</div>`);
  btn.back = add(`<div class="tb" style="left:149px;top:782px;width:66px;height:26px;font-size:9.6px">\u22125%</div>`);
  btn.fwd = add(`<div class="tb" style="left:219px;top:782px;width:66px;height:26px;font-size:9.6px">+5%</div>`);
  add(`<div class="cp" style="position:absolute;left:45px;top:818px;font-weight:500">TEARDOWN</div>`);
  const tdVal = add(`<div class="cp" style="position:absolute;right:${1600 - 284}px;top:818px;font-weight:700"></div>`);
  const SL = {x: 46, w: 238};
  add(`<div style="position:absolute;left:${SL.x}px;top:836px;width:${SL.w}px;height:2px;background:#e1e3e6"></div>`);
  const tdKnob = add(`<div style="position:absolute;top:831px;width:9px;height:11px;margin-left:-4.5px;background:${C.red}"></div>`);
  add(`<div class="cp" style="position:absolute;left:45px;top:851px;font-weight:500">PLAYBACK</div>`);
  const playVal = add(`<div class="cp" style="position:absolute;right:${1600 - 284}px;top:851px;font-weight:700"></div>`);
  add(`<div style="position:absolute;left:${SL.x}px;top:869px;width:${SL.w}px;height:2px;background:#e1e3e6"></div>`);
  const playKnob = add(`<div style="position:absolute;top:864px;width:9px;height:11px;margin-left:-4.5px;background:${C.red}"></div>`);

  // ------------------------------------------------------------ legend
  add(`<div class="cp" style="position:absolute;left:598px;top:36px;display:flex;gap:16px;font-weight:500;font-size:9.6px">
    ${[['BODYWORK', C.body], ['STEEL', C.steel], ['RUBBER & DARK', C.grey], ['SERVICE POINT', C.red]].map(([n, c]) => `<span><i style="display:inline-block;width:15px;height:2.4px;background:${c};vertical-align:middle;margin-right:6px"></i>${n}</span>`).join('')}</div>`);

  // ------------------------------------------------------------ teardown state
  add(`<div class="pn" style="left:1318px;top:36px;width:245px;height:209px"></div>`);
  add(`<div class="cp" style="position:absolute;left:1329px;top:47px;font-weight:500">TEARDOWN <b>STAGE</b></div>`);
  const stageCt = add(`<div class="cp mu" style="position:absolute;right:${1600 - 1552}px;top:47px;font-weight:500"></div>`);
  const stageBig = add(`<div style="position:absolute;left:1329px;top:61px;font-size:24px;font-weight:700"></div>`);
  const offList = add(`<div style="position:absolute;left:1329px;top:97px"></div>`);
  add(`<div style="position:absolute;left:1329px;top:165px;width:224px;height:1px;background:${C.line}"></div>`);
  const partsBig = add(`<div style="position:absolute;left:1328px;top:173px;font-size:36px;font-weight:800;letter-spacing:-1.6px;color:${C.red};line-height:1"></div>`);
  const partsUnit = add(`<div style="position:absolute;top:197px;font-size:10.5px;font-weight:500;letter-spacing:1px;line-height:1.35">OF ${PART_COUNT}<br><span style="color:${C.mute};letter-spacing:1.5px">PARTS OFF THE BIKE</span></div>`);
  add(`<div style="position:absolute;left:1329px;top:228px;width:224px;height:5px;background:#e6e7e9"></div>`);
  const partsFill = add(`<div style="position:absolute;left:1329px;top:228px;height:5px;background:${C.red}"></div>`);

  // ------------------------------------------------------------ part map
  add(`<div class="pn" data-g="charts" style="left:1318px;top:252px;width:245px;height:341px"></div>`);
  add(`<div class="cp" data-g="charts" style="position:absolute;left:1329px;top:263px;font-weight:700">PART MAP</div>`);
  add(`<div class="cp mu" data-g="charts" style="position:absolute;right:${1600 - 1552}px;top:263px;font-weight:500">SIDE VIEW</div>`);
  const pmap = add(`<svg data-g="charts" style="position:absolute;left:1326px;top:280px" width="232" height="300"></svg>`);

  // ------------------------------------------------------------ camera, overlays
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
  const L = Object.fromEntries([...CAMS, ...OVERLAYS].map((k) => [k, k.toUpperCase()]));
  group('CAMERA', CAMS, 727, L);
  group('OVERLAYS', OVERLAYS, 795, L);

  // ------------------------------------------------------------ the stage chips
  add(`<div class="cp mu" style="position:absolute;left:0;right:0;top:795px;text-align:center;font-weight:500"><span style="color:${C.ink}">TEARDOWN STAGES</span> &nbsp;\u2014 &nbsp;CLICK TO JUMP</div>`);
  const fo = add(`<div style="position:absolute;left:0;right:0;top:813px;text-align:center"></div>`);
  add(`<div class="cp mu" style="position:absolute;left:0;right:0;top:852px;text-align:center;font-weight:500">${PART_COUNT} EXTERIOR PARTS \u2014 THE ENGINE COMES OUT AS ONE SEALED LUMP</div>`);
  add(`<div class="cp" style="position:absolute;left:0;right:0;top:874px;text-align:center;font-weight:500;color:${C.faint}">DRAG TO ORBIT &nbsp;\u00b7&nbsp; SCROLL TO ZOOM &nbsp;\u00b7&nbsp; H HIDES THE OVERLAY</div>`);
  const stageBtn = {};
  for (const [name, start] of FOCUS) {
    stageBtn[name] = add(`<div class="tb" style="position:relative;display:inline-block;margin:0 3px;height:22px;padding:0 9px;font-size:9.2px">${name}</div>`);
    stageBtn[name].dataset.start = start;
    fo.appendChild(stageBtn[name]);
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
  const stageSpot = (i) => {
    const r = stageBtn[FOCUS[i][0]].getBoundingClientRect();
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
    stageSpot,
    tdKnob: (v) => [knobX(v), 836],
    playKnob: (v) => [knobX(v), 869],
    btn,
    stageBtn,
    root: ui,
    update(s) {
      const p = exOf(s.th);
      pctBig.textContent = `${Math.round(p * 100)}%`;
      pctFill.style.width = `${(p * 247).toFixed(1)}px`;
      tdVal.textContent = `${Math.round(p * 100)}% OFF`;
      tdKnob.style.left = `${knobX(p).toFixed(1)}px`;
      playVal.textContent = s.playText;
      playKnob.style.left = `${knobX(s.playK).toFixed(1)}px`;
      btn.pause.innerHTML = s.paused ? '\u25b6 &nbsp;PLAY' : '\u275a\u275a &nbsp;PAUSE';

      // workshop order: the active stage lit
      const si = STAGES.findIndex(([name, a]) => p < a);
      const active = si === -1 ? STAGES.length - 1 : Math.max(0, si - 1);
      stageList.innerHTML = STAGES.map(
        ([name, a], i) => `<div class="cp" style="height:24px;display:flex;align-items:center;gap:10px;font-weight:500;color:${i === active ? C.ink : C.mute}"><i style="display:block;width:26px;height:2px;background:${i <= active ? C.red : C.line}"></i>${name}<span style="margin-left:auto;color:${C.faint}">${Math.round(a * 100)}%</span></div>`,
      ).join('');

      // teardown state
      const done = STAGES.filter(([, a]) => p >= a).length;
      stageCt.innerHTML = `<b style="color:${C.ink}">${done}</b> OF ${STAGES.length}`;
      stageBig.textContent = STAGES[active][0].charAt(0) + STAGES[active][0].slice(1).toLowerCase();
      offList.innerHTML = STAGES.slice(0, done + 1)
        .slice(-4)
        .map(([name]) => `<div class="cp" style="height:16.5px;display:flex;align-items:center;gap:10px;font-weight:500;color:${C.mute}"><i style="display:block;width:31px;height:2px;background:${C.red}"></i>${name} OFF</div>`)
        .join('');
      const partsOff = Math.round(p * PART_COUNT);
      partsBig.textContent = partsOff;
      partsFill.style.width = `${((partsOff / PART_COUNT) * 224).toFixed(1)}px`;

      // part map: the bike in profile with each stage's parts lighting up as they leave
      {
        const X = (z) => 116 + z * 0.155;
        const Y = (y) => 232 - y * 0.29;
        const wheel = (cx) => `<circle cx="${cx}" cy="${Y(303)}" r="45" fill="none" stroke="${C.mute}" stroke-width="1.4"/><circle cx="${cx}" cy="${Y(303)}" r="30" fill="none" stroke="${C.faint}" stroke-width="1"/>`;
        let h = wheel(X(668)) + wheel(X(-668));
        h += `<path d="M${X(400)} ${Y(940)} L${X(-120)} ${Y(470)}" stroke="${C.mute}" stroke-width="2.4" fill="none"/>
          <path d="M${X(560)} ${Y(880)} Q${X(480)} ${Y(990)} ${X(120)} ${Y(990)} Q${X(-60)} ${Y(980)} ${X(-140)} ${Y(940)} L${X(-470)} ${Y(970)}" stroke="${C.mute}" stroke-width="2.4" fill="none"/>
          <circle cx="${X(0)}" cy="${Y(460)}" r="15" fill="none" stroke="${C.mute}" stroke-width="2"/>`;
        const marks = [
          ['COWL', 560, 1050, 0.02],
          ['TANK', 120, 990, 0.14],
          ['SEAT', -180, 800, 0.28],
          ['TAIL', -460, 950, 0.31],
          ['BARS', 330, 1040, 0.42],
          ['WHEELS', 668, 310, 0.54],
          ['FORK', 500, 620, 0.66],
          ['EXHAUST', -260, 370, 0.78],
          ['SWINGARM', -420, 400, 0.88],
          ['ENGINE', 0, 460, 1.0],
        ];
        for (const [name, z, y, a] of marks) {
          const on = p >= a;
          h += `<circle cx="${X(z)}" cy="${Y(y)}" r="2.6" fill="${on ? C.red : C.faint}"/>
            <text x="${X(z) + 6}" y="${Y(y) + 3}" font-size="6.4" fill="${on ? C.ink : C.mute}" font-weight="${on ? '600' : '400'}">${name}</text>`;
        }
        pmap.innerHTML = h;
      }

      // the stage chips: the active one lit
      for (const [name, start] of FOCUS) {
        const on = Math.abs(p - start / 360) < 0.06;
        const el2 = stageBtn[name];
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
void smoother;
void OVERLAYS;
