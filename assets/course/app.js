const $ = q => document.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const line = (x1, y1, x2, y2, cls = "w", extra = "") => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
const text = (x, y, t, size = 14, anchor = "start") => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${t}</text>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#111827"/>`;
const ring = (x, y, r = 4) => `<circle class="sym" cx="${x}" cy="${y}" r="${r}"/>`;

let p = PROBLEMS[0], sol = { v: {}, h: [] }, history = [], tool = "PB1:a";
const store = () => `course_sample_${p.id}`;

/* ── 시퀀스 회로도 ── */
const KIND_NAME = { a: "a접점", b: "b접점", ta: "한시 a접점", tb: "한시 b접점" };
const used = d => p.parts.some(e => e[0] === d) || p.choices.some(c => c.startsWith(d + ":"));

/* 접점: 세로 (x,y)~(x,y+60). moved = 동작해서 상태가 바뀜 */
function contact(d, k, x, y, moved) {
  // SS의 수동(M) 접점은 가동편을 왼쪽에 그린다(자동 A 접점과 마주 보는 모양)
  const manual = d === "SS" && x >= 600;
  const nc = k === "b" || k === "tb", dx = (nc ? (moved ? 10 : -5) : (moved ? -10 : 9)) * (manual ? -1 : 1);
  let s = line(x, y, x, y + 11) + line(x, y + 49, x, y + 60) + ring(x, y + 15) + ring(x, y + 45);
  const bx = x + (nc ? dx : dx);
  const limit = d.startsWith("LS"); // 리미트 스위치의 가동편은 직사각형만 그린다
  if (!limit) s += line(bx, y + 9, bx, y + 51, "bar2");
  if (d === "EOCR") s += `<path class="bar2" d="M${bx - 5} ${y + 25} l10 10 M${bx + 5} ${y + 25} l-10 10"/>`;
  if (k === "ta" || k === "tb") s += `<path class="bar2" d="M${bx} ${y + 23} l8 7 l-8 7"/>`;
  if (d === "FR") s += `<path d="M${bx - 7} ${y + 30} l7 -7 7 7 -7 7z" fill="#111827"/>`;
  if (d.startsWith("PB")) s += line(bx, y + 30, bx + 8, y + 30, "bar2");
  if (limit) s += `<rect class="sym" x="${bx - (bx < x ? 7 : 4)}" y="${y + 12}" width="8" height="36"/>`;
  const label = d === "SS" ? "SS" : d;
  s += text(x + (bx > x ? bx - x : 0) + 11, y + 35, label, 14);
  if (d === "SS") s += manual ? text(x + 10, y + 52, "M", 13) : text(x - 10, y + 50, "A", 13, "end");
  return s;
}
function part([d, k, x, y], moved) {
  if (k === "coil") {
    const body = d === "BZ"
      ? `<rect class="sym" x="${x - 20}" y="${y + 12}" width="36" height="36"/><path class="bar2" d="M${x + 16} ${y + 16} l8 32"/>`
      : /^(RL|WL|YL|GL)/.test(d) ? `<circle class="sym" cx="${x}" cy="${y + 30}" r="23"/>`
      : `<rect class="sym" x="${x - 27}" y="${y + 12}" width="54" height="36" rx="2"/>`;
    return line(x, y, x, y + 8) + line(x, y + 52, x, y + 60) + body + text(d === "BZ" ? x - 2 : x, y + 35, d, d.length > 3 ? 12 : 14, "middle");
  }
  if (k === "hb") { // EOCR b접점 (가로)
    const by = y + (moved ? -8 : 5);
    return line(x, y, x + 11, y) + line(x + 49, y, x + 60, y) + ring(x + 15, y) + ring(x + 45, y) + line(x + 9, by, x + 51, by, "bar2")
      + `<path class="bar2" d="M${x + 25} ${by - 5} l10 10 M${x + 35} ${by - 5} l-10 10"/>` + text(x + 30, y - 14, d, 14, "middle");
  }
  return contact(d, k, x, y, moved);
}

