/* 동작 안내: 시험지의 동작사항을 순서대로 보여 주고, 다음 조작과 정상 결과를 알려 준다. */
const GUIDE_ON = { SS1: "K1", RUN_R: "K1 K4 MC1 MC3 T1 T2", RUN_F: "K2 K4 MC1 MC3 T2", SLOW: "K3 MC4" };

/* act: PB1/PB0=눌렀다 떼기, [입력, 값]=스위치 전환, wait=타이머 기다리기 · on: 여자되어야 할 계전기 · lamp: 켜져야 할 램프 */
const STEPS_1 = [
  { part: "가) 동작 조건", act: "init", on: "", lamp: "", text: "전원 공급 후 조건: EOCR ON(정상), SEN OFF, SS1~SS3 OFF" },

  { part: "나) 리액터(저전압) 기동", act: ["SS1", true], on: "K1", lamp: "", text: "SS1을 켜서 리액터 기동 모드를 선택하면 K1이 동작한다." },
  { act: "PB1", on: "K1 K4 MC1 MC2 T1", lamp: "PL1 PL2", text: "PB1을 누르면 전동기는 리액터에 의해 저전압으로 기동한다." },
  { act: "wait", timer: "T1", on: "K1 K4 MC1 MC2 MC3 T1 T2", lamp: "PL1 PL2 PL3", text: "T1 설정시간 후 MC3·T2가 동작하고 PL3이 켜진다(전전압 기동 완료)." },
  { act: "wait", timer: "T2", on: GUIDE_ON.RUN_R, lamp: "PL1 PL3", text: "T2 설정시간 후 MC2와 PL2가 꺼져 리액터 회로가 분리된다." },

  { part: "라) 정지 · 감속 (리액터 기동)", act: "PB0", on: "K1", lamp: "", text: "운전 중 PB0를 누르면 전동기는 정지한다." },
  { act: "PB1", on: GUIDE_ON.RUN_R, lamp: "PL1 PL3", text: "PB1을 다시 눌러 기동이 완료될 때까지(T1·T2) 기다린다." },
  { act: ["SS3", true], on: GUIDE_ON.SLOW, lamp: "PL4", text: "SS3을 켜면 K3이 동작해 운전이 풀리고, MC4·PL4로 감속 운전한다." },
  { act: ["SEN", true], on: "K3", lamp: "", text: "감속 중 리액터 과열을 감지(SEN ON)하면 MC4·PL4가 꺼져 일시 정지한다." },
  { act: ["SEN", false], on: GUIDE_ON.SLOW, lamp: "PL4", text: "과열 감지가 해제(SEN OFF)되면 다시 감속 운전한다." },
  { act: ["SS3", false], on: "K1", lamp: "", text: "SS3을 끈다. 감속이 끝나고 K1만 남는다." },
  { act: ["SS1", false], on: "", lamp: "", text: "SS1을 끈다. 모두 소자된다." },

  { part: "다) 전전압 기동", act: ["SS2", true], on: "K2", lamp: "", text: "SS2를 켜서 전전압 기동 모드를 선택하면 K2가 동작한다." },
  { act: "PB1", on: GUIDE_ON.RUN_F, lamp: "PL1 PL3", text: "PB1을 누르면 전동기는 전전압으로 기동한다." },

  { part: "라) 정지 · 감속 (전전압 기동)", act: "PB0", on: "K2", lamp: "", text: "운전 중 PB0를 누르면 전동기는 정지한다." },
  { act: "PB1", on: GUIDE_ON.RUN_F, lamp: "PL1 PL3", text: "PB1을 눌러 다시 운전한다." },
  { act: ["SS3", true], on: GUIDE_ON.SLOW, lamp: "PL4", text: "SS3을 켜면 감속 운전한다(K3·MC4·PL4)." },
  { act: ["SS3", false], on: "K2", lamp: "", text: "SS3을 끈다. K2만 남는다." },

  { part: "라) EOCR 동작", act: "PB1", on: GUIDE_ON.RUN_F, lamp: "PL1 PL3", text: "PB1을 눌러 전동기를 운전한다." },
  { act: ["trip", true], on: "", lamp: "PL0 BZ", text: "운전 중 과부하로 EOCR이 동작하면 모두 정지하고 BZ·PL0이 동작한다." },
  { act: ["trip", false], on: "K2", lamp: "", text: "EOCR을 RESET하면 BZ·PL0이 꺼지고 다시 운전할 수 있는 상태가 된다." }
];

