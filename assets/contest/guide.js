/* 동작 안내: 시험지의 동작사항을 순서대로 보여 주고, 다음 조작과 정상 결과를 알려 준다. */
/* act: PB…=눌렀다 떼기, [입력, 값]=스위치 전환, wait=기다리기 · on: 여자되어야 할 계전기 · lamp: 켜져야 할 램프 */
const G23 = typeof YEAR !== "undefined" ? YEAR === "23" : process.env.CONTEST_YEAR === "23";
const R1 = "X1 T1 MC1", R2 = "X2 T2 MC2";
const GUIDE_STEPS = G23 ? [
  { part: "가) 동작 조건", act: "init", on: "", lamp: "", text: "전원 공급 후 조건: EOCR 정상, PLC용 스위치 SS_A는 OFF" },
  { part: "나) 순차 운전", act: "PB1", on: "X1 T1 MC1", lamp: "RL1", text: "PB1을 누르면 X1·T1이 여자되고 MC1이 동작해 M1이 회전하고 RL1이 켜진다." },
  { act: "wait", timer: "T1", on: "X1 T1 X2 MC2", lamp: "RL2", text: "T1 설정시간 후 X2가 여자되어 M1은 멈추고, MC2가 동작해 M2가 회전하고 RL2가 켜진다." },
  { part: "정지", act: "PB0", on: "", lamp: "", text: "PB0를 누르면 모든 동작이 정지한다." },
  { part: "다) EOCR 동작", act: "PB1", on: "X1 T1 MC1", lamp: "RL1", text: "PB1을 눌러 M1을 다시 기동한다." },
  { act: "wait", timer: "T1", on: "X1 T1 X2 MC2", lamp: "RL2", text: "T1 설정시간 후 M2가 회전한다." },
  { act: ["trip", true], on: "FR", lamp: "BZ", text: "운전 중 EOCR이 동작하면 전동기는 정지하고, 플리커릴레이 FR이 여자되어 부저(BZ)가 끊어졌다 이어졌다 울린다." },
  { act: ["trip", false], on: "", lamp: "", text: "EOCR을 RESET하면 부저가 멈추고 초기 상태로 돌아간다." }
] : [
  { part: "가) 동작 조건", act: "init", on: "", lamp: "", text: "전원 공급 후 조건: EOCR 정상, PLC용 스위치 SS_A~C는 OFF" },
  { part: "나) M1 운전", act: "PB1", on: "X1 T1", lamp: "", text: "PB1을 누르면 릴레이 X1과 타이머 T1이 여자된다." },
  { act: "wait", timer: "T1", on: R1, lamp: "RL1", text: "T1 설정시간 후 MC1이 동작해 M1이 회전하고 RL1이 켜진다." },
  { part: "M2 운전 (후입력 우선)", act: "PB2", on: "X2 T2", lamp: "", text: "PB2를 누르면 M1은 멈추고 X2·T2가 여자된다." },
  { act: "wait", timer: "T2", on: R2, lamp: "RL2", text: "T2 설정시간 후 MC2가 동작해 M2가 회전하고 RL2가 켜진다." },
  { act: "PB1", on: "X1 T1", lamp: "", text: "다시 PB1을 누르면 M2는 멈추고 X1·T1이 여자된다." },
  { act: "wait", timer: "T1", on: R1, lamp: "RL1", text: "T1 설정시간 후 M1이 다시 회전한다." },
  { part: "리셋", act: "PB0", on: "", lamp: "", text: "PB0를 누르면 모든 동작이 리셋된다." },
  { part: "다) EOCR 동작", act: "PB2", on: "X2 T2", lamp: "", text: "PB2를 눌러 M2를 기동한다." },
  { act: "wait", timer: "T2", on: R2, lamp: "RL2", text: "T2 설정시간 후 M2가 회전한다." },
  { act: ["trip", true], on: "", lamp: "BZ", text: "운전 중 과전류로 EOCR이 동작하면 전동기는 정지하고 부저(BZ)가 울린다." },
  { act: ["trip", false], on: "", lamp: "", text: "EOCR을 RESET하면 제어회로는 초기 상태로 돌아간다." }
];

