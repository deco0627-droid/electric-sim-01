/* 기능경기대회(전동기 및 자동제어) 과제: 회로 데이터와 동작 엔진. 회로도·정답 배선·동작시험이 모두 이 데이터에서 나온다. */
/* 단자대 자리는 배관도에서 관이 들어오는 쪽에 맞춘다. 전원(TB1)·전동기(TB2·TB3)는 제어판 밖 단자대라 TB4·TB5를 거친다. */
/* 연도별 과제: 22 = 22년도 폴리텍, 23 = 23년도 폴리텍. 주소의 ?y=23이 먼저이고, 없으면 마지막에 고른 과제를 연다. */
const YEARS = { 22: "22년도 폴리텍", 23: "23년도 폴리텍" };
const YEAR = (() => {
  if (typeof location === "undefined") return process.env.CONTEST_YEAR || "22";
  const asked = new URLSearchParams(location.search).get("y");
  let last = null;
  try { last = localStorage.getItem("contest_year"); } catch (e) {}
  return YEARS[asked] ? asked : YEARS[last] ? last : "22";
})();
const Y23 = YEAR === "23";
const TB_STRIPS = Y23 ? {
  TB4: { name: "TB4 (20P)", labels: ["PL_A", "PL_B", "PL_C", "공통", "", "L1", "L2", "L3", "PE", "", "SS_A", "PB_C", "공통", "PB_A", "PB_B", "공통", "", "", "", ""] },
  TB5: { name: "TB5 (20P)", labels: ["BZ", "RL1", "RL2", "공통", "", "U1", "V1", "W1", "PE", "", "U2", "V2", "W2", "PE", "", "PB0", "공통", "PB1", "", ""] }
} : {
  TB4: { name: "TB4 (20P)", labels: ["PB_A", "PB_B", "PB_C", "공통", "SS_A", "SS_B", "SS_C", "공통", "", "L1", "L2", "L3", "PE", "", "PL_A", "PL_B", "PL_C", "PL_D", "PL_E", "공통"] },
  TB5: { name: "TB5 (20P)", labels: ["PB0", "공통", "PB1", "PB2", "", "U1", "V1", "W1", "PE", "", "U2", "V2", "W2", "PE", "", "BZ", "RL1", "RL2", "공통", ""] }
};
/* 주회로·접지 단자는 자리를 바꾸지 않는다 */
const PWR = Y23 ? 6 : 10, pwr = i => `TB4:${PWR + i}`;   // 전원 L1·L2·L3·PE가 물리는 칸
const FIXED_TB = [pwr(0), pwr(1), pwr(2), pwr(3), "TB5:6", "TB5:7", "TB5:8", "TB5:9", "TB5:11", "TB5:12", "TB5:13", "TB5:14"];
/* ext: 컨트롤 박스 쪽 기구가 물리는 단자대 칸 */
const EXT = Y23 ? {
  PB0: ["TB5:16", "TB5:17"], PB1: ["TB5:17", "TB5:18"],
  lamp: { BZ: ["TB5:1", "TB5:4"], RL1: ["TB5:2", "TB5:4"], RL2: ["TB5:3", "TB5:4"],
    PL_A: ["TB4:1", "TB4:4"], PL_B: ["TB4:2", "TB4:4"], PL_C: ["TB4:3", "TB4:4"] }
} : {
  PB0: ["TB5:1", "TB5:2"], PB1: ["TB5:2", "TB5:3"], PB2: ["TB5:2", "TB5:4"],
  lamp: { BZ: ["TB5:16", "TB5:19"], RL1: ["TB5:17", "TB5:19"], RL2: ["TB5:18", "TB5:19"],
    PL_A: ["TB4:15", "TB4:20"], PL_B: ["TB4:16", "TB4:20"], PL_C: ["TB4:17", "TB4:20"], PL_D: ["TB4:18", "TB4:20"], PL_E: ["TB4:19", "TB4:20"] }
};
/* 제어회로: [기구, 종류, 위 단자, 아래 단자, 위 노드, 아래 노드, x, y] · 종류 a/b=접점, ta=한시 a접점, fa=플리커 a접점, eb/ea=EOCR, hb=가로로 그리는 b접점, coil=코일·램프 */
const LADDER = Y23 ? [
  ["EOCR", "coil", "EOCR:6", "EOCR:12", "P", "N", 560, 600],
  ["EOCR", "ea", "EOCR:10", "EOCR:5", "P", "Q", 670, 160],
  ["FR", "coil", "FR:2", "FR:7", "Q", "N", 670, 600],
  ["FR", "fa", "FR:8", "FR:6", "Q", "z", 780, 480],
  ["BZ", "coil", "TB5:1", "TB5:4", "z", "N", 780, 600],

  ["EOCR", "eb", "EOCR:10", "EOCR:4", "P", "T", 780, 70],
  ["PB0", "hb", "TB5:16", "TB5:17", "T", "B", 870, 70],
  ["PB1", "a", "TB5:17", "TB5:18", "B", "x1", 960, 160],
  ["X1", "a", "X1:1", "X1:3", "B", "x1", 1070, 160],
  ["X1", "coil", "X1:2", "X1:7", "x1", "N", 960, 600],
  ["T1", "coil", "T1:2", "T1:7", "x1", "N", 1070, 600],

  ["T1", "ta", "T1:8", "T1:6", "B", "x2", 1190, 160],
  ["X2", "coil", "X2:2", "X2:7", "x2", "N", 1190, 600],
  ["X1", "a", "X1:8", "X1:6", "B", "m1", 1310, 160],
  ["X2", "b", "X2:8", "X2:5", "m1", "c1", 1310, 270],
  ["MC1", "coil", "MC1:6", "MC1:12", "c1", "N", 1310, 600],
  ["MC1", "a", "MC1:4", "MC1:10", "B", "l1", 1430, 160],
  ["RL1", "coil", "TB5:2", "TB5:4", "l1", "N", 1430, 600],
  ["X2", "a", "X2:1", "X2:3", "B", "c2", 1560, 160],
  ["MC2", "coil", "MC2:6", "MC2:12", "c2", "N", 1560, 600],
  ["MC2", "a", "MC2:4", "MC2:10", "B", "l2", 1690, 160],
  ["RL2", "coil", "TB5:3", "TB5:4", "l2", "N", 1690, 600]
] : [
  ["EOCR", "coil", "EOCR:6", "EOCR:12", "P", "N", 560, 600],
  ["EOCR", "eb", "EOCR:10", "EOCR:4", "P", "T", 720, 70],
  ["EOCR", "ea", "EOCR:10", "EOCR:5", "P", "Q", 650, 300],
  ["BZ", "coil", "TB5:16", "TB5:19", "Q", "N", 650, 600],
  ["PB0", "hb", "TB5:1", "TB5:2", "T", "B", 800, 70],

  ["PB1", "a", "TB5:2", "TB5:3", "B", "x1", 880, 160],
  ["X1", "a", "X1:1", "X1:3", "B", "m1", 990, 160],
  ["X2", "b", "X2:8", "X2:5", "m1", "x1", 990, 300],
  ["X1", "coil", "X1:2", "X1:7", "x1", "N", 880, 600],
  ["T1", "coil", "T1:2", "T1:7", "x1", "N", 990, 600],

  ["PB2", "a", "TB5:2", "TB5:4", "B", "x2", 1110, 160],
  ["X2", "a", "X2:1", "X2:3", "B", "m2", 1220, 160],
  ["X1", "b", "X1:8", "X1:5", "m2", "x2", 1220, 300],
  ["X2", "coil", "X2:2", "X2:7", "x2", "N", 1110, 600],
  ["T2", "coil", "T2:2", "T2:7", "x2", "N", 1220, 600],

  ["T1", "ta", "T1:8", "T1:6", "B", "c1", 1350, 200],
  ["MC1", "coil", "MC1:6", "MC1:12", "c1", "N", 1350, 600],
  ["T2", "ta", "T2:8", "T2:6", "B", "c2", 1460, 200],
  ["MC2", "coil", "MC2:6", "MC2:12", "c2", "N", 1460, 600],

  ["MC1", "a", "MC1:4", "MC1:10", "B", "l1", 1600, 200],
  ["RL1", "coil", "TB5:17", "TB5:19", "l1", "N", 1600, 600],
  ["MC2", "a", "MC2:4", "MC2:10", "B", "l2", 1730, 200],
  ["RL2", "coil", "TB5:18", "TB5:19", "l2", "N", 1730, 600]
];

