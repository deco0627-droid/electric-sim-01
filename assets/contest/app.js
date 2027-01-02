/* 화면 동작: 배선·채점·동작시험·시뮬레이션 */
const $ = q => document.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const STORE = `${STORE_KEY}_wires_v1`;
let wires = [];          // [단자, 단자, 색]
let selected = null, erasing = false, color = "AUTO", zoom = 0;
const ptState = { active: false, bz: false };   // assets/buzzer.js가 읽는다

const panelMachine = new Machine(() => wires);
const simWires = answerWires();
const simMachine = new Machine(() => simWires);

/* ── 배선 ── */
const board = $("#board");
board.innerHTML = drawBoard() + '<g id="wires"></g><g id="devices"></g><g id="plugs"></g><g id="pins"></g>';
$("#devices").innerHTML = drawDevices();
$("#plugs").innerHTML = drawPlugs();
$("#pins").innerHTML = Object.entries(PINS).map(([id, p]) => `<g class="pin" data-pin="${id}"><circle cx="${p.x}" cy="${p.y}" r="${p.r}"/><title>${id.replace(/[ab]$/, "")}</title></g>`).join("");

const netOf = id => NET_OF[key(id)];
const autoColor = (a, b) => NETS[netOf(a)]?.color || NETS[netOf(b)]?.color || "CTRL";
const good = ([a, b]) => key(a) === key(b) || (netOf(a) !== undefined && netOf(a) === netOf(b));
const say = text => { $("#msg").textContent = text; };

function progress() {
  const uf = makeUF();
  wires.forEach(([a, b]) => uf.union(key(a), key(b)));
  uf.union("EOCR:10", "EOCR:10");
  let done = 0, total = 0;
  const missing = [];
  NETS.forEach(net => {
    const groups = new Map();
    net.pins.forEach(p => { const r = uf.find(p); groups.set(r, [...(groups.get(r) || []), p]); });
    total += net.pins.length - 1;
    done += net.pins.length - groups.size;
    if (groups.size > 1) missing.push([...groups.values()].map(g => g.join("·")).join("  ↔  "));
  });
  return { done, total, missing, wrong: wires.filter(w => !good(w)), uf };
}

function redraw() {
  $("#wires").innerHTML = wires.map(([a, b, c], i) => {
    const d = routeWire(a, b, i), col = c === "AUTO" || !c ? autoColor(a, b) : c;
    return `<path class="wire-edge" d="${d}"/><path class="wire ${col === "PE" ? "pe" : ""}" data-wire="${i}" d="${d}" stroke="${WIRE_COLORS[col]}"><title>${a} ↔ ${b}</title></path>`;
  }).join("");
  localStorage.setItem(STORE, JSON.stringify(wires));
  $("#count").textContent = `전선: ${wires.length}개`;
  const p = progress();
  $("#progress").textContent = `연결 ${p.done} / ${p.total}` + (p.done === p.total && !p.wrong.length ? " · 결선 완료 ✔" : "");
  paintLinks(p);
  if (PLC_IO) paintPlcWires(p.uf);
}

