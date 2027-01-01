/* ── 2번 과제 PLC: 레더를 스캔해서 실행하고, 타임차트와 램프는 그 결과로 그린다 ── */
(function () {
  const OUTS = ["P0020", "P0021", "P0022", "P0023", "P0024"];
  const EDGES = ["P0008", "P000B", "P0006", "P0009"];
  const NAMES = {
    P0008: "PB-A", P000B: "PB-B", P0006: "PB-C", P000A: "SS-A", P0007: "SS-B", P0009: "SS-C",
    P0020: "PL-A", P0021: "PL-B", P0022: "PL-C", P0023: "PL-D", P0024: "PL-E",
    M0000: "1번 모드", M0001: "A 동작중", M0002: "B 동작중", M0010: "2번 모드", M0012: "순차 동작",
    M0100: "1번 A·E", M0101: "1번 B·D", M0102: "1번 C",
    T0000: "A: 2초", T0001: "A: 6초", T0002: "A: 10초", T0003: "B: 4초", T0004: "B: 8초", T0005: "B: 10초", T0010: "1초",
    D0000: "N 반복", D0001: "M 램프수", D0002: "램프 위치", D0003: "회차"
  };

  // 접점: a(평상시 열림) b(평상시 닫힘) r(누르는 순간 한 스캔) f(뗄 때 한 스캔), cmp(비교). 타이머 설정 k는 0.1초 단위.
  const a = d => ({ d, t: "a" }), b = d => ({ d, t: "b" }), r = d => ({ d, t: "r" }), f = d => ({ d, t: "f" });
  const cmp = (op, x, y) => ({ t: "cmp", op, x, y });
  const s = (...c) => ({ s: c }), p = (...c) => ({ p: c });
  const coil = d => ({ d }), ton = (d, k) => ({ d, k });
  const inc = d => ({ fn: "INCP", d }), mov = (v, d) => ({ fn: "MOV", v, d });
  // sec: 0 공통, 1 타임차트 1, 2 타임차트 2, 3 출력. 화면에는 0 + 고른 타임차트 + 3을 보여 준다.
  const lampRung = (out, relay, pos) => ({ sec: 3, note: NAMES[out] + " 출력", in: p(a(relay), s(a("M0012"), cmp("=", "D0002", pos))), out: [coil(out)] });
  const RUNGS = [
    { sec: 0, note: "SS-A ON, SS-B OFF : 1번 모드", in: s(a("P000A"), b("P0007")), out: [coil("M0000")] },
    { sec: 0, note: "SS-A OFF, SS-B ON : 2번 모드", in: s(b("P000A"), a("P0007")), out: [coil("M0010")] },

    { sec: 1, note: "패턴 A 기억 : PB-A를 뗄 때 시작 (B가 도는 중이면 무시)", in: s(p(s(f("P0008"), b("M0002")), a("M0001")), a("M0000"), b("P0006"), b("T0002")), out: [coil("M0001")] },
    { sec: 1, note: "패턴 B 기억 : PB-B를 뗄 때 시작 (A가 도는 중이면 무시)", in: s(p(s(f("P000B"), b("M0001")), a("M0002")), a("M0000"), b("P0006"), b("T0005")), out: [coil("M0002")] },
    { sec: 1, note: "패턴 A 시간 재기", in: a("M0001"), out: [ton("T0000", 20), ton("T0001", 60), ton("T0002", 100)] },
    { sec: 1, note: "패턴 B 시간 재기", in: a("M0002"), out: [ton("T0003", 40), ton("T0004", 80), ton("T0005", 100)] },
    { sec: 1, note: "A·E : 두 패턴 모두 처음부터 끝까지", in: p(a("M0001"), a("M0002")), out: [coil("M0100")] },
    { sec: 1, note: "B·D : A에서는 2초까지, B에서는 8초부터", in: p(s(a("M0001"), b("T0000")), a("T0004")), out: [coil("M0101")] },
    { sec: 1, note: "C : A에서는 6초까지, B에서는 4초부터", in: p(s(a("M0001"), b("T0001")), a("T0003")), out: [coil("M0102")] },

    { sec: 2, note: "N 설정 : PB-A를 뗄 때마다 1 더하기", in: s(f("P0008"), a("M0010"), b("M0012")), out: [inc("D0000")] },
    { sec: 2, note: "M 설정 : PB-B를 뗄 때마다 1 더하기 (최대 5)", in: s(f("P000B"), a("M0010"), b("M0012"), cmp("<", "D0001", 5)), out: [inc("D0001")] },
    { sec: 2, note: "초기화 : SS-C를 껐을 때 또는 2번 모드가 아닐 때", in: p(f("P0009"), b("M0010")), out: [mov(0, "D0000"), mov(0, "D0001")] },
    { sec: 2, note: "1초가 지나면 다음 램프로", in: a("T0010"), out: [inc("D0002")] },
    { sec: 2, note: "M번째를 넘으면 첫 램프로 돌아가고 회차 더하기", in: cmp(">", "D0002", "D0001"), out: [mov(1, "D0002"), inc("D0003")] },
    { sec: 2, note: "순차 동작 : PB-C를 누르면 시작, N회차를 넘으면 끝", in: s(p(s(r("P0006"), cmp(">", "D0001", 0)), a("M0012")), a("M0010"), cmp("<=", "D0003", "D0000")), out: [coil("M0012")] },
    { sec: 2, note: "쉬는 동안에는 첫 램프, 1회차로 준비", in: b("M0012"), out: [mov(1, "D0002"), mov(1, "D0003")] },
    { sec: 2, note: "램프 하나를 켜 두는 1초", in: s(a("M0012"), b("T0010")), out: [ton("T0010", 10)] },

    lampRung("P0020", "M0100", 1), lampRung("P0021", "M0101", 2), lampRung("P0022", "M0102", 3), lampRung("P0023", "M0101", 4), lampRung("P0024", "M0100", 5)
  ];

  const newPlc = () => ({ bits: {}, prev: {}, acc: {}, on: {}, words: {}, fired: new Map(), flow: new Map() });
  const val = (plc, x) => typeof x === "number" ? x : plc.words[x] || 0;
  const OPS = { "=": (x, y) => x === y, "<": (x, y) => x < y, ">": (x, y) => x > y, "<=": (x, y) => x <= y };
  // 한 스캔. input = {P0008: true, ...}, ms = 직전 스캔부터 흐른 시간
  function scan(plc, input, ms) {
    const bits = plc.bits;
    for (const d of ["P0008", "P000B", "P0006", "P000A", "P0007", "P0009"]) bits[d] = !!input[d];
    const run = (n, power) => {
      let out;
      if (n.s) out = n.s.reduce((v, c) => run(c, v), power);
      else if (n.p) out = n.p.map(c => run(c, power)).some(Boolean);
      else {
        const closed = n.t === "a" ? !!bits[n.d] : n.t === "b" ? !bits[n.d] : n.t === "f" ? !!plc.prev[n.d] && !bits[n.d]
          : n.t === "r" ? !plc.prev[n.d] && !!bits[n.d] : OPS[n.op](val(plc, n.x), val(plc, n.y));
        out = power && closed;
        plc.flow.set(n, { closed, in: power, out });
        return out;
      }
      plc.flow.set(n, { in: power, out });
      return out;
    };
    for (const rung of RUNGS) {
      const v = run(rung.in, true);
      for (const o of rung.out) {
        if (o.fn) {
          if (o.fn === "MOV") { if (v) plc.words[o.d] = o.v; }
          else if (v && !plc.fired.get(o)) plc.words[o.d] = val(plc, o.d) + 1;
          plc.fired.set(o, v);
        } else if (o.k) {
          // 타이머는 켜진 스캔부터 0으로 시작해서 다음 스캔부터 시간을 더한다
          plc.acc[o.d] = v && plc.on[o.d] ? Math.min(o.k * 100, plc.acc[o.d] + ms) : 0;
          plc.on[o.d] = v;
          bits[o.d] = v && plc.acc[o.d] >= o.k * 100;
        } else bits[o.d] = v;
      }
    }
    for (const d of EDGES) plc.prev[d] = bits[d];
    return bits;
  }
  // 실제 PLC는 스캔이 훨씬 빠르므로, 시간 한 칸마다 시간 0인 스캔을 두 번 더 돌린다
  function cycle(plc, input, ms) { scan(plc, input, ms); scan(plc, input, 0); return scan(plc, input, 0); }

  /* 자동 재생: [입력, 누르는 시각, 떼는 시각] (초) */
  const STEP = 50;
  const chart1 = {
    t0: -2, end: 32,
    script: [["P000A", -1.5, 99], ["P0008", -0.4, 0], ["P000B", 4.8, 5.2], ["P000B", 13.2, 13.6], ["P0008", 19.2, 19.6], ["P000B", 25.6, 26], ["P0006", 29.5, 30]],
    parts: [{ from: -2, to: 32 }]
  };
  // 타임차트 2: (N, M) 네 가지를 이어서 보여 준다. 각 구간은 SS-C 초기화 → N 입력 → M 입력 → PB-C
  const chart2 = (() => {
    const script = [["P0007", -1.5, 999]], parts = [];
    let t = -2;
    for (const [n, m] of [[2, 4], [3, 1], [6, 3], [4, 5]]) {
      const part = { from: t, n, m };
      let at = t + 1;
      const press = (d, times) => { for (let i = 0; i < times; i++, at += 0.6) script.push([d, at, at + 0.3]); };
      if (parts.length) { press("P0009", 1); at += 0.4; }
      press("P0008", n); at += 0.4;
      press("P000B", m); at += 0.6;
      part.go = Math.round(at);
      script.push(["P0006", part.go, part.go + 0.4]);
      t = part.to = part.go + n * m + 2;
      parts.push(part);
    }
    return { t0: -2, end: t, script, parts };
  })();
  const CHARTS = { 1: chart1, 2: chart2 };
  const inputAt = (mode, ms) => Object.fromEntries(CHARTS[mode].script.filter(([, on, off]) => ms >= Math.round(on * 1000) && ms < Math.round(off * 1000)).map(([d]) => [d, true]));
  // 시나리오 전체를 레더로 돌려 각 신호가 켜진 구간을 만든다
  function record(mode) {
    const plc = newPlc(), rec = {}, c = CHARTS[mode];
    for (let ms = Math.round(c.t0 * 1000); ms <= Math.round(c.end * 1000); ms += STEP) addSample(rec, cycle(plc, inputAt(mode, ms), STEP), ms / 1000);
    return rec;
  }
  function addSample(rec, bits, t) {
    for (const d of ["P000A", "P0007", "P0009", "P0008", "P000B", "P0006", ...OUTS]) {
      const runs = (rec[d] ||= []), last = runs[runs.length - 1];
      if (bits[d]) { if (last && last.open) last.b = t; else runs.push({ a: t, b: t, open: true }); }
      else if (last && last.open) { last.b = t; last.open = false; }
    }
  }

  globalThis.PLCSIM = { newPlc, cycle }; // 제어판 동작시험(core.js)에서 같은 레더를 돌린다
  if (typeof module !== "undefined") module.exports = { RUNGS, NAMES, OUTS, CHARTS, newPlc, scan, cycle, record, inputAt };
  if (typeof document === "undefined" || typeof TASK === "undefined" || TASK !== 2) return;

  /* ── 화면 ── */
  const section = document.getElementById("tab-plc");
  document.querySelector('nav [data-tab="plc"]').hidden = false;
  section.innerHTML = `<div class="bar" id="plcbar">
      <button type="button" data-mode="1">타임차트 1</button><button type="button" data-mode="2">타임차트 2</button><span class="gap"></span>
      <button type="button" id="plcplay">▶ 자동 재생</button><button type="button" id="plcrestart">⟲ 처음부터</button>
      <label>속도 <select id="plcspeed"><option value="0.5">0.5배</option><option value="1" selected>1배</option><option value="2">2배</option><option value="4">4배</option></select></label>
      <span class="gap"></span>
      <button type="button" data-ss="P000A">SS-A</button><button type="button" data-ss="P0007">SS-B</button><button type="button" data-ss="P0009">SS-C</button>
      <button type="button" data-pb="P0008">PB-A</button><button type="button" data-pb="P000B">PB-B</button><button type="button" data-pb="P0006">PB-C</button>
    </div>
    <p class="state" id="plcstate"></p>
    <div class="plcwork">
      <div class="plcleft">
        <div id="plclamps">${OUTS.map(d => `<figure data-d="${d}"><i></i><figcaption><b>${NAMES[d]}</b><small>${d}</small></figcaption></figure>`).join("")}</div>
        <div id="plccount"></div>
        <div id="plcchart"></div>
        <p class="edgekey"><b class="rise">▲ 상승 엣지</b> 누르는(켜는) 순간 동작<b class="fall">▼ 하강 엣지</b> 떼는(끄는) 순간 동작</p>
        <div class="plcdesc"></div>
      </div>
      <div class="plcright"><div id="plcladder" title="누르면 전체 맞춤 / 크게"></div></div>
    </div>`;
  const $ = sel => section.querySelector(sel), $$ = sel => [...section.querySelectorAll(sel)];

  /* 레더: XG5000 모니터처럼 전원이 통한 선과 닫힌 접점을 색으로 표시한다 */
  const CW = 112, RH = 46, LEFT = 34, COLS = 5, OUTW = 178;
  const W = LEFT + COLS * CW + OUTW, OX = LEFT + COLS * CW;
  const size = n => n.s ? n.s.map(size).reduce((x, y) => [x[0] + y[0], Math.max(x[1], y[1])])
    : n.p ? n.p.map(size).reduce((x, y) => [Math.max(x[0], y[0]), x[1] + y[1]]) : [1, 1];
  let parts = [], svg = ""; // parts: [노드, "in"|"out"|"closed"]
  const wire = (d, node, side) => { svg += `<path class="w" d="${d}" data-k="${parts.push([node, side]) - 1}"/>`; };
  const label = (x, y, d) => { svg += `<text class="dev" x="${x}" y="${y - 19}">${d} <tspan class="com">${NAMES[d]}</tspan></text>`; };
  function draw(n, x, y) {
    if (n.s) return n.s.reduce((cx, c) => draw(c, cx, y), x);
    if (n.p) {
      const w = Math.max(...n.p.map(c => size(c)[0])) * CW;
      let cy = y;
      n.p.forEach((c, i) => {
        const end = draw(c, x, cy);
        if (end < x + w) wire(`M${end} ${cy} H${x + w}`, c, "out");
        if (i) { wire(`M${x} ${y} V${cy}`, c, "in"); wire(`M${x + w} ${y} V${cy}`, c, "out"); }
        cy += size(c)[1] * RH;
      });
      return x + w;
    }
    const m = x + CW / 2;
    if (n.t === "cmp") {
      wire(`M${x} ${y} H${m - 54}`, n, "in"); wire(`M${m + 54} ${y} H${x + CW}`, n, "out");
      svg += `<g class="c cmp" data-k="${parts.push([n, "closed"]) - 1}"><rect x="${m - 54}" y="${y - 13}" width="108" height="26" rx="3"/><text x="${m}" y="${y + 5}">${n.op.replace("<", "&lt;").replace(">", "&gt;")} ${n.x} ${n.y}</text></g>`;
      const word = typeof n.x === "string" ? n.x : n.y;
      svg += `<text class="dev" x="${m}" y="${y - 19}"><tspan class="com">${NAMES[word]}</tspan></text>`;
      return x + CW;
    }
    wire(`M${x} ${y} H${m - 11}`, n, "in"); wire(`M${m + 11} ${y} H${x + CW}`, n, "out");
    svg += `<g class="c" data-k="${parts.push([n, "closed"]) - 1}"><rect x="${m - 10}" y="${y - 13}" width="20" height="26"/><path d="M${m - 11} ${y - 14} V${y + 14} M${m + 11} ${y - 14} V${y + 14}"/>${
      n.t === "b" ? `<path d="M${m - 8} ${y + 11} L${m + 8} ${y - 11}"/>` : n.t === "f" ? `<path d="M${m} ${y - 9} V${y + 8} M${m - 5} ${y + 2} L${m} ${y + 9} L${m + 5} ${y + 2}"/>` : n.t === "r" ? `<path d="M${m} ${y + 9} V${y - 8} M${m - 5} ${y - 2} L${m} ${y - 9} L${m + 5} ${y - 2}"/>` : ""}</g>`;
    label(m, y, n.d);
    return x + CW;
  }
  function drawLadder(view) {
  parts = []; svg = "";
  let top = 6;
  RUNGS.forEach((r, i) => {
    if (r.sec !== 0 && r.sec !== 3 && r.sec !== view) return;
    const y = top + 48;
    svg += `<text class="note" x="${LEFT + 6}" y="${top + 16}">${r.note}</text><text class="no" x="${LEFT / 2}" y="${y + 5}">${i}</text>`;
    const end = draw(r.in, LEFT, y);
    wire(`M${end} ${y} H${OX + 28}`, r.in, "out");
    r.out.forEach((o, j) => {
      const cy = y + j * RH, x = OX + 28;
      if (j) wire(`M${x} ${y} V${cy}`, r.in, "out");
      if (o.fn) {
        wire(`M${x} ${cy} H${x + 12}`, r.in, "out");
        svg += `<g class="o fn" data-k="${parts.push([r.in, "out"]) - 1}"><rect x="${x + 12}" y="${cy - 16}" width="126" height="32" rx="3"/><text x="${x + 75}" y="${cy + 5}" data-w="${o.d}" data-text="${o.fn}${o.fn === "MOV" ? " " + o.v : ""} ${o.d}">${o.fn}${o.fn === "MOV" ? " " + o.v : ""} ${o.d}</text></g>`;
        wire(`M${x + 138} ${cy} H${W - 6}`, r.in, "out");
      } else if (o.k) {
        wire(`M${x} ${cy} H${x + 12}`, r.in, "out");
        svg += `<g class="o t" data-d="${o.d}"><rect x="${x + 12}" y="${cy - 16}" width="126" height="32" rx="3"/><text x="${x + 75}" y="${cy + 5}" data-t="${o.d}" data-k0="${o.k}">TON ${o.d} ${o.k}</text></g>`;
        wire(`M${x + 138} ${cy} H${W - 6}`, r.in, "out");
      } else {
        wire(`M${x} ${cy} H${x + 58}`, r.in, "out");
        svg += `<g class="o" data-d="${o.d}"><circle cx="${x + 73}" cy="${cy}" r="15"/></g>`;
        label(x + 73, cy, o.d);
        wire(`M${x + 88} ${cy} H${W - 6}`, r.in, "out");
      }
    });
    top += Math.max(size(r.in)[1], r.out.length) * RH + 18;
  });
  const endY = top + 24;
  svg += `<text class="no" x="${LEFT / 2}" y="${endY + 5}">${RUNGS.length}</text><path class="w" d="M${LEFT} ${endY} H${OX + 60} M${OX + 158} ${endY} H${W - 6}"/><rect class="end" x="${OX + 60}" y="${endY - 16}" width="98" height="32" rx="3"/><text class="endt" x="${OX + 109}" y="${endY + 6}">END</text>`;
  const H = endY + 28;
  $("#plcladder").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="PLC 래더 회로도"><path class="rail" d="M${LEFT} 4 V${H - 4} M${W - 6} 4 V${H - 4}"/>${svg}</svg>`;
  }
  $("#plcladder").onclick = () => section.classList.toggle("fitladder");

  /* 타임차트: 구간(part) 하나를 화면 폭에 맞춰 그린다 */
  const CX = 104, CR = 12, CHARTW = 940, CH = 36;
  const ROWS = {
    1: ["P0006", "P0008", "P000A", "P000B", ...OUTS],
    2: ["P0006", "P0007", "P0008", "P0009", "P000B", ...OUTS]
  };
  const planned = { 1: record(1), 2: record(2) };
  const EDGE = { P0008: "fall", P000B: "fall", P0009: "fall", P0006: "rise" }; // PB-A, PB-B, SS-C, PB-C
  function chart(rec, now, auto) {
    const c = CHARTS[mode], rows = ROWS[mode];
    const part = auto ? c.parts.find(x => now < x.to) || c.parts[c.parts.length - 1] : { from: 0, to: 32 };
    const px = (CHARTW - CX - CR) / (part.to - part.from), tx = t => CX + (t - part.from) * px;
    const chartH = 30 + rows.length * CH + 26;
    const bars = (source, cls, upto) => rows.map((d, i) => (source[d] || []).filter(r => r.a <= upto && r.a < part.to && r.b > part.from).map(r => {
      const from = Math.max(r.a, part.from), to = Math.min(r.b, upto, part.to);
      const y = 30 + i * CH, w = Math.max(3, (to - from) * px);
      const kind = OUTS.includes(d) ? "lamp" : /P000[A7]/.test(d) ? "ss" : "pb";
      const len = r.b - r.a;
      const text = cls === "done" && kind === "lamp" && !r.open && r.b <= upto && w >= 26 ? `<text class="len" x="${tx(from) + w / 2}" y="${y + 23}">${Math.round(len)}초</text>` : "";
      return `<rect class="${cls} ${kind}" x="${tx(from)}" y="${y + 7}" width="${w}" height="${CH - 14}" rx="${kind === "pb" ? 3 : Math.min(11, w / 2)}"/>${text}`;
    }).join("")).join("");
    const arrows = (source, cls, upto) => rows.map((d, i) => !EDGE[d] ? "" : (source[d] || []).map(run => {
      const rise = EDGE[d] === "rise", at = rise ? run.a : run.b;
      if (at > upto || at < part.from || at > part.to || (!rise && run.open)) return "";
      const x = tx(at), y = 30 + i * CH;
      return `<path class="edge ${EDGE[d]} ${cls}" d="M${x} ${y + 5} V${y + 31} M${x - 5} ${rise ? y + 14 : y + 22} L${x} ${rise ? y + 5 : y + 31} L${x + 5} ${rise ? y + 14 : y + 22} Z"/>`;
    }).join("")).join("");
    const grid = [];
    for (let t = Math.ceil(part.from / 2) * 2; t <= part.to; t += 2) grid.push(`<path class="grid" d="M${tx(t)} 24 V${chartH - 24}"/><text class="sec" x="${tx(t)}" y="${chartH - 8}">${t < 0 ? "" : t - (auto && mode === 2 ? Math.max(0, Math.ceil(part.from / 2) * 2) : 0)}</text>`);
    const band = (a0, a1, cls, name) => `<rect class="band ${cls}" x="${tx(a0)}" y="4" width="${(a1 - a0) * px}" height="${chartH - 28}"/><text class="bandt ${cls}" x="${tx((a0 + a1) / 2)}" y="19">${name}</text>`;
    let bands = "", skip = "";
    if (auto && mode === 1) {
      bands = band(0, 10, "ta", "패턴 A") + band(13.6, 23.6, "tb", "패턴 B") + band(26, 29.5, "tb", "B 도중 종료");
      skip = [[5.2, 2], [19.6, 1]].map(([t, row]) => now >= t ? `<text class="skip" x="${tx(t) + 22}" y="${30 + row * CH + 23}">무시</text>` : "").join("");
    }
    if (auto && mode === 2) {
      for (let i = 0; i < part.n; i++) bands += band(part.go + i * part.m, part.go + (i + 1) * part.m, i % 2 ? "tb" : "ta", `${i + 1}회`);
      bands += `<text class="case" x="8" y="19">N=${part.n} · M=${part.m}</text>`;
    }
    return `<svg viewBox="0 0 ${CHARTW} ${chartH}" role="img" aria-label="타임차트">${bands}${grid.join("")}${
      rows.map((d, i) => `<path class="row" d="M0 ${30 + i * CH + CH} H${CHARTW}"/><text class="name" x="8" y="${30 + i * CH + 23}">${NAMES[d]}</text><text class="addr" x="${CX - 8}" y="${30 + i * CH + 23}">${d}</text>`).join("")}${
      auto ? bars(planned[mode], "ghost", part.to) + arrows(planned[mode], "ghost", part.to) : ""}${bars(rec, "done", now)}${arrows(rec, "done", now)}${skip}<path class="head" d="M${tx(Math.min(now, part.to))} 4 V${chartH - 24}"/></svg>`;
  }

  const DESC = {
    1: [["준비", "", "SS-A는 ON, SS-B는 OFF. 이 상태가 아니면 모든 동작이 처음으로 돌아갑니다."],
      ["패턴 A", "ta", "PB-A를 눌렀다 떼면(▼ 하강 엣지) 램프 5개가 함께 켜집니다. 2초 뒤 B·D, 6초 뒤 C, 10초 뒤 A·E가 꺼집니다."],
      ["패턴 B", "tb", "PB-B를 눌렀다 떼면(▼ 하강 엣지) A·E가 먼저 켜집니다. 4초 뒤 C, 8초 뒤 B·D가 더해지고, 10초에 모두 꺼집니다."],
      ["인터록", "", "한 패턴이 도는 동안에는 PB-A, PB-B를 눌러도 바뀌지 않습니다."],
      ["종료", "", "PB-C를 누르는 순간(▲ 상승 엣지) 모두 꺼집니다."]],
    2: [["준비", "", "SS-A는 OFF, SS-B는 ON. 이 상태가 아니면 설정한 횟수까지 모두 지워집니다."],
      ["반복 횟수 N", "ta", "PB-A를 눌렀다 뗄 때마다(▼ 하강 엣지) 1씩 늘어납니다."],
      ["램프 개수 M", "tb", "PB-B를 눌렀다 뗄 때마다(▼ 하강 엣지) 1씩 늘어납니다. 5까지만 셉니다."],
      ["실행", "", "PB-C를 누르는 순간(▲ 상승 엣지) PL-A부터 M개를 1초씩 차례로 켜고, 이것을 N번 반복합니다. N, M이 모두 1 이상이어야 합니다."],
      ["초기화", "", "SS-C를 켰다가 끄면(▼ 하강 엣지) N, M이 0이 됩니다."]]
  };

  /* 실행 */
  let plc, rec, t, playing = false, auto = true, manual = {}, speed = 1, mode = 1;
  function showMode(next) {
    mode = next;
    drawLadder(mode);
    $(".plcdesc").innerHTML = `<h3>동작 설명</h3><ul>${DESC[mode].map(([k, cls, text]) => `<li><b class="${cls}">${k}</b> ${text}</li>`).join("")}</ul>`;
    $$("#plcbar [data-mode]").forEach(b => b.classList.toggle("on", +b.dataset.mode === mode));
    section.classList.toggle("mode2", mode === 2);
  }
  function reset(toAuto) {
    plc = newPlc(); rec = {}; auto = toAuto; t = auto ? CHARTS[mode].t0 : 0;
    if (auto) manual = {};
    step(0);
  }
  function step(ms) {
    const input = auto ? inputAt(mode, Math.round(t * 1000)) : manual;
    addSample(rec, cycle(plc, input, ms), t);
  }
  function paint() {
    const bits = plc.bits, word = d => plc.words[d] || 0;
    // 손으로 SS를 바꾸면 그 모드의 타임차트와 레더를 보여 준다
    if (!auto && bits.M0010 && mode !== 2) showMode(2);
    if (!auto && bits.M0000 && mode !== 1) showMode(1);
    $$("#plclamps figure").forEach(g => g.classList.toggle("live", !!bits[g.dataset.d]));
    $$("#plcbar [data-ss], #plcbar [data-pb]").forEach(b => b.classList.toggle("on", !!bits[b.dataset.ss || b.dataset.pb]));
    $$("#plcladder [data-k]").forEach(g => {
      const [node, side] = parts[+g.dataset.k];
      g.classList.toggle("live", !!plc.flow.get(node)?.[side]);
    });
    $$("#plcladder .o:not(.fn)").forEach(g => g.classList.toggle("live", !!(g.classList.contains("t") ? plc.on[g.dataset.d] : bits[g.dataset.d])));
    $$("#plcladder .o.t").forEach(g => g.classList.toggle("done", !!bits[g.dataset.d]));
    $$("#plcladder [data-t]").forEach(el => {
      const d = el.dataset.t;
      el.textContent = plc.on[d] ? `${d}  ${(plc.acc[d] / 1000).toFixed(1)}/${el.dataset.k0 / 10}초` : `TON ${d} ${el.dataset.k0}`;
    });
    $$("#plcladder [data-w]").forEach(el => el.textContent = `${el.dataset.text} [${word(el.dataset.w)}]`);
    $("#plccount").innerHTML = mode !== 2 ? "" : [["N 반복 횟수", word("D0000"), "D0000"], ["M 램프 개수", word("D0001"), "D0001"], ["지금 회차", bits.M0012 ? word("D0003") : "-", "D0003"]]
      .map(([k, v, d]) => `<div><small>${k}</small><b>${v}</b><small>${d}</small></div>`).join("");
    $("#plcchart").innerHTML = chart(rec, t, auto);
    $("#plcplay").textContent = playing ? "⏸ 멈춤" : "▶ 자동 재생";
    $("#plcstate").textContent = bits.M0000 ? (bits.M0001 ? `패턴 A 동작 중 (${(plc.acc.T0002 / 1000).toFixed(1)}초)`
        : bits.M0002 ? `패턴 B 동작 중 (${(plc.acc.T0005 / 1000).toFixed(1)}초)` : "대기 중: PB-A 또는 PB-B를 눌렀다 떼세요.")
      : bits.M0010 ? (bits.M0012 ? `${word("D0003")}회차 / ${word("D0000")}회, ${NAMES[OUTS[word("D0002") - 1]] || ""} 점등` : "대기 중: PB-A로 N, PB-B로 M을 정하고 PB-C를 누르세요.")
        : "SS-A를 ON 하면 1번, SS-B를 ON 하면 2번 동작이 준비됩니다.";
  }
  let last = null;
  setInterval(() => {
    const now = performance.now(), passed = last === null ? 0 : Math.min(500, now - last);
    last = now;
    if (section.hidden || (auto && !playing)) return;
    let left = passed * (auto ? speed : 1) + (plc.rest || 0);
    for (; left >= STEP; left -= STEP) {
      t = Math.round((t * 1000 + STEP)) / 1000;
      if (auto && t > CHARTS[mode].end) { t = CHARTS[mode].end; playing = false; left = 0; break; }
      if (!auto && t > 32) { t = 0; rec = {}; }
      step(STEP);
    }
    plc.rest = left;
    paint();
  }, STEP);

  $("#plcplay").onclick = () => {
    if (!auto || t >= CHARTS[mode].end) reset(true);
    playing = !playing;
    paint();
  };
  $("#plcrestart").onclick = () => { playing = false; reset(true); paint(); };
  $("#plcspeed").onchange = e => speed = +e.target.value;
  $$("#plcbar [data-mode]").forEach(b => b.onclick = () => { playing = false; showMode(+b.dataset.mode); reset(true); paint(); });
  function operate(d, value) {
    if (auto) {
      const ss = { P000A: !!plc.bits.P000A, P0007: !!plc.bits.P0007 };
      playing = false; reset(false); manual = ss; step(0);
    }
    manual[d] = value === undefined ? !manual[d] : value;
    step(0); paint();
  }
  $$("#plcbar [data-ss]").forEach(b => b.onclick = () => operate(b.dataset.ss));
  $$("#plcbar [data-pb]").forEach(b => {
    const d = b.dataset.pb;
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); operate(d, true); };
    b.onpointerup = b.onpointercancel = () => operate(d, false);
    b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); operate(d, true); } };
    b.onkeyup = e => { if (e.key === " " || e.key === "Enter") operate(d, false); };
  });
  showMode(1);
  reset(true);
  paint();
})();