/* 사용자가 고친 핀 번호. el: 제어회로 기구별 계전기 핀, tb: 단자대 번호 맞바꿈 */
const STORE_KEY = Y23 ? "contest23" : "contest";
const PIN_STORE = `${STORE_KEY}_pins_v1`;
const PIN_EDIT = (() => {
  try { return JSON.parse(localStorage.getItem(PIN_STORE)) || {}; } catch (e) { return {}; }
})();
const T = id => PIN_EDIT.tb?.[id] || id;
const ORIGINAL_PINS = LADDER.map(e => [e[2], e[3]]);
const setLadderPins = () => LADDER.forEach((e, i) => {
  const own = PIN_EDIT.el?.[i];
  ORIGINAL_PINS[i].forEach((pin, c) => { if (pin) e[c + 2] = own ? own[c] : T(pin); });
});
setLadderPins();
const SWAP_STRIPS = ["TB4", "TB5"];
const swapGroup = id => FIXED_TB.includes(id) ? "" : SWAP_STRIPS.includes(id.split(":")[0]) ? "M" : "";
const OLD_LABELS = Object.keys(TB_STRIPS).map(s => [s, [...TB_STRIPS[s].labels]]);
const NAME_STORE = `${STORE_KEY}_names_v1`;
const TB_NAMES = (() => {
  try { return JSON.parse(localStorage.getItem(NAME_STORE)) || {}; } catch (e) { return {}; }
})();
const placeLabels = () => OLD_LABELS.forEach(([s, labels]) => labels.forEach((label, i) => {
  const id = `${s}:${i + 1}`, [head, n] = T(id).split(":");
  TB_STRIPS[head].labels[n - 1] = TB_NAMES[id] ?? label;
}));
placeLabels();

