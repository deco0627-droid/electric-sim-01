(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장을 막은 브라우저 */ } } };
  const KEY = "production-lesson-map", IN = BOARD_IN.map(r => r[0]), OUT = BOARD_OUT.map(r => r[0]), ADDRS = Array.from({ length: 64 }, (_, i) => "P" + String(i >> 4).padStart(4, "0") + (i & 15).toString(16).toUpperCase());
  const LATCH = ["SS1", "EMG"];                        // 누를 때마다 상태가 바뀌는 스위치

  let task = null, prog = null, plc = null, ladder = null, mine = null, fit = true, map = { ...BOARD_MAP, ...store.get(KEY, {}) };
  let board = createBoard(), waves = {}, view = null, playing = null, showing = false, editing = true;
  const keysOf = t => [...IN, ...OUT].filter(k => t.use.includes(k));

  /* ── 과제 고르기 ── */
  function fillPick() {
    const group = (name, list) => `<optgroup label="${name}">${list.join("")}</optgroup>`;
    $("pick").innerHTML = ["기초", "중급", "상급"].map(l => group(l, LESSON_TASKS.filter(t => t.level === l).map(t => `<option value="t${t.id}">${t.id}. ${esc(t.title)}</option>`))).join("");
  }
  function choose(id) {
    $("pick").value = id;
    task = prepareTask(LESSON_TASKS.find(t => t.id === +id.slice(1)));
    showing = false; mine = null; editor.open(id, id[0] === "t");      // 과제마다 따로 작성한다
    sheet(); controls(); toEditor();
  }
  $("pick").onchange = e => choose(e.target.value);

  const table = list => `<table><tr><th>구분</th><th>기호</th><th>이름</th><th>주소</th></tr>${list.map(k => `<tr><td>${IN.includes(k) ? "입력" : "출력"}</td><td>${k}</td><td>${BOARD_INFO[k].name}</td><td>${BOARD_INFO[k].addr}</td></tr>`).join("")}</table>`;
  const charts = (t, w) => t.scenes.map(s => `<h3>타이밍 차트 <small>${esc(s.name)} (가로 = 초)</small></h3><div class="chart">${timingChart({ keys: keysOf(t), want: s.waves, to: s.end, w })}</div>`).join("");
  const list = a => `<ul>${a.map(h => `<li>${esc(h)}</li>`).join("")}</ul>`;
  function sheet() {
    const t = task;
    $("sheet").innerHTML = `<h2 class="sheetTitle">${esc(t.title)}</h2><span class="level">${t.level}</span>
      <h3>학습목표</h3><div>${esc(t.goal)}${t.learn ? `<br><small>배우는 것: ${esc(t.learn)}</small>` : ""}</div>
      <h3>동작사항</h3><ol>${t.desc.map(d => `<li>${esc(d)}</li>`).join("")}</ol>${charts(t, 330)}
      <details><summary>입출력 할당표</summary>${table(keysOf(t))}</details>
      ${t.flow ? `<details><summary>순서도</summary>${flowChart(t.flow)}</details>` : ""}
      ${t.hint ? `<details><summary>막힐 때 보는 도움말</summary>${list(t.hint)}</details>` : ""}
      ${t.more ? `<details><summary>더 해보기</summary><p>${esc(t.more)}</p>${t.id === 10 ? '<a href="index.html">생산자동화 시뮬레이터로 가기</a>' : ""}</details>` : ""}
      <p><button id="print">과제지 인쇄</button></p>`;
    $("sheet").parentElement.scrollTop = 0;
    $("print").onclick = printSheet;
  }
  function printSheet() {
    const t = task;
    printPaper(`<h2>PLC 수업과제 ${t.id}. ${esc(t.title)} (${t.level})</h2><table><tr><th>학번</th><td style="width:26%"></td><th>이름</th><td style="width:26%"></td><th>날짜</th><td style="width:18%"></td></tr></table>
      <h3>학습목표</h3>${esc(t.goal)}<div class="${t.flow ? "two" : ""}"><div><h3>동작사항</h3><ol>${t.desc.map(d => `<li>${esc(d)}</li>`).join("")}</ol><h3>입출력 할당표</h3>${table(keysOf(t))}</div>${t.flow ? `<div><h3>순서도</h3>${flowChart(t.flow)}</div>` : ""}</div>${charts(t)}
      `);
  }
  function printPaper(html) {
    const paper = document.createElement("div");
    paper.className = "paper";
    paper.innerHTML = html + `<p class="foot">${document.querySelector("footer").textContent}</p>`;
    document.body.append(paper); document.body.classList.add("printing");
    const done = () => { paper.remove(); document.body.classList.remove("printing"); removeEventListener("afterprint", done); };
    addEventListener("afterprint", done);
    window.print();
  }
  /* ── 프로그램 ── */
  const editor = createEditor({
    host: $("ladder"), bar: $("editBar"), table: $("vars"), keysOf: () => keysOf(task), getMap: () => map,
    setAddr(k, addr) { map[k] = addr; store.set(KEY, map); mapping(); },
    onChange() {                       // 고치는 즉시 실습판에 다시 써 넣는다. 켜 둔 스위치는 그대로 둔다
      const held = { ...board.held };
      prog = editor.program(); ladder = currentLadder(); restart(); Object.assign(board.held, held); marks(); clearGrade(); linkState();
    }
  });
  function linkState() {
    const faults = editor.empty() ? [] : editor.check(), el = $("link");
    el.className = faults.length ? "bad" : editor.empty() ? "" : "on";
    el.textContent = editor.empty() ? "○ 레더를 입력하면 왼쪽 실습판에 바로 연결됩니다." : faults.length ? "⚠ " + faults.join("  ") : "● RUN · 왼쪽 실습판에 연결되어 있습니다. 스위치를 눌러 시험하세요.";
  }
  function currentLadder() { const l = editor.render(); l.fit(fit); return l; }
  // 편집기, 연 파일, 예시 정답 가운데 지금 보는 것에 맞춰 단추를 바꾼다
  function chrome(name) {
    $("progName").textContent = name;
    $("editBar").hidden = $("varBox").hidden = $("printProg").hidden = !editing;
    $("mapBox").hidden = editing;
    $("toEdit").hidden = editing || showing; $("take").hidden = editing || showing || !mine;
    $("answer").textContent = showing ? "예시 정답 닫기" : "예시 정답 보기";
  }
  function toEditor() {
    editing = true; showing = false; chrome("직접 작성");
    prog = editor.program(); ladder = currentLadder(); editor.refresh(); mapping(); restart(); clearGrade(); linkState();
  }
  function useProgram(p, name, symbols) {
    editing = false; prog = p; chrome(name);
    ladder = liveLadder($("ladder"), prog); ladder.fit(fit);
    if (symbols) automap(symbols);
    mapping(); restart(); clearGrade();
  }
  $("toEdit").onclick = () => { mine = null; map = { ...BOARD_MAP, ...store.get(KEY, {}) }; toEditor(); };
  $("take").onclick = () => {
    if (!editor.empty() && !confirm("작성하던 레더를 지우고 이 프로그램을 옮길까요?")) return;
    const p = mine.prog; mine = null; toEditor(); editor.take(p);
  };
  async function open(f) {
    if (!f) return;
    try {
      const parsed = await parseXgwx(new Uint8Array(await f.arrayBuffer()));
      if (!parsed.programs.length) throw new Error("파일에 저장된 레더 프로그램이 없습니다");
      showing = false; mine = { prog: parsed.programs[0], name: f.name, symbols: parsed.symbols };
      useProgram(mine.prog, mine.name, mine.symbols);
      const warn = [prog.unknown.length && `해석하지 못하는 요소 ${prog.unknown.length}개`, plc.unsupported.length && `실행하지 못하는 명령: ${plc.unsupported.join(", ")}`, parsed.programs.length > 1 && "프로그램이 여러 개라 첫 번째만 실행합니다"].filter(Boolean);
      if (warn.length) $("result").innerHTML = `<p class="warn">${esc(warn.join(" · "))}</p>`;
    } catch (e) { $("result").innerHTML = `<p class="warn">파일을 읽지 못했습니다: ${esc(e.message)}</p>`; $("result").scrollIntoView({ block: "nearest" }); }
  }
  $("file").onchange = e => { open(e.target.files[0]); e.target.value = ""; };
  const drop = $("drop");
  drop.ondragover = e => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove("over"); open(e.dataTransfer.files[0]); };
  $("answer").onclick = () => {
    if (!showing) { showing = true; map = { ...BOARD_MAP }; useProgram(taskLadder(task), "예시 정답"); return; }
    showing = false; map = { ...BOARD_MAP, ...store.get(KEY, {}) };
    if (mine) useProgram(mine.prog, mine.name, mine.symbols); else toEditor();
  };
  $("fit").onclick = () => { fit = !fit; ladder?.fit(fit); $("fit").textContent = fit ? "크게 보기" : "맞춰 보기"; };
  $("printProg").onclick = () => {
    const p = editor.program(); delete p.rows;                  // 인쇄에는 빈 줄을 넣지 않는다
    const t = editor.table(), rows = [...t.board, ...t.user].map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("");
    printPaper(`<h2>PLC 프로그램 · ${esc(task.title)}</h2><table><tr><th>학번</th><td style="width:26%"></td><th>이름</th><td style="width:26%"></td><th>날짜</th><td style="width:18%"></td></tr></table>
      <h3>변수·설명</h3><table><tr><th>디바이스</th><th>변수명</th><th>설명</th></tr>${rows}</table><h3>레더 프로그램</h3><div class="prog">${drawLadder(p)}</div><h3>프로그램 설명</h3><div class="write"></div>`);
  };

  // 변수 이름이나 설명이 기호(PB1, GL …)와 같으면 그 주소로 맞춘다
  function automap(symbols) {
    for (const k of [...IN, ...OUT]) { const s = symbols.find(x => /^P[0-9A-F]{5}$/.test(x.addr || "") && [x.name, x.comment].some(n => (n || "").trim().toUpperCase().replace(/[\s_-]/g, "") === k)); if (s) map[k] = s.addr; }
  }
  function mapping() {
    $("map").innerHTML = (task ? keysOf(task) : [...IN, ...OUT]).map(k => `<label><span>${k} ${BOARD_INFO[k].name}</span><select data-k="${k}"><option value="">(없음)</option>${ADDRS.map(a => `<option${a === map[k] ? " selected" : ""}>${a}</option>`).join("")}</select></label>`).join("");
    view?.setMap(map);
  }
  $("map").onchange = e => { map[e.target.dataset.k] = e.target.value; store.set(KEY, map); view?.setMap(map); restart(); clearGrade(); };

  /* ── 실습판 ── */
  function restart() { board = createBoard(); waves = {}; stopPlay(); plc = prog && createPlc(prog); marks(); }
  function press(key, down, lock) {
    if (playing) stopPlay();
    const was = !!board.held[key];
    if (lock || LATCH.includes(key)) { if (!down) return; board.held[key] = !was; press.locked[key] = !was; }
    else if (down) { press.locked[key] = false; board.held[key] = true; clearTimeout(press[key]); }
    else if (!press.locked[key]) press[key] = setTimeout(() => { board.held[key] = false; marks(); }, 60);   // 짧게 눌러도 PLC가 한 번은 읽게
    marks();
  }
  press.locked = {};
  const SW = IN.slice(0, 8);
  function controls() {
    $("switches").innerHTML = SW.filter(k => task.use.includes(k)).map(k => `<button data-sw="${k}">${k} <small>${BOARD_INFO[k].name}</small></button>`).join("");
    $("lamps").innerHTML = OUT.filter(k => task.use.includes(k)).map(k => `<span data-o="${k}">${k} ${BOARD_INFO[k].name}</span>`).join("");
    for (const b of $("switches").children) {
      const k = b.dataset.sw;
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); press(k, true, e.shiftKey || e.button === 2); };
      b.onpointerup = b.onpointercancel = () => press(k, false); b.oncontextmenu = e => e.preventDefault();
      b.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) press(k, true, e.shiftKey); };
      b.onkeyup = e => { if (e.key === " " || e.key === "Enter") press(k, false); };
    }
    mapping();
  }
  function marks() { for (const b of $("switches").children) { const on = !!board.held[b.dataset.sw]; b.classList.toggle("down", on); b.setAttribute("aria-pressed", on); } }
  const KEYS = { 1: "PB1", 2: "PB2", 3: "PB3", 4: "PB4", q: "SS1", w: "EMG", a: "S1", s: "S2", "ㅂ": "SS1", "ㅈ": "EMG", "ㅁ": "S1", "ㄴ": "S2" };
  const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]");
  addEventListener("keydown", e => { const k = KEYS[e.key.toLowerCase()]; if (k && !e.repeat && !typing(e)) press(k, true); });
  addEventListener("keyup", e => { const k = KEYS[e.key.toLowerCase()]; if (k && !LATCH.includes(k) && board.held[k]) press(k, false); });
  $("reset").onclick = restart;
  $("home").onclick = () => view?.home();
  for (const b of document.querySelectorAll("[data-zoom]")) b.onclick = () => view?.zoom(+b.dataset.zoom);

  function stopPlay() { playing = null; $("auto").textContent = "▶ 대본대로 움직여 보기"; press.locked = {}; }
  $("auto").onclick = () => {
    if (playing) { restart(); return; }
    restart(); const s = task.scenes[0]; playing = { todo: boardScript(s.do), end: s.end * 1000 }; $("auto").textContent = "■ 멈추기";
  };

  const idle = { bit: {}, scan() {} };
  function tick(ms) {
    if (playing) { while (playing.todo.length && playing.todo[0][0] <= board.time) { const [, k, v] = playing.todo.shift(); board.held[k] = v; marks(); } if (board.time >= playing.end) { stopPlay(); } }
    const now = boardInputs(board); boardScan(plc || idle, board, map, ms);
    for (const k of [...IN, ...OUT]) { const v = +!!(k in board.out ? board.out[k] : now[k]), w = waves[k] = waves[k] || []; if (!w.length || w[w.length - 1][1] !== v) w.push([board.time, v]); if (w.length > 400) w.splice(0, 200); }
  }
  let painted = 0;
  function paint(now) {
    view?.draw(board);
    if (now - painted < 80 || !task) return;
    painted = now;
    for (const o of $("lamps").children) o.classList.toggle("on", !!board.out[o.dataset.o]);
    if (plc) ladder.update(plc, false);
    const t = board.time / 1000, from = Math.max(0, Math.floor(t - 19));
    $("live").innerHTML = timingChart({ keys: keysOf(task), got: waves, from, to: from + 20, now: t });
  }

  /* ── 채점 ── */
  function clearGrade() { $("result").innerHTML = ""; }
  const word = v => v === 2 ? "깜빡여야" : v ? "켜져 있어야" : "꺼져 있어야", is = v => v === 2 ? "깜빡입니다" : v ? "켜져 있습니다" : "꺼져 있습니다";
  function startGrade() {
    clearGrade();
    if (editing && editor.empty()) { $("result").innerHTML = '<p class="warn">먼저 레더를 입력하거나 XG5000 파일(.xgwx)을 열어 주세요.</p>'; return; }
    const faults = editing ? editor.check() : [];
    const res = gradeTask(task, () => createPlc(prog), map);
    // 시나리오 안에서 한 번도 바뀌지 않는 출력은 점수에 넣지 않는다 (빈 프로그램이 점수를 받지 않게)
    const counted = res.flatMap(s => s.checks.filter(c => s.want[c.key].length > 1 || s.want[c.key][0][1])), good = counted.filter(c => !c.bad).length, ok = res.every(s => s.ok);
    $("result").innerHTML = (faults.length ? `<p class="warn">프로그램 검사: ${esc(faults.join(" "))}</p>` : "") + `<p id="score">${ok ? "🎉 모두 맞았습니다!" : `출력 ${counted.length}개 중 ${good}개가 맞습니다. 아래에서 다른 곳을 확인하세요.`}</p>` +
      res.map(s => `<details class="item ${s.ok ? "pass" : "fail"}"${s.ok ? "" : " open"}><summary>${s.ok ? "✔" : "✘"} ${esc(s.name)}</summary>${s.ok ? "" : `<ul>${s.checks.filter(c => c.bad).map(c => `<li class="no">${(c.bad.t / 1000).toFixed(1)}초: ${c.key}(${c.name})가 ${word(c.bad.want)} 하는데 ${is(c.bad.got)}.</li>`).join("")}</ul>`}<div class="legend">파랑·초록 = 기준, <b>주황 점선</b> = 내 프로그램, 빨간 칸 = 처음 달라진 곳</div><div class="chart">${timingChart({ keys: keysOf(task), want: s.want, got: s.got, to: s.end, bad: Object.fromEntries(s.checks.map(c => [c.key, c.bad])) })}</div></details>`).join("");
  }
  $("grade").onclick = startGrade;

  createHelp([
    ["레더 입력", [["F3", "a접점"], ["F4", "b접점"], ["Shift+F1", "상승 펄스 접점 (하강은 Shift+F2)"], ["F9", "코일 (SET은 Shift+F3, RST는 Shift+F4)"], ["F10", "명령: TON T1 50, CTU C1 3, MOV 5 D0, INCP D0, ADDP D0 1 D1 …"], ["비교 접점", "> D0 5 처럼 씁니다. =, <>, >, <, >=, <= (T·C의 현재값도 가능)"], ["F5", "가로선"], ["F6", "커서 왼쪽에서 아랫줄로 잇는 세로선 (OR 회로)"], ["Ctrl+←→", "가로선을 긋고, 있으면 지웁니다"], ["Ctrl+↑↓", "세로선을 긋고, 있으면 지웁니다"], ["Shift+방향키", "블록 선택 (마우스로 끌어도 됩니다)"], ["Ctrl+X", "잘라내기 (복사는 Ctrl+C)"], ["Ctrl+V", "커서 자리에 붙여넣기. TON·코일은 출력 자리로 갑니다"], ["Enter", "커서 자리 고치기 (두 번 눌러도 됩니다)"], ["Delete", "지우기"], ["Ctrl+I", "칸 삽입: 커서부터 접점을 오른쪽으로 밉니다"], ["Ctrl+T", "칸 삭제: 왼쪽으로 당깁니다. 전체 화면에서 됩니다 (단추는 언제나)"], ["Ctrl+L", "줄 삽입 (줄 삭제는 Ctrl+D)"], ["Ctrl+Z", "되돌리기"]]],
    ["실습판 움직이기", [["끌기", "화면 회전"], ["Ctrl+끌기", "상하좌우 이동 (오른쪽 버튼으로 끌어도 됩니다)"], ["휠", "확대·축소"], ["두 손가락", "벌리거나 오므리면 확대·축소, 함께 밀면 상하좌우 이동 (휴대폰·태블릿)"]]],
    ["스위치 누르기", [["누르기", "누르고 있는 동안 켜집니다"], ["Shift+누르기", "눌린 채로 잠급니다. 한 번 더 하면 풀립니다"], ["SS1·비상정지", "누를 때마다 켜지고 꺼집니다"], ["S1·S2", "센서 앞에 물체나 금속을 갖다 댑니다"]]],
    ["키보드", [["1", "PB1"], ["2", "PB2"], ["3", "PB3"], ["4", "PB4"], ["Q", "선택스위치 SS1"], ["W", "비상정지 EMG"], ["A", "물체 센서 S1"], ["S", "금속 센서 S2"], ["?", "이 도움말"]]],
    ["과제 하는 순서", [["① 과제 고르기", "동작사항과 타이밍 차트를 읽습니다"], ["② 레더 작성", "오른쪽 편집기에 직접 입력하거나, XG5000에서 만든 .xgwx 파일을 엽니다"], ["③ 동작 확인", "스위치를 눌러 보면 레더에 전원이 흐르는 길이 초록색으로 보입니다"], ["④ 채점하기", "처음 달라진 시각과 출력을 알려 줍니다"]]]
  ]);

  fillPick(); choose("t1");
  const fonts = document.fonts ? document.fonts.load('bold 42px ElectricalSafety', "제어실습판").catch(() => {}) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(() => { try { view = createBoard3d($("board3d"), press); view.setMap(map); } catch { $("board3d").parentElement.hidden = true; } });
  let last = 0, acc = 0;
  requestAnimationFrame(function frame(now) { acc += Math.min(100, now - (last || now)); last = now; while (acc >= 10) { tick(10); acc -= 10; } paint(now); requestAnimationFrame(frame); });
  // 검사용
  window.lesson = { choose, press, run(ms) { for (let t = 0; t < ms; t += 10) tick(10); painted = 0; }, grade: startGrade, state: () => ({ board, map, task }), view: () => view, editor: () => editor, program: p => { showing = false; mine = { prog: p, name: "검사", symbols: [] }; useProgram(p, "검사", []); }, print: printSheet };
})();
