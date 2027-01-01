/* 과제: 도면 자료, 치수 검사, 작업 순서(안내 + 시범). 도면은 모두 직접 만든 것이다.
   u: 그 면의 끝에서 안쪽으로 잰 거리(mm) */
(function (g) {
  const { MATS, TOOLS, TAILS, bestRpm, r3 } = g.LATHE, rad = Math.PI / 180, f3 = v => v.toFixed(3);
  const TASKS = [
    { id: "t1", level: "기초", name: "단면·외경 깎기", mat: "steel", D: 60, L: 120, S: 62, steps: [{ d: 56, len: 40 }], tip: "처음 잡는 선반입니다. 단면을 밀고 지름 하나를 정확히 맞춰 봅니다." },
    { id: "t2", level: "초급", name: "계단축", mat: "steel", D: 60, L: 140, S: 82, steps: [{ d: 32, len: 25 }, { d: 44, len: 45 }, { d: 56, len: 65 }], cham: 1, tip: "굵은 쪽부터 가는 쪽으로 차례차례 깎습니다." },
    { id: "t3", level: "초급", name: "홈이 있는 축", mat: "alu", D: 60, L: 120, S: 67, steps: [{ d: 50, len: 50 }], groove: [{ u: 20, w: 3, d: 40 }, { u: 35, w: 3, d: 42 }], cham: 1.5, tip: "홈 바이트와 모따기 바이트를 바꿔 끼워 씁니다." },
    { id: "t4", level: "중급", name: "테이퍼 축", mat: "steel", D: 50, L: 120, S: 67, steps: [{ d: 36, len: 40, d2: 44 }, { d: 46, len: 52 }], tip: "복식 공구대를 각도만큼 돌려 비스듬히 깎습니다." },
    { id: "t5", level: "중급", name: "구멍이 있는 부시", mat: "brass", D: 60, L: 110, S: 62, steps: [{ d: 54, len: 42 }], bore: { d: 24, depth: 30, drill: 36 }, cham: 1, tip: "센터 드릴 → 드릴 → 보링 순서로 구멍을 넓힙니다." },
    { id: "t6", level: "상급", name: "양쪽 계단축 (돌려 물리기)", mat: "steel", D: 60, L: 104, S: 79, steps: [{ d: 44, len: 38 }, { d: 56, len: 70, over: 1.5 }], sideB: { steps: [{ d: 36, len: 30 }], total: 100, S: 66 }, tip: "한쪽을 끝내고 돌려 물려 반대쪽과 전체 길이를 맞춥니다." },
    { id: "t7", level: "상급", name: "나사 축 M24×3", mat: "steel", D: 50, L: 170, S: 102, steps: [{ d: 24, len: 42 }, { d: 40, len: 75 }], groove: [{ u: 37, w: 5, d: 19 }], cham: 2, thread: { p: 3, len: 37 }, center: true, tip: "센터로 받치고 릴리프 홈을 판 뒤 하프 너트로 나사를 깎습니다." }
  ];
  const LEVELS = [{ key: "a", name: "연습 ±0.1", tol: 0.1 }, { key: "b", name: "실습 ±0.02", tol: 0.02 }, { key: "c", name: "정밀 ±0.001", tol: 0.001 }];
  const rootOf = (d, p) => r3(d - 1.2269 * p);                   // 미터 나사 수나사 골지름
  const angleOf = s => r3(Math.atan((s.d2 - s.d) / 2 / s.from) / rad);
  const dEnd = s => s.d2 || s.d;
  for (const t of TASKS) prepare(t);
  function prepare(t) { for (const list of [t.steps, t.sideB?.steps || []]) list.forEach((s, i) => { s.at = i ? list[i - 1].len : 0; s.from = s.len - s.at; }); return t; }

  // 사용자가 적은 지름·길이로 과제를 만든다. 잘못이 있으면 글을 돌려준다
  function custom(rows, cham, mat) {
    rows = rows.filter(r => r.d || r.len);
    if (!rows.length) return "지름과 길이를 한 줄 이상 적으세요.";
    let at = 0; const steps = [];
    for (const [i, r] of rows.entries()) {
      if (!(r.d >= 20 && r.d <= 96)) return `${i + 1}번째 지름은 20~96 mm로 적으세요.`;
      if (!(r.len >= 5)) return `${i + 1}번째 길이는 5 mm 이상으로 적으세요.`;
      if (i && r.d <= rows[i - 1].d) return "오른쪽(첫 줄)이 가장 가늘고 왼쪽으로 갈수록 굵어야 한쪽 물림으로 깎을 수 있습니다.";
      at += r.len; steps.push({ d: r3(r.d), len: r3(at) });
    }
    if (at > 250) return "전체 길이는 250 mm까지 됩니다.";
    if (!(cham >= 0 && cham <= 3)) return "모따기는 0~3 mm로 적으세요.";
    if (cham && cham * 2 > rows[0].len) return "모따기가 첫 단 길이에 비해 너무 큽니다.";
    const S = at + 12, D = [30, 40, 50, 60, 70, 80, 100].find(v => v >= rows[rows.length - 1].d + 2);
    return prepare({ id: "my", level: "내 도면", name: "내가 그린 축", mat, D, L: S + 55, S, steps, cham: cham || undefined, center: S > 3.2 * rows[0].d, tip: "직접 적은 치수로 만든 도면입니다." });
  }

  // 같은 도면을 다른 크기의 소재로 깎는다. 물리적으로 안 되는 크기면 까닭을 글로 돌려준다
  function sized(t, { mat, D, L, S }) {
    const last = t.steps[t.steps.length - 1], big = Math.max(...[...t.steps, ...(t.sideB?.steps || [])].map(dEnd)), len = last.len + 9, B = t.sideB;
    if (!(D >= big + 1 && D <= 100)) return `이 도면은 지름이 ${big + 1}~100 mm인 소재로 깎습니다. 도면의 가장 굵은 곳이 φ${big}입니다.`;
    if (!(S >= len)) return `도면의 길이가 ${last.len} mm라서, 척 밖으로 ${len} mm 이상 나와야 합니다.`;
    if (S > last.len + 40) return `너무 길게 나오면 떨립니다. 나온 길이는 ${last.len + 40} mm까지로 하세요.`;
    if (B && !(L >= B.total + 1 && L <= B.total + 6)) return `완성 길이가 ${B.total} mm인 도면입니다. 소재 길이는 ${B.total + 1}~${B.total + 6} mm로 하세요.`;
    if (!(L - S >= 25)) return `척이 물 자리가 25 mm는 있어야 합니다. 소재 길이를 ${Math.ceil(S + 25)} mm 이상으로 하거나 나온 길이를 줄이세요.`;
    if (D > 60 && L - S > 65) return `φ60보다 굵은 소재는 주축 구멍으로 들어가지 않습니다. 소재 길이를 ${Math.floor(S + 65)} mm까지로 하세요.`;
    if (L > 400) return "소재 길이는 400 mm까지 됩니다.";
    return { ...t, mat, D, L, S };
  }

  // 완성 윤곽 [u, 반지름]: 단면 그림과 도면이 함께 쓴다
  function outline(t, side = "A") {
    const list = side === "B" ? t.sideB.steps : t.steps, pts = [[0, 0]], c = side === "A" && t.cham || 0;
    list.forEach((s, i) => {
      if (!i && c) pts.push([0, s.d / 2 - c], [c, s.d / 2]); else pts.push([s.at, s.d / 2]);
      if (side === "A") for (const v of (t.groove || []).filter(v => v.u >= s.at && v.u < s.len).sort((a, b) => a.u - b.u)) pts.push([v.u, s.d / 2], [v.u, v.d / 2], [v.u + v.w, v.d / 2], [v.u + v.w, s.d / 2]);
      pts.push([s.len, dEnd(s) / 2]);
    });
    return pts;
  }

  /* ── 치수 검사 ── */
  function frame(m, side) { const w = m.work, near = (side === "B") === w.flipped; return { z: u => near ? w.S - u : w.o.left + u, dir: near ? -1 : 1 }; }
  function dims(t, tol) {
    const out = [], M = 0.5;
    // [u1, u2] 사이에서 기준선과 가장 많이 어긋난 곳의 지름
    const dia = (side, u1, u2, target, P = "o") => m => {
      const F = frame(m, side), a = Math.min(F.z(u1), F.z(u2)), b = Math.max(F.z(u1), F.z(u2)), p = m.work[P]; let worst = null;
      if (a < p.left || b > p.right) return null;
      p.each(a, b, (l, h, x, y) => { for (const [z, r] of [[l, x], [h, y]]) { const u = F.dir < 0 ? F.z(0) - z : z - F.z(0), d = 2 * (Math.abs(r) - target(u)); if (worst === null || Math.abs(d) > Math.abs(worst)) worst = d; } });
      return worst;
    };
    const wall = (side, from, dir, mid) => m => { const F = frame(m, side), z0 = F.z(from), p = m.work.o; if (z0 > p.right || z0 < p.left || p.at(z0) > mid) return null; const z = p.edge(z0, F.dir * dir, r => r > mid); return z === null ? null : Math.abs(z - F.z(0)); };
    const put = (id, label, nom, dev, more = {}) => out.push({ id, label, nom, tol: more.tol || tol, kind: more.kind || "dia", at: more.at, ra: more.ra, dev });
    const ra = (side, u1, u2, P = "o") => m => { const F = frame(m, side), a = Math.min(F.z(u1), F.z(u2)), b = Math.max(F.z(u1), F.z(u2)); return m.work[P].rough(a, b); };
    function side(list, S, last) {
      const grooves = S === "A" ? t.groove || [] : [], c = S === "A" && t.cham || 0;
      list.forEach((s, i) => {
        const cuts = grooves.filter(v => v.u >= s.at && v.u < s.len), u1 = s.at + M + (i ? 0 : c), first = cuts.length ? Math.min(...cuts.map(v => v.u)) : s.len, u2 = first - M;
        if (s.d2) {
          const line = u => (s.d + (s.d2 - s.d) * (u - s.at) / s.from) / 2;
          put(`${S}d${i}`, `테이퍼 φ${s.d}→φ${s.d2}`, s.d2, dia(S, u1, u2, line), { at: [S, s.len - 1], ra: ra(S, u1, u2) });
        } else put(`${S}d${i}`, `바깥지름 φ${s.d}`, s.d, dia(S, u1, u2, () => s.d / 2), { at: [S, (u1 + u2) / 2], ra: ra(S, u1, u2) });
        const next = list[i + 1] ? list[i + 1].d / 2 : last;
        if (next) { const mid = (dEnd(s) / 2 + next) / 2, f = wall(S, s.len - 0.7, 1, mid); put(`${S}l${i}`, `길이 ${s.len}`, s.len, m => { const v = f(m); return v === null ? null : v - s.len; }, { kind: "len", at: [S, s.len] }); }
      });
      grooves.forEach((v, i) => {
        const R = list.find(s => v.u < s.len).d / 2, mid = (R + v.d / 2) / 2, c = v.u + v.w / 2, a = wall(S, c, -1, mid), b = wall(S, c, 1, mid);
        put(`g${i}`, `홈 φ${v.d}`, v.d, dia(S, v.u + 0.3, v.u + v.w - 0.3, () => v.d / 2), { at: [S, c] });
        put(`gp${i}`, `홈 위치 ${v.u}`, v.u, m => { const x = a(m); return x === null ? null : x - v.u; }, { kind: "len", at: [S, v.u] });
        if (v.u + v.w < list.find(s => v.u < s.len).len) put(`gw${i}`, `홈 폭 ${v.w}`, v.w, m => { const x = a(m), y = b(m); return x === null || y === null ? null : y - x - v.w; }, { kind: "len", at: [S, v.u + v.w] });
      });
    }
    side(t.steps, "A", t.sideB ? 0 : t.D / 2);
    if (t.sideB) { side(t.sideB.steps, "B", t.steps[t.steps.length - 1].d / 2); put("total", `전체 길이 ${t.sideB.total}`, t.sideB.total, m => m.work.S - m.work.o.left - t.sideB.total, { kind: "len", at: ["B", 0] }); }
    if (t.cham) { const R = t.steps[0].d / 2, c = t.cham; put("cham", `모따기 C${c}`, c, m => { const F = frame(m, "A"), r = m.work.o.at(F.z(0), F.dir); return r === null || r > R + 0.5 ? null : R - r - c; }, { kind: "cham", tol: Math.max(tol, 0.05), at: ["A", 0] }); }
    if (t.bore) {
      const b = t.bore; put("bore", `안지름 φ${b.d}`, b.d, m => dia("A", M, b.depth - M, () => b.d / 2, "i")(m), { kind: "bore", at: ["A", b.depth / 2], ra: ra("A", M, b.depth - M, "i") });
      put("bdep", `구멍 깊이 ${b.depth}`, b.depth, m => { const F = frame(m, "A"), mid = -(b.d + 18) / 4; if (m.work.i.at(F.z(M)) > mid) return null; const z = m.work.i.edge(F.z(M), F.dir, r => r > mid); return z === null ? null : Math.abs(z - F.z(0)) - b.depth; }, { kind: "bdep", at: ["A", b.depth] });
    }
    if (t.thread) { const h = t.thread, d = t.steps[0].d, root = rootOf(d, h.p); put("thr", `나사 M${d}×${h.p} 골지름`, root, m => m.work.pitch !== h.p ? null : dia("A", 3, h.len - 1, () => root / 2, "t")(m), { tol: Math.max(tol, 0.02), kind: "thread", at: ["A", h.len / 2] }); }
    return out;
  }
  function grade(m, t, tol) {
    if (!m.work) return null;
    const rows = dims(t, tol).map(d => { const dev = d.dev(m), cut = dev !== null && !(d.kind === "dia" && Math.abs(dev) > 1.5 && d.ra && d.ra(m) === null), ra = d.ra ? d.ra(m) : undefined; return { ...d, real: dev === null ? null : r3(d.nom + dev), dev: dev === null ? null : r3(dev), ok: cut && Math.abs(dev) <= d.tol + 2e-6, ra, raOk: ra === undefined || ra !== null && ra <= 3.2 }; });
    return { rows, pass: rows.every(r => r.ok), fine: rows.every(r => r.raOk) };
  }

  /* ── 작업 순서 ──
     { group, title, how, why, say, part(3D 부품), tab(조작판 묶음), done(m), auto*(m): 시범 } */
  function plan(t, tol) {
    const P = [], ds = dims(t, tol), good = id => m => { const d = ds.find(d => d.id === id), v = m.work && d.dev(m); return v !== null && v !== false && Math.abs(v) <= d.tol + 2e-6; };
    const add = (group, title, o) => P.push({ group, title, ...o });
    const ready = (m, tool) => m.tool === tool && !m.broken[tool];
    const clearX = m => { const w = m.work; return w ? 2 * w.o.max(0, w.S) + 6 : 70; };
    const near = (a, b, e = 0.0015) => Math.abs(a - b) <= e;

    // 시범에서 쓰는 동작들. yield한 함수가 참이 될 때까지 기다린다
    const go = function* (m, axis, v) { m.goTo(axis, v); yield () => m.hand[axis] === undefined; };
    const out = function* (m) { if (!m.tool) return; if (TOOLS[m.tool].inner && m.tip().z < m.work.S) { yield* go(m, "x", m.read().x - 1); yield* go(m, "z", m.read().z + m.work.S - m.tip().z + 30); } yield* go(m, "x", m.read().x + Math.max(0, clearX(m) - 2 * m.tip().x)); yield* go(m, "z", m.read().z + Math.max(0, m.work.S - m.tip().z + 30)); };
    // 심압대를 쓸 때는 왕복대를 척 쪽으로, 바이트는 멀리
    const aside = function* (m) { yield* go(m, "x", m.read().x + Math.max(0, clearX(m) + 50 - 2 * m.tip().x)); yield* go(m, "z", m.read().z + 15 - m.tip().z); };
    const stop = function* (m) { m.feed = null; m.setLever(0); m.brake = true; yield () => m.rpm < 1; m.brake = false; };
    const set = function* (m, o) {
      if (o.tool && !ready(m, o.tool) || m.rpmSet !== o.rpm && o.rpm) { yield* out(m); yield* stop(m); if (o.tool && !ready(m, o.tool)) m.setTool(o.tool); if (o.rpm) m.setRpm(o.rpm); }
      if (o.feed && m.feedSet !== o.feed) m.setFeed(o.feed);
      if (!m.guard) m.setGuard(true); if (o.coolant !== undefined) m.coolant = o.coolant;
      if (!m.lever) { m.setLever(1); yield () => m.rpm > m.rpmSet * 0.98; }
    };
    const feed = function* (m, axis, dir, to) { if (axis === "z") m.stopZ = to; else m.stopX = to; m.engage(axis, dir); yield () => !m.feed; };
    const turn = function* (m, d, z, f) { if (m.feedSet !== f) m.setFeed(f); yield* go(m, "x", d); yield* feed(m, "z", -1, z); yield* go(m, "x", d + 1); yield* go(m, "z", 2); };
    const coolantOf = () => true;
    const pause = function* (m, s) { const end = m.time + s; yield () => m.time >= end; };
    // 척 핸들을 꽂고 → 돌리고 → 뽑고 → 척을 120° 돌려 다음 구멍. 세 구멍을 차례로 조인다
    const tight = function* (m) {
      for (const to of [30, 62, 100]) {
        if (!m.key) { m.setKey(true); yield* pause(m, 1); }
        while (m.torque < to && m.key) { m.tighten(2); yield* pause(m, 0.07); }
        yield* pause(m, 0.3); if (to < 100) { m.setKey(false); yield* pause(m, 0.7); m.turnChuck(); yield* pause(m, 0.8); }
      }
    };
    const loosen = function* (m) { if (!m.key) { m.setKey(true); yield* pause(m, 1); } while (m.torque > 0 && m.key) { m.tighten(-4); yield* pause(m, 0.07); } yield* pause(m, 0.2); };

    function mount(first) {
      if (first) {
        add("안전", "복장 점검", { how: "‘복장 점검’을 눌러 입을 것은 입고, 뺄 것은 뺍니다.", why: "장갑·목걸이·헐렁한 소매는 척에 감겨 팔까지 끌려 들어갑니다.", say: "장갑부터 벗자. 선반에서는 맨손이다!", tab: "safe", part: "teacher", done: m => m.ppeOk, *auto(m) { for (const p of g.LATHE.PPE) m.ppe[p.key] = p.good; } });
        add("안전", "안전 펜스 닫기", { how: "펜스 출입문을 닫아 다른 사람이 들어오지 못하게 합니다.", why: "칩과 공작물이 튀는 범위 안에는 작업자만 있어야 합니다.", say: "주변에 사람 없는지 보고 문을 닫아라.", tab: "safe", part: "gate", done: m => m.gate, *auto(m) { m.gate = true; } });
      }
      add("물리기", "척 커버 열고 공작물 넣기", { how: `커버를 열고, 소재 φ${t.D}×${t.L}을 넣어 척 밖으로 ${t.S} mm 나오게 합니다.`, why: "선반에서는 바이스 대신 세 개의 조가 함께 움직이는 연동척으로 둥근 소재를 뭅니다. 나온 길이는 깎을 길이보다 10 mm쯤 길게, 그러나 짧을수록 덜 떨립니다.", say: "필요한 만큼만 내밀어라. 길면 떤다.", tab: "chuck", part: "guard", done: m => !m.guard && m.work && near(m.work.S, t.S, 3) || m.torque >= 70 && m.work, *auto(m) { if (m.running) yield* stop(m); m.setGuard(false); if (m.torque > 0) { yield* loosen(m); m.setKey(false); yield* pause(m, 0.7); } m.load(t.mat, t.D, t.L, t.S); } });
      add("물리기", "척 핸들로 조이기", { how: "척 핸들을 꽂고 ‘조이기’를 누르고 있거나 3D에서 핸들을 끌어 돌립니다. 핸들을 뽑고 ‘척 손으로 돌리기’로 다음 구멍에 옮겨 가며 70% 넘게 조입니다.", why: "덜 조이면 돌자마자 공작물이 튀어 나갑니다.", say: "세 구멍을 돌아가며 단단히 조여라.", tab: "chuck", part: "key", done: m => m.torque >= 70, *auto(m) { yield* tight(m); } });
      add("물리기", "척 핸들 뽑기", { how: "척 핸들을 반드시 뽑아 제자리에 둡니다.", why: "꽂아 둔 채 돌리면 핸들이 총알처럼 튀어 나갑니다.", say: "핸들 뽑았나? 손에서 놓기 전에 뽑는 거다!", tab: "chuck", part: "key", done: m => m.torque >= 70 && !m.key, *auto(m) { m.setKey(false); yield* pause(m, 0.7); } });
      add("물리기", "흔들림 확인", { how: "‘다이얼 게이지로 확인’을 눌러 흔들림을 보고, 고무망치로 두드려 0.05 mm 아래로 맞춥니다.", why: "비뚤게 물리면 한쪽만 깎입니다.", say: "바늘이 얼마나 움직이는지 봐라.", tab: "chuck", part: "chuck", done: m => m.checked && m.runout <= 0.05, *auto(m) { for (let i = 0; i < 5 && !(m.checked && m.runout <= 0.05); i++) m.tap(); } });
      add("준비", "외경 바이트 끼우고 높이 맞추기", { how: "수레 둘째 서랍(바이트)에서 외경·단면 바이트를 꺼내거나 공구대 목록에서 고르고, 높이 차이를 0에 맞춥니다 (±0.05).", why: "날끝이 주축 중심보다 낮으면 단면 가운데에 꼭지가 남고, 높으면 날이 눌려 깨집니다.", say: "날끝은 센터 높이에 맞춘다. 기본 중의 기본이다.", tab: "tool", part: "post", done: m => ready(m, "turn") && Math.abs(m.height.turn) <= 0.05, *auto(m) { if (!ready(m, "turn")) m.setTool("turn"); m.setHeight(0); } });
      const r = bestRpm(t.mat, t.D);
      add("준비", `회전수 ${r.rpm} rpm, 이송 0.2`, { how: `변속 레버로 ${r.rpm} rpm, 이송 기어를 0.2 mm/rev로 맞춥니다.`, why: `n = 1000·V ÷ (π·D) = 1000×${r.v} ÷ (3.14×${t.D}) ≈ ${r.n.toFixed(0)} rpm. 기계에 있는 값 가운데 그보다 낮은 ${r.rpm}을 고릅니다.`, say: "회전수는 감으로 정하지 말고 계산해라.", tab: "power", part: "gear", done: m => m.rpmSet === r.rpm && m.feedSet === 0.2, *auto(m) { m.setRpm(r.rpm); m.setFeed(0.2); } });
      add("준비", "커버 닫고 주축 돌리기", { how: "주전원을 켜고, 비상정지를 풀고, 척 커버를 닫은 뒤 주축 레버를 ‘정회전’으로 올립니다.", why: "첫 회전은 옆으로 비켜서서 봅니다. 이상하면 바로 비상정지를 누릅니다.", say: "척 정면에 서지 말고 옆으로 비켜서라.", tab: "power", part: "lever", done: m => m.running, *auto(m) { m.setPower(true); m.setEstop(false); m.setGuard(true); m.setLever(1); yield () => m.rpm > m.rpmSet * 0.98; } });
      add("준비", "절삭유 켜기", { how: "절삭유 스위치를 누릅니다. 물줄기가 날끝에 닿는지 봅니다.", why: "깎으면 마찰열이 납니다. 마른 채로 계속 깎으면 날이 빨리 닳고, 공작물이 부풀어 식은 뒤 치수가 작아집니다.", say: "계속 돌리면 열난다. 절삭유부터 틀어라!", tab: "power", part: "coolant", done: m => m.wet, *auto(m) { m.coolant = true; } });
    }
    function face(total) {
      add("단면", "단면 깎기", { how: `바이트를 공작물 끝에 살짝 대고 왼쪽으로 ${total ? "조금" : "1 mm쯤"} 들어간 뒤, 가로 이송으로 중심까지 깎습니다.`, why: "톱으로 자른 면은 길이의 기준이 될 수 없습니다. 먼저 평평한 기준면을 만듭니다.", say: "가로 핸들로 밖에서 안으로, 중심까지!", tab: "slide", part: "cross", done: m => m.work && m.work.face > 0,
        *auto(m) { yield* set(m, { tool: "turn" }); const r = m.read(); yield* go(m, "x", r.x + 2 * (m.work.o.max(0, m.work.S) + 3 - m.tip().x)); yield* go(m, "z", m.read().z + m.work.S - m.tip().z - 1); m.stopX = null; m.engage("x", -1); yield () => m.work.face > 0 || !m.feed; m.feed = null; } });
      add("단면", "단면에서 Z 0 맞추기", { how: "왕복대를 움직이지 말고 DRO의 ‘Z 0’을 누릅니다.", why: "지금 날끝이 있는 면이 길이의 기준(0)입니다. 척 쪽으로 갈수록 −가 됩니다.", say: "왕복대 건드리지 말고 바로 0!", tab: "slide", part: "dro", done: m => m.dro.turn.okZ && m.work && near(m.work.S + m.dro.turn.z, 0), *auto(m) { m.setDro("z", 0); } });
    }
    function zeroX() {
      add("기준", "시험 절삭하고 X 맞추기", { how: "바깥을 지름 1~2 mm만큼, 길이 10 mm쯤 깎고 Z 쪽으로만 뺍니다. 주축을 세워 마이크로미터로 재고, 잰 값을 DRO의 X에 넣습니다.", why: "DRO는 움직인 거리만 압니다. 실제 지름은 재서 알려 줘야 합니다. X 핸들을 건드리면 처음부터 다시 해야 합니다.", say: "X는 그대로 두고 Z만 빼라. 그리고 세우고 재라!", tab: "measure", part: "dro", done: m => m.dro.turn.okX && near(m.dro.turn.x, 0, Math.max(0.002, tol / 4)),
        *auto(m) { const R = m.work.o.max(0, m.work.S); yield* go(m, "z", 2); yield* go(m, "x", m.read().x + 2 * (R - 0.75 - m.tip().x)); m.setFeed(0.1); yield* feed(m, "z", -1, -10); yield* go(m, "z", 20); yield* stop(m); m.setDro("x", m.diameter(4)); m.measured++; } });
    }
    function turning(list, S) {
      const key = S;
      [...list].reverse().forEach((s, j) => {
        const i = list.length - 1 - j, D = dEnd(s), from = j ? dEnd(list[i + 1]) : t.D, r = bestRpm(t.mat, (D + from) / 2);
        const len = s.len + (s.over || 0);
        add(`φ${D}`, `φ${D} 거친 절삭`, { how: `${r.rpm} rpm, 이송 0.2. 지름으로 3 mm씩 들어가 Z −${len}까지 깎고, φ${f3(D + 0.2)}쯤 남깁니다. Z 정지 값에 −${len}을 넣어 두면 그 자리에서 이송이 풀립니다.`, why: "굵게 깎을 때는 힘 때문에 공작물과 바이트가 밀려 치수가 크게 나옵니다. 그래서 다듬을 몫을 남깁니다.", say: `욕심내지 마라. 한 번에 3 mm씩, Z ${len}에서 멈춘다.`, tab: "feed", part: "feed",
          done: m => { const w = m.work; if (!w) return false; const d = 2 * w.o.max(w.S - len + 1, w.S - Math.max(s.at + 1, 1)); return d <= D + 0.65 && w.face > 0; },
          *auto(m) { yield* set(m, { tool: "turn", rpm: r.rpm, feed: 0.2, coolant: coolantOf(t.mat) }); yield* go(m, "x", Math.max(m.read().x, 2 * m.work.o.max(0, m.work.S) + 2)); yield* go(m, "z", 2); let d = 2 * m.work.o.max(m.work.S - len + 0.01, m.work.S); while (d > D + 0.2001) { d = Math.max(D + 0.2, d - 3); yield* turn(m, r3(d), -len, 0.2); } } });
        add(`φ${D}`, `φ${D} 다듬 절삭`, { how: `이송을 0.05로 바꾸고 DRO X ${f3(D)}, Z −${f3(len)}까지 깎습니다. 세우고 마이크로미터로 재서 확인합니다.`, why: "얇게 깎으면 미는 힘이 거의 없어 DRO 값과 실제 지름이 같아집니다. 0.001 mm가 커도 한 번 더 지나가면 맞습니다.", say: tol < 0.01 ? "1/1000이다. 숨 참고 얇게 한 번!" : "다듬질은 얇게, 천천히, 한 번에!", tab: "feed", part: "dro", done: m => { if (s.d2) { const w = m.work; return Math.abs(2 * w.o.max(w.S - len + 1, w.S - s.at - 1) - D) <= Math.max(tol, 0.05); } return good(`${key}d${i}`)(m) && (!ds.some(d => d.id === `${key}l${i}`) || good(`${key}l${i}`)(m)); },
          *auto(m) { yield* set(m, { tool: "turn", rpm: r.rpm, feed: 0.05 }); yield* go(m, "x", D + 1.5); yield* go(m, "z", 2); yield* turn(m, D, -len, 0.05); } });
        if (s.d2) taper(s, i);
      });
    }
    function taper(s, i) {
      const a = angleOf(s);
      add("테이퍼", `복식 공구대 ${a}°로 돌리기`, { how: `복식 공구대의 고정 볼트를 풀고 ${a}°로 맞춥니다.`, why: `각도 = tan⁻¹((${s.d2}−${s.d}) ÷ 2 ÷ ${s.from}) = ${a}°`, say: "큰 지름에서 작은 지름을 빼고, 2와 길이로 나눈다.", tab: "slide", part: "compound", done: m => near(m.alpha, a, 0.0006), *auto(m) { yield* out(m); yield* stop(m); m.goTo("c", 0); yield () => m.hand.c === undefined; m.setAlpha(a); } });
      add("테이퍼", "복식 핸들로 테이퍼 깎기", { how: `Z 2에서 X를 ${f3(s.d - 4 * Math.tan(a * rad))}보다 4 mm 크게 잡고, 왕복대는 두고 복식 핸들만 돌려 Z −${s.len}까지 깎습니다. 복식을 되돌리고 X를 줄여 가며 되풀이해, 마지막에는 X ${f3(s.d - 4 * Math.tan(a * rad))}에서 천천히 깎습니다.`, why: "공구가 비스듬히 지나가므로 지름이 고르게 커집니다.", say: "왕복대는 잠그고, 복식 핸들만 돌려라.", tab: "slide", part: "compound", done: good(`Ad${i}`),
        *auto(m) { const x = s.d - 4 * Math.tan(a * rad), run = (s.len + 2) / Math.cos(a * rad); yield* set(m, { tool: "turn" }); yield* go(m, "x", s.d2 + 4); yield* go(m, "z", 2); for (const k of [4, 2, 0.3, 0]) { m.fine = k < 1; yield* go(m, "x", x + k); yield* go(m, "c", run); yield* go(m, "x", m.read().x + 1); yield* go(m, "c", 0); } m.fine = false; } });
      add("테이퍼", "복식 공구대 0°로 되돌리기", { how: "주축을 세우고 복식 공구대를 0°로 되돌립니다.", why: "돌려 둔 채 잊으면 다음 작업의 치수가 어긋납니다.", say: "쓴 것은 원위치!", tab: "slide", part: "compound", done: m => m.alpha === 0, *auto(m) { yield* out(m); yield* stop(m); m.setAlpha(0); } });
    }
    function tailCenter() {
      const r = bestRpm(t.mat, 10, "cdrill");
      add("심압대", "센터 구멍 뚫기", { how: `심압대에 센터 드릴을 끼워 단면 앞까지 밀고 고정합니다. 왕복대는 척 쪽으로 비켜 둡니다. ${r.rpm} rpm으로 돌리며 심압축 핸들로 6 mm쯤 뚫습니다.`, why: "센터 드릴은 짧고 굵어 미끄러지지 않습니다. 센터 받침과 드릴의 길잡이가 됩니다.", say: "살살 밀어라. 심압대 고정부터 확인하고!", tab: "tail", part: "tail", done: m => m.work && m.work.i.at(m.work.S - 4) < -0.3,
        *auto(m) { yield* aside(m); yield* stop(m); m.setTail("cdrill"); m.setRpm(r.rpm); yield* go(m, "t", m.work.S + 8); m.setClamp(true); yield* set(m, {}); yield* go(m, "q", m.tail.pos - m.work.S + 6.5); yield* go(m, "q", 0); yield* stop(m); m.setClamp(false); yield* go(m, "t", 560); } });
    }
    function support() {
      add("심압대", "회전 센터로 받치기", { how: "주축을 세우고 회전 센터를 끼웁니다. 심압대를 밀어 고정하고 심압축을 내밀어 센터 구멍에 맞춥니다.", why: "지름의 4배보다 길게 나온 공작물은 끝을 받치지 않으면 휘어서 떨립니다.", say: "긴 공작물은 반드시 받친다!", tab: "tail", part: "tail", done: m => m.supported, *auto(m) { yield* stop(m); m.setTail("center"); yield* go(m, "t", m.work.S + 40); m.setClamp(true); m.goTo("q", 90); yield () => m.hand.q === undefined; yield* go(m, "z", 2); } });
    }
    function hole() {
      const b = t.bore, r = bestRpm(t.mat, 18, "d18"), n = bestRpm(t.mat, b.d, "bore");
      tailCenter();
      add("구멍", "φ18 드릴로 뚫기", { how: `φ18 드릴로 바꾸고 ${r.rpm} rpm에서 날끝이 ${b.drill} mm 들어가게 뚫습니다 (심압축 눈금).`, why: "보링 바가 들어갈 자리를 먼저 만듭니다.", say: "칩이 길게 나오면 한 번 빼 주고!", tab: "tail", part: "tail", done: m => m.work && m.work.i.at(m.work.S - b.depth - 0.2) < -8.9,
        *auto(m) { yield* aside(m); yield* stop(m); m.setTail("d18"); m.setRpm(r.rpm); yield* go(m, "t", m.work.S + 5); m.setClamp(true); yield* set(m, {}); yield* go(m, "q", m.tail.pos - m.work.S + b.drill); yield* go(m, "q", 0); yield* stop(m); m.setClamp(false); yield* go(m, "t", 620); m.setTail(null); } });
      add("구멍", `φ${b.d} 보링`, { how: `내경 바이트로 바꾸고 ${n.rpm} rpm, 이송 0.1로 φ${b.d - 0.2}까지 넓힌 다음 이송 0.05로 X ${f3(b.d)}, Z −${f3(b.depth)}까지 다듬습니다. 구멍은 X가 커질수록 깎입니다.`, why: "드릴 구멍은 정확하지 않습니다. 정밀한 안지름은 보링으로 맞춥니다.", say: "바깥과 반대다. X를 키워야 깎인다!", tab: "feed", part: "post", done: m => good("bore")(m) && good("bdep")(m),
        *auto(m) { yield* set(m, { tool: "bore", rpm: n.rpm, feed: 0.1 }); yield* go(m, "z", 10); yield* go(m, "x", 17); for (const d of [19.8, 21.5, 23, b.d - 0.2, b.d]) { m.setFeed(d === b.d ? 0.05 : 0.1); yield* go(m, "z", 2); yield* go(m, "x", d); yield* feed(m, "z", -1, -b.depth); yield* go(m, "x", d - 0.5); yield* go(m, "z", 2); } yield* go(m, "z", 20); } });
    }
    function grooves() {
      for (const [i, v] of (t.groove || []).entries()) {
        const s = t.steps.find(s => v.u < s.len), r = bestRpm(t.mat, s.d, "groove"), zs = []; for (let z = v.u + v.w; z > v.u + 3 + 1e-6; z -= 2.5) zs.push(z); zs.push(v.u + 3);
        add("홈", `홈 φ${v.d} (폭 ${v.w})`, { how: `홈 바이트로 바꾸고 ${r.rpm} rpm. 날 왼쪽 모서리를 Z −${f3(v.u + v.w)}에 두고${v.w > 3 ? ` (폭이 3보다 넓으니 Z −${f3(v.u + 3)}까지 나눠서)` : ""} X ${f3(v.d)}까지 천천히 밀어 넣습니다.`, why: "홈 바이트는 가늘어서 옆으로 밀거나 빨리 넣으면 부러집니다.", say: "왼쪽 모서리가 기준이다. 천천히!", tab: "tool", part: "post", done: m => good(`g${i}`)(m) && good(`gp${i}`)(m) && (!ds.some(d => d.id === `gw${i}`) || good(`gw${i}`)(m)),
          *auto(m) { yield* set(m, { tool: "groove", rpm: r.rpm }); yield* go(m, "x", s.d + 4); for (const z of zs) { yield* go(m, "z", -z); yield* go(m, "x", v.d); yield* go(m, "x", s.d + 4); } yield* go(m, "z", 20); } });
      }
    }
    function chamfer() {
      if (!t.cham) return;
      const d = t.steps[0].d, r = bestRpm(t.mat, d, "chamfer");
      add("모따기", `C${t.cham} 모따기`, { how: `모따기 바이트로 바꾸고 Z 0에서 X ${f3(d - 2 * t.cham)}까지 밀어 넣습니다.`, why: "날카로운 모서리는 손을 베고, 조립할 때 걸립니다.", say: "모서리를 안 따면 도면대로가 아니다.", tab: "tool", part: "post", done: good("cham"),
        *auto(m) { yield* set(m, { tool: "chamfer", rpm: r.rpm }); yield* go(m, "x", d + 4); yield* go(m, "z", 0); m.fine = true; yield* go(m, "x", d - 2 * t.cham); m.fine = false; yield* go(m, "x", d + 4); yield* go(m, "z", 20); } });
    }
    function thread() {
      const h = t.thread; if (!h) return;
      const d = t.steps[0].d, root = rootOf(d, h.p), end = h.len + 2;
      add("나사", `이송 기어를 피치 ${h.p}, 70 rpm으로`, { how: `나사 바이트를 끼우고 회전수 70, 이송 기어를 ‘나사 ${h.p}’로 바꿉니다.`, why: "나사를 깎을 때는 한 바퀴에 피치만큼 왕복대가 움직입니다. 빠르면 멈출 틈이 없습니다.", say: "나사는 무조건 저속이다.", tab: "feed", part: "gear", done: m => ready(m, "thread") && m.pitchSet === h.p && m.rpmSet <= 110, *auto(m) { yield* out(m); yield* stop(m); m.setTool("thread"); m.setRpm(70); m.setPitch(h.p); } });
      add("나사", "하프 너트로 나사 깎기", { how: `Z 6에서 X를 조금씩 줄이며, 하프 너트를 넣어 Z −${end}(릴리프 홈)에서 풉니다. 바이트를 빼고 Z 6으로 돌아가 되풀이해 X ${f3(root)}까지 갑니다. Z 정지 값을 −${end}으로 두면 저절로 풀립니다.`, why: `골지름 = ${d} − 1.2269×${h.p} = ${f3(root)}. 처음에는 깊게, 갈수록 얕게 깎습니다.`, say: "홈에서 바로 풀어라! 늦으면 어깨를 친다!", tab: "feed", part: "nut", done: good("thr"),
        *auto(m) { yield* set(m, { tool: "thread" }); for (const x of [23.2, 22.5, 21.9, 21.4, 21, 20.7, 20.45, root]) { yield* go(m, "x", d + 3); yield* go(m, "z", 6); yield* go(m, "x", x); m.stopZ = -end; m.setHalfNut(true); yield () => !m.halfNut; } yield* go(m, "x", d + 3); yield* go(m, "z", 20); } });
    }

    mount(true); face(); zeroX();
    if (t.center) { tailCenter(); support(); }
    turning(t.steps, "A");
    if (t.bore) hole();
    grooves(); chamfer(); thread();
    if (t.sideB) {
      const B = t.sideB, r = bestRpm(t.mat, t.D);
      add("돌려 물리기", "세우고 돌려 물리기", { how: `주축을 세우고 커버를 열어, 척을 풀고 ‘돌려 물리기’로 뒤집습니다. ${B.S} mm 나오게 하고 다시 조인 뒤 척 핸들을 뽑습니다.`, why: "다듬은 φ44를 물게 되므로 실제로는 구리판을 감싸 자국을 막습니다.", say: "다듬은 면이 상하지 않게 물려라.", tab: "chuck", part: "key", done: m => m.work && m.work.flipped && m.torque >= 70 && !m.key, *auto(m) { yield* out(m); yield* stop(m); m.setGuard(false); yield* loosen(m); m.setKey(false); yield* pause(m, 0.7); m.flip(B.S); yield* pause(m, 0.5); yield* tight(m); m.setKey(false); yield* pause(m, 0.7); } });
      add("돌려 물리기", "흔들림 다시 확인", { how: "다이얼 게이지로 확인하고 0.05 mm 아래로 맞춥니다.", why: "양쪽의 중심이 어긋나면 축이 편심이 됩니다.", say: "돌려 물렸으면 반드시 다시 본다.", tab: "chuck", part: "chuck", done: m => m.checked && m.runout <= 0.05, *auto(m) { for (let i = 0; i < 5 && !(m.checked && m.runout <= 0.05); i++) m.tap(); } });
      face(true);
      add("전체 길이", `전체 길이 ${B.total} 맞추기`, { how: `세우고 전체 길이를 잰 뒤, 남은 만큼 왼쪽으로 들어가 단면을 한 번 더 깎습니다. 그 자리에서 다시 Z 0.`, why: "전체 길이는 마지막 단면에서 결정됩니다.", say: "길이 재고, 남은 만큼만 더 깎아라.", tab: "measure", part: "cross", done: m => good("total")(m) && near(m.work.S + m.dro.turn.z, 0), *auto(m) { const over = m.work.S - m.work.o.left - B.total; yield* set(m, { tool: "turn", rpm: r.rpm, feed: 0.1 }); yield* go(m, "x", t.D + 4); yield* go(m, "z", -over); m.work.face = 0; m.stopX = null; m.engage("x", -1); yield () => m.work.face > 0 || !m.feed; m.feed = null; m.setDro("z", 0); } });
      turning(B.steps, "B");
    }
    add("마무리", "주축 세우고 바이트 빼기", { how: "이송을 풀고 바이트를 멀리 뺀 뒤 주축 레버를 중립으로, 발 브레이크로 세웁니다.", why: "재기 전에는 완전히 멈춰야 합니다.", say: "멈췄는지 눈으로 확인!", tab: "power", part: "lever", done: m => !m.running && m.tipClear() > 5, *auto(m) { yield* out(m); yield* stop(m); } });
    add("마무리", "재고 채점하기", { how: "‘채점하기’를 눌러 도면 치수와 견줍니다. 틀린 치수가 있으면 물린 채로 다시 깎습니다.", why: "척에서 풀면 다시 물려도 중심이 어긋납니다. 확인이 끝날 때까지 풀지 않습니다.", say: "빼기 전에 재라. 빼면 못 고친다.", tab: "measure", part: "dro", done: (m, c) => c.graded, *auto(m, c) { c.grade(); } });
    add("마무리", "칩 치우고 정리하기", { how: "멈춘 상태에서 솔로 칩을 쓸어 내고, 주전원을 끕니다. 열어 둔 서랍과 수납장 문도 닫습니다.", why: "칩은 면도날 같습니다. 맨손이나 바람으로 치우지 않습니다.", say: "정리까지가 작업이다. 수고했다!", tab: "safe", part: "tray", done: m => !m.power && m.chips < 1 && m.tidy, *auto(m) { m.clean(); m.open = { drawer: null, cab1: false, cab2: false }; m.coolant = false; m.setPower(false); } });
    return P;
  }
  // 시범 실행기: 안내의 auto를 한 걸음씩 굴린다
  function createDemo(m, ctx) {
    let it = null, wait = null;
    return { start(step) { it = step.auto(m, ctx); wait = null; }, stop() { it = null; m.hand = {}; m.feed = null; m.halfNut = false; m.fine = false; m.brake = false; }, get on() { return !!it; },
      tick() { if (!it) return; if (m.accident) { it = null; return; } for (let n = 0; n < 50 && it && (!wait || wait()); n++) { const r = it.next(); wait = r.value; if (r.done) it = null; } } };
  }
  Object.assign(g, { LTASK: { TASKS, LEVELS, dims, grade, plan, outline, custom, sized, rootOf, angleOf, createDemo } });
})(globalThis);