const L = s => s.split("").map(c => "PL_" + c).join(" ");
const plcSteps = list => list.map(s => ({ plc: true, lamp: "", ...s }));
const PLC_STEPS_1 = plcSteps(G23 ? [
  { part: "타임차트 1 · 준비", act: "init", text: "전원 공급 후 SS_A를 OFF(좌측)로 둔다. 타임차트 1 동작이 선택된다." },
  { part: "A 구간", act: "PB_A", lamp: L("A"), text: "PB_A를 누르면 PL_A부터 1초씩 점등한다." },
  { act: "wait", lamp: L("B"), text: "1초 뒤 PL_B" },
  { act: "wait", lamp: L("C"), text: "다시 1초 뒤 PL_C. 이 순서를 반복한다." },
  { act: "PB_C", text: "PB_C를 누르면 초기화된다." },
  { part: "B 구간", act: "PB_B", lamp: L("C"), text: "PB_B를 누르면 PL_C부터 1초씩 점등한다." },
  { act: "wait", lamp: L("B"), text: "1초 뒤 PL_B" },
  { act: "wait", lamp: L("A"), text: "다시 1초 뒤 PL_A. 이 순서를 반복한다." },
  { part: "선택 전환", act: ["SS_A", true], lamp: L("C"), text: "SS_A를 ON(우측)으로 돌리면 초기화되고, 타임차트 2가 선택되어 PL_C만 켜진다." },
  { act: ["SS_A", false], text: "SS_A를 OFF로 되돌린다. 타임차트 1 확인이 끝난다." }
] : [
  { part: "PLC 과제 1 · 준비", act: "init", text: "전원 공급 후 SS_A~C를 모두 OFF로 둔다." },
  { act: ["SS_A", true], text: "SS_A를 켠다(SS_B는 OFF). 과제 1 동작이 선택된다." },
  { part: "A 구간", act: "PB_A", lamp: L("AE"), text: "PB_A를 누르면 PL_A·E부터 1초씩 점등한다." },
  { act: "wait", lamp: L("BD"), text: "1초 뒤 PL_B·D" },
  { act: "wait", lamp: L("C"), text: "다시 1초 뒤 PL_C. 이 순서를 반복한다." },
  { act: "PB_C", text: "PB_C를 누르면 초기화된다." },
  { part: "B 구간", act: "PB_B", lamp: L("C"), text: "PB_B를 누르면 PL_C부터 1초씩 점등한다." },
  { act: "wait", lamp: L("BD"), text: "1초 뒤 PL_B·D" },
  { act: "wait", lamp: L("AE"), text: "다시 1초 뒤 PL_A·E. 이 순서를 반복한다." },
  { act: ["SS_B", true], text: "SS_B를 켜면 초기화된다." },
  { act: ["SS_B", false], text: "SS_B를 끈다." },
  { act: ["SS_A", false], text: "SS_A를 끈다. 과제 1 확인이 끝난다." }
]);
const PLC_STEPS_2 = plcSteps(G23 ? [
  { part: "타임차트 2 · 준비", act: "init", text: "전원 공급 후 SS_A를 OFF(좌측)로 둔다." },
  { act: ["SS_A", true], lamp: L("C"), text: "SS_A를 ON(우측)으로 돌린다. PL_C가 켜진다." },
  { part: "횟수 입력 m=3, n=2", act: "PB_A", lamp: L("C"), text: "PB_A 1번째 (m=1)" },
  { act: "PB_A", lamp: L("C"), text: "PB_A 2번째 (m=2)" },
  { act: "PB_A", lamp: L("C"), text: "PB_A 3번째 (m=3)" },
  { act: "PB_B", lamp: L("C"), text: "PB_B 1번째 (n=1)" },
  { act: "PB_B", lamp: L("C"), text: "PB_B 2번째 (n=2)" },
  { part: "실행", act: "PB_C", lamp: L("A"), text: "PB_C를 눌렀다 떼는 순간(하강 엣지) PL_A가 3초 켜지고 PL_C는 꺼진다." },
  { act: "wait", lamp: L("B"), text: "3초 뒤 PL_A가 꺼지고 PL_B가 2초 켜진다." },
  { act: "wait", lamp: L("C"), text: "2초 뒤 PL_B가 꺼지고 PL_C가 다시 켜진다." },
  { part: "초기화", act: ["SS_A", false], text: "SS_A를 OFF로 돌리면 m, n이 지워진다. 타임차트 2 확인이 끝난다." }
] : [
  { part: "PLC 과제 2 · 준비", act: "init", text: "전원 공급 후 SS_A~C를 모두 OFF로 둔다." },
  { act: ["SS_B", true], lamp: L("CD"), text: "SS_B를 켠다(SS_A는 OFF). PL_C·D가 켜진다." },
  { part: "횟수 입력 m=3, n=2", act: "PB_A", lamp: L("CD"), text: "PB_A 1번째 (m=1)" },
  { act: "PB_A", lamp: L("CD"), text: "PB_A 2번째 (m=2)" },
  { act: "PB_A", lamp: L("CD"), text: "PB_A 3번째 (m=3)" },
  { act: "PB_B", lamp: L("CD"), text: "PB_B 1번째 (n=1)" },
  { act: "PB_B", lamp: L("CD"), text: "PB_B 2번째 (n=2)" },
  { part: "실행", act: "PB_C", lamp: L("ADE"), text: "PB_C를 눌렀다 떼는 순간(하강 엣지) PL_A가 3초 켜진다. PL_C는 꺼지고 PL_E가 켜진다." },
  { act: "wait", lamp: L("BCE"), text: "3초 뒤 PL_A가 꺼지고 PL_B가 2초 켜진다. PL_D는 꺼진다." },
  { act: "wait", lamp: L("CD"), text: "2초 뒤 PL_B가 꺼지고 PL_C·D만 남는다." },
  { part: "초기화", act: ["SS_C", true], lamp: L("CD"), text: "SS_C를 켜면 m, n이 지워진다." },
  { act: ["SS_C", false], lamp: L("CD"), text: "SS_C를 끈다." },
  { act: ["SS_B", false], text: "SS_B를 끈다. 과제 2 확인이 끝난다." }
]);