/* ── 참고 회로도 형광펜: 전선을 꽂을 때마다 이어진 구간을 칠한다(제어 파랑·주회로 빨강·틀린 연결 주황) ── */
let seqMap = null;
// 회로도의 선을 마디(점)와 구간으로 나눈다. 다른 선의 끝이 닿는 곳에서도 구간을 끊는다.
function buildSeqMap() {
  const segs = [];
  $$("#refseq path.dw").forEach(path => {
    let x = 0, y = 0;
    path.getAttribute("d").match(/[MHVL][^MHVL]*/g).forEach(cmd => {
      const n = cmd.slice(1).trim().split(/[ ,]+/).map(Number);
      const [nx, ny] = cmd[0] === "H" ? [n[0], y] : cmd[0] === "V" ? [x, n[0]] : n;
      if (cmd[0] !== "M") segs.push([x, y, nx, ny]);
      [x, y] = [nx, ny];
    });
  });
  const pins = diagramPins();
  const points = [...segs.flatMap(([a, b, c, d]) => [[a, b], [c, d]]), ...pins.map(p => [p[1], p[2]])];
  const adj = new Map(), name = p => p.join(",");
  const add = (p, q) => (adj.get(name(p)) || adj.set(name(p), []).get(name(p))).push(name(q));
  segs.forEach(([x1, y1, x2, y2]) => {
    const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy;
    if (!len) return;
    const on = points.map(([px, py]) => [((px - x1) * dx + (py - y1) * dy) / len, px, py])
      .filter(([t, px, py]) => t >= 0 && t <= 1 && Math.abs((px - x1) * dy - (py - y1) * dx) < 1)
      .sort((a, b) => a[0] - b[0]).map(q => [q[1], q[2]]);
    on.slice(1).forEach((q, i) => { if (name(q) !== name(on[i])) { add(on[i], q); add(q, on[i]); } });
  });
  const layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  $("#refseq svg").appendChild(layer);
  return { adj, pins, layer, texts: $$("#refseq .dp") };
}
function seqRoute(from, to) { // from에서 to까지 가장 짧은 길의 점 목록
  const prev = new Map([[from, null]]), queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur === to) { const path = []; for (let s = to; s; s = prev.get(s)) path.push(s); return path; }
    (seqMap.adj.get(cur) || []).forEach(n => { if (!prev.has(n)) { prev.set(n, cur); queue.push(n); } });
  }
  return null;
}
function paintLinks(p) {
  seqMap ||= buildSeqMap();
  const at = id => seqMap.pins.filter(q => key(q[0]) === key(id));
  const links = [], dots = [], lit = [];
  NETS.forEach(net => {
    const groups = new Map();
    net.pins.forEach(q => { const r = p.uf.find(key(q)); groups.set(r, new Set([...(groups.get(r) || []), key(q)])); });
    const cls = net.node ? "ctrl" : "main";
    groups.forEach(group => {
      if (group.size < 2) return;
      const spots = [...group].flatMap(at);
      spots.forEach(([id, x, y], i) => {
        dots.push(`<circle class="hl-pin ${cls}" cx="${x}" cy="${y}" r="7"/>`);
        lit.push([id, x, y, cls]);
        const route = i && seqRoute(`${spots[0][1]},${spots[0][2]}`, `${x},${y}`);
        if (route) links.push(`<polyline class="hl ${cls}" points="${route.join(" ")}"/>`);
      });
    });
  });
  const wrong = p.wrong.map(([a, b]) => {
    const u = at(a)[0], v = at(b)[0];
    return u && v ? `<polyline class="hl wrong" points="${u[1]},${u[2]} ${(u[1] + v[1]) / 2},${(u[2] + v[2]) / 2 - 45} ${v[1]},${v[2]}"/>` : "";
  });
  seqMap.layer.innerHTML = links.join("") + dots.join("") + wrong.join("");
  // 이어진 단자 번호는 크게
  seqMap.texts.forEach(t => { t.classList.remove("on", "main"); });
  lit.forEach(([id, x, y, cls]) => {
    const want = pinText(id), dist = t => Math.hypot(t.getAttribute("x") - x, t.getAttribute("y") - y);
    const text = seqMap.texts.filter(t => t.textContent === want && dist(t) < 50).sort((a, b) => dist(a) - dist(b))[0];
    text?.classList.add("on", ...(cls === "main" ? ["main"] : []));
  });
  if (p.wrong.length) $("#progress").textContent += ` · ⚠ 도면과 다른 전선 ${p.wrong.length}개(주황 점선)`;
}
function select(id) {
  selected = id;
  $$("#pins .pin").forEach(n => n.classList.toggle("sel", n.dataset.pin === id));
}
function onPin(id) {
  if (!selected) { select(id); say(`${id.replace(/[ab]$/, "")} 선택 — 연결할 단자를 누르세요.`); return; }
  if (selected === id) { select(null); say(""); return; }
  const count = p => wires.filter(w => w[0] === p || w[1] === p).length;
  if (wires.some(w => w.includes(id) && w.includes(selected))) say("이미 연결되어 있습니다.");
  else if (count(id) >= 2 || count(selected) >= 2) say("⚠ 한 단자에는 전선을 2가닥까지만 연결할 수 있습니다.");
  else { wires.push([selected, id, color]); say(`${selected} ↔ ${id} 연결`.replace(/(TB\w+:\d+)[ab]/g, "$1")); }
  select(null);
  redraw();
}
board.addEventListener("click", e => {
  if (ptState.active) return;
  const pin = e.target.closest("[data-pin]"), wire = e.target.closest("[data-wire]");
  if (pin) return onPin(pin.dataset.pin);
  if (wire && erasing) { wires.splice(+wire.dataset.wire, 1); redraw(); }
  else if (wire) say("전선을 지우려면 [✂ 선 삭제]를 켜고 누르세요.");
});

