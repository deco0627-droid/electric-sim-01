/* 수업과제 검사: node test-lesson.js [추가 과제 파일] — 예시 정답이 손으로 적은 기대값과 맞는지, 틀린 레더를 잡아내는지 */
for (const f of ["example", "plc", "board", "tasks"]) require("./" + f + ".js");
if (process.argv[2]) require(require("path").resolve(process.argv[2]));
let bad = 0;
const fail = s => { bad++; console.log("✗ " + s); };
for (const [kind, list] of [["수업", LESSON_TASKS], ["추가", globalThis.EXTRA_TASKS || []]]) for (const raw of list) {
  const task = prepareTask(raw), name = `${kind} ${raw.id} ${raw.title}`, before = bad, outs = BOARD_OUT.map(o => o[0]);
  for (const s of task.scenes) for (const [t, want] of Object.entries(s.on)) if (want !== null) {
    const got = outs.filter(k => task.use.includes(k) && waveAt(s.waves[k], t * 1000)).join(" "), w = outs.filter(k => want.split(" ").includes(k)).join(" ");
    const loose = x => x.split(" ").filter(k => !(raw.blink || []).includes(k)).join(" ");
    if (loose(got) !== loose(w)) fail(`${name} / ${s.name} ${t}초: [${got}] ≠ [${w}]`);
  }
  const run = rungs => gradeTask(task, () => createPlc(taskLadder({ ...raw, rungs })), BOARD_MAP);
  if (!run(raw.rungs).every(s => s.ok)) fail(name + ": 예시 정답이 통과하지 못함");
  const used = new Set(JSON.stringify(raw.rungs).match(/[A-Z]+[A-Z0-9]*/g));
  for (const k of raw.use) if (!used.has(k) && !/^LS/.test(k)) fail(`${name}: ${k}를 쓰지 않음`);
  for (const k of [...Object.keys(BOARD_INFO)]) if (used.has(k) && !raw.use.includes(k)) fail(`${name}: 목록에 없는 ${k} 사용`);
  // 한 단씩 빼거나 타이머·카운터 값을 바꾸면 반드시 틀려야 한다
  raw.rungs.forEach((r, i) => { if (run(raw.rungs.filter((_, j) => j !== i)).every(s => s.ok)) fail(`${name}: ${i + 1}번째 단을 빼도 통과`); });
  const text = JSON.stringify(raw.rungs);
  for (const m of text.matchAll(/(TON|TOFF|CTU),(\w+),(\d+)/g)) { const n = m[1] === "CTU" ? +m[3] + 1 : +m[3] + (raw.blink ? 15 : 5); if (run(JSON.parse(text.replace(m[0], `${m[1]},${m[2]},${n}`))).every(s => s.ok)) fail(`${name}: ${m[0]} → ${n}이어도 통과`); }
  if (bad === before) console.log("✓ " + name);
}
console.log(bad ? `✗ ${bad}건` : "모두 통과"); process.exitCode = bad ? 1 : 0;
