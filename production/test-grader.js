require("./rig.js"); require("./grader.js");
const map = {};
for (const [k] of RIG_IN) map["in." + k] = "I_" + k;
for (const [k] of RIG_OUT) map["out." + k] = "O_" + k;
const single = m => { for (const k of ["supR", "prcR", "trfR", "ejR"]) delete m["out." + k]; return m; };

function controller(flaw = {}) {
  const bit = {}, live = { contact: [] };
  let time = 0, job = null, wake = () => true, stopped = false, release = null, red = 0, pb = {};
  const I = k => bit["I_" + k], O = (k, v) => { bit["O_" + k] = v; };
  const move = (k, fwd) => { O(k + "A", fwd); if (k + "R" in ports) O(k + "R", !fwd); };
  const ports = { supR: 1, prcR: 1, trfR: 1, ejR: 1 };
  const until = f => f, after = ms => { let end; return () => { if (end === undefined) end = time + ms; return time >= end; }; };
  let yellow = null, testing = false;

  function* test() {
    move("prc", true); yield until(() => I("prcD"));
    move("ej", true); yield until(() => I("ejF"));
    move("trf", true); yield until(() => I("trfF"));
    O("green", true); yield after(flaw.shortDelay ? 500 : 2000); O("green", false);
    move("trf", false); move("ej", false); yield until(() => I("trfB") && I("ejB"));
    move("prc", false); yield until(() => I("prcU"));
    O("yellow", true); move("sup", true); yield until(() => I("supF"));
    move("sup", false); yield until(() => I("supB")); O("yellow", false);
  }
  function* piece(times) {
    move("sup", true); yield until(() => I("supF"));
    O("motor", true); yield after(1000);
    for (let n = 0; n < times; n++) {
      move("prc", true); yield until(() => I("prcD"));
      yield after(2000);
      move("prc", false); yield until(() => I("prcU"));
    }
    O("motor", false);
    move("sup", false); yield until(() => I("supB"));
    move("trf", true); yield until(() => I("trfF"));
    move("trf", false); yield until(() => I("trfB"));
    O("conv", true);
    let metal = false;
    yield until(() => { if (I("ind")) metal = true; return I("cap"); });
    yellow = metal ? "on" : flaw.noBlink ? "on" : "blink";
    if (metal && !flaw.noEject) {
      yield after(2100);
      move("ej", true); yield until(() => I("ejF"));
      move("ej", false); yield until(() => I("ejB"));
    } else yield after(3500);
    O("conv", false); O("yellow", false); yellow = null;
  }
  function* continuous() { do yield* piece(flaw.once ? 1 : 2); while (I("mag")); }

  function scan(ms) {
    time += ms;
    const edge = k => I(k) && !pb[k];
    const press = { pb1: edge("pb1"), pb2: edge("pb2"), pb3: edge("pb3") };
    for (const k in press) pb[k] = I(k);

    if (I("emg") && !flaw.noEmergency) {
      if (!stopped) { stopped = true; red = time; }
      release = null;
      O("motor", false); O("conv", false); O("green", false); O("yellow", false);
      O("red", (time - red) % 1000 < 500);
      return;
    }
    if (stopped) {
      if (release === null) release = time;
      O("red", (time - red) % 1000 < 500); O("motor", false); O("conv", false);
      if (time - release < 2000) return;
      stopped = false; job = null; testing = false; yellow = null; O("red", false); O("yellow", false);
      for (const k of ["sup", "prc", "trf", "ej"]) move(k, false);
    }
    if (!job) {
      const make = press.pb1 ? test() : press.pb2 && I("mag") ? piece(1) : press.pb3 && I("mag") ? continuous() : null;
      if (make) { job = make; testing = press.pb1; wake = () => true; }
    }
    while (job && wake()) { const { done, value } = job.next(); if (done) { job = null; testing = false; } else { wake = value; if (!wake()) break; } }
    if (yellow) O("yellow", yellow === "on" || time % 1000 < 500);
    if (!testing) O("green", !!I("mag"));
  }
  return { bit, live, scan };
}

const check = (name, ok) => { console.log(ok ? "✓" : "✗", name); if (!ok) process.exitCode = 1; };
function result(flaw, m = map, verbose) {
  const items = [...grade({ makePlc: () => controller(flaw), map: m, beltTime: 5000 })];
  if (verbose) for (const i of items) for (const c of i.checks) if (!c.ok) console.log("   ", i.title, c.text, c.hints || "");
  return items.map(i => i.checks.every(c => c.ok) ? 1 : 0).join("");
}
const t = Date.now();
check("모범 동작은 6항목 모두 통과", result({}, map, true) === "111111");
check("지연시간 부족 → 테스트동작만 실패", result({ shortDelay: true }) === "011111");
check("점멸 없음 → 부가조건1만 실패", result({ noBlink: true }) === "111011");
check("가공 1회 → 부가조건2만 실패", result({ once: true }) === "111101");
check("비상정지 없음 → 부가조건3만 실패", result({ noEmergency: true }) === "111110");
check("배출 없음 → 단속·연속 실패, 부가조건 잠김", result({ noEject: true }) === "100000");
check("아무것도 안 함 → 전부 실패", result({}, {}) === "000000");
console.log(`(${((Date.now() - t) / 1000).toFixed(1)}초)`);

// 예시 정답 레더는 실제 실행기로 6항목을 모두 통과해야 한다
require("./plc.js"); require("./example.js");
{
  const ex = exampleProgram();
  for (const speed of [5000]) {
    const items = [...grade({ makePlc: () => createPlc(ex.prog), prog: ex.prog, map: ex.map, beltTime: speed })];
    for (const i of items) for (const c of i.checks) if (!c.ok) console.log("   ", i.title, c.text, c.hints || "");
    check("예시 정답 레더 6항목 통과", items.every(i => i.checks.every(c => c.ok)));
  }
}
