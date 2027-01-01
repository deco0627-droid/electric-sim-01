/* 시퀀스 회로도(단자 번호 포함). 제어회로는 LADDER 데이터를 그대로 그린다. */
const pinText = id => {
  if (!id) return "";
  const m = id.match(/^TB(\d)[A-Z]*:(\d+)$/);
  if (m) return (m[1] === "4" ? "상" : "하") + m[2];
  return id.split(":")[1];
};
const D_PATH = (d, node, extra = "") => `<path class="dw ${extra}" data-node="${node}" d="${d}"/>`;
const D_DOT = (x, y, node) => `<circle class="dd" data-node="${node}" cx="${x}" cy="${y}" r="3.6"/>`;
const D_TEXT = (x, y, t, cls = "dt", anchor = "start") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
const D_TERM = (x, y) => `<circle class="dc" cx="${x}" cy="${y}" r="4"/>`;

// 제어회로의 가로선·갈래 (과제별): 가로선, 접속점, 노드의 가로선 높이, 따로 긋는 선
const ART = {
  1: {
    buses: [
      ["P", "M480 70 H672"], ["T", "M708 70 H1840"], ["N", "M480 660 H1840"],
      ["Q", "M580 560 H645"], ["A", "M1085 190 H1165"], ["B", "M1005 300 H1165"], ["C", "M1085 485 H1165"],
      ["D", "M1255 300 H1415"], ["E", "M1335 430 H1415 M1415 540 H1485"]
    ],
    dots: [["P", 510, 70], ["P", 580, 70], ["A", 1085, 190], ["A", 1165, 190], ["B", 1085, 300], ["C", 1085, 485], ["D", 1255, 300], ["D", 1335, 300], ["E", 1415, 430], ["E", 1415, 540], ["Q", 580, 560]],
    busY: { P: 70, T: 70, N: 660, Q: 560, A: 190, B: 300, C: 485, D: 300 },
    extra: [["Q", "M580 160 V560"], ["C", "M1085 485 V510"], ["E", "M1415 430 V540"]]
  },
  2: {
    buses: [
      ["P", "M480 70 H672"], ["T", "M708 70 H1845"], ["N", "M480 660 H1845"],
      ["Q", "M580 560 H645"], ["A", "M1055 190 H1135"], ["B", "M1055 300 H1135"],
      ["D", "M1225 300 H1455"], ["E", "M1375 430 H1455"]
    ],
    dots: [["P", 510, 70], ["P", 580, 70], ["Q", 580, 560], ["A", 1055, 190], ["A", 1135, 190], ["B", 1055, 300], ["B", 1135, 300], ["D", 1295, 300], ["D", 1375, 300], ["E", 1455, 430]],
    busY: { P: 70, T: 70, N: 660, Q: 560, A: 190, B: 300, D: 300, E: 430 },
    extra: []
  },
  3: {
    buses: [
      ["P", "M480 70 H672"], ["T", "M708 70 H1860"], ["N", "M480 660 H1860"],
      ["A", "M760 190 H840"], ["B", "M660 300 H1230"], ["C", "M730 430 H800"], ["D", "M885 540 H955"],
      ["E", "M1050 430 H1135"], ["F", "M1230 430 H1315"], ["G", "M1420 300 H1580"], ["H", "M1500 485 H1580"]
    ],
    dots: [["P", 510, 70], ["P", 580, 70], ["A", 760, 190], ["A", 840, 190], ["B", 730, 300], ["B", 760, 300], ["B", 800, 300], ["B", 955, 300], ["B", 1050, 300], ["C", 730, 430], ["D", 955, 540], ["E", 1050, 430], ["F", 1230, 430], ["G", 1450, 300], ["G", 1500, 300], ["H", 1500, 485]],
    busY: { P: 70, T: 70, N: 660, A: 190, B: 300, C: 430, D: 540, E: 430, F: 430, G: 300, H: 485 },
    extra: [],
    link: "M1069 370 H1216 M1439 440 H1486"
  }
}[TASK];

