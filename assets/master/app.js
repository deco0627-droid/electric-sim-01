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
  // SS1–SS2 사이는 컨트롤 박스 안 점퍼라 제어판 단자가 없다. 양쪽 단자가 결선되면 함께 칠한다.
  const wired = (id, node) => p.uf.same(key(id), key(NETS.find(n => n.node === node).pins.find(q => q !== id)));
  if (EXT.ss) [[T(EXT.ss[1]), "n1", 750], [T(EXT.ss[2]), "n2", 835]].forEach(([out, node, x]) => {
    if (wired(T(EXT.ss[0]), "T") && wired(out, node)) links.push(`<polyline class="hl ctrl" points="${x},160 ${x},220"/>`);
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
let testZoom = +localStorage.getItem("master_test_zoom") || 0;
const fitTest = () => board.style.setProperty("--fit", 1 + testZoom * .12);
const setZoom = z => {
  if (ptState.active) { // 시험 중에는 한 화면 크기를 기준으로 줄이거나 키운다
    testZoom = z === 0 ? 0 : Math.max(-4, Math.min(5, testZoom + z - zoom));
    localStorage.setItem("master_test_zoom", testZoom);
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
  const toggles = [["power", "전원"], ["SS1", "SS1"], ["SS2", "SS2"], ...(TASK === 3 ? ["LS1", "LS2"] : ["SS3", "SEN"]).map(n => [n, n]), ["trip", "EOCR 트립"]];
  bar.innerHTML = toggles.map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join("") +
    `<button type="button" data-p="PB1">PB1 기동</button><button type="button" data-p="PB0">PB0 정지</button>` +
    ["T1", "T2"].map(t => `<label>${t}<input type="number" min="1" max="30" value="${machine.set[t]}" data-set="${t}">초</label>`).join("");
  bar.addEventListener("click", e => {
    const t = e.target.closest("[data-t]");
    if (!t) return;
    machine.in[t.dataset.t] = !machine.in[t.dataset.t];
    refresh();
  });
  bar.addEventListener("change", e => { const t = e.target.dataset.set; if (t) { machine.set[t] = Math.max(1, +e.target.value || 3); refresh(); } });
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
  const timers = ["T1", "T2"].filter(t => m.on[t]).map(t => `${t} ${m.elapsed[t].toFixed(1)}/${m.set[t]}초`);
  const w = m.plc?.words, plc = m.plc?.bits.M0010 && TASK === 3 ? ` · PLC 2번: 숫자=${w.D0000 || 0}` : m.plc?.bits.M0010 && TASK === 1 ? " · PLC 2번" : m.plc?.bits.M0010 ? ` · PLC 2번: N=${w.D0000 || 0} M=${w.D0001 || 0}` : m.plc?.bits.M0000 ? " · PLC 1번" : "";
  return `${plc ? plc.slice(3) + " · " : ""}전동기: ${m.motorText()} · 여자: ${coils.join(" ") || "없음"}${timers.length ? " · " + timers.join(", ") : ""}`;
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
const turning = m => !!(m.out.run || m.out.reactor || m.out.brake);
function paintMotor(root, m, active) {
  const o = m.out, state = active && turning(m);
  // 전압이 걸린 쪽 동력선만 밝게
  $$(`${root} [data-feed]`).forEach(g => g.classList.toggle("on", active && !!({ run: o.run, tb2: o.run || o.reactor, tb3: o.run }[g.dataset.feed] ?? (o.reactor || o.brake))));
  $$(`${root} [data-dev="M"]`).forEach(g => {
    g.classList.toggle("live", state);
    g.dataset.speed = o.run ? "full" : o.reactor ? "low" : "brake";
    g.dataset.dir = o.dir || "fwd";
  });
  $$(`${root} [data-dev="L"]`).forEach(g => g.classList.toggle("live", active && !!(o.reactor || o.brake)));
  $$(`${root} .motor-state`).forEach(t => { t.textContent = active ? m.motorText() : "정지"; });
}
let zoomClosed = false;
let zoomPos = null; // 끌어서 옮긴 자리
try { zoomPos = JSON.parse(localStorage.getItem("master_zoom_pos")); } catch (e) {}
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
    if (grab && zoomPos) localStorage.setItem("master_zoom_pos", JSON.stringify(zoomPos));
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
  // 시뮬레이션은 램프가 오른쪽에 있으므로 창을 왼쪽에 둔다. 끌어서 옮기면 그 자리를 따른다.
  box.classList.toggle("left", m === simMachine && !zoomPos);
  // 왼쪽에 둘 때는 첫 램프(PL0)를 가리지 않는 너비까지만
  const lamp = box.classList.contains("left") && $$("#simseq [data-el]").find(g => LADDER[+g.dataset.el][0] === "PL0");
  box.style.width = lamp && innerWidth > 900 ? `${Math.max(300, Math.min(470, lamp.getBoundingClientRect().left - 18))}px` : "";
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
zoomSvg.innerHTML = ["TB5U", "TB5V"].map(id => strip(id, ...STRIP_AT[id]).art).join("") + drawMotorSet();
zoomSvg.setAttribute("viewBox", MOTOR_VIEW.join(" "));
$("#motorzoom button").onclick = () => { zoomClosed = true; updateMotorZoom(); };
// 안내에서 다음에 조작할 곳: 조작 버튼과 도면·기구
const barTargets = (bar, key) => $$(`#${bar} [data-t="${key}"], #${bar} [data-p="${key}"]`);
const panelGuide = makeGuide($("#panelguide"), panelMachine, refreshPanel, key => [...barTargets("testbar", key), ...$$(`#devices [data-dev="${key}"]`)],
  TASK === 2 ? { "시퀀스": GUIDE_STEPS, "PLC 1번": PLC_STEPS_1, "PLC 2번": PLC_STEPS_2 }
    : TASK === 3 ? { "시퀀스": GUIDE_STEPS, "PLC 1번": PLC3_STEPS_1, "PLC 2번": PLC3_STEPS_2 } : { "시퀀스": GUIDE_STEPS, "PLC 1번": PLC1_STEPS_1, "PLC 2번": PLC1_STEPS_2 });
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
  board.setAttribute("viewBox", ptState.active ? "0 -300 2000 2400" : "30 0 1940 1800");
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
  const L = on ? m.uf.find("TB4A:1") : null, N = on ? m.uf.find("TB4A:3") : null, L2 = on ? m.uf.find("TB4A:2") : null;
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
  if (dev === "PB1" || dev === "PB0") hold(g, dev, simMachine, refreshSim);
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

/* ── 내부회로도·동작사항 ── */
const OPS_3 = `<h3>Y-Δ 기동 (SS2 OFF)</h3>
  <p>PB1을 누르면 K1·K3·T1이 동작하고 PL0이 켜진 채 T1 시간 동안 대기합니다.<br>T1 뒤 K2·T2, MC1·MC3이 동작해 <b>Y결선</b>으로 기동합니다(PL1·PL3).<br>T2 뒤 MC3이 꺼지고 MC4가 동작해 <b>Δ결선</b>으로 운전합니다(PL1·PL4).</p>
  <h3>Δ 기동 (SS2 ON)</h3>
  <p>T1 뒤 바로 MC1·MC4가 동작해 Δ결선으로 기동합니다(PL1·PL4).</p>
  <h3>역방향 (SS1 ON)</h3>
  <p>위 동작에서 LS1→LS2, MC1→MC2, K3→K4, PL1→PL2로 바뀝니다.</p>
  <h3>정지 · 과부하</h3>
  <p><b>LS1 / LS2</b> — 해당 방향의 전동기가 정지합니다. K1·PL0은 남고, LS를 풀면 T1부터 다시 시작합니다.<br><b>PB0</b> — 모두 정지.<br><b>EOCR 트립</b> — 모두 정지하고 BZ가 동작합니다. 복귀하면 다시 운전할 수 있습니다.</p>`;
(function inner() {
  const t = (x, y, s, size = 13) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#111827">${s}</text>`;
  const line = d => `<path d="${d}" fill="none" stroke="#111827" stroke-width="2"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#111827" stroke-width="2"/>`;
  const column = (x, top, bottom, mid) => dot(x, 40) + dot(x, 170) + t(x, 26, top) + t(x, 196, bottom) + mid;
  const no = x => line(`M${x} 44 V85 M${x} 135 V166 M${x} 135 L${x + 14} 80`);
  const nc = x => line(`M${x} 44 V85 h14 M${x} 135 V166 M${x} 135 L${x + 14} 78`);
  const coil = x => line(`M${x} 44 V85 M${x} 135 V166`) + `<circle cx="${x}" cy="110" r="25" fill="#fff" stroke="#111827" stroke-width="2"/>` + t(x, 114, "전원", 11);
  const mc = `<svg viewBox="0 0 300 210">${[0, 1, 2].map(i => column(30 + i * 45, i + 1, i + 7, no(30 + i * 45) + line(`M${44 + i * 45} 80 a7 7 0 0 0 -4 13 Z`))).join("")}${column(165, 4, 10, no(165))}${column(210, 5, 11, nc(210))}${column(262, 6, 12, coil(262))}</svg>`;
  const eocr = `<svg viewBox="0 0 300 210">${[0, 1, 2].map(i => column(30 + i * 45, i + 1, i + 7, line(`M${30 + i * 45} 44 V166`))).join("")}<rect x="14" y="92" width="122" height="38" fill="#fff" stroke="#111827" stroke-width="2"/>${t(75, 117, "EOCR", 16)}${column(165, 4, 10, nc(165))}${column(210, 5, 11, no(210))}${line("M165 152 H210")}${column(262, 6, 12, coil(262))}</svg>`;
  const relay = `<svg viewBox="0 0 280 220">${[0, 1, 2, 3].map(i => { const x = 45 + i * 60; return dot(x, 40) + dot(x, 100) + dot(x, 165) + t(x - 14, 38, i + 1) + t(x - 14, 98, i + 5) + t(x - 14, 169, i + 9) + line(`M${x} 44 v14 h16 M${x} 96 v-8 M${x} 161 V120 M${x} 120 L${x + 12} 56`); }).join("")}${line("M45 200 H115 M165 200 H235")}<rect x="115" y="190" width="50" height="20" fill="#fff" stroke="#111827" stroke-width="2"/>${dot(45, 200)}${dot(235, 200)}${t(28, 204, 13)}${t(254, 204, 14)}</svg>`;
  // 타이머: 시험지의 결선도처럼 순시 a(1-3), 한시 b(8-5)·a(8-6), 전원(2-7)
  const ring = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#111827" stroke-width="2"/>`;
  const timerPins = [[1, 130, 162], [2, 87, 125], [3, 87, 65], [4, 130, 30], [5, 174, 30], [6, 217, 65], [7, 217, 125], [8, 174, 162]];
  const timer = `<svg viewBox="0 0 320 250"><circle cx="152" cy="95" r="92" fill="#fff" stroke="#111827" stroke-width="2"/>` +
    line("M71 65 H35 V104 M35 128 V200 H130 V178") + ring(35, 108) + ring(35, 124) + line("M47 104 V128") + // 순시 a
    line("M190 30 H258 M278 30 H300 V65 M233 65 H258 M278 65 H300 V200 H174 V178") + // 8 공통
    ring(262, 30) + ring(274, 30) + line("M256 36 H280 M264 36 l4 -7 l4 7") + // 한시 b
    ring(262, 65) + ring(274, 65) + line("M256 54 H280 M264 54 l4 -7 l4 7") + // 한시 a
    line("M87 141 V236 M217 141 V236 M87 228 H217 M95 223 l-8 5 l8 5 M209 223 l8 5 l-8 5") + t(152, 221, "AC 220V", 13) +
    timerPins.map(([n, x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#e2e8f0" stroke="#111827" stroke-width="2"/>${t(x, y + 5, n, 14)}`).join("") + "</svg>";
  const card = (name, art, note) => `<div class="card"><h3>${name}</h3>${art}<p>${note}</p></div>`;
  // 제어판 소켓에 꽂는 계전기 정면과 내부회로를 나란히
  const pair = (file, name, art) => `<div class="pair"><figure><img src="${file}" alt="${name} 정면"><figcaption>계전기 정면</figcaption></figure><figure>${art}<figcaption>내부 회로</figcaption></figure></div>`;
  $("#tab-inner").innerHTML = `<div class="cards">
    ${card("전자접촉기 MC1~MC4 (12P)", pair("assets/relays/mc.svg", "파워 릴레이", mc), "주접점 1-7 · 2-8 · 3-9<br>a접점 4-10, b접점 5-11, 코일 6-12")}
    ${card("EOCR (12P)", pair("assets/relays/eocr.svg", "EOCR", eocr), "b접점 4-10, a접점 5-11 (10·11은 내부 연결)<br>전원 6-12")}
    ${card("타이머 T1·T2 (8P)", pair("assets/relays/timer.svg", "타이머", timer), "전원 2-7, 순시 a접점 1-3<br>한시 a접점 8-6, 한시 b접점 8-5")}
    ${card("14핀 릴레이 K1~K4", pair("assets/master/relay14.jpg", "14핀 릴레이", relay), "공통 9~12, a접점 5~8, b접점 1~4<br>코일 13-14")}
    ${card("14핀 소켓", '<img src="assets/master/socket14.jpg" alt="14핀 소켓">', "위 8·7·6·5 / 4·3·2·1<br>아래 14·13 / 12·11·10·9")}
    ${card("PLC (XBC-DR32H)", '<img src="assets/master/plc.jpg" alt="PLC 단자">', PLC_IO ? "입력 P06~P0B, 출력 P20~P24. 배선은 ① 제어판의 PLC 결선도를 보세요." : "이 시퀀스에서는 전원(L·N)과 접지(PE)만 배선합니다.")}
  </div>`;
})();
$("#tab-ops").innerHTML = `<div class="doc"><h2>동작사항 요약</h2>
  <p><b>처음 상태</b> — EOCR 정상, ${TASK === 3 ? "LS1·LS2 OFF" : "SEN OFF, SS1~SS3 OFF"}</p>
${TASK === 3 ? OPS_3 : TASK === 1 ? `  <h3>리액터(저전압) 기동 — SS1</h3>
  <p>SS1 ON → K1 여자. PB1을 누르면 MC1·MC2·K4·T1이 동작하고 PL1·PL2가 켜집니다(리액터 기동).<br>T1 시간이 지나면 MC3·T2가 동작하고 PL3이 켜집니다(전전압).<br>T2 시간이 지나면 MC2와 PL2가 꺼져 리액터가 분리됩니다.</p>
  <h3>전전압 기동 — SS2</h3>
  <p>SS2 ON → K2 여자. PB1을 누르면 MC1·MC3·K4·T2가 동작하고 PL1·PL3이 켜집니다.</p>
  <h3>정지 · 감속 · 과부하</h3>
  <p><b>PB0</b> — 전동기 정지.<br><b>SS3</b> — 운전 중에 켜면 K3이 동작해 운전이 풀리고 MC4·PL4가 동작합니다(감속).<br><b>SEN</b> — 감속 중 리액터 과열을 감지하면 MC4·PL4가 멈추고, 해제하면 다시 감속합니다.<br><b>EOCR 트립</b> — 모두 정지하고 BZ와 PL0이 동작합니다. 복귀하면 다시 운전할 수 있습니다.</p>
` : `  <h3>리액터(저전압) 기동 — SS1</h3>
  <p>SS1 ON → K1 여자. PB1을 누르면 MC1·MC2·K4·T1이 동작하고 PL1·PL2가 켜집니다(리액터 기동).<br>T1 시간이 지나면 MC3이 동작하고 PL3이 켜집니다(전전압).</p>
  <h3>전전압 기동 — SS2</h3>
  <p>SS2 ON → K2 여자. PB1을 누르면 MC1·MC3·K4가 동작하고 PL1·PL3이 켜집니다.</p>
  <h3>정지 · 감속 · 과부하</h3>
  <p><b>PB0</b> — 전동기 정지.<br><b>SS3</b> — 운전 중에 켜면 K3이 동작해 운전이 풀리고 T2가 동작합니다. T2 시간이 지나면 MC4·PL4가 동작합니다(감속).<br><b>SEN</b> — 감속 중 리액터 과열을 감지하면 MC4·PL4가 멈추고, 해제하면 다시 감속합니다.<br><b>EOCR 트립</b> — 모두 정지하고 BZ와 PL0이 동작합니다. 복귀하면 다시 운전할 수 있습니다.</p>
`}
  <p>PB_A~C, PL_A~E, SS_A~C는 PLC에 연결하는 기구라 이 시퀀스 동작에는 들어가지 않습니다. PLC 결선은 ① 제어판의 <b>PLC 결선도</b>, 동작은 <b>⑤ PLC</b> 탭에서 확인하세요.</p></div>`;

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
    if (swapGroup(from) !== group) return say("예비·SS 단자대(TB4S)는 그 단자대 안에서만 맞바꿀 수 있습니다.");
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
  const count = dev => /^K/.test(dev) ? 14 : /^T\d/.test(dev) ? 8 : 12;
  // 계전기 안에서 실제로 접점·코일이 되는 핀 짝
  const real = (dev, kind) => {
    if (/^K/.test(dev)) return kind === "coil" ? [[14, 13]] : [1, 2, 3, 4].map(p => [p + 8, kind === "a" ? p + 4 : p]);
    if (/^MC/.test(dev)) return [kind === "coil" ? [6, 12] : kind === "a" ? [4, 10] : [5, 11]];
    if (dev === "EOCR") return [kind === "coil" ? [6, 12] : kind === "eb" ? [10, 4] : [10, 5]];
    return [kind === "coil" ? [2, 7] : kind === "ta" ? [8, 6] : [8, 5]];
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
    const names = kind === "eb" ? ["왼쪽", "오른쪽"] : ["위", "아래"];
    const what = { coil: "코일·램프", a: "a접점", b: "b접점", ea: "a접점", eb: "b접점", ta: "한시 a접점", tb: "한시 b접점" }[kind];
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

/* ── 과제 고르기 ── */
$("#tasksel").value = TASK;
$("#tasksel").onchange = e => {
  localStorage.setItem("master_task", e.target.value);
  location.href = location.pathname; // 주소의 ?no=는 지우고 다시 연다
};

/* ── 탭·시작 ── */
$$("nav [data-tab]").forEach(b => b.onclick = () => {
  $$("nav [data-tab]").forEach(x => x.classList.toggle("on", x === b));
  $$("body > section").forEach(s => s.hidden = s.id !== "tab-" + b.dataset.tab);
});
$("#refseq").innerHTML = diagramSvg("배선 참고 회로도");
/* 2번 과제: 참고 도면을 시퀀스 ↔ PLC 결선도로 바꿔 본다(처음에는 시퀀스) */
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
