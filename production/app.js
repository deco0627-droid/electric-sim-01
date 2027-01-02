(function () {
  const $ = id => document.getElementById(id);
  const ADDRS = Array.from({ length: 96 }, (_, i) => "P" + String(i >> 4).padStart(4, "0") + (i & 15).toString(16).toUpperCase());
  const KEY = "production-sim-map";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

  let file = null, prog = null, plc = null, rig = createRig(), map = load(), emgNC = false, ladder = null, state = null, fit = true;
  const pressed = {}, letting = new Map();

  const inputAddr = new Set(), outputAddr = new Set();
  function collect() {
    inputAddr.clear(); outputAddr.clear();
    for (const o of prog.outputs) if (o.kind === "coil" && o.text[0] === "P") outputAddr.add(o.text);
    for (const c of prog.contacts) if (c.dev[0] === "P" && !outputAddr.has(c.dev)) inputAddr.add(c.dev);
  }

  function reset() {
    const mag = rig.mag.map(p => p.metal), { pressure, air } = rig;
    rig = createRig(); rig.line = air ? pressure : 0; setAir(pressure, air); mag.forEach(m => rig.add(m)); speed();
    plc = prog && createPlc(prog); state = null; guide.reset();
  }

  function speed() {
    rig.beltTime = Math.round(+$("speed").value * 1000);
    $("speedText").textContent = (rig.beltTime / 1000).toFixed(1) + "초";
  }

  // "12줄" → 누르면 레더도의 그 줄로 간다
  const rows = html => html.replace(/(\d+)줄/g, '<button class="jump" data-row="$1">$1줄</button>');
  document.addEventListener("click", e => { const r = e.target.dataset?.row; if (r !== undefined && ladder) { $("follow").checked = false; if (innerWidth < 900) $("ladderBox").scrollIntoView({ behavior: "smooth" }); ladder.show(+r, true); } });

  const opt = () => ({ makePlc: () => createPlc(prog), prog, map: { ...map }, emgNC, beltTime: rig.beltTime });
  const guide = createGuide($("guide"), {
    press, rows, held: key => pressed[key], fill: () => [true, false, true].forEach(m => rig.add(m)),
    wait: () => rig.beltTime + 1500, why: name => rig.line < 0.15 && /^(sup|prc|trf|ej)/.test(name) ? [rig.air ? "공기압이 낮습니다. 공압 조정 유닛에서 압력을 올리세요." : "공압 조정 유닛의 차단밸브가 닫혀 있습니다."] : plc ? gradeWhy(opt(), plc, name).slice(0, 3) : []
  });

  // 스위치는 화면 버튼·동작 안내·3D 조작함이 함께 쓴다. 비상정지는 누를 때마다 잠기고 풀린다
  function press(key, down) {
    if (key === "lid") return setLid(!lid);
    if (key === "reg") return setAir(down, rig.air);
    if (key === "valve") return down && setAir(rig.pressure, !rig.air);
    const latch = key === "emg" || key === "man";             // 누를 때마다 상태가 바뀌는 스위치
    if (!plc || (latch && !down)) return;
    const v = latch ? !pressed[key] : down;
    if (v && !pressed[key] && key !== "man") guide.pressed(key, rig);
    if (v || latch) { pressed[key] = v; letting.delete(key); }
    else letting.set(key, 8);      // 아주 짧게 눌러도, 느린 컴퓨터에서도 PLC가 읽은 뒤에 떼어진다(8스캔)
    mark(key);
  }
  // 공압 조정 유닛: 압력(MPa)과 차단밸브
  function setAir(pressure, open) {
    rig.pressure = Math.round(Math.max(0, Math.min(0.7, pressure)) * 100) / 100; rig.air = open;
    $("air").value = rig.pressure; $("airText").textContent = rig.pressure.toFixed(2) + " MPa";
    $("valve").textContent = open ? "차단밸브: 열림" : "차단밸브: 닫힘"; $("valve").classList.toggle("shut", !open);
  }
  $("air").oninput = e => setAir(+e.target.value, rig.air);
  $("valve").onclick = () => setAir(rig.pressure, !rig.air);

  function mark(key) {
    for (const b of document.querySelectorAll(`[data-pb="${key}"]`)) { b.classList.toggle("down", !!pressed[key]); if (key === "emg") b.textContent = pressed.emg ? "비상정지 해제" : "비상정지"; if (key === "man") b.textContent = pressed.man ? "스위치: 수동" : "스위치: 자동"; }
  }

  function mapping() {
    const name = a => { const s = file.symbols.find(x => x.addr === a); return s ? s.comment || s.name : ""; };
    const row = (dir, [key, label], used) => {
      const cur = map[dir + "." + key] || "";
      const opts = [...new Set([...used, ...ADDRS, cur].filter(Boolean))].sort()
        .map(a => `<option value="${a}"${a === cur ? " selected" : ""}>${a}${used.has(a) ? " ●" : ""} ${esc(name(a))}</option>`).join("");
      return `<label><span>${label}</span><select data-key="${dir}.${key}"><option value="">(연결 안 함)</option>${opts}</select></label>`;
    };
    $("mapIn").innerHTML = RIG_IN.map(d => row("in", d, inputAddr)).join("");
    $("mapOut").innerHTML = RIG_OUT.map(d => row("out", d, outputAddr)).join("");
    status();
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function status() {
    const mapped = new Set(Object.values(map));
    const left = [...inputAddr, ...outputAddr].filter(a => !mapped.has(a)).sort();
    const twice = Object.values(map).filter((a, i, all) => a && all.indexOf(a) !== i);
    $("mapState").innerHTML = (left.length ? `<div class="warn">프로그램에서 쓰지만 연결하지 않은 주소: ${left.join(", ")}</div>` : "") +
      (twice.length ? `<div class="warn">두 곳에 연결한 주소: ${[...new Set(twice)].join(", ")}</div>` : "");
  }

  async function open(f) {
    if (!f) return;
    $("info").textContent = "읽는 중…";
    try {
      const parsed = await parseXgwx(new Uint8Array(await f.arrayBuffer()));
      if (!parsed.programs.length) throw new Error("파일에 저장된 레더 프로그램이 없습니다");
      load_(parsed, f.name);
    } catch (e) {
      prog = plc = ladder = null; $("sim").hidden = true;
      $("info").innerHTML = `<div class="warn">읽지 못했습니다: ${esc(e.message)}</div>`;
    }
  }

  function load_(parsed, title) {
      file = parsed; prog = parsed.programs[0];
      collect(); reset(); clearGrade();
      const auto = parsed.map ? { ...parsed.map } : autoMap(parsed.symbols, inputAddr, outputAddr), n = Object.keys(auto).length;
      if (n) map = auto;
      mapping();
      const warns = [];
      if (prog.unknown.length) warns.push(`해석하지 못하는 요소 ${prog.unknown.length}개 (레더의 빨간 ? 표시). 동작이 실제와 다를 수 있습니다.`);
      if (plc.unsupported.length) warns.push(`아직 실행하지 못하는 명령: ${plc.unsupported.join(", ")}`);
      if (parsed.programs.length > 1) warns.push("프로그램이 여러 개입니다. 첫 번째만 실행합니다.");
      $("info").innerHTML = `<b>${esc(title)}</b> · ` + (n ? `변수 설명으로 ${n}개를 자동 매칭했습니다. 확인해 주세요.` : "입출력 매칭에서 주소를 지정하세요.") +
        warns.map(w => `<div class="warn">${esc(w)}</div>`).join("");
      $("sim").hidden = false;
      ladder = liveLadder($("ladder"), prog); setFit(fit);
      // 매칭이 덜 된 주소가 있을 때만 펼쳐 둔다
      $("mapBox").open = !n || !!$("mapState").innerHTML;
  }

  /* ── 윤부장의 안내: 동작 안내가 바뀌면 화면의 말풍선과 목소리로 알려 준다 ── */
  const voice = createVoice({ box: $("voice"), folder: "voice/", lines: globalThis.VOICE_LINES, spoken: SPOKEN, key: "production-voice" });
  let heard = null, since = 0, wasRunning = false, sayEnd;
  function teach(text, kind = "") {
    view3d?.panel.talk(text); voice.speak(text);
    const e = $("say"); e.hidden = false; e.className = kind; e.innerHTML = "<b>윤부장</b>"; e.append(text); clearTimeout(sayEnd); sayEnd = setTimeout(() => { e.hidden = true; }, 4000 + text.length * 90);
  }
  function announce(now) {
    const s = guide.state();
    if (s.running && !wasRunning) { wasRunning = true; heard = s.text; return teach(`${{ test: "테스트", single: "단속", cont: "연속" }[s.mode] || ""}동작 시작! 순서를 잘 보세요.`); }
    wasRunning = s.running;
    if (s.text === heard) { since = 0; return; }
    if (!since || announce.text !== s.text) { since = now; announce.text = s.text; return; }
    if (now - since < 350) return;                       // 잠깐 스쳐 가는 안내는 읽지 않는다
    heard = s.text; since = 0;
    if (s.cls === "wrong") teach("잠깐! " + s.text, "warn"); else if (s.cls === "ok") teach("좋아요! " + s.text.replace("✔ ", ""), "ok"); else if (!s.running) teach(s.text);
  }

  function tick(ms) {
    if (!plc) return;
    applyScan(plc, rig, map, pressed, emgNC, ms);
    for (const [key, left] of letting) if (left > 1) letting.set(key, left - 1); else { letting.delete(key); pressed[key] = false; mark(key); }
    const now = rigState(rig);
    guide.tick(state ? rigEvents(state, now) : [], rig, pressed);
    state = now;
  }

  // 채점: 지금의 매칭·속도·비상정지 배선으로 항목을 하나씩 실행한다
  let run = 0;
  const clearGrade = () => { run++; $("result").innerHTML = ""; $("grade").disabled = false; };
  function startGrade() {
    clearGrade();
    const id = run, it = grade(opt());
    let pass = 0, total = 0;
    $("grade").disabled = true;
    $("result").innerHTML = '<p id="score">채점 중…</p>';
    const next = () => {
      if (id !== run) return;
      try {
        const { done, value } = it.next();
        if (done) { $("score").textContent = `채점 결과: 6개 항목 중 ${pass}개 통과`; $("grade").disabled = false; teach(`채점 결과, ${total}개 항목 가운데 ${pass}개를 통과했습니다.${pass === total ? " 아주 잘했어요!" : " 틀린 항목의 까닭을 읽어 보세요."}`, pass === total ? "ok" : "warn"); return; }
        const ok = value.checks.length > 0 && value.checks.every(c => c.ok);
        total++; if (ok) pass++;
        $("result").insertAdjacentHTML("beforeend", `<details class="item ${ok ? "pass" : "fail"}"${ok ? "" : " open"}><summary>${ok ? "✔" : "✘"} ${esc(value.title)}</summary><ul>` +
          value.checks.map(c => `<li class="${c.ok ? "good" : "no"}">${rows(esc(c.text))}${(c.hints || []).map(h => `<div class="why">${rows(esc(h))}</div>`).join("")}</li>`).join("") + "</ul></details>");
        $("score").textContent = `채점 중… (${total}/6)`;
        setTimeout(next, 30);
      } catch (e) { $("score").textContent = "채점 중 오류: " + e.message; $("grade").disabled = false; }
    };
    setTimeout(next, 30);
  }

  // 3D 화면을 만들 수 없는 컴퓨터(WebGL 미지원)에서는 2D만 쓴다
  let view3d = null, mode = "3d", checked = false;
  function setMode(next) {
    if (next === "3d" && !view3d) {
      try { view3d = createView3d($("rig3d"), press, { onSay: (text, soft) => { if (text === "전압 정상, 이상 없음!") { if (checked) return; checked = true; } voice.speak(text, soft); }, talking: () => voice.talking }); view3d.labels($("labels").checked); view3d.lid(lid); }
      catch (e) { next = "2d"; document.querySelector('[data-mode="3d"]').disabled = true; }
    }
    mode = next; painted = 0;
    $("rig3d").hidden = mode !== "3d"; $("rig").hidden = mode !== "2d";
    document.querySelectorAll(".only3d").forEach(e => { e.hidden = mode !== "3d"; });
    for (const b of document.querySelectorAll("[data-mode]")) b.classList.toggle("sel", b.dataset.mode === mode);
  }
  for (const b of document.querySelectorAll("[data-mode]")) b.onclick = () => setMode(b.dataset.mode);
  for (const b of document.querySelectorAll("[data-view]")) b.onclick = () => view3d?.view(b.dataset.view);
  for (const b of document.querySelectorAll("[data-zoom]")) b.onclick = () => view3d?.zoom(+b.dataset.zoom);
  let lid = true;
  function setLid(on) { lid = on; view3d?.lid(on); $("lid").textContent = on ? "덕트 뚜껑 떼기" : "덕트 뚜껑 덮기"; }
  $("lid").onclick = () => setLid(!lid);
  $("labels").onchange = e => view3d?.labels(e.target.checked);

  function setFit(on) { fit = on; ladder.fit(on); $("fit").textContent = on ? "크게 보기" : "맞춰 보기"; }
  $("fit").onclick = () => setFit(!fit);

  let last = 0, acc = 0, painted = 0;
  // 3D 이름표와 조작함 글자를 전기안전체로 그리려면 글꼴이 먼저 준비되어야 한다
  const fonts = document.fonts ? document.fonts.load('bold 42px ElectricalSafety', "생산자동화").catch(() => {}) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => setMode("3d"));
  function frame(now) {
    acc += Math.min(100, now - (last || now)); last = now;
    while (acc >= 10) { tick(10); acc -= 10; }
    if (plc) paint(now);
    requestAnimationFrame(frame);
  }
  function paint(now) {
    if (mode === "3d") view3d?.draw(rig, rig.sensors(), pressed);
    if (now - painted < 50) return;
    painted = now;
    if (mode === "2d") $("rig").innerHTML = drawRig(rig, rig.sensors());
    const list = rig.events.slice(-8).reverse().map(e => `${(e.time / 1000).toFixed(1)}초 · ${esc(e.text)}`);
    $("lastEvent").textContent = rig.events.length ? list[0].replace(/&[a-z]+;/g, "") : "";
    $("events").innerHTML = list.map(t => `<li>${t}</li>`).join("");
    ladder.update(plc, $("follow").checked); guide.paint(); announce(now);
  }

  const drop = $("drop");
  $("file").onchange = e => { open(e.target.files[0]); e.target.value = ""; };
  drop.ondragover = e => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove("over"); open(e.dataTransfer.files[0]); };

  $("mapBox").addEventListener("change", e => {
    const key = e.target.dataset.key;
    if (key) { if (e.target.value) map[key] = e.target.value; else delete map[key]; localStorage.setItem(KEY, JSON.stringify(map)); status(); reset(); clearGrade(); }
  });
  $("emgNC").onchange = e => { emgNC = e.target.checked; reset(); clearGrade(); };

  for (const b of document.querySelectorAll("[data-pb]")) {
    const key = b.dataset.pb;
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); press(key, true); };
    b.onpointerup = b.onpointercancel = () => press(key, false);
    b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) press(key, true); };
    b.onkeyup = e => { if (e.key === " " || e.key === "Enter") press(key, false); };
  }
  $("addMetal").onclick = () => rig.add(true);
  $("addPlastic").onclick = () => rig.add(false);
  $("reset").onclick = () => { rig.mag.length = 0; reset(); };

  $("speed").oninput = () => { speed(); clearGrade(); };
  $("grade").onclick = startGrade;
  window.simGrade = startGrade;
  speed();
  window.simOpen = open;
  // 검사용: 시간을 직접 진행하고, 버튼을 바로 누르고 뗀다
  window.simRun = ms => { for (let t = 0; t < ms; t += 10) tick(10); painted = 0; };
  window.simPress = (key, down) => { press(key, down); if (!down && key !== "emg" && key !== "man") { letting.delete(key); pressed[key] = false; } };
  window.simState = () => ({ ...guide.state(), rig, pressed: { ...pressed }, view3d });
  requestAnimationFrame(frame);

  createHelp([
    ["3D 화면 움직이기", [["끌기", "화면 회전"], ["Ctrl+끌기", "상하좌우 이동 (오른쪽 버튼으로 끌어도 됩니다)"], ["휠", "확대·축소"], ["두 손가락", "벌리거나 오므리면 확대·축소, 함께 밀면 상하좌우 이동 (휴대폰·태블릿)"], ["전체·센서·제어반 …", "정해 둔 시점으로 바로 이동"]]],
    ["3D에서 눌러 보기", [["PB1~PB3", "조작함 버튼. 누르고 있는 동안 켜집니다"], ["비상정지", "누르면 잠기고, 다시 누르면 풀립니다"], ["수동/자동 레버", "누르면 돌아갑니다"], ["덕트", "누르면 뚜껑을 떼거나 덮습니다"], ["압력 손잡이", "좌우로 끌거나 휠을 굴려 0~0.7 MPa로 조절"], ["빨간 밸브 레버", "공기를 막거나 엽니다"], ["윤부장", "톡톡 건드려 보세요. 설비가 움직이면 제어반 문을 닫습니다. 위의 ‘윤부장 목소리’로 소리를 켜고 끕니다"], ["열린 제어반", "문이 열렸을 때 만지면 감전!"]]],
    ["프로그램 돌려 보기", [["파일 열기", "XG5000에서 저장한 .xgwx 파일을 고르거나 끌어다 놓습니다"], ["입출력 매칭", "내 프로그램의 주소를 설비에 연결합니다"], ["동작내용", "왼쪽 단계가 ✔로 바뀌며, 멈추면 원인이 되는 레더 줄을 알려 줍니다"], ["노란 줄 번호", "누르면 레더도의 그 줄로 갑니다"], ["채점하기", "공개문제 ①의 6개 항목을 자동으로 실행합니다"]]],
    ["단축키", [["?", "이 도움말 열기"], ["Esc", "도움말 닫기"]]]
  ]);

  // answer.html의 "시뮬레이터에서 돌려보기": 예시 정답 레더를 바로 불러온다
  if (location.search === "?example") {
    const ex = exampleProgram();
    load_({ programs: [ex.prog], symbols: ex.symbols, map: ex.map }, "예시 정답");
    $("info").insertAdjacentHTML("beforeend", '<div class="hint">예시의 배출 타이머는 컨베이어 5.0초에 맞춰져 있습니다. 시간을 바꾸면 타이머도 함께 고쳐야 합니다.</div>');
  }
})();
