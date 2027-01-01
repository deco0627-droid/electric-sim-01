/* 동작 안내: 과제지의 동작 순서를 보여 주고, 설비가 움직이는 대로 한 단계씩 표시한다 */
(function (g) {
  const TABS = [["test", "테스트", "pb1", "PB1"], ["single", "단속", "pb2", "PB2"], ["cont", "연속", "pb3", "PB3"], ["emg", "비상정지", "emg", "비상정지"]];
  // 단계 옆에 붙는 과제지 조건
  const NOTE = {
    test: { trfF: "녹색램프 점등, 2초 대기", "trfB,ejB": "녹색램프 소등", prcB: "황색램프 점등", supB: "황색램프 소등" },
    single: { "mot+": "1초 뒤 하강", prcF: "2초 대기", ejF: "금속만 배출박스로" },
    cont: { "mot+": "1초 뒤 하강", prcF: "2초 대기", "conv+": "황색램프: 금속 점등, 비금속 점멸", ejF: "금속만 배출박스로" }
  };
  const EMG = ["연속동작 중에 비상정지를 누른다", "모터·컨베이어 정지, 실린더는 하던 행정만 마친다", "녹색·황색램프 소등, 적색램프 0.5초 점멸", "비상정지를 해제한다", "2초 동안 그대로 기다린다", "실린더가 모두 돌아오고 램프가 꺼진다"];
  const ENDS = ["sup", "prc", "trf", "ej"];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // api: { press(key, 눌림), fill(), why(동작 이름) → 이유 목록 }
  function createGuide(host, api) {
    let mode = "test", steps = [], log = [], running = false, startAt = 0, movedAt = 0, metal = false, count = 0, now = 0, magazine = 0;
    let result = null, drawn = "", said = "", emg = { step: 0, bad: "", off: 0, still: null };

    host.innerHTML = `<div class="tabs">${TABS.map(t => `<button data-tab="${t[0]}">${t[1]}</button>`).join("")}</div>
      <div class="now"></div><div class="row"><button class="go"></button><button class="fill">공작물 3개 넣기</button></div><ol class="steps"></ol>`;
    const $ = s => host.querySelector(s), go = $(".go");
    for (const b of host.querySelectorAll("[data-tab]")) b.onclick = () => choose(b.dataset.tab);
    const tab = () => TABS.find(t => t[0] === mode);
    go.onpointerdown = e => { go.setPointerCapture(e.pointerId); api.press(tab()[2], true); };
    go.onpointerup = go.onpointercancel = () => api.press(tab()[2], false);
    go.onkeydown = e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) api.press(tab()[2], true); };
    go.onkeyup = e => { if (e.key === " " || e.key === "Enter") api.press(tab()[2], false); };
    $(".fill").onclick = () => api.fill();

    function build() {
      if (mode === "test") steps = g.TEST_STEPS;
      else if (mode !== "emg") {
        steps = g.cycleSteps(metal);
        // 연속동작은 가공을 두 번 한다(부가조건 2). 한 번만 하는 프로그램이면 그에 맞춰 보여 준다
        const once = log.some(e => e.name === "mot-") && log.filter(e => e.name === "prcF").length === 1;
        if (mode === "cont" && !once) { const i = steps.findIndex(s => s[0] === "prcB") + 1; steps = [...steps.slice(0, i), ["prcF"], ["prcB"], ...steps.slice(i)]; }
      }
    }
    function choose(next) {
      mode = next; running = false; log = []; result = null; count = 0; emg = { step: 0, bad: "", off: 0, still: null };
      build(); paint();
    }
    function begin(next, rig) {
      choose(next); running = true; startAt = movedAt = rig.time;
      const p = rig.mag[0]; metal = !!p && p.metal;
      build();
    }
    const over = () => !running || (result && result.got) || (!result && log.length > 0) || now - movedAt > 8000;

    function pressed(key, rig) {
      if (key === "emg") { if (mode !== "emg") { const live = running && mode === "cont"; choose("emg"); emg.live = live; } return; }
      const t = TABS.find(x => x[2] === key);
      if (mode === "emg" && key === "pb3") { emg = { step: 0, bad: "", off: 0, still: null, live: true }; return; }      // 비상정지 연습: 연속동작을 먼저 돌린다
      if (over() || mode !== t[0]) { if (running && !over()) return; begin(t[0], rig); }
    }

    // 한 스캔마다: names는 이번에 일어난 동작
    function tick(names, rig, held) {
      now = rig.time; magazine = rig.mag.length;
      if (mode === "emg") return tickEmg(names, rig, held);
      if (!running) return;
      for (const name of names) {
        if (!g.STEP_NAME[name]) continue;
        if (mode === "cont" && log.length && !result) { log = []; count++; }        // 앞 공작물이 끝나고 다음 공작물 시작
        if (!log.length && rig.station) metal = rig.station.metal;
        log.push({ t: rig.time, name }); movedAt = rig.time;
        build();
        if (!(result && result.got)) result = g.gradeCompare(log, steps);
      }
      if (!log.length) result = g.gradeCompare([], steps);
    }

    function tickEmg(names, rig, held) {
      const c = rig.cyl, o = rig.out, atEnd = ENDS.every(k => c[k] <= 0.02 || c[k] >= 0.98);
      if (held.emg && emg.step === 0) { emg.step = 1; emg.off = now; }
      else if (emg.step === 1) {
        if (now - emg.off > 300 && (o.motor || o.conv)) emg.bad = `${o.motor ? "가공모터" : "컨베이어"}가 멈추지 않았습니다`;
        else if (now - emg.off > 700 && atEnd) { emg.step = 2; emg.bad = ""; emg.still = { ...c }; emg.red = 0; emg.was = o.red; }
      } else if (emg.step === 2) {
        if (o.red !== emg.was) { emg.red++; emg.was = o.red; }
        emg.bad = o.green || o.yellow ? "녹색·황색램프가 꺼지지 않았습니다" : now - emg.off > 3500 && emg.red < 2 ? "적색램프가 점멸하지 않습니다" : "";
        if (!emg.bad && emg.red >= 3) emg.step = 3;
      }
      if (!held.emg && (emg.step === 2 || emg.step === 3)) { emg.step = 4; emg.bad = ""; emg.off = now; emg.still = { ...c }; }
      else if (!held.emg && emg.step === 1) { emg = { step: 0, bad: "", off: 0, still: null }; }
      else if (emg.step === 4) {
        if (ENDS.some(k => Math.abs(c[k] - emg.still[k]) > 0.01) && now - emg.off < 1850) emg.bad = "2초가 지나기 전에 실린더가 움직였습니다";
        else if (!emg.bad && now - emg.off >= 2000) { emg.step = 5; emg.off = now; }
      } else if (emg.step === 5) {
        if (ENDS.every(k => c[k] <= 0.02) && !o.motor && !o.conv && !o.red && !o.yellow) { emg.step = 6; emg.bad = ""; }
        else if (now - emg.off > 3000) emg.bad = "초기 상태로 돌아가지 않았습니다";
      }
    }

    const names = list => list.map(n => g.STEP_NAME[n]).join(" + ");
    function message() {
      const t = tab();
      if (mode === "emg") {
        if (emg.bad) return ["wrong", emg.bad];
        if (emg.step === 6) return ["ok", "✔ 비상정지 동작이 맞습니다"];
        if (emg.step === 0) return ["", emg.live ? "설비가 움직이는 동안 비상정지를 누르세요" : "PB3으로 연속동작을 시작한 뒤 비상정지를 누르세요"];
        return ["", emg.step === 3 ? "비상정지를 다시 눌러 해제하세요" : EMG[emg.step]];
      }
      const empty = mode !== "test" && !magazine, josa = mode === "single" ? "를" : "을";
      if (!running) return ["", empty ? "매거진에 공작물을 넣은 뒤 " + t[3] + josa + " 누르세요" : `${t[3]}${josa} 누르면 ${t[1]}동작을 시작합니다`];
      const head = mode === "cont" ? `${count + 1}번째 ${metal ? "금속" : "비금속"}: ` : mode === "single" ? `${metal ? "금속" : "비금속"}: ` : "";
      if (!result) return mode === "cont" && magazine ? ["ok", `✔ ${count + 1}번째 완료, 다음 공작물을 기다립니다`] : ["ok", `✔ ${head}${steps.length}단계를 순서대로 마쳤습니다`];
      if (result.got) return ["wrong", result.want.length ? `${head}${result.step + 1}단계는 '${names(result.want)}' 차례인데 '${g.STEP_NAME[result.got.name]}'이(가) 일어났습니다` : `${head}끝나야 하는데 '${g.STEP_NAME[result.got.name]}'이(가) 더 일어났습니다`];
      if (now - movedAt > Math.max(4500, api.wait())) return ["wrong", `${head}'${names(result.want)}'이(가) 일어나지 않습니다`, api.why(result.want[0])];
      return ["", `${head}${names(result.want)}`];
    }

    function paint() {
      const sig = mode + JSON.stringify(steps);
      if (sig !== drawn) {
        drawn = sig;
        for (const b of host.querySelectorAll("[data-tab]")) b.classList.toggle("sel", b.dataset.tab === mode);
        $(".steps").innerHTML = (mode === "emg" ? EMG.map(t => [t]) : steps.map(s => [names(s), NOTE[mode][s.join(",")]]))
          .map(([t, note], i) => `<li><i>${i + 1}</i><span>${esc(t)}${note ? `<small>${esc(note)}</small>` : ""}</span></li>`).join("");
      }
      const [cls, text, why = []] = message(), bad = cls === "wrong";
      const at = mode === "emg" ? emg.step : !running ? -1 : result ? result.step : steps.length;
      [...$(".steps").children].forEach((li, i) => {
        const c = i < at ? "done" : i === at ? (bad ? "miss" : "cur") : "";
        if (li.className !== c) { li.className = c; li.firstChild.textContent = i < at ? "✔" : bad && i === at ? "✘" : i + 1; if (c === "cur" || c === "miss") { const ol = $(".steps"); ol.scrollTop = li.offsetTop - ol.offsetTop - ol.clientHeight / 2; } }
      });
      const html = `<b>지금</b><p>${esc(text)}</p>${why.map(w => `<small>${api.rows(esc(w))}</small>`).join("")}`;
      if (html !== said) { said = html; $(".now").innerHTML = html; $(".now").className = "now " + cls; }
      const label = mode === "emg" ? (api.held("emg") ? "비상정지 해제" : "비상정지 누르기") : tab()[3] + " 누르기";
      if (go.textContent !== label) go.textContent = label;
      go.classList.toggle("emg", mode === "emg"); go.classList.toggle("down", !!api.held(tab()[2]));
      $(".fill").hidden = mode === "test" || magazine > 0;
    }

    choose("test");
    return { pressed, tick, paint, reset: () => choose(mode), state: () => ({ mode, step: result ? result.step : steps.length, text: message()[1], cls: message()[0], running: running && mode !== "emg", emg: emg.step }) };
  }
  g.createGuide = createGuide;
})(globalThis);
