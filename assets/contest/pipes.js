/* 배관 및 기구 배치도(입체 표현). 좌표는 시험 도면의 배치를 그대로 옮긴 것이다. */
const PIPE = Y23 ? {
  runs: [
    ["pe", "M415 370 V189 H617 V370"], ["pe", "M662 160 V370"], ["flex", "M707 370 V189 H820"], ["flex", "M842 211 V370"], ["flex", "M864 189 H977 V370"],
    ["flex", "M415 565 V704 H595 V568"], ["pe", "M640 568 V750"], ["pe", "M685 568 V750"], ["flex", "M730 568 V704 H909 V565"]
  ],
  saddles: [[473, 189], [559, 189], [415, 247, 1], [415, 309, 1], [617, 247, 1], [617, 309, 1], [662, 189, 1], [662, 247, 1], [662, 309, 1], [707, 247, 1], [707, 309, 1], [766, 189],
    [842, 247, 1], [842, 309, 1], [919, 189], [977, 247, 1], [977, 309, 1], [415, 628, 1], [473, 704], [536, 704], [595, 628, 1], [640, 628, 1], [640, 727, 1], [685, 628, 1], [685, 727, 1],
    [730, 628, 1], [788, 704], [851, 704], [909, 628, 1]],
  boxes: [
    [399, 368, 32, 87, [["PL_A", "lamp", 415, 386, "left", "#f8fafc"], ["PL_B", "lamp", 415, 412, "left", "#f8fafc"], ["PL_C", "lamp", 415, 438, "left", "#f8fafc"]]],
    [399, 480, 32, 87, [["BZ", "bz", 415, 497, "left"], ["RL1", "lamp", 415, 523, "left", "#ef4444"], ["RL2", "lamp", 415, 549, "left", "#ef4444"]]],
    [826, 368, 32, 66, [["SS_A", "ss", 842, 388, "right"], ["PB_C", "pb", 842, 415, "right", "#2563eb"]]],
    [961, 368, 32, 66, [["PB_A", "pb", 977, 388, "right", "#2563eb"], ["PB_B", "pb", 977, 415, "right", "#2563eb"]]],
    [893, 501, 32, 66, [["PB0", "pb", 909, 521, "right", "#dc2626"], ["PB1", "pb", 909, 548, "right", "#16a34a"]]]
  ],
  dims: [[[415, 617, 662, 707, 842, 977], 95, [450, 100, 100, 300, 300]], [[415, 595, 640, 685, 730, 909], 830, [400, 100, 100, 100, 400]],
    [[550, 617], 348, [150]], [[707, 775], 348, [150]], [[550, 595], 606, [100]]],
  side: [290, 312, [[166, 189, 50], [189, 368, 400], [368, 570, 450], [570, 704, 300], [704, 749, 100]]],
  box: [842, 189],
  marks: [["①", 594, 282], ["①", 640, 282], ["②", 685, 282], ["②", 819, 282], ["②", 954, 282], ["②", 573, 662], ["①", 617, 662], ["①", 662, 662], ["②", 707, 662]]
} : {
  // [종류, 경로]  pe=PE 전선관, flex=CD 전선관
  runs: [
    ["flex", "M461 189 H348 V370"], ["flex", "M483 211 V370"], ["flex", "M505 189 H617 V370"],
    ["pe", "M662 160 V370"], ["pe", "M707 370 V189 H954 V370"],
    ["flex", "M415 565 V704 H595 V568"], ["pe", "M640 568 V749 H412"], ["pe", "M685 568 V750"], ["flex", "M730 568 V704 H886 V565"]
  ],
  // 새들: [x, y, 세로 관이면 1]
  saddles: [[407, 189], [559, 189], [766, 189], [895, 189], [348, 247, 1], [348, 309, 1], [483, 247, 1], [483, 309, 1], [617, 247, 1], [617, 309, 1],
    [662, 189, 1], [662, 247, 1], [662, 309, 1], [707, 247, 1], [707, 309, 1], [954, 247, 1], [954, 309, 1],
    [415, 628, 1], [595, 628, 1], [478, 704], [537, 704], [640, 628, 1], [640, 691, 1], [582, 749], [438, 749], [685, 628, 1], [685, 727, 1],
    [730, 628, 1], [787, 704], [846, 704], [886, 628, 1]],
  boxes: [
    [332, 368, 32, 87, [["PB_A", "pb", 348, 386, "left", "#2563eb"], ["PB_B", "pb", 348, 412, "left", "#2563eb"], ["PB_C", "pb", 348, 438, "left", "#2563eb"]]],
    [467, 368, 32, 87, [["SS_A", "ss", 483, 386, "left"], ["SS_B", "ss", 483, 412, "left"], ["SS_C", "ss", 483, 438, "left"]]],
    [399, 480, 32, 87, [["PB0", "pb", 415, 497, "left", "#dc2626"], ["PB1", "pb", 415, 523, "left", "#16a34a"], ["PB2", "pb", 415, 549, "left", "#16a34a"]]],
    [870, 480, 32, 87, [["BZ", "bz", 886, 497, "left"], ["RL1", "lamp", 886, 523, "left", "#ef4444"], ["RL2", "lamp", 886, 549, "left", "#ef4444"]]],
    [938, 368, 32, 66, [["PL_A", "lamp", 954, 386, "right", "#f8fafc"], ["PL_B", "lamp", 954, 413, "right", "#f8fafc"]]],
    [938, 436, 32, 87, [["PL_C", "lamp", 954, 452, "right", "#f8fafc"], ["PL_D", "lamp", 954, 478, "right", "#f8fafc"], ["PL_E", "lamp", 954, 505, "right", "#f8fafc"]]]
  ],
  // 가로 치수 [눈금 x, y, 치수]
  dims: [[[348, 483, 617, 662, 707, 955], 95, [300, 300, 100, 100, 550]], [[415, 595, 640, 685, 730, 886], 830, [400, 100, 100, 100, 350]],
    [[550, 617], 348, [150]], [[707, 775], 348, [150]], [[550, 595], 606, [100]]],
  side: [250, 272, [[166, 189, 50], [189, 368, 400], [368, 570, 450], [570, 704, 300], [704, 749, 100]]],
  box: [483, 189],
  marks: [["②", 348, 282], ["②", 483, 282], ["②", 617, 282], ["①", 662, 282], ["①", 707, 282], ["②", 573, 662], ["①", 617, 662], ["①", 662, 662], ["②", 707, 662]]
};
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
  const shadow = `<g transform="translate(5,7)" opacity=".28">${p("#000", 11)}</g>`;
  if (type === "pe") return shadow + p("#111827", 11) + p("#4b5563", 8) + p("#9ca3af", 2.5, `transform="translate(-1.6,-1.6)"`);
  return shadow + p("#1f2937", 11) + p("#94a3b8", 9) + p("#334155", 9, `stroke-dasharray="1.6 3.2"`) + p("#f1f5f9", 2, `transform="translate(-1.6,-1.6)" opacity=".7"`);
}
// 새들: 관을 감싸는 금속 띠와 양쪽 나사못
const saddle = ([x, y, vertical]) => `<g transform="translate(${x} ${y}) rotate(${vertical ? 0 : 90})"><rect x="-12" y="-3" width="28" height="9" rx="2" fill="#000" opacity=".25"/><rect x="-14" y="-5" width="28" height="9" rx="2.5" fill="url(#pg-case)" stroke="#475569"/><rect x="-7" y="-5" width="14" height="9" fill="url(#pg-steel)" opacity=".85"/>${[-11, 11].map(dx => `<circle cx="${dx}" cy="-0.5" r="1.9" fill="#475569"/>`).join("")}</g>`;
function pipeDiagram() {
  let s = `<defs><radialGradient id="pg-steel" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#64748b"/></radialGradient>
    <linearGradient id="pg-case" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs>
    <rect x="220" y="60" width="850" height="800" fill="#f1f5f9"/>`;
  const dim = ([xs, y, texts]) => `<path d="M${xs[0]} ${y} H${xs[xs.length - 1]} ${xs.map(x => `M${x} ${y - 7} v14`).join(" ")}" class="dim"/>` +
    texts.map((t, i) => `<text class="dimt" x="${(xs[i] + xs[i + 1]) / 2}" y="${y - 6}">${t}</text>`).join("");
  s += PIPE.dims.map(dim).join("");
  const [vx, tx, parts] = PIPE.side;
  parts.forEach(([a, b, t]) => {
    s += `<path d="M${vx} ${a} V${b} M${vx - 7} ${a} h14 M${vx - 7} ${b} h14" class="dim"/><text class="dimt" x="${tx}" y="${(a + b) / 2 + 4}">${t}</text>`;
  });
  s += PIPE.runs.map(pipeRun).join("") + PIPE.saddles.map(saddle).join("");
  // 제어함: 옆면과 아랫면이 보이는 상자
  s += `<path d="M775 368 l14 12 V582 L775 570 Z M550 570 l14 12 H789 L775 570 Z" fill="#64748b"/>
    <rect x="550" y="368" width="225" height="202" rx="4" fill="url(#pg-case)" stroke="#334155" stroke-width="3"/>
    ${[[561, 379], [764, 379], [561, 559], [764, 559]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="url(#pg-steel)" stroke="#475569"/>`).join("")}
    <text class="pn big" x="662" y="420">제어판</text><text class="pn big" x="662" y="444">(500×450)</text>
    <text class="pn" x="662" y="510">① PE 전선관</text><text class="pn" x="662" y="530">② CD 전선관</text>`;
  const octPath = "M92 2H266L354 88V284L276 372H90L14 294V88Z";
  const [jx, jy] = PIPE.box;
  s += `<svg x="${jx - 32}" y="${jy - 35}" width="64" height="70" viewBox="14 2 340 370"><clipPath id="pg-oct"><path d="${octPath}"/></clipPath><path d="${octPath}" transform="translate(16,20)" fill="#000" opacity=".25"/><image href="assets/master/octbox.jpg" width="356" height="380" clip-path="url(#pg-oct)"/></svg>
    <text class="pn big" x="${jx}" y="${jy + 6}">J</text>`;
  PIPE.boxes.forEach(([x, y, w, h, items]) => {
    s += photoBox(x - 3, y, w + 6, h);
    items.forEach(([name, type, cx, cy, at, color]) => {
      s += `<g class="pd ${type}${color === "#f8fafc" ? " white" : ""}" data-pd="${name}">${type === "lamp" ? "" : `<circle class="halo" cx="${cx}" cy="${cy}" r="22" fill="#fde047"/>`}`;
      if (type === "lamp") s += photoPart(color === "#f8fafc" ? "white" : "red", cx, cy, 11.5, "lens") + lampGlow(cx, cy, 11.5, color === "#f8fafc" ? "white" : "red");
      if (type === "pb") s += `<g class="face">${photoPart(color === "#dc2626" ? "pbRed" : "pbGreen", cx, cy, 11.5, "", color === "#2563eb" ? "filter:hue-rotate(75deg) saturate(1.3)" : "")}</g>`;
      if (type === "bz") s += photoBuzzer(cx, cy, 11.5);
      if (type === "ss") s += photoSelector(cx, cy, 11.5);
      s += `<text class="pn" x="${at === "right" ? x + w + 9 : x - 9}" y="${cy + 4}" style="text-anchor:${at === "right" ? "start" : "end"}">${name}</text></g>`;
    });
  });
  const ssx = Y23 ? 842 : 483;
  s += `<text class="pn" x="${ssx - 14}" y="364" style="font-size:9px">OFF</text><text class="pn" x="${ssx + 14}" y="364" style="font-size:9px">ON</text>`;
  // 단자대: TB1은 위, TB2는 왼쪽(세로, 23년도는 TB3 옆), TB3은 아래
  s += photoTB(662, 134, 40) + `<text class="pn" x="662" y="127">TB1</text>`;
  s += Y23 ? photoTB(640, 768, 40) + `<text class="pn" x="640" y="806">TB2</text>` : `<g transform="rotate(90 386 749)">${photoTB(386, 739, 40)}</g><text class="pn" x="364" y="753" style="text-anchor:end">TB2</text>`;
  s += photoTB(685, 768, 40) + `<text class="pn" x="685" y="806">TB3</text>`;
  PIPE.marks.forEach(([t, x, y]) => {
    s += `<circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="#111827" stroke-width="2"/><text class="pn" x="${x}" y="${y + 4.5}">${t}</text>`;
  });
  return `<svg class="pipes" viewBox="${Y23 ? 255 : 220} 60 800 800" role="img" aria-label="배관 및 기구 배치도">${s}</svg>`;
}
