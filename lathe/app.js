(function () {
  const { RPMS, FEEDS, PITCHES, MATS, TOOLS, TAILS, PPE, bestRpm, r3 } = LATHE, { TASKS, LEVELS, grade, plan, dims, custom, sized, createDemo } = LTASK, $ = id => document.getElementById(id), f3 = v => v.toFixed(3);
  let m, t = TASKS[0], tol = LEVELS[1].tol, steps = [], at = 0, demo, all = false, view = null, inc = 0.1, ctx, mine = null, painted = 0, said = -1;
  const opt = (v, n) => `<option value="${v}">${n}</option>`;
  $("level").innerHTML = LEVELS.map(l => opt(l.tol, l.name)).join(""); $("level").value = tol;
  $("rpm").innerHTML = RPMS.map(v => opt(v, v + " rpm")).join("");
  $("feed").innerHTML = $("feed2").innerHTML = FEEDS.map(v => opt(v, v + " mm/rev")).join("") + PITCHES.map(v => opt("P" + v, "나사 피치 " + v)).join("");
  $("tailTool").innerHTML = opt("", "없음") + Object.entries(TAILS).map(([k, v]) => opt(k, v.name)).join("");
  $("tools").innerHTML = Object.entries(TOOLS).map(([k, v]) => `<button data-tool="${k}">${v.name}</button>`).join("");
  $("sMat").innerHTML = $("mineMat").innerHTML = Object.entries(MATS).map(([k, v]) => opt(k, v.name)).join("");
  $("mineRows").innerHTML = "<tr><th>단</th><th>지름 φ</th><th>길이</th></tr>" + [1, 2, 3, 4].map(i => `<tr><td>${i}</td><td><input type="number" step="0.001" aria-label="${i}단 지름" value="${["30", "42", "", ""][i - 1]}"></td><td><input type="number" step="0.001" aria-label="${i}단 길이" value="${["25", "30", "", ""][i - 1]}"></td></tr>`).join("");
  const taskList = () => { $("task").innerHTML = [...TASKS, ...(mine ? [mine] : [])].map(v => opt(v.id, `[${v.level}] ${v.name}`)).join(""); $("task").value = t.id; };

  /* ── 선생님 말과 소리 ── */
  // 굵은 남자 목소리. 한국어 남자 목소리(Edge의 인준·현수 등)를 먼저 찾고, 없으면 있는 목소리를 가장 낮게 읽는다
  const MALE = /injoon|hyunsu|bongjin|gookmin|minsu|인준|현수|봉진|국민|민수|남성|남자|\bmale\b/i;
  function pickVoice() { const ko = window.speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)), man = ko.filter(v => MALE.test(v.name)); return { voice: man.find(v => /injoon|인준/i.test(v.name)) || man[0] || ko.find(v => v.localService) || ko[0], man: man.length > 0 }; }
  let waiting = null; window.speechSynthesis?.addEventListener?.("voiceschanged", () => { if (waiting) { const w = waiting; waiting = null; speak(w); } });
  function speak(text) {
    if (!$("voice").checked || !window.speechSynthesis) return;
    if (!speechSynthesis.getVoices().length) { waiting = text; return; }          // 목소리 목록은 조금 늦게 온다
    speechSynthesis.cancel(); const { voice, man } = pickVoice(), u = new SpeechSynthesisUtterance(text);
    u.lang = "ko-KR"; if (voice) u.voice = voice; u.pitch = man ? 0.6 : 0.1; u.rate = man ? 0.95 : 0.92; speechSynthesis.speak(u);
    $("voice").parentNode.title = man ? "목소리: " + voice.name : "이 브라우저에는 한국어 남자 목소리가 없어 낮은 음으로 읽습니다. 인터넷에 연결된 Microsoft Edge에서 열면 남자 목소리로 나옵니다.";
  }
  let sayEnd; function teach(kind, text) { view?.teacher.say(text, kind); speak(text); const e = $("say"); e.hidden = false; e.className = kind; e.innerHTML = `<b>윤부장</b> ${text}`; clearTimeout(sayEnd); sayEnd = setTimeout(() => { e.hidden = true; }, 5000 + text.length * 100); }
  let au = null;
  function audio() {
    const on = $("sound").checked; if (on && !au) { const c = new AudioContext(), hum = c.createOscillator(), g1 = c.createGain(), b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const n = c.createBufferSource(), f = c.createBiquadFilter(), g2 = c.createGain(), lp = c.createBiquadFilter(); n.buffer = b; n.loop = true; f.type = "bandpass"; f.frequency.value = 2600; hum.type = "sawtooth"; lp.frequency.value = 260; hum.connect(lp).connect(g1).connect(c.destination); n.connect(f).connect(g2).connect(c.destination); g1.gain.value = g2.gain.value = 0; hum.start(); n.start(); au = { c, hum, g1, g2, f }; }
    if (!au) return; const s = au.c.currentTime; au.hum.frequency.setTargetAtTime(30 + m.rpm / 12, s, 0.1); au.g1.gain.setTargetAtTime(on && m.running ? 0.05 : 0, s, 0.1); au.g2.gain.setTargetAtTime(on && m.cut && m.running ? Math.min(0.09, 0.02 + m.cut.ap * 0.02) : 0, s, 0.05);
  }

  /* ── 시작 ── */
  const size0 = () => { const b = [...TASKS, mine].find(v => v && v.id === t.id); return b; };
  const fillStock = () => { $("sMat").value = t.mat; $("sD").value = t.D; $("sL").value = t.L; $("out").value = t.S; stockNote(); };
  // 적은 크기가 도면에 맞는지 바로 알려 준다
  function stockNote() { const v = sized(t, stock()), e = $("sNote"), bad = typeof v === "string"; e.className = bad ? "warn" : "hint"; e.textContent = bad ? v : `φ${v.D}×${v.L}, 척이 무는 길이 ${r3(v.L - v.S)} mm. 이 도면에 쓸 수 있습니다.`; return v; }
  const stock = () => ({ mat: $("sMat").value, D: parseFloat($("sD").value), L: parseFloat($("sL").value), S: parseFloat($("out").value) });
  // 도면 그림과 작업 순서를 지금 소재에 맞춰 다시 만든다
  function layout() { steps = plan(t, tol); $("sheet").innerHTML = drawSheet(t, tol); let g = ""; $("steps").innerHTML = steps.map((s, i) => { const h = s.group !== g ? `<div class="grp">${g = s.group}</div>` : ""; return `${h}<li data-i="${i}"><i>${i + 1}</i><span>${s.title}</span></li>`; }).join(""); }
  function start() {
    demo?.stop(); all = false; m = new Lathe(); m.say = teach; m.speed = +$("rate").value; ctx = { graded: false, grade: doGrade };
    demo = createDemo(m, ctx); at = 0; said = -1; $("report").hidden = true; $("measured").innerHTML = ""; $("stopZ").value = ""; $("fine").checked = false;
    layout(); fillStock();
    window.lathe = m; taskList();
  }
  function showStep() {
    const s = steps[at]; said = at; $("count").textContent = s ? `${at + 1} / ${steps.length}` : "완료";
    $("now").className = s ? "now" : "now ok"; $("now").innerHTML = s ? `<b class="g">${s.group}</b><b class="t">${s.title}</b><p>${s.how}</p><small>왜? ${s.why}</small><div class="line">윤부장: “${s.say}”</div>` : `<b class="t">모든 작업을 마쳤습니다</b><p>아래 채점 결과를 확인하고, 다른 도면이나 더 좁은 공차에 도전해 보세요.</p>`;
    for (const li of $("steps").querySelectorAll("li")) { const i = +li.dataset.i; li.className = i < at ? "done" : i === at ? "cur" : ""; }
    const li = $("steps").querySelector(".cur"); if (li) $("steps").scrollTop = li.offsetTop - $("steps").offsetTop - 60;
    for (const d of document.querySelectorAll("[data-tab]")) { const on = !!s && d.dataset.tab === s.tab; d.classList.toggle("need", on); if (on) d.open = true; }
    if (s) { if (s.title === "재고 채점하기") ctx.graded = false; teach("point", s.say); } else teach("ok", "끝까지 해냈구나. 아주 잘했다!");
  }
  function advance() { if (m.accident) return; let moved = false; while (steps[at] && steps[at].done(m, ctx)) { at++; moved = true; if (!all) break; } if (moved || said !== at) showStep(); if (all && !demo.on && steps[at] && !m.accident) demo.start(steps[at]); if (all && !steps[at]) all = false; }

  function doGrade() {
    if (m.running) { m.canMeasure(); return; } const r = m.work && grade(m, t, tol); if (!r) return m.warn("nowork", "채점할 공작물이 없습니다."); ctx.graded = true;
    const good = r.pass && r.fine && m.score >= 80, cell = x => x.real === null ? "미가공" : x.kind === "dia" && Math.abs(x.dev) > 1.5 && !x.ok ? "미가공" : f3(x.real);
    $("report").hidden = false; $("report").innerHTML = `<h2>채점 결과 · ${t.name} (±${tol} mm)</h2><p class="verdict ${good ? "ok" : "no"}">${good ? "합격! 도면대로 가공했습니다." : !r.pass ? "불합격: 공차를 벗어난 치수가 있습니다." : !r.fine ? "치수는 맞지만 표면이 거칩니다 (Ra 3.2 초과). 이송을 줄여 다듬으세요." : "치수는 맞지만 안전 점수가 80점 아래입니다."} 안전 점수 ${m.score}점</p><p class="hint">치수는 공작물이 20 ℃로 식었을 때의 값입니다.</p>
      <table class="t"><tr><th>치수</th><th>도면</th><th>실제 (mm)</th><th>오차</th><th>허용</th><th>표면 Ra</th><th>판정</th></tr>${r.rows.map(x => `<tr><td>${x.label}</td><td>${f3(x.nom)}</td><td>${cell(x)}</td><td>${cell(x) === "미가공" ? "–" : (x.dev > 0 ? "+" : "") + f3(x.dev)}</td><td>±${x.tol}</td><td class="${x.raOk ? "" : "no"}">${x.ra === undefined ? "" : x.ra === null ? "흑피" : x.ra}</td><td class="${x.ok ? "ok" : "no"}">${x.ok ? "합격" : hint(x)}</td></tr>`).join("")}</table>${m.log.length ? `<p>안전 감점</p><ul>${m.log.map(l => `<li>${l.text} (−${l.minus})</li>`).join("")}</ul>` : "<p>안전 감점이 없습니다.</p>"}`;
    teach(good ? "ok" : "warn", good ? "도면대로 나왔다. 훌륭해!" : r.pass ? "치수는 좋다. 나머지도 챙겨라." : "틀린 치수가 있다. 아직 빼지 말고 다시 봐라.");
  }
  const hint = x => x.dev === null ? "미가공" : x.kind === "dia" ? (x.dev > 0 ? "더 깎기" : "너무 깎음") : x.kind === "bore" ? (x.dev < 0 ? "더 깎기" : "너무 깎음") : "벗어남";

  /* ── 재기 ── */
  function measure() {
    if (!m.canMeasure()) return; const w = m.work, rows = [], S = w.S, hot = d => d * (1 + MATS[w.mat].ex * (m.temp - 20)); m.measured++;
    for (const s of [...w.o.segs].reverse()) { if (s.b <= 2) break; const a = Math.max(0, S - s.b), b = S - Math.max(0, s.a), same = Math.abs(s.p - s.q) < 1e-6; rows.push([same ? "바깥지름" : "경사", a, b, same ? r3(hot(2 * s.p)) : null, same ? f3(hot(2 * s.p)) : `${f3(hot(2 * s.q))}→${f3(hot(2 * s.p))}`, s.s || "흑피"]); }
    for (const s of [...w.i.segs].reverse()) if (s.p < -0.01 && Math.abs(s.p - s.q) < 1e-6) rows.push(["안지름", S - s.b, S - s.a, r3(hot(-2 * s.p)), f3(hot(-2 * s.p)), s.s]);
    for (const s of w.t.segs) if (s.p < 900 && w.pitch) rows.push([`나사 골 (피치 ${w.pitch})`, S - s.b, S - s.a, null, f3(2 * s.p), s.s]);
    $("measured").innerHTML = `<p class="hint">마이크로미터(0.001 mm). 위치는 오른쪽 끝에서 잰 거리입니다. 지금 공작물은 ${m.temp.toFixed(1)} ℃입니다${m.temp > 21 ? " (20 ℃로 식으면 지름이 더 작아집니다)" : ""}. 공작물 전체 길이 <b>${f3(S - w.o.left)}</b></p><table class="t"><tr><th>부위</th><th>위치</th><th>치수</th><th></th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${f3(r[1])}~${f3(r[2])}</td><td><b>${r[4]}</b></td><td>${r[3] && r[5] !== "흑피" ? `<button class="small" data-fill="${r[3]}">X에 넣기</button>` : r[5] === "흑피" ? "흑피" : ""}</td></tr>`).join("")}</table>`;
    openTab("measure");
  }
  $("measured").onclick = e => { const v = e.target.dataset.fill; if (v) { m.setDro("x", +v); teach("ok", `X를 ${(+v).toFixed(3)}으로 맞췄다.`); } };
  const openTab = k => { const d = document.querySelector(`[data-tab=${k}]`); d.open = true; };

  /* ── 조작 ── */
  const act = {
    power: () => m.setPower(!m.power), estop: () => m.estop ? performance.now() - pressedAt > 800 && m.setEstop(false) : panic(), guard: () => m.setGuard(!m.guard), gate: () => { m.gate = !m.gate; }, light: () => { m.light = !m.light; }, coolant: () => { if (!m.power) return m.warn("nopower", "주전원이 꺼져 있습니다."); m.coolant = !m.coolant; },
    key: () => m.setKey(!m.key), nut: () => m.setHalfNut(!m.halfNut), tclamp: () => m.setClamp(!m.tail.clamp), lever: () => m.setLever(m.lever ? 0 : 1), chuck: () => m.tap(), tray: () => { m.clean(); }, feed: () => m.feed ? m.engage(null) : m.engage("z", -1),
    stock: () => load(), tank: () => m.refill(), cab1: () => { m.open.cab1 = !m.open.cab1; if (m.open.cab1) view?.view("cab1"); }, cab2: () => { m.open.cab2 = !m.open.cab2; if (m.open.cab2) view?.view("cab2"); },
    post: () => openTab("tool"), dro: () => measure(), bench: () => measure(), tail: () => openTab("tail"), teacher: () => { const s = steps[at]; teach("say", s ? s.say : "오늘 작업은 끝났다. 수고했다!"); }
  };
  // 서랍은 한 번에 하나만 열린다 (수레가 앞으로 넘어지지 않게)
  const drawer = i => { m.open.drawer = m.open.drawer === i ? null : i; if (m.open.drawer !== null) view?.view("cart"); };
  for (const i of [0, 1, 2, 3]) act["drawer" + i] = () => drawer(i);
  const load = () => { if (m.guard) return m.warn("guardload", "척 커버를 열어야 공작물을 넣을 수 있습니다."); const v = stockNote(); if (typeof v === "string") { openTab("chuck"); return m.warn("size", v, 0); }
    if (!m.load(v.mat, v.D, v.L, v.S)) return;
    const was = t; t = v; if (was.mat !== v.mat || was.D !== v.D || was.L !== v.L || was.S !== v.S) { layout(); const k = steps.findIndex(s => s.group === "물리기"); at = Math.min(at, k); said = -1; ctx.graded = false; }
    teach("ok", `${MATS[t.mat].short} φ${t.D}×${t.L} 소재를 척에 넣었다.`); };
  for (const id of ["sMat", "sD", "sL", "out"]) $(id).oninput = stockNote; $("sReset").onclick = () => { const b = size0(); $("sMat").value = b.mat; $("sD").value = b.D; $("sL").value = b.L; $("out").value = b.S; stockNote(); };
  const take = (k, v) => { if (k === "tool") { const was = m.tool; m.setTool(v); if (m.tool === v && was !== v) teach("ok", `${TOOLS[v].name}를 공구대에 끼웠다.`); } else if (k === "tail") { m.setTail(v); if (m.tail.tool === v) teach("ok", `심압대에 ${TAILS[v].name}를 끼웠다.`); } else if (v.startsWith("measure")) measure(); else if (v === "dial" || v === "mallet") m.tap(); else if (v === "key") m.setKey(!m.key); else if (v === "brush") m.clean(); else teach("say", "쓰고 나면 닦아서 제자리에 둔다."); };
  const user = fn => (...a) => { if (demo.on) { demo.stop(); all = false; } fn(...a); };
  const cycle = (key, n) => { if (key === "gear") m.setRpm(RPMS[Math.max(0, Math.min(RPMS.length - 1, RPMS.indexOf(m.rpmSet) + Math.sign(n)))]); else { const L = [...FEEDS, ...PITCHES.map(p => "P" + p)], i = L.indexOf(m.pitchSet ? "P" + m.pitchSet : m.feedSet); setFeed(String(L[Math.max(0, Math.min(L.length - 1, i + Math.sign(n)))])); } };
  const setFeed = v => v[0] === "P" ? m.setPitch(+v.slice(1)) : m.setFeed(+v);
  function onPart(key, type, n) {
    if (key === "brake") { if (type !== "click") { m.brake = type === "down"; if (m.brake) m.setLever(0); } return; }
    if (type === "turn") return user(() => { if (key === "gear" || key === "feedsel") return cycle(key, n); if (key === "key") return m.key ? m.tighten(n * 2) : undefined; const axis = { carriage: "z", cross: "x", compound: "c", quill: "q", tail: "t" }[key]; m.jog(axis, n * (axis === "t" ? 10 : inc)); })();
    if (type === "click" && key.includes(":")) return user(take)(...key.split(":"));
    if (type === "click" && act[key]) { if (key === "teacher" || key === "light") act[key](); else user(act[key])(); }
  }
  const on = (id, fn) => { $(id).onclick = user(fn); };
  on("powerBtn", act.power); on("estopBtn", act.estop); on("guardBtn", act.guard); on("guard2", act.guard); on("coolBtn", act.coolant); on("gateBtn", act.gate); $("lightBtn").onclick = act.light; on("cleanBtn", act.tray); on("keyBtn", act.key); on("nutBtn", act.nut); on("clampBtn", act.tclamp);
  let pressedAt = 0; const panic = () => { pressedAt = performance.now(); demo.stop(); all = false; m.setEstop(true); teach("warn", "비상정지! 원인부터 확인해라."); };
  $("bigStop").onclick = () => { if (!m.estop) return panic(); if (performance.now() - pressedAt < 800) return; demo.stop(); all = false; m.setEstop(false); };      // 놀라서 두 번 눌러도 풀리지 않는다
  on("loadBtn", load); on("turnBtn", () => m.turnChuck()); on("cab1Btn", act.cab1); on("cab2Btn", act.cab2); on("tankBtn", act.tank); $("drawers").onclick = e => { const v = e.target.dataset.d; if (v !== undefined) drawer(+v); };
  on("flipBtn", () => m.flip(Math.max(20, Math.min(m.work ? m.work.S - m.work.o.left - 20 : 200, t.sideB && !m.work?.flipped ? t.sideB.S : +$("out").value)))); on("unloadBtn", () => m.unload());
  on("tapBtn", () => m.tap()); on("fz", () => m.feed?.axis === "z" ? m.engage(null) : m.engage("z", -1)); on("fx", () => { m.stopX = null; m.engage("x", m.tool === "bore" ? 1 : -1); }); on("fo", () => { m.engage(null); m.halfNut = false; });
  on("doZ", () => m.setDro("z", 0)); on("doX", () => { const v = parseFloat($("setX").value); if (!(v > 0)) return m.warn("noval", "마이크로미터로 잰 지름을 적으세요."); m.setDro("x", v); $("setX").value = ""; });
  on("doA", () => m.setAlpha(parseFloat($("alpha").value) || 0)); on("quillBack", () => m.goTo("q", 0)); on("tailNear", () => m.goTo("t", m.work ? m.work.S + (m.tail.tool === "center" ? 40 : 6) : 200));
  on("measureBtn", measure); on("gradeBtn", doGrade); $("ppeBtn").onclick = () => ppe();
  $("rpm").onchange = user(() => m.setRpm(+$("rpm").value)); for (const id of ["feed", "feed2"]) $(id).onchange = user(() => setFeed($(id).value));
  $("tailTool").onchange = user(() => m.setTail($("tailTool").value || null)); $("height").oninput = user(() => m.setHeight(+$("height").value)); $("fine").onchange = () => { m.fine = $("fine").checked; };
  $("stopZ").onchange = user(() => { const v = parseFloat($("stopZ").value); m.stopZ = Number.isFinite(v) ? v : null; });
  $("tools").onclick = user(e => { const k = e.target.dataset.tool; if (k) m.setTool(k); }); $("lever").onclick = user(e => { const v = e.target.dataset.l; if (v !== undefined) m.setLever(+v); });
  const hold = (b, fn, gap = 110) => { let id; const end = () => { clearInterval(id); clearTimeout(id); id = null; }; b.addEventListener("pointerdown", e => { if (e.button) return; end(); fn(); id = setTimeout(() => { id = setInterval(fn, gap); }, 320); }); for (const x of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(x, end); b.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); fn(); } }); };
  for (const b of document.querySelectorAll("[data-jog]")) { const [a, n] = b.dataset.jog.split(":"); hold(b, user(() => m.jog(a, a === "t" ? +n : n * inc))); }
  for (const b of document.querySelectorAll("[data-tight]")) hold(b, user(() => m.tighten(+b.dataset.tight)), 60);
  for (const b of document.querySelectorAll("[data-to]")) { const a = b.dataset.to, i = $("to" + a.toUpperCase()), go = user(() => { const v = parseFloat(i.value); if (Number.isFinite(v)) m.goTo(a, v); }); b.onclick = go; i.onkeydown = e => { if (e.key === "Enter") go(); }; }
  $("inc").onclick = e => { if (e.target.dataset.inc) inc = +e.target.dataset.inc; };
  $("brakeBtn").onpointerdown = user(() => { m.brake = true; m.setLever(0); }); for (const x of ["onpointerup", "onpointerleave", "onpointercancel"]) $("brakeBtn")[x] = () => { m.brake = false; };
  $("demo").onclick = () => { if (demo.on) { demo.stop(); all = false; } else if (steps[at] && !m.accident) { all = false; demo.start(steps[at]); } };
  $("demoAll").onclick = () => { if (all) { all = false; demo.stop(); } else { all = true; } };
  $("skip").onclick = () => { demo.stop(); all = false; if (at < steps.length) { at++; showStep(); } };
  $("again").onclick = start; $("task").onchange = () => { t = [...TASKS, mine].find(v => v && v.id === $("task").value); start(); }; $("level").onchange = () => { tol = +$("level").value; start(); }; $("rate").onchange = () => { m.speed = +$("rate").value; };
  $("rulesBtn").onclick = () => $("rules").showModal(); $("sound").onchange = audio; $("voice").onchange = () => $("voice").checked ? speak(steps[at]?.say || "") : window.speechSynthesis?.cancel();
  function ppe() { $("ppeList").innerHTML = PPE.map(p => `<label><input type="checkbox" data-ppe="${p.key}" ${m.ppe[p.key] ? "checked" : ""}> ${p.name} <small>${m.ppe[p.key] ? "착용 중" : "착용 안 함"}</small></label>`).join(""); if (!$("ppeDlg").open) $("ppeDlg").showModal(); }
  $("ppeList").onchange = e => { const k = e.target.dataset.ppe; m.ppe[k] = e.target.checked; e.target.parentNode.querySelector("small").textContent = e.target.checked ? "착용 중" : "착용 안 함"; };
  $("ppeDlg").onclose = () => { const p = PPE.find(p => m.ppe[p.key] !== p.good); if (p) teach("warn", `${p.name}, 다시 봐라. ${p.why}`); else teach("ok", "복장 좋다!"); };
  $("accDlg").onclose = () => { const k = m.accident?.kind; m.accident = null; if (k === "loose") { m.work = null; m.torque = 0; } if (k === "key") m.key = false; if (k === "tool" || k === "thread") { m.feed = null; } if (k === "chuck" && m.tool) m.broken[m.tool] = true; m.version++; teach("warn", k === "chuck" || k === "tool" || k === "thread" ? "바이트를 빼고 새 날로 바꾼 뒤 다시 시작하자." : "다친 사람이 없어 다행이다. 처음부터 차근차근 다시 하자."); };
  $("mine").onclick = () => { $("mineErr").textContent = ""; $("mineDlg").showModal(); };
  $("mineOk").onclick = () => { const i = [...$("mineRows").querySelectorAll("input")].map(x => parseFloat(x.value) || 0), rows = [0, 1, 2, 3].map(n => ({ d: i[n * 2], len: i[n * 2 + 1] })), r = custom(rows, parseFloat($("mineC").value) || 0, $("mineMat").value); if (typeof r === "string") { $("mineErr").textContent = r; return; } mine = t = r; $("mineDlg").close(); start(); };
  for (const b of document.querySelectorAll("[data-view]")) b.onclick = () => view?.view(b.dataset.view); for (const b of document.querySelectorAll("[data-zoom]")) b.onclick = () => view?.zoom(+b.dataset.zoom); $("labels").onchange = () => view?.labels($("labels").checked);
  addEventListener("keydown", e => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector("dialog[open]")) return; const k = { ArrowLeft: ["z", -1], ArrowRight: ["z", 1], ArrowUp: ["x", -1], ArrowDown: ["x", 1] }[e.key];
    if (e.code === "Space") { e.preventDefault(); if (!e.repeat) panic(); } else if (k) { e.preventDefault(); user(() => m.jog(k[0], k[1] * inc * (e.shiftKey ? 10 : 1)))(); } else if (e.key === "[" || e.key === "]") { const L = [1, 0.1, 0.01, 0.001]; inc = L[Math.max(0, Math.min(3, L.indexOf(inc) + (e.key === "]" ? 1 : -1)))]; }
  });

  /* ── 화면 갱신 ── */
  const tog = (id, on, a, b) => { const e = $(id), s = on ? a : b; if (e.textContent !== s) e.textContent = s; e.classList.toggle("on", !!on); };
  const keep = (id, v) => { const e = $(id); if (document.activeElement !== e && e.value !== String(v)) e.value = v; };
  function paint() {
    const r = m.read(); $("rx").textContent = f3(r.x); $("rz").textContent = f3(r.z); $("rx").className = r.okX ? "" : "no"; $("rz").className = r.okZ ? "" : "no";
    $("rpmNow").textContent = `${m.rpm.toFixed(0)} rpm${m.feed ? " · 자동 이송" : m.halfNut ? " · 나사 이송" : ""}`; $("cutNow").textContent = m.cut ? `절삭 중 V ${m.cut.vc.toFixed(0)} m/min` : r.okX && r.okZ ? "" : "노란 숫자 = 0점 맞추기 전";
    tog("powerBtn", m.power, "주전원 켜짐", "주전원 꺼짐"); tog("estopBtn", m.estop, "비상정지 눌림 (풀기)", "비상정지 누르기"); for (const i of ["guardBtn", "guard2"]) tog(i, m.guard, "척 커버 닫힘", "척 커버 열림"); tog("coolBtn", m.coolant, "절삭유 켜짐", "절삭유 꺼짐"); tog("gateBtn", m.gate, "펜스 문 닫힘", "펜스 문 열림"); tog("lightBtn", m.light, "작업등 켜짐", "작업등 꺼짐"); tog("keyBtn", m.key, "척 핸들 꽂힘 (뽑기)", "척 핸들 꽂기"); tog("nutBtn", m.halfNut, "하프 너트 물림 (풀기)", "하프 너트 넣기"); tog("clampBtn", m.tail.clamp, "심압대 고정됨", "심압대 풀림");
    tog("cab1Btn", m.open.cab1, "소재 보관함 닫기", "소재 보관함 열기"); tog("cab2Btn", m.open.cab2, "절삭유 탱크 문 닫기", "절삭유 탱크 문 열기"); for (const b of $("drawers").children) b.classList.toggle("on", +b.dataset.d === m.open.drawer); $("tankBtn").textContent = `절삭유 채우기 (${m.tank.toFixed(0)}%)`;
    const hot = m.edge > 400 || m.temp > 45; $("heat").className = "st" + (hot ? " hot" : ""); $("heat").innerHTML = `<span>공작물 ${m.temp.toFixed(1)} ℃</span><span>날끝 약 ${Math.round(m.edge / 10) * 10} ℃</span><span>날 마모 ${Math.min(100, (m.wear[m.tool] || 0) * 100).toFixed(0)}%</span>`;
    $("bigStop").classList.toggle("lit", m.estop); $("bigStop").querySelector("small").textContent = m.estop ? "눌림 (풀기)" : "스페이스바";
    keep("rpm", m.rpmSet); for (const i of ["feed", "feed2"]) keep(i, m.pitchSet ? "P" + m.pitchSet : m.feedSet); keep("tailTool", m.tail.tool || ""); if (m.stopZ !== null) keep("stopZ", r3(m.stopZ)); keep("alpha", m.alpha); $("fine").checked = m.fine; $("cNow").textContent = `복식 ${f3(m.cc)}`;
    for (const b of $("lever").children) b.classList.toggle("on", +b.dataset.l === m.lever); for (const b of $("inc").children) b.classList.toggle("on", +b.dataset.inc === inc); for (const b of $("tools").children) b.classList.toggle("on", b.dataset.tool === m.tool); $("fz").classList.toggle("on", m.feed?.axis === "z"); $("fx").classList.toggle("on", m.feed?.axis === "x");
    $("torque").style.width = m.torque + "%"; $("torque").className = m.torque >= 70 ? "ok" : ""; $("torqueT").textContent = `조임 ${m.torque}%`; $("runout").textContent = m.checked ? `흔들림 ${f3(m.runout)} mm` : ""; $("tapBtn").textContent = m.checked ? "고무망치로 두드려 맞추기" : "다이얼 게이지로 확인";
    const h = m.tool ? m.height[m.tool] : 0; keep("height", h); $("heightT").textContent = m.tool ? ` ${h > 0 ? "+" : ""}${h.toFixed(2)} mm` : " 공구 없음";
    const D = m.work ? Math.max(1, 2 * m.work.o.at(Math.max(1, m.work.S - 3))) : t.D, k = m.tool || "turn", b = bestRpm(t.mat, D, k); $("calc").textContent = k === "thread" ? "나사 깎기는 70 rpm 안팎의 저속으로 합니다." : `지름 ${D.toFixed(1)}, V ${b.v.toFixed(0)} m/min → n = 1000V÷(πD) ≈ ${b.n.toFixed(0)}, 알맞은 값 ${b.rpm} rpm`;
    $("tailNow").textContent = `심압축 ${f3(m.tail.quill)} mm${m.work ? ` · 단면까지 ${f3(m.tailTip() - m.work.S)} mm` : ""}${m.supported ? " · 센터로 받침" : ""}`;
    $("safety").textContent = `안전 ${m.score}점`; $("safety").className = m.score < 80 ? "low" : ""; const L = m.log.slice(-5).map(l => `<li>${l.text} (−${l.minus})</li>`).join(""); if ($("log").innerHTML !== L) $("log").innerHTML = L;
    $("demo").textContent = demo.on ? "시범 멈추기" : "윤부장 시범 (이 순서)"; $("demoAll").textContent = all ? "멈추기" : "끝까지 시범"; $("demo").disabled = !steps[at];
    if (m.accident && !$("accDlg").open && !paint.wait) { paint.wait = true; setTimeout(() => { paint.wait = false; if (!m.accident) return; $("accDlg").querySelector("h2").textContent = m.accident.title; $("accDlg").querySelector("p").textContent = m.accident.text; $("accDlg").showModal(); }, 1800); }
    paintSection($("section"), m, t, $("close").checked); audio();
  }
  function tick(dt) { demo.tick(); m.tick(dt); advance(); }
  let last = performance.now(), hadKey = false;
  function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; tick(dt); if (m.key !== hadKey) { hadKey = m.key; if (m.key) view?.view("chuck"); } view?.draw(m, { part: steps[at]?.part }); if (now - painted > 60) { painted = now; paint(); } requestAnimationFrame(frame); }

  try { view = createLatheView($("scene"), onPart); } catch (e) { console.error(e); $("scene").innerHTML = '<p style="padding:20px;color:#111">이 브라우저에서는 3D 화면을 열 수 없습니다. 아래 가공 단면과 오른쪽 조작판으로 실습할 수 있습니다.</p>'; }
  const q = new URLSearchParams(location.search); if (q.get("task")) t = TASKS.find(v => v.id === q.get("task")) || t;
  start(); requestAnimationFrame(frame);
  // 검사용: 시간을 직접 진행한다
  window.simRun = s => { for (let i = 0; i < s * 50; i++) tick(0.02); paint(); }; window.simState = () => ({ at, step: steps[at]?.title, view, demo, steps, ctx, t }); window.simAll = () => { all = true; };

  createHelp([
    ["3D 화면 움직이기", [["끌기", "화면 회전"], ["Ctrl+끌기", "상하좌우 이동 (오른쪽 버튼으로 끌어도 됩니다)"], ["휠", "확대·축소 (핸들 위에서는 핸들이 돌아갑니다)"], ["두 손가락", "휴대폰·태블릿에서 확대·축소"]]],
    ["3D에서 직접 만지기", [["핸들 끌기", "왕복대·가로·복식·심압축 핸들을 끌거나 휠로 돌립니다. 한 번에 움직이는 양은 오른쪽의 ‘한 칸’입니다"], ["누르기", "주축 레버, 비상정지, 척 커버, 척 핸들, 이송 레버, 하프 너트, 심압대 고정, 펜스 문, 절삭유, 작업등"], ["서랍과 수납장", "공구 수레의 서랍과 기계 밑의 문을 누르면 열립니다. 안의 공구나 소재를 누르면 바로 끼우거나 물립니다"], ["척 핸들 끌기", "꽂은 뒤 오른쪽으로 끌면 조이고, 왼쪽으로 끌면 풉니다"], ["누르고 있기", "발 브레이크"], ["노란 화살표", "지금 순서에서 만질 부품"]]],
    ["가공하기", [["공작물 크기", "‘척·공작물’에서 재질, 지름, 길이, 나온 길이를 적고 ‘공작물 넣기’를 누릅니다. 회전수와 작업 순서도 그 크기에 맞춰 바뀝니다"], ["윤부장 시범", "지금 순서를 윤부장이 대신 보여 줍니다. 아무 조작이나 하면 시범이 멈춥니다"], ["Z 정지", "자동 이송이 이 값에서 저절로 풀립니다"], ["X 맞추기", "마이크로미터로 잰 지름을 넣으면 DRO가 실제 지름을 가리킵니다"], ["열과 절삭유", "마른 채로 깎으면 날끝이 뜨거워져 연기가 나고 날이 닳습니다. 더운 공작물은 부풀어 있어 식으면 치수가 작아집니다"], ["가공 단면", "빨간 점선이 도면의 완성 모양입니다"]]],
    ["단축키", [["← →", "왕복대(Z)"], ["↑ ↓", "가로 이송(X). ↑가 안쪽"], ["Shift+화살표", "열 칸씩"], ["[ ]", "한 칸의 크기 바꾸기"], ["스페이스바", "비상정지"], ["?", "도움말"]]]
  ]);
})();
