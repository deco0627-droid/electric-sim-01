/* 제어판 화면: 소켓·단자대 그림, 전선 배선, 채점, 동작시험 */
(() => {
// 좌우에 같은 배선 공간(30~EDGE)을 두고, 단자대와 기구 줄의 양 끝을 EDGE 선에 맞춘다.
const EDGE = 220, POLE = (2000 - 2 * EDGE) / (20 + 140 / 53.5);
const LANES = { A: 335, B: 965, C: 1430 }, SIDES = [(30 + EDGE) / 2, 2000 - (30 + EDGE) / 2];
const COLORS = { L1: "#7c3f0c", L2: "#0b0b0b", L3: "#9ca3af", PE: "#16a34a", CTRL: "#facc15" };
const PLUG = { EOCR: ["eocr", 176, 224], MC1: ["mc", 176, 224], MC2: ["mc", 176, 224], T: ["timer", 150, 188], FR: ["flicker", 150, 188], FLS: ["fls", 150, 188], X1: ["relay", 150, 188], X2: ["relay", 150, 188], X3: ["relay", 150, 188] };
let choice = {};              // 릴레이 c접점을 고른 번호(핀 번호 바꾸기)
const choiceKey = () => `course_pins_${p.id}`;
let tbMap = {}, swapping = false;  // 단자 자리 바꾸기
const tbKey = () => `course_tb_${p.id}`;
/* 사용자가 적은 단자 이름. 원래 칸을 기준으로 저장해서 자리를 바꾸면 이름도 따라간다. */
let tbNames = {};
const nameKey = () => `course_names_${p.id}`;
const slotsOf = head => Array.from({ length: 20 }, (_, i) => `${head}:${i + 1}`);
const originOf = now => ["TB5", "TB6"].flatMap(slotsOf).find(d => (tbMap[d] || d) === now);
const safe = text => String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const has = d => D.net.parts.some(e => e[0] === d);
let D, PINS, CX, wires = [], selected = null, erasing = false, color = "AUTO", zoom = 0, reveal = false;
let test = null;             // 동작시험 상태
const q = s => document.querySelector(`#t-panel ${s}`);
const store = () => `course_wires_${p.id}`;
const say = (t, cls = "") => { const m = q("#pmsg"); m.innerHTML = t; m.className = cls; };

/* ── 제어판 그림 ── */
const num = (x, y, t, size = 20, fill = "#fff") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" style="fill:${fill}">${t}</text>`;
const tag = (x, y, t) => `<rect x="${x - 46}" y="${y - 22}" width="92" height="40" rx="5" fill="#fef3c7" stroke="#a8a29e" stroke-width="2"/>${num(x, y + 8, t, 28, "#111827")}`;
const screw = (x, y, r = 14) => { const s = 2 * r + 7; return `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="31 535 43 43" style="min-width:0"><image href="assets/master/socket14.jpg" width="338" height="614"/></svg>`; };
const addPin = (id, x, y, lane, r = 16) => { PINS[id] = { x, y, lane, r }; };
const block = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="url(#bakelite)" filter="url(#drop)"/>`;

function socket12(name, cx, cy) {
  const x = cx - 124, y = cy - 165;
  let s = block(x, y, 248, 330) + `<rect x="${x + 16}" y="${y + 82}" width="216" height="166" rx="10" fill="#18181b" stroke="#52525b" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="62" fill="#27272a" stroke="#52525b" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="18" fill="#09090b"/>`;
  for (let i = 0; i < 6; i++) {
    const px = x + 31.5 + 37 * i;
    s += screw(px, y + 30, 13) + screw(px, y + 300, 13) + num(px, y + 68, i + 1) + num(px, y + 274, i + 7);
    addPin(`${name}:${i + 1}`, px, y + 30, "top"); addPin(`${name}:${i + 7}`, px, y + 300, "bottom");
  }
  return s + tag(cx, cy + 4, name);
}
function socket8(name, cx, cy) {
  const k = 200 / 246, x = cx - 100, y = cy - 145;
  [[34, [6, 5, 4, 3]], [298, [7, 8, 1, 2]]].forEach(([py, list], r) => list.forEach((n, i) =>
    addPin(`${name}:${n}`, x + ([37, 83, 129, 175][i] + 12) * k, y + (py + 4) * k, r ? "bottom" : "top", 17)));
  return `<image href="assets/socket_rail_8p_round.svg" x="${x}" y="${y}" width="200" height="${356 * k}" filter="url(#drop)"/>` +
    [1, 2, 3, 4, 5, 6, 7, 8].map(n => screw(PINS[`${name}:${n}`].x, PINS[`${name}:${n}`].y, 13)).join("") + tag(cx, cy, name);
}
function fuse(name, cx, cy) {
  let s = block(cx - 55, cy - 120, 110, 240);
  [-25, 25].forEach((dx, i) => {
    const x = cx + dx;
    s += `<rect x="${x - 19}" y="${cy - 62}" width="38" height="124" rx="9" fill="#e5e7eb" stroke="#71717a" stroke-width="2"/><rect x="${x - 7}" y="${cy - 48}" width="14" height="96" rx="7" fill="url(#steel)"/>` + screw(x, cy - 92) + screw(x, cy + 92) + num(x, cy - 66, i * 2 + 1, 16, "#f8fafc") + num(x, cy + 78, i * 2 + 2, 16, "#f8fafc");
    addPin(`${name}:${i * 2 + 1}`, x, cy - 92, "top"); addPin(`${name}:${i * 2 + 2}`, x, cy + 92, "bottom");
  });
  return s + tag(cx, cy + 4, name);
}
function mccb(name, cx, cy) {
  let s = block(cx - 100, cy - 165, 200, 330) + `<rect x="${cx - 84}" y="${cy - 84}" width="168" height="168" rx="8" fill="#e5e7eb" stroke="#71717a" stroke-width="3"/><rect x="${cx - 28}" y="${cy - 54}" width="56" height="92" rx="6" fill="#334155"/><rect class="handle" x="${cx - 22}" y="${cy - 6}" width="44" height="38" rx="5" fill="#0f172a"/>`;
  [-56, 0, 56].forEach((dx, i) => {
    const x = cx + dx;
    s += screw(x, cy - 130) + screw(x, cy + 130) + num(x, cy - 96, i + 1) + num(x, cy + 110, i + 4);
    addPin(`${name}:${i + 1}`, x, cy - 130, "top"); addPin(`${name}:${i + 4}`, x, cy + 130, "bottom");
  });
  return s + tag(cx, cy + 62, name);
}
function strip(id, labels, cy) {
  const n = labels.length, k = POLE / 53.5, h = 207 * k, y = cy - h / 2, cap = 70 * k, x = 1000 - (cap + n * POLE / 2);
  const slice = (at, sx, sw) => {
    const from = Math.max(sx, 5), to = Math.min(sx + sw, 665);
    return `<svg x="${at + (from - sx) * k}" y="${y + 8 * k}" width="${(to - from) * k}" height="${h * 187 / 207}" viewBox="${from} 8 ${to - from} 187" preserveAspectRatio="none" style="min-width:0"><image href="assets/rail/tb10.jpg" width="669" height="207"/></svg>`;
  };
  let s = slice(x, 0, 70);
  for (let d = 0; d < n; d += 10) s += slice(x + cap + d * POLE, 70, 53.5 * Math.min(10, n - d));
  s += slice(x + cap + n * POLE, 599, 70) + num(1000, y - 12, id, 28, "#111827");
  labels.forEach((label, i) => {
    const px = x + cap + (i + .5) * POLE;
    addPin(`${id}:${i + 1}a`, px, y + 50 * k, "tb", 15); addPin(`${id}:${i + 1}b`, px, y + 158 * k, "tb", 15);
    const text = tbNames[originOf(`${id}:${i + 1}`)] ?? label;
    s += num(px, cy - 2, safe(text), text.length > 6 ? 13 : text.length > 3 ? 19 : 25, "#111827") + num(px, cy + 24, i + 1, 18, "#475569");
  });
  return s;
}
const widthOf = n => n === "F" ? 110 : /EOCR|MC[12]$/.test(n) ? 248 : 200;
function drawBase() {
  let art = `<defs>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7a95f"/><stop offset=".5" stop-color="#c3924a"/><stop offset="1" stop-color="#b3823d"/></linearGradient>
    <linearGradient id="bakelite" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b4b52"/><stop offset=".4" stop-color="#27272a"/><stop offset="1" stop-color="#111113"/></linearGradient>
    <radialGradient id="steel" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></radialGradient>
    <filter id="drop" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-opacity=".45"/></filter></defs>
    <rect x="30" width="1940" height="1800" rx="20" fill="url(#wood)" stroke="#7c4a14" stroke-width="8"/>`;
  art += strip("TB5", D.tb.TB5, 200) + strip("TB6", D.tb.TB6, 1605);
  CX = {};
  p.panel.forEach((row, r) => {
    const total = row.reduce((a, n) => a + widthOf(n), 0), gap = (2000 - 2 * EDGE - total) / (row.length - 1);
    let x = EDGE;
    row.forEach(n => {
      const cx = x + widthOf(n) / 2, cy = r ? 1180 : 650;
      CX[n] = [cx, cy];
      art += (n === "F" ? fuse : n === "MCCB" ? mccb : /EOCR|MC[12]$/.test(n) ? socket12 : socket8)(n, cx, cy);
      x += widthOf(n) + gap;
    });
  });
  return art;
}
// 문제지 화면용 입체 배치도: 배선 화면과 같은 소켓·단자대 그림에 치수선을 붙인다. 인쇄할 때는 평면도가 나간다.
window.boardView = () => {
  const keep = [D, PINS, CX];
  D = design(p, {}); PINS = {}; CX = {};
  // 배선 화면의 SVG와 id가 겹치면 숨긴 탭의 정의를 참조해 그림이 사라진다.
  const art = drawBase().replace(/(id="|url\(#)(wood|bakelite|steel|drop)\b/g, "$1v-$2");
  [D, PINS, CX] = keep;
  const text = (x, y, t) => `<text x="${x}" y="${y}" font-size="46" text-anchor="middle">${t}</text>`;
  const line = (a, b, c, d) => `<path d="M${a} ${b}L${c} ${d}" stroke="#334155" stroke-width="5"/>`;
  const ys = [0, 200, 650, 1180, 1605, 1800];
  let dim = line(-50, 0, -50, 1800) + ys.map(y => line(-80, y, -20, y)).join("") + [50, 95, 130, 95, 50].map((v, i) => text(-115, (ys[i] + ys[i + 1]) / 2 + 16, v)).join("");
  dim += line(30, -40, 1970, -40) + line(30, -70, 30, -10) + line(1970, -70, 1970, -10) + text(1000, -58, "400");
  return `<svg viewBox="-190 -120 2170 1930" style="max-width:700px;margin:auto" role="img" aria-label="제어판 내부 기구 배치도(입체)">${art}${dim}</svg>`;
};
const drawPlugs = () => Object.entries(CX).filter(([n]) => PLUG[n]).map(([n, [cx, cy]], i) => {
  const [file, w, h] = PLUG[n];
  return `<g class="plug" data-plug="${n}" style="--from:${i % 2 ? 420 : -420}px"><rect class="plug-ring" x="${cx - w / 2 - 6}" y="${cy - h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="12"/><image href="assets/relays/${file}.svg" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}"/>${tag(cx, cy + h / 2 - 8, n)}</g>`;
}).join("");

/* ── 동작시험 때 나타나는 컨트롤 박스 기구·전동기·수조 ── */
const cable = (d, c = "#94a3b8", w = 7, cls = "") => `<path class="${cls}" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" opacity=".9"/>`;
const box = (x, y) => `<rect x="${x - 74}" y="${y - 78}" width="156" height="162" rx="14" fill="#000" opacity=".3"/><svg x="${x - 78}" y="${y - 82}" width="156" height="162" viewBox="0 0 296 417" preserveAspectRatio="none" style="min-width:0"><image href="assets/rail/box2.jpg" width="296" height="417"/></svg>`;
const PART = { red: ["lamp_red", 225, 240, 112, 132, 90], white: ["lamp_white", 225, 240, 112, 132, 90], green: ["lamp_green", 225, 240, 112, 132, 90], yellow: ["lamp_yellow", 225, 240, 112, 132, 90],
  PB0: ["pb0_front", 225, 240, 112, 132, 89], PB: ["pb1_front", 223, 240, 111, 132, 89], ss: ["ss_front", 221, 237, 109, 128, 91] };
let clipNo = 0;
function part(key, x, y, r, cls = "") {
  const [file, w, h, px, py, pr] = PART[key], id = `pc${++clipNo}`;
  return `<svg class="${cls}" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" viewBox="${px - pr} ${py - pr} ${2 * pr} ${2 * pr}" style="min-width:0"><clipPath id="${id}"><circle cx="${px}" cy="${py}" r="${pr}"/></clipPath><image href="assets/rail/${file}.jpg" width="${w}" height="${h}" clip-path="url(#${id})"/></svg>`;
}
const GLOW = { GL: "#22c55e", RL1: "#ff2b2b", RL2: "#ff2b2b", WL: "#fff7c2", YL: "#ffd400", BZ: "#38bdf8" };
function device(d, x, y) {
  const name = d.name, pins = [...new Set(d.pins)];
  let s = `<g class="ext ${name.startsWith("PB") ? "pb" : name === "SS" ? "ss" : ""}" data-dev="${name}">`;
  pins.forEach((id, i) => {
    const pin = PINS[id + (d.top ? "a" : "b")], sx = x + (i - (pins.length - 1) / 2) * 22, sy = y + (d.top ? 80 : -82);
    s += cable(`M${sx} ${sy} C${sx} ${(sy + pin.y) / 2} ${pin.x} ${(sy + pin.y) / 2} ${pin.x} ${pin.y}`);
  });
  if (GLOW[name]) s += `<circle class="halo" cx="${x}" cy="${y}" r="105" fill="${GLOW[name]}"/>`;
  s += box(x, y);
  if (name.startsWith("PB")) s += `<g class="face">${part(name === "PB0" ? "PB0" : "PB", x, y, 54)}</g>`;
  else if (name === "SS") s += part("ss", x, y, 52) + `<g class="knob" transform="translate(${x} ${y})"><circle r="34" fill="#18181b"/><path d="M0 24 V-26" stroke="#3f3f46" stroke-width="22" stroke-linecap="round"/><path d="M0 -8 V-28" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>` + num(x - 44, y - 54, "M", 24, "#111827") + num(x + 44, y - 54, "A", 24, "#111827");
  else if (name === "BZ") s += part("PB0", x, y, 54) + `<circle cx="${x}" cy="${y}" r="38" fill="#18181b"/>` + [29, 19, 9].map(r => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#71717a" stroke-width="3"/>`).join("");
  else {
    const key = name.startsWith("RL") ? "red" : name === "YL" ? "yellow" : name === "GL" ? "green" : "white";
    s += part(key, x, y, 54, "lens") + `<circle class="lit" cx="${x}" cy="${y}" r="40" fill="${GLOW[name]}"/>`;
  }
  return s + num(x, y + (d.top ? -98 : 122), name, 34, "#f8fafc") + `</g>`;
}
function motor(name, x, from) {
  const y = 2150, colors = ["#8b4513", "#0b0b0b", "#9ca3af"];
  let s = `<g class="ext motor" data-dev="${name}">`;
  colors.forEach((c, i) => {
    const pin = PINS[`TB6:${from + i}b`], mx = x + (i - 1) * 40;
    s += cable(`M${pin.x} ${pin.y} V${1770 + i * 14 + from * 6} L${mx} 1900 V${y - 60}`, "#e2e8f0", 12) + cable(`M${pin.x} ${pin.y} V${1770 + i * 14 + from * 6} L${mx} 1900 V${y - 60}`, c, 7);
  });
  s += `<image href="assets/motor.svg" x="${x - 140}" y="${y - 100}" width="280" height="200"/>`;
  const k = 200 / 210, fx = x - 140 + (280 - 260 * k) / 2 + 72 * k, fy = y - 100 + 96 * k;
  s += `<g class="fan" transform="translate(${fx} ${fy}) scale(${k})"><circle r="39" fill="#1e293b"/><g class="blades">${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M0 0C8 -14 18 -26 28 -22C24 -12 14 -3 0 0Z" transform="rotate(${i * 360 / 7})" fill="#e2e8f0"/>`).join("")}<circle r="31" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="40 57"/></g><circle r="7" fill="#f8fafc"/></g>`;
  return s + num(x, y + 138, `전동기 ${name}`, 34, "#f8fafc") + "</g>";
}
function tank() {
  const x = 1180, y = 2020;
  let s = `<g class="ext tank" data-dev="water">`;
  [9, 10, 11].forEach((n, i) => { const pin = PINS[`TB6:${n}b`]; s += cable(`M${pin.x} ${pin.y} V${1800 + i * 16} L${x - 60 + i * 60} 1930 V${y + [70, 130, 210][i]}`, "#cbd5e1", 5); });
  s += `<rect class="water" x="${x - 100}" y="${y + 90}" width="200" height="150" fill="#38bdf8"/><path d="M${x - 100} ${y} V${y + 240} H${x + 100} V${y}" fill="none" stroke="#f8fafc" stroke-width="8"/>`;
  [9, 10, 11].forEach((n, i) => { s += num(x - 60 + i * 60, y + [62, 122, 202][i], `E${i + 1}`, 26, "#f8fafc"); });
  return s + num(x, y + 285, "수조 (눌러서 수위 변경)", 30, "#f8fafc") + "</g>";
}
function limits() {
  return [1, 2].map(n => {
    const x = 1060 + (n - 1) * 260, y = 2080, pins = D.tb.dev[`LS${n}`];
    return `<g class="ext limit" data-dev="LS${n}">` + pins.map((id, k) => { const pin = PINS[id + "b"]; return cable(`M${pin.x} ${pin.y} V${1790 + n * 16 + k * 8} L${x - 20 + k * 40} 1930 V${y - 40}`, "#cbd5e1", 5); }).join("") +
      `<rect x="${x - 70}" y="${y - 40}" width="140" height="100" rx="12" fill="#334155" stroke="#94a3b8" stroke-width="4"/><g class="lever"><path d="M${x - 30} ${y - 44} L${x + 55} ${y - 100}" stroke="#e2e8f0" stroke-width="14" stroke-linecap="round"/><circle cx="${x + 60}" cy="${y - 103}" r="22" fill="#f59e0b"/></g>` +
      num(x, y + 22, `LS${n}`, 34, "#f8fafc") + num(x, y + 105, "눌러서 감지", 28, "#f8fafc") + "</g>";
  }).join("");
}
function drawDevices() {
  const top = D.tb.devices.filter(d => d.top), low = D.tb.devices.filter(d => !d.top);
  return top.map((d, i) => device(d, 1000 + (i - (top.length - 1) / 2) * Math.min(215, 1740 / top.length), -180)).join("") +
    low.map((d, i) => device(d, (p.ls ? 1780 : 1760) - i * 200, p.ls ? 2340 : 2000)).join("") + motor("M1", 260, 1) + motor("M2", 690, 5) + (p.ls ? limits() : tank());
}

/* ── 전선 ── */
function route(a, b, n) {
  const A = PINS[a], B = PINS[b], j = (n % 13 - 6) * 4;
  const lane = m => m.lane === "tb" ? (m.y < 900 ? LANES.A : LANES.C) : m.y < 900 ? (m.lane === "top" ? LANES.A : LANES.B) : (m.lane === "top" ? LANES.B : LANES.C);
  const la = lane(A) + j, lb = lane(B) + j, pts = [[A.x, A.y], [A.x, la]];
  if (Math.abs(la - lb) > 1) {
    const len = x => Math.abs(A.x - x) + Math.abs(B.x - x), side = (len(SIDES[0]) <= len(SIDES[1]) ? SIDES[0] : SIDES[1]) + j;
    pts.push([side, la], [side, lb]);
  }
  pts.push([B.x, lb], [B.x, B.y]);
  return "M" + pts.map(v => v.map(t => t.toFixed(1)).join(" ")).join(" L");
}
const nice = s => s.replace(/(TB\d:\d+)[ab]/g, "$1");
function redraw() {
  const st = linkState(D, wires);
  const colorOf = id => D.nets[st.netOf[pinKey(id)]]?.color;
  q("#wires").innerHTML = wires.map(([a, b, c], i) => {
    const d = route(a, b, i), col = !c || c === "AUTO" ? colorOf(a) || colorOf(b) || "CTRL" : c;
    return `<path class="wire-edge" d="${d}"/><path class="wire ${col === "PE" ? "pe" : ""}" data-wire="${i}" d="${d}" stroke="${COLORS[col]}"><title>${nice(a + " ↔ " + b)}</title></path>`;
  }).join("");
  localStorage.setItem(store(), JSON.stringify(wires));
  q("#progress").textContent = `연결 ${st.done} / ${st.total} · 전선 ${wires.length}가닥` + (st.wrong.length ? ` · 도면과 다른 전선 ${st.wrong.length}개` : st.done === st.total ? " · 결선 완료 ✔" : "");
  drawRef(st);
}
const pinText = id => id.replace(/^TB5:/, "상").replace(/^TB6:/, "하").replace(/^[A-Z0-9]+:/, "");
let solved = false, panelGuide = null, refKey = "";
function drawRef(st) {
  solved = grade(p, sol).ok;
  paintRef(st);
}
/* 옆 회로도: 배선 중에는 끝난 구간을 파랗게, 동작시험 중에는 전기가 흐르는 구간을 빨갛게 */
function paintRef(st) {
  const show = reveal || solved;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
  const doneNodes = new Set(D.nets.filter(n => n.node !== undefined && new Set(n.pins.map(st.find)).size === 1).map(n => n.node));
  const pin = e => { const n = D.net.parts.findIndex(o => same(o, e)); return D.pins[n]?.map(pinText); };
  let run, mark;
  if (test) {
    const find = panelNet(D, wires, test.s, test.i), phase = new Set([1, 2, 3].map(n => find(`TB5:${n}`)));
    const power = test.i.power && !test.error, hot = id => power && phase.has(find(id));
    const control = node => D.nets.some(n => n.node === node && n.pins.some(id => find(id) === find("TB5:1")));
    run = { s: test.s, i: test.i, net: D.net, r: { live: n => power && control(D.net.base[n]) } };
    mark = { pin, done: () => false, main: k => (typeof k === "number" ? k !== 3 && D.main[k].slice(1).every(hot) : k === "P" && hot("F:2")) ? " hot" : "" };
  } else {
    const done = k => typeof k === "number" ? new Set(D.main[k].slice(1).map(st.find)).size === 1 : doneNodes.has(D.net.base[k === "P" ? D.net.P : D.net.N]);
    mark = { pin, done: pt => doneNodes.has(D.net.base[D.net.at(pt)]), main: k => done(k) ? " done" : "",
      pick: e => { // 다른 핀으로 바꿀 수 있는 접점만
        const n = D.net.parts.findIndex(o => same(o, e)), name = D.net.parts[n]?.[0], o = D.options[name];
        if (!o) return;
        const at = o.parts.indexOf(n), now = String(o.all[(choice[name] || 0) % o.all.length][at]);
        return o.all.some(x => String(x[at]) !== now) ? n : undefined;
      } };
  }
  q("#refsvg").innerHTML = circuit(show ? p.answer : { v: {}, h: [] }, show ? "full" : "blank", run, mark);
  q("#reveal").hidden = solved;
  q("#reveal").textContent = reveal ? "빈칸 정답 숨기기" : "빈칸 정답 보기";
  q("#refnote").textContent = solved ? "빈칸 문제를 풀었으므로 전체 회로에 핀 번호를 표시합니다." : reveal ? "빈칸 정답을 표시 중입니다." : "② 회로 완성에서 빈칸을 풀면 빈칸 부분의 핀 번호도 표시됩니다.";
}

/* ── 접점 핀 번호 바꾸기: 같은 릴레이의 다른 c접점(공통·a·b)으로 옮긴다 ── */
function repin(n) {
  const name = D.net.parts[n][0], o = D.options[name];
  if (!o) return say(`${name} 접점은 핀 번호가 하나로 정해져 있어 바꿀 수 없습니다.`);
  const at = o.parts.indexOf(n), cur = (choice[name] || 0) % o.all.length, now = String(o.all[cur][at]);
  for (let k = 1; k < o.all.length; k++) {
    const next = (cur + k) % o.all.length;
    if (String(o.all[next][at]) !== now) {
      choice[name] = next;
      applyPins();
      return say(`${name} 핀 번호 변경: ${now.replaceAll(name + ":", "").replace(",", "-")} → ${String(o.all[next][at]).replaceAll(name + ":", "").replace(",", "-")}`);
    }
  }
  say(`${name}의 이 접점은 다른 핀으로 바꿀 수 없습니다.`);
}
function applyPins() {
  localStorage.setItem(choiceKey(), JSON.stringify(choice));
  D = design(p, choice, tbMap);
  redraw();
}

/* ── 동작시험 ── */
function testStep(change) {
  Object.assign(test.i, change);
  const r = panelSettle(D, wires, test.s, test.i);
  test.s = r.s; test.error = r.error;
  if (!test.s.T) { test.i.done = false; test.t = 0; }
  if (!test.s.FR) test.i.fr = false;
  paintTest();
}
function paintTest() {
  const { s, i } = test;
  q("#board").querySelectorAll(".plug").forEach(g => {
    const n = g.dataset.plug;
    g.classList.toggle("live", n !== "X1" && n !== "X2" ? !!s[n] && !(n === "EOCR" && i.trip) : !!s[n]);
    g.classList.toggle("trip", n === "EOCR" && i.trip);
  });
  q("#board").querySelectorAll(".ext").forEach(g => {
    const n = g.dataset.dev;
    g.classList.toggle("live", n.startsWith("PB") ? i.pb.split("+").includes(n) : n === "water" ? i.water : n.startsWith("LS") ? i[n.toLowerCase()] : !!s[n]);
    if (n === "SS") g.querySelector(".knob").setAttribute("transform", g.querySelector(".knob").getAttribute("transform").replace(/ rotate.*/, "") + ` rotate(${{ M: -45, OFF: 0, A: 45 }[i.ss]})`);
  });
  const btn = (attr, label, on) => `<button type="button" ${attr} class="${on ? "on" : ""}">${label}</button>`;
  q("#testbar").innerHTML = btn('data-act="power"', "MCCB", i.power) + (D.tb.dev.SS ? ["M", "OFF", "A"] : []).map(v => btn(`data-ss="${v}"`, { M: "SS 수동(M)", OFF: "SS 중립", A: "SS 자동(A)" }[v], i.ss === v)).join("")
    + ["PB0", "PB1", "PB2", ...(p.dual ? ["PB1+PB2"] : [])].filter(n => n.includes("+") || has(n)).map(n => btn(`data-pb="${n}"`, n === "PB1+PB2" ? "PB1·PB2 동시" : n, i.pb === n)).join("")
    + (p.ls ? [1, 2].map(n => btn(`data-act="ls${n}"`, `LS${n} 감지`, i[`ls${n}`])).join("") : btn('data-act="water"', "FLS 수위 감지", i.water)) + btn('data-act="trip"', i.trip ? "EOCR 리셋" : "EOCR 동작", i.trip)
    + `<label>t = <select data-delay>${[3, 5, 10].map(n => `<option value="${n}" ${n === test.delay ? "selected" : ""}>${n}초</option>`).join("")}</select></label>`;
  const on = ["X1", "X2", "X3", "T", "FR", "MC1", "MC2"].filter(n => s[n]);
  say(test.error ? `⚠ ${test.error} — 배선을 확인하세요.` : !i.power ? "MCCB를 투입하세요." : `여자: ${on.join(" ") || "없음"}${s.T ? ` · ${i.done ? "타이머 시간 경과" : `타이머 ${(test.t / 10).toFixed(1)}/${test.delay}초`}` : ""}`);
  beep(!!s.BZ);
  const key = JSON.stringify([s, i, test.error]);
  if (key !== refKey) { refKey = key; paintRef(linkState(D, wires)); }
  panelGuide.update();
}
let audio = null;
function beep(on) {
  if (!audio) {
    if (!on || !window.AudioContext) return;
    const ctx = new AudioContext(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "square"; osc.frequency.value = 640; gain.gain.value = 0; osc.connect(gain); gain.connect(ctx.destination); osc.start();
    audio = { ctx, gain };
  }
  audio.ctx.resume();
  audio.gain.gain.value = on ? .08 : 0;
}
function setTesting(on) {
  test = on ? { s: {}, i: { ...START, power: false }, t: 0, delay: 3 } : null;
  selected = null;
  q("").classList.toggle("testing", on);
  q("#test").classList.toggle("on", on);
  q("#test").textContent = on ? "■ 시험 종료" : "▶ 동작시험";
  q("#board").setAttribute("viewBox", on ? `30 -330 1940 ${p.ls ? 2860 : 2660}` : "30 0 1940 1800");
  beep(false);
  refKey = "";
  if (on) {
    panelGuide = makeGuide(q("#testguide"), () => test, testStep, () => { Object.assign(test, { s: {}, i: { ...START, power: false }, t: 0 }); testStep({}); });
    testStep({});
    q("aside").scrollTop = 0;
    return;
  }
  paintRef(linkState(D, wires));
  say("단자 두 곳을 차례로 누르면 전선이 연결됩니다. 한 단자에는 2가닥까지.");
}
let tick = 0;
setInterval(() => {
  if (!test) return;
  if (document.querySelector("#t-panel").hidden) return beep(false);
  if (document.activeElement?.matches("[data-delay]")) return;
  tick++;
  panelGuide.update();
  if (test.s.T && !test.i.done) { test.t++; testStep({ done: test.t >= test.delay * 10 }); }
  if (test.s.FR && tick % 6 === 0) testStep({ fr: !test.i.fr });
}, 100);

/* ── 채점 ── */
function showGrade() {
  const g = gradePanel(D, wires), st = linkState(D, wires);
  const list = a => a.length ? `<ul>${a.slice(0, 12).map(x => `<li>${nice(x)}</li>`).join("")}${a.length > 12 ? `<li>… 외 ${a.length - 12}건</li>` : ""}</ul>` : "";
  let html = g.ok ? `<h3 class="ok">✅ 합격 — 주회로가 정확하고 모든 조작에서 동작사항대로 동작합니다.</h3>` : `<h3 class="bad">❌ 불합격</h3>`;
  if (g.faults.length) html += `<b>주회로·접지·전극 배선 오류 ${g.faults.length}건</b>${list(g.faults)}`;
  if (!g.act.ok) html += `<b>동작 오류</b><ul><li>${g.act.reason.replaceAll("작성 회로", "내 배선")}</li>${g.act.path.length ? `<li>확인 조작 순서: ${g.act.path.join(" → ")}</li>` : ""}</ul>`;
  html += `<b>핀 번호 도면 기준: 연결 ${st.done} / ${st.total}, 도면과 다른 전선 ${st.wrong.length}개</b>`;
  if (!g.ok) html += `<details><summary>덜 이어진 곳 ${st.missing.length}군데 보기</summary>${list(st.missing)}</details>`;
  else if (st.wrong.length || st.missing.length) html += `<p>도면의 핀 번호와 다른 접점을 썼지만 동작은 같습니다.</p>`;
  q("#report").innerHTML = html + `<button type="button" id="closeReport">닫기</button>`;
  q("#report").hidden = false;
}

/* ── 화면 ── */
function pick(id) { selected = id; q("#pins").querySelectorAll(".pin").forEach(n => n.classList.toggle("sel", n.dataset.pin === id)); }
function onPin(id) {
  if (!selected) { pick(id); return say(`${nice(id)} 선택 — 연결할 단자를 누르세요.`); }
  if (selected === id) { pick(null); return say(""); }
  const count = x => wires.filter(w => w[0] === x || w[1] === x).length;
  if (wires.some(w => w.includes(id) && w.includes(selected))) say("이미 연결되어 있습니다.");
  else if (count(id) >= 2 || count(selected) >= 2) say("⚠ 한 단자에는 전선을 2가닥까지만 연결할 수 있습니다.");
  else { wires.push([selected, id, color]); say(nice(`${selected} ↔ ${id} 연결`)); redraw(); }
  pick(null);
}
const armed = {};
function confirmTwice(id, text, run) { // 지우기처럼 되돌리기 어려운 동작은 두 번 눌러야 실행
  if (armed[id] > Date.now()) { armed[id] = 0; return run(); }
  armed[id] = Date.now() + 3000; say(`${text} 하려면 3초 안에 한 번 더 누르세요.`);
}

function build() {
  D = design(p, choice, tbMap); PINS = {}; selected = null;
  q("#board").innerHTML = drawBase() + '<g id="wires"></g><g id="devices"></g><g id="plugs"></g><g id="pins"></g>';
  q("#devices").innerHTML = drawDevices();
  q("#plugs").innerHTML = drawPlugs();
  q("#pins").innerHTML = Object.entries(PINS).map(([id, v]) => `<g class="pin" data-pin="${id}"><circle cx="${v.x}" cy="${v.y}" r="${v.r}"/><title>${nice(id)}</title></g>`).join("");
}
/* 지금 칸 → 새 칸(moved)을 반영한다. 연결해 둔 전선도 함께 옮겨 간다. */
function moveTerminals(next) {
  const ids = ["TB5", "TB6"].flatMap(head => Array.from({ length: 20 }, (_, i) => `${head}:${i + 1}`));
  const moved = new Map(ids.map(id => [tbMap[id] || id, next[id] || id]));
  const mv = pin => pin.replace(/^(TB\d:\d+)([ab])$/, (_, id, side) => moved.get(id) + side);
  wires = wires.map(([a, b, c]) => [mv(a), mv(b), c]);
  tbMap = next;
  localStorage.setItem(tbKey(), JSON.stringify(tbMap));
  build();
  redraw();
}
function onSwap(pinId) {
  const id = pinKey(pinId);
  if (!/^TB/.test(id)) return say("단자대(TB5·TB6)의 단자를 누르세요.");
  if (fixedTerm(p, id)) return say(`${pinText(id)} 단자는 전원·전동기·전극용이라 자리를 바꿀 수 없습니다.`);
  if (!selected) { pick(pinId); return say(`${pinText(id)} 선택 — 맞바꿀 단자를 누르세요.`); }
  const first = pinKey(selected);
  pick(null);
  if (first === id) return say("");
  const holder = now => ["TB5", "TB6"].flatMap(head => Array.from({ length: 20 }, (_, i) => `${head}:${i + 1}`)).find(d => (tbMap[d] || d) === now);
  moveTerminals({ ...tbMap, [holder(first)]: id, [holder(id)]: first });
  say(`${pinText(first)} ↔ ${pinText(id)} 단자를 맞바꿨습니다. 전선과 회로도 번호도 함께 옮겼습니다.`);
}

/* 단자 이름 수정 창 */
const nameBox = document.createElement("dialog");
nameBox.id = "tbnamebox";
document.head.insertAdjacentHTML("beforeend", `<style>
#tbnamebox { width: min(820px, 94vw); max-height: 90vh; padding: 16px; border: 0; border-radius: 14px; background: #fff; color: #0f172a; }
#tbnamebox::backdrop { background: rgba(2,6,23,.75); }
#tbnamebox h2 { margin: 0 0 4px; font-size: 20px; } #tbnamebox p { margin: 0 0 8px; font-size: 13px; }
#tbnamebox fieldset { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 6px; margin: 0 0 8px; padding: 8px; border: 1px solid #cbd5e1; border-radius: 8px; }
#tbnamebox legend { font-weight: 900; font-size: 13px; }
#tbnamebox label { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 800; color: #64748b; }
#tbnamebox input { width: 100%; min-width: 0; padding: 6px 4px; border: 2px solid #cbd5e1; border-radius: 6px; font-size: 14px; font-weight: 800; text-align: center; color: #0f172a; background: #fff; }
#tbnamebox footer { display: flex; justify-content: center; gap: 10px; }
#tbnamebox button { padding: 9px 18px; border: 0; border-radius: 8px; background: #2563eb; color: #fff; font-weight: 800; cursor: pointer; }
</style>`);
document.body.appendChild(nameBox);
q("#swapreset").insertAdjacentHTML("afterend", '<button type="button" id="tbnames">🏷 단자 이름 수정</button>');
function editNames() {
  const rows = ["TB5", "TB6"].map(head => `<fieldset><legend>${head}</legend>${D.tb[head].map((_, i) => {
    const orig = originOf(`${head}:${i + 1}`), label = D.tb[head][i] ?? "";
    return `<label>${i + 1}<input maxlength="8" data-orig="${orig}" data-default="${safe(label)}" placeholder="${safe(label)}" value="${safe(tbNames[orig] ?? label)}"></label>`;
  }).join("")}</fieldset>`).join("");
  nameBox.innerHTML = `<form method="dialog"><h2>단자 이름 수정</h2><p>칸마다 원하는 이름을 적으세요. 이름은 화면 표시만 바뀌고 배선·채점은 그대로입니다.</p>${rows}
    <footer><button value="save">저장</button><button value="reset">처음 이름으로</button><button value="cancel">취소</button></footer></form>`;
  nameBox.returnValue = "";
  nameBox.showModal();
}
nameBox.addEventListener("close", () => {
  const act = nameBox.returnValue;
  if (act !== "save" && act !== "reset") return;
  tbNames = {};
  if (act === "save") nameBox.querySelectorAll("[data-orig]").forEach(el => { if (el.value.trim() !== el.dataset.default) tbNames[el.dataset.orig] = el.value.trim(); });
  localStorage.setItem(nameKey(), JSON.stringify(tbNames));
  build();
  redraw();
  say(act === "save" ? "단자 이름을 저장했습니다." : "단자 이름을 처음 값으로 되돌렸습니다.");
});

window.loadPanel = () => {
  try { tbNames = JSON.parse(localStorage.getItem(nameKey())) || {}; } catch (e) { tbNames = {}; }
  try { choice = JSON.parse(localStorage.getItem(choiceKey())) || {}; } catch (e) { choice = {}; }
  try { tbMap = JSON.parse(localStorage.getItem(tbKey())) || {}; } catch (e) { tbMap = {}; }
  reveal = false; erasing = false; swapping = false; zoom = 0; test = null;
  try { wires = JSON.parse(localStorage.getItem(store())) || []; } catch (e) { wires = []; }
  build();
  q("#board").style.width = "";
  wires = wires.filter(([a, b]) => PINS[a] && PINS[b]);
  q("#erase").classList.remove("on");
  q("#swap").classList.remove("on");
  q("#report").hidden = true;
  setTesting(false);
};
window.openPanel = () => redraw();

const root = document.querySelector("#t-panel");
root.addEventListener("click", e => {
  const t = e.target, b = t.closest("button");
  if (test) {
    const ext = t.closest(".ext");
    if (ext?.dataset.dev === "SS") return testStep({ ss: test.i.ss === "M" ? "OFF" : test.i.ss === "OFF" ? "A" : "M" });
    if (ext?.dataset.dev === "water") return testStep({ water: !test.i.water });
    if (ext?.dataset.dev.startsWith("LS")) { const k = ext.dataset.dev.toLowerCase(); return testStep({ [k]: !test.i[k] }); }
    if (b?.dataset.ss) return testStep({ ss: b.dataset.ss });
    if (b?.dataset.act) return testStep({ [b.dataset.act]: !test.i[b.dataset.act] });
  } else {
    const contact = t.closest("[data-contact]");
    if (contact) return repin(+contact.dataset.contact);
    const pin = t.closest("[data-pin]"), wire = t.closest("[data-wire]");
    if (pin) return swapping ? onSwap(pin.dataset.pin) : onPin(pin.dataset.pin);
    if (wire) { if (!erasing) return say("전선을 지우려면 [✂ 선 삭제]를 켜고 누르세요."); wires.splice(+wire.dataset.wire, 1); return redraw(); }
  }
  if (!b) return;
  if (b.dataset.color) { color = b.dataset.color; root.querySelectorAll("[data-color]").forEach(x => x.classList.toggle("on", x === b)); }
  else if (b.id === "swap" && !test) { swapping = !swapping; b.classList.toggle("on", swapping); erasing = false; q("#erase").classList.remove("on"); pick(null); say(swapping ? "맞바꿀 단자 두 곳을 차례로 누르세요." : ""); }
  else if (b.id === "tbnames" && !test) { pick(null); editNames(); }
  else if (b.id === "swapreset" && !test) { pick(null); moveTerminals({}); say("단자 자리를 처음 값으로 되돌렸습니다."); }
  else if (b.id === "erase") { swapping = false; q("#swap").classList.remove("on"); erasing = !erasing; b.classList.toggle("on", erasing); pick(null); say(erasing ? "지울 전선을 누르세요." : ""); }
  else if (b.id === "undow" && !test) { wires.pop(); redraw(); }
  else if (b.id === "clearw" && !test) confirmTwice("clear", "배선을 모두 지우", () => { wires = []; redraw(); say("배선을 모두 지웠습니다."); });
  else if (b.id === "load" && !test) confirmTwice("load", "지금 배선을 정답 배선으로 바꾸", () => { wires = D.answer.map(([x, y]) => [x, y, "AUTO"]); redraw(); say(`정답 배선 ${wires.length}가닥을 불러왔습니다.`); });
  else if (b.id === "mainwire" && !test) {
    // 주회로·접지(퓨즈 1차측까지)만. 단자대는 정답 배선처럼 제어판 안쪽 나사를 쓴다
    const screw = id => id.startsWith("TB5") ? id + "b" : id.startsWith("TB6") ? id + "a" : id;
    const list = D.main.filter(([c]) => c !== "CTRL").flatMap(([, ...ids]) => ids.slice(1).map((id, i) => [screw(ids[i]), screw(id)]));
    mainWire.start(b, mainWire.pending(list, wires, pinKey), ([x, y]) => { wires.push([x, y, "AUTO"]); redraw(); }, say);
  }
  else if (b.id === "gradew") showGrade();
  else if (b.id === "test") setTesting(!test);
  else if (b.id === "pinreset" && !test) { choice = {}; applyPins(); say("핀 번호를 기본값으로 되돌렸습니다."); }
  else if (b.id === "fitref") { const fit = q("#refsvg").classList.toggle("fit"); b.textContent = fit ? "회로도 크게 보기" : "회로도 한눈에 보기"; }
  else if (b.id === "reveal") { reveal = !reveal; redraw(); }
  else if (b.id === "closeReport") q("#report").hidden = true;
  else if (b.id === "zoomIn" || b.id === "zoomOut" || b.id === "zoomFit") {
    zoom = b.id === "zoomFit" ? 0 : Math.max(0, Math.min(4, zoom + (b.id === "zoomIn" ? 1 : -1)));
    q("#board").classList.toggle("zoomed", zoom > 0);
    q("#board").style.width = zoom ? `${100 + zoom * 60}%` : "";
  }
});
/* 푸시버튼은 누르는 동안만 */
root.addEventListener("pointerdown", e => {
  if (!test) return;
  const b = e.target.closest("[data-pb]"), ext = e.target.closest(".ext.pb");
  const name = b?.dataset.pb || ext?.dataset.dev;
  if (name) { e.preventDefault(); testStep({ pb: name }); }
});
["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => { if (test?.i.pb) testStep({ pb: "" }); }));
root.addEventListener("change", e => { if (test && e.target.matches("[data-delay]")) { test.delay = +e.target.value; test.t = 0; e.target.blur(); testStep({ done: false }); } });
})();