const round = dev => /^(PL|BZ)/.test(dev);
// 노드마다 위·아래 기구 사이를 세로선으로 잇는다.
function ladderWires() {
  const ends = {};
  LADDER.forEach(([, kind, , , n1, n2, x, y], i) => {
    const half = kind !== "coil" ? 20 : round(LADDER[i][0]) ? 24 : 18, flat = kind === "eb";
    (ends[n1] ||= []).push({ x: flat ? x - 18 : x, y: flat ? y : y - half, i });
    (ends[n2] ||= []).push({ x: flat ? x + 18 : x, y: flat ? y : y + half, i });
  });
  const stubs = [];
  const line = (node, x, y1, y2) => stubs.push(D_PATH(`M${x} ${y1} V${y2}`, node));
  Object.entries(ends).forEach(([node, list]) => list.forEach(e => {
    const [, kind] = LADDER[e.i];
    if (kind === "eb") return;
    const top = list.length && LADDER[e.i][4] === node; // 이 끝이 기구의 위쪽 단자인가
    const bus = ART.busY[node];
    if (node === "E" && TASK === 1) line(node, e.x, e.y, top ? 540 : 430);
    else if (bus !== undefined) line(node, e.x, e.y, bus);
    else if (top) { // 같은 노드의 위 기구와 잇는다
      const up = list.find(o => LADDER[o.i][5] === node);
      if (up) line(node, e.x, up.y, e.y);
    }
  }));
  return stubs.join("") + ART.extra.map(([node, path]) => D_PATH(path, node)).join("");
}

function controlArt() {
  let s = ART.buses.map(([node, d]) => D_PATH(d, node)).join("") + ladderWires() + ART.dots.map(([n, x, y]) => D_DOT(x, y, n)).join("");
  LADDER.forEach(([dev, kind, p1, p2, , , x, y], i) => {
    const a = pinText(p1), b = pinText(p2);
    s += `<g class="el ${kind}" data-el="${i}">`;
    if (kind === "coil") {
      s += (round(dev) ? `<circle class="db" cx="${x}" cy="${y}" r="24"/>` : `<rect class="db" x="${x - 27}" y="${y - 18}" width="54" height="36" rx="2"/>`) + `${D_TEXT(x, y + 5, dev, "dn", "middle")}${D_TEXT(x - 4, y - 28, a, "dp", "end")}${D_TEXT(x - 4, y + 38, b, "dp", "end")}`;
    } else if (kind === "eb") {
      s += `${D_TERM(x - 14, y)}${D_TERM(x + 14, y)}<path class="bar" d="M${x - 18} ${y + 6} H${x + 18}"/><path class="bar" d="M${x - 5} ${y + 1} l10 10 M${x + 5} ${y + 1} l-10 10"/>${D_TEXT(x, y - 12, dev, "dn", "middle")}${D_TEXT(x - 20, y - 6, a, "dp", "end")}${D_TEXT(x + 20, y - 6, b, "dp")}`;
    } else {
      const nc = kind === "b" || kind === "tb";
      s += `${D_TERM(x, y - 16)}${D_TERM(x, y + 16)}<g class="move" style="--dx:${nc ? -9 : -13}px"><path class="bar" d="M${x + (nc ? -5 : 9)} ${y - 21} v42"/>`;
      if (kind === "ea") s += `<path class="bar" d="M${x + 4} ${y - 5} l10 10 M${x + 14} ${y - 5} l-10 10"/>`;
      if (kind === "ta" || kind === "tb") s += `<path class="bar" d="M${x + (nc ? -1 : 14)} ${y - 7} l9 7 l-9 7"/>`;
      if (dev === "SEN" || /^LS/.test(dev)) s += `<path class="bar" d="M${x - 11} ${y - 21} v42 M${x - 11} ${y - 21} h6 M${x - 11} ${y + 21} h6"/>`;
      // 누름버튼은 막대 가운데에서 오른쪽으로 짧은 선, 셀렉터는 그 끝에 꺾쇠. 막대와 함께 움직인다.
      const ss = /^SS/.test(dev), pb = /^PB/.test(dev);
      if (ss || pb) s += `<path class="bar" d="M${x + (nc ? -5 : 9)} ${y} h${nc ? 22 : 10}${ss ? " l-6 6" : ""}"/>`;
      // 2단으로 묶인 셀렉터는 시험지처럼 이름을 한 번만 적는다: SS1은 왼쪽 칸의 왼쪽, SS2는 오른쪽 칸의 오른쪽.
      const label = TASK === 3 && ss ? (LADDER.some((e, j) => j > i && e[0] === dev) ? "" : D_TEXT(x + 24, y + 5, dev, "dn")) : dev === "SS1" ? (x < 800 ? D_TEXT(x - 12, y + 5, dev, "dn", "end") : "") : dev === "SS2" && x < 800 ? "" :
        D_TEXT(x + (ss || pb ? 24 : kind === "a" || kind === "b" ? 14 : 22), y + 5, dev, "dn");
      s += `</g>${label}${D_TEXT(x - 7, y - 20, a, "dp", "end")}${D_TEXT(x - 7, y + 30, b, "dp", "end")}`;
    }
    s += `</g>`;
  });
  s += `<path class="link" d="${ART.link || "M769 140 H821 M758 240 H844"}"/>`;
  return s;
}

