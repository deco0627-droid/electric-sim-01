/* 제어판(500×450): 기구 배치, 단자 좌표, 배선, 동작시험 때 나타나는 계전기·외부 기구 */
const BOARD = { w: 2000, h: 1800 };
const PINS = {};      // "MC1:6" → {x, y, lane}
// 가로 통로 y. A·B는 PLC(세로 364~936) 바깥에 둬야 단자 위로 전선이 지나가지 않는다
const LANES = { A: 335, B: 965, C: 1398 };
const EDGE = { L: 124, R: 1876 };
function justify(widths) {
  const gap = (EDGE.R - EDGE.L - widths.reduce((a, b) => a + b, 0)) / (widths.length - 1);
  let x = EDGE.L;
  return widths.map(w => { const c = x + w / 2; x += w + gap; return { c }; });
}
const LAYOUT = { a: ["EOCR", "F1", "F2", "PLC"], b: Y23 ? ["MC1", "MC2", "FR", "T1", "X1", "X2"] : ["X1", "X2", "T1", "T2", "MC1", "MC2"] };
const isFuse = n => /^F\d/.test(n), is8 = n => /^([TX]\d|FR)/.test(n);
const widthOf = n => n === "PLC" ? 690 : isFuse(n) ? 110 : is8(n) ? 200 : 248;
const CX = {};
[LAYOUT.a, LAYOUT.b].forEach(row => justify(row.map(widthOf)).forEach((place, i) => { CX[row[i]] = place.c; }));
const SIDES = [70, 1930];

const num = (x, y, t, size = 20, fill = "#fff") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}">${t}</text>`;
const tag = (x, y, t) => `<rect x="${x - 46}" y="${y - 22}" width="92" height="40" rx="5" fill="#fef3c7" stroke="#a8a29e" stroke-width="2"/>${num(x, y + 8, t, 28, "#111827")}`;
const screw = (x, y, r = 14) => { const s = 2 * r + 7; return `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="31 535 43 43"><image href="assets/master/socket14.jpg" width="338" height="614"/></svg>`; };
const clip = (id, w, h, d) => `<clipPath id="${id}" clipPathUnits="objectBoundingBox"><path clip-rule="evenodd" transform="scale(${1 / w} ${1 / h})" d="${d}"/></clipPath>`;
const CLIPS = () => clip("cut-plc", 986, 814, "M2 70H52V40L60 22L75 14H100L115 22L122 40V68H938L940 50H984L985 300L986 312V572L984 574V812H2V572L1 570V314L2 312ZM68 40a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z");
function addPin(id, x, y, lane, r = 16) { PINS[id] = { x, y, lane, r }; }

function socket12(name, cx, cy) {
  const x = cx - 124, y = cy - 165;
  let s = `<rect x="${x}" y="${y}" width="248" height="330" rx="14" fill="url(#bakelite)" filter="url(#drop)"/>
    <rect x="${x + 16}" y="${y + 82}" width="216" height="166" rx="10" fill="#18181b" stroke="#52525b" stroke-width="2"/>
    <circle cx="${cx}" cy="${cy}" r="62" fill="#27272a" stroke="#52525b" stroke-width="3"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i + .5) * Math.PI / 6; return `<circle cx="${cx + 46 * Math.cos(a)}" cy="${cy + 46 * Math.sin(a)}" r="6" fill="#000"/>`; }).join("")}
    <circle cx="${cx}" cy="${cy}" r="18" fill="#09090b"/>`;
  for (let i = 0; i < 6; i++) {
    const px = x + 31.5 + 37 * i;
    s += screw(px, y + 30, 13) + screw(px, y + 300, 13) + num(px, y + 68, i + 1) + num(px, y + 274, i + 7);
    addPin(`${name}:${i + 1}`, px, y + 30, "top");
    addPin(`${name}:${i + 7}`, px, y + 300, "bottom");
  }
  return s + tag(cx, cy + 4, name);
}
function socket8(name, cx, cy) {
  const k = 200 / 246, x = cx - 100, y = cy - 145;
  [[34, [6, 5, 4, 3]], [298, [7, 8, 1, 2]]].forEach(([py, nums], r) => nums.forEach((n, i) =>
    addPin(`${name}:${n}`, x + ([37, 83, 129, 175][i] + 12) * k, y + (py + 4) * k, r ? "bottom" : "top", 17)));
  return `<image href="assets/socket_rail_8p_round.svg?v=2" x="${x}" y="${y}" width="200" height="${356 * k}" filter="url(#drop)"/>` +
    [1, 2, 3, 4, 5, 6, 7, 8].map(n => screw(PINS[`${name}:${n}`].x, PINS[`${name}:${n}`].y, 13)).join("") + tag(cx, cy, name);
}
// 14핀 소켓: 사진 위에 단자 좌표를 맞춘다(사진 안의 위치 비율).
const S14 = [[91, [["8", 465], ["7", 612], ["6", 765], ["5", 912]]], [134, [["4", 465], ["3", 612], ["2", 765], ["1", 912]]],
  [1165, [["14", 465], ["13", 912]]], [1325, [["12", 465], ["11", 612], ["10", 765], ["9", 912]]]];
