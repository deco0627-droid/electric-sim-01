/* ── 과제별 PLC: 레더를 스캔해서 실행하고, 타임차트와 램프는 그 결과로 그린다 ── */
(function () {
  const NO = typeof TASK !== "undefined" ? TASK : +(globalThis.MASTER_TASK || 1);
  const T3 = NO === 3, T1 = NO === 1;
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
  if (T1) Object.assign(NAMES, {
    M0001: "차례 점등", M0011: "교대 점멸",
    T0000: "2초", T0001: "4초", T0002: "6초", T0003: "8초", T0006: "A·C·E 2초", T0007: "B·D 2초"
  });
  if (T3) Object.assign(NAMES, {
    M0001: "점등 동작", M0002: "소등 순서", M0004: "PB-C 뗌", M0011: "카운트다운", M0012: "완료 점멸", M0013: "점멸 ON",
    M0100: "점등 신호", M0101: "A·E", M0102: "B·D", M0103: "C",
    T0000: "2초", T0001: "4초", T0002: "6초", T0003: "소등 2초", T0004: "소등 4초", T0006: "꺼짐 1초", T0007: "켜짐 1초",
    T0010: "감소 2초", T0011: "ON 1초", T0012: "OFF 1초", D0000: "숫자", D0001: "점멸 수"
  });

  // 접점: a(평상시 열림) b(평상시 닫힘) r(누르는 순간 한 스캔) f(뗄 때 한 스캔), cmp(비교). 타이머 설정 k는 0.1초 단위.
  const a = d => ({ d, t: "a" }), b = d => ({ d, t: "b" }), r = d => ({ d, t: "r" }), f = d => ({ d, t: "f" });
  const cmp = (op, x, y) => ({ t: "cmp", op, x, y });
  const s = (...c) => ({ s: c }), p = (...c) => ({ p: c });
  const coil = d => ({ d }), ton = (d, k) => ({ d, k });
  const inc = d => ({ fn: "INCP", d }), dec = d => ({ fn: "DECP", d }), mov = (v, d) => ({ fn: "MOV", v, d });
  // sec: 0 공통, 1 타임차트 1, 2 타임차트 2, 3 출력. 화면에는 0 + 고른 타임차트 + 3을 보여 준다.
  const lampRung = (out, relay, pos) => ({ sec: 3, note: NAMES[out] + " 출력", in: p(a(relay), s(a("M0012"), cmp("=", "D0002", pos))), out: [coil(out)] });
  const RUNGS_2 = [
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

  // 3번 과제: 1은 가운데부터 점등·점멸·바깥부터 소등, 2는 증감 카운터와 카운트다운
  const countRung = (out, relay, n) => ({ sec: 3, note: NAMES[out] + " 출력", in: p(a(relay), s(a("M0010"), cmp(">=", "D0000", n)), a("M0013")), out: [coil(out)] });
  const RUNGS_3 = [
    RUNGS_2[0], RUNGS_2[1],

    { sec: 1, note: "PB-C를 떼는 순간 한 번 (정지 신호)", in: f("P0006"), out: [coil("M0004")] },
    { sec: 1, note: "PB-A를 누르면 점등 동작 기억. PB-C를 떼거나 소등이 끝나면 해제", in: s(p(r("P0008"), a("M0001")), a("M0000"), b("M0004"), b("T0004")), out: [coil("M0001")] },
    { sec: 1, note: "점멸이 시작된 뒤 PB-B를 누르면 소등 순서 시작", in: s(p(s(r("P000B"), a("T0002")), a("M0002")), a("M0001")), out: [coil("M0002")] },
    { sec: 1, note: "점등 시간 재기", in: a("M0001"), out: [ton("T0000", 20), ton("T0001", 40), ton("T0002", 60)] },
    { sec: 1, note: "소등 시간 재기", in: a("M0002"), out: [ton("T0003", 20), ton("T0004", 40)] },
    { sec: 1, note: "점멸 : 꺼져 있는 1초", in: s(a("T0002"), b("T0007")), out: [ton("T0006", 10)] },
    { sec: 1, note: "점멸 : 켜져 있는 1초", in: a("T0006"), out: [ton("T0007", 10)] },
    { sec: 1, note: "점등 신호 : 6초 전에는 계속, 그 뒤에는 점멸, 소등 순서에서는 계속", in: p(b("T0002"), a("T0006"), a("M0002")), out: [coil("M0100")] },
    { sec: 1, note: "C : 시작하자마자", in: s(a("M0001"), a("M0100")), out: [coil("M0103")] },
    { sec: 1, note: "B·D : 2초부터, 소등 순서에서는 2초 뒤 꺼짐", in: s(a("M0001"), a("T0000"), a("M0100"), b("T0003")), out: [coil("M0102")] },
    { sec: 1, note: "A·E : 4초부터, 소등 순서가 시작되면 바로 꺼짐", in: s(a("M0001"), a("T0001"), a("M0100"), b("M0002")), out: [coil("M0101")] },

    { sec: 2, note: "PB-A를 뗄 때마다 숫자 1 더하기 (최대 5)", in: s(f("P0008"), a("M0010"), b("M0011"), b("M0012"), cmp("<", "D0000", 5)), out: [inc("D0000")] },
    { sec: 2, note: "PB-B를 뗄 때마다 숫자 1 빼기 (최소 0)", in: s(f("P000B"), a("M0010"), b("M0011"), b("M0012"), cmp(">", "D0000", 0)), out: [dec("D0000")] },
    { sec: 2, note: "2번 모드가 아니면 숫자 지우기", in: b("M0010"), out: [mov(0, "D0000")] },
    { sec: 2, note: "카운트다운 2초 (SS-C를 켜면 멈춤)", in: s(a("M0011"), b("P0009"), b("T0010")), out: [ton("T0010", 20)] },
    { sec: 2, note: "2초마다 숫자 1 빼기", in: a("T0010"), out: [dec("D0000")] },
    { sec: 2, note: "숫자가 0이 되면 완료 점멸 3회", in: s(p(s(a("M0011"), cmp("=", "D0000", 0)), a("M0012")), a("M0010"), cmp("<", "D0001", 3)), out: [coil("M0012")] },
    { sec: 2, note: "PB-C를 누르면 카운트다운 시작", in: s(p(s(r("P0006"), b("M0012")), a("M0011")), a("M0010"), cmp(">", "D0000", 0)), out: [coil("M0011")] },
    { sec: 2, note: "점멸 : 켜져 있는 1초", in: s(a("M0012"), b("T0012")), out: [ton("T0011", 10)] },
    { sec: 2, note: "점멸 : 꺼져 있는 1초", in: a("T0011"), out: [ton("T0012", 10)] },
    { sec: 2, note: "점멸 횟수 세기", in: a("T0012"), out: [inc("D0001")] },
    { sec: 2, note: "점멸 중이 아니면 횟수 지우기", in: b("M0012"), out: [mov(0, "D0001")] },
    { sec: 2, note: "완료 점멸 신호", in: s(a("M0012"), b("T0011")), out: [coil("M0013")] },

    countRung("P0020", "M0101", 1), countRung("P0021", "M0102", 2), countRung("P0022", "M0103", 3), countRung("P0023", "M0102", 4), countRung("P0024", "M0101", 5)
  ];
  // 1번 과제: 자기유지와 타이머만 쓰는 기초 동작 (1: 차례로 점등, 2: 교대 점멸)
  const basicRung = (out, ...c) => ({ sec: 3, note: NAMES[out] + " 출력", in: p(...c), out: [coil(out)] });
  const odd = () => s(a("M0011"), b("T0006")), even = () => a("T0006");
  const RUNGS_1 = [
    RUNGS_2[0], RUNGS_2[1],

    { sec: 1, note: "PB-A를 누르면 시작해서 계속 유지, PB-B를 누르면 해제", in: s(p(a("P0008"), a("M0001")), a("M0000"), b("P000B")), out: [coil("M0001")] },
    { sec: 1, note: "2초 간격으로 시간 재기", in: a("M0001"), out: [ton("T0000", 20), ton("T0001", 40), ton("T0002", 60), ton("T0003", 80)] },

    { sec: 2, note: "PB-A를 누르면 점멸 시작, PB-B를 누르면 해제", in: s(p(a("P0008"), a("M0011")), a("M0010"), b("P000B")), out: [coil("M0011")] },
    { sec: 2, note: "점멸 : A·C·E가 켜지는 2초", in: s(a("M0011"), b("T0007")), out: [ton("T0006", 20)] },
    { sec: 2, note: "점멸 : B·D가 켜지는 2초", in: a("T0006"), out: [ton("T0007", 20)] },

    basicRung("P0020", a("M0001"), odd()),
    basicRung("P0021", s(a("M0001"), a("T0000")), even()),
    basicRung("P0022", s(a("M0001"), a("T0001")), odd()),
    basicRung("P0023", s(a("M0001"), a("T0002")), even()),
    basicRung("P0024", s(a("M0001"), a("T0003")), odd())
  ];
  const RUNGS = T1 ? RUNGS_1 : T3 ? RUNGS_3 : RUNGS_2;

  const newPlc = () => ({ bits: {}, prev: {}, acc: {}, on: {}, words: {}, fired: new Map(), flow: new Map() });
  const val = (plc, x) => typeof x === "number" ? x : plc.words[x] || 0;
  const OPS = { ">=": (x, y) => x >= y, "=": (x, y) => x === y, "<": (x, y) => x < y, ">": (x, y) => x > y, "<=": (x, y) => x <= y };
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
          else if (v && !plc.fired.get(o)) plc.words[o.d] = val(plc, o.d) + (o.fn === "DECP" ? -1 : 1);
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
  const chart1c = {
    t0: -2, end: 31,
    script: [["P000A", -1.5, 99], ["P0008", 0, 0.4], ["P000B", 3, 3.4], ["P000B", 11.4, 11.8], ["P0008", 18, 18.4], ["P0006", 27.2, 27.6]],
    parts: [{ from: -2, to: 31 }]
  };
  const chart2c = (() => {
    const script = [["P0007", -1.5, 999], ["P0009", 13, 17]];
    let at = 0;
    for (const [d, times] of [["P0008", 4], ["P000B", 1], ["P0008", 3]]) for (let i = 0; i < times; i++, at += 0.7) script.push([d, at, at + 0.3]);
    script.push(["P0006", 8, 8.4]);
    return { t0: -2, end: 31, script, parts: [{ from: -2, to: 31 }] };
  })();
  const chart1a = {
    t0: -2, end: 23,
    script: [["P000A", -1.5, 99], ["P0008", 0, 0.4], ["P000B", 12, 12.4], ["P0008", 15, 15.4], ["P000B", 20, 20.4]],
    parts: [{ from: -2, to: 23 }]
  };
  const chart2a = {
    t0: -2, end: 15,
    script: [["P0007", -1.5, 99], ["P0008", 0, 0.4], ["P000B", 12, 12.4]],
    parts: [{ from: -2, to: 15 }]
  };
  const CHARTS = T1 ? { 1: chart1a, 2: chart2a } : T3 ? { 1: chart1c, 2: chart2c } : { 1: chart1, 2: chart2 };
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
  if (typeof document === "undefined" || typeof TASK === "undefined" || ![1, 2, 3].includes(TASK)) return;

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
  const ROWS = T1 ? { 1: ["P000A", "P0008", "P000B", ...OUTS], 2: ["P0007", "P0008", "P000B", ...OUTS] } : {
    1: ["P0006", "P0008", "P000A", "P000B", ...OUTS],
    2: ["P0006", "P0007", "P0008", "P0009", "P000B", ...OUTS]
  };
  const planned = { 1: record(1), 2: record(2) };
  // PB-A, PB-B, SS-C, PB-C 중 어느 순간에 동작하는지
  const EDGE_MAP = T1 ? { 1: { P0008: "rise", P000B: "rise" }, 2: { P0008: "rise", P000B: "rise" } } : T3 ? { 1: { P0008: "rise", P000B: "rise", P0006: "fall" }, 2: { P0008: "fall", P000B: "fall", P0006: "rise" } }
    : { 1: { P0008: "fall", P000B: "fall", P0009: "fall", P0006: "rise" }, 2: { P0008: "fall", P000B: "fall", P0009: "fall", P0006: "rise" } };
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
    const EDGE = EDGE_MAP[mode];
    const arrows = (source, cls, upto) => rows.map((d, i) => !EDGE[d] ? "" : (source[d] || []).map(run => {
      const rise = EDGE[d] === "rise", at = rise ? run.a : run.b;
      if (at > upto || at < part.from || at > part.to || (!rise && run.open)) return "";
      const x = tx(at), y = 30 + i * CH;
      return `<path class="edge ${EDGE[d]} ${cls}" d="M${x} ${y + 5} V${y + 31} M${x - 5} ${rise ? y + 14 : y + 22} L${x} ${rise ? y + 5 : y + 31} L${x + 5} ${rise ? y + 14 : y + 22} Z"/>`;
    }).join("")).join("");
    const grid = [];
    for (let t = Math.ceil(part.from / 2) * 2; t <= part.to; t += 2) grid.push(`<path class="grid" d="M${tx(t)} 24 V${chartH - 24}"/><text class="sec" x="${tx(t)}" y="${chartH - 8}">${t < 0 ? "" : t - (auto && NO === 2 && mode === 2 ? Math.max(0, Math.ceil(part.from / 2) * 2) : 0)}</text>`);
    const band = (a0, a1, cls, name) => `<rect class="band ${cls}" x="${tx(a0)}" y="4" width="${(a1 - a0) * px}" height="${chartH - 28}"/><text class="bandt ${cls}" x="${tx((a0 + a1) / 2)}" y="19">${name}</text>`;
    let bands = "", skip = "";
    if (auto && T3 && mode === 1) {
      bands = band(0, 6, "ta", "차례 점등") + band(6, 11.4, "tb", "점멸") + band(11.4, 15.4, "ta", "차례 소등") + band(18, 27.6, "tb", "다시 시작 후 정지");
      if (now >= 3) skip = `<text class="skip" x="${tx(3) + 22}" y="${30 + 3 * CH + 23}">무시</text>`;
    }
    if (auto && T1 && mode === 1) bands = band(0, 12, "ta", "차례 점등") + band(15, 20, "tb", "다시 시작");
    if (auto && T1 && mode === 2) bands = [0, 4, 8].map(a0 => band(a0, a0 + 2, "ta", "A·C·E") + band(a0 + 2, a0 + 4, "tb", "B·D")).join("");
    if (auto && T3 && mode === 2) bands = band(0, 8, "ta", "숫자 설정") + band(8, 13, "tb", "카운트다운") + band(13, 17, "ta", "일시 정지") + band(17, 23, "tb", "카운트다운") + band(23, 29, "ta", "완료 점멸");
    if (auto && NO === 2 && mode === 1) {
      bands = band(0, 10, "ta", "패턴 A") + band(13.6, 23.6, "tb", "패턴 B") + band(26, 29.5, "tb", "B 도중 종료");
      skip = [[5.2, 2], [19.6, 1]].map(([t, row]) => now >= t ? `<text class="skip" x="${tx(t) + 22}" y="${30 + row * CH + 23}">무시</text>` : "").join("");
    }
    if (auto && NO === 2 && mode === 2) {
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

  const DESC_3 = {
    1: [["준비", "", "SS-A는 ON, SS-B는 OFF. 이 상태가 아니면 모든 동작이 처음으로 돌아갑니다."],
      ["차례 점등", "ta", "PB-A를 누르는 순간(▲ 상승 엣지) PL-C가 켜지고, 2초 뒤 PL-B·D, 4초 뒤 PL-A·E가 더해집니다."],
      ["점멸", "tb", "6초부터 다섯 램프가 1초 꺼짐, 1초 켜짐을 되풀이합니다."],
      ["차례 소등", "ta", "점멸 중에 PB-B를 누르면(▲) PL-A·E가 바로 꺼지고, 2초 뒤 B·D, 4초 뒤 C가 꺼집니다. 점멸 전의 PB-B는 무시합니다."],
      ["정지", "", "PB-C를 눌렀다 떼는 순간(▼ 하강 엣지) 모두 꺼집니다."]],
    2: [["준비", "", "SS-A는 OFF, SS-B는 ON. 이 상태가 아니면 숫자가 지워집니다."],
      ["숫자 설정", "ta", "PB-A를 뗄 때마다(▼) 1 증가(최대 5), PB-B를 뗄 때마다(▼) 1 감소합니다. 숫자만큼 PL-A부터 켜집니다."],
      ["카운트다운", "tb", "PB-C를 누르는 순간(▲) 2초마다 숫자가 1씩 줄고 램프가 하나씩 꺼집니다."],
      ["일시 정지", "ta", "SS-C를 켜 두는 동안 멈춥니다. 끄면 2초를 다시 재고 이어서 줄어듭니다."],
      ["완료", "", "0이 되면 다섯 램프가 1초 간격으로 3번 깜박입니다."]]
  };
  const DESC_1 = {
    1: [["준비", "", "SS-A는 ON, SS-B는 OFF."],
      ["차례 점등", "ta", "PB-A를 누르면 PL-A가 켜지고, 2초마다 PL-B, C, D, E가 하나씩 더해져 계속 켜져 있습니다."],
      ["정지", "tb", "PB-B를 누르면 모두 꺼집니다."]],
    2: [["준비", "", "SS-A는 OFF, SS-B는 ON."],
      ["교대 점멸", "ta", "PB-A를 누르면 PL-A·C·E와 PL-B·D가 2초씩 번갈아 켜지는 것을 되풀이합니다."],
      ["정지", "tb", "PB-B를 누르면 모두 꺼집니다."]]
  };
  const working = () => ["M0001", "M0011", "M0012"].some(d => plc.bits[d]);
  function stateText(bits, word) {
    if (bits.M0000) return !working() ? "대기 중: PB-A를 누르세요." : bits.M0002 ? "바깥쪽부터 차례로 끄는 중" : plc.bits.T0002 ? "점멸 중: PB-B(차례 소등) 또는 PB-C(정지)" : `차례 점등 중 (${(plc.acc.T0002 / 1000).toFixed(1)}초)`;
    if (bits.M0010) return bits.M0012 ? "카운트 완료: 점멸 중" : bits.M0011 ? (bits.P0009 ? "일시 정지 (SS-C를 끄면 이어서)" : `카운트다운 중: ${word("D0000")}`) : "PB-A(+1), PB-B(−1)로 숫자를 정하고 PB-C를 누르세요.";
    return "SS-A를 ON 하면 1번, SS-B를 ON 하면 2번 동작이 준비됩니다.";
  }

  /* 실행 */
  let plc, rec, t, playing = false, auto = true, manual = {}, speed = 1, mode = 1;
  function showMode(next) {
    mode = next;
    drawLadder(mode);
    $(".plcdesc").innerHTML = `<h3>동작 설명</h3><ul>${(T1 ? DESC_1 : T3 ? DESC_3 : DESC)[mode].map(([k, cls, text]) => `<li><b class="${cls}">${k}</b> ${text}</li>`).join("")}</ul>`;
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
    $("#plccount").innerHTML = mode !== 2 || T1 ? "" : (T3 ? [["현재 숫자", word("D0000"), "D0000"], ["완료 점멸", word("D0001"), "D0001"]] : [["N 반복 횟수", word("D0000"), "D0000"], ["M 램프 개수", word("D0001"), "D0001"], ["지금 회차", bits.M0012 ? word("D0003") : "-", "D0003"]])
      .map(([k, v, d]) => `<div><small>${k}</small><b>${v}</b><small>${d}</small></div>`).join("");
    $("#plcchart").innerHTML = chart(rec, t, auto);
    $("#plcplay").textContent = playing ? "⏸ 멈춤" : "▶ 자동 재생";
    $("#plcstate").textContent = T1 ? (bits.M0000 ? (bits.M0001 ? "차례 점등 중: PB-B를 누르면 정지" : "대기 중: PB-A를 누르세요.")
        : bits.M0010 ? (bits.M0011 ? "교대 점멸 중: PB-B를 누르면 정지" : "대기 중: PB-A를 누르세요.") : "SS-A를 ON 하면 1번, SS-B를 ON 하면 2번 동작이 준비됩니다.")
      : T3 ? stateText(bits, word) : bits.M0000 ? (bits.M0001 ? `패턴 A 동작 중 (${(plc.acc.T0002 / 1000).toFixed(1)}초)`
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