/* PLC 입출력: 시험지의 결선도 순서(SS_A·SS_B·SS_C·PB_A·PB_B·PB_C → 입력, PL_A~E → 출력) */
const PLC_INPUTS = Y23 ? [["SS_A", "TB4:11"], ["PB_A", "TB4:14"], ["PB_B", "TB4:15"], ["PB_C", "TB4:12"]] : [["SS_A", "TB4:5"], ["SS_B", "TB4:6"], ["SS_C", "TB4:7"], ["PB_A", "TB4:1"], ["PB_B", "TB4:2"], ["PB_C", "TB4:3"]];
const PLC_OUTPUTS = Y23 ? [["PL_A", "TB4:1"], ["PL_B", "TB4:2"], ["PL_C", "TB4:3"]] : [["PL_A", "TB4:15"], ["PL_B", "TB4:16"], ["PL_C", "TB4:17"], ["PL_D", "TB4:18"], ["PL_E", "TB4:19"]];
const PLC_IO = {
  input: PLC_INPUTS.map(([name, tb], i) => [name, `P0000${i}`, `PLC:P0${i}`, T(tb)]),
  output: PLC_OUTPUTS.map(([name, tb], i) => [name, `P0002${i}`, `PLC:P2${i}`, T(tb)]),
  com: Y23 ? { pb: T("TB4:16"), ss: T("TB4:13"), lamp: T("TB4:4") } : { pb: T("TB4:4"), ss: T("TB4:8"), lamp: T("TB4:20") }
};
// 같은 박스의 스위치끼리 공통 칸을 함께 쓴다(23년도는 SS_A와 PB_C가 한 박스)
const comOf = name => PLC_IO.com[name.startsWith("SS") || (Y23 && name === "PB_C") ? "ss" : "pb"];