function fuse(name, cx, cy) {
  let s = `<rect x="${cx - 55}" y="${cy - 120}" width="110" height="240" rx="10" fill="url(#bakelite)" filter="url(#drop)"/>`;
  [-25, 25].forEach((dx, i) => {
    const x = cx + dx;
    s += `<rect x="${x - 19}" y="${cy - 62}" width="38" height="124" rx="9" fill="#e5e7eb" stroke="#71717a" stroke-width="2"/><rect x="${x - 7}" y="${cy - 48}" width="14" height="96" rx="7" fill="url(#steel)"/>` +
      screw(x, cy - 92, 14) + screw(x, cy + 92, 14);
    addPin(`${name}:${i * 2 + 1}`, x, cy - 92, "top");
    addPin(`${name}:${i * 2 + 2}`, x, cy + 92, "bottom");
  });
  return s + tag(cx, cy + 4, name);
}
// PLC: 제공 사진 위에 나사 좌표를 맞춘다.
const PLC_ROWS = [
  [235, [375, 500, 625, 750, 875, 1000, 1122, 1247, 1372, 1497, 1622, 1747], ["RX", "TX", "SG", "P01", "P03", "P05", "P07", "P09", "P0B", "P0D", "P0F", "24G"]],
  [380, [437, 562, 687, 813, 938, 1063, 1188, 1313, 1438, 1563, 1685, 1810], ["485+", "485-", "P00", "P02", "P04", "P06", "P08", "P0A", "P0C", "P0E", "COM0", "24V"]],
  [1350, [380, 505, 630, 755, 880, 1005, 1130, 1258, 1385, 1510, 1635, 1760], ["L", "N", "P20", "P22", "OUT-COM0", "P25", "P27", "P28", "P2A", "COM2", "P2D", "P2F"]],
  [1475, [440, 565, 690, 818, 943, 1070, 1195, 1320, 1447, 1575, 1700, 1825], ["PE", "NC", "P21", "P23", "P24", "P26", "COM1", "P29", "P2B", "P2C", "P2E", "COM3"]]
];
function plc(cx, cy) {
  const w = 692, h = w * 814 / 986, x = cx - w / 2, y = cy - h / 2;
  PLC_ROWS.forEach(([Y, xs, names], r) => names.forEach((n, i) =>
    addPin(`PLC:${n}`, x + (xs[i] * 1.0416 - 158) / 1972 * w, y + (Y * 1.0416 - 31) / 1628 * h, r < 2 ? "top" : "bottom", 17)));
  return `<g filter="url(#drop)"><image href="assets/master/plc.jpg" x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#cut-plc)"/></g>
    <circle id="plc-pwr" cx="${x + 249.5 / 986 * w}" cy="${y + 447 / 814 * h}" r="7" fill="transparent"/>`;
}
/* 단자대: 10P 사진의 칸을 잘라 20P를 만든다. 20P 하나가 판 폭을 채우도록 칸을 넓게 그린다. */
const POLE = 77;
function tbSlice(x, y, sx, sw, h) {
  const k = POLE / 53.5;
  const from = Math.max(sx, 5), to = Math.min(sx + sw, 665); // 사진 둘레의 흰 여백은 뺀다
  return `<svg x="${x + (from - sx) * k}" y="${y + 8 * k}" width="${(to - from) * k}" height="${h * 187 / 207}" viewBox="${from} 8 ${to - from} 187" preserveAspectRatio="none"><image href="assets/rail/tb10.jpg" width="669" height="207"/></svg>`;
}
function strip(id, x, cy) {
  const labels = TB_STRIPS[id].labels, n = labels.length, k = POLE / 53.5, h = 207 * k, y = cy - h / 2, cap = 70 * k;
  let s = `<g data-strip="${id}">` + tbSlice(x, y, 0, 70, h);
  for (let done = 0; done < n; done += 10) s += tbSlice(x + cap + done * POLE, y, 70, 53.5 * Math.min(10, n - done), h);
  s += tbSlice(x + cap + n * POLE, y, 599, 70, h);
  s += num(x + cap + (id === "TB4" && !Y23 ? 8.5 : 9.5) * POLE, y - 12, TB_STRIPS[id].name, 26, "#111827");
  labels.forEach((label, i) => {
    const px = x + cap + (i + .5) * POLE, top = y + 50 * k, bottom = y + 158 * k;
    addPin(`${id}:${i + 1}a`, px, top, "tb", 15);
    addPin(`${id}:${i + 1}b`, px, bottom, "tb", 15);
    const size = label.length > 6 ? 14 : label.length > 4 ? 18 : 23;
    s += num(px, cy - 1, label.replace(/&/g, "&amp;").replace(/</g, "&lt;"), size, "#111827") + num(px, cy + 20, i + 1, 17, "#64748b");
  });
  return { art: s + "</g>", end: x + 2 * cap + n * POLE };
}
const STRIP_AT = {};
const stripWidth = id => TB_STRIPS[id].labels.length * POLE + 140 * POLE / 53.5;
function drawBoard() {
  let art = `<defs>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7a95f"/><stop offset=".5" stop-color="#c3924a"/><stop offset="1" stop-color="#b3823d"/></linearGradient>
    <pattern id="grain" width="400" height="46" patternUnits="userSpaceOnUse"><path d="M0 12 Q100 2 200 14 T400 12 M0 34 Q120 44 240 30 T400 34" fill="none" stroke="#7c4a14" stroke-opacity=".2" stroke-width="2"/></pattern>
    <linearGradient id="bakelite" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b4b52"/><stop offset=".4" stop-color="#27272a"/><stop offset="1" stop-color="#111113"/></linearGradient>
    <radialGradient id="steel" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></radialGradient>
    <filter id="drop" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-opacity=".45"/></filter>${CLIPS()}</defs>
    <rect x="30" width="1940" height="1800" rx="20" fill="url(#wood)" stroke="#7c4a14" stroke-width="8"/><rect x="30" width="1940" height="1800" rx="20" fill="url(#grain)"/>`;
  [["TB4", 205], ["TB5", 1610]].forEach(([id, cy]) => { STRIP_AT[id] = [1000 - stripWidth(id) / 2, cy]; art += strip(id, ...STRIP_AT[id]).art; });
  const make = (n, cy) => n === "PLC" ? plc(CX[n], cy) : isFuse(n) ? fuse(n, CX[n], cy) : is8(n) ? socket8(n, CX[n], cy) : socket12(n, CX[n], cy);
  LAYOUT.a.forEach(n => { art += make(n, 650); });
  LAYOUT.b.forEach(n => { art += make(n, 1180); });
  return art;
}
// 전선 경로: 단자 → 가까운 가로 통로 → (다른 통로면 세로 통로를 거쳐) → 단자
function routeWire(a, b, n) {
  const A = PINS[a], B = PINS[b], j = (n % 13 - 6) * 4;
  const lane = p => {
    if (p.lane === "tb") return p.y < 900 ? LANES.A : LANES.C;
    if (p.y < 900) return p.lane === "top" ? LANES.A : LANES.B;
    return p.lane === "top" ? LANES.B : LANES.C;
  };
  const la = lane(A) + j, lb = lane(B) + j;
  const pts = [[A.x, A.y], [A.x, la]];
  if (Math.abs(la - lb) > 1) {
    const length = x => Math.abs(A.x - x) + Math.abs(B.x - x);
    const side = (length(SIDES[0]) <= length(SIDES[1]) ? SIDES[0] : SIDES[1]) + j;
    pts.push([side, la], [side, lb]);
  }
  pts.push([B.x, lb], [B.x, B.y]);
  return "M" + pts.map(p => p.map(v => v.toFixed(1)).join(" ")).join(" L");
}
const WIRE_COLORS = { L1: "#7c3f0c", L2: "#0b0b0b", L3: "#9ca3af", PE: "#16a34a", CTRL: "#facc15" };
/* ── 동작시험: 소켓에 계전기 장착 + 컨트롤 박스의 외부 기구 ── */
const PLUGS = [
  ["EOCR", "assets/relays/eocr.svg", CX.EOCR, 650, 176, 224],
  ...["X1", "X2"].map(x => [x, "assets/relays/relay.svg", CX[x], 1180, 150, 188]),
  ...TIMERS.map(t => [t, "assets/relays/timer.svg", CX[t], 1180, 150, 188]),
  ...FLICKERS.map(f => [f, "assets/relays/flicker.svg", CX[f], 1180, 150, 188]),
  ...["MC1", "MC2"].map(m => [m, "assets/relays/mc.svg", CX[m], 1180, 176, 224])
];
function drawPlugs() {
  return PLUGS.map(([name, file, cx, cy, w, h], i) => `<g class="plug" data-plug="${name}" style="--from:${i % 2 ? 420 : -420}px">
    <rect class="plug-ring" x="${cx - w / 2 - 6}" y="${cy - h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="12"/>
    <image href="${file}" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}"/>${tag(cx, cy + h / 2 - 8, name)}</g>`).join("");
}
// [이름, 종류, x, y, 연결 단자대 칸, 색, 크기]. 위는 TB4, 아래는 TB5에 물린다
const DEVICES = Y23 ? [
  ...["PL_A", "PL_B", "PL_C"].map((n, i) => [n, "lamp", 190 + i * 142, -170, (i === 2 ? ["TB4:3", "TB4:4"] : [`TB4:${i + 1}`]).map(T), "#f8fafc", .85]),
  ...[["SS_A", "ss", ["TB4:11"], ""], ["PB_C", "pb", ["TB4:12", "TB4:13"], "#2563eb"], ["PB_A", "pb", ["TB4:14"], "#2563eb"], ["PB_B", "pb", ["TB4:15", "TB4:16"], "#2563eb"]]
    .map(([n, type, poles, color], i) => [n, type, 1030 + i * 150, -170, poles.map(T), color, .85]),
  ...[["BZ", "bz", ["TB5:1"], "", 130], ["RL1", "lamp", ["TB5:2"], "#ef4444", 300], ["RL2", "lamp", ["TB5:3", "TB5:4"], "#ef4444", 470],
    ["PB0", "pb", ["TB5:16", "TB5:17"], "#dc2626", 1540], ["PB1", "pb", ["TB5:18"], "#16a34a", 1710]]
    .map(([n, type, poles, color, x]) => [n, type, x, 1960, poles.map(T), color])
] : [
  ...[["PB_A", "pb", ["TB4:1"], "#2563eb"], ["PB_B", "pb", ["TB4:2"], "#2563eb"], ["PB_C", "pb", ["TB4:3", "TB4:4"], "#2563eb"],
    ["SS_A", "ss", ["TB4:5"], ""], ["SS_B", "ss", ["TB4:6"], ""], ["SS_C", "ss", ["TB4:7", "TB4:8"], ""]]
    .map(([n, type, poles, color], i) => [n, type, 120 + i * 142, -170, poles.map(T), color, .85]),
  ...["PL_A", "PL_B", "PL_C", "PL_D", "PL_E"].map((n, i) => [n, "lamp", 1300 + i * 142, -170, (i === 4 ? ["TB4:19", "TB4:20"] : [`TB4:${15 + i}`]).map(T), "#f8fafc", .85]),
  ...[["PB0", "pb", ["TB5:1", "TB5:2"], "#dc2626", 130], ["PB1", "pb", ["TB5:3"], "#16a34a", 300], ["PB2", "pb", ["TB5:4"], "#16a34a", 470],
    ["BZ", "bz", ["TB5:16"], "", 1510], ["RL1", "lamp", ["TB5:17"], "#ef4444", 1680], ["RL2", "lamp", ["TB5:18", "TB5:19"], "#ef4444", 1850]]
    .map(([n, type, poles, color, x]) => [n, type, x, 1960, poles.map(T), color])
];
// 외부 기구에서 단자대까지의 전선 (위쪽 기구는 위 나사, 아래쪽 기구는 아래 나사)
function deviceCable(x, y, pole, i, count) {
  const pin = PINS[pole + (y < 0 ? "a" : "b")];
  return `M${x + (i - (count - 1) / 2) * 24} ${y + (y < 0 ? 75 : -80)} C${x} ${(y + pin.y) / 2} ${pin.x} ${(y + pin.y) / 2} ${pin.x} ${pin.y}`;
}
function drawDevices() {
  return DEVICES.map(([name, type, x, y, poles, color, scale = 1]) => {
    let s = `<g class="ext ${type}" data-dev="${name}">`;
    poles.forEach((p, i) => {
      s += `<path class="lead" d="${deviceCable(x, y, p, i, poles.length)}" fill="none" stroke="#94a3b8" stroke-width="7" opacity=".85"/>`;
    });
    // 카탈로그의 컨트롤 박스와 조작기구 사진
    if (scale !== 1) s += `<g transform="translate(${x} ${y}) scale(${scale}) translate(${-x} ${-y})">`;
    if (type === "bz") s += `<circle class="halo" cx="${x}" cy="${y}" r="96" fill="#fde047"/>`;
    s += photoBox(x - 78, y - 78, 156, 156, 30);
    if (type === "pb") s += `<g class="face">${photoPart(color === "#dc2626" ? "pbRed" : "pbGreen", x, y, 52, "", color === "#2563eb" ? "filter:hue-rotate(95deg)" : "")}</g>`;
    const glass = color === "#f8fafc" ? "white" : "red";
    if (type === "lamp") s += photoPart(glass, x, y, 52, "lens") + lampGlow(x, y, 52, glass);
    if (type === "bz") s += photoBuzzer(x, y, 52);
    if (type === "ss") s += photoSelector(x, y, 47) + num(x - 28, y - 55, "OFF", 17, "#111827") + num(x + 28, y - 55, "ON", 17, "#111827");
    return s + num(x, y + (y < 0 ? -92 : 112), name, 32, "#f8fafc") + (scale !== 1 ? "</g>" : "") + `</g>`;
  }).join("") + drawMotorSet();
}
/* 전원 단자대 TB1(4P)과 전동기 M1·M2. 제어판 밖의 기구라 TB4·TB5에서 선이 나간다. */
let MOTOR_VIEW;
function drawMotorSet() {
  const top = id => PINS[id + "a"], low = id => PINS[id + "b"], colors = ["#8b4513", "#0b0b0b", "#9ca3af"];
  const cable = (d, color, feed = "") => `<g class="feed" data-feed="${feed}"><path d="${d}" fill="none" stroke="#e2e8f0" stroke-width="12" stroke-linejoin="round"/><path class="core" d="${d}" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/></g>`;
  const pe = d => cable(d, "#16a34a") + `<path d="${d}" fill="none" stroke="#facc15" stroke-width="7" stroke-dasharray="14 14"/>`;
  // TB1
  const src = (top(pwr(0)).x + top(pwr(3)).x) / 2;
  let wires = "";
  [0, 1, 2, 3].forEach(i => {
    const p = top(pwr(i)), x = src + (i - 1.5) * 40, d = `M${p.x} ${p.y} C${p.x} -20 ${x} -30 ${x} -150`;
    wires += i < 3 ? cable(d, colors[i], "src") : pe(d);
  });
  const source = `<g class="ext source" data-dev="power"><rect x="${src - 96}" y="-228" width="192" height="80" rx="10" fill="#1e293b" stroke="#94a3b8" stroke-width="4"/>
    ${["L1", "L2", "L3", "PE"].map((n, i) => screw(src + (i - 1.5) * 40, -164, 12) + num(src + (i - 1.5) * 40, -192, n, 20)).join("")}${num(src, -244, "TB1 전원", 30, "#f8fafc")}</g>`;
  // 전동기
  const motor = (no, first, x) => {
    const y = 2230, k = 200 / 210, fx = x - 140 + (280 - 260 * k) / 2 + 72 * k, fy = y - 100 + 96 * k;
    let lines = "";
    colors.forEach((color, i) => {
      const p = low(`TB5:${first + i}`), ux = x + (i - 1) * 46;
      lines += cable(`M${p.x} ${p.y} V1790 L${ux} 1860 V${y - 55}`, color, `m${no}`);
    });
    const g = low(`TB5:${first + 3}`);
    lines += pe(`M${g.x} ${g.y} V1800 L${x + 120} 1870 V${y - 40} H${x + 90}`);
    const blade = a => `<path d="M0 0C8 -14 18 -26 28 -22C24 -12 14 -3 0 0Z" transform="rotate(${a})" fill="#e2e8f0" stroke="#475569"/>`;
    return `<g class="ext motor" data-dev="M${no}">${lines}<image href="assets/motor.svg" x="${x - 140}" y="${y - 100}" width="280" height="200"/>
      <g class="spin" transform="translate(${fx} ${fy}) scale(${k})"><circle r="39" fill="#1e293b"/><g class="blades">${[0, 1, 2, 3, 4, 5, 6].map(i => blade(i * 360 / 7)).join("")}<circle r="31" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="40 57"/></g><circle r="7" fill="#f8fafc" stroke="#475569"/></g>
      ${num(x, y + 138, `전동기 M${no}`, 30, "#f8fafc")}<text class="motor-state" x="${x}" y="${y + 176}" text-anchor="middle" font-size="28" font-weight="900" fill="#fde047">정지</text></g>`;
  };
  const m1 = low("TB5:7").x - 70, m2 = low("TB5:12").x + 70;
  MOTOR_VIEW = [m1 - 190, 1540, m2 - m1 + 380, 900];
  return `<g class="ext source">${wires}</g>${source}${motor(1, 6, m1)}${motor(2, 11, m2)}`;
}