/* 주회로(고정 그림). 전동기만 운전 상태를 표시한다. */
function mainCircuit(on = {}, pins = false, cls = () => "") {
  // 선 번호 = 제어판 주회로 결선망 번호(panel-core의 main 순서), "P"·"N" = 퓨즈 뒤 제어 모선
  const X = [-300, -270, -240, -210];
  const wl = (k, x1, y1, x2, y2) => line(x1, y1, x2, y2, "w" + cls(k));
  const wp = (k, d, extra = "") => `<path class="w${cls(k)}" d="${d}" ${extra}/>`;
  let s = text(-345, 45, "TB1", 14) + `<rect class="sym" x="-312" y="28" width="114" height="26"/>` + X.map(x => ring(x, 41)).join("");
  ["갈", "흑", "회", "녹-황"].forEach((t, n) => { s += text(X[n] + 4, 70, t, 11); });
  s += text(-355, 135, "MCCB", 14);
  X.slice(0, 3).forEach((x, n) => { s += wl(n, x, 54, x, 112) + ring(x, 116) + ring(x, 148) + `<path class="w" d="M${x} 116 q18 16 0 32"/>` + wl(4 + n, x, 152, x, 260) + wl(7 + n, x, 300, x, 400); });
  s += line(-300, 132, -224, 132, "w", `stroke-dasharray="4 4"`);
  // 퓨즈 → 제어 모선
  s += wp(4, "M-300 175 H-110") + wp("P", "M-76 175 H30 V80") + wp(6, "M-240 205 H-110") + wp("N", "M-76 205 H10 V620 H30") + dot(-300, 175) + dot(-240, 205);
  [175, 205].forEach(y => { s += `<rect class="sym" x="-110" y="${y - 8}" width="34" height="16"/>` + line(-110, y, -76, y); });
  s += text(-93, 160, "FUSE", 13, "middle");
  s += wl(3, -210, 54, -210, 580) + `<rect class="sym" x="-318" y="260" width="125" height="40"/>` + text(-255, 286, "EOCR", 17, "middle");
  const X2 = [-150, -120, -90];
  s += wp(7, "M-300 330 H-150 V400") + wp(8, "M-270 345 H-120 V400") + wp(9, "M-240 360 H-90 V400") + wp(3, "M-210 315 H-60 V580");
  s += dot(-300, 330) + dot(-270, 345) + dot(-240, 360) + dot(-210, 315);
  [[X.slice(0, 3), "MC1", -355], [X2, "MC2", -193]].forEach(([xs, name, tx]) => {
    const hot = on[name];
    xs.forEach((x, n) => {
      const blade = hot ? `M${x} 440 L${x} 405 A6.5 6.5 0 0 0 ${x} 418 Z` : `M${x} 440 L${x + 12} 404 A6.5 6.5 0 0 0 ${x + 8.3} 416.5 Z`;
      s += ring(x, 404) + ring(x, 440) + `<path class="bar2" d="${blade}" style="stroke-linejoin:round"/>` + wl((name === "MC1" ? 10 : 13) + n, x, 444, x, 580);
    });
    s += line(xs[0] + 7, 422, xs[2] + 7, 422, "w", `stroke-dasharray="4 4" style="stroke-width:1.2"`);
    s += text(tx, 428, name, 14);
  });
  [[X.slice(0, 3).concat(-210), "TB2", -355, ["U1", "V1", "W1"], "M1", -270, "MC1"], [X2.concat(-60), "TB3", -38, ["U2", "V2", "W2"], "M2", -120, "MC2"]].forEach(([xs, name, tx, lab, m, mx, mc]) => {
    s += text(tx, 590, name, 14) + `<rect class="sym" x="${xs[0] - 12}" y="572" width="${xs[3] - xs[0] + 24}" height="26"/>`;
    xs.forEach(x => { s += ring(x, 585); });
    lab.concat("PE").forEach((t, n) => { s += text(xs[n] + 3, 568, t, 10); });
    xs.slice(0, 3).forEach((x, n) => { s += wl((mc === "MC1" ? 10 : 13) + n, x, 598, mx, 640); });
    s += `<circle class="sym" cx="${mx}" cy="648" r="28" style="${(on[m] ?? on[mc]) ? "fill:#fde047" : ""}"/>` + text(mx, 654, m, 17, "middle") + wl(3, xs[3], 598, xs[3], 648) + wl(3, xs[3], 648, mx + 28, 648);
  });
  if (pins) {
    const n = (x, y, t) => { s += `<text class="pn" x="${x}" y="${y}" font-size="11" text-anchor="end">${t}</text>`; };
    X.slice(0, 3).forEach((x, i) => { n(x - 3, 112, i + 1); n(x - 3, 165, i + 4); n(x - 3, 255, i + 1); n(x - 3, 312, i + 7); });
    [X.slice(0, 3), X2].forEach(xs => xs.forEach((x, i) => { n(x - 3, 396, i + 1); n(x - 3, 458, i + 7); }));
    n(-111, 170, 1); n(-66, 170, 2); n(-111, 220, 3); n(-66, 220, 4);
  }
  return s;
}

/* 접속점: 세 갈래 이상 만나는 곳에만 점 */
function dots(segs) {
  const pts = new Map();
  segs.forEach(([a, b, c, d]) => { pts.set(a + "," + b, [a, b]); pts.set(c + "," + d, [c, d]); });
  let s = "";
  pts.forEach(([x, y]) => {
    const dirs = new Set();
    segs.forEach(([x1, y1, x2, y2]) => {
      if (x < Math.min(x1, x2) || x > Math.max(x1, x2) || y < Math.min(y1, y2) || y > Math.max(y1, y2)) return;
      [[x1, y1], [x2, y2]].forEach(([ex, ey]) => { if (ex !== x || ey !== y) dirs.add(Math.sign(ex - x) + "," + Math.sign(ey - y)); });
    });
    if (dirs.size > 2) s += dot(x, y);
  });
  return s;
}

/* mode: blank(문제) · edit(작성) · full(정답/시뮬레이션). run = {s, i, r} */
function circuit(sheet, mode, run, mark) {
  const net = compile(p, sheet), left = p.box[0] - 35, right = p.box[p.box.length - 1] + 50;
  const main = mark?.main || (run ? k => run.i.power && (typeof k === "number" ? k !== 3 && (k < 10 || run.s[k < 13 ? "MC1" : "MC2"]) : k === "P") ? " hot" : "" : undefined);
  let s = mainCircuit(run?.s, !!mark, main);
  net.wires.forEach(([a, b, c, d]) => { s += line(a, b, c, d, "w" + (run?.r.live(run.net.at([a, b])) ? " hot" : "") + (mark?.done([a, b]) ? " done" : "")); });
  s += dots(net.wires.concat(net.parts.map(e => partEnds(e).flat())));
  net.parts.forEach(e => {
    const [d, k, x] = e;
    const moved = !!run && k !== "coil" && (d === "SS" ? ssClosed(x, run.i) : closed(d, k, run.s, run.i)) !== ["b", "tb", "hb"].includes(k);
    s += `<g class="${k === "coil" ? "coil" : ""}${run && (k === "coil" ? run.s[d] : moved) ? " hot" : ""}">${part(e, moved)}</g>`;
    const nums = mark?.pin(e), pick = mark?.pick?.(e);
    if (nums && pick !== undefined) s += `<g class="pinpick" data-contact="${pick}"><rect x="${e[2] - 30}" y="${e[3]}" width="48" height="60"/>${pn(e[2] - 9, e[3] + 14, nums[0]) + pn(e[2] - 9, e[3] + 56, nums[1])}</g>`;
    else if (nums) s += k === "coil" ? pn(e[2] - 4, e[3] - 2, nums[0]) + pn(e[2] - 4, e[3] + 72, nums[1])
      : k === "hb" ? pn(e[2] + 8, e[3] - 6, nums[0]) + pn(e[2] + 66, e[3] - 6, nums[1]) : pn(e[2] - 9, e[3] + 14, nums[0]) + pn(e[2] - 9, e[3] + 56, nums[1]);
  });
  // SS 연동선, FLS 전극 단자, EOCR 표기
  const ssx = p.parts.filter(e => e[0] === "SS").map(e => e[2]);
  if (ssx.length) s += line(ssx[0] + 45, 110, ssx[1] - 10, 110, "w", `stroke-dasharray="6 5" style="stroke-width:1.2"`);
  const fx = p.parts.find(e => e[0] === "FLS" && e[1] === "coil")?.[2];
  if (fx) { [[3, `M${fx + 27} 541 H${fx + 37} V660`], [17, `M${fx + 27} 553 H${fx + 31} V660`], [16, `M${fx + 20} 562 H${fx + 25} V660`]].forEach(([k, d]) => { s += `<path class="w lead${main ? main(k) : ""}" d="${d}"/>`; });
  s += `<rect class="sym" x="${fx + 11}" y="660" width="40" height="16"/>` + text(fx + 5, 673, "TB4", 13, "end") + text(fx + 31, 690, "E1 E2 E3", 10, "middle"); }
  if (mode !== "full") s += `<rect x="${left}" y="${BOX_Y}" width="${right - left}" height="${ROW * ROWS}" fill="none" stroke="#111827" stroke-width="2.5"/>`;
  if (mode === "edit") {
    for (let c = 0; c < p.box.length; c++) for (let r = 0; r < ROWS; r++)
      s += `<g class="slot" data-slot="${c},${r}"><rect x="${p.box[c] - 32}" y="${BOX_Y + ROW * r + 11}" width="64" height="${ROW - 22}" style="${sheet.v[c + "," + r] ? "fill:transparent;stroke:none" : ""}"/></g>`;
    for (let c = 0; c < p.box.length - 1; c++) for (let l = 0; l <= ROWS; l++) {
      const y = BOX_Y + ROW * l;
      s += `<g class="link" data-link="${c},${l}">${line(p.box[c] + 12, y, p.box[c + 1] - 12, y, "")}<circle cx="${(p.box[c] + p.box[c + 1]) / 2}" cy="${y}" r="3.5"/></g>`;
    }
  }
  return `<svg viewBox="-365 0 ${Math.max(...net.parts.map(e => e[2])) + 450} 700" role="img" aria-label="${p.title} 시퀀스 회로도">${s}</svg>`;
}