/* 2번: T1 뒤에도 MC2가 그대로이고, 감속은 T2 설정시간 뒤에 시작한다 */
const R2 = "K1 K4 MC1 MC2 MC3 T1", F2_ON = "K2 K4 MC1 MC3", WAIT2 = "K3 T2", SLOW2 = "K3 MC4 T2";
const STEPS_2 = [
  { part: "가) 동작 조건", act: "init", on: "", lamp: "", text: "전원 공급 후 조건: EOCR ON(정상), SEN OFF, SS1~SS3 OFF" },

  { part: "나) 리액터(저전압) 기동", act: ["SS1", true], on: "K1", lamp: "", text: "SS1을 켜서 리액터 기동 모드를 선택하면 K1이 동작한다." },
  { act: "PB1", on: "K1 K4 MC1 MC2 T1", lamp: "PL1 PL2", text: "PB1을 누르면 전동기는 리액터에 의해 저전압으로 기동한다." },
  { act: "wait", timer: "T1", on: R2, lamp: "PL1 PL2 PL3", text: "T1 설정시간 후 MC3이 동작하고 PL3이 켜진다(전전압 기동 완료)." },

  { part: "라) 정지 · 감속 (리액터 기동)", act: "PB0", on: "K1", lamp: "", text: "운전 중 PB0를 누르면 전동기는 정지한다." },
  { act: "PB1", on: R2, lamp: "PL1 PL2 PL3", text: "PB1을 다시 눌러 기동이 완료될 때까지(T1) 기다린다." },
  { act: ["SS3", true], on: WAIT2, lamp: "", text: "SS3을 켜면 K3이 동작해 운전이 풀리고 T2가 시간을 잰다." },
  { act: "wait", timer: "T2", on: SLOW2, lamp: "PL4", text: "T2 설정시간 후 MC4·PL4가 동작해 감속 운전한다." },
  { act: ["SEN", true], on: WAIT2, lamp: "", text: "감속 중 리액터 과열을 감지(SEN ON)하면 MC4·PL4가 꺼져 일시 정지한다." },
  { act: ["SEN", false], on: SLOW2, lamp: "PL4", text: "과열 감지가 해제(SEN OFF)되면 다시 감속 운전한다." },
  { act: ["SS3", false], on: "K1", lamp: "", text: "SS3을 끈다. 감속이 끝나고 K1만 남는다." },
  { act: ["SS1", false], on: "", lamp: "", text: "SS1을 끈다. 모두 소자된다." },

  { part: "다) 전전압 기동", act: ["SS2", true], on: "K2", lamp: "", text: "SS2를 켜서 전전압 기동 모드를 선택하면 K2가 동작한다." },
  { act: "PB1", on: F2_ON, lamp: "PL1 PL3", text: "PB1을 누르면 전동기는 전전압으로 기동한다." },

  { part: "라) 정지 · 감속 (전전압 기동)", act: "PB0", on: "K2", lamp: "", text: "운전 중 PB0를 누르면 전동기는 정지한다." },
  { act: "PB1", on: F2_ON, lamp: "PL1 PL3", text: "PB1을 눌러 다시 운전한다." },
  { act: ["SS3", true], on: WAIT2, lamp: "", text: "SS3을 켜면 K3이 동작해 운전이 풀리고 T2가 시간을 잰다." },
  { act: "wait", timer: "T2", on: SLOW2, lamp: "PL4", text: "T2 설정시간 후 감속 운전한다(MC4·PL4)." },
  { act: ["SS3", false], on: "K2", lamp: "", text: "SS3을 끈다. K2만 남는다." },

  { part: "라) EOCR 동작", act: "PB1", on: F2_ON, lamp: "PL1 PL3", text: "PB1을 눌러 전동기를 운전한다." },
  { act: ["trip", true], on: "", lamp: "PL0 BZ", text: "운전 중 과부하로 EOCR이 동작하면 모두 정지하고 BZ·PL0이 동작한다." },
  { act: ["trip", false], on: "K2", lamp: "", text: "EOCR을 RESET하면 BZ·PL0이 꺼지고 다시 운전할 수 있는 상태가 된다." }
];
const GUIDE_STEPS = (typeof TASK !== "undefined" ? TASK : +(globalThis.MASTER_TASK || 1)) === 2 ? STEPS_2 : STEPS_1;