/* 주회로·접지·PLC 전원: [선 색, 단자...] */
const MAIN_NETS = [
  ["L1", pwr(0), "EOCR:1", "F2:1", "F1:1"],
  ["L2", pwr(1), "EOCR:2"],
  ["L3", pwr(2), "EOCR:3", "F2:3", "F1:3"],
  ["PE", pwr(3), "TB5:9", "TB5:14", "PLC:PE"],
  ["L1", "EOCR:7", "MC1:1", "MC2:1"], ["L2", "EOCR:8", "MC1:2", "MC2:2"], ["L3", "EOCR:9", "MC1:3", "MC2:3"],
  ["L1", "MC1:7", "TB5:6"], ["L2", "MC1:8", "TB5:7"], ["L3", "MC1:9", "TB5:8"],
  ["L1", "MC2:7", "TB5:11"], ["L2", "MC2:8", "TB5:12"], ["L3", "MC2:9", "TB5:13"],
  ["CTRL", "F1:2", "PLC:L", "PLC:OUT-COM0", "PLC:COM1", "PLC:COM2"],
  ["CTRL", "F1:4", "PLC:N", PLC_IO.com.lamp],
  ["CTRL", "PLC:24G", "PLC:COM0"],
  ["CTRL", "PLC:24V", PLC_IO.com.pb, PLC_IO.com.ss],
  ...[...PLC_IO.input, ...PLC_IO.output].map(([, , term, tb]) => ["CTRL", term, tb])
];

/* 단자 이름 → 같은 점. 단자대 위·아래 나사는 한 점, EOCR 10·11번은 내부에서 이어져 있다. */
const key = id => id.replace(/^(TB[0-9A-Z]+:\d+)[ab]$/, "$1").replace(/^EOCR:11$/, "EOCR:10");

const NETS = [], NET_OF = {};
function buildNets() {
  const nodes = { P: ["F2:2"], N: ["F2:4"] };
  LADDER.forEach(([, , p1, p2, n1, n2]) => {
    [[p1, n1], [p2, n2]].forEach(([p, n]) => {
      if (!p) return;
      (nodes[n] ||= []).includes(p) || nodes[n].push(p);
    });
  });
  const ctrl = Object.entries(nodes).filter(([, pins]) => pins.length > 1).map(([node, pins]) => ({ node, color: "CTRL", pins }));
  NETS.splice(0, NETS.length, ...MAIN_NETS.map(([color, ...pins]) => ({ color, pins })), ...ctrl);
  Object.keys(NET_OF).forEach(k => { delete NET_OF[k]; });
  NETS.forEach((net, i) => net.pins.forEach(p => { NET_OF[p] = i; }));
}
buildNets();

/* 고친 핀 번호를 새로고침 없이 반영한다. 돌려주는 함수는 옮긴 단자대 칸의 예전 이름을 새 이름으로 바꾼다. */
function applyPinEdit(data) {
  const ids = OLD_LABELS.flatMap(([s, labels]) => labels.map((_, i) => `${s}:${i + 1}`));
  const moved = new Map(ids.map(id => [T(id), data.tb?.[id] || id]));
  const mv = pin => pin.replace(/^((?:TB4|TB5):\d+)([ab]?)$/, (_, id, side) => (moved.get(id) || id) + side);
  PIN_EDIT.el = data.el;
  PIN_EDIT.tb = data.tb;
  setLadderPins();
  placeLabels();
  MAIN_NETS.forEach(net => net.forEach((pin, i) => { if (i) net[i] = mv(pin); }));
  [...PLC_IO.input, ...PLC_IO.output].forEach(row => { row[3] = mv(row[3]); });
  Object.keys(PLC_IO.com).forEach(k => { PLC_IO.com[k] = mv(PLC_IO.com[k]); });
  buildNets();
  return mv;
}

