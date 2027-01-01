/* 제어판 배선: 핀 번호 배정, 정답 배선, 배선대로 동작하는 엔진, 채점 */
if (typeof module !== "undefined") {
  Object.assign(globalThis, require("./data.js"), require("./layout.js"));
  require("./data2.js");
  require("./data3.js");
}

const MCS_ = ["MC1", "MC2"], LAMPS = ["RL1", "RL2", "WL", "GL", "YL", "BZ"];
const POLES = {                     // 공통, a, b
  X1: [[1, 3, 4], [8, 6, 5]], X2: [[1, 3, 4], [8, 6, 5]], X3: [[1, 3, 4], [8, 6, 5]], FR: [[8, 6, 5]], FLS: [[4, 3, 2]],
  T: [[1, 3, null], [8, 6, 5]]      // 1-3 순시 a, 8-6·8-5 한시
};
const pinKey = id => id.replace(/^(TB\d:\d+)[ab]$/, "$1");

/* 단자대 칸 배정: 위쪽 기구는 TB5, 아래쪽 기구는 TB6 */
function strips(p) {
  const top = ["L1", "L2", "L3", "PE"], bottom = ["U1", "V1", "W1", "PE", "U2", "V2", "W2", "PE", ...(p.ls ? ["LS1", "LS1", "LS2", "LS2"] : ["E1", "E2", "E3"])];
  const dev = p.ls ? { LS1: ["TB6:9", "TB6:10"], LS2: ["TB6:11", "TB6:12"] } : {}, devices = [];
  LAYOUT[p.id].st.forEach(([, y, names]) => {
    const list = y < 0 ? top : bottom, tb = y < 0 ? "TB5" : "TB6";
    const add = label => `${tb}:${list.push(label)}`;
    let common = null;
    names.forEach(n => {
      if (n === "CAP") return;
      let pins;
      if (n.startsWith("PB")) pins = [add(n), add(n)];
      else if (n === "SS") pins = [add("SS C"), add("SS M"), add("SS A")];
      else { pins = [add(n)]; }
      dev[n] = pins;
      devices.push({ name: n, top: y < 0, pins });
    });
    const lamps = names.filter(n => LAMPS.includes(n));
    if (lamps.length) {
      common = add("공통");
      lamps.forEach(n => { dev[n].push(common); });
    }
  });
  [top, bottom].forEach(list => { while (list.length < 20) list.push(""); });
  return { TB5: top, TB6: bottom, dev, devices };
}

/* 릴레이 접점을 c접점에 나눠 담는다. 한 c접점의 a·b는 공통점이 같아야 한다. */
function assignPoles(name, list) {
  const poles = POLES[name].map(([c, a, b]) => ({ c, a, b, node: null, used: {} })), out = [], found = [];
  const go = n => {
    if (n === list.length) { const text = JSON.stringify(out); if (!found.some(f => JSON.stringify(f) === text)) found.push(out.map(o => [...o])); return found.length >= 40; }
    const { kind, nodes } = list[n], slot = kind === "b" || kind === "tb" ? "b" : "a";
    for (const [i, pole] of poles.entries()) {
      if (pole[slot] === null || pole.used[slot]) continue;
      if (name === "T" && (kind === "a") !== (i === 0)) continue;
      for (const end of [0, 1]) {
        if (pole.node !== null && pole.node !== nodes[end]) continue;
        const before = pole.node;
        pole.node = nodes[end]; pole.used[slot] = true;
        out[n] = [`${name}:${pole.c}`, `${name}:${pole[slot]}`];
        if (end) out[n].reverse();
        if (go(n + 1)) return true;
        pole.node = before; pole.used[slot] = false;
      }
    }
    return false;
  };
  go(0);
  return found;
}

/* 단자 자리 바꾸기. map = { 원래 칸: 지금 칸 }. 전원·전동기·전극 단자는 주회로에 고정한다. */
const fixedTerm = (p, id) => { const [head, n] = id.split(":"); return +n <= (head === "TB5" ? 4 : p.ls ? 8 : 11); };
function moveStrips(p, tb, map) {
  const mv = id => map[id] || id, old = { TB5: [...tb.TB5], TB6: [...tb.TB6] };
  Object.entries(old).forEach(([head, list]) => list.forEach((label, i) => { const [to, n] = mv(`${head}:${i + 1}`).split(":"); tb[to][n - 1] = label; }));
  Object.keys(tb.dev).forEach(name => { tb.dev[name] = tb.dev[name].map(mv); });
  tb.devices.forEach(d => { d.pins = tb.dev[d.name]; });
  return tb;
}