function modal(html, actions) {
  const box = $("#modal");
  box.firstElementChild.innerHTML = html + Object.keys(actions).map(k => `<button type="button" data-m="${k}">${k}</button>`).join("");
  box.hidden = false;
  box.onclick = e => {
    const k = e.target.closest("[data-m]")?.dataset.m;
    if (!k) return;
    box.hidden = true;
    actions[k]?.();
  };
}
$$("#tools [data-color]").forEach(b => b.onclick = () => {
  color = b.dataset.color;
  $$("#tools [data-color]").forEach(x => x.classList.toggle("on", x === b));
});
$("#erase").onclick = e => { erasing = !erasing; e.target.classList.toggle("on", erasing); select(null); say(erasing ? "지울 전선을 누르세요." : ""); };
$("#undo").onclick = () => { wires.pop(); redraw(); };
$("#clear").onclick = () => wires.length && modal("<p>배선을 모두 지울까요?</p>", { "지우기": () => { wires = []; redraw(); }, "취소": null });
$("#answer").onclick = () => modal("<p>정답 회로를 불러올까요?<br>지금 배선은 대체됩니다.</p>", { "불러오기": () => { wires = answerWires().map(([a, b]) => [a, b, "AUTO"]); redraw(); say(`정답 회로를 불러왔습니다 (${wires.length}가닥). [▶ 동작시험]을 눌러 보세요.`); }, "취소": null });
/* 주회로·접지(퓨즈 1차측까지)만 자동 연결 (assets/mainwire.js) */
$("#mainwire").onclick = e => {
  const strip = p => p.startsWith("TB4") ? p + "b" : p.startsWith("TB5") ? p + "a" : p;
  const list = MAIN_NETS.filter(([color]) => color !== "CTRL").flatMap(([, ...pins]) => pins.slice(1).map((p, i) => [strip(pins[i]), strip(p)]));
  mainWire.start(e.currentTarget, mainWire.pending(list, wires, key), ([a, b]) => { wires.push([a, b, "AUTO"]); redraw(); }, say);
};
$("#grade").onclick = () => {
  const p = progress(), list = a => a.length ? `<ul>${a.map(x => `<li>${x.replace(/(TB\w+:\d+)[ab]/g, "$1")}</li>`).join("")}</ul>` : "";
  modal(`<h2>채점 결과</h2><p>연결 ${p.done} / ${p.total}</p><p>❌ 덜 이어진 곳 ${p.missing.length}군데</p>${list(p.missing)}<p>⚠ 도면과 다른 전선 ${p.wrong.length}개</p>${list(p.wrong.map(([a, b]) => `${a} ↔ ${b}`))}`, { "닫기": null });
};
let testZoom = +localStorage.getItem("contest_test_zoom") || 0;
const fitTest = () => board.style.setProperty("--fit", 1 + testZoom * .12);
const setZoom = z => {
  if (ptState.active) { // 시험 중에는 한 화면 크기를 기준으로 줄이거나 키운다
    testZoom = z === 0 ? 0 : Math.max(-4, Math.min(5, testZoom + z - zoom));
    localStorage.setItem("contest_test_zoom", testZoom);
    return fitTest();
  }
  zoom = Math.max(0, Math.min(4, z));
  board.classList.toggle("zoomed", zoom > 0);
  board.style.width = zoom ? `${100 + zoom * 60}%` : "";
};
$("#zoomIn").onclick = () => setZoom(zoom + 1);
$("#zoomOut").onclick = () => setZoom(zoom - 1);
$("#zoomFit").onclick = () => setZoom(0);

/* ── 조작 버튼(동작시험·시뮬레이션 공용) ── */
function controls(bar, machine, refresh) {
  const names = PLC_INPUTS.map(([n]) => n), same = n => [n, n];
  const toggles = [["power", "전원"], ...names.filter(n => n.startsWith("SS")).map(same), ["trip", "EOCR 트립"]];
  bar.innerHTML = toggles.map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join("") +
    [["PB0", "PB0 정지"], ...["PB1", "PB2"].filter(n => n in machine.in).map(same), ...names.filter(n => n.startsWith("PB")).map(same)].map(([k, n]) => `<button type="button" data-p="${k}">${n}</button>`).join("") +
    [...TIMERS, ...FLICKERS].map(t => `<label>${t}<input type="number" min="1" max="30" value="${machine.set[t]}" data-set="${t}">초</label>`).join("");
  bar.addEventListener("click", e => {
    const t = e.target.closest("[data-t]");
    if (!t) return;
    machine.in[t.dataset.t] = !machine.in[t.dataset.t];
    refresh();
  });
  bar.addEventListener("change", e => { const t = e.target.dataset.set; if (t) { machine.set[t] = Math.max(1, +e.target.value || (FLICKERS.includes(t) ? 1 : 3)); refresh(); } });
  $$(`#${bar.id} [data-p]`).forEach(b => hold(b, b.dataset.p, machine, refresh));
}
// 누르고 있는 동안만 동작(키보드는 한 번 톡)
function hold(el, name, machine, refresh) {
  const set = v => { if (machine.in[name] !== v) { machine.in[name] = v; refresh(); } };
  el.addEventListener("pointerdown", e => { e.preventDefault(); set(true); });
  ["pointerup", "pointercancel", "blur"].forEach(t => addEventListener(t, () => set(false), true));
  el.addEventListener("click", e => { if (!e.detail) { set(true); set(false); } });
}
function paintBar(bar, machine) {
  bar.querySelectorAll("[data-t]").forEach(b => b.classList.toggle("on", machine.in[b.dataset.t]));
  bar.querySelectorAll("[data-p]").forEach(b => b.classList.toggle("on", machine.in[b.dataset.p]));
}
function stateText(m) {
  if (!m.in.power) return "전원을 투입하세요.";
  if (m.short) return "⚠ 합선(단락)! 배선을 확인하세요.";
  const coils = Object.keys(m.on).filter(k => m.on[k]);
  const timers = TIMERS.filter(t => m.on[t]).map(t => `${t} ${m.elapsed[t].toFixed(1)}/${m.set[t]}초`);
  const plc = m.plc ? ` · PLC: ${PLC_IO.output.filter(([n]) => m.out[n]).map(([n]) => n).join(" ") || "출력 없음"} (${PLC_PROGRAM.label()})` : "";
  return `전동기: ${m.motorText()} · 여자: ${coils.join(" ") || "없음"}${timers.length ? " · " + timers.join(", ") : ""}${plc}`;
}

