/* 제어 실습판(화면과 무관한 계산): 스위치·램프·모터·실린더, 과제 만들기, 타이밍 비교 채점 */
(function (g) {
  const IN = [
    ["PB1", "P00000", "푸시버튼 1"], ["PB2", "P00001", "푸시버튼 2"], ["PB3", "P00002", "푸시버튼 3"], ["PB4", "P00003", "푸시버튼 4"],
    ["SS1", "P00004", "선택스위치"], ["EMG", "P00005", "비상정지"], ["S1", "P00006", "물체 감지 센서"], ["S2", "P00007", "금속 감지 센서"],
    ["LSA1", "P00008", "A실린더 후진 센서"], ["LSA2", "P00009", "A실린더 전진 센서"], ["LSB1", "P0000A", "B실린더 후진 센서"], ["LSB2", "P0000B", "B실린더 전진 센서"]
  ];
  const OUT = [
    ["RL", "P00010", "적색램프"], ["YL", "P00011", "황색램프"], ["GL", "P00012", "녹색램프"], ["WL", "P00013", "백색램프"],
    ["BZ", "P00014", "버저"], ["MC", "P00015", "모터"], ["SOLA", "P00016", "A실린더 전진"], ["SOLB", "P00017", "B실린더 전진"]
  ];
  const STROKE = 800, STEP = 10;
  const INFO = Object.fromEntries([...IN, ...OUT].map(([k, addr, name]) => [k, { addr, name }]));
  const STANDARD = Object.fromEntries([...IN, ...OUT].map(([k, addr]) => [k, addr]));

  const createBoard = () => ({ held: {}, out: {}, cyl: { A: 0, B: 0 }, time: 0 });
  // 지금 켜져 있는 입력. 실린더 센서는 실린더 위치로 정해진다
  const inputs = b => ({ ...b.held, LSA1: b.cyl.A <= 0.02, LSA2: b.cyl.A >= 0.98, LSB1: b.cyl.B <= 0.02, LSB2: b.cyl.B >= 0.98 });
  function boardScan(plc, b, map, ms) {
    const now = inputs(b);
    for (const [k] of IN) if (map[k]) plc.bit[map[k]] = !!now[k];
    plc.scan(ms); b.time += ms;
    for (const [k] of OUT) b.out[k] = !!(map[k] && plc.bit[map[k]]);
    for (const c of ["A", "B"]) b.cyl[c] = Math.max(0, Math.min(1, b.cyl[c] + (b.out["SOL" + c] ? 1 : -1) * ms / STROKE));
  }

  /* ── 조작 대본: "PB1@0.5 SS1@2-8" = 0.5초에 PB1을 0.3초 누르고, SS1은 2~8초 동안 켠다 ── */
  const script = text => text.trim().split(/\s+/).filter(Boolean).flatMap(w => {
    const [k, when] = w.split("@"), [a, b] = when.split("-").map(Number);
    return [[a * 1000, k, true], [(b ?? a + 0.3) * 1000, k, false]];
  }).sort((a, b) => a[0] - b[0]);
  // 대본대로 조작하며 모든 신호가 바뀐 시각을 적는다: { GL: [[0, 0], [500, 1], …] }
  function record(plc, map, scene) {
    const b = createBoard(), todo = script(scene.do), waves = {};
    for (let t = 0; t < scene.end * 1000; t += STEP) {
      while (todo.length && todo[0][0] <= t) { const [, k, v] = todo.shift(); b.held[k] = v; }
      const now = inputs(b); boardScan(plc, b, map, STEP);
      for (const [k] of [...IN, ...OUT]) { const v = +!!(k in INFO && (k in b.out ? b.out[k] : now[k])), w = waves[k] = waves[k] || []; if (!w.length || w[w.length - 1][1] !== v) w.push([t, v]); }
    }
    return waves;
  }

  /* ── 과제 ── */
  // 레더의 PB1, GL 같은 이름을 표준 주소로 바꾼다
  const swap = s => s.replace(/[A-Z]+[A-Z0-9]*/g, w => STANDARD[w] || w);
  function taskLadder(task) {
    const deep = x => Array.isArray(x) ? x.map(deep) : swap(x);
    const prog = g.buildLadder(task.rungs.map(r => ({ note: r.note, in: deep(r.in), out: r.out.map(swap) })));
    prog.names = { ...(task.names || {}) };
    for (const k in INFO) prog.names[INFO[k].addr] = k;
    return prog;
  }
  // 예시 정답을 돌려 기준 타이밍을 만든다
  function prepareTask(task) {
    const prog = taskLadder(task);
    return { ...task, scenes: task.scenes.map(s => ({ ...s, waves: Object.fromEntries(Object.entries(record(g.createPlc(prog), STANDARD, s)).filter(([k]) => task.use.includes(k))) })) };
  }

  /* ── 채점: 기준 타이밍과 0.25초 넘게 다르면 틀린 것으로 본다 ── */
  const valueAt = (w, t) => { let v = 0; for (const [a, x] of w) { if (a > t) break; v = x; } return v; };
  // 점멸 구간(0.35~0.65초 간격이 이어지는 곳)을 2로 바꾼다. 클록 접점을 써도 되도록 박자는 따지지 않는다
  function blinkWave(w) {
    const spans = [];
    for (let i = 0; i < w.length; i++) {
      let j = i; while (j + 1 < w.length && w[j + 1][0] - w[j][0] <= 650 && (w[j + 1][0] - w[j][0] >= 350 || j === i)) j++;
      if (j - i >= 3) { spans.push([w[i][0] - 300, w[j][0] + 300]); i = j; }
    }
    return t => spans.some(([a, b]) => t >= a && t <= b) ? 2 : valueAt(w, t);
  }
  function compareWave(want, got, end, blink) {
    const f = blink ? blinkWave(want) : t => valueAt(want, t), h = blink ? blinkWave(got) : t => valueAt(got, t), limit = blink ? 900 : 250;
    let from = null;
    for (let t = 0; t <= end * 1000; t += STEP) {
      if (f(t) === h(t)) { from = null; continue; }
      if (from === null) from = t;
      if (t - from > limit) return { t: from, want: f(t), got: h(t) };
    }
    return null;
  }
  function gradeTask(task, makePlc, map) {
    return task.scenes.map(s => {
      const waves = record(makePlc(), map, s), outs = task.use.filter(k => OUT.some(o => o[0] === k));
      const checks = outs.map(k => ({ key: k, name: INFO[k].name, bad: compareWave(s.waves[k], waves[k], s.end, (task.blink || []).includes(k)) }));
      return { name: s.name, end: s.end, want: s.waves, got: waves, checks, ok: checks.every(c => !c.bad) };
    });
  }

  Object.assign(g, { BOARD_IN: IN, BOARD_OUT: OUT, BOARD_INFO: INFO, BOARD_MAP: STANDARD, createBoard, boardScan, boardScript: script, boardInputs: inputs, prepareTask, taskLadder, gradeTask, waveAt: valueAt });
})(globalThis);