/* 주회로: 선은 [상, 단자 목록(이 선이 살아 있는지 볼 단자), 경로] */
function mainArt() {
  const X = { TB: [70, 110, 150], MC1: [70, 110, 150], MC3: [70, 110, 150], MC2: [230, 265, 300], MC4: [375, 405, 435] };
  const wire = (cls, pin, d) => `<path class="dw main ${cls}" data-pin="${pin}" d="${d}"/>`;
  const dot = (x, y) => `<circle class="dd" cx="${x}" cy="${y}" r="3.6"/>`;
  const contacts = (name, xs, y) => xs.map((x, i) => `<g class="el a" data-main="${name}">${D_TERM(x, y - 18)}${D_TERM(x, y + 18)}<path class="bar blade" d="M${x} ${y + 18} L${x + 12} ${y - 18} A6.5 6.5 0 0 0 ${x + 8.3} ${y - 5.5} Z"/>${D_TEXT(x - 5, y - 22, i + 1, "dp", "end")}${D_TEXT(x - 5, y + 32, i + 7, "dp", "end")}</g>`).join("") +
    `<path class="link" d="M${xs[0] + 7} ${y} H${xs[2] + 7}"/>${D_TEXT(xs[0] - 14, y + 4, name, "dn", "end")}`;
  if (TASK === 3) return mainArt3(wire, dot, contacts);
  let s = D_TEXT(70, 24, "220V 3상 전원 (TB1)", "dn") + D_TEXT(40, 56, "TB1", "dn", "end");
  X.TB.forEach((x, i) => {
    const ph = ["l1", "l2", "l3"][i];
    s += wire(ph, `TB4A:${i + 1}`, `M${x} 52 V190`) + D_TERM(x, 52) + D_TEXT(x, 44, `L${i + 1}`, "dn", "middle") + D_TEXT(x - 5, 74, `상${i + 1}`, "dp", "end") + D_TEXT(x - 5, 186, i + 1, "dp", "end");
    s += wire(ph, `EOCR:${i + 7}`, `M${x} 226 V262`) + D_TEXT(x - 5, 240, i + 7, "dp", "end") + wire(ph, `MC1:${i + 7}`, `M${x} 298 V432`) + wire(ph, `MC3:${i + 7}`, `M${x} 468 V640`) + D_TERM(x, 640) + D_TEXT(x, 618, ["U1", "V1", "W1"][i], "dn", "middle") + D_TEXT(x - 4, 602, `하${i + 1}`, "dp", "end");
  });
  s += wire("pe", "TB4A:4", "M192 52 V640 M192 330 H335 V640") + D_TERM(192, 52) + D_TEXT(192, 44, "PE", "dn", "middle") + D_TEXT(188, 74, "상4", "dp", "end") + D_TERM(192, 640) + D_TERM(335, 640) + D_TEXT(192, 618, "PE", "dn", "middle") + D_TEXT(335, 618, "PE", "dn", "middle") + D_TEXT(188, 602, "하4", "dp", "end") + D_TEXT(331, 602, "하4", "dp", "end") + dot(192, 330);
  s += `<rect class="db" x="55" y="190" width="112" height="36"/>` + D_TEXT(111, 214, "EOCR", "dn", "middle");
  // MC2·MC4 분기
  X.MC2.forEach((x, i) => {
    const ph = ["l1", "l2", "l3"][i], y = 350 + i * 18, out = 520 + i * 20;
    s += wire(ph, `MC1:${i + 7}`, `M${X.MC1[i]} ${y} H${x} V432`) + dot(X.MC1[i], y);
    s += wire(ph, `MC2:${i + 7}`, `M${x} 468 V640`) + D_TERM(x, 640) + D_TEXT(x, 618, ["U2", "V2", "W2"][i], "dn", "middle") + D_TEXT(x - 4, 602, `하${i + 1}`, "dp", "end");
    s += wire(ph, `MC2:${i + 7}`, `M${x} ${out} H${X.MC4[i]} V468`) + dot(x, out);
    s += wire("l2", `MC4:${i + 1}`, `M${X.MC4[i]} 432 V388`);
  });
  s += wire("l2", "MC4:1", "M375 388 H435") + dot(405, 388);
  s += contacts("MC1", X.MC1, 280) + contacts("MC3", X.MC3, 450) + contacts("MC2", X.MC2, 450) + contacts("MC4", X.MC4, 450);
  // 단자대 테두리와 그 아래 리액터·전동기(시험에서는 생략하므로 점선)
  const tbBox = (x, y, w) => `<rect class="tbox" x="${x}" y="${y}" width="${w}" height="24"/>`;
  const dash = d => `<path class="dash" d="${d}"/>`, ground = (x, y) => `<path class="bar" d="M${x - 13} ${y} h26 M${x - 8} ${y + 6} h16 M${x - 3} ${y + 12} h6"/>`;
  s = tbBox(56, 40, 150) + tbBox(56, 628, 150) + tbBox(216, 628, 134) + D_TEXT(48, 646, "TB2", "dn", "end") + D_TEXT(358, 646, "TB3", "dn") + s;
  const coil = x => dash(`M${x} 644 V684 a7 7 0 0 1 0 14 a7 7 0 0 1 0 14 a7 7 0 0 1 0 14`);
  s += coil(230) + coil(265) + coil(300) + `<rect class="dash" x="214" y="678" width="106" height="54"/>` + D_TEXT(352, 710, "L", "dn");
  s += dash("M230 726 V748 H70 M265 726 V762 H110 M300 726 V776 H150 M335 644 V760 M320 705 H335");
  s += dash("M70 644 V788 L90 806 M110 644 V791 M150 644 V788 L130 806 M192 644 V850 M135 816 H192") + dot(70, 748) + dot(110, 762) + dot(150, 776) + dot(192, 816) + dot(335, 705);
  s += `<circle class="db dashed" cx="110" cy="816" r="25"/>` + D_TEXT(110, 822, "M", "dn", "middle") + ground(335, 760) + ground(192, 850);
  return s + fuseArt(wire, dot);
}
const GROUND = (x, y) => `<path class="bar" d="M${x - 13} ${y} h26 M${x - 8} ${y + 6} h16 M${x - 3} ${y + 12} h6"/>`;
// 퓨즈: F1 → PLC 전원, F2 → 제어회로 (모든 과제 공통)
function fuseArt(wire, dot) {
  let s = "";
  const fz = (x, y, name, a, b) => `<rect class="db" x="${x}" y="${y - 7}" width="34" height="14"/><path class="bar" d="M${x} ${y + 7} L${x + 34} ${y - 7}"/>${D_TEXT(x + 17, y - 11, name, "dn", "middle")}${D_TEXT(x - 4, y - 4, a, "dp", "end")}${D_TEXT(x + 38, y - 4, b, "dp")}`;
  s += wire("l1", "TB4A:1", "M70 110 H240 V46 H300") + wire("l3", "TB4A:3", "M150 140 H255 V74 H300") + dot(70, 110) + dot(150, 140) + dot(240, 110) + dot(255, 140);
  s += wire("l1", "F1:2", "M334 46 H390") + wire("l3", "F1:4", "M334 74 H390") + D_TEXT(394, 50, "PLC:L", "dn") + D_TEXT(394, 78, "PLC:N", "dn") + fz(300, 46, "F1", 1, 2) + fz(300, 74, "", 3, 4);
  s += wire("l1", "TB4A:1", "M240 110 H320") + wire("l3", "TB4A:3", "M255 140 H320") + wire("l1", "F2:2", "M354 110 H450 V70 H480") + wire("l3", "F2:4", "M354 140 H470 V660 H480") + fz(320, 110, "F2", 1, 2) + fz(320, 140, "", 3, 4);
  // PLC 접지
  s += wire("pe", "PLC:PE", "M192 168 H214") + D_TEXT(218, 172, "PLC:PE", "dn");
  return s;
}
/* 3번 주회로: MC1 정, MC2 역(전원 상 교체), MC4 Δ, MC3 Y. TB2=U·V·W, TB3=X·Y·Z */
function mainArt3(wire, dot, contacts) {
  const X1 = [70, 110, 150], X2 = [230, 265, 300], X3 = [370, 405, 440], ph = ["l1", "l2", "l3"];
  const tbBox = y => `<rect class="tbox" x="56" y="${y}" width="150" height="24"/>`, dash = d => `<path class="dash" d="${d}"/>`;
  let s = tbBox(40) + tbBox(428) + tbBox(708) + D_TEXT(70, 24, "220V 3상 전원 (TB1)", "dn") + D_TEXT(40, 56, "TB1", "dn", "end") + D_TEXT(48, 446, "TB2", "dn", "end") + D_TEXT(48, 726, "TB3", "dn", "end");
  X1.forEach((x, i) => {
    s += wire(ph[i], `TB4A:${i + 1}`, `M${x} 52 V190`) + D_TERM(x, 52) + D_TEXT(x, 44, `L${i + 1}`, "dn", "middle") + D_TEXT(x - 5, 74, `상${i + 1}`, "dp", "end") + D_TEXT(x - 5, 186, i + 1, "dp", "end");
    s += wire(ph[i], `EOCR:${i + 7}`, `M${x} 226 V282`) + D_TEXT(x - 5, 240, i + 7, "dp", "end");
    s += wire(ph[i], `MC1:${i + 7}`, `M${x} 318 V440`) + D_TERM(x, 440) + D_TEXT(x, 466, "UVW"[i], "dn", "middle") + D_TEXT(x - 4, 424, `하${i + 1}`, "dp", "end");
    s += D_TERM(x, 720) + D_TEXT(x, 704, "XYZ"[i], "dn", "middle") + D_TEXT(x - 4, 746, `하${i + 1}`, "dp", "end");
  });
  // MC2는 L1과 L3를 바꿔 받는다
  [[150, 238, 230, "l3", "EOCR:9"], [110, 250, 265, "l2", "EOCR:8"], [70, 262, 300, "l1", "EOCR:7"]].forEach(([from, y, to, c, pin]) => { s += wire(c, pin, `M${from} ${y} H${to} V282`) + dot(from, y); });
  // MC2 출력은 U·V·W에 합치고, 같은 선이 MC4(Δ)로 내려간다
  X2.forEach((x, i) => {
    const y = 350 + i * 14;
    s += wire(ph[i], `MC2:${i + 7}`, `M${x} 318 V${y} H${X1[i]}`) + wire(ph[i], `MC4:${i + 1}`, `M${x} ${y} V482`) + dot(X1[i], y) + dot(x, y);
  });
  // MC4(Δ) 출력: U→Z, V→X, W→Y. MC3(Y)는 위를 묶고 아래를 같은 선에 잇는다
  [[230, 150, 752, "l1", 7], [265, 70, 772, "l2", 8], [300, 110, 792, "l3", 9]].forEach(([x, to, y, c, n], i) => {
    const join = 560 + i * 18;
    s += wire(c, `MC4:${n}`, `M${x} 518 V${y} H${to} V720`) + wire(c, `MC3:${n}`, `M${X3[i]} 518 V${join} H${x}`) + dot(x, join);
  });
  s += wire("l2", "MC3:1", "M370 482 V455 H440 V482 M405 455 V482") + dot(405, 455);
  s += wire("pe", "TB4A:4", "M192 52 V440") + D_TERM(192, 52) + D_TEXT(192, 44, "PE", "dn", "middle") + D_TEXT(188, 74, "상4", "dp", "end") + D_TERM(192, 440) + D_TEXT(192, 466, "PE", "dn", "middle") + D_TEXT(188, 424, "하4", "dp", "end") + D_TERM(192, 720) + D_TEXT(192, 704, "SP", "dn", "middle");
  s += `<rect class="db" x="55" y="190" width="112" height="36"/>` + D_TEXT(111, 214, "EOCR", "dn", "middle");
  s += contacts("MC1", X1, 300) + contacts("MC2", X2, 300) + contacts("MC4", X2, 500) + contacts("MC3", X3, 500);
  // 전동기(시험에서는 생략하므로 점선)
  s += dash("M70 444 V540 L92 562 M110 444 V553 M150 444 V540 L128 562 M70 716 V620 L92 598 M110 716 V607 M150 716 V620 L128 598 M192 444 V640 M137 580 H192") +
    `<circle class="db dashed" cx="110" cy="580" r="27"/>` + D_TEXT(110, 586, "M", "dn", "middle") + GROUND(192, 640) + dot(192, 580);
  return s + fuseArt(wire, dot);
}
// 배선 참고 회로도에서 각 단자가 있는 점: [단자, x, y] (한 단자가 여러 곳에 나올 수 있다)
function diagramPins() {
  const pins = [];
  LADDER.forEach(([dev, kind, p1, p2, , , x, y]) => {
    const half = kind !== "coil" ? 20 : round(dev) ? 24 : 18;
    if (p1) pins.push(kind === "eb" ? [p1, x - 18, y] : [p1, x, y - half]);
    if (p2) pins.push(kind === "eb" ? [p2, x + 18, y] : [p2, x, y + half]);
  });
  [1, 2, 3].forEach((n, i) => {
    if (TASK === 3) {
      const x = [70, 110, 150][i], x2 = [230, 265, 300][i], x3 = [370, 405, 440][i];
      pins.push([`TB4A:${n}`, x, 52], [`EOCR:${n}`, x, 190], [`EOCR:${n + 6}`, x, 226], [`MC1:${n}`, x, 282], [`MC1:${n + 6}`, x, 318],
        [`MC2:${n}`, x2, 282], [`MC2:${n + 6}`, x2, 318], [`MC4:${n}`, x2, 482], [`MC4:${n + 6}`, x2, 518], [`MC3:${n}`, x3, 482], [`MC3:${n + 6}`, x3, 518],
        [`TB5U:${n}`, x, 440], [`TB5V:${n}`, x, 720]);
      return;
    }
    const x = [70, 110, 150][i], x2 = [230, 265, 300][i], x4 = [375, 405, 435][i];
    pins.push([`TB4A:${n}`, x, 52], [`EOCR:${n}`, x, 190], [`EOCR:${n + 6}`, x, 226], [`MC1:${n}`, x, 262], [`MC1:${n + 6}`, x, 298],
      [`MC3:${n}`, x, 432], [`MC3:${n + 6}`, x, 468], [`MC2:${n}`, x2, 432], [`MC2:${n + 6}`, x2, 468], [`MC4:${n}`, x4, 432], [`MC4:${n + 6}`, x4, 468],
      [`TB5U:${n}`, x, 640], [`TB5V:${n}`, x2, 640]);
  });
  pins.push(["TB4A:4", 192, 52], ...(TASK === 3 ? [["TB5U:4", 192, 440]] : [["TB5U:4", 192, 640], ["TB5V:4", 335, 640]]), ["PLC:PE", 214, 168], ["PLC:L", 390, 46], ["PLC:N", 390, 74],
    ["F1:1", 300, 46], ["F1:3", 300, 74], ["F1:2", 334, 46], ["F1:4", 334, 74], ["F2:1", 320, 110], ["F2:3", 320, 140], ["F2:2", 354, 110], ["F2:4", 354, 140]);
  return pins;
}
const diagramSvg = label => `<svg class="seq" viewBox="0 0 1900 872" role="img" aria-label="${label}">${mainArt()}${controlArt()}</svg>`;
