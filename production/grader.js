/* 공개문제 ① 채점: 가상 설비를 정해진 순서로 조작하며 기록하고, 과제지 조건과 비교한다 */
(function (g) {
  const STEP = 10;
  const NAME = { supF: "공급실린더 전진", supB: "공급실린더 후진", prcF: "가공실린더 하강", prcB: "가공실린더 상승", trfF: "송출실린더 전진", trfB: "송출실린더 후진",
    ejF: "배출실린더 전진", ejB: "배출실린더 후진", "mot+": "가공모터 회전", "mot-": "가공모터 정지", "conv+": "컨베이어 구동", "conv-": "컨베이어 정지" };
  const SEQ = new Set(Object.keys(NAME));
  const sec = ms => (ms / 1000).toFixed(1) + "초";

  /* ── 실행과 기록 ── */
  function session(opt, pieces) {
    const plc = opt.makePlc(), rig = g.createRig(), held = {}, log = [], samples = [];
    if (opt.beltTime) rig.beltTime = opt.beltTime;
    pieces.forEach(m => rig.add(m));
    let prev = null, moved = 0;
    const s = {
      plc, rig, held, log, samples, t: 0, stopAt: Infinity,
      step() {
        if (s.t >= s.stopAt) throw s;
        g.applyScan(plc, rig, opt.map, held, opt.emgNC, STEP);
        s.t += STEP;
        const sn = rig.sensors(), now = { ...g.rigState(rig), mag: sn.mag, ind: sn.ind, cap: sn.cap };
        if (prev) for (const name of g.rigEvents(prev, now)) { log.push({ t: s.t, name }); moved = s.t; }
        prev = now; samples.push({ t: s.t, ...now });
      },
      run(ms) { for (let i = 0; i < ms; i += STEP) s.step(); },
      press(key) { held[key] = true; s.run(300); held[key] = false; },
      // 설비가 8초 동안 아무 동작도 하지 않으면 끝난 것으로 본다
      settle(max = 120000) { const start = s.t; moved = s.t; while (s.t - moved < 8000 && s.t - start < max) s.step(); },
      until(name, max = 60000) { const from = log.length, start = s.t; while (s.t - start < max) { s.step(); if (log.slice(from).some(e => e.name === name)) return true; } return false; }
    };
    s.run(1000);
    return s;
  }

  // 같은 조작을 처음부터 다시 해서, 원하는 시각의 PLC 상태를 얻는다
  function replay(opt, pieces, script, at) {
    let s;
    try { s = session(opt, pieces); s.stopAt = at; script(s); } catch (e) { if (e !== s) throw e; }
    return s.plc;
  }

  /* ── 원인 찾기 ── */
  // 왼쪽 모선에서 코일까지, 열린 접점이 가장 적은 길
  function path(prog, closed, coil) {
    const key = (r, b) => r + ":" + b, next = {};
    const join = (a, b, cost, contact) => (next[a] = next[a] || []).push({ to: b, cost, contact });
    prog.contacts.forEach((c, i) => join(key(c.row, c.col), key(c.row, c.col + 1), closed[i] ? 0 : 1, i));
    prog.wires.forEach(w => { for (let b = w.from; b < w.to; b++) join(key(w.row, b), key(w.row, b + 1), 0); });
    prog.links.forEach(v => { join(key(v.row, v.at), key(v.row + 1, v.at), 0); join(key(v.row + 1, v.at), key(v.row, v.at), 0); });
    const dist = {}, from = {}, queue = [];
    new Set([...prog.contacts, ...prog.wires].map(e => e.row)).forEach(r => { dist[key(r, 0)] = 0; queue.push(key(r, 0)); });
    while (queue.length) {
      queue.sort((a, b) => dist[b] - dist[a]);
      const n = queue.pop();
      for (const e of next[n] || []) {
        const d = dist[n] + e.cost;
        if (dist[e.to] === undefined || d < dist[e.to]) { dist[e.to] = d; from[e.to] = { node: n, contact: e.contact }; queue.push(e.to); }
      }
    }
    const list = [];
    for (let n = key(coil.row, coil.col); from[n]; n = from[n].node) if (from[n].contact !== undefined) list.unshift(from[n].contact);
    return dist[key(coil.row, coil.col)] === undefined ? null : list;
  }

  const drivers = (prog, dev) => prog.outputs.filter(o => o.kind === "coil" ? o.text === dev && o.mode !== "R" : o.text.split(",")[1] === dev);
  const contactName = c => `${c.dev} ${c.type === "b" ? "b접점" : c.type === "a" ? "a접점" : c.type === "up" ? "상승 접점" : "하강 접점"}`;

  function why(opt, plc, dev, depth = 0) {
    const prog = opt.prog, lines = [];
    for (const o of drivers(prog, dev).slice(0, 2)) {
      const p = path(prog, plc.live.contact, o);
      if (!p) { lines.push(`${o.row}줄: 코일까지 선이 이어져 있지 않습니다`); continue; }
      const open = p.filter(i => !plc.live.contact[i]).map(i => prog.contacts[i]);
      if (!open.length) { lines.push(`${o.row}줄: ${o.text} 조건은 성립해 있습니다`); continue; }
      lines.push(`${o.row}줄 ${o.text}: ${open.map(contactName).join(", ")}이(가) 열려 있습니다`);
      // 한 단계 더: 열린 a접점이 내부 릴레이·타이머면 그것이 왜 안 켜졌는지
      const inner = open.find(c => c.type === "a" && /^[MKT]/.test(c.dev));
      if (inner && depth < 1) lines.push(...why(opt, plc, inner.dev, depth + 1).map(x => "  ↳ " + x));
    }
    return lines;
  }

  function holding(opt, plc, dev) {
    return drivers(opt.prog, dev).slice(0, 3).flatMap(o => {
      const p = path(opt.prog, plc.live.contact, o);
      return p && p.every(i => plc.live.contact[i]) ? [`${o.row}줄 ${o.text}: ${p.map(i => contactName(opt.prog.contacts[i])).join(" → ")}이(가) 닫혀 ON`] : [];
    });
  }

  // 어떤 동작이 일어나려면(want) 어느 출력이 켜지거나 꺼져야 하는지
  function need(opt, name) {
    if (name === "mot+" || name === "mot-") return ["motor", name.endsWith("+")];
    if (name === "conv+" || name === "conv-") return ["conv", name.endsWith("+")];
    const k = name.slice(0, -1);
    if (name.endsWith("F")) return [k + "A", true];
    return opt.map["out." + k + "R"] ? [k + "R", true] : [k + "A", false];
  }
  const outName = key => g.RIG_OUT.find(o => o[0] === key)[1];

  function explain(opt, plc, key, on) {
    const addr = opt.map["out." + key];
    if (!addr) return [`'${outName(key)}' 출력에 주소가 연결되어 있지 않습니다. 입출력 매칭을 확인하세요.`];
    if (!opt.prog) return [];
    if (!drivers(opt.prog, addr).length) return [`프로그램에 ${addr}(${outName(key)}) 출력이 없습니다.`];
    const is = !!plc.bit[addr];
    if (on && !is) return why(opt, plc, addr);
    if (!on && is) return [`${outName(key)}(${addr}) 출력이 꺼져야 하는데 계속 켜져 있습니다.`, ...holding(opt, plc, addr)];
    const pair = /^(sup|prc|trf|ej)[AR]$/.test(key) && key.slice(0, -1);
    if (pair && plc.bit[opt.map["out." + pair + "A"]] && plc.bit[opt.map["out." + pair + "R"]]) return ["전진·후진 솔레노이드가 동시에 켜져 실린더가 움직이지 않습니다."];
    return [];
  }

  // 기다리는 동작이 왜 안 일어나는지 (실행 중인 PLC 상태로)
  const stuck = (opt, plc, name) => explain(opt, plc, ...need(opt, name));

  /* ── 순서 비교 ── */
  // steps: [[이름, …], …] 한 묶음 안에서는 순서 무관. 처음 어긋난 곳을 돌려준다
  function compare(events, steps) {
    const ev = events.filter(e => SEQ.has(e.name));
    let i = 0, last = 0;
    for (let n = 0; n < steps.length; n++) {
      const left = new Set(steps[n]);
      while (left.size) {
        let e = ev[i];
        if (e && !left.has(e.name)) {          // 같은 순간에 일어난 일은 순서를 바꿔 본다
          const j = ev.findIndex((x, k) => k > i && x.t - e.t <= 50 && left.has(x.name));
          if (j > 0) { ev.splice(i, 0, ...ev.splice(j, 1)); e = ev[i]; }
        }
        if (!e) return { step: n, want: [...left], got: null, after: last };
        if (!left.has(e.name)) return { step: n, want: [...left], got: e, after: last };
        left.delete(e.name); last = e.t; i++;
      }
    }
    return ev[i] ? { step: steps.length, want: [], got: ev[i], after: last } : null;
  }

  function sequenceCheck(opt, s, pieces, script, steps, title) {
    const bad = compare(s.log, steps);
    if (!bad) return { ok: true, text: `${title}: ${steps.length}단계 순서가 맞습니다` };
    const want = bad.want.map(n => NAME[n]).join(", "), done = bad.step ? steps[bad.step - 1].map(n => NAME[n]).join(", ") : "시작 버튼";
    const hints = [];
    let text;
    if (!bad.want.length) text = `${title}: 끝나야 하는데 '${NAME[bad.got.name]}' 동작이 더 일어났습니다 (${sec(bad.got.t)})`;
    else if (!bad.got) text = `${title}: ${bad.step + 1}단계 '${want}'이(가) 일어나지 않고 멈췄습니다 ('${done}' 다음)`;
    else text = `${title}: ${bad.step + 1}단계는 '${want}' 차례인데 '${NAME[bad.got.name]}'이(가) 일어났습니다 (${sec(bad.got.t)})`;
    if (bad.want.length) {
      // 멈춘 경우는 마지막 동작 직후(시작도 못 했으면 버튼을 누르고 있는 동안)의 상태를 본다
      const at = bad.got ? bad.got.t - STEP : bad.after ? Math.min(s.t, bad.after + 3000) : 1100;
      const [key, on] = need(opt, bad.want[0]);
      hints.push(...explain(opt, replay(opt, pieces, script, at), key, on));
    }
    if (bad.got && opt.prog) {
      const [key, on] = need(opt, bad.got.name), addr = opt.map["out." + key];
      if (on && addr) {
        // 실린더는 출력이 나온 뒤 움직여 끝에 닿으므로 조금 앞의 상태를 본다
        const lines = holding(opt, replay(opt, pieces, script, bad.got.t - (/[FB]$/.test(bad.got.name) ? 100 : 0)), addr);
        if (lines.length) hints.push(`'${NAME[bad.got.name]}'이(가) 나온 이유 → ${lines[0]}`);
      }
    }
    return { ok: false, text, hints };
  }

  // [from, to] 동안만 램프가 켜져 있어야 한다 (가장자리 0.3초는 봐준다)
  function lampWindow(s, key, windows, label) {
    const name = { red: "적색", yellow: "황색", green: "녹색" }[key] + "램프";
    for (const x of s.samples) {
      const inside = windows.some(([a, b]) => x.t >= a + 300 && x.t <= b - 300), near = windows.some(([a, b]) => x.t >= a - 300 && x.t <= b + 300);
      if (inside && !x[key]) return { ok: false, text: `${label}: ${sec(x.t)}에 ${name}가 켜져 있어야 하는데 꺼져 있습니다`, key, on: true, t: x.t };
      if (!near && x[key]) return { ok: false, text: `${label}: ${sec(x.t)}에 ${name}가 꺼져 있어야 하는데 켜져 있습니다`, key, on: false, t: x.t };
    }
    return { ok: true, text: `${label}: ${name} 동작이 맞습니다` };
  }
  const withHint = (opt, r, pieces, script) => {
    if (!r.ok && r.key) r.hints = explain(opt, replay(opt, pieces, script, r.t), r.key, r.on);
    return r;
  };

  // 0.5초 ON / 0.5초 OFF 점멸인지
  function blinks(s, key, from, to) {
    const edges = [];
    let prev = null;
    for (const x of s.samples) if (x.t >= from && x.t <= to) { if (prev !== null && x[key] !== prev) edges.push(x.t); prev = x[key]; }
    // 1초 클록 접점을 쓰면 첫 점등이 중간부터 시작되므로 첫 간격은 보지 않는다
    const gaps = edges.slice(1).map((t, i) => t - edges[i]).slice(1);
    return gaps.length >= 2 && gaps.every(d => d >= 350 && d <= 650) && edges[0] - from <= 900 && to - edges[edges.length - 1] <= 700;
  }

  // 지연시간: a 뒤에 처음 나오는 b까지의 시간
  const gaps = (log, a, b) => log.flatMap((e, i) => e.name === a ? [(log.slice(i + 1).find(x => x.name === b) || { t: NaN }).t - e.t] : []);
  const delayCheck = (list, min, label) => {
    const short = list.find(d => d < min - 150);
    if (!list.length) return { ok: false, text: `${label}: 확인할 동작이 없습니다` };
    return short === undefined ? { ok: true, text: `${label} ${sec(min)} 이상` } : { ok: false, text: `${label}가 ${sec(short)}입니다 (${sec(min)} 필요)`, hints: ["타이머 설정값을 확인하세요."] };
  };

  /* ── 항목별 채점 ── */
  const TEST_STEPS = [["prcF"], ["ejF"], ["trfF"], ["trfB", "ejB"], ["prcB"], ["supF"], ["supB"]];
  const cycle = metal => [["supF"], ["mot+"], ["prcF"], ["prcB"], ["mot-"], ["supB"], ["trfF"], ["trfB"], ["conv+"], ...(metal ? [["ejF"], ["ejB"]] : []), ["conv-"]];

  function destination(s, pieces) {
    const wrong = s.rig.ejected.filter(p => !p.metal).length + s.rig.stored.filter(p => p.metal).length;
    const done = s.rig.ejected.length + s.rig.stored.length;
    if (!wrong && done === pieces) return { ok: true, text: "금속은 배출박스, 비금속은 저장박스에 담겼습니다" };
    const hints = wrong ? ["배출실린더가 전진하는 시점과 컨베이어 속도를 확인하세요."] : ["컨베이어가 공작물이 도착하기 전에 멈추는지 확인하세요."];
    return { ok: false, text: wrong ? `공작물 ${wrong}개가 다른 박스에 들어갔습니다` : `공작물 ${pieces}개 중 ${done}개만 박스에 담겼습니다`, hints };
  }

  function testOperation(opt) {
    const script = s => { s.press("pb1"); s.settle(); };
    const s = session(opt, []); script(s);
    const out = [sequenceCheck(opt, s, [], script, TEST_STEPS, "변위단계선도")];
    if (!out[0].ok) return out;
    const at = n => s.log.find(e => e.name === n).t;
    out.push(delayCheck(gaps(s.log, "trfF", "trfF-"), 2000, "송출실린더 전진 후 대기시간"));
    out.push(withHint(opt, lampWindow(s, "green", [[at("trfF"), at("trfF-")]], "4~5단계"), [], script));
    out.push(withHint(opt, lampWindow(s, "yellow", [[at("prcB"), at("supB")]], "7~9단계"), [], script));
    out.push(withHint(opt, lampWindow(s, "red", [], "전 구간"), [], script));
    const from = s.log.length;
    script(s);
    out.push(compare(s.log.slice(from), TEST_STEPS) ? { ok: false, text: "리셋 없이 PB1을 다시 누르면 같은 동작이 되지 않습니다", hints: ["자기유지·타이머·카운터가 한 사이클 뒤에 모두 해제되는지 확인하세요."] } : { ok: true, text: "리셋 없이 다시 동작합니다" });
    return out;
  }

  function singleOperation(opt) {
    const pieces = [false, true], first = s => { s.press("pb2"); s.settle(); }, both = s => { first(s); first(s); };
    const s = session(opt, pieces); first(s);
    const out = [sequenceCheck(opt, s, pieces, first, cycle(false), "비금속 1사이클")];
    if (!out[0].ok) return out;
    const from = s.log.length;
    first(s);
    const second = { ...s, log: s.log.slice(from) };
    out.push(sequenceCheck(opt, second, pieces, both, cycle(true), "금속 1사이클 (다시 누름)"));
    out.push(destination(s, 2));
    out.push(delayCheck(gaps(s.log, "mot+", "prcB-"), 1000, "모터 회전 후 하강까지 지연"));
    out.push(delayCheck(gaps(s.log, "prcF", "prcF-"), 2000, "하강 후 상승까지 지연"));
    return out;
  }

  // 연속동작은 한 번 실행해서 연속동작·부가조건 1·2를 함께 본다
  function continuous(opt) {
    const pieces = [true, false, true], script = s => { s.press("pb3"); s.settle(); };
    const s = session(opt, pieces); script(s);

    // 가공 반복(하강·상승 2회)은 부가조건 2에서 따로 보므로 순서 비교에서는 한 번으로 줄인다
    const drills = [], log = [];
    let n = 0;
    for (const e of s.log) {
      if (e.name === "mot+") n = 0;
      if (e.name === "prcF" && ++n > 1) continue;
      if (e.name === "prcB" && n > 1) continue;
      if (e.name === "mot-") drills.push(n);
      log.push(e);
    }
    const base = [sequenceCheck(opt, { ...s, log }, pieces, script, pieces.flatMap(cycle), "공작물 3개 연속")];
    if (base[0].ok) {
      base.push(destination(s, 3));
      s.rig.add(false);
      const from = s.log.length;
      script(s);
      base.push(s.log.slice(from).some(e => e.name === "conv-") && !s.rig.mag.length
        ? { ok: true, text: "다시 투입하고 PB3을 누르면 재시작합니다" } : { ok: false, text: "공작물을 다시 투입하고 PB3을 눌러도 정상 동작하지 않습니다", hints: ["종료 후 자기유지가 풀리는지 확인하세요."] });
      s.samples.length = s.samples.findIndex(x => x.t > s.log[from - 1].t + 2000);
    }

    // 부가조건 1: 녹색 = 매거진 유무, 황색 = 금속 점등 / 비금속 점멸
    const add1 = [];
    let bad = 0, badAt = null;
    for (const x of s.samples) { bad = x.green !== x.mag ? bad + STEP : 0; if (bad > 300 && !badAt) badAt = x; }
    add1.push(badAt ? withHint(opt, { ok: false, text: `${sec(badAt.t)}에 매거진에 공작물이 ${badAt.mag ? "있는데 녹색램프가 꺼져" : "없는데 녹색램프가 켜져"} 있습니다`, key: "green", on: badAt.mag, t: badAt.t }, pieces, script)
      : { ok: true, text: "녹색램프가 매거진 유무를 따라 점등합니다" });
    const detected = s.samples.filter((x, i) => x.cap && i && !s.samples[i - 1].cap).map(x => x.t);
    const ends = s.log.filter(e => e.name === "conv-").map(e => e.t);
    pieces.forEach((metal, i) => {
      const a = detected[i], b = ends[i], label = `${i + 1}번째(${metal ? "금속" : "비금속"})`;
      if (a === undefined || b === undefined) { add1.push({ ok: false, text: `${label}: 사이클이 끝까지 진행되지 않아 황색램프를 확인하지 못했습니다` }); return; }
      const window = s.samples.filter(x => x.t >= a + 300 && x.t <= b - 100);
      const ok = metal ? window.every(x => x.yellow) : blinks(s, "yellow", a + 100, b - 100);
      const off = s.samples.filter(x => x.t >= b + 300 && x.t <= b + 800).every(x => !x.yellow);
      const r = !ok ? { ok: false, text: `${label}: 감지 후 황색램프가 ${metal ? "계속 점등" : "0.5초 간격으로 점멸"}하지 않습니다`, key: "yellow", on: true, t: a + 500 }
        : !off ? { ok: false, text: `${label}: 사이클이 끝나도 황색램프가 꺼지지 않습니다`, key: "yellow", on: false, t: b + 500 }
        : { ok: true, text: `${label}: 황색램프 ${metal ? "점등" : "점멸"} 후 소등` };
      add1.push(withHint(opt, r, pieces, script));
    });

    // 부가조건 2: 연속동작에서 하강·상승 2회 (각 2초 지연)
    const add2 = [];
    const cycles = drills.slice(0, 3);
    add2.push(cycles.length === 3 && cycles.every(c => c === 2) ? { ok: true, text: "사이클마다 가공실린더가 2회 왕복합니다" }
      : { ok: false, text: cycles.length ? `가공 횟수가 ${cycles.join(", ")}회입니다 (사이클마다 2회)` : "가공 동작이 확인되지 않습니다", hints: ["카운터를 쓴다면 사이클이 끝날 때 리셋되는지 확인하세요."] });
    if (cycles.includes(2)) add2.push(delayCheck(gaps(s.log, "prcF", "prcF-"), 2000, "하강 후 상승까지 지연"));
    return { base, add1, add2 };
  }

  function emergency(opt) {
    const out = [], pieces = [true, false, true];
    for (const [when, label] of [["prcB-", "가공실린더 하강 중"], ["conv+", "컨베이어 구동 중"]]) {
      let pressAt = 0;
      const script = s => {
        s.press("pb3");
        if (!s.log.some(e => e.name === when) && !s.until(when)) return;
        s.run(when === "conv+" ? 500 : 100);
        pressAt = s.t; s.held.emg = true; s.run(6000);
        s.held.emg = false; s.run(10000);
      };
      const s = session(opt, pieces); script(s);
      if (!pressAt) { out.push({ ok: false, text: `${label}: 연속동작이 거기까지 진행되지 않아 확인하지 못했습니다` }); continue; }
      const off = pressAt + 6000, at = t => s.samples.find(x => x.t >= t), during = s.samples.filter(x => x.t >= pressAt + 300 && x.t <= off);
      const check = (ok, text, key, on, t) => out.push(ok ? { ok, text: `${label}: ${text}` } : withHint(opt, { ok, text: `${label}: ${text} — 되지 않습니다`, key, on, t }, pieces, script));

      for (const [k, name] of [["motor", "가공모터"], ["conv", "컨베이어"]]) check(during.every(x => !x[k]), `${name} 정지`, k, false, pressAt + 400);
      const moving = during.filter(x => x.t >= pressAt + 900);
      const still = ["sup", "prc", "trf", "ej"].every(k => moving.every(x => Math.abs(x.c[k] - moving[0].c[k]) < 0.01 && (x.c[k] <= 0.02 || x.c[k] >= 0.98)));
      check(still && (when !== "prcB-" || moving[0].c.prc >= 0.98), "실린더는 진행 중인 행정을 마치고 정지");
      check(during.every(x => !x.green), "녹색램프 소등", "green", false, pressAt + 500);
      check(during.every(x => !x.yellow), "황색램프 소등", "yellow", false, pressAt + 500);
      check(blinks(s, "red", pressAt + 100, off), "적색램프 0.5초 점멸", "red", true, pressAt + 600);

      const early = s.samples.filter(x => x.t > off && x.t < off + 1600), base = at(off);
      check(early.every(x => ["sup", "prc", "trf", "ej"].every(k => Math.abs(x.c[k] - base.c[k]) < 0.01)), "해제 후 2초 동안 대기");
      const rest = s.samples.filter(x => x.t >= off + 3500);
      check(rest.every(x => ["sup", "prc", "trf", "ej"].every(k => x.c[k] <= 0.02) && !x.motor && !x.conv), "해제 2초 뒤 초기화 (실린더 후진·모터 정지)");
      check(rest.every(x => !x.red && !x.yellow), "초기화 후 적색·황색램프 소등", "red", false, off + 4000);
    }
    return out;
  }

  /* 항목을 하나씩 돌려주므로 화면이 멈추지 않게 나눠 실행할 수 있다 */
  function* grade(opt) {
    yield { title: "테스트동작 (PB1)", checks: testOperation(opt) };
    yield { title: "단속동작 (PB2)", checks: singleOperation(opt) };
    const c = continuous(opt);
    yield { title: "연속동작 (PB3)", checks: c.base };
    // 부가조건은 연속동작이 이상 없을 때만 채점한다 (과제지 1. 바)
    const skip = !c.base.every(x => x.ok);
    const locked = [{ ok: false, text: "연속동작이 정상이어야 채점합니다" }];
    yield { title: "부가조건 1 (램프)", checks: skip ? locked : c.add1 };
    yield { title: "부가조건 2 (가공 2회)", checks: skip ? locked : c.add2 };
    yield { title: "부가조건 3 (비상정지)", checks: skip ? locked : emergency(opt) };
  }

  Object.assign(g, { grade, gradeCompare: compare, gradeWhy: stuck, TEST_STEPS, cycleSteps: cycle, STEP_NAME: NAME });
})(globalThis);
