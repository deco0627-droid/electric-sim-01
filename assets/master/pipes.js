/* 배관 및 기구 배치도(입체 표현). 좌표는 시험 도면의 배치를 그대로 옮긴 것이다. */
/* runs: 관 [종류, 경로] · boxes: [x, y, w, h, [이름, 종류, x, y, 글자 위치, 색]...] · dims: [눈금 x, y, 치수] · side: 세로 치수 [선 x, 글자 x, [위, 아래, 치수]] */
const PIPE = {
  1: {
    runs: [
  ["flex", "M264 591 V472 H404 V592"],
  ["duct", "M444 592 V432 H240"], ["flex", "M204 432 H85 V592"], ["pe", "M225 452 V572 L185 652 V772"],
  ["pe", "M484 592 V432 H604"], ["flex", "M524 592 V472 H683 V592"],
  ["flex", "M244 771 V930 H385 V771"], ["pe", "M424 771 V970"], ["pe", "M464 771 V970"], ["pe", "M504 771 V930 H723 V771"], ["flex", "M544 771 V891 H683 V771"]
],
    boxes: [
  [603, 418, 58, 29, [["BZ", "bz", 619, 432, "up"], ["PL0", "lamp", 643, 432, "up2", "#ef4444"]]],
  [664, 418, 75, 29, [["PL1", "lamp", 678, 432, "up", "#ef4444"], ["PL2", "lamp", 701, 432, "up2", "#ef4444"], ["PL3", "lamp", 725, 432, "up", "#ef4444"]]],
  [70, 592, 30, 58, [["PL_A", "lamp", 85, 608, "right", "#f8fafc"], ["PL_B", "lamp", 85, 633, "right", "#f8fafc"]]],
  [70, 653, 30, 75, [["PL_C", "lamp", 85, 666, "right", "#f8fafc"], ["PL_D", "lamp", 85, 690, "right", "#f8fafc"], ["PL_E", "lamp", 85, 714, "right", "#f8fafc"]]],
  [170, 772, 30, 57, [["PB1", "pb", 185, 788, "left", "#16a34a"], ["PB0", "pb", 185, 812, "left", "#dc2626"]]],
  [230, 697, 30, 74, [["SS_A", "ss", 245, 710, "right"], ["SS_B", "ss", 245, 734, "right"], ["SS_C", "ss", 245, 758, "right"]]],
  [668, 592, 30, 75, [["PB_A", "pb", 683, 605, "right", "#2563eb"], ["PB_B", "pb", 683, 629, "right", "#2563eb"], ["PB_C", "pb", 683, 653, "right", "#2563eb"]]],
  [668, 697, 30, 74, [["SS1", "ss", 683, 710, "left"], ["SS2", "ss", 683, 734, "left"], ["SS3", "ss", 683, 758, "left"]]],
  [708, 714, 30, 57, [["SEN", "ss", 723, 731, "right"], ["PL4", "lamp", 723, 754, "right", "#ef4444"]]]
],
    dims: [[[85, 185, 225, 264, 404, 444, 484, 524, 604, 683], 313, [250, 100, 100, 350, 100, 100, 100, 200, 200]], [[185, 244, 385, 424, 464, 504, 544, 683, 723], 1050, [150, 350, 100, 100, 100, 100, 350, 100]]],
    side: [803, 826, [[432, 472, 100], [472, 592, 300], [592, 771, 450], [771, 891, 300], [891, 930, 100], [930, 970, 100]]],
    box: [225, 433],
    tbs: [["TB1", 264, 608], ["TB2", 424, 988], ["TB3", 464, 988]],
    marks: [["②", 105, 490], ["①", 205, 530], ["②", 384, 510], ["③", 424, 510], ["①", 464, 510], ["②", 504, 510], ["②", 364, 828], ["①", 404, 828], ["①", 444, 828], ["①", 484, 828], ["②", 524, 828]]
  },
  2: {
    runs: [
      ["flex", "M244 592 V472 H404 V592"], ["pe", "M324 432 H444 V592"], ["flex", "M484 433 V592"], ["flex", "M524 592 V432 H743 V592"],
      ["pe", "M663 512 V632 L703 712 V931"],
      ["pe", "M205 771 V931 H384 V771"], ["pe", "M424 771 V970"], ["pe", "M464 771 V970"], ["duct", "M504 771 V931 H683"], ["flex", "M723 931 H842 V771"], ["flex", "M544 771 V891 H663 V771"]
    ],
    boxes: [
      [189, 418, 75, 29, [["PL3", "lamp", 201, 432, "up", "#ef4444"], ["PL2", "lamp", 226, 432, "up2", "#ef4444"], ["PL1", "lamp", 251, 432, "up", "#ef4444"]]],
      [267, 418, 58, 29, [["PL0", "lamp", 283, 432, "up2", "#ef4444"], ["BZ", "bz", 308, 432, "up"]]],
      [229, 592, 30, 75, [["SS1", "ss", 244, 605, "left"], ["SS2", "ss", 244, 629, "left"], ["SS3", "ss", 244, 653, "left"]]],
      [190, 697, 30, 74, [["PB_A", "pb", 205, 710, "right", "#2563eb"], ["PB_B", "pb", 205, 734, "right", "#2563eb"], ["PB_C", "pb", 205, 758, "right", "#2563eb"]]],
      [648, 455, 30, 57, [["PB1", "pb", 663, 471, "left", "#16a34a"], ["PB0", "pb", 663, 495, "left", "#dc2626"]]],
      [728, 592, 30, 75, [["SS_A", "ss", 743, 605, "left"], ["SS_B", "ss", 743, 629, "left"], ["SS_C", "ss", 743, 653, "left"]]],
      [827, 636, 30, 58, [["PL_A", "lamp", 842, 653, "left", "#f8fafc"], ["PL_B", "lamp", 842, 677, "left", "#f8fafc"]]],
      [827, 697, 30, 74, [["PL_C", "lamp", 842, 710, "left", "#f8fafc"], ["PL_D", "lamp", 842, 734, "left", "#f8fafc"], ["PL_E", "lamp", 842, 758, "left", "#f8fafc"]]],
      [648, 715, 30, 56, [["PL4", "lamp", 663, 731, "left", "#ef4444"], ["SEN", "ss", 663, 754, "left"]]]
    ],
    dims: [[[244, 324, 404, 444, 484, 524, 663, 743], 313, [200, 200, 100, 100, 100, 350, 200]], [[205, 384, 424, 464, 504, 544, 663, 703, 842], 1050, [450, 100, 100, 100, 100, 300, 100, 350]]],
    side: [110, 86, [[432, 472, 100], [472, 592, 300], [592, 771, 450], [771, 891, 300], [891, 931, 100], [931, 971, 100]]],
    box: [703, 931],
    tbs: [["TB1", 484, 409, true], ["TB2", 424, 988], ["TB3", 464, 988]],
    marks: [["②", 384, 510], ["①", 424, 510], ["②", 464, 510], ["②", 504, 510], ["①", 364, 849], ["①", 404, 849], ["①", 444, 849], ["③", 484, 849], ["②", 524, 849], ["①", 723, 849], ["②", 822, 849]]
  },
  3: {
    runs: [
      ["flex", "M404 592 V432 H185 V592"], ["flex", "M444 592 V432"], ["pe", "M484 592 V432 H604"], ["flex", "M524 592 V472 H683 V592"],
      ["pe", "M264 512 V632 L224 712 V910"], ["flex", "M85 771 V931 H205"], ["duct", "M244 931 H424 V771"], ["flex", "M264 771 V891 H384 V771"],
      ["pe", "M464 771 V970"], ["pe", "M504 771 V970"], ["pe", "M544 771 V931 H723 V771"]
    ],
    boxes: [
      [603, 418, 58, 29, [["PL0", "lamp", 619, 432, "up", "#ef4444"], ["PL1", "lamp", 643, 432, "up2", "#ef4444"]]],
      [664, 418, 75, 29, [["PL2", "lamp", 678, 432, "up", "#ef4444"], ["PL3", "lamp", 701, 432, "up2", "#ef4444"], ["PL4", "lamp", 725, 432, "up", "#ef4444"]]],
      [668, 592, 30, 75, [["SS1", "ss", 683, 605, "right"], ["LS1", "ss", 683, 629, "right"], ["LS2", "ss", 683, 653, "right"]]],
      [708, 697, 30, 74, [["SS_A", "ss", 723, 710, "left"], ["SS_B", "ss", 723, 734, "left"], ["SS_C", "ss", 723, 758, "left"]]],
      [170, 592, 30, 75, [["PB_A", "pb", 185, 605, "right", "#2563eb"], ["PB_B", "pb", 185, 629, "right", "#2563eb"], ["PB_C", "pb", 185, 653, "right", "#2563eb"]]],
      [249, 455, 30, 57, [["PB1", "pb", 264, 471, "right", "#16a34a"], ["PB0", "pb", 264, 495, "right", "#dc2626"]]],
      [249, 715, 30, 56, [["BZ", "bz", 264, 731, "right"], ["SS2", "ss", 264, 754, "right"]]],
      [70, 636, 30, 58, [["PL_A", "lamp", 85, 653, "right", "#f8fafc"], ["PL_B", "lamp", 85, 677, "right", "#f8fafc"]]],
      [70, 697, 30, 74, [["PL_C", "lamp", 85, 710, "right", "#f8fafc"], ["PL_D", "lamp", 85, 734, "right", "#f8fafc"], ["PL_E", "lamp", 85, 758, "right", "#f8fafc"]]]
    ],
    dims: [[[185, 264, 404, 444, 484, 524, 603, 683], 313, [200, 350, 100, 100, 100, 200, 200]], [[85, 224, 264, 384, 424, 464, 504, 544, 723], 1050, [350, 100, 300, 100, 100, 100, 100, 450]]],
    side: [803, 826, [[432, 472, 100], [472, 592, 300], [592, 771, 450], [771, 891, 300], [891, 931, 100], [931, 971, 100]]],
    box: [224, 931],
    tbs: [["TB1", 444, 409, true], ["TB2", 464, 988], ["TB3", 504, 988]],
    marks: [["②", 384, 510], ["②", 424, 510], ["①", 464, 510], ["②", 504, 510], ["②", 105, 849], ["①", 205, 849], ["②", 364, 849], ["③", 404, 849], ["①", 444, 849], ["①", 484, 849], ["①", 524, 849]]
  }
}[TASK];
// 직각으로 꺾는 점을 곡선(반지름 r)으로 바꾼다.
function roundPath(d, r = 24) {
  const pts = [];
  d.match(/[MHVL][^MHVL]*/g).forEach(cmd => {
    const n = cmd.slice(1).trim().split(/[ ,]+/).map(Number), last = pts[pts.length - 1];
    pts.push(cmd[0] === "H" ? [n[0], last[1]] : cmd[0] === "V" ? [last[0], n[0]] : n);
  });
  const toward = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(r, len / 2) / len; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  let out = `M${pts[0]}`;
  for (let i = 1; i < pts.length - 1; i++) out += ` L${toward(pts[i], pts[i - 1])} Q${pts[i]} ${toward(pts[i], pts[i + 1])}`;
  return `${out} L${pts[pts.length - 1]}`;
}
// 카탈로그의 노란 컨트롤 박스(box2.jpg)를 9조각으로 나눠 원하는 크기로 만든다.
function photoBox(x, y, w, h, c = 11) {
  const part = (dx, dy, dw, dh, view) => `<svg x="${dx}" y="${dy}" width="${dw}" height="${dh}" viewBox="${view}" preserveAspectRatio="none"><image href="assets/rail/box2.jpg" width="296" height="417"/></svg>`;
  const mw = w - 2 * c, mh = h - 2 * c;
  return `<rect x="${x + 4}" y="${y + 6}" width="${w}" height="${h}" rx="4" fill="#000" opacity=".3"/>` +
    part(x + c - 1, y + c - 1, mw + 2, mh + 2, "30 195 30 30") +
    part(x + c - 1, y, mw + 2, c, "70 2 150 55") + part(x + c - 1, y + h - c, mw + 2, c, "70 360 150 55") +
    part(x, y + c - 1, c, mh + 2, "2 100 55 220") + part(x + w - c, y + c - 1, c, mh + 2, "239 100 55 220") +
    part(x, y, c, c, "2 2 55 55") + part(x + w - c, y, c, c, "239 2 55 55") + part(x, y + h - c, c, c, "2 360 55 55") + part(x + w - c, y + h - c, c, c, "239 360 55 55");
}
// 조작기구 사진에서 둥근 머리 부분만 잘라 쓴다. [파일, 폭, 높이, 중심 x, 중심 y, 반지름]
const PARTS = {
  red: ["lamp_red", 225, 240, 112, 132, 90], white: ["lamp_white", 225, 240, 112, 132, 90],
  pbRed: ["pb0_front", 225, 240, 112, 132, 89], pbGreen: ["pb1_front", 223, 240, 111, 132, 89], ss: ["ss_front", 221, 237, 109, 128, 91]
};
let partNo = 0;
function photoPart(key, cx, cy, r, cls = "", style = "") {
  const [file, w, h, px, py, pr] = PARTS[key], id = `pg-${key}-${++partNo}`; // 숨은 화면의 같은 id를 가리키지 않게 매번 새 id
  return `<svg class="${cls}" x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" viewBox="${px - pr} ${py - pr} ${2 * pr} ${2 * pr}" style="${style}"><clipPath id="${id}"><circle cx="${px}" cy="${py}" r="${pr}"/></clipPath><image href="assets/rail/${file}.jpg" width="${w}" height="${h}" clip-path="url(#${id})"/></svg>`;
}
// 제어판과 같은 단자대 사진으로 만든 4P 단자대(가운데 x, 위 y)
function photoTB(cx, y, w = 37) {
  const k = w / 345, h = 187 * k;
  let x = cx - w / 2;
  return `<rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="2" fill="#000" opacity=".3"/>` +
    [[5, 65], [70, 214], [599, 66]].map(([sx, sw]) => {
      const part = `<svg x="${x}" y="${y}" width="${sw * k + .3}" height="${h}" viewBox="${sx} 8 ${sw} 187" preserveAspectRatio="none"><image href="assets/rail/tb10.jpg" width="669" height="207"/></svg>`;
      x += sw * k;
      return part;
    }).join("");
}
// 셀렉터: OFF는 사진 그대로, ON이면 손잡이가 1 쪽으로 돈 모습을 덧그린다.
function photoSelector(cx, cy, r) {
  const k = r / 11.5;
  return photoPart("ss", cx, cy, r) + `<g class="on-knob" transform="translate(${cx} ${cy}) scale(${k})"><circle r="8" fill="#18181b"/><path d="M-4.5 5.5 L4.5 -5.5" stroke="#3f3f46" stroke-width="5.5" stroke-linecap="round"/><path d="M1 -1.2 L4.5 -5.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></g>`;
}
// 부저: 카탈로그에 사진이 없어 누름버튼의 금속 테두리에 부저 면을 얹는다.
function photoBuzzer(cx, cy, r) {
  return photoPart("pbRed", cx, cy, r) + `<g transform="translate(${cx} ${cy}) scale(${r / 11.5})"><circle r="7.9" fill="#18181b"/>${[6, 4, 2].map(v => `<circle r="${v}" fill="none" stroke="#71717a" stroke-width=".8"/>`).join("")}<circle r=".9" fill="#a1a1aa"/></g>`;
}
// 켜진 램프: 철도처럼 빛 번짐 + 도는 빛살 + 밝은 렌즈. 숨은 화면의 같은 id를 피해 매번 새 id를 쓴다.
const GLOW = { red: ["#ff1f1f", "#fecaca"], white: ["#ffec80", "#fffef0"] };
function lampGlow(cx, cy, r, key) {
  const [color, light] = GLOW[key], id = `gl-${++partNo}`;
  const rays = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, p = d => `${(cx + d * Math.cos(a)).toFixed(1)} ${(cy + d * Math.sin(a)).toFixed(1)}`; return `M${p(r * 1.2)}L${p(r * 1.65)}`; }).join("");
  return `<g class="glow" style="--lamp:${color}"><radialGradient id="${id}h"><stop offset=".35" stop-color="${color}"/><stop offset=".6" stop-color="${color}" stop-opacity=".6"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}l" cx=".42" cy=".38" r=".65"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${light}"/><stop offset="1" stop-color="${color}"/></radialGradient>
    <circle class="halo2" cx="${cx}" cy="${cy}" r="${r * 2.2}" fill="url(#${id}h)"/><path class="rays" d="${rays}" style="stroke-width:${r * .17}"/>
    <circle cx="${cx}" cy="${cy}" r="${r * .78}" fill="url(#${id}l)" stroke="#fff" stroke-width="${r * .07}"/></g>`;
}
function pipeRun([type, run]) {
  const d = roundPath(run);
  const p = (color, w, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
  const shadow = `<g transform="translate(5,7)" opacity=".28">${p("#000", type === "duct" ? 22 : 11)}</g>`;
  if (type === "pe") return shadow + p("#111827", 11) + p("#4b5563", 8) + p("#9ca3af", 2.5, `transform="translate(-1.6,-1.6)"`);
  if (type === "flex") return shadow + p("#1f2937", 11) + p("#94a3b8", 9) + p("#334155", 9, `stroke-dasharray="1.6 3.2"`) + p("#f1f5f9", 2, `transform="translate(-1.6,-1.6)" opacity=".7"`);
  return shadow + p("#64748b", 22) + p("#e2e8f0", 19) + p("#94a3b8", 12) + p("#475569", 12, `stroke-dasharray="3 7"`) + p("#cbd5e1", 4);
}
function pipeDiagram() {
  let s = `<defs><radialGradient id="pg-steel" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#64748b"/></radialGradient>
    <linearGradient id="pg-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs>
    <rect x="0" y="270" width="920" height="790" fill="#f1f5f9"/>`;
  // 치수선
  const dim = ([xs, y, texts]) => `<path d="M${xs[0]} ${y} H${xs[xs.length - 1]} ${xs.map(x => `M${x} ${y - 7} v14`).join(" ")}" class="dim"/>` +
    texts.map((t, i) => `<text class="dimt" x="${(xs[i] + xs[i + 1]) / 2}" y="${y - 6}">${t}</text>`).join("");
  s += PIPE.dims.map(dim).join("");
  const [vx, tx, parts] = PIPE.side;
  parts.forEach(([a, b, t]) => {
    s += `<path d="M${vx} ${a} V${b} M${vx - 7} ${a} h14 M${vx - 7} ${b} h14" class="dim"/><text class="dimt" x="${tx}" y="${(a + b) / 2 + 4}">${t}</text>`;
  });
  s += PIPE.runs.map(pipeRun).join("");
  // 제어함: 옆면과 윗면이 보이는 상자
  s += `<path d="M564 592 l14 12 V783 L564 771 Z M364 771 l14 12 H578 L564 771 Z" fill="#64748b"/>
    <rect x="364" y="592" width="200" height="179" rx="4" fill="url(#pg-case)" stroke="#334155" stroke-width="3"/>
    ${[[374, 602], [554, 602], [374, 761], [554, 761]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="url(#pg-steel)" stroke="#475569"/>`).join("")}
    <text class="pn big" x="464" y="650">제어함</text><text class="pn big" x="464" y="672">(500×450)</text>
    <text class="pn" x="464" y="722">① PE 전선관</text><text class="pn" x="464" y="738">② 플렉시블 전선관</text><text class="pn" x="464" y="754">③ PVC 덕트(40×40)</text>`;
  // 8각 박스: 카탈로그 사진(octbox.jpg)을 외곽선대로 잘라 쓴다.
  const octPath = "M92 2H266L354 88V284L276 372H90L14 294V88Z";
  const [jx, jy] = PIPE.box;
  s += `<svg x="${jx - 32}" y="${jy - 35}" width="64" height="70" viewBox="14 2 340 370"><clipPath id="pg-oct"><path d="${octPath}"/></clipPath><path d="${octPath}" transform="translate(16,20)" fill="#000" opacity=".25"/><image href="assets/master/octbox.jpg" width="356" height="380" clip-path="url(#pg-oct)"/></svg>
    <text class="pn big" x="${jx}" y="${jy + 6}">J</text>`;
  PIPE.boxes.forEach(([x, y, w, h, items]) => {
    // 사진이 들어가도록 상자를 조금 키운다.
    s += w < h ? photoBox(x - 3, y - 2, w + 6, h + 4) : photoBox(x - 1, y - 2, w + 2, h + 4);
    items.forEach(([name, type, cx, cy, at, color]) => {
      s += `<g class="pd ${type}${color === "#f8fafc" ? " white" : ""}" data-pd="${name}">${type === "lamp" ? "" : `<circle class="halo" cx="${cx}" cy="${cy}" r="22" fill="#fde047"/>`}`;
      if (type === "lamp") s += photoPart(color === "#f8fafc" ? "white" : "red", cx, cy, 11.5, "lens") + lampGlow(cx, cy, 11.5, color === "#f8fafc" ? "white" : "red");
      // 청색 누름버튼 사진은 없어 녹색 버튼의 색상만 돌려 쓴다.
      if (type === "pb") s += `<g class="face">${photoPart(color === "#dc2626" ? "pbRed" : "pbGreen", cx, cy, 11.5, "", color === "#2563eb" ? "filter:hue-rotate(75deg) saturate(1.3)" : "")}</g>`;
      if (type === "bz") s += photoBuzzer(cx, cy, 11.5);
      if (type === "ss") s += photoSelector(cx, cy, 11.5);
      const pos = { up: [cx, 394], up2: [cx, 408], left: [cx - 22, cy + 4], right: [cx + 22, cy + 4] }[at];
      const out = at === "right" ? x + w + 9 : at === "left" ? x - 9 : pos[0];
      s += `<text class="pn" x="${out}" y="${pos[1]}" style="text-anchor:${at === "right" ? "start" : at === "left" ? "end" : "middle"}">${name}</text></g>`;
    });
  });
  PIPE.tbs.forEach(([name, cx, y, up]) => {
    s += photoTB(cx, y) + `<text class="pn" x="${cx}" y="${up ? y - 4 : y + 34}">${name}</text>`;
  });
  PIPE.marks.forEach(([t, x, y]) => {
    s += `<circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="#111827" stroke-width="2"/><text class="pn" x="${x}" y="${y + 4.5}">${t}</text>`;
  });
  return `<svg class="pipes" viewBox="0 270 920 800" role="img" aria-label="배관 및 기구 배치도">${s}</svg>`;
}
