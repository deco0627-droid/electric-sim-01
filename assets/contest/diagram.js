/* 시퀀스 회로도(단자 번호 포함). 제어회로는 LADDER 데이터를 그대로 그린다. */
const pinText = id => {
  if (!id) return "";
  const m = id.match(/^TB(\d):(\d+)$/);
  if (m) return (m[1] === "4" ? "상" : "하") + m[2];
  return id.split(":")[1];
};
const D_PATH = (d, node, extra = "") => `<path class="dw ${extra}" data-node="${node}" d="${d}"/>`;
const D_DOT = (x, y, node) => `<circle class="dd" data-node="${node}" cx="${x}" cy="${y}" r="3.6"/>`;
const D_TEXT = (x, y, t, cls = "dt", anchor = "start") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
const D_TERM = (x, y) => `<circle class="dc" cx="${x}" cy="${y}" r="4"/>`;

/* join: 접점의 아래 끝이 모이는 선(없으면 busY) */
const ART = Y23 ? {
  buses: [["P", "M480 70 H762"], ["T", "M798 70 H852"], ["B", "M888 70 H1690"], ["N", "M480 660 H1690"], ["Q", "M670 400 H780"], ["x1", "M960 330 H1070"], ["x1", "M960 330 V430 H1070"]],
  dots: [["P", 560, 70], ["P", 670, 70], ["B", 960, 70], ["B", 1070, 70], ["B", 1190, 70], ["B", 1310, 70], ["B", 1430, 70], ["B", 1560, 70], ["Q", 670, 400], ["x1", 960, 330], ["x1", 960, 430],
    ...[560, 670, 780, 960, 1070, 1190, 1310, 1430, 1560].map(x => ["N", x, 660])],
  busY: { P: 70, T: 70, N: 660, B: 70, Q: 400, x1: 430 }, join: { x1: 330 }
} : {
  buses: [["P", "M480 70 H702"], ["T", "M738 70 H782"], ["B", "M818 70 H1730"], ["N", "M480 660 H1730"], ["x1", "M880 430 H990"], ["x2", "M1110 430 H1220"]],
  dots: [["P", 560, 70], ["P", 650, 70], ["B", 880, 70], ["B", 990, 70], ["B", 1110, 70], ["B", 1220, 70], ["B", 1350, 70], ["B", 1460, 70], ["B", 1600, 70], ["x1", 880, 430], ["x2", 1110, 430]],
  busY: { P: 70, T: 70, N: 660, B: 70, x1: 430, x2: 430 }
};
const round = dev => /^(RL|BZ|PL)/.test(dev);
const flat = kind => kind === "eb" || kind === "hb";   // 가로선 위에 옆으로 그리는 접점
const halfOf = (dev, kind) => kind !== "coil" ? 20 : round(dev) ? 24 : 18;
// 노드마다 위·아래 기구 사이를 세로선으로 잇는다.
function ladderWires() {
  const ends = {};
  LADDER.forEach(([dev, kind, , , n1, n2, x, y], i) => {
    const half = halfOf(dev, kind);
    (ends[n1] ||= []).push({ x: flat(kind) ? x - 18 : x, y: flat(kind) ? y : y - half, i });
    (ends[n2] ||= []).push({ x: flat(kind) ? x + 18 : x, y: flat(kind) ? y : y + half, i });
  });
  const stubs = [];
  const line = (node, x, y1, y2) => stubs.push(D_PATH(`M${x} ${y1} V${y2}`, node));
  Object.entries(ends).forEach(([node, list]) => list.forEach(e => {
    if (flat(LADDER[e.i][1])) return;
    const top = LADDER[e.i][4] === node; // 이 끝이 기구의 위쪽 단자인가
    const bus = (!top && ART.join?.[node]) || ART.busY[node];
    if (bus !== undefined) line(node, e.x, e.y, bus);
    else if (top) {
      const up = list.find(o => LADDER[o.i][5] === node);
      if (up) line(node, e.x, up.y, e.y);
    }
  }));
  return stubs.join("");
}
function controlArt() {
  let s = ART.buses.map(([node, d]) => D_PATH(d, node)).join("") + ladderWires() + ART.dots.map(([n, x, y]) => D_DOT(x, y, n)).join("");
  LADDER.forEach(([dev, kind, p1, p2, , , x, y], i) => {
    const a = pinText(p1), b = pinText(p2);
    s += `<g class="el ${kind}" data-el="${i}">`;
    if (kind === "coil") {
      s += (round(dev) || /^(EOCR|MC|X|T|FR)/.test(dev) ? `<circle class="db" cx="${x}" cy="${y}" r="${round(dev) ? 24 : 27}"/>` : "") + `${D_TEXT(x, y + 5, dev, "dn", "middle")}${D_TEXT(x - 5, y - 30, a, "dp", "end")}${D_TEXT(x - 5, y + 42, b, "dp", "end")}`;
    } else if (kind === "eb") {
      s += `${D_TERM(x - 14, y)}${D_TERM(x + 14, y)}<path class="bar" d="M${x - 18} ${y + 6} H${x + 18}"/><path class="bar" d="M${x - 5} ${y + 1} l10 10 M${x + 5} ${y + 1} l-10 10"/>${D_TEXT(x, y - 12, dev, "dn", "middle")}${D_TEXT(x - 20, y - 6, a, "dp", "end")}${D_TEXT(x + 20, y - 6, b, "dp")}`;
    } else if (kind === "hb") { // PB0: 가로선의 누름 b접점. 누르면 막대가 내려가 끊어진다. 가운데 선은 막대에서 위로 선다
      s += `${D_TERM(x - 14, y)}${D_TERM(x + 14, y)}<g class="move"><path class="bar" d="M${x - 18} ${y + 6} H${x + 18} M${x} ${y + 6} V${y - 8}"/></g>${D_TEXT(x, y - 12, dev, "dn", "middle")}${D_TEXT(x - 20, y - 6, a, "dp", "end")}${D_TEXT(x + 20, y - 6, b, "dp")}`;
    } else {
      const nc = kind === "b", pb = /^PB/.test(dev);
      s += `${D_TERM(x, y - 16)}${D_TERM(x, y + 16)}<g class="move" style="--dx:${nc ? -9 : -13}px"><path class="bar" d="M${x + (nc ? -5 : 9)} ${y - 21} v42"/>`;
      if (kind === "ea") s += `<path class="bar" d="M${x + 4} ${y - 5} l10 10 M${x + 14} ${y - 5} l-10 10"/>`;
      if (kind === "ta") s += `<path class="bar" d="M${x + 14} ${y - 7} l9 7 l-9 7"/>`;
      if (kind === "fa") s += `<path class="bar" d="M${x + 9} ${y - 6} l8 6 l-8 6 l-8 -6 Z"/>`;
      if (pb) s += `<path class="bar" d="M${x + 9} ${y} h10"/>`;
      s += `</g>${D_TEXT(x + (pb ? 24 : kind === "a" || nc ? 14 : 26), y + 5, dev, "dn")}${D_TEXT(x - 7, y - 20, a, "dp", "end")}${D_TEXT(x - 7, y + 32, b, "dp", "end")}`;
    }
    s += `</g>`;
  });
  return s;
}
const GROUND = (x, y) => `<path class="bar" d="M${x - 13} ${y} h26 M${x - 8} ${y + 6} h16 M${x - 3} ${y + 12} h6"/>`;
/* 주회로: EOCR 아래에서 MC1·MC2로 나뉘어 TB2·TB3의 전동기로 간다 */
function mainArt() {
  const X1 = [70, 110, 150], X2 = [230, 265, 300], ph = ["l1", "l2", "l3"];
  const wire = (cls, pin, d) => `<path class="dw main ${cls}" data-pin="${pin}" d="${d}"/>`;
  const dot = (x, y) => `<circle class="dd" cx="${x}" cy="${y}" r="3.6"/>`;
  const contacts = (name, xs, y) => xs.map((x, i) => `<g class="el a" data-main="${name}">${D_TERM(x, y - 18)}${D_TERM(x, y + 18)}<path class="bar blade" d="M${x} ${y + 18} L${x + 12} ${y - 18} A6.5 6.5 0 0 0 ${x + 8.3} ${y - 5.5} Z"/>${D_TEXT(x - 5, y - 22, i + 1, "dp", "end")}${D_TEXT(x - 5, y + 32, i + 7, "dp", "end")}</g>`).join("") +
    `<path class="link" d="M${xs[0] + 7} ${y} H${xs[2] + 7}"/>${D_TEXT(xs[0] - 14, y + 4, name, "dn", "end")}`;
  const tbBox = (x, y, w) => `<rect class="tbox" x="${x}" y="${y}" width="${w}" height="24"/>`;
  let s = tbBox(56, 40, 150) + tbBox(56, 508, 150) + tbBox(216, 508, 134) + D_TEXT(70, 16, "3P3W AC 220V (TB1)", "dn") + D_TEXT(40, 56, "TB1", "dn", "end") + D_TEXT(48, 526, "TB2", "dn", "end") + D_TEXT(358, 526, "TB3", "dn");
  X1.forEach((x, i) => {
    const y = 300 + i * 22;
    s += wire(ph[i], pwr(i), `M${x} 52 V190`) + D_TERM(x, 52) + D_TEXT(x, 35, `L${i + 1}`, "dn", "middle") + D_TEXT(x - 4, 74, `상${PWR + i}`, "dp", "end") + D_TEXT(x - 5, 186, i + 1, "dp", "end");
    s += wire(ph[i], `EOCR:${i + 7}`, `M${x} 226 V382`) + D_TEXT(x - 5, 240, i + 7, "dp", "end");
    s += wire(ph[i], `MC2:${i + 1}`, `M${x} ${y} H${X2[i]} V382`) + dot(x, y);
    s += wire(ph[i], `TB5:${6 + i}`, `M${x} 418 V520`) + D_TERM(x, 520) + D_TEXT(x, 498, ["U1", "V1", "W1"][i], "dn", "middle") + D_TEXT(x + 4, 546, `하${6 + i}`, "dp");
    s += wire(ph[i], `TB5:${11 + i}`, `M${X2[i]} 418 V520`) + D_TERM(X2[i], 520) + D_TEXT(X2[i], 498, ["U2", "V2", "W2"][i], "dn", "middle") + D_TEXT(X2[i] + 4, 546, `하${11 + i}`, "dp");
  });
  s += wire("pe", pwr(3), "M192 52 V520 M192 276 H335 V520") + D_TERM(192, 52) + D_TEXT(192, 35, "PE", "dn", "middle") + D_TEXT(188, 74, `상${PWR + 3}`, "dp", "end") + D_TERM(192, 520) + D_TERM(335, 520) + D_TEXT(192, 498, "PE", "dn", "middle") + D_TEXT(335, 498, "PE", "dn", "middle") + D_TEXT(196, 546, "하9", "dp") + D_TEXT(339, 546, "하14", "dp") + dot(192, 276);
  s += `<rect class="db" x="55" y="190" width="112" height="36"/>` + D_TEXT(111, 214, "EOCR", "dn", "middle");
  s += contacts("MC1", X1, 400) + contacts("MC2", X2, 400);
  // 전동기(시험에서는 생략하므로 점선)
  const dash = d => `<path class="dash" d="${d}"/>`;
  s += dash("M70 524 V600 L92 622 M110 524 V613 M150 524 V600 L128 622 M230 524 V600 L247 622 M265 524 V613 M300 524 V600 L283 622 M192 524 V700 M137 640 H192 M335 524 V700 M292 640 H335");
  s += [110, 265].map((x, i) => `<circle class="db dashed" cx="${x}" cy="640" r="27"/>` + D_TEXT(x, 646, `M${i + 1}`, "dn", "middle")).join("") + GROUND(192, 700) + GROUND(335, 700) + dot(192, 640) + dot(335, 640);
  return s + fuseArt(wire, dot);
}
// 퓨즈: F1 → PLC 전원, F2 → 제어회로
function fuseArt(wire, dot) {
  const fz = (x, y, name, a, b) => `<rect class="db" x="${x}" y="${y - 7}" width="34" height="14"/><path class="bar" d="M${x} ${y + 7} L${x + 34} ${y - 7}"/>${D_TEXT(x + 17, y - 11, name, "dn", "middle")}${D_TEXT(x - 4, y - 4, a, "dp", "end")}${D_TEXT(x + 38, y - 4, b, "dp")}`;
  let s = wire("l1", pwr(0), "M70 110 H240 V46 H300") + wire("l3", pwr(2), "M150 140 H255 V74 H300") + dot(70, 110) + dot(150, 140) + dot(240, 110) + dot(255, 140);
  s += wire("l1", "F1:2", "M334 46 H390") + wire("l3", "F1:4", "M334 74 H390") + D_TEXT(394, 50, "PLC:L", "dn") + D_TEXT(394, 78, "PLC:N", "dn") + fz(300, 46, "F1", 1, 2) + fz(300, 74, "", 3, 4);
  s += wire("l1", pwr(0), "M240 110 H320") + wire("l3", pwr(2), "M255 140 H320") + wire("l1", "F2:2", "M354 110 H450 V70 H480") + wire("l3", "F2:4", "M354 140 H470 V660 H480") + fz(320, 110, "F2", 1, 2) + fz(320, 140, "", 3, 4);
  s += wire("pe", "PLC:PE", "M192 168 H214") + D_TEXT(218, 172, "PLC:PE", "dn");
  return s;
}
// 배선 참고 회로도에서 각 단자가 있는 점: [단자, x, y]
function diagramPins() {
  const pins = [];
  LADDER.forEach(([dev, kind, p1, p2, , , x, y]) => {
    const half = halfOf(dev, kind);
    if (p1) pins.push(flat(kind) ? [p1, x - 18, y] : [p1, x, y - half]);
    if (p2) pins.push(flat(kind) ? [p2, x + 18, y] : [p2, x, y + half]);
  });
  [1, 2, 3].forEach((n, i) => {
    const x = [70, 110, 150][i], x2 = [230, 265, 300][i];
    pins.push([pwr(i), x, 52], [`EOCR:${n}`, x, 190], [`EOCR:${n + 6}`, x, 226], [`MC1:${n}`, x, 382], [`MC1:${n + 6}`, x, 418],
      [`MC2:${n}`, x2, 382], [`MC2:${n + 6}`, x2, 418], [`TB5:${6 + i}`, x, 520], [`TB5:${11 + i}`, x2, 520]);
  });
  pins.push([pwr(3), 192, 52], ["TB5:9", 192, 520], ["TB5:14", 335, 520], ["PLC:PE", 214, 168], ["PLC:L", 390, 46], ["PLC:N", 390, 74],
    ["F1:1", 300, 46], ["F1:3", 300, 74], ["F1:2", 334, 46], ["F1:4", 334, 74], ["F2:1", 320, 110], ["F2:3", 320, 140], ["F2:2", 354, 110], ["F2:4", 354, 140]);
  return pins;
}
const diagramSvg = label => `<svg class="seq" viewBox="0 0 1800 730" role="img" aria-label="${label}">${mainArt()}${controlArt()}</svg>`;
