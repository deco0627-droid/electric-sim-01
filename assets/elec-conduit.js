/* 전기기능사 배관 및 기구 배치도(입체). 치수는 공개문제 값(mm)이며 좌표는 mm를 절반으로 줄여 계산한다.
   j: 8각 박스 위치(L/R) · top: 위쪽 컨트롤 박스 3개(왼쪽부터) · low: 아래쪽 컨트롤 박스(왼쪽/오른쪽)
   [위 기구, 아래 기구, 이름표 방향] · b: 아래쪽 관 4개의 종류 · tb: 단자대 [왼쪽, 아래, 오른쪽] */
(() => {
  const D = {
    "01": ["L", "PB1 PB0 r|SS CAP r|RL GL r", "L YL BZ r", "2121", "TB3 TB4 TB2"],
    "02": ["R", "YL BZ l|GL RL l|SS CAP l", "L PB0 PB1 r", "1212", "TB3 TB4 TB2"],
    "03": ["R", "PB0 PB1 r|YL BZ l|RL GL l", "L SS CAP r", "1212", "TB2 TB3 TB4"],
    "04": ["R", "YL BZ r|RL GL l|SS CAP l", "R PB0 PB1 r", "2121", "TB2 TB3 TB4"],
    "05": ["R", "RL GL r|SS CAP l|PB0 PB1 l", "R YL BZ r", "2121", "TB3 TB4 TB2"],
    "06": ["R", "YL BZ l|RL GL l|SS CAP l", "L PB1 PB0 r", "1212", "TB3 TB4 TB2"],
    "07": ["R", "YL BZ l|RL GL l|SS CAP l", "L PB0 PB1 r", "1212", "TB2 TB4 TB3"],
    "08": ["L", "PB0 PB1 r|SS CAP r|GL RL r", "R YL BZ l", "1212", "TB2 TB3 TB4"],
    "09": ["L", "SS CAP l|RL GL l|YL BZ r", "R PB0 PB1 r", "1212", "TB3 TB4 TB2"],
    "10": ["R", "PB0 PB1 r|WL YL l|GL RL l", "L PB2 CAP l", "1212", "TB3 TB4 TB2"],
    "11": ["L", "PB2 CAP r|GL RL r|WL YL r", "L PB0 PB1 r", "2121", "TB2 TB4 TB3"],
    "12": ["R", "GL RL l|PB2 CAP l|PB0 PB1 l", "R WL YL r", "2121", "TB3 TB4 TB2"],
    "13": ["R", "WL YL l|GL RL l|PB2 CAP l", "L PB0 PB1 r", "1212", "TB2 TB4 TB3"],
    "14": ["R", "PB2 CAP l|PB0 PB1 l|WL YL l", "L GL RL l", "1212", "TB3 TB4 TB2"],
    "15": ["L", "RL GL r|WL YL r|PB1 PB0 r", "L PB2 CAP l", "2121", "TB2 TB3 TB4"],
    "16": ["L", "RL GL r|WL YL r|PB0 PB1 r", "R PB2 CAP l", "1212", "TB2 TB4 TB3"],
    "17": ["R", "PB0 PB1 r|WL YL l|RL GL l", "R PB2 CAP l", "2121", "TB2 TB4 TB3"],
    "18": ["L", "PB2 CAP r|RL GL r|WL YL r", "R PB0 PB1 r", "1212", "TB3 TB4 TB2"],
  };
  // 세로 기준선: 전원 관 끝, 위 수평관, 제어함 위·아래, 아래 수평관 2단 (50·400·420·400·100mm)
  const Y = { end: 130, run: 155, top: 355, bot: 565, low: 765, last: 815 };

  function roundPath(pts, r = 24) {
    const toward = (a, b) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(r, len / 2) / len; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    let out = `M${pts[0]}`;
    for (let i = 1; i < pts.length - 1; i++) out += ` L${toward(pts[i], pts[i - 1])} Q${pts[i]} ${toward(pts[i], pts[i + 1])}`;
    return `${out} L${pts[pts.length - 1]}`;
  }
  // 1: PE 전선관, 2: 플렉시블 전선관, 3: 케이블
  function pipeRun([type, pts]) {
    const d = roundPath(pts);
    const p = (color, w, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
    const shadow = `<g transform="translate(4,6)" opacity=".25">${p("#000", 12)}</g>`;
    const shine = (color, extra = "") => p(color, 2.4, `transform="translate(-1.6,-1.6)" ${extra}`);
    if (type === "1") return shadow + p("#111827", 11) + p("#4b5563", 8) + shine("#9ca3af");
    if (type === "2") return shadow + p("#1f2937", 11) + p("#94a3b8", 9) + p("#334155", 9, `stroke-dasharray="1.6 3.2"`) + shine("#f1f5f9", `opacity=".7"`);
    return shadow + p("#09090b", 7) + p("#27272a", 4.5) + shine("#a1a1aa", `opacity=".8"`);
  }
  function photoBox(x, y, w, h, c = 10) {
    const part = (dx, dy, dw, dh, view) => `<svg x="${dx}" y="${dy}" width="${dw}" height="${dh}" viewBox="${view}" preserveAspectRatio="none"><image href="assets/rail/box2.jpg" width="296" height="417"/></svg>`;
    const mw = w - 2 * c, mh = h - 2 * c;
    return `<rect x="${x + 4}" y="${y + 6}" width="${w}" height="${h}" rx="4" fill="#000" opacity=".3"/>` +
      part(x + c - 1, y + c - 1, mw + 2, mh + 2, "30 195 30 30") +
      part(x + c - 1, y, mw + 2, c, "70 2 150 55") + part(x + c - 1, y + h - c, mw + 2, c, "70 360 150 55") +
      part(x, y + c - 1, c, mh + 2, "2 100 55 220") + part(x + w - c, y + c - 1, c, mh + 2, "239 100 55 220") +
      part(x, y, c, c, "2 2 55 55") + part(x + w - c, y, c, c, "239 2 55 55") + part(x, y + h - c, c, c, "2 360 55 55") + part(x + w - c, y + h - c, c, c, "239 360 55 55");
  }
  const PARTS = {
    red: ["lamp_red", 225, 240, 112, 132, 90], white: ["lamp_white", 225, 240, 112, 132, 90],
    pbRed: ["pb0_front", 225, 240, 112, 132, 89], pbGreen: ["pb1_front", 223, 240, 111, 132, 89], ss: ["ss_front", 221, 237, 109, 128, 91]
  };
  let partNo = 0;
  function photoPart(key, cx, cy, r) {
    const [file, w, h, px, py, pr] = PARTS[key], id = `ec-${++partNo}`;
    return `<svg x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" viewBox="${px - pr} ${py - pr} ${2 * pr} ${2 * pr}"><clipPath id="${id}"><circle cx="${px}" cy="${py}" r="${pr}"/></clipPath><image href="assets/rail/${file}.jpg" width="${w}" height="${h}" clip-path="url(#${id})"/></svg>`;
  }
  // 녹색·황색 램프는 흰색 램프 사진 위에 색을 곱해 만든다.
  const TINT = { GL: "#22c55e", YL: "#facc15" };
  function device(name, cx, cy, r = 12) {
    if (name === "RL") return photoPart("red", cx, cy, r);
    if (name === "WL") return photoPart("white", cx, cy, r);
    if (TINT[name]) return photoPart("white", cx, cy, r) + `<circle cx="${cx}" cy="${cy}" r="${r * .74}" fill="${TINT[name]}" style="mix-blend-mode:multiply"/>`;
    if (name === "PB0") return photoPart("pbRed", cx, cy, r);
    if (name === "SS") return photoPart("ss", cx, cy, r);
    if (name === "BZ") return photoPart("pbRed", cx, cy, r) + `<circle cx="${cx}" cy="${cy}" r="${r * .69}" fill="#18181b"/>${[.52, .35, .18].map(v => `<circle cx="${cx}" cy="${cy}" r="${r * v}" fill="none" stroke="#71717a" stroke-width=".8"/>`).join("")}`;
    if (name === "CAP") return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#ec-steel)" stroke="#475569"/><circle cx="${cx}" cy="${cy}" r="${r * .62}" fill="#18181b"/><circle cx="${cx - r * .2}" cy="${cy - r * .2}" r="${r * .14}" fill="#a1a1aa"/>`;
    return photoPart("pbGreen", cx, cy, r);
  }
  // 제어판과 같은 단자대 사진(가운데 cx, cy)
  function photoTB(cx, cy, vertical) {
    const w = 52, k = w / 345, h = 187 * k;
    let x = cx - w / 2;
    const parts = [[5, 65], [70, 214], [599, 66]].map(([sx, sw]) => {
      const part = `<svg x="${x}" y="${cy - h / 2}" width="${sw * k + .3}" height="${h}" viewBox="${sx} 8 ${sw} 187" preserveAspectRatio="none"><image href="assets/rail/tb10.jpg" width="669" height="207"/></svg>`;
      x += sw * k;
      return part;
    }).join("");
    return `<g${vertical ? ` transform="rotate(90 ${cx} ${cy})"` : ""}><rect x="${cx - w / 2 + 3}" y="${cy - h / 2 + 3}" width="${w}" height="${h}" rx="2" fill="#000" opacity=".3"/>${parts}</g>`;
  }
  const label = (x, y, text, anchor = "middle", size = 12) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="800" fill="#0f172a">${text}</text>`;
  const line = d => `<path d="${d}" fill="none" stroke="#475569" stroke-width="1.1"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#334155"/>`;
  const dimText = (x, y, t, anchor = "middle") => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" font-weight="700" fill="#0f172a">${t}</text>`;
  function chainH(xs, y, texts) {
    return line(`M${xs[0]} ${y}H${xs[xs.length - 1]}` + xs.map(x => `M${x} ${y - 7}v14`).join("")) + xs.map(x => dot(x, y)).join("") +
      texts.map((t, i) => dimText((xs[i] + xs[i + 1]) / 2, y - 6, t)).join("");
  }
  const smallH = (x1, x2, y) => line(`M${x1} ${y}H${x2}M${x1} ${y - 6}v12M${x2} ${y - 6}v12`) + dot(x1, y) + dot(x2, y);
  const smallV = (x, y1, y2) => line(`M${x} ${y1}V${y2}M${x - 6} ${y1}h12M${x - 6} ${y2}h12`) + dot(x, y1) + dot(x, y2);

  function render(dNum) {
    const [j, topSpec, lowSpec, types, tbSpec] = D[dNum] || D["01"];
    const left = j === "L", lowLeft = lowSpec[0] === "L", tbs = tbSpec.split(" ");
    const topX = left ? [125, 275, 750] : [250, 725, 875], jx = left ? 275 : 725;
    const { end, run, top, bot, low, last } = Y;

    // 관: [종류, 꺾는 점들, 번호 x, 번호 y]
    const upper = left ? [
      ["2", [[topX[0], top], [topX[0], run], [jx, run]], topX[0]],
      ["1", [[jx, run], [jx, top]], jx],
      ["2", [[jx, run], [450, run], [450, top]], 450],
      ["3", [[500, end], [500, top]], 500],
      ["1", [[550, top], [550, run], [topX[2], run], [topX[2], top]], 550],
    ] : [
      ["1", [[topX[0], top], [topX[0], run], [450, run], [450, top]], 450],
      ["3", [[500, end], [500, top]], 500],
      ["2", [[550, top], [550, run], [jx, run]], 550],
      ["1", [[jx, run], [jx, top]], jx],
      ["2", [[jx, run], [topX[2], run], [topX[2], top]], topX[2]],
    ];
    const lower = lowLeft ? [
      [[425, bot], [425, low], [225, low], [225, bot]],
      [[475, bot], [475, last], [225, last]],
      [[525, bot], [525, last]],
      [[575, bot], [575, low], [775, low]],
    ] : [
      [[425, bot], [425, low], [225, low]],
      [[475, bot], [475, last]],
      [[525, bot], [525, last], [775, last]],
      [[575, bot], [575, low], [775, low], [775, bot]],
    ];
    const runs = [...upper.map(([t, pts, x]) => [t, pts, x, 255]), ...lower.map((pts, i) => [types[i], pts, 425 + i * 50, 665])];

    // 치수선
    let dims = chainH(left ? [125, 275, 450, 500, 550, 750] : [250, 450, 500, 550, 725, 875], 55, left ? [300, 350, 100, 100, 400] : [400, 100, 100, 350, 300]);
    dims += chainH([225, 425, 475, 525, 575, 775], 890, [400, 100, 100, 100, 400]);
    const ys = [end, run, top, bot, low, last];
    dims += line(`M52 ${end}V${last}` + ys.map(y => `M45 ${y}h14`).join("")) + ys.map(y => dot(52, y)).join("") +
      [50, 400, 420, 400, 100].map((t, i) => dimText(40, (ys[i] + ys[i + 1]) / 2 + 4, t, "end")).join("");
    dims += smallV(537, 109, end) + dimText(545, 124, 50, "start");
    dims += smallH(400, 450, top - 24) + dimText(425, top - 30, 100);
    dims += smallH(400, 425, bot + 24) + dimText(413, bot + 42, 50);
    dims += line(`M366 ${top}h24M610 ${top}h24M366 ${bot}h24M610 ${bot}h24`);
    const bottomTbX = lowLeft ? 525 : 475;
    dims += smallV(bottomTbX + (lowLeft ? 36 : -36), last, 841) + dimText(bottomTbX + (lowLeft ? 44 : -44), 832, 50, lowLeft ? "start" : "end");
    const sideY = [lowLeft ? last : low, lowLeft ? low : last];
    dims += smallH(200, 225, sideY[0] + 26) + dimText(212, sideY[0] + 45, 50);
    dims += smallH(775, 800, sideY[1] + 26) + dimText(788, sideY[1] + 45, 50);

    // 제어함: 옆면과 아랫면이 보이는 상자
    const box = `<path d="M600 ${top} l12 10 V${bot + 10} L600 ${bot}Z M400 ${bot} l12 10 H612 L600 ${bot}Z" fill="#64748b"/>
      <rect x="400" y="${top}" width="200" height="210" rx="4" fill="url(#ec-case)" stroke="#334155" stroke-width="3"/>
      ${[[411, top + 11], [589, top + 11], [411, bot - 11], [589, bot - 11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="url(#ec-steel)" stroke="#475569"/>`).join("")}
      ${label(500, top + 42, "제 어 함", "middle", 17)}${label(500, top + 62, "(400×420)", "middle", 14)}
      <path d="M500 ${top + 88}v36M482 ${top + 106}h36" stroke="#0f172a" stroke-width="1.3"/>
      ${label(438, top + 146, "① PE 전선관", "start", 11)}${label(438, top + 162, "② 플렉시블 전선관", "start", 11)}${label(438, top + 178, "③ 케이블(TB1)", "start", 11)}
      <text x="500" y="${top + 198}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0369a1">[클릭: 외부 기구 배선]</text>`;

    // 관 입구 커넥터
    const gland = (x, y) => `<rect x="${x - 8}" y="${y - 5}" width="16" height="10" rx="2" fill="url(#ec-gland)" stroke="#1e293b" stroke-width="1"/><path d="M${x - 3} ${y - 5}v10M${x + 3} ${y - 5}v10" stroke="#475569" stroke-width=".8"/>`;
    const items = topSpec.split("|").map((s, i) => [...s.split(" "), topX[i], top]);
    const [lp, a, b, side] = lowSpec.split(" ");
    items.push([a, b, side, lp === "L" ? 225 : 775, bot - 76]);
    let glands = [450, 500, 550].map(x => gland(x, top - 3)).join("") + [425, 475, 525, 575].map(x => gland(x, bot + 3)).join("");
    glands += items.map(([, , , x, y]) => gland(x, y === top ? y - 5 : bot + 5)).join("");

    const boxes = items.map(([up, dn, side, x, y]) => {
      let s = photoBox(x - 20, y, 40, 76) + device(up, x, y + 21) + device(dn, x, y + 54);
      const tx = side === "r" ? x + 27 : x - 27, anchor = side === "r" ? "start" : "end";
      s += label(tx, y + 25, up, anchor) + label(tx, y + 58, dn, anchor);
      if (up === "SS") s += label(x - 14, y - 8, "M", "middle", 10) + label(x + 14, y - 8, "A", "middle", 10);
      return s;
    }).join("");

    // 8각 박스: 카탈로그 사진
    const oct = "M92 2H266L354 88V284L276 372H90L14 294V88Z";
    const junction = `<svg x="${jx - 24}" y="${run - 26}" width="48" height="52" viewBox="14 2 340 370"><clipPath id="ec-oct"><path d="${oct}"/></clipPath><path d="${oct}" transform="translate(16,20)" fill="#000" opacity=".25"/><image href="assets/master/octbox.jpg" width="356" height="380" clip-path="url(#ec-oct)"/></svg>${label(jx, run + 6, "J", "middle", 18)}`;

    // 단자대: 전원(TB1) · 왼쪽 · 아래 · 오른쪽
    const tbArt = photoTB(500, 95, false) + label(500, 76, "TB1") +
      photoTB(190, sideY[0], true) + label(170, sideY[0] + 4, tbs[0], "end") +
      photoTB(bottomTbX, 855, false) + label(bottomTbX + (lowLeft ? -34 : 34), 859, tbs[1], lowLeft ? "end" : "start") +
      photoTB(810, sideY[1], true) + label(830, sideY[1] + 4, tbs[2], "start");

    const marks = runs.map(([t, , x, y]) => `<circle cx="${x - 18}" cy="${y}" r="10.5" fill="#fff" stroke="#111827" stroke-width="1.8"/><text x="${x - 18}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">${t}</text>`).join("");

    return {
      runs: runs.map(([t, pts]) => ({ art: pipeRun([t, pts]), d: roundPath(pts) })),
      dims, box, junction, glands, boxes, tbs: tbArt, marks
    };
  }
  window.elecConduit = { has: dNum => !!D[dNum], render };
})();