/* 2번 과제 PLC 동작: lamp는 켜져야 할 PL_A~E, bit는 PLC 비트, n·m은 설정값(D0000·D0001) */
const L = s => s.split("").map(c => "PL_" + c).join(" ");
const plcSteps = list => list.map(s => ({ plc: true, lamp: "", ...s }));
const PLC_STEPS_1 = plcSteps([
  { part: "PLC 1번 · 준비", act: "init", text: "전원 공급 후 SS_A~C를 모두 OFF로 둔다." },
  { act: ["SS_A", true], bit: "M0000", text: "SS_A를 켜면(SS_B는 OFF) PLC 1번 동작이 준비된다." },
  { part: "패턴 A", act: "PB_A", lamp: L("ABCDE"), text: "PB_A를 눌렀다 떼면 PL_A~E가 모두 켜진다." },
  { act: "wait", lamp: L("ACE"), text: "2초 뒤 PL_B·PL_D가 꺼진다." },
  { act: "wait", lamp: L("AE"), text: "6초 뒤 PL_C가 꺼진다." },
  { act: "wait", text: "10초 뒤 PL_A·PL_E까지 모두 꺼진다." },
  { part: "패턴 B", act: "PB_B", lamp: L("AE"), text: "PB_B를 눌렀다 떼면 PL_A·PL_E가 먼저 켜진다." },
  { act: "wait", lamp: L("ACE"), text: "4초 뒤 PL_C가 더해진다." },
  { act: "wait", lamp: L("ABCDE"), text: "8초 뒤 PL_B·PL_D가 더해진다." },
  { act: "wait", text: "10초 뒤 모두 꺼진다." },
  { part: "종료", act: "PB_B", lamp: L("AE"), text: "PB_B를 눌렀다 떼어 패턴 B를 다시 시작한다." },
  { act: "PB_C", text: "동작 중에 PB_C를 누르면 바로 모두 꺼진다." },
  { act: ["SS_A", false], text: "SS_A를 끈다. PLC 1번 동작이 끝난다." }
]);
const PLC_STEPS_2 = plcSteps([
  { part: "PLC 2번 · 준비", act: "init", text: "전원 공급 후 SS_A~C를 모두 OFF로 둔다." },
  { act: ["SS_B", true], bit: "M0010", n: 0, m: 0, text: "SS_B를 켜면(SS_A는 OFF) PLC 2번 동작이 준비된다." },
  { part: "횟수와 램프 수 설정", act: "PB_A", n: 1, m: 0, text: "PB_A를 눌렀다 떼면 반복 횟수 N이 1이 된다." },
  { act: "PB_A", n: 2, m: 0, text: "PB_A를 한 번 더 눌러 N을 2로 만든다." },
  { act: "PB_B", n: 2, m: 1, text: "PB_B를 눌렀다 떼면 램프 수 M이 1이 된다." },
  { act: "PB_B", n: 2, m: 2, text: "PB_B를 한 번 더 눌러 M을 2로 만든다." },
  { act: "PB_B", n: 2, m: 3, text: "PB_B를 한 번 더 눌러 M을 3으로 만든다." },
  { part: "순차 동작", act: "PB_C", lamp: L("A"), text: "PB_C를 누르면 PL_A부터 1초씩 켜지기 시작한다(1회차)." },
  { act: "wait", lamp: L("B"), text: "1초 뒤 PL_B가 켜진다." },
  { act: "wait", lamp: L("C"), text: "다시 1초 뒤 PL_C가 켜진다." },
  { act: "wait", lamp: L("A"), text: "2회차가 시작되어 PL_A가 켜진다." },
  { act: "wait", lamp: L("B"), text: "PL_B가 켜진다." },
  { act: "wait", lamp: L("C"), text: "PL_C가 켜진다." },
  { act: "wait", n: 2, m: 3, text: "2회를 마치면 모두 꺼진다. N·M 설정값은 남는다." },
  { part: "초기화", act: ["SS_C", true], n: 2, m: 3, text: "SS_C를 켠다." },
  { act: ["SS_C", false], n: 0, m: 0, text: "SS_C를 끄는 순간 N·M이 0으로 초기화된다." },
  { act: ["SS_B", false], n: 0, m: 0, text: "SS_B를 끈다. PLC 2번 동작이 끝난다." }
]);