function makeUF() {
  const up = new Map();
  const find = k => {
    let r = k;
    while (up.has(r)) r = up.get(r);
    if (r !== k) up.set(k, r);
    return r;
  };
  return { find, union: (a, b) => { const x = find(a), y = find(b); if (x !== y) up.set(x, y); }, same: (a, b) => find(a) === find(b) };
}

const RELAYS = ["X1", "X2"], MCS = ["MC1", "MC2"], TIMERS = Y23 ? ["T1"] : ["T1", "T2"], FLICKERS = Y23 ? ["FR"] : [];

/* 배선(wires: [단자, 단자])과 조작 상태로 실제 동작을 계산한다. */
class Machine {
  constructor(wires) {
    this.wires = wires;
    this.in = { power: false, trip: false, PB0: false, PB1: false, ...(Y23 ? {} : { PB2: false }) };
    PLC_IO.input.forEach(([name]) => { this.in[name] = false; });
    this.set = { ...Object.fromEntries(TIMERS.map(t => [t, 3])), ...Object.fromEntries(FLICKERS.map(f => [f, 1])) };
    this.reset();
  }
  reset() {
    this.on = {};          // 여자된 계전기·접촉기·타이머
    this.elapsed = Object.fromEntries([...TIMERS, ...FLICKERS].map(t => [t, 0]));
    this.out = {};
    this.uf = makeUF();
    this.plc = null;       // PLC 전원이 들어와 있을 때의 프로그램 상태
  }
  // 플리커: 여자되면 설정시간마다 8-6(a)과 8-5(b)가 번갈아 붙는다
  blink(f) { return !!this.on[f] && Math.floor(this.elapsed[f] / this.set[f] + 1e-6) % 2 === 0; }
  network() {
    const uf = makeUF(), i = this.in, on = this.on;
    const join = (a, b) => uf.union(key(a), key(b));
    this.wires().forEach(([a, b]) => join(a, b));
    ["F1", "F2"].forEach(f => { join(`${f}:1`, `${f}:2`); join(`${f}:3`, `${f}:4`); });
    [1, 2, 3].forEach(n => join(`EOCR:${n}`, `EOCR:${n + 6}`));          // EOCR 주회로는 늘 통한다
    join("EOCR:10", i.trip ? "EOCR:5" : "EOCR:4");
    RELAYS.forEach(x => { join(`${x}:1`, on[x] ? `${x}:3` : `${x}:4`); join(`${x}:8`, on[x] ? `${x}:6` : `${x}:5`); });
    MCS.forEach(m => {
      if (on[m]) { [1, 2, 3].forEach(n => join(`${m}:${n}`, `${m}:${n + 6}`)); join(`${m}:4`, `${m}:10`); }
      else join(`${m}:5`, `${m}:11`);
    });
    TIMERS.forEach(t => {
      if (on[t]) join(`${t}:1`, `${t}:3`);
      join(`${t}:8`, on[t] && this.elapsed[t] >= this.set[t] ? `${t}:6` : `${t}:5`);
    });
    FLICKERS.forEach(f => { if (on[f]) join(`${f}:1`, `${f}:3`); join(`${f}:8`, this.blink(f) ? `${f}:6` : `${f}:5`); });
    const wire = ([a, b]) => join(T(a), T(b));
    if (!i.PB0) wire(EXT.PB0);
    if (i.PB1) wire(EXT.PB1);
    if (i.PB2) wire(EXT.PB2);
    PLC_IO.input.forEach(([name, , , tb]) => { if (i[name]) join(tb, comOf(name)); });
    // 출력 릴레이 접점: P20~P23은 COM0, P24는 COM1
    if (this.plc) PLC_IO.output.forEach(([, addr, term], n) => { if (this.plc.bits[addr]) join(term, n < 4 ? "PLC:OUT-COM0" : "PLC:COM1"); });
    return uf;
  }
  // 두 단자에 L1과 L3가 걸리면 전압이 걸린 것
  across(a, b) {
    const u = this.uf, x = u.find(key(a)), y = u.find(key(b)), l = u.find(pwr(0)), n = u.find(pwr(2));
    return this.in.power && !this.short && ((x === l && y === n) || (x === n && y === l));
  }
  settle() {
    const coils = [...RELAYS.map(x => [x, `${x}:2`, `${x}:7`]), ...MCS.map(m => [m, `${m}:6`, `${m}:12`]), ...[...TIMERS, ...FLICKERS].map(t => [t, `${t}:2`, `${t}:7`])];
    for (let round = 0; round < 30; round++) {
      let changed = false;
      for (const [name, a, b] of coils) { // 하나씩 반영해야 인터록이 먼저 동작한 쪽으로 정해진다
        this.uf = this.network();
        this.short = this.in.power && (this.uf.same(pwr(0), pwr(1)) || this.uf.same(pwr(0), pwr(2)) || this.uf.same(pwr(1), pwr(2)));
        const next = this.across(a, b);
        if (!!this.on[name] !== next) { this.on[name] = next; if (!next && this.elapsed[name] !== undefined) this.elapsed[name] = 0; changed = true; }
      }
      if (!changed) break;
    }
    this.uf = this.network();
    if (this.runPlc(0)) this.uf = this.network();
    const u = this.uf, live = (p, src) => this.in.power && !this.short && u.same(p, src);
    const motor = first => [0, 1, 2].every(n => live(`TB5:${first + n}`, pwr(n)));
    const lamps = Object.fromEntries(Object.entries(EXT.lamp).map(([n, [a, b]]) => [n, this.across(T(a), T(b))]));
    this.out = { EOCR: this.across("EOCR:6", "EOCR:12"), ...lamps, PLC: this.across("PLC:L", "PLC:N"), M1: motor(6), M2: motor(11) };
  }
  // 배선된 대로 PLC 입력을 읽어 학생이 만든(또는 예시) 레더를 돌린다. 출력이 바뀌면 true
  runPlc(ms) {
    const sim = globalThis.PLCSIM;
    if (!sim) return false;
    const outputs = () => PLC_IO.output.map(([, addr]) => this.plc?.bits[addr] ? 1 : 0).join("");
    const before = outputs();
    if (!this.across("PLC:L", "PLC:N")) this.plc = null;
    else {
      this.plc ||= sim.newPlc();
      const on = (a, b) => this.uf.same(a, b), v = "PLC:24V", g = "PLC:24G", com = "PLC:COM0";
      const input = Object.fromEntries(PLC_IO.input.map(([, addr, term]) => [addr, (on(com, v) && on(term, g)) || (on(com, g) && on(term, v))]));
      sim.cycle(this.plc, input, ms);
    }
    return outputs() !== before;
  }
  tick(dt) {
    let moved = false;
    TIMERS.forEach(t => {
      if (this.on[t] && this.elapsed[t] < this.set[t]) { this.elapsed[t] = Math.min(this.set[t], this.elapsed[t] + dt); moved = true; }
    });
    FLICKERS.forEach(f => {
      if (!this.on[f]) return;
      const before = this.blink(f);
      this.elapsed[f] += dt;
      if (this.blink(f) !== before) moved = true;
    });
    const lamps = !!this.plc && this.runPlc(dt * 1000);
    if (moved || lamps) this.settle();
    return moved || lamps;
  }
  motorText() {
    const o = this.out;
    return o.M1 && o.M2 ? "M1·M2 운전" : o.M1 ? "M1 운전" : o.M2 ? "M2 운전" : "정지";
  }
}

// 정답 배선: 결선망마다 단자를 차례로 잇는다(단자당 2가닥 이내). 단자대는 제어판 안쪽 나사를 쓴다.
const answerWires = () => NETS.flatMap(net => {
  const ids = net.pins.map(p => p.startsWith("TB4") ? p + "b" : p.startsWith("TB5") ? p + "a" : p);
  return ids.slice(1).map((id, i) => [ids[i], id]);
});

if (typeof module !== "undefined") module.exports = { YEAR, PLC_IO, LADDER, MAIN_NETS, NETS, NET_OF, Machine, answerWires, key, TB_STRIPS, EXT };