const pn = (x, y, t) => `<text class="pn" x="${x}" y="${y}" font-size="11" text-anchor="end">${t}</text>`;

/* ── 배관 및 기구 배치도 (단위 mm, 원점 = 제어함 중심) ── */
const PIPE_NAME = ["PE 전선관", "플렉시블 전선관", "케이블", "금속관"], MARK = "①②③④";
const DEV_LAMP = /^(RL|WL|YL|GL)/;

function station([x, y, names]) {
  const h = names.length * 62 + 14, top = y - h / 2;
  let s = `<rect class="sym" x="${x - 42}" y="${top}" width="84" height="${h}" style="stroke-width:5"/>`;
  names.forEach((n, i) => {
    const cy = top + 38 + i * 62;
    s += ring(x, cy, 23);
    if (DEV_LAMP.test(n)) s += `<path class="bar2" d="M${x - 16} ${cy - 16} l32 32 M${x + 16} ${cy - 16} l-32 32"/>`;
    if (n === "BZ") s += ring(x, cy, 11);
    if (n === "SS") s += line(x - 13, cy - 13, x + 13, cy + 13, "bar2") + text(x - 30, top - 8, "M", 20) + text(x + 14, top - 8, "A", 20);
    if (n === "CAP") s += `<circle cx="${x}" cy="${cy}" r="14" fill="#111827"/>`;
    s += text(x - 52, cy + 8, n, 26, "end");
  });
  return s;
}
function layoutSVG() {
  const L = LAYOUT[p.id];
  let s = "";
  L.pipes.forEach(([, pts]) => { s += `<polyline points="${pts.join(" ")}" fill="none" stroke="#111827" stroke-width="12"/>`; });
  L.pipes.forEach(([type, pts]) => { // 가장 긴 세로 구간 옆에 번호
    const v = pts.slice(1).map((b, n) => [pts[n], b]).filter(([a, b]) => a[0] === b[0]).sort((m, n) => Math.abs(n[0][1] - n[1][1]) - Math.abs(m[0][1] - m[1][1]))[0];
    if (v) s += text(v[0][0] - 24, (v[0][1] + v[1][1]) / 2 + 10, MARK[type - 1], 32, "middle");
  });
  s += `<rect class="sym" x="-200" y="-210" width="400" height="420" style="stroke-width:6"/>` + text(0, -130, "제 어 함", 32, "middle") + text(0, -92, "(400 × 420)", 26, "middle") + `<path class="bar2" d="M-22 -50h44M0 -72v44"/>`;
  PIPE_NAME.forEach((n, i) => { s += text(-140, 20 + i * 42, `${MARK[i]} ${n}`, 26); });
  s += ring(...L.j, 42) + text(L.j[0], L.j[1] + 12, "J", 36, "middle");
  s += L.st.map(station).join("");
  L.tb.forEach(([name, x, y, vert]) => {
    const w = vert ? 30 : 80, h = vert ? 80 : 30;
    s += `<rect class="sym" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" style="stroke-width:4"/>`;
    s += vert ? line(x, y - 40, x, y + 40, "bar2") : line(x - 40, y, x + 40, y, "bar2");
    const before = L.before && name === "TB4"; // 오른쪽에 배관이 지나가면 글자를 왼쪽에
    s += vert ? text(x, y - 52, name, 26, "middle") : text(x + (before ? -52 : 52), y + 9, name, 26, before ? "end" : "start");
  });
  const tick = (x, y) => dot(x, y).replace('r="4"', 'r="8"');
  const dimX = (xs, y) => xs.slice(1).reduce((a, x, n) => a + line(xs[n], y, x, y, "bar2") + text((x + xs[n]) / 2, y - 14, x - xs[n], 26, "middle"), "") + xs.map(x => tick(x, y)).join("");
  s += dimX(L.dx[0], -690) + dimX(L.dx[1], 680);
  L.dy.slice(1).forEach((y, n) => { const short = y - L.dy[n] < 70; s += line(-840, L.dy[n], -840, y, "bar2") + text(-860, (y + L.dy[n]) / 2 + 9, y - L.dy[n], short ? 24 : 26, "end"); });
  s += L.dy.map(y => tick(-840, y)).join("");
  return `<svg viewBox="-950 -740 1800 1450" role="img" aria-label="배관 및 기구 배치도">${s}</svg>`;
}