function design(p, choice = {}, map = {}) {
  const net = compile(p, p.answer), tb = moveStrips(p, strips(p), map), pins = [], relays = {};
  const nodes = net.term.map(t => t.map(i => net.base[i]));
  net.parts.forEach(([d, k, x], n) => {
    if (k === "coil") {
      pins[n] = d === "EOCR" ? ["EOCR:6", "EOCR:12"] : MCS_.includes(d) ? [`${d}:6`, `${d}:12`] : d === "FLS" ? ["FLS:5", "FLS:6"]
        : LAMPS.includes(d) ? tb.dev[d] : [`${d}:2`, `${d}:7`];
    } else if (d === "EOCR") pins[n] = ["EOCR:10", k === "a" ? "EOCR:5" : "EOCR:4"];
    else if (d.startsWith("PB") || d.startsWith("LS")) pins[n] = tb.dev[d];
    else if (d === "SS") pins[n] = [tb.dev.SS[0], tb.dev.SS[x < 600 ? 2 : 1]];
    else if (MCS_.includes(d)) pins[n] = k === "a" ? [`${d}:4`, `${d}:10`] : [`${d}:5`, `${d}:11`];
    else (relays[d] ||= []).push({ n, kind: k, nodes: nodes[n] });
  });
  const errors = [], options = {};
  Object.entries(relays).forEach(([name, list]) => {
    const all = assignPoles(name, list), got = all[(choice[name] || 0) % (all.length || 1)];
    options[name] = { all, parts: list.map(c => c.n) };
    if (got) list.forEach((c, i) => { pins[c.n] = got[i]; }); else errors.push(`${name} 접점 수가 모자랍니다.`);
  });

  const byNode = new Map();
  const put = (node, pin) => (byNode.get(node) || byNode.set(node, new Set()).get(node)).add(pin);
  put(net.base[net.P], "F:2"); put(net.base[net.N], "F:4");
  net.parts.forEach((e, n) => { if (pins[n]) [0, 1].forEach(i => put(nodes[n][i], pins[n][i])); });

  const t5 = n => `TB5:${n}`, t6 = n => `TB6:${n}`;
  const main = [
    ["L1", t5(1), "MCCB:1"], ["L2", t5(2), "MCCB:2"], ["L3", t5(3), "MCCB:3"],
    p.ls ? ["PE", t5(4), t6(4), t6(8)] : ["PE", t5(4), t6(4), t6(8), t6(11), "FLS:1"],
    ["L1", "MCCB:4", "F:1", "EOCR:1"], ["L2", "MCCB:5", "EOCR:2"], ["L3", "MCCB:6", "F:3", "EOCR:3"],
    ...[1, 2, 3].map(n => [`L${n}`, `EOCR:${n + 6}`, `MC1:${n}`, `MC2:${n}`]),
    ...[1, 2, 3].map(n => [`L${n}`, `MC1:${n + 6}`, t6(n)]),
    ...[1, 2, 3].map(n => [`L${n}`, `MC2:${n + 6}`, t6(n + 4)]),
    ...(p.ls ? [] : [["CTRL", "FLS:7", t6(9)], ["CTRL", "FLS:8", t6(10)]])
  ];
  const ctrl = [...byNode].filter(([, set]) => set.size > 1).map(([node, set]) => ({ node, color: "CTRL", pins: [...set] }));
  const nets = [...main.map(([color, ...list]) => ({ color, pins: list })), ...ctrl];
  // 결선망마다 단자를 차례로 잇는다(단자당 2가닥 이내). 단자대는 제어판 안쪽 나사를 쓴다.
  const screw = id => id.startsWith("TB5") ? id + "b" : id.startsWith("TB6") ? id + "a" : id;
  const answer = nets.flatMap(n => n.pins.slice(1).map((id, i) => [screw(n.pins[i]), screw(id)]));
  const lsKind = Object.fromEntries(net.parts.filter(e => e[0].startsWith("LS")).map(e => [e[0], e[1]]));
  return { p, net, tb, pins, main, nets, answer, errors, options, lsKind };
}