const PLC_LAMPS = ["PL_A", "PL_B", "PL_C", "PL_D", "PL_E"];
const GUIDE_LAMPS = ["PL0", "PL1", "PL2", "PL3", "PL4", "BZ"];
const guideName = act => act[0] === "trip" ? (act[1] ? "EOCR 트립" : "EOCR 복귀") : `${act[0]} ${act[1] ? "ON" : "OFF"}`;
const sameSet = (text, list) => { const want = text.split(" ").filter(Boolean); return want.length === list.length && want.every(n => list.includes(n)); };
// 지금 기계 상태가 이 단계의 정상 결과와 같은지
const plcWord = (m, d) => m.plc?.words[d] || 0;
const guideMatch = (step, m) => {
  if (m.short) return false;
  if (!step.plc) return sameSet(step.on, Object.keys(m.on).filter(k => m.on[k])) && sameSet(step.lamp, GUIDE_LAMPS.filter(k => m.out[k]));
  return sameSet(step.lamp, PLC_LAMPS.filter(k => m.out[k])) && (!step.bit || !!m.plc?.bits[step.bit]) &&
    (step.n === undefined || plcWord(m, "D0000") === step.n) && (step.m === undefined || plcWord(m, "D0001") === step.m);
};
const isButton = act => typeof act === "string" && act.startsWith("PB");