/* ── 제어판 동작시험 ── */
function refreshPanel() {
  const m = panelMachine;
  if (ptState.active) m.settle();
  const o = m.out;
  ptState.bz = ptState.active && !!o.BZ;
  $$("#plugs .plug").forEach(g => {
    const n = g.dataset.plug;
    g.classList.toggle("live", ptState.active && (n === "EOCR" ? !!o.EOCR && !m.in.trip : !!m.on[n]));
    g.classList.toggle("trip", ptState.active && n === "EOCR" && m.in.trip);
  });
  $$("#devices .ext").forEach(g => {
    const n = g.dataset.dev;
    g.classList.toggle("live", ptState.active && (n in m.in ? m.in[n] : !!o[n]));
  });
  paintMotor("#devices", m, ptState.active);
  $("#plc-pwr").classList.toggle("live", ptState.active && !!o.PLC);
  paintBar($("#testbar"), m);
  paintPipes();
  if (ptState.active) { say(stateText(m)); panelGuide.update(); }
}
controls($("#testbar"), panelMachine, refreshPanel);
/* ── 전동기·리액터: 동력선 점등, 팬 회전, 동작 중 확대 창 ── */
const turning = m => !!(m.out.M1 || m.out.M2);
function paintMotor(root, m, active) {
  const o = m.out;
  $$(`${root} [data-feed]`).forEach(g => g.classList.toggle("on", active && !!(g.dataset.feed === "src" ? m.in.power : o[g.dataset.feed.toUpperCase()])));
  ["M1", "M2"].forEach(name => $$(`${root} [data-dev="${name}"]`).forEach(g => {
    g.classList.toggle("live", active && !!o[name]);
    g.dataset.speed = "full";
    g.dataset.dir = "fwd";
    g.querySelector(".motor-state").textContent = active && o[name] ? "운전" : "정지";
  }));
}
let zoomClosed = false;
let zoomPos = null; // 끌어서 옮긴 자리
try { zoomPos = JSON.parse(localStorage.getItem("contest_zoom_pos")); } catch (e) {}
function placeZoom() {
  const box = $("#motorzoom");
  if (!zoomPos || box.hidden) return;
  // 화면 밖으로 나가지 않게: 머리줄은 항상 잡을 수 있어야 한다
  const x = Math.max(0, Math.min(zoomPos[0], innerWidth - box.offsetWidth)), y = Math.max(0, Math.min(zoomPos[1], innerHeight - box.offsetHeight));
  Object.assign(box.style, { left: x + "px", top: y + "px", right: "auto", bottom: "auto" });
}
(function dragZoom() {
  const box = $("#motorzoom"), head = box; // 창 어디를 잡아도 옮길 수 있다
  let grab = null;
  head.addEventListener("pointerdown", e => {
    if (e.target.closest("button")) return;
    e.preventDefault();
    const r = box.getBoundingClientRect();
    grab = [e.clientX - r.left, e.clientY - r.top];
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener("pointermove", e => {
    if (!grab) return;
    zoomPos = [e.clientX - grab[0], e.clientY - grab[1]];
    box.classList.remove("left");
    box.style.width = "";
    placeZoom();
  });
  ["pointerup", "pointercancel"].forEach(t => head.addEventListener(t, () => {
    if (grab && zoomPos) localStorage.setItem("contest_zoom_pos", JSON.stringify(zoomPos));
    grab = null;
  }));
})();
function updateMotorZoom() {
  const box = $("#motorzoom");
  const m = !$("#tab-sim").hidden ? simMachine : !$("#tab-panel").hidden && ptState.active ? panelMachine : null;
  const on = !!m && turning(m);
  if (!on) zoomClosed = false;
  box.hidden = !on || zoomClosed;
  if (box.hidden) return;
  // 시뮬레이션은 회로도 아래 빈자리에 맞춰 램프를 가리지 않는다. 끌어서 옮기면 그 자리를 따른다.
  box.style.width = box.style.left = "";
  if (!zoomPos && m === simMachine && innerWidth > 900) {
    const room = innerHeight - $("#simseq").getBoundingClientRect().bottom - 60;
    box.style.width = `${Math.round(Math.max(240, Math.min(470, room * MOTOR_VIEW[2] / MOTOR_VIEW[3])))}px`;
    box.style.left = "10px";
    box.style.right = "auto";
  } else
  if (!zoomPos) box.style.right = "";
  // 동작시험: 제어판과 안내 사이 빈자리에 맞춘다. 자리가 좁으면 안내 칸 위에 띄워 기구를 가리지 않는다.
  if (!zoomPos && m === panelMachine && innerWidth > 900 && innerWidth > innerHeight) {
    const guide = $("#tab-panel aside").getBoundingClientRect(), free = guide.left - board.getBoundingClientRect().right - 16;
    box.style.width = `${Math.round(Math.min(470, free >= 260 ? free : guide.width))}px`;
    if (free >= 260) box.style.right = `${Math.round(document.documentElement.clientWidth - guide.left + 8)}px`;
  }
  placeZoom();
  paintMotor("#motorzoom", m, true);
  box.querySelector("span").textContent = m.motorText();
}
const zoomSvg = $("#motorzoom svg");
zoomSvg.innerHTML = strip("TB5", ...STRIP_AT.TB5).art + drawMotorSet();
zoomSvg.setAttribute("viewBox", MOTOR_VIEW.join(" "));
$("#motorzoom button").onclick = () => { zoomClosed = true; updateMotorZoom(); };
// 안내에서 다음에 조작할 곳: 조작 버튼과 도면·기구
const barTargets = (bar, key) => $$(`#${bar} [data-t="${key}"], #${bar} [data-p="${key}"]`);
const panelGuide = makeGuide($("#panelguide"), panelMachine, refreshPanel, key => [...barTargets("testbar", key), ...$$(`#devices [data-dev="${key}"]`)],
  { "시퀀스": GUIDE_STEPS, "PLC 과제1": PLC_STEPS_1, "PLC 과제2": PLC_STEPS_2 });
$$("#devices .ext").forEach(g => {
  const n = g.dataset.dev;
  if (/^PB/.test(n)) hold(g, n, panelMachine, refreshPanel);
  else if (n in panelMachine.in) g.addEventListener("click", () => { panelMachine.in[n] = !panelMachine.in[n]; refreshPanel(); });
});
$("#test").onclick = e => {
  ptState.active = !ptState.active;
  select(null);
  document.body.classList.toggle("testing", ptState.active);
  e.target.textContent = ptState.active ? "■ 시험 끝내기" : "▶ 동작시험";
  e.target.classList.toggle("on", ptState.active);
  Object.keys(panelMachine.in).forEach(k => panelMachine.in[k] = false);
  panelMachine.reset();
  panelGuide.restart();
  board.setAttribute("viewBox", ptState.active ? "0 -300 2000 2740" : "30 0 1940 1800");
  // 배선할 때의 확대는 풀고, 시험에서 고른 크기를 쓴다
  zoom = 0;
  board.classList.remove("zoomed");
  board.style.width = "";
  fitTest();
  refreshPanel();
  if (!ptState.active) say("");
};

/* ── 배관도 ── */
$("#tab-pipe").innerHTML = `<div class="sheet">${pipeDiagram()}<p class="state">동작시험이나 시뮬레이션 중이면 램프·스위치 상태가 이 도면에도 나타납니다.</p></div>`;
function paintPipes() {
  const m = ptState.active ? panelMachine : simMachine;
  $$("#tab-pipe [data-pd]").forEach(g => {
    const n = g.dataset.pd;
    g.classList.toggle("live", n in m.in ? !!m.in[n] : !!m.out[n]);
  });
}

/* ── 시뮬레이션 ── */
$("#simseq").innerHTML = diagramSvg("동작 시뮬레이션 회로도");
function paintDiagram() {
  const m = simMachine, root = $("#simseq");
  const on = m.in.power && !m.short;
  const L = on ? m.uf.find(pwr(0)) : null, N = on ? m.uf.find(pwr(2)) : null, L2 = on ? m.uf.find(pwr(1)) : null;
  const nodeColor = node => {
    const net = NETS.find(x => x.node === node);
    let pin = net?.pins[0];
    if (!pin) { // 컨트롤 박스 안 점퍼 노드
      if (node === "j1") return m.in.SS1 ? nodeColor("T") : "";
      if (node === "j2") return !m.in.SS1 ? nodeColor("T") : "";
      const el = LADDER.find(x => (x[4] === node && x[2]) || (x[5] === node && x[3]));
      pin = el && (el[4] === node ? el[2] : el[3]);
    }
    if (!pin) return "";
    const r = m.uf.find(key(pin));
    return r === L ? "hot" : r === N ? "cold" : "";
  };
  root.querySelectorAll("[data-node]").forEach(n => {
    const c = nodeColor(n.dataset.node);
    n.classList.toggle("hot", c === "hot"); n.classList.toggle("cold", c === "cold");
  });
  root.querySelectorAll("[data-pin]").forEach(n => {
    const r = on ? m.uf.find(key(n.dataset.pin)) : null;
    n.classList.toggle("hot", on && !n.classList.contains("pe") && (r === L || r === N || r === L2));
  });
  root.querySelectorAll("[data-main]").forEach(g => g.classList.toggle("closed", !!m.on[g.dataset.main]));
  root.querySelectorAll("[data-el]").forEach(g => {
    const [dev, kind] = LADDER[+g.dataset.el];
    let closed = false;
    if (kind === "coil") {
      g.classList.toggle("live", !!(m.on[dev] || m.out[dev]));
      return;
    }
    if (dev === "EOCR") closed = kind === "eb" ? !m.in.trip : m.in.trip;
    else if (dev in m.in) closed = kind === "a" ? m.in[dev] : !m.in[dev];
    else if (kind === "fa") closed = m.blink(dev);
    else if (kind === "ta") closed = !!m.on[dev] && m.elapsed[dev] >= m.set[dev];
    else if (kind === "tb") closed = !(m.on[dev] && m.elapsed[dev] >= m.set[dev]);
    else closed = kind === "a" ? !!m.on[dev] : !m.on[dev];
    g.classList.toggle("closed", closed);
    g.classList.toggle("tap", dev in m.in || dev === "EOCR");
  });
}
function refreshSim() {
  simMachine.settle();
  paintDiagram();
  paintBar($("#simbar"), simMachine);
  paintPipes();
  $("#simstate").textContent = stateText(simMachine);
  simGuide.update();
}
controls($("#simbar"), simMachine, refreshSim);
// 시뮬레이션(과 그 상태를 보여 주는 배관도)에서 BZ가 동작하면 assets/buzzer.js가 소리를 낸다.
window.simBuzzing = () => !!simMachine.out.BZ && !($("#tab-sim").hidden && $("#tab-pipe").hidden);
const simGuide = makeGuide($("#simguide"), simMachine, refreshSim, key => [...barTargets("simbar", key),
  ...$$("#simseq [data-el]").filter(g => { const [dev, kind] = LADDER[+g.dataset.el]; return kind !== "coil" && dev === (key === "trip" ? "EOCR" : key); })]);
$$("#simseq [data-el]").forEach(g => {
  const dev = LADDER[+g.dataset.el][0];
  if (/^PB/.test(dev)) hold(g, dev, simMachine, refreshSim);
  else if (dev === "EOCR" && LADDER[+g.dataset.el][1] !== "coil") g.addEventListener("click", () => { simMachine.in.trip = !simMachine.in.trip; refreshSim(); });
  else if (dev in simMachine.in) g.addEventListener("click", () => { simMachine.in[dev] = !simMachine.in[dev]; refreshSim(); });
});
setInterval(() => {
  if (ptState.active && panelMachine.tick(0.1)) refreshPanel();
  if (simMachine.tick(0.1)) refreshSim();
  simGuide.update();
  if (ptState.active) panelGuide.update();
  updateMotorZoom();
}, 100);

/* ── 시퀀스 핀 번호 수정: 기호를 누르고 번호를 고르면 정답배선·채점·시뮬레이션까지 함께 바뀐다 ── */
(function pinEditor() {
  const ref = $("#refseq"), bar = $("#pinbar");
  bar.innerHTML = `<button type="button" id="pinedit">✏ 핀 번호 수정</button><button type="button" id="pinreset">↺ 원래 번호</button><p hidden>번호를 고칠 기호를 누르세요.</p>`;
  const ids = SWAP_STRIPS.flatMap(s => TB_STRIPS[s].labels.map((_, i) => `${s}:${i + 1}`));
  const save = (data, message = "핀 번호를 바꿨습니다. 정답배선·채점·시뮬레이션에도 반영됩니다.") => {
    localStorage.setItem(PIN_STORE, JSON.stringify(data));
    const mv = applyPinEdit(data);
    wires = wires.map(([a, b, c]) => [mv(a), mv(b), c]);
    simWires.splice(0, simWires.length, ...answerWires());
    DEVICES.forEach(device => { device[4] = device[4].map(mv); });
    repaintPins();
    say(message);
  };
  // 번호가 적힌 곳만 다시 그린다: 단자대 이름표, 외부 기구 전선, 회로도 번호, PLC 결선도
  const repaintPins = () => {
    $$("#board [data-strip]").forEach(g => { g.outerHTML = strip(g.dataset.strip, ...STRIP_AT[g.dataset.strip]).art; });
    DEVICES.forEach(([name, , x, y, poles]) => {
      $$(`#devices [data-dev="${name}"] path.lead`).forEach((path, i) => path.setAttribute("d", deviceCable(x, y, poles[i], i, poles.length)));
    });
    $$("#refseq [data-el], #simseq [data-el]").forEach(g => {
      const [, , p1, p2] = LADDER[+g.dataset.el];
      g.querySelectorAll(".dp").forEach((text, c) => { text.textContent = pinText([p1, p2][c]); });
    });
    if (seqMap) seqMap.pins = diagramPins();
    if (PLC_IO) $("#refplc").innerHTML = plcDiagram();
    redraw();
    refreshSim();
  };
  // 지금 x 칸과 y 칸에 있는 것을 맞바꾼다(map = 원래 칸 → 지금 칸).
  const swapInto = (map, x, y) => {
    const holder = now => ids.find(d => (map[d] || d) === now);
    const a = holder(x), b = holder(y);
    map[a] = y; map[b] = x;
  };
  /* 단자 이름 수정: 지금 단자대에 놓인 순서대로 보여 주고, 원래 칸 이름으로 저장한다. */
  const attr = text => String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  $("#tbnames").onclick = () => {
    const slots = OLD_LABELS.flatMap(([s, labels]) => labels.map((label, i) => ({ orig: `${s}:${i + 1}`, label })));
    const rows = OLD_LABELS.map(([s, labels]) => `<fieldset><legend>${TB_STRIPS[s].name}</legend>${labels.map((_, i) => {
      const { orig, label } = slots.find(x => T(x.orig) === `${s}:${i + 1}`);
      return `<label>${i + 1}<input maxlength="8" data-orig="${orig}" data-default="${attr(label)}" placeholder="${attr(label)}" value="${attr(TB_NAMES[orig] ?? label)}"></label>`;
    }).join("")}</fieldset>`).join("");
    const apply = next => {
      Object.keys(TB_NAMES).forEach(k => delete TB_NAMES[k]);
      Object.assign(TB_NAMES, next);
      localStorage.setItem(NAME_STORE, JSON.stringify(TB_NAMES));
      placeLabels();
      $$("[data-strip]").forEach(g => { g.outerHTML = strip(g.dataset.strip, ...STRIP_AT[g.dataset.strip]).art; });
    };
    modal(`<div class="tbnames"><h2>단자 이름 수정</h2><p>칸마다 원하는 이름을 적으세요. 이름은 화면 표시만 바뀌고 배선·채점은 그대로입니다.</p>${rows}</div>`, {
      "저장": () => {
        const next = {};
        $$("#modal [data-orig]").forEach(el => { if (el.value.trim() !== el.dataset.default) next[el.dataset.orig] = el.value.trim(); });
        apply(next);
        say("단자 이름을 저장했습니다.");
      },
      "처음 이름으로": () => { apply({}); say("단자 이름을 처음 값으로 되돌렸습니다."); },
      "취소": null
    });
  };
  /* 제어판에서 단자 두 곳을 눌러 맞바꾼다. */
  let first = null;
  const swapButton = $("#swap");
  const setSwap = on => {
    swapButton.classList.toggle("on", on);
    first = null;
    select(null);
    if (on) { erasing = false; $("#erase").classList.remove("on"); }
  };
  swapButton.onclick = () => { const on = !swapButton.classList.contains("on"); setSwap(on); say(on ? "맞바꿀 단자 두 곳을 차례로 누르세요." : ""); };
  $("#erase").addEventListener("click", () => setSwap(false));
  $("#swapreset").onclick = () => modal("<p>단자 자리를 처음 값으로 되돌릴까요?</p>", { "되돌리기": () => save({ el: { ...PIN_EDIT.el }, tb: {} }), "취소": null });
  board.addEventListener("click", e => { // 자리 바꾸기 중에는 단자를 눌러도 전선을 잇지 않는다
    const pin = swapButton.classList.contains("on") && !ptState.active && e.target.closest("[data-pin]");
    if (!pin) return;
    e.stopImmediatePropagation();
    const id = key(pin.dataset.pin), group = swapGroup(id);
    if (!group) return say(/^TB/.test(id) ? "전원·전동기 단자는 주회로에 고정되어 자리를 바꿀 수 없습니다." : "단자대의 단자를 누르세요.");
    if (!first) { first = id; select(pin.dataset.pin); return say(`${pinText(id)} 선택 — 맞바꿀 단자를 누르세요.`); }
    const from = first;
    first = null;
    select(null);
    if (from === id) return say("");
    if (swapGroup(from) !== group) return;
    const tb = { ...PIN_EDIT.tb };
    swapInto(tb, from, id);
    save({ el: { ...PIN_EDIT.el }, tb }, `${pinText(from)} ↔ ${pinText(id)} 단자를 맞바꿨습니다. 전선과 회로도 번호도 함께 옮겼습니다.`);
  }, true);
  $("#pinedit").onclick = e => {
    const on = ref.classList.toggle("editing");
    e.target.classList.toggle("on", on);
    bar.querySelector("p").hidden = !on;
  };
  $("#pinreset").onclick = () => modal("<p>핀 번호를 처음 값으로 되돌릴까요?</p>", { "되돌리기": () => save({}), "취소": null });
  const count = dev => is8(dev) ? 8 : 12;
  // 계전기 안에서 실제로 접점·코일이 되는 핀 짝
  const real = (dev, kind) => {
    if (/^X/.test(dev)) return kind === "coil" ? [[2, 7]] : kind === "a" ? [[1, 3], [8, 6]] : [[1, 4], [8, 5]];
    if (/^MC/.test(dev)) return [kind === "coil" ? [6, 12] : kind === "a" ? [4, 10] : [5, 11]];
    if (dev === "EOCR") return [kind === "coil" ? [6, 12] : kind === "eb" ? [10, 4] : [10, 5]];
    return [kind === "coil" ? [2, 7] : kind === "ta" || kind === "fa" ? [8, 6] : [8, 5]];
  };
  // 같은 핀이 회로의 서로 다른 두 곳에 쓰이면 정답배선이 합선된다
  const clash = (index, pins) => pins.filter(pin => {
    if (MAIN_NETS.some(n => n.slice(1).some(q => key(q) === key(pin)))) return true;
    const mine = LADDER[index][pins.indexOf(pin) + 4];
    return LADDER.some((e, i) => i !== index && [2, 3].some(c => e[c] && key(e[c]) === key(pin) && e[c + 2] !== mine));
  });
  ref.addEventListener("click", ev => {
    const g = ref.classList.contains("editing") && ev.target.closest("[data-el]");
    if (!g) return;
    const index = +g.dataset.el, [dev, kind, p1, p2] = LADDER[index], pins = [p1, p2];
    const terminal = pins.some(p => p?.startsWith("TB"));
    const names = kind === "eb" || kind === "hb" ? ["왼쪽", "오른쪽"] : ["위", "아래"];
    const what = { coil: "코일·램프", a: "a접점", b: "b접점", hb: "b접점", ea: "a접점", eb: "b접점", ta: "한시 a접점", fa: "플리커 a접점", tb: "한시 b접점" }[kind];
    const options = pin => {
      const [head, now] = pin.split(":");
      const n = terminal ? TB_STRIPS[head].labels.length : count(dev);
      return Array.from({ length: n }, (_, i) => `<option value="${head}:${i + 1}"${+now === i + 1 ? " selected" : ""}>${terminal ? `${pinText(`${head}:${i + 1}`)} ${TB_STRIPS[head].labels[i]}` : `${i + 1}번`}</option>`).join("");
    };
    const rows = pins.map((p, c) => p ? `<label class="pinsel">${names[c]} 번호 <select data-c="${c}">${options(p)}</select></label>` : "").join("");
    modal(`<h2>${dev} ${what}</h2>${rows}<p class="pinwarn"></p>${terminal ? "<p>단자대 번호는 서로 맞바뀝니다. 외부 기구 결선도 함께 옮겨집니다.</p>" : ""}`, {
      "적용": () => {
        const next = pins.map((p, c) => p && $(`#modal [data-c="${c}"]`).value);
        const data = { el: { ...PIN_EDIT.el }, tb: { ...PIN_EDIT.tb } };
        if (!terminal) data.el[index] = next;
        else next.forEach((want, c) => {
          if (!want) return;
          const from = pins[c] && (c && next[0] === pins[1] ? pins[0] : pins[c]);
          if (want === from) return;
          swapInto(data.tb, from, want);
        });
        save(data);
      },
      "취소": null
    });
    const check = () => {
      const box = $("#modal .pinwarn");
      if (terminal) { box.textContent = $$("#modal select").length === 2 && $$("#modal select")[0].value === $$("#modal select")[1].value ? "⚠ 위·아래 번호가 같습니다." : ""; return; }
      const next = $$("#modal select").map(s => s.value), nums = next.map(v => +v.split(":")[1]);
      const ok = real(dev, kind).some(([x, y]) => (x === nums[0] && y === nums[1]) || (x === nums[1] && y === nums[0]));
      const used = clash(index, next).map(v => v.split(":")[1]);
      box.innerHTML = [ok ? "" : `⚠ 실제 ${what} 짝이 아니라서 동작하지 않습니다. 맞는 짝: ${real(dev, kind).map(q => q.join("-")).join(", ")}`,
        used.length ? `⚠ ${used.join(", ")}번은 다른 곳에서도 쓰고 있습니다.` : ""].filter(Boolean).join("<br>");
    };
    $$("#modal select").forEach(s => s.onchange = check);
    check();
  });
})();

/* ── 연도 선택 ── */
$("#yearsel").innerHTML = Object.entries(YEARS).map(([y, name]) => `<option value="${y}"${y === YEAR ? " selected" : ""}>${name}</option>`).join("");
$("#yearsel").onchange = e => {
  try { localStorage.setItem("contest_year", e.target.value); } catch (err) {}
  location.search = "?y=" + e.target.value;
};
try { localStorage.setItem("contest_year", YEAR); } catch (e) {}

/* ── 탭·시작 ── */
$$("nav [data-tab]").forEach(b => b.onclick = () => {
  $$("nav [data-tab]").forEach(x => x.classList.toggle("on", x === b));
  $$("body > section").forEach(s => s.hidden = s.id !== "tab-" + b.dataset.tab);
});
$("#refseq").innerHTML = diagramSvg("배선 참고 회로도");
/* 참고 도면을 시퀀스 ↔ PLC 결선도로 바꿔 본다(처음에는 시퀀스) */
if (PLC_IO) {
  $("#refbar").hidden = false;
  $("#refplc").innerHTML = plcDiagram();
  $$("#refbar [data-ref]").forEach(b => b.onclick = () => {
    $$("#refbar [data-ref]").forEach(x => x.classList.toggle("on", x === b));
    const plc = b.dataset.ref === "refplc";
    $("#refplc").hidden = !plc;
    $("#refseq").hidden = $("#pinbar").hidden = plc;
  });
}
try { wires = (JSON.parse(localStorage.getItem(STORE)) || []).filter(([a, b]) => PINS[a] && PINS[b]); } catch (e) { wires = []; }
redraw();
refreshSim();
if (wires.length) modal("<h2>이전에 하던 배선이 있습니다</h2>", { "▶ 이어서 하기": null, "🆕 새로 시작": () => { wires = []; redraw(); } });