/* 배선(wires: [단자, 단자])대로 전기가 흐르는 길을 만들고 코일 상태를 정한다. */
function panelNet(D, wires, s, i) {
  const up = new Map();
  const find = k => { while (up.has(k)) k = up.get(k); return k; };
  const join = (a, b) => { const x = find(a), y = find(b); if (x !== y) up.set(x, y); };
  wires.forEach(([a, b]) => join(pinKey(a), pinKey(b)));
  join("F:1", "F:2"); join("F:3", "F:4");
  if (i.power) [1, 2, 3].forEach(n => join(`MCCB:${n}`, `MCCB:${n + 3}`));
  [1, 2, 3].forEach(n => join(`EOCR:${n}`, `EOCR:${n + 6}`));
  join("EOCR:10", i.trip ? "EOCR:5" : "EOCR:4");
  MCS_.forEach(m => {
    if (s[m]) [1, 2, 3, 4].forEach(n => join(`${m}:${n}`, `${m}:${n + 6}`)); else join(`${m}:5`, `${m}:11`);
  });
  ["X1", "X2", "X3"].forEach(x => { join(`${x}:1`, s[x] ? `${x}:3` : `${x}:4`); join(`${x}:8`, s[x] ? `${x}:6` : `${x}:5`); });
  join("FR:8", s.FR && i.fr ? "FR:6" : "FR:5");
  if (s.T) join("T:1", "T:3");
  join("T:8", s.T && i.done ? "T:6" : "T:5");
  join("FLS:4", s.FLS && i.water ? "FLS:3" : "FLS:2");
  const { dev } = D.tb;
  // PB0은 b접점(평소 붙음), PB1·PB2는 a접점(누를 때 붙음)
  const pressed = i.pb.split("+");
  ["PB0", "PB1", "PB2"].forEach(b => { if (dev[b] && pressed.includes(b) !== (b === "PB0")) join(dev[b][0], dev[b][1]); });
  Object.entries(D.lsKind).forEach(([n, k]) => { if (i[n.toLowerCase()] !== (k === "b")) join(dev[n][0], dev[n][1]); });
  if (dev.SS && i.ss !== "OFF") join(dev.SS[0], dev.SS[i.ss === "M" ? 1 : 2]);
  return find;
}
const PANEL_KEYS = [...COILS, "M1", "M2"];
function panelSolve(D, wires, s, i) {
  const find = panelNet(D, wires, s, i);
  const phase = [1, 2, 3].map(n => find(`TB5:${n}`)), L1 = phase[0], L3 = phase[2];
  const rails = [...phase, find("TB5:4")];
  const short = i.power && new Set(rails).size < rails.length;
  const live = i.power && !short;
  const across = (a, b) => { const x = find(a), y = find(b); return live && ((x === L1 && y === L3) || (x === L3 && y === L1)); };
  const on = {
    EOCR: across("EOCR:6", "EOCR:12"), FLS: across("FLS:5", "FLS:6"),
    MC1: across("MC1:6", "MC1:12"), MC2: across("MC2:6", "MC2:12")
  };
  ["FR", "X1", "X2", "X3", "T"].forEach(k => { on[k] = across(`${k}:2`, `${k}:7`); });
  LAMPS.forEach(k => { on[k] = !!D.tb.dev[k] && across(D.tb.dev[k][0], D.tb.dev[k][1]); });
  [["M1", 0], ["M2", 4]].forEach(([m, from]) => { on[m] = live && [1, 2, 3].every(n => find(`TB6:${from + n}`) === phase[n - 1]); });
  return { on, short, find };
}
function panelSettle(D, wires, state, i) {
  let s = state;
  for (let n = 0; n < 20; n++) {
    const r = panelSolve(D, wires, s, i);
    if (r.short) return { s: {}, error: "단락(합선)" };
    if (PANEL_KEYS.every(k => !!r.on[k] === !!s[k])) return { s };
    s = r.on;
  }
  return { s, error: "발진(계전기가 계속 붙었다 떨어짐)" };
}

/* 이어진 상태: 덜 이어진 결선망, 다른 결선망이 섞인 전선 */
function linkState(D, wires) {
  const up = new Map();
  const find = k => { while (up.has(k)) k = up.get(k); return k; };
  wires.forEach(([a, b]) => { const x = find(pinKey(a)), y = find(pinKey(b)); if (x !== y) up.set(x, y); });
  let done = 0, total = 0;
  const missing = [], netOf = {};
  D.nets.forEach((n, idx) => {
    n.pins.forEach(id => { netOf[id] = idx; });
    const groups = new Map();
    n.pins.forEach(id => { const r = find(id); groups.set(r, [...(groups.get(r) || []), id]); });
    total += n.pins.length - 1; done += n.pins.length - groups.size;
    if (groups.size > 1) missing.push([...groups.values()].map(g => g.join("·")).join("  ↔  "));
  });
  const wrong = wires.filter(([a, b]) => { const x = pinKey(a), y = pinKey(b); return x !== y && (netOf[x] === undefined || netOf[x] !== netOf[y]); });
  return { done, total, missing, wrong, find, netOf };
}

/* 합격 = 주회로·접지·전극 배선이 정확하고, 모든 조작 순서에서 정답 배선과 똑같이 동작 */
function gradePanel(D, wires) {
  const { find } = linkState(D, wires);
  const ends = [...new Set(wires.flatMap(([a, b]) => [pinKey(a), pinKey(b)]))];
  const faults = [];
  D.main.forEach(([color, ...list]) => {
    const roots = new Set(list.map(find));
    if (roots.size > 1) faults.push(`덜 이어짐: ${list.join(" · ")}`);
    else { const extra = ends.filter(id => roots.has(find(id)) && !list.includes(id)); if (extra.length) faults.push(`${list.join("·")} 에 ${extra.join("·")} 이(가) 잘못 연결됨`); }
  });
  const run = w => (s, i) => panelSettle(D, w, s, i);
  const act = compare(run(D.answer), run(wires), PANEL_KEYS, D.p);
  return { ok: !faults.length && act.ok, faults, act };
}

if (typeof module !== "undefined") module.exports = { fixedTerm, design, panelSettle, linkState, gradePanel, PANEL_KEYS };
