/* 제어판: 기구 배치(mm×4), 단자 좌표, 배선, 동작시험 때 나타나는 계전기·외부 기구 */
const BOARD = { w: 2000, h: 1800 };
const SVG_NS = "http://www.w3.org/2000/svg";
const PINS = {};      // "MC1:6" → {x, y, lane}
const LANES = { A: 335, B: 965, C: 1430 };
// 네 줄(상·하 단자대, 기구 두 줄)의 좌우 끝을 같은 선에 맞추고, 줄 안의 빈칸은 똑같이 나눈다.
const EDGE = { L: 124, R: 1876 };
function justify(widths) {
  const gap = (EDGE.R - EDGE.L - widths.reduce((a, b) => a + b, 0)) / (widths.length - 1);
  let x = EDGE.L;
  return widths.map(w => { const c = x + w / 2; x += w + gap; return { c, gap, left: x - w - gap, right: x - gap }; });
}
const LAYOUT = {
  1: { a: ["EOCR", "F1", "F2", "T1", "T2", "PLC"], b: ["MC1", "MC2", "MC3", "MC4", "K1", "K2", "K3", "K4"], top: ["TB4A", "TB4", "TB4S"] },
  2: { a: ["T1", "T2", "F1", "F2", "EOCR", "PLC"], b: ["K1", "K2", "K3", "K4", "MC1", "MC2", "MC3", "MC4"], top: ["TB4", "TB4A", "TB4S"] },
  3: { a: ["EOCR", "F1", "F2", "T1", "T2", "PLC"], b: ["K1", "K2", "K3", "K4", "MC1", "MC2", "MC3", "MC4"], top: ["TB4", "TB4A", "TB4S"] }
}[TASK];
const widthOf = n => n === "PLC" ? 690 : n[0] === "F" ? 110 : n[0] === "T" ? 180 : n[0] === "K" ? 136 : 248;
const CX = {};   // 기구 가운데 x
[LAYOUT.a, LAYOUT.b].forEach(row => justify(row.map(widthOf)).forEach((place, i) => { CX[row[i]] = place.c; }));
// 줄을 건너가는 전선은 기구와 기구 사이를 지나지 않고 판의 좌우 가장자리로만 돌아간다.
const SIDES = [70, 1930];

const num = (x, y, t, size = 20, fill = "#fff") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${fill}">${t}</text>`;
const tag = (x, y, t) => `<rect x="${x - 46}" y="${y - 22}" width="92" height="40" rx="5" fill="#fef3c7" stroke="#a8a29e" stroke-width="2"/>${num(x, y + 8, t, 28, "#111827")}`;
// 단자 나사: 14핀 소켓 실물 사진의 나사를 잘라 모든 기구에 똑같이 쓴다.
const screw = (x, y, r = 14) => { const s = 2 * r + 7; return `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="31 535 43 43"><image href="assets/master/socket14.jpg" width="338" height="614"/></svg>`; };
/* 사진의 흰 배경을 기구 외곽선으로 잘라낸다. */
const clip = (id, w, h, d) => `<clipPath id="${id}" clipPathUnits="objectBoundingBox"><path clip-rule="evenodd" transform="scale(${1 / w} ${1 / h})" d="${d}"/></clipPath>`;
const CLIPS = () => clip("cut-s14", 338, 614, "M3 10H335L336 284L334 289L300 291L294 299V311L300 316L334 320L336 345V600L334 612H6L4 528L1 468V346L5 322L38 316L46 307V298L38 292L5 287L1 280L0 114L3 102Z") +
  clip("cut-plc", 986, 814, "M2 70H52V40L60 22L75 14H100L115 22L122 40V68H938L940 50H984L985 300L986 312V572L984 574V812H2V572L1 570V314L2 312ZM68 40a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z") +
  clip("cut-r14", 360, 495, "M34 40H337Q359 40 359 62V461Q359 483 337 483H34Q12 483 12 461V62Q12 40 34 40Z");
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
function socket14(name, cx, cy) {
  const w = 136, h = w * 614 / 338, x = cx - w / 2, y = cy - h / 2;
  let s = `<g filter="url(#drop)"><image href="assets/master/socket14.jpg" x="${x}" y="${y}" width="${w}" height="${h}" clip-path="url(#cut-s14)"/></g>`;
  S14.forEach(([row, list], r) => list.forEach(([n, col]) => {
    const Y = [355, 530, 1165, 1325][r];
    const px = x + (col * 1.0416 - 380) / 676 * w, py = y + (Y * 1.0416 - 258) / 1229 * h;
    addPin(`${name}:${n}`, px, py, r < 2 ? "top" : "bottom", 14);
    s += `<rect x="${px - 10}" y="${py + (r < 2 ? 11 : -25)}" width="20" height="14" rx="3" fill="#18181b" pointer-events="none"/>${num(px, py + (r < 2 ? 23 : -13), n, 14)}`;
  }));
  return s + tag(cx, cy - 6, name);
}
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
/* 단자대: 10P 사진(tb10.jpg)의 칸을 잘라 4P·20P를 만든다. */
const POLE = 46;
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
  s += num(x + cap + n * POLE / 2, y - 10, TB_STRIPS[id].name, 24, "#111827");
  labels.forEach((label, i) => {
    const px = x + cap + (i + .5) * POLE, top = y + 50 * k, bottom = y + 158 * k;
    addPin(`${id}:${i + 1}a`, px, top, "tb", 15);
    addPin(`${id}:${i + 1}b`, px, bottom, "tb", 15);
    const size = label.length > 6 ? 9 : label.length > 4 ? 12 : 16;
    s += num(px, cy - 1, label.replace(/&/g, "&amp;").replace(/</g, "&lt;"), size, "#111827") + num(px, cy + 15, i + 1, 13, "#64748b");
  });
  return { art: s + "</g>", end: x + 2 * cap + n * POLE };
}

