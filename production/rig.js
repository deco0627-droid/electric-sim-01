/* 가상 설비(화면과 무관한 동작 계산). 길이는 0~1, 시간은 ms. */
(function (g) {
  const IN = [
    ["pb1", "PB1 (테스트)"], ["pb2", "PB2 (단속)"], ["pb3", "PB3 (연속)"], ["emg", "비상정지"], ["sel", "수동/자동 스위치 (자동일 때 ON)"],
    ["mag", "매거진 공작물 유무"], ["supB", "공급실린더 후진 센서"], ["supF", "공급실린더 전진 센서"],
    ["prcU", "가공실린더 상승 센서"], ["prcD", "가공실린더 하강 센서"], ["trfB", "송출실린더 후진 센서"], ["trfF", "송출실린더 전진 센서"],
    ["ejB", "배출실린더 후진 센서"], ["ejF", "배출실린더 전진 센서"],
    ["photo", "포토센서"], ["ind", "유도형 센서(금속)"], ["cap", "용량형 센서"]
  ];
  const OUT = [
    ["supA", "공급실린더 전진"], ["supR", "공급실린더 후진 (복동)"], ["prcA", "가공실린더 하강"], ["prcR", "가공실린더 상승 (복동)"],
    ["trfA", "송출실린더 전진"], ["trfR", "송출실린더 후진 (복동)"], ["ejA", "배출실린더 전진"], ["ejR", "배출실린더 후진 (복동)"],
    ["motor", "가공모터"], ["conv", "컨베이어"], ["red", "적색램프"], ["yellow", "황색램프"], ["green", "녹색램프"]
  ];
  const CYL = ["sup", "prc", "trf", "ej"];
  const STROKE = 600, BELT = 5000;                 // 실린더 한 행정, 벨트 전체 이송 시간(조절 가능)
  const END = 0.98;                                // 전진 끝 센서가 켜지는 위치
  // 유도형과 용량형은 벨트를 사이에 두고 마주 보고, 포토는 그 바로 위에 있다
  const AT = { photo: 0.3, ind: 0.3, cap: 0.3, ej: 0.72 };
  // 배출 밀대: 공작물에 닿는 행정, 벨트 밖으로 떨어지는 행정, 밀대 안에 들어오는 범위와 옆면에 막히는 위치
  const PUSH = { contact: 0.34, drop: 0.85, from: -0.06, to: 0.035, hook: 0.006, block: -0.096 };

  function createRig() {
    const rig = {
      mag: [], supPiece: null, station: null, trfPiece: null, belt: [], ejected: [], stored: [], events: [], spool: { sup: -1, prc: -1, trf: -1, ej: -1 },
      cyl: { sup: 0, prc: 0, trf: 0, ej: 0 }, out: {}, time: 0, beltTime: BELT,
      pressure: 0.5, air: true, line: 0.5,           // 조절한 압력(MPa), 차단밸브, 지금 배관 압력
      add(metal) { if (rig.mag.length < 6) rig.mag.push({ metal, drilled: 0 }); },
      log(text) { if (rig.events[rig.events.length - 1]?.text !== text) rig.events.push({ time: rig.time, text }); },
      step(ms, out, double) {
        rig.time += ms; rig.out = out;
        const before = { ...rig.cyl };
        // 배관 압력은 조절한 압력을 따라가고, 실린더는 압력이 낮을수록 느리다 (0.5 MPa 기준, 0.15 아래에서는 못 움직인다)
        const supply = rig.air ? rig.pressure : 0, gap = supply - rig.line;
        rig.line = Math.abs(gap) < 0.002 ? supply : rig.line + gap * Math.min(1, ms / 200);
        const speed = rig.line < 0.15 ? 0 : (rig.line - 0.1) / 0.4;
        for (const k of CYL) {
          const a = !!out[k + "A"], r = !!out[k + "R"];
          // 복동 밸브는 신호가 끊기거나 둘 다 들어와도 마지막 위치를 유지한다
          if (double[k] && a !== r) rig.spool[k] = a ? 1 : -1;
          const dir = double[k] ? rig.spool[k] : a ? 1 : -1;
          rig.cyl[k] = Math.max(0, Math.min(1, rig.cyl[k] + dir * speed * ms / STROKE));
          if (!speed && (dir > 0 ? rig.cyl[k] < 1 : rig.cyl[k] > 0)) rig.log(rig.air ? "공기압이 낮아 실린더가 움직이지 못합니다" : "차단밸브가 닫혀 실린더가 움직이지 못합니다");
        }
        const c = rig.cyl, left = k => before[k] <= 0.02 && c[k] > 0.02, arrived = k => before[k] < END && c[k] >= END;

        if (left("sup") && !rig.supPiece && rig.mag.length) rig.supPiece = rig.mag.shift();
        if (arrived("sup") && rig.supPiece) {
          if (rig.station) rig.log("충돌: 가공 위치에 공작물이 있는데 또 공급했습니다");
          rig.station = rig.supPiece; rig.supPiece = null;
        }
        if (arrived("prc")) {
          if (!out.motor && rig.station) rig.log("가공모터가 정지한 상태에서 가공실린더가 하강했습니다");
          else if (out.motor && rig.station) { rig.station.drilled++; rig.log(`가공 ${rig.station.drilled}회`); }
        }
        if (left("trf") && rig.station) {
          if (c.prc > 0) rig.log("주의: 가공실린더가 내려와 있는 상태에서 공작물을 송출했습니다");
          if (c.sup > 0) rig.log("주의: 공급실린더가 후진하기 전에 송출했습니다");
          rig.trfPiece = rig.station; rig.station = null;
        }
        if (arrived("trf") && rig.trfPiece) { rig.belt.push({ ...rig.trfPiece, x: 0 }); rig.trfPiece = null; }

        for (const p of [...rig.belt]) {
          const dx = p.x - AT.ej, name = p.metal ? "금속" : "비금속";
          let go = out.conv ? ms / rig.beltTime : 0;
          const held = c.ej > PUSH.contact && dx > PUSH.from && dx < PUSH.to;
          if (held) {                                // 밀대가 닿은 만큼만 옆으로 밀린다 (ㄱ자 턱이 벨트 진행을 막는다)
            p.push = Math.max(p.push || 0, c.ej - PUSH.contact);
            go = dx > PUSH.hook ? -Math.min(ms / 2000, dx - PUSH.hook) : Math.min(go, PUSH.hook - dx);
          } else if (c.ej > PUSH.contact && dx <= PUSH.from && dx + go > PUSH.block) {
            go = Math.max(0, PUSH.block - dx);
            if (out.conv) rig.log(`주의: 배출실린더가 먼저 나와 있어 ${name} 공작물이 밀대 옆에 막혔습니다`);
          }
          p.x += go;
          if (held && c.ej >= PUSH.drop) {
            p.at = rig.time; rig.belt.splice(rig.belt.indexOf(p), 1); rig.ejected.push(p);
            rig.log(`${name} 공작물 → 배출박스`);
          } else if (p.x >= 1) {
            p.at = rig.time; rig.belt.splice(rig.belt.indexOf(p), 1); rig.stored.push(p);
            rig.log(`${p.metal ? "금속" : "비금속"} 공작물 → 저장박스`);
          }
        }
      },
      sensors() {
        const c = rig.cyl, near = (at, metalOnly) => rig.belt.some(p => Math.abs(p.x - at) < 0.045 && (!metalOnly || p.metal));
        const s = { mag: rig.mag.length > 0, photo: near(AT.photo), ind: near(AT.ind, true), cap: near(AT.cap) };
        for (const [k, back, front] of [["sup", "supB", "supF"], ["prc", "prcU", "prcD"], ["trf", "trfB", "trfF"], ["ej", "ejB", "ejF"]]) {
          s[back] = c[k] <= 0.02; s[front] = c[k] >= END;
        }
        return s;
      }
    };
    return rig;
  }

  // 지난 상태와 비교해 이번에 일어난 동작을 알려 준다. F 전진 끝, B 후진 끝, 뒤에 "-"가 붙으면 그 자리를 떠남
  const rigState = rig => ({ c: { ...rig.cyl }, motor: !!rig.out.motor, conv: !!rig.out.conv, red: !!rig.out.red, yellow: !!rig.out.yellow, green: !!rig.out.green });
  function rigEvents(prev, now) {
    const list = [];
    for (const k of CYL) {
      const a = prev.c[k], b = now.c[k];
      if (a < END && b >= END) list.push(k + "F");
      if (a >= END && b < END) list.push(k + "F-");
      if (a > 0.02 && b <= 0.02) list.push(k + "B");
      if (a <= 0.02 && b > 0.02) list.push(k + "B-");
    }
    for (const [k, n] of [["motor", "mot"], ["conv", "conv"]]) if (prev[k] !== now[k]) list.push(n + (now[k] ? "+" : "-"));
    return list;
  }

  // 한 스캔: 센서·스위치를 PLC 입력에 넣고, 레더를 실행한 뒤, 출력으로 설비를 움직인다
  function applyScan(plc, rig, map, held, emgNC, ms) {
    const values = { ...rig.sensors(), pb1: held.pb1, pb2: held.pb2, pb3: held.pb3, emg: !!held.emg !== !!emgNC, sel: !held.man };
    for (const [key] of IN) { const a = map["in." + key]; if (a) plc.bit[a] = !!values[key]; }
    plc.scan(ms);
    const out = {}, double = {};
    for (const [key] of OUT) out[key] = !!plc.bit[map["out." + key]];
    for (const k of CYL) double[k] = !!map["out." + k + "R"];
    rig.step(ms, out, double);
  }

  /* 변수 설명으로 주소를 자동 매칭. 순서가 앞선 항목이 주소를 먼저 가져간다. */
  const RULES = {
    in: { pb1: /^(PB|SW)[ _]?1$/i, pb2: /^(PB|SW)[ _]?2$/i, pb3: /^(PB|SW)[ _]?3$/i, emg: /비상|EMG/i, sel: /^(수동 ?\/ ?자동|자동 ?\/ ?수동|(선택|셀렉터|레버|자동|수동\/자동|자동\/수동) ?(스위치|SW))$/i, mag: /[매메]거진|공작물 ?유무/, ind: /유도/, cap: /용량/, photo: /포토|광센서|광전/,
      supB: /공급.*후진/, supF: /공급.*전진/, prcU: /가공.*(상승|후진)/, prcD: /가공.*(하강|전진)/, trfB: /(송출|이송).*후진/, trfF: /(송출|이송).*전진/, ejB: /배출.*후진/, ejF: /배출.*전진/ },
    out: { motor: /모터|^DR$|드릴/i, conv: /컨[베베]|^CV$/i, red: /적색|^RL$/i, yellow: /황색|^YL$/i, green: /녹색|^GL$/i,
      supR: /공급.*후진/, supA: /공급/, prcR: /가공.*(상승|후진)/, prcA: /가공/, trfR: /(송출|이송).*후진/, trfA: /송출|이송/, ejR: /배출.*후진/, ejA: /배출/ }
  };
  function autoMap(symbols, inputs, outputs) {
    const map = {}, used = new Set();
    for (const [dir, rules] of Object.entries(RULES)) for (const [key, re] of Object.entries(rules)) {
      const wrong = dir === "in" ? outputs : inputs;
      const hit = symbols.find(s => !used.has(s.addr) && !wrong.has(s.addr) && (key !== "sel" || inputs.has(s.addr)) && [s.name, s.comment].some(t => re.test(t.trim())));
      if (hit) { map[dir + "." + key] = hit.addr; used.add(hit.addr); }
    }
    return map;
  }

  Object.assign(g, { createRig, autoMap, applyScan, rigState, rigEvents, RIG_PUSH: PUSH, RIG_IN: IN, RIG_OUT: OUT, RIG_AT: AT });
})(globalThis);