/* host: 패널 자리, m: Machine, refresh: 화면 갱신, targets(key): 깜박일 화면 요소들, sets: 골라 보는 안내 묶음 */
function makeGuide(host, m, refresh, targets, sets = { "시퀀스": GUIDE_STEPS }) {
  const names = Object.keys(sets);
  let steps = sets[names[0]], items = [];
  host.classList.add("rg");
  host.innerHTML = `<div class="rg-head"><b>📋 동작 안내</b><button type="button" class="rg-reset">↺ 처음부터</button></div>
    ${names.length > 1 ? `<div class="rg-sets">${names.map((n, i) => `<button type="button" data-set-name="${n}"${i ? "" : ' class="on"'}>${n}</button>`).join("")}</div>` : ""}
    <div class="rg-now" aria-live="polite"></div>
    <ol class="rg-list"></ol>`;
  const now = host.querySelector(".rg-now"), list = host.querySelector(".rg-list");
  const build = () => {
    list.innerHTML = steps.map((s, i) => `${s.part ? `<li class="rg-part">${s.part}</li>` : ""}<li data-step="${i}"><i>${i || "★"}</i><span>${s.text}</span></li>`).join("");
    items = [...list.querySelectorAll("[data-step]")];
  };
  build();
  let at = 0, pressed = false, matched = 0, since = 0, shown = -1, html = "", marked = [];

  const go = i => { at = i; pressed = false; matched = since = 0; };
  const update = () => {
    const t = performance.now(), powered = m.in.power;
    if (!powered && at) go(0);
    let step = steps[at];
    const momentary = step && isButton(step.act);
    if (momentary && m.in[step.act]) pressed = true;
    // 버튼을 오래 눌러 타이머가 먼저 지나간 경우: 맞는 기다리기 단계로 건너뛴다.
    if (momentary && pressed) {
      for (let j = at + 1; steps[j]?.act === "wait"; j++) if (guideMatch(steps[j], m)) { go(j); step = steps[j]; break; }
    }
    let acted = false;
    if (step) {
      if (step.act === "init") acted = !Object.keys(m.in).some(k => k !== "power" && m.in[k]);
      else if (step.act === "wait") acted = true;
      else if (Array.isArray(step.act)) acted = m.in[step.act[0]] === step.act[1];
      else acted = pressed && !m.in[step.act];
    }
    const ok = powered && acted && guideMatch(step, m);
    matched = ok ? matched || t : 0;
    since = powered && acted && !ok ? since || t : 0;
    if (matched && t - matched >= 500) { go(at + 1); return update(); }

    const next = !powered ? "power" : !step || acted || step.act === "init" ? "" : Array.isArray(step.act) ? step.act[0] : step.act;
    marked.forEach(n => n.classList.remove("rg-next"));
    marked = next ? targets(next) : [];
    marked.forEach(n => n.classList.add("rg-next"));

    let body;
    if (!powered) body = `<strong>전원을 투입하세요.</strong><button type="button" class="rg-press" data-go="power">👆 전원</button>`;
    else if (!step) body = `<strong>🎉 모든 동작을 확인했습니다!</strong>`;
    else {
      const running = step.plc && step.act === "wait" && ["M0001", "M0002", "M0012"].some(d => m.plc?.bits[d]);
      const busy = !step.plc && (["T1", "T2"].find(n => n === step.timer && m.on[n] && m.elapsed[n] < m.set[n]) ||
        (step.act !== "wait" && acted && ["T1", "T2"].find(n => m.on[n] && m.elapsed[n] < m.set[n])));
      const name = next ? (Array.isArray(step.act) ? guideName(step.act) : `${step.act} 누르기`) : "";
      const head = step.act === "init" ? `<strong>${step.plc ? "SS_A~C를 모두 끄세요." : "SS1~SS3·SEN을 끄고 EOCR을 정상으로 두세요."}</strong>`
        : next ? `<strong>${name}</strong><button type="button" class="rg-press" data-go="${next}">👆 ${name}</button>`
        : running ? `<strong>⏳ 다음 램프 변화를 기다리기</strong>`
        : busy ? `<strong>⏳ ${busy} 설정시간 기다리기 — ${(m.set[busy] - m.elapsed[busy]).toFixed(1)}초</strong>`
        : `<strong>👀 동작 상태를 확인하세요.</strong>`;
      const want = (step.on || "").split(" ").filter(Boolean), lamps = step.lamp.split(" ").filter(Boolean);
      const title = `<small>${at ? `${at}번 동작` : "시작 전"}</small>${head}`;
      if (step.plc) body = `${title}
        <div class="rg-lamps"><span>램프</span>${PLC_LAMPS.map(n => `<em class="${lamps.includes(n) ? "lit" : ""}" style="--c:#fef9c3">${n}</em>`).join("")}</div>
        ${step.n === undefined ? "" : `<div class="rg-lamps"><span>설정</span><em class="lit" style="--c:#fde047">N = ${step.n}</em><em class="lit" style="--c:#fde047">M = ${step.m}</em></div>`}`;
      else body = `${title}
        <div class="rg-lamps"><span>계전기</span>${want.length ? want.map(n => `<em class="lit" style="--c:#fde047">${n}</em>`).join("") : "<em>모두 소자</em>"}</div>
        <div class="rg-lamps"><span>램프</span>${GUIDE_LAMPS.map(n => `<em class="${lamps.includes(n) ? "lit" : ""}" style="--c:${n === "BZ" ? "#fbbf24" : "#f87171"}">${n}</em>`).join("")}</div>`;
      if (since && t - since > 1500 && !busy && !running) body += `<p class="rg-warn">⚠ 결과가 다릅니다. ${m.short ? "합선입니다. " : ""}배선과 다른 스위치 상태를 확인하거나 [↺ 처음부터]를 누르세요.</p>`;
    }
    if (body !== html) now.innerHTML = html = body;
    if (shown !== at) {
      shown = at;
      items.forEach((li, i) => { li.className = i < at ? "done" : i === at ? "cur" : ""; });
      const cur = items[Math.min(at, items.length - 1)];
      list.scrollTop = cur.offsetTop - 40;
    }
  };
  // 안내 카드의 버튼: 누름버튼은 누르는 동안(손을 떼면 조작 버튼 쪽에서 풀어 준다), 나머지는 전환
  const act = key => { m.in[key] = isButton(key) ? true : !m.in[key]; refresh(); };
  now.addEventListener("pointerdown", e => {
    const b = e.target.closest("[data-go]");
    if (b) { e.preventDefault(); act(b.dataset.go); }
  });
  now.addEventListener("click", e => { // 키보드
    const b = e.target.closest("[data-go]");
    if (!b || e.detail) return;
    const key = b.dataset.go;
    act(key);
    if (isButton(key)) { m.in[key] = false; refresh(); }
  });
  const reset = () => {
    Object.keys(m.in).forEach(k => { if (k !== "power") m.in[k] = false; });
    m.reset(); go(0); shown = -1; refresh();
  };
  host.querySelector(".rg-reset").addEventListener("click", reset);
  host.querySelectorAll("[data-set-name]").forEach(b => b.addEventListener("click", () => {
    host.querySelectorAll("[data-set-name]").forEach(x => x.classList.toggle("on", x === b));
    steps = sets[b.dataset.setName];
    build();
    html = "";
    reset();
  }));
  return { update, restart: () => { go(0); shown = -1; html = ""; } };
}
if (typeof module !== "undefined") module.exports = { GUIDE_STEPS, PLC_STEPS_1, PLC_STEPS_2, guideMatch };