const STRIP_AT = {};
function drawBoard() {
  let art = `<defs>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7a95f"/><stop offset=".5" stop-color="#c3924a"/><stop offset="1" stop-color="#b3823d"/></linearGradient>
    <pattern id="grain" width="400" height="46" patternUnits="userSpaceOnUse"><path d="M0 12 Q100 2 200 14 T400 12 M0 34 Q120 44 240 30 T400 34" fill="none" stroke="#7c4a14" stroke-opacity=".2" stroke-width="2"/></pattern>
    <linearGradient id="bakelite" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b4b52"/><stop offset=".4" stop-color="#27272a"/><stop offset="1" stop-color="#111113"/></linearGradient>
    <radialGradient id="steel" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cbd5e1"/><stop offset="1" stop-color="#64748b"/></radialGradient>
    <filter id="drop" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-opacity=".45"/></filter>${CLIPS()}</defs>
    <rect x="30" width="1940" height="1800" rx="20" fill="url(#wood)" stroke="#7c4a14" stroke-width="8"/><rect x="30" width="1940" height="1800" rx="20" fill="url(#grain)"/>`;
  [[LAYOUT.top, 200], [["TB5U", "TB5V", "TB5"], 1605]].forEach(([ids, cy]) => {
    // 사진 양끝의 흰 여백(4)만큼 바깥에서 시작해야 보이는 끝이 기구 줄과 맞는다.
    const places = justify(ids.map(id => TB_STRIPS[id].labels.length * POLE + 140 * POLE / 53.5 - 8));
    ids.forEach((id, i) => { STRIP_AT[id] = [places[i].left - 4, cy]; art += strip(id, ...STRIP_AT[id]).art; });
  });
  const make = (n, cy) => n === "PLC" ? plc(CX[n], cy) : n[0] === "F" ? fuse(n, CX[n], cy) : n[0] === "T" ? socket8(n, CX[n], cy) : n[0] === "K" ? socket14(n, CX[n], cy) : socket12(n, CX[n], cy);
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
  ["EOCR", "assets/relays/eocr.svg", CX.EOCR, 650, 176, 224], ["T1", "assets/relays/timer.svg", CX.T1, 650, 150, 188], ["T2", "assets/relays/timer.svg", CX.T2, 650, 150, 188],
  ...["MC1", "MC2", "MC3", "MC4"].map(m => [m, "assets/relays/mc.svg", CX[m], 1180, 176, 224]),
  ...["K1", "K2", "K3", "K4"].map(k => [k, "assets/master/relay14.jpg", CX[k], 1180, 128, 176])
];
function drawPlugs() {
  return PLUGS.map(([name, file, cx, cy, w, h], i) => `<g class="plug" data-plug="${name}" style="--from:${i % 2 ? 420 : -420}px">
    <rect class="plug-ring" x="${cx - w / 2 - 6}" y="${cy - h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="12"/>
    <image href="${file}" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}"${file.endsWith("relay14.jpg") ? ' clip-path="url(#cut-r14)"' : ""}/>${tag(cx, cy + h / 2 - 8, name)}</g>`).join("");
}
// [이름, 종류, x, y, 연결 단자대 칸, 색]
const DEVICES = TASK === 1 ? [
  // 윗줄은 TB4 핀 순서(PLC 램프 → 시퀀스 → PLC 누름버튼). 기구가 많아 0.8배로 그린다.
  ...["PL_A", "PL_B", "PL_C", "PL_D", "PL_E"].map((n, i) => [n, "lamp", 75 + i * 132, -170, (i === 4 ? ["TB4:5", "TB4:6"] : [`TB4:${i + 1}`]).map(T), "#f8fafc", 0.8]),
  ...["PB_A", "PB_B", "PB_C"].map((n, i) => [n, "pb", 1659 + i * 132, -170, (i === 2 ? ["TB4:19", "TB4:20"] : [`TB4:${17 + i}`]).map(T), "#2563eb", 0.8]),
  ...["SS_A", "SS_B", "SS_C"].map((n, i) => [n, "ss", 150 + i * 190, 1960, (i === 2 ? ["TB5:3", "TB5:4"] : [`TB5:${i + 1}`]).map(T), ""]),
  ["PB1", "pb", 735, -170, [T("TB4:7"), T("TB4:8")], "#16a34a", 0.8], ["PB0", "pb", 867, -170, [T("TB4:9"), T("TB4:10")], "#dc2626", 0.8],
  ["BZ", "bz", 999, -170, [T("TB4:11")], "", 0.8], ["PL0", "lamp", 1131, -170, [T("TB4:12")], "#ef4444", 0.8],
  ["PL1", "lamp", 1263, -170, [T("TB4:13")], "#ef4444", 0.8], ["PL2", "lamp", 1395, -170, [T("TB4:14")], "#ef4444", 0.8], ["PL3", "lamp", 1527, -170, [T("TB4:15"), T("TB4:16")], "#ef4444", 0.8],
  ["SEN", "ss", 1080, 1960, [T("TB5:13"), T("TB5:14")], ""], ["PL4", "lamp", 1260, 1960, [T("TB5:15"), T("TB5:16")], "#ef4444"],
  ["SS1", "ss", 1480, 1960, [T("TB5:17"), T("TB5:18")], ""], ["SS2", "ss", 1660, 1960, [T("TB5:19")], ""], ["SS3", "ss", 1840, 1960, [T("TB5:20")], ""]
] : TASK === 3 ? (() => {
  // 3번 과제
  const row = (y, x0, step, list) => list.map(([name, type, poles, color = ""], i) => [name, type, x0 + i * step, y, poles.map(T), color]);
  return [
    ...row(-170, 150, 170, [["PB_A", "pb", ["TB4:1"], "#2563eb"], ["PB_B", "pb", ["TB4:2"], "#2563eb"], ["PB_C", "pb", ["TB4:3", "TB4:4"], "#2563eb"],
      ["PL0", "lamp", ["TB4:5"], "#ef4444"], ["PL1", "lamp", ["TB4:6"], "#ef4444"], ["PL2", "lamp", ["TB4:7"], "#ef4444"], ["PL3", "lamp", ["TB4:8"], "#ef4444"], ["PL4", "lamp", ["TB4:9", "TB4:10"], "#ef4444"],
      ["SS1", "ss", ["TB4:11", "TB4:12", "TB4:13"]], ["LS1", "ss", ["TB4:14", "TB4:15"]], ["LS2", "ss", ["TB4:16", "TB4:17"]]]),
    ...row(1960, 115, 161, [["BZ", "bz", ["TB5:1", "TB5:2"]], ["SS2", "ss", ["TB5:3", "TB5:4", "TB5:5", "TB5:6"]],
      ["PB1", "pb", ["TB5:7", "TB5:8"], "#16a34a"], ["PB0", "pb", ["TB5:9", "TB5:10"], "#dc2626"],
      ["PL_A", "lamp", ["TB5:11"], "#f8fafc"], ["PL_B", "lamp", ["TB5:12"], "#f8fafc"], ["PL_C", "lamp", ["TB5:13"], "#f8fafc"], ["PL_D", "lamp", ["TB5:14"], "#f8fafc"], ["PL_E", "lamp", ["TB5:15", "TB5:16"], "#f8fafc"],
      ["SS_A", "ss", ["TB5:17"]], ["SS_B", "ss", ["TB5:18"]], ["SS_C", "ss", ["TB5:19", "TB5:20"]]])
  ];
})() : (() => {
  // 2번 과제: 위 줄은 TB4·SS단자, 아래 줄은 TB5의 핀 순서대로 놓는다
  const row = (y, x0, step, list) => list.map(([name, type, poles, color = ""], i) => [name, type, x0 + i * step, y, poles.map(T), color]);
  return [
    ...row(-170, 150, 170, [["SS1", "ss", ["TB4:1", "TB4:2"]], ["SS2", "ss", ["TB4:3"]], ["SS3", "ss", ["TB4:4"]],
      ["PL0", "lamp", ["TB4:7"], "#ef4444"], ["PL1", "lamp", ["TB4:8"], "#ef4444"], ["PL2", "lamp", ["TB4:9"], "#ef4444"], ["PL3", "lamp", ["TB4:10"], "#ef4444"],
      ["BZ", "bz", ["TB4:11", "TB4:12"]], ["SS_A", "ss", ["TB4S:1"]], ["SS_B", "ss", ["TB4S:2"]], ["SS_C", "ss", ["TB4S:3", "TB4S:4"]]]),
    ...row(1960, 115, 161, [["PB_A", "pb", ["TB5:1"], "#2563eb"], ["PB_B", "pb", ["TB5:2"], "#2563eb"], ["PB_C", "pb", ["TB5:3", "TB5:4"], "#2563eb"],
      ["PB1", "pb", ["TB5:5", "TB5:6"], "#16a34a"], ["PB0", "pb", ["TB5:7", "TB5:8"], "#dc2626"],
      ["PL_A", "lamp", ["TB5:9"], "#f8fafc"], ["PL_B", "lamp", ["TB5:10"], "#f8fafc"], ["PL_C", "lamp", ["TB5:11"], "#f8fafc"], ["PL_D", "lamp", ["TB5:12"], "#f8fafc"], ["PL_E", "lamp", ["TB5:13", "TB5:14"], "#f8fafc"],
      ["SEN", "ss", ["TB5:15", "TB5:16"]], ["PL4", "lamp", ["TB5:17", "TB5:18"], "#ef4444"]])
  ];
})();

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
/* 전동기와 기동 리액터(시험에서는 생략하는 부분): TB2→전동기, TB3→리액터→전동기. 선은 회로도처럼 점에서 만난다. */
let MOTOR_VIEW;
function drawMotorSet() {
  const pin = id => PINS[id + "b"], colors = ["#8b4513", "#0b0b0b", "#9ca3af"];
  const M = { x: pin("TB5U:2").x, y: 2250 }, L = { x: pin("TB5V:2").x + 40, y: 1960, w: 300, h: 240 };
  const cable = (d, color, feed = "") => `<g class="feed" data-feed="${feed}"><path d="${d}" fill="none" stroke="#e2e8f0" stroke-width="12" stroke-linejoin="round"/><path class="core" d="${d}" fill="none" stroke="${color}" stroke-width="7" stroke-linejoin="round"/></g>`;
  const pe = d => cable(d, "#16a34a") + `<path d="${d}" fill="none" stroke="#facc15" stroke-width="7" stroke-dasharray="14 14"/>`;
  let wires = "", dots = "";
  if (TASK === 3) colors.forEach((color, i) => {
    const u = pin(`TB5U:${i + 1}`), v = pin(`TB5V:${i + 1}`), ux = M.x + (i - 1) * 46, vx = M.x + 250 + i * 40, low = M.y + 160 + i * 22;
    wires += cable(`M${u.x} ${u.y} V1790 L${ux} 1850 V${M.y - 55}`, color, "tb2") +
      cable(`M${v.x} ${v.y} V${1750 + i * 14} L${vx} 1850 V${low + 40} H${ux} V${M.y + 55}`, color, "tb3");
  });
  else colors.forEach((color, i) => {
    const u = pin(`TB5U:${i + 1}`), v = pin(`TB5V:${i + 1}`), ux = M.x + (i - 1) * 46, lx = L.x - L.w / 2 + 70 + i * 80, join = 2090 + i * 24;
    wires += cable(`M${u.x} ${u.y} V1790 L${ux} 1850 V${M.y - 55}`, color, "run") +
      cable(`M${v.x} ${v.y} V1785 L${lx} 1840 V${L.y - L.h / 2 + 14}`, color, "reactor") +
      cable(`M${lx} ${L.y + L.h / 2 - 14} V${join} H${ux}`, color, "reactor");
    dots += `<circle cx="${ux}" cy="${join}" r="11" fill="${color}" stroke="#f8fafc" stroke-width="3"/>`;
  });
  // 접지: 전동기 외함과 리액터 철심
  const up = pin("TB5U:4"), vp = pin("TB5V:4"), gm = M.x + 120, gl = L.x + L.w / 2 + 40;
  const earth = (x, y) => `<path d="M${x - 26} ${y}h52M${x - 17} ${y + 12}h34M${x - 8} ${y + 24}h16" stroke="#f8fafc" stroke-width="6" fill="none"/>`;
  const ground = TASK === 3 ? pe(`M${up.x} ${up.y} V1800 L${M.x - 150} 1860 V${M.y} H${M.x - 90}`) + earth(M.x - 150, M.y + 2) : pe(`M${up.x} ${up.y} V1800 L${gm} 1860 V${M.y - 40} H${M.x + 90}`) + pe(`M${vp.x} ${vp.y} V1780 L${gl} 1850 V${L.y + 120}`) +
    pe(`M${gl} ${L.y + 70} H${L.x + L.w / 2 - 20}`) + earth(gl, L.y + 122);
  // 도는 팬: motor.svg의 팬 자리(중심 72,96 · 반지름 39)에 겹쳐 그리고 동작할 때만 보인다.
  const k = 200 / 210, fx = M.x - 140 + (280 - 260 * k) / 2 + 72 * k, fy = M.y - 100 + 96 * k;
  const blade = a => `<path d="M0 0C8 -14 18 -26 28 -22C24 -12 14 -3 0 0Z" transform="rotate(${a})" fill="#e2e8f0" stroke="#475569"/>`;
  const fan = `<g class="spin" transform="translate(${fx} ${fy}) scale(${k})"><circle r="39" fill="#1e293b"/><g class="blades">${[0, 1, 2, 3, 4, 5, 6].map(i => blade(i * 360 / 7)).join("")}<circle r="31" fill="none" stroke="#fde047" stroke-width="3" stroke-dasharray="40 57"/></g><circle r="7" fill="#f8fafc" stroke="#475569"/></g>`;
  const left = Math.min(STRIP_AT.TB5U[0] - 14, M.x - 200); // 상태 글자가 잘리지 않게
  MOTOR_VIEW = TASK === 3 ? [left, 1530, M.x + 380 - left, M.y + 312 - 1530] : [left, 1530, L.x + L.w / 2 + 90 - left, M.y + 195 - 1530];
  return `<g class="ext motor" data-dev="M">${ground}${wires}${dots}
    <image href="assets/motor.svg" x="${M.x - 140}" y="${M.y - 100}" width="280" height="200"/>${fan}${num(M.x - (TASK === 3 ? 200 : 0), M.y + 138, "전동기 M", 30, "#f8fafc")}<text class="motor-state" x="${M.x}" y="${M.y + (TASK === 3 ? 295 : 178)}" text-anchor="middle" font-size="28" font-weight="900" fill="#fde047">정지</text></g>
    ` + (TASK === 3 ? "" : `<g class="ext reactor" data-dev="L"><rect class="halo" x="${L.x - L.w / 2}" y="${L.y - L.h / 2 + 20}" width="${L.w}" height="${L.h - 40}" rx="30" fill="#f97316"/>
    <image href="assets/master/reactor.svg" x="${L.x - L.w / 2}" y="${L.y - L.h / 2}" width="${L.w}" height="${L.h}"/>${num(L.x, L.y + L.h / 2 + 108, "리액터 L", 30, "#f8fafc")}</g>`);
}