const PLC_LAMPS = G23 ? ["PL_A", "PL_B", "PL_C"] : ["PL_A", "PL_B", "PL_C", "PL_D", "PL_E"];
const GUIDE_LAMPS = ["RL1", "RL2", "BZ"];
const guideName = act => act[0] === "trip" ? (act[1] ? "EOCR 트립" : "EOCR 복귀") : `${act[0]} ${act[1] ? "ON" : "OFF"}`;
const sameSet = (text, list) => { const want = text.split(" ").filter(Boolean); return want.length === list.length && want.every(n => list.includes(n)); };
const guideMatch = (step, m) => {
  if (m.short) return false;
  if (!step.plc) return sameSet(step.on, Object.keys(m.on).filter(k => m.on[k])) && sameSet(step.lamp, GUIDE_LAMPS.filter(k => m.out[k]));
  return sameSet(step.lamp, PLC_LAMPS.filter(k => m.out[k]));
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
    // PLC 안내는 뒤 단계의 램프가 지금과 같을 수 있어 건너뛰지 않는다
    if (momentary && pressed && !step.plc) {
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
      const running = step.plc && step.act === "wait" && ["M00001", "M00002", "M00102"].some(d => m.plc?.bits[d]);
      const busy = !step.plc && (TIMERS.find(n => n === step.timer && m.on[n] && m.elapsed[n] < m.set[n]) ||
        (step.act !== "wait" && acted && TIMERS.find(n => m.on[n] && m.elapsed[n] < m.set[n])));
      const name = next ? (Array.isArray(step.act) ? guideName(step.act) : `${step.act} 누르기`) : "";
      const head = step.act === "init" ? `<strong>${step.head || (step.plc ? (G23 ? "SS_A를 끄세요." : "SS_A~C를 모두 끄세요.") : `${G23 ? "SS_A" : "SS_A~C"}를 끄고 EOCR을 정상으로 두세요.`)}</strong>`
        : next ? `<strong>${name}</strong><button type="button" class="rg-press" data-go="${next}">👆 ${name}</button>`
        : running ? `<strong>⏳ 다음 램프 변화를 기다리기</strong>`
        : busy ? `<strong>⏳ ${busy} 설정시간 기다리기 — ${(m.set[busy] - m.elapsed[busy]).toFixed(1)}초</strong>`
        : `<strong>👀 동작 상태를 확인하세요.</strong>`;
      const want = (step.on || "").split(" ").filter(Boolean), lamps = step.lamp.split(" ").filter(Boolean);
      const title = `<small>${at ? `${at}번 동작` : "시작 전"}</small>${head}`;
      if (step.plc) body = `${title}
        <div class="rg-lamps"><span>램프</span>${PLC_LAMPS.map(n => `<em class="${lamps.includes(n) ? "lit" : ""}" style="--c:#fef9c3">${n}</em>`).join("")}</div>
        `;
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
