/* PLC 탭: XG5000처럼 레더를 입력하고(production/editor.js), 타임차트대로 채점한다.
   제어판 동작시험·시뮬레이션의 PLC도 여기서 고른 프로그램으로 돌아간다. */
(function (g) {
  const Y23 = g.YEAR ? g.YEAR === "23" : typeof YEAR !== "undefined" ? YEAR === "23" : process.env.CONTEST_YEAR === "23";
  const IN = Y23 ? [["SS_A", "셀렉터 A"], ["PB_A", "푸시버튼 A"], ["PB_B", "푸시버튼 B"], ["PB_C", "푸시버튼 C"]] : [["SS_A", "셀렉터 A"], ["SS_B", "셀렉터 B"], ["SS_C", "셀렉터 C"], ["PB_A", "푸시버튼 A"], ["PB_B", "푸시버튼 B"], ["PB_C", "푸시버튼 C"]];
  const OUT = Y23 ? [["PL_A", "램프 A"], ["PL_B", "램프 B"], ["PL_C", "램프 C"]] : [["PL_A", "램프 A"], ["PL_B", "램프 B"], ["PL_C", "램프 C"], ["PL_D", "램프 D"], ["PL_E", "램프 E"]];
  const MAP = Object.fromEntries([...IN.map(([k], i) => [k, `P0000${i}`]), ...OUT.map(([k], i) => [k, `P0002${i}`])]);
  const KEYS = Object.keys(MAP);
  const valueAt = (wave, ms) => { let v = 0; for (const [t, x] of wave || []) { if (t > ms) break; v = x; } return v; };
  Object.assign(g, { BOARD_IN: IN, BOARD_INFO: Object.fromEntries([...IN, ...OUT].map(([k, name]) => [k, { name, addr: MAP[k] }])), waveAt: valueAt });

  /* ── 예시 정답 ── "/X" b접점, "^X" 상승, "vX" 하강, "?>,D00000,0" 비교, [[…],[…]] 병렬 */
  const P = { SSA: MAP.SS_A, SSB: MAP.SS_B, SSC: MAP.SS_C, PBA: MAP.PB_A, PBB: MAP.PB_B, PBC: MAP.PB_C };
  const or = (...list) => list.map(x => [x].flat());
  const RUNGS = Y23 ? [
    { note: "타임차트1 선택 : SS_A OFF(좌측)", in: ["/" + P.SSA], out: ["M00000"] },
    { note: "A 구간 기억 (B 구간과 인터록)", in: ["^" + P.PBA, "M00000", "/M00001", "/M00002"], out: ["S M00001"] },
    { note: "B 구간 기억 (A 구간과 인터록)", in: ["^" + P.PBB, "M00000", "/M00001", "/M00002"], out: ["S M00002"] },
    { note: "타임차트1 초기화 : PB_C 또는 선택 전환", in: [or("^" + P.PBC, "/M00000")], out: ["R M00001", "R M00002"] },
    { note: "1초 순서 : 첫 번째", in: [or("M00001", "M00002"), or("/T0001", "T0003")], out: ["M00010"] },
    { note: "1초 순서 : 두 번째", in: [or("M00001", "M00002"), "T0001", "/T0002"], out: ["M00011"] },
    { note: "1초 순서 : 세 번째", in: [or("M00001", "M00002"), "T0002", "/T0003"], out: ["M00012"] },
    { note: "1초 간격 타이머 (3초마다 반복)", in: [or("M00001", "M00002"), "/T0003"], out: ["TON,T0001,10", "TON,T0002,20", "TON,T0003,30"] },

    { note: "타임차트2 선택 : SS_A ON(우측)", in: [P.SSA], out: ["M00100"] },
    { note: "타임차트2 초기화 : SS_A OFF", in: ["/M00100"], out: ["MOV,0,D00000", "MOV,0,D00001", "R M00101", "R M00102"] },
    { note: "PB_A : m 누적 (최대 5)", in: ["^" + P.PBA, "M00100", "/M00101", "?<,D00000,5"], out: ["INCP,D00000"] },
    { note: "PB_B : n 누적 (최대 5)", in: ["^" + P.PBB, "M00100", "/M00101", "?<,D00001,5"], out: ["INCP,D00001"] },
    { note: "PB_C를 누르면 m, n 잠금", in: ["^" + P.PBC, "M00100", "?>,D00000,0", "?>,D00001,0"], out: ["S M00101"] },
    { note: "PB_C를 떼는 순간(하강) 동작 시작", in: ["v" + P.PBC, "M00101"], out: ["S M00102"] },
    { note: "초를 타이머 값(0.1초)으로", in: ["M00100"], out: ["MUL,D00000,10,D00010", "MUL,D00001,10,D00011", "ADD,D00010,D00011,D00012"] },
    { note: "m초, m+n초 타이머", in: ["M00102"], out: ["TON,T0010,D00010", "TON,T0011,D00012"] },
    { note: "끝나면 동작 해제", in: ["T0011"], out: ["R M00102"] },
    { note: "PL_A : m초", in: ["M00102", "/T0010"], out: ["M00110"] },
    { note: "PL_B : m초 뒤 n초", in: ["M00102", "T0010", "/T0011"], out: ["M00111"] },
    { note: "PL_C : SS_A ON일 때 PL_A, PL_B의 NOT", in: ["M00100", "/M00110", "/M00111"], out: ["M00112"] },

    { note: "출력 PL_A", in: [or(["M00001", "M00010"], ["M00002", "M00012"], "M00110")], out: [MAP.PL_A] },
    { note: "출력 PL_B", in: [or("M00011", "M00111")], out: [MAP.PL_B] },
    { note: "출력 PL_C", in: [or(["M00001", "M00012"], ["M00002", "M00010"], "M00112")], out: [MAP.PL_C] }
  ] : [
    { note: "과제1 선택 : SS_A ON, SS_B OFF", in: [P.SSA, "/" + P.SSB], out: ["M00000"] },
    { note: "과제1 A 구간 기억 (동작 중의 입력은 받지 않는다)", in: ["^" + P.PBA, "M00000", "/M00001", "/M00002"], out: ["S M00001"] },
    { note: "과제1 B 구간 기억", in: ["^" + P.PBB, "M00000", "/M00001", "/M00002"], out: ["S M00002"] },
    { note: "과제1 초기화 : PB_C 또는 선택 해제", in: [or("^" + P.PBC, "/M00000")], out: ["R M00001", "R M00002"] },
    { note: "1초 순서 : 첫 번째", in: [or("M00001", "M00002"), or("/T0001", "T0003")], out: ["M00010"] },
    { note: "1초 순서 : 두 번째", in: [or("M00001", "M00002"), "T0001", "/T0002"], out: ["M00011"] },
    { note: "1초 순서 : 세 번째", in: [or("M00001", "M00002"), "T0002", "/T0003"], out: ["M00012"] },
    { note: "1초 간격 타이머 (3초마다 반복)", in: [or("M00001", "M00002"), "/T0003"], out: ["TON,T0001,10", "TON,T0002,20", "TON,T0003,30"] },
    { note: "과제1 PL_A·E 신호", in: [or(["M00001", "M00010"], ["M00002", "M00012"])], out: ["M00020"] },
    { note: "과제1 PL_B·D 신호", in: ["M00011"], out: ["M00021"] },
    { note: "과제1 PL_C 신호", in: [or(["M00001", "M00012"], ["M00002", "M00010"])], out: ["M00022"] },

    { note: "과제2 선택 : SS_A OFF, SS_B ON", in: ["/" + P.SSA, P.SSB], out: ["M00100"] },
    { note: "과제2 초기화 : 선택 해제 또는 SS_C", in: [or("/M00100", "^" + P.SSC)], out: ["MOV,0,D00000", "MOV,0,D00001", "R M00101", "R M00102"] },
    { note: "PB_A : m 누적 (최대 5)", in: ["^" + P.PBA, "M00100", "/M00101", "?<,D00000,5"], out: ["INCP,D00000"] },
    { note: "PB_B : n 누적 (최대 5)", in: ["^" + P.PBB, "M00100", "/M00101", "?<,D00001,5"], out: ["INCP,D00001"] },
    { note: "PB_C를 누르면 m, n 잠금", in: ["^" + P.PBC, "M00100", "?>,D00000,0", "?>,D00001,0"], out: ["S M00101"] },
    { note: "PB_C를 떼는 순간(하강) 동작 시작", in: ["v" + P.PBC, "M00101"], out: ["S M00102"] },
    { note: "초를 타이머 값(0.1초)으로", in: ["M00100"], out: ["MUL,D00000,10,D00010", "MUL,D00001,10,D00011", "ADD,D00010,D00011,D00012"] },
    { note: "m초, m+n초 타이머", in: ["M00102"], out: ["TON,T0010,D00010", "TON,T0011,D00012"] },
    { note: "끝나면 동작 해제", in: ["T0011"], out: ["R M00102"] },
    { note: "PL_A : m초", in: ["M00102", "/T0010"], out: ["M00110"] },
    { note: "PL_B : m초 뒤 n초", in: ["M00102", "T0010", "/T0011"], out: ["M00111"] },
    { note: "PL_C : PL_A의 NOT", in: ["M00100", "/M00110"], out: ["M00112"] },
    { note: "PL_D : PL_B의 NOT", in: ["M00100", "/M00111"], out: ["M00113"] },
    { note: "PL_E : PL_C XOR PL_D", in: [or(["M00112", "/M00113"], ["/M00112", "M00113"]), "M00100"], out: ["M00114"] },

    { note: "출력", in: [or("M00020", "M00110")], out: ["P00020"] },
    { in: [or("M00021", "M00111")], out: ["P00021"] },
    { in: [or("M00022", "M00112")], out: ["P00022"] },
    { in: [or("M00021", "M00113")], out: ["P00023"] },
    { in: [or("M00020", "M00114")], out: ["P00024"] }
  ];
  const NAMES = {
    M00000: "과제1", M00001: "A구간", M00002: "B구간", M00010: "1번째", M00011: "2번째", M00012: "3번째", M00020: "A·E", M00021: "B·D", M00022: "C",
    M00100: "과제2", M00101: "m,n잠금", M00102: "동작중", M00110: "A신호", M00111: "B신호", M00112: "C신호", M00113: "D신호", M00114: "E신호",
    D00000: "m", D00001: "n"
  };
  function build(rungs) {
    const p = { contacts: [], wires: [], links: [], outputs: [], comments: [], unknown: [], names: { ...NAMES } };
    const types = { "/": "b", "^": "up", v: "down", "?": "cmp" };
    const contact = (row, col, s) => p.contacts.push({ row, col, type: types[s[0]] || "a", dev: types[s[0]] ? s.slice(1) : s });
    let top = 0;
    for (const r of rungs) {
      if (r.note) p.comments.push({ row: top++, title: true, text: r.note });
      let col = 0, height = r.out.length;
      for (const term of r.in) {
        if (typeof term === "string") { contact(top, col++, term); continue; }
        const width = Math.max(...term.map(b => b.length));
        term.forEach((branch, i) => {
          branch.forEach((s, k) => contact(top + i, col + k, s));
          if (branch.length < width) p.wires.push({ row: top + i, from: col + branch.length, to: col + width });
          if (i) { if (col) p.links.push({ row: top + i - 1, at: col }); p.links.push({ row: top + i - 1, at: col + width }); }
        });
        height = Math.max(height, term.length);
        col += width;
      }
      r.out.forEach((text, i) => {
        if (i) p.links.push({ row: top + i - 1, at: col });
        p.wires.push({ row: top + i, from: col, to: 31 });
        const coil = /^(?:([SR]) )?([PMKCT]\w+)$/.exec(text);
        p.outputs.push({ row: top + i, col: 31, kind: coil ? "coil" : "func", mode: coil?.[1] || "", text: coil ? coil[2] : text });
      });
      top += height;
    }
    for (const [k] of [...IN, ...OUT]) p.names[MAP[k]] = k;
    return p;
  }

  /* ── 시험지 타임차트: [입력, 누르는 시각, 떼는 시각](초) ── */
  const press = (name, ...times) => times.map(t => [name, t, t + .4]);
  const tap = (name, ...times) => times.map(t => [name, t, t + .35]);
  const SCENES = Y23 ? [
    { task: 1, name: "타임차트 1", end: 21, script: [["SS_A", 13, 15],
      ...tap("PB_A", 1, 3.35, 11.35, 13.35, 15), ...tap("PB_B", 4.35, 8, 10.35, 14.35), ...tap("PB_C", 6, 20)] },
    { task: 1, name: "타임차트 1 추가 확인 (B 도중 PB_A 무시)", end: 14, script: [...tap("PB_B", 1), ...tap("PB_A", 2.5, 8), ...tap("PB_C", 6.4, 12.2)] },
    { task: 2, name: "타임차트 2", end: 21, script: [["SS_A", 0, 11], ["SS_A", 12, 20],
      ...tap("PB_A", 1, 1.65, 2.3, 7, 13, 13.65), ...tap("PB_B", 3, 3.65, 6, 15), ["PB_C", 4.35, 5], ["PB_C", 15.35, 16]] },
    { task: 2, name: "타임차트 2 추가 확인 (최대 5, 값 잠금, 다시 실행)", end: 24, script: [["SS_A", 0, 99],
      ...tap("PB_A", 1, 1.7, 2.4, 3.1, 3.8, 4.5, 5.2), ...tap("PB_B", 6), ["PB_C", 7, 8], ...tap("PB_A", 9), ...tap("PB_B", 10), ["PB_C", 15, 16]] }
  ] : [
    { task: 1, name: "과제 1 타임차트", end: 22, script: [["SS_A", 0, 13], ["SS_A", 15, 99], ["SS_B", 13, 15],
      ...press("PB_A", 1, 3, 11, 13.2, 15), ...press("PB_B", 4, 8, 10, 14), ...press("PB_C", 6, 13, 20)] },
    { task: 1, name: "과제 1 추가 확인 (B 도중 PB_A 무시)", end: 14, script: [["SS_A", 0, 99], ...press("PB_B", 1), ...press("PB_A", 2.5, 8), ...press("PB_C", 6.4, 12.2)] },
    { task: 2, name: "과제 2 타임차트", end: 22, script: [["SS_B", 0, 19], ["SS_B", 20, 99], ["SS_A", 20, 21], ["SS_C", 11, 11.4],
      ...press("PB_A", 1, 1.7, 2.4, 7, 12, 12.7), ...press("PB_B", 3, 3.6, 6.2, 14), ["PB_C", 4, 5], ["PB_C", 14.6, 15]] },
    { task: 2, name: "과제 2 추가 확인 (최대 5, 값 잠금, 다시 실행)", end: 24, script: [["SS_B", 0, 99],
      ...press("PB_A", 1, 1.7, 2.4, 3.1, 3.8, 4.5, 5.2), ...press("PB_B", 6), ["PB_C", 7, 8], ...press("PB_A", 9), ...press("PB_B", 10), ["PB_C", 15, 16]] }
  ];
  const inputAt = (scene, ms) => {
    const now = Object.fromEntries(IN.map(([k]) => [k, 0]));
    for (const [k, a, b] of scene.script) if (ms >= Math.round(a * 1000) && ms < Math.round(b * 1000)) now[k] = 1;
    return now;
  };
  /* 동작사항을 그대로 옮긴 기준 동작 */
  function reference() {
    let prev = {}, run = null, from = 0, m = 0, n = 0, lock = false, go = null;
    return (now, t) => {
      const up = k => now[k] && !prev[k], down = k => !now[k] && prev[k];
      const out = Object.fromEntries(OUT.map(([k]) => [k, 0]));
      const one = Y23 ? !now.SS_A : now.SS_A && !now.SS_B, two = Y23 ? now.SS_A : !now.SS_A && now.SS_B;
      if (!one || up("PB_C")) run = null;
      else if (!run && (up("PB_A") || up("PB_B"))) { run = up("PB_A") ? "A" : "B"; from = t; }
      if (run) {
        const order = Y23 ? [["PL_A"], ["PL_B"], ["PL_C"]] : [["PL_A", "PL_E"], ["PL_B", "PL_D"], ["PL_C"]];
        if (run === "B") order.reverse();
        for (const k of order[Math.floor((t - from) / 1000) % 3]) out[k] = 1;
      }
      if (!two || up("SS_C")) { m = n = 0; lock = false; go = null; }
      if (two) {
        if (!lock && up("PB_A")) m = Math.min(5, m + 1);
        if (!lock && up("PB_B")) n = Math.min(5, n + 1);
        if (up("PB_C") && m && n) lock = true;
        if (down("PB_C") && lock && go === null && m && n) go = t;
        if (go !== null && t - go >= (m + n) * 1000) go = null;
        const a = go !== null && t - go < m * 1000, b = go !== null && !a;
        out.PL_A = +a; out.PL_B = +b;
        if (Y23) out.PL_C = +!(a || b);
        else { out.PL_C = +!a; out.PL_D = +!b; out.PL_E = out.PL_C ^ out.PL_D; }
      }
      prev = now;
      return out;
    };
  }
  const record = (waves, t, values) => { for (const k of KEYS) { const w = waves[k] ||= [], v = +!!values[k]; if (!w.length || w[w.length - 1][1] !== v) w.push([t, v]); } };
  // 한 장면을 돌려 기준(want)과 내 프로그램(got)의 파형을 만든다
  function runScene(scene, program) {
    const want = {}, got = {}, ref = reference(), plc = program && g.createPlc(program);
    for (let t = 0; t < scene.end * 1000; t += 10) {
      const now = inputAt(scene, t);
      record(want, t, { ...now, ...ref(now, t) });
      if (!plc) continue;
      for (const [k] of IN) plc.bit[MAP[k]] = !!now[k];
      plc.scan(10);
      record(got, t, { ...now, ...Object.fromEntries(OUT.map(([k]) => [k, plc.bit[MAP[k]]])) });
    }
    return { want, got };
  }
  const TOL = 250;
  function gradeScene(scene, program) {
    const { want, got } = runScene(scene, program), bad = {};
    // 스캔 한두 번 늦는 것은 넘어가고, 0.1초 넘게 다를 때만 틀린 것으로 본다
    for (const [k] of OUT) for (let t = 0, run = 0; t < scene.end * 1000 - TOL; t += 10) {
      const w = valueAt(want[k], t);
      const stable = valueAt(want[k], t - TOL) === w && valueAt(want[k], t + TOL) === w;
      run = stable && valueAt(got[k], t) !== w ? run + 10 : 0;
      if (run >= 100) { bad[k] = { t: t - 90, want: w, got: 1 - w }; break; }
    }
    return { want, got, bad, ok: !Object.keys(bad).length };
  }
  const grade = program => SCENES.map(scene => ({ scene, ...gradeScene(scene, program) }));

  const ANSWER = build(RUNGS);
  if (typeof module !== "undefined") module.exports = { ANSWER, SCENES, grade, runScene, MAP };
  if (typeof document === "undefined") return;

  /* ── 화면 ── */
  const section = document.getElementById("tab-plc");
  const tool = (act, label, keyName) => `<button type="button" data-act="${act}">${label}${keyName ? ` <small>${keyName}</small>` : ""}</button>`;
  const chartOf = (scene, waves, extra = {}) => g.timingChart({ keys: KEYS, want: waves.want, to: scene.end, w: 760, ...extra });
  section.innerHTML = `<div class="plcgrid">
    <div class="plcinfo">
      <h2>PLC 과제</h2>${Y23 ? `
      <p>SS_A의 위치를 바꿀 때마다 현재 동작의 입력 값은 초기화된다. 타임차트 1칸은 1초.</p>
      <h3>타임차트 1 (SS_A 좌측 · OFF)</h3><ul>
        <li>PB_A(↑): PL_A → PL_B → PL_C 1초씩, A 구간 반복.</li>
        <li>PB_B(↑): PL_C → PL_B → PL_A 1초씩, B 구간 반복.</li>
        <li>PB_C(↑): 동작 초기화.</li>
        <li>A 구간과 B 구간은 인터록 처리한다.</li></ul>
      <div class="chart">${chartOf(SCENES[0], runScene(SCENES[0]))}</div>
      <h3>타임차트 2 (SS_A 우측 · ON)</h3><ul>
        <li>PB_A(↑) 횟수 m, PB_B(↑) 횟수 n을 누적 (최대 5).</li>
        <li>SS_A를 OFF로 초기화하기 전까지 m, n은 바뀌지 않는다.</li>
        <li>m, n &gt; 0일 때 PB_C(↓): PL_A는 m초, 이어서 PL_B는 n초 점등 후 소등.</li>
        <li>PL_C: SS_A ON일 때 점등하고 PL_A, PL_B의 NOT 반전 동작.</li></ul>
      <div class="chart">${chartOf(SCENES[2], runScene(SCENES[2]))}</div>` : `
      <h3>과제 1</h3><ul>
        <li>타임차트 1칸은 1초, SS_C는 쓰지 않는다.</li>
        <li>SS_A ON, SS_B OFF일 때 동작 선택. SS_A OFF 또는 SS_B ON이면 초기화.</li>
        <li>PB_A(↑): PL_A·E → PL_B·D → PL_C 1초씩, A 구간 반복.</li>
        <li>PB_B(↑): PL_C → PL_B·D → PL_A·E 1초씩, B 구간 반복.</li>
        <li>언제든지 PB_C를 입력하면 초기화.</li></ul>
      <div class="chart">${chartOf(SCENES[0], runScene(SCENES[0]))}</div>
      <h3>과제 2</h3><ul>
        <li>SS_A OFF, SS_B ON일 때 동작 선택. SS_A ON 또는 SS_B OFF면 초기화.</li>
        <li>PB_A(↑) 횟수 m, PB_B(↑) 횟수 n을 누적 (최대 5).</li>
        <li>PB_C를 입력하면 SS_C로 초기화하기 전까지 m, n은 바뀌지 않는다.</li>
        <li>m, n &gt; 0일 때 PB_C(↓): PL_A는 m초, 이어서 PL_B는 n초 점등 후 소등.</li>
        <li>선택 중 PL_C = NOT PL_A, PL_D = NOT PL_B, PL_E = PL_C XOR PL_D.</li></ul>
      <div class="chart">${chartOf(SCENES[2], runScene(SCENES[2]))}</div>`}
      <h3>입출력 번지 (결선도 순서)</h3>
      <table><tr>${IN.map(([k]) => `<th>${k}</th>`).join("")}</tr><tr>${IN.map(([k]) => `<td>${MAP[k]}</td>`).join("")}</tr></table>
      <table><tr>${OUT.map(([k]) => `<th>${k}</th>`).join("")}</tr><tr>${OUT.map(([k]) => `<td>${MAP[k]}</td>`).join("")}</tr></table>
    </div>
    <div class="plcedit">
      <div class="bar">
        <label>실행할 프로그램 <select id="plcsrc"><option value="mine">내 프로그램</option><option value="answer">예시 정답</option></select></label>
        <button type="button" id="plcgrade">📝 타임차트 채점</button><button type="button" id="plctake">📥 예시 정답을 편집기로</button>
        <label class="file">XG5000 파일(.xgwx) 열기<input type="file" id="plcfile" accept=".xgwx" hidden></label>
      </div>
      <div id="plcresult"></div>
      <div class="bar" id="plcio">${IN.map(([k]) => `<button type="button" data-in="${k}">${k}</button>`).join("")}<button type="button" id="plcreset">⟲ PLC 초기화</button><span class="gap"></span>${OUT.map(([k]) => `<em data-out="${k}">${k}</em>`).join("")}</div>
      <div id="editBar">
        <p id="plclink" role="status"></p>
        <div class="tools">${tool("a", "┤├", "F3")}${tool("b", "┤/├", "F4")}${tool("up", "┤↑├", "sF1")}${tool("down", "┤↓├", "sF2")}${tool("cmp", "비교", "&gt; = &lt;")}${tool("hline", "─ 가로선", "F5")}${tool("vline", "│ 세로선", "F6")}${tool("coil", "( ) 코일", "F9")}${tool("set", "(S)", "sF3")}${tool("rst", "(R)", "sF4")}${tool("func", "명령", "F10")}</div>
        <div class="tools">${tool("note", "설명문")}${tool("insCell", "칸 삽입", "Ctrl+I")}${tool("delCell", "칸 삭제", "Ctrl+T")}${tool("insRow", "줄 삽입", "Ctrl+L")}${tool("delRow", "줄 삭제", "Ctrl+D")}${tool("cut", "잘라내기", "Ctrl+X")}${tool("copy", "복사", "Ctrl+C")}${tool("paste", "붙여넣기", "Ctrl+V")}${tool("del", "지우기", "Del")}${tool("undo", "되돌리기", "Ctrl+Z")}<span class="gap"></span>${tool("full", "전체 화면")}${tool("save", "저장")}${tool("load", "불러오기")}${tool("clear", "모두 지우기")}<input type="file" accept=".json" hidden></div>
        <form class="edAsk" hidden><label><span></span><input list="edVars" autocomplete="off" spellcheck="false"></label><button>확인</button><button type="button">취소</button></form>
        <datalist id="edVars"></datalist>
        <p class="msg" role="status"></p>
      </div>
      <div id="ladder" tabindex="0" aria-label="레더 편집기"></div>
      <details id="varBox"><summary>변수·설명</summary><div id="vars"></div></details>
    </div>
  </div>`;
  const $ = s => section.querySelector(s), $$ = s => [...section.querySelectorAll(s)];
  const note = (text, cls = "") => { const el = $("#plclink"); el.textContent = text; el.className = cls; };

  let view = null, live = null, held = {}, source = null;
  try { source = localStorage.getItem(STORE_KEY + "_prog_src"); } catch (e) {}
  const editor = g.createEditor({
    host: $("#ladder"), bar: $("#editBar"), table: $("#vars"), keysOf: () => KEYS, getMap: () => MAP,
    setAddr: () => { note("입출력 번지는 결선도에 맞춰 고정되어 있습니다.", "bad"); },
    onChange: () => {
      if (source !== "mine") choose("mine", false);
      reload();
    }
  });
  const usingMine = () => source === "mine" || (source !== "answer" && !editor.empty());
  const program = () => usingMine() ? editor.program() : ANSWER;
  g.PLC_PROGRAM = { label: () => usingMine() ? "내 프로그램" : "예시 정답" };
  g.PLCSIM = {
    newPlc: () => { const p = g.createPlc(program()); return { p, bits: p.bit }; },
    cycle: (state, input, ms) => { Object.assign(state.p.bit, input); state.p.scan(ms); state.p.scan(0); }
  };
  // 프로그램이 바뀌면 편집 화면과 제어판·시뮬레이션의 PLC를 새로 시작한다
  function reload() {
    view = editor.render();
    view.fit(true);
    live = g.createPlc(program());
    $("#plcsrc").value = usingMine() ? "mine" : "answer";
    const faults = editor.empty() ? [] : editor.check();
    note(editor.empty() ? (usingMine() ? "○ 레더를 입력하면 바로 동작합니다." : "○ 아직 입력한 레더가 없어 예시 정답으로 동작합니다. 레더를 입력하면 내 프로그램이 동작합니다.")
      : faults.length ? "⚠ " + faults.join("  ") : `● RUN · ${g.PLC_PROGRAM.label()}이 스위치·제어판·시뮬레이션에 연결되어 있습니다.`, faults.length ? "bad" : editor.empty() ? "" : "on");
    if (typeof panelMachine !== "undefined") { [panelMachine, simMachine].forEach(m => { m.plc = null; }); refreshPanel(); refreshSim(); }
    paint();
  }
  function choose(next, apply = true) {
    source = next;
    try { localStorage.setItem(STORE_KEY + "_prog_src", next); } catch (e) {}
    if (apply) reload();
  }
  $("#plcsrc").onchange = e => choose(e.target.value);
  $("#plctake").onclick = () => {
    if (!editor.empty() && !confirm("작성하던 레더를 지우고 예시 정답을 옮길까요?")) return;
    editor.take(ANSWER);
    choose("mine");
  };
  $("#plcfile").onchange = async e => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const parsed = await g.parseXgwx(new Uint8Array(await f.arrayBuffer()));
      if (!parsed.programs.length) throw new Error("파일에 저장된 레더 프로그램이 없습니다");
      if (!editor.empty() && !confirm("작성하던 레더를 지우고 파일의 프로그램을 옮길까요?")) return;
      const p = parsed.programs[0];
      editor.take(p);
      choose("mine");
      if (p.unknown.length) note(`⚠ 해석하지 못한 요소가 ${p.unknown.length}개 있어 빠졌습니다.`, "bad");
    } catch (err) { note("파일을 읽지 못했습니다: " + err.message, "bad"); }
  };

  const word = v => v ? "켜져 있어야" : "꺼져 있어야";
  $("#plcgrade").onclick = () => {
    const box = $("#plcresult");
    if (usingMine() && editor.empty()) { box.innerHTML = '<p class="warn">먼저 레더를 입력하세요.</p>'; return; }
    const faults = usingMine() ? editor.check() : [], res = grade(program());
    const passed = task => res.filter(r => r.scene.task === task).every(r => r.ok);
    box.innerHTML = `<p class="score">${g.PLC_PROGRAM.label()} · 과제 1 ${passed(1) ? "✔ 통과" : "✘ 다름"} · 과제 2 ${passed(2) ? "✔ 통과" : "✘ 다름"}</p>` +
      (faults.length ? `<p class="warn">프로그램 검사: ${faults.join(" ")}</p>` : "") +
      res.map(r => `<details class="${r.ok ? "pass" : "fail"}"${r.ok ? "" : " open"}><summary>${r.ok ? "✔" : "✘"} ${r.scene.name}</summary>
        ${r.ok ? "" : `<ul>${Object.entries(r.bad).map(([k, b]) => `<li>${(b.t / 1000).toFixed(1)}초: ${k}가 ${word(b.want)} 합니다.</li>`).join("")}</ul><p class="legend">초록 = 기준, <b>주황 점선</b> = 내 프로그램, 빨간 칸 = 처음 달라진 곳</p>`}
        <div class="chart">${chartOf(r.scene, r, { got: r.got, bad: r.bad })}</div></details>`).join("");
    if (usingMine()) document.dispatchEvent(new CustomEvent("plcgrade", { detail: { 1: passed(1), 2: passed(2) } }));
  };

  function paint() {
    $$("#plcio [data-in]").forEach(b => b.classList.toggle("on", !!held[b.dataset.in]));
    $$("#plcio [data-out]").forEach(el => el.classList.toggle("on", !!live?.bit[MAP[el.dataset.out]]));
    if (view && live) view.update(live, false);
  }
  function step(ms) {
    for (const [k] of IN) live.bit[MAP[k]] = !!held[k];
    live.scan(ms);
    paint();
  }
  $$("#plcio [data-in]").forEach(b => {
    const k = b.dataset.in, set = v => { held[k] = v; step(0); };
    if (k.startsWith("SS")) { b.onclick = () => set(!held[k]); return; }
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); set(true); };
    b.onpointerup = b.onpointercancel = () => set(false);
    b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); set(true); } };
    b.onkeyup = e => { if (e.key === " " || e.key === "Enter") set(false); };
  });
  $("#plcreset").onclick = () => { held = {}; live = g.createPlc(program()); step(0); };
  let last = null;
  setInterval(() => {
    const now = performance.now(), passed = last === null ? 0 : Math.min(500, now - last);
    last = now;
    if (!section.hidden && live) step(passed);
  }, 50);

  editor.open(Y23 ? "contest23" : "contest1", true);
  reload();
  // 탭이 보이기 시작할 때 다시 그려야 스크롤·커서 위치가 맞는다
  document.querySelector('nav [data-tab="plc"]').addEventListener("click", () => setTimeout(() => { view = editor.render(); view.fit(true); paint(); }));
})(globalThis);