/* ── 배관 및 기구 배치도(화면용 입체 표현). 좌표는 평면도와 같은 LAYOUT(mm)을 쓴다. 인쇄할 때는 평면도가 나간다. ── */
const PHOTO = { red: ["lamp_red", 225, 240, 112, 132, 90], white: ["lamp_white", 225, 240, 112, 132, 90], green: ["lamp_green", 225, 240, 112, 132, 90], yellow: ["lamp_yellow", 225, 240, 112, 132, 90],
  PB0: ["pb0_front", 225, 240, 112, 132, 89], PB: ["pb1_front", 223, 240, 111, 132, 89], ss: ["ss_front", 221, 237, 109, 128, 91] };
let photoNo = 0;
const inner = (x, y, w, h, view, body) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${view}" preserveAspectRatio="none" style="min-width:0">${body}</svg>`;
function photo(key, cx, cy, r) {
  const [file, w, h, px, py, pr] = PHOTO[key], id = `lp${++photoNo}`;
  return inner(cx - r, cy - r, 2 * r, 2 * r, `${px - pr} ${py - pr} ${2 * pr} ${2 * pr}`, `<clipPath id="${id}"><circle cx="${px}" cy="${py}" r="${pr}"/></clipPath><image href="assets/rail/${file}.jpg" width="${w}" height="${h}" clip-path="url(#${id})"/>`);
}
function yellowBox(x, y, w, h, c = 22) { // 컨트롤 박스 사진을 9조각으로 늘린다
  const part = (dx, dy, dw, dh, view) => inner(dx, dy, dw, dh, view, `<image href="assets/rail/box2.jpg" width="296" height="417"/>`);
  const mw = w - 2 * c, mh = h - 2 * c;
  return `<rect x="${x + 9}" y="${y + 12}" width="${w}" height="${h}" rx="8" fill="#000" opacity=".3"/>` + part(x + c - 1, y + c - 1, mw + 2, mh + 2, "30 195 30 30") +
    part(x + c - 1, y, mw + 2, c, "70 2 150 55") + part(x + c - 1, y + h - c, mw + 2, c, "70 360 150 55") + part(x, y + c - 1, c, mh + 2, "2 100 55 220") + part(x + w - c, y + c - 1, c, mh + 2, "239 100 55 220") +
    part(x, y, c, c, "2 2 55 55") + part(x + w - c, y, c, c, "239 2 55 55") + part(x, y + h - c, c, c, "2 360 55 55") + part(x + w - c, y + h - c, c, c, "239 360 55 55");
}
function photoStrip(cx, cy, vert) { // 4P 단자대
  const w = 104, k = w / 345, h = 187 * k;
  let x = cx - w / 2, s = `<rect x="${x + 6}" y="${cy - h / 2 + 8}" width="${w}" height="${h}" rx="4" fill="#000" opacity=".3"/>`;
  [[5, 65], [70, 214], [599, 66]].forEach(([sx, sw]) => { s += inner(x, cy - h / 2, sw * k + .5, h, `${sx} 8 ${sw} 187`, `<image href="assets/rail/tb10.jpg" width="669" height="207"/>`); x += sw * k; });
  return vert ? `<g transform="rotate(90 ${cx} ${cy})">${s}</g>` : s;
}
const bend = (pts, r = 45) => pts.slice(1, -1).reduce((d, c, i) => {
  const toward = to => { const len = Math.hypot(to[0] - c[0], to[1] - c[1]), k = Math.min(r, len / 2) / len; return [c[0] + (to[0] - c[0]) * k, c[1] + (to[1] - c[1]) * k]; };
  return d + ` L${toward(pts[i])} Q${c} ${toward(pts[i + 2])}`;
}, `M${pts[0]}`) + ` L${pts[pts.length - 1]}`;
function pipe3d([type, pts]) {
  const d = bend(pts);
  const path = (color, w, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
  const shadow = `<g transform="translate(10,14)" opacity=".28">${path("#000", type === 3 ? 18 : 28)}</g>`;
  if (type === 1) return shadow + path("#111827", 28) + path("#4b5563", 21) + path("#9ca3af", 7, `transform="translate(-4,-4)"`);
  if (type === 2) return shadow + path("#1f2937", 28) + path("#94a3b8", 23) + path("#334155", 23, `stroke-dasharray="4 8"`) + path("#f1f5f9", 5, `transform="translate(-4,-4)" opacity=".75"`);
  if (type === 3) return shadow + path("#030712", 18) + path("#374151", 12) + path("#9ca3af", 3, `transform="translate(-3,-3)"`);
  return shadow + path("#475569", 26) + path("#cbd5e1", 20) + path("#f8fafc", 7, `transform="translate(-3,-3)"`) + path("#64748b", 20, `stroke-dasharray="6 150" stroke-dashoffset="-70"`);
}
function layout3dSVG() {
  const L = LAYOUT[p.id];
  const label = (x, y, t, size = 30, anchor = "middle") => `<text class="pl" x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${t}</text>`;
  let s = `<defs><linearGradient id="cab" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f8fafc"/><stop offset="1" stop-color="#cbd5e1"/></linearGradient></defs><rect x="-950" y="-740" width="1800" height="1450" rx="24" fill="#eef2f7"/>`;
  const tick = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#334155"/>`;
  const dimX = (xs, y) => xs.slice(1).reduce((a, x, n) => a + line(xs[n], y, x, y, "dl") + label((x + xs[n]) / 2, y - 14, x - xs[n], 26), "") + xs.map(x => tick(x, y)).join("");
  s += dimX(L.dx[0], -690) + dimX(L.dx[1], 680);
  L.dy.slice(1).forEach((y, n) => { s += line(-840, L.dy[n], -840, y, "dl") + label(-860, (y + L.dy[n]) / 2 + 9, y - L.dy[n], 26, "end"); });
  s += L.dy.map(y => tick(-840, y)).join("") + L.pipes.map(pipe3d).join("");
  // 제어함: 윗면과 옆면이 보이는 상자
  s += `<rect x="-180" y="-188" width="414" height="434" fill="#000" opacity=".22"/><path d="M200 -210 l26 24 V234 L200 210 Z M-200 210 l26 24 H226 L200 210 Z" fill="#64748b"/>
    <rect x="-200" y="-210" width="400" height="420" rx="8" fill="url(#cab)" stroke="#334155" stroke-width="6"/>` +
    [[-176, -186], [176, -186], [-176, 186], [176, 186]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#94a3b8" stroke="#475569" stroke-width="3"/>`).join("") +
    label(0, -125, "제 어 함", 36) + label(0, -85, "(400 × 420)", 28) + `<path d="M-22 -45h44M0 -67v44" stroke="#334155" stroke-width="3"/>` + PIPE_NAME.map((n, i) => label(-145, 25 + i * 42, `${MARK[i]} ${n}`, 27, "start")).join("");
  L.pipes.forEach(([type, pts]) => {
    const v = pts.slice(1).map((b, n) => [pts[n], b]).filter(([a, b]) => a[0] === b[0]).sort((m, n) => Math.abs(n[0][1] - n[1][1]) - Math.abs(m[0][1] - m[1][1]))[0];
    if (v) { const x = v[0][0] - 36, y = (v[0][1] + v[1][1]) / 2; s += `<circle cx="${x}" cy="${y}" r="21" fill="#fff" stroke="#111827" stroke-width="3"/>` + label(x, y + 10, MARK[type - 1].replace(/[①②③④]/, c => "①②③④".indexOf(c) + 1), 28); }
  });
  const oct = "M92 2H266L354 88V284L276 372H90L14 294V88Z", [jx, jy] = L.j;
  s += inner(jx - 50, jy - 54, 100, 108, "14 2 340 370", `<clipPath id="oct3d"><path d="${oct}"/></clipPath><image href="assets/master/octbox.jpg" width="356" height="380" clip-path="url(#oct3d)"/>`) + label(jx, jy + 12, "J", 36);
  L.st.forEach(([x, y, names]) => {
    const h = names.length * 62 + 18, top = y - h / 2;
    s += yellowBox(x - 46, top, 92, h);
    names.forEach((n, i) => {
      const cy = top + 40 + i * 62;
      if (n.startsWith("PB")) s += photo(n === "PB0" ? "PB0" : "PB", x, cy, 27);
      else if (n === "SS") s += photo("ss", x, cy, 27) + label(x - 34, top - 10, "M", 22) + label(x + 34, top - 10, "A", 22);
      else if (n === "BZ") s += photo("PB0", x, cy, 27) + `<circle cx="${x}" cy="${cy}" r="19" fill="#18181b"/>` + [14, 9, 4].map(r => `<circle cx="${x}" cy="${cy}" r="${r}" fill="none" stroke="#71717a" stroke-width="2"/>`).join("");
      else if (n === "CAP") s += `<circle cx="${x}" cy="${cy}" r="25" fill="#3f3f46" stroke="#18181b" stroke-width="4"/><circle cx="${x - 6}" cy="${cy - 6}" r="8" fill="#71717a"/>`;
      else s += photo(n.startsWith("RL") ? "red" : n === "YL" ? "yellow" : n === "GL" ? "green" : "white", x, cy, 27);
      s += label(x - 56, cy + 10, n, 28, "end");
    });
  });
  L.tb.forEach(([name, x, y, vert]) => {
    const before = L.before && name === "TB4";
    s += photoStrip(x, y, vert) + (vert ? label(x, y - 66, name, 28) : label(x + (before ? -66 : 66), y + 10, name, 28, before ? "end" : "start"));
  });
  return `<svg viewBox="-950 -740 1800 1450" role="img" aria-label="배관 및 기구 배치도(입체)">${s}</svg>`;
}

/* ── 제어판 내부 기구 배치도 ── */
function panelSVG() {
  const box = (x, y, w, h, t) => `<rect class="sym" x="${x}" y="${y}" width="${w}" height="${h}"/>` + text(x + w / 2, y + h / 2 + 5, t, 14, "middle");
  let s = `<rect class="sym" x="90" y="30" width="400" height="420" style="stroke-width:4"/>` + box(160, 65, 260, 32, "TB5 (10P+10P)") + box(160, 383, 260, 32, "TB6 (10P+10P)");
  p.panel.forEach((row, r) => {
    const w = d => d === "F" ? 30 : /MC|EOCR/.test(d) ? 62 : 48, total = row.reduce((a, d) => a + w(d) + 8, -8);
    let x = 290 - total / 2;
    row.forEach(d => { s += box(x, (r ? 280 : 160) - 32, w(d), 64, d); x += w(d) + 8; });
  });
  let y = 30;
  [50, 95, 130, 95, 50].forEach(d => { s += line(60, y, 60, y + d, "bar2") + line(48, y, 72, y, "bar2") + text(44, y + d / 2 + 5, d, 14, "end"); y += d; });
  s += line(48, y, 72, y, "bar2") + line(90, 14, 490, 14, "bar2") + line(90, 6, 90, 22, "bar2") + line(490, 6, 490, 22, "bar2") + text(290, 11, "400", 13, "middle");
  return `<svg viewBox="0 0 520 465" style="max-width:560px;margin:auto" role="img" aria-label="제어판 내부 기구 배치도">${s}</svg>`;
}

const LEGEND = {
  TB1: "전원 (단자대 4P)", "TB2, TB3": "전동기 (단자대 4P)", TB4: "플로트레스 (단자대 4P)", "TB5, TB6": "단자대 (10P+10P)", MCCB: "배선용차단기", F: "퓨즈 및 퓨즈홀더",
  EOCR: "EOCR (12P)", "MC1, MC2": "전자접촉기", "X1, X2, X3": "릴레이 (8P)", T: "타이머 (8P)", FR: "플리커릴레이 (8P)", FLS: "플로트레스 스위치 (8P)",
  SS: "셀렉터 스위치 (3단)", PB0: "푸시버튼 스위치 (적색)", "PB1, PB2": "푸시버튼 스위치 (녹색)", "RL1, RL2": "램프 (적색)", WL: "램프 (백색)", YL: "램프 (황색)", GL: "램프 (녹색)", BZ: "부저", CAP: "홀마개", J: "8각 박스"
};
function legend() {
  const inPanel = new Set(p.panel.flat());
  const fixed = /^(TB|MCCB|F$|CAP|J)/;
  const rows = Object.entries(LEGEND).map(([k, v]) => {
    const names = k.split(", ");
    if (k === "TB4" && p.ls) return [k, "리미트 스위치 (단자대 4P)"];
    if (fixed.test(names[0])) return [k, v];
    const have = names.filter(n => inPanel.has(n) || used(n));
    return have.length ? [have.join(", "), v] : null;
  }).filter(Boolean);
  let s = "<table><tr><th>기호</th><th>명칭</th><th>기호</th><th>명칭</th></tr>";
  for (let i = 0; i < rows.length; i += 2) s += "<tr>" + [rows[i], rows[i + 1] || ["", ""]].map(([k, v]) => `<td>${k}</td><td>${v}</td>`).join("") + "</tr>";
  return s + "</table>";
}
const opsHTML = () => {
  const list = a => "<ol>" + a.map(t => `<li>${t}</li>`).join("") + "</ol>";
  const sections = [...(p.sections || [["나) 수동 운전", p.manual], ["다) 자동 운전", p.auto]]), ["라) EOCR 동작", [p.eocr, "EOCR을 리셋하면 제어회로는 초기 상태로 복귀한다."]]];
  return `<h3>4) 제어회로의 동작 사항</h3><p class="note">가) MCCB를 통해 전원을 투입하면 EOCR에 전원이 공급된다. ${p.standby || ""}</p>` + sections.map(([title, a], n) => `<h3>${"나다라마바"[n]}) ${title.replace(/^.\) /, "")}</h3>${list(a)}`).join("");
};
function renderSheet() {
  $("#t-sheet").innerHTML = `
  <div class="paper"><h3>${p.id}형. ${p.title}</h3><h3>1) 배관 및 기구 배치도</h3><div class="view3d">${layout3dSVG()}</div><div class="viewflat">${layoutSVG()}</div><p class="note">※ 치수 기준점은 제어함의 중심으로 한다. (단위 mm)</p></div>
  <div class="paper"><h3>2) 제어판 내부 기구 배치도</h3><div class="view3d">${boardView()}</div><div class="viewflat">${panelSVG()}</div><h3>[ 범 례 ]</h3>${legend()}</div>
  <div class="paper wide"><div class="rot"><h3>3) 시퀀스 회로도 — 동작 사항을 분석하여 빈칸의 회로를 완성하시오.</h3><div class="scroll">${circuit({ v: {}, h: [] }, "blank")}</div>
    <p class="note">${p.ls ? "※ 리미트 스위치 LS1, LS2는 단자대 TB4까지만 배선한다.<br>" : "※ FLS에서 TB4로 배선하는 E1, E2, E3는 보조회로 전선을 사용한다.<br>※ FLS의 보호도체(접지)는 제어판에서 보호도체 회로 전선으로 결선한다.<br>"}※ 본 도면은 연습용으로 임의 구성한 것이다.</p></div></div>
  <div class="paper">${opsHTML()}<p class="printsrc">${$("#fontsrc").textContent}</p></div>`;
}

/* ── 회로 작성 ── */
const chipName = c => c === "wire" ? "｜ 전선" : c === "erase" ? "✂ 지우개" : `${c.split(":")[0]} ${KIND_NAME[c.split(":")[1]]}`;
function renderEdit() {
  $("#editops").innerHTML = opsHTML().replace("<h3>4) 제어회로의 동작 사항</h3>", "");
  $("#palette").innerHTML = [...p.choices, "wire", "erase"].map(c => `<button data-c="${c}" class="${c === tool ? "on" : ""}">${chipName(c)}</button>`).join("");
  $("#editsvg").innerHTML = circuit(sol, "edit");
}
function say(msg, cls = "") { const r = $("#result"); r.innerHTML = msg; r.className = cls; }
function change(fn) {
  history.push(JSON.stringify(sol));
  fn();
  localStorage.setItem(store(), JSON.stringify(sol));
  say("");
  renderEdit();
}
$("#palette").onclick = e => { const b = e.target.closest("button"); if (b) { tool = b.dataset.c; renderEdit(); } };
$("#editsvg").onclick = e => {
  const slot = e.target.closest("[data-slot]"), link = e.target.closest("[data-link]");
  if (slot) change(() => { const k = slot.dataset.slot; if (tool === "erase" || sol.v[k] === tool) delete sol.v[k]; else sol.v[k] = tool; });
  else if (link) change(() => { const k = link.dataset.link, n = sol.h.indexOf(k); if (n >= 0) sol.h.splice(n, 1); else if (tool !== "erase") sol.h.push(k); });
};
$("#trymine").onclick = () => { useMine = true; window.history.replaceState(null, "", "#sim"); show("sim"); };
$("#undo").onclick = () => { if (history.length) { sol = JSON.parse(history.pop()); localStorage.setItem(store(), JSON.stringify(sol)); say(""); renderEdit(); } };
$("#clear").onclick = () => change(() => { sol = { v: {}, h: [] }; });
let hintNo = 0;
$("#hint").onclick = () => say("💡 " + p.hint[hintNo++ % p.hint.length]);
$("#grade").onclick = () => {
  const r = grade(p, sol);
  if (r.ok) say("✅ 정답입니다. 모든 조작 순서에서 동작사항과 같게 동작합니다.", "ok");
  else say(`❌ ${r.reason}${r.path.length ? `<br>확인 조작 순서: ${r.path.join(" → ")}` : ""}`, "bad");
};

/* ── 동작 안내: 동작사항을 순서대로 보여 주고, 다음 조작과 정상 결과를 알려 준다 ── */
const GUIDE_RELAYS = ["X1", "X2", "X3", "T", "FR", "MC1", "MC2"], GUIDE_LAMPS = ["RL1", "RL2", "WL", "GL", "YL", "BZ"];
const stepChange = st => st.act === "power" ? { power: true, ss: "OFF", water: false, ls1: false, ls2: false, trip: false } : st.act === "release" ? { pb: "" } : st.act === "wait" ? { done: true }
  : Array.isArray(st.act) ? { [st.act[0]]: st.act[1] } : { pb: st.act };

/* 정답 회로를 안내 순서대로 돌려 단계마다의 정상 결과를 구한다. */
function guideExpect(p) {
  const net = compile(p, p.answer);
  let s = {};
  const i = { ...START, power: false };
  const run = extra => { const r = settle(net, s, { ...i, ...extra }); s = r.s; };
  return p.steps.map(st => {
    Object.assign(i, stepChange(st));
    run({});
    if (!st.hold && typeof st.act === "string" && st.act.startsWith("PB")) { i.pb = ""; run({}); } // 눌렀다 뗀 뒤의 상태가 정상 결과
    if (!s.T) i.done = false;
    const held = s;
    const phase = s.FR ? [true, false].map(fr => settle(net, held, { ...i, fr }).s) : [held, held];
    const expect = {
      relays: GUIDE_RELAYS.filter(n => phase[0][n] && phase[1][n]),
      lamps: GUIDE_LAMPS.filter(n => phase[0][n] && phase[1][n]),
      blink: [...GUIDE_RELAYS, ...GUIDE_LAMPS].filter(n => !!phase[0][n] !== !!phase[1][n])
    };
    return expect;
  });
}

/* get() → {s, i, error}, apply(입력 변화), reset() */
function makeGuide(host, get, apply, reset) {
  const steps = p.steps, want = guideExpect(p);
  const isPB = a => typeof a === "string" && a.startsWith("PB");
  host.innerHTML = `<div class="rg-head"><b>📋 동작 안내</b><button type="button" data-reset>↺ 처음부터</button></div><div class="rg-now" aria-live="polite"></div>
    <ol class="rg-list">${steps.map((st, n) => `${st.part ? `<li class="rg-part">${st.part}</li>` : ""}<li data-step="${n}"><i>${n + 1}</i><span>${st.text}</span></li>`).join("")}</ol>`;
  const now = host.querySelector(".rg-now"), list = host.querySelector(".rg-list"), items = [...list.querySelectorAll("[data-step]")];
  let at = 0, pressed = false, matched = 0, since = 0, shown = -1, html = "";
  const go = n => { at = n; pressed = false; matched = since = 0; };
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const label = st => st.act === "power" ? "MCCB 투입" : st.act === "release" ? "PB에서 손 떼기" : st.act === "PB1+PB2" ? "PB1·PB2 동시에 누르기"
    : isPB(st.act) ? `${st.act} ${st.hold ? "누르고 있기" : "누르기"}` : st.act[0] === "ss" ? `SS → ${{ M: "M(수동)", A: "A(자동)", OFF: "중립" }[st.act[1]]}`
    : /^ls/.test(st.act[0]) ? `${st.act[0].toUpperCase()} ${st.act[1] ? "감지" : "감지 해제"}` : st.act[0] === "water" ? (st.act[1] ? "FLS 수위 감지" : "FLS 감지 해제") : st.act[1] ? "EOCR 동작" : "EOCR 리셋";

  function update() {
    const t = performance.now(), { s, i, error } = get();
    if (!i.power && at) go(0);
    const st = steps[at];
    let acted = false;
    if (st) {
      if (isPB(st.act) && i.pb === st.act) pressed = true;
      acted = st.act === "power" ? i.power && i.ss === "OFF" && !i.water && !i.ls1 && !i.ls2 && !i.trip : st.act === "wait" ? true : st.act === "release" ? !i.pb
        : Array.isArray(st.act) ? i[st.act[0]] === st.act[1] : st.hold ? i.pb === st.act : pressed && !i.pb;
    }
    const exp = want[at];
    const match = () => same(exp.relays, GUIDE_RELAYS.filter(n => s[n] && !exp.blink.includes(n))) && same(exp.lamps, GUIDE_LAMPS.filter(n => s[n] && !exp.blink.includes(n)));
    const ok = st && !error && i.power && acted && match();
    matched = ok ? matched || t : 0;
    since = st && i.power && acted && !ok ? since || t : 0;
    if (matched && t - matched >= 600) { go(at + 1); return update(); }

    let body;
    if (!st) body = `<strong>🎉 동작사항을 모두 확인했습니다.</strong>`;
    else {
      const chips = (title, names) => `<div class="rg-chips"><span>${title}</span>${names}</div>`;
      const on = GUIDE_RELAYS.filter(n => exp.relays.includes(n) || exp.blink.includes(n));
      const relays = on.length ? on.map(n => `<em class="lit${exp.blink.includes(n) ? " blink" : ""}">${n}</em>`).join("") : "<em>모두 소자</em>";
      const lamps = GUIDE_LAMPS.filter(used).map(n => `<em class="${exp.blink.includes(n) ? "lit blink" : exp.lamps.includes(n) ? "lit" : ""}">${n}</em>`).join("");
      const waiting = st.act === "wait" && s.T && !i.done;
      const head = st.act === "wait" ? `<strong>⏳ 타이머 설정시간 기다리기</strong>`
        : ok ? `<strong>✔ 정상 동작입니다.</strong>`
        : acted && !isPB(st.act) ? `<strong>👀 동작 상태를 확인하세요.</strong>`
        : `<strong>${label(st)}</strong><button type="button" class="rg-press" data-go="${at}">👆 ${label(st)}</button>`;
      body = `<small>${at + 1} / ${steps.length}</small>${head}<p>${st.text}</p>${chips("계전기", relays)}${chips("램프", lamps)}`;
      if (error) body += `<p class="rg-warn">⚠ ${error} — 회로를 확인하세요.</p>`;
      else if (since && t - since > 1500 && !waiting) body += `<p class="rg-warn">⚠ 결과가 다릅니다. 회로(배선)를 확인하거나 [↺ 처음부터]를 누르세요.</p>`;
    }
    if (body !== html) now.innerHTML = html = body;
    if (shown !== at) {
      shown = at;
      items.forEach((li, n) => { li.className = n < at ? "done" : n === at ? "cur" : ""; });
      list.scrollTop = items[Math.min(at, items.length - 1)].offsetTop - 30;
    }
  }
  // 안내 카드의 버튼: 누름버튼은 누르는 동안, 나머지는 한 번
  const act = () => apply(stepChange(steps[at]));
  now.onpointerdown = e => { if (e.target.closest("[data-go]") && isPB(steps[at].act)) { e.preventDefault(); act(); } };
  now.onclick = e => {
    if (!e.target.closest("[data-go]")) return;
    if (!isPB(steps[at].act)) act();
    else if (!e.detail) { act(); apply({ pb: "" }); } // 키보드
  };
  host.querySelector("[data-reset]").onclick = () => { reset(); go(0); shown = -1; update(); };
  return { id: p.id, update };
}

/* ── 시뮬레이션 ── */
let sim, simGuide, useMine = false, delay = 3;
function simReset() { sim = { net: compile(p, useMine ? sol : p.answer), s: {}, i: { ...START, power: false }, t: 0 }; simStep({}); }
function simStep(change) {
  Object.assign(sim.i, change);
  const r = settle(sim.net, sim.s, sim.i);
  sim.s = r.s; sim.error = r.error;
  if (!sim.s.T) { sim.i.done = false; sim.t = 0; }
  if (!sim.s.FR) sim.i.fr = false;
  renderSim();
}
const OUTS = [["MC1", "M1", "#f59e0b", "⚙"], ["MC2", "M2", "#f59e0b", "⚙"], ["RL1", "RL1", "#ef4444"], ["RL2", "RL2", "#ef4444"], ["WL", "WL", "#f8fafc"], ["GL", "GL", "#22c55e"], ["YL", "YL", "#facc15"], ["BZ", "BZ", "#38bdf8", "🔔"]];
function renderSim() {
  const i = sim.i, b = (attr, label, on) => `<button ${attr} class="${on ? "on" : ""}">${label}</button>`;
  $("#simsrc").innerHTML = b('data-src="ans"', "정답 회로", !useMine) + b('data-src="mine"', "내가 작성한 회로", useMine);
  $("#simbar").innerHTML = b('data-act="power"', "MCCB", i.power) + (used("SS") ? b('data-ss="M"', "SS 수동(M)", i.ss === "M") + b('data-ss="OFF"', "SS 중립", i.ss === "OFF") + b('data-ss="A"', "SS 자동(A)", i.ss === "A") : "")
    + ["PB0", "PB1", "PB2", ...(p.dual ? ["PB1+PB2"] : [])].filter(n => n.includes("+") || used(n)).map(n => b(`data-pb="${n}"`, n === "PB1+PB2" ? "PB1·PB2 동시" : n)).join("") + (p.ls ? [1, 2].map(n => b(`data-act="ls${n}"`, `LS${n} 감지`, i[`ls${n}`])).join("") : b('data-act="water"', "FLS 수위 감지", i.water)) + b('data-act="trip"', i.trip ? "EOCR 리셋" : "EOCR 동작", i.trip)
    + `<label>t = <select data-delay>${[3, 5, 10].map(n => `<option value="${n}" ${n === delay ? "selected" : ""}>${n}초</option>`).join("")}</select></label>` + b('data-act="reset"', "초기화");
  $("#simmsg").textContent = sim.error ? `⚠ ${sim.error}` : !i.power ? "MCCB를 먼저 투입하세요." : sim.s.T ? (i.done ? "타이머 설정 시간 경과" : `타이머 ${(sim.t / 10).toFixed(1)} / ${delay}초`) : "푸시버튼은 누르고 있는 동안만 입력됩니다.";
  $("#outs").innerHTML = OUTS.filter(o => used(o[0])).map(([d, n, c, icon]) => `<div class="out ${sim.s[d] ? "on" : ""}" style="--c:${c}"><i class="${d.startsWith("MC") ? "spin" : ""}">${icon || ""}</i>${n}</div>`).join("");
  const r = solve(sim.net, sim.s, i);
  $("#simsvg").innerHTML = circuit(useMine ? sol : p.answer, "full", { s: sim.s, i, r, net: sim.net });
  if (simGuide?.id !== p.id) simGuide = makeGuide($("#simguide"), () => sim, simStep, simReset);
  simGuide.update();
}
$("#t-sim").addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.src) { useMine = d.src === "mine"; simReset(); }
  else if (d.ss) simStep({ ss: d.ss });
  else if (d.act === "reset") simReset();
  else if (d.act) simStep({ [d.act]: !sim.i[d.act] });
});
/* 푸시버튼: 누르는 동안만. 화면을 다시 그려도 놓치지 않게 창에서 뗌을 받는다. */
$("#t-sim").addEventListener("pointerdown", e => { const b = e.target.closest("[data-pb]"); if (b) { e.preventDefault(); simStep({ pb: b.dataset.pb }); } });
["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => { if (sim?.i.pb) simStep({ pb: "" }); }));
$("#t-sim").addEventListener("change", e => { if (e.target.matches("[data-delay]")) { delay = +e.target.value; sim.t = 0; simStep({ done: false }); } });
let tick = 0;
setInterval(() => {
  if (!sim || $("#t-sim").hidden || document.activeElement?.matches("[data-delay]")) return;
  tick++;
  simGuide?.update();
  if (sim.s.T && !sim.i.done) { sim.t++; simStep({ done: sim.t >= delay * 10 }); }
  if (sim.s.FR && tick % 6 === 0) simStep({ fr: !sim.i.fr });
}, 100);

/* ── 정답 ── */
function renderAnswer() {
  // 풀이 영상은 YouTube에서 불러온다. 세로(Shorts) 영상.
  const video = p.video ? `<div class="paper"><h3>▶ ${p.id}형 풀이 영상</h3><iframe class="video" src="https://www.youtube-nocookie.com/embed/${p.video}?playsinline=1&rel=0" title="${p.id}형 풀이 영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : "";
  $("#t-ans").innerHTML = video + `<div class="paper wide"><h3>${p.id}형 정답 회로</h3><div class="scroll">${circuit(p.answer, "full")}</div><h3>풀이</h3><ol>${p.explain.map(t => `<li>${t}</li>`).join("")}</ol></div>`;
}

/* ── 화면 전환 ── */
function show(tab) {
  $$("nav button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  ["sheet", "edit", "panel", "sim", "ans"].forEach(t => { $(`#t-${t}`).hidden = t !== tab; });
  if (tab === "edit") renderEdit();
  if (tab === "sim") { simGuide = null; simReset(); }
  if (tab === "panel") openPanel();
  if (tab === "ans") renderAnswer(); else $("#t-ans").innerHTML = ""; // 다른 화면에서는 영상이 계속 재생되지 않게 비운다
}
function load(id) {
  p = PROBLEMS.find(x => x.id === id);
  try { sol = JSON.parse(localStorage.getItem(store())) || { v: {}, h: [] }; } catch (e) { sol = { v: {}, h: [] }; }
  history = []; tool = p.choices[0]; hintNo = 0; say("");
  renderSheet();
  loadPanel();
  show(location.hash.slice(1) || "sheet");
}
$("#sel").innerHTML = PROBLEMS.map(x => `<option value="${x.id}">${x.id}형 · ${x.title}</option>`).join("");
$("#sel").onchange = e => load(e.target.value);
$$("nav button").forEach(b => { b.onclick = () => { window.history.replaceState(null, "", "#" + b.dataset.tab); show(b.dataset.tab); }; });
$("#print").onclick = () => window.print();
const q = new URLSearchParams(location.search).get("p");
if (q) $("#sel").value = q;
load($("#sel").value);
