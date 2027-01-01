/* 편집기 검사: node test-editor.js — 키 입력으로 레더를 만들고, 과제 예시 정답을 옮겨 와도 똑같이 통과하는지 */
for (const f of ["example", "plc", "board", "tasks", "ladder", "editor"]) require("./" + f + ".js");
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
let bad = 0; const check = (name, ok) => { if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name); };
// 화면 없이 돌리기 위한 가짜 요소
const el = () => ({ hidden: false, value: "", textContent: "", innerHTML: "", dataset: {}, classList: { toggle() {} }, focus() {}, select() {}, setAttribute() {}, removeAttribute() {}, querySelector: () => el(), addEventListener(t, f) { this["on" + t] = f; } });
const parts = {}, part = s => parts[s] = parts[s] || Object.assign(el(), s === ".edAsk" ? { input: el(), span: el(), querySelector(q) { return q === "input" ? this.input : this.span; } } : {});
const acts = ["cut", "copy", "paste", "a", "b", "up", "down", "hline", "vline", "coil", "set", "rst", "func", "note", "insCell", "delCell", "insRow", "delRow", "del", "undo"].map(a => Object.assign(el(), { dataset: { act: a } }));
const bar = { hidden: false, querySelector: part, querySelectorAll: () => acts };
const host = Object.assign(el(), { scrollTop: 0, scrollLeft: 0, querySelector: () => null });
globalThis.liveLadder = () => ({});
host.querySelector = s => s === "svg" ? { insertAdjacentHTML() {} } : null;
const map = { ...BOARD_MAP };
let task = prepareTask(LESSON_TASKS[1]);
const ed = createEditor({ host, bar, table: el(), keysOf: () => task.use, getMap: () => map, setAddr() {}, onChange() {} });
const press = (key, more = {}) => host.onkeydown({ key, preventDefault() {}, stopPropagation() {}, ...more });
const enter = text => { part(".edAsk").input.value = text; part(".edAsk").onsubmit({ preventDefault() {}, target: part(".edAsk") }); };
const grade = () => gradeTask(task, () => createPlc(ed.program()), map).every(s => s.ok);

// 과제 2 (자기유지)를 키보드로 입력
ed.open("t2", true);
press("F3"); enter("PB1"); press("F4"); enter("p1"); press("F9"); enter("MC");
press("F3"); enter("MC");                       // 둘째 줄: 자기유지 접점
press("ArrowUp"); press("F6");                  // 첫 줄 2번째 칸 왼쪽에 세로선
press("ArrowDown"); press("ArrowDown"); press("Home");
press("F3"); enter("mc"); press("F9"); enter("GL");
press("F4"); enter("P00015"); press("F9"); enter("RL");
check("키 입력으로 만든 자기유지 회로가 과제 2를 통과", grade());
check("검사에서 문제 없음", ed.check().length === 0);
const p = ed.program();
check("주소로 바뀜", p.contacts[0].dev === "P00000" && p.contacts[1].dev === "P00001" && p.outputs[0].text === "P00015");
check("브라우저에 저장됨", !!mem["production-lesson-prog-t2"]);
press("z", { ctrlKey: true }); check("되돌리기", ed.program().outputs.length === p.outputs.length - 1);

// 명령과 잘못된 입력
ed.open("e1", false);
press("F3"); enter("PB1"); press("F10"); enter("TON T1 50"); press("F3"); enter("T1"); press("F10"); enter("MOV 5 D0");
check("TON과 MOV", ed.program().outputs.map(o => o.text).join("|") === "TON,T0001,50|MOV,5,D00000");
press("F3"); enter("D0"); check("D 접점은 거절", ed.program().contacts.length === 2 && part(".msg").textContent.includes("접점"));
press("Escape"); part(".edAsk").onkeydown({ key: "Escape", preventDefault() {} });
press("End"); press("F9"); enter("T1"); check("타이머를 코일로 쓰면 거절", ed.program().outputs.length === 2);
part(".edAsk").onkeydown({ key: "Escape", preventDefault() {} });
press("F9"); enter("M1"); check("접점 없는 출력을 알려 줌", ed.check().some(s => s.includes("접점 없이")));
check("저장하지 않는 과제", !mem["production-lesson-prog-e1"]);

// Ctrl+방향키로 선 긋기: 자기유지 회로
task = prepareTask(LESSON_TASKS[1]); ed.open("y2", false);
press("F3"); enter("PB1"); press("F4"); enter("PB2"); press("F9"); enter("MC"); press("F3"); enter("MC");
press("ArrowUp"); press("ArrowDown", { ctrlKey: true }); check("Ctrl+↓ 세로선", ed.program().links.length === 1);
press("ArrowUp"); press("ArrowDown", { ctrlKey: true }); check("다시 하면 지워짐", ed.program().links.length === 0);
press("ArrowUp"); press("ArrowDown", { ctrlKey: true }); press("ArrowUp", { ctrlKey: true }); check("Ctrl+↑도 지움", ed.program().links.length === 0);
press("ArrowDown"); press("ArrowUp", { ctrlKey: true }); check("Ctrl+↑도 그음", ed.program().links.join !== undefined && ed.program().links[0].row === 0);
press("End"); press("Home"); for (let i = 0; i < 9; i++) press("ArrowDown"); for (let i = 0; i < 4; i++) press("ArrowRight");
press("ArrowRight", { ctrlKey: true }); press("ArrowRight", { ctrlKey: true }); check("Ctrl+→ 가로선", ed.program().wires.filter(w => w.row >= 9 && w.to - w.from === 1).length === 2);
press("ArrowLeft", { ctrlKey: true }); press("ArrowLeft", { ctrlKey: true }); check("Ctrl+← 로 지움", ed.program().wires.filter(w => w.row >= 9).length === 0);
press("Home"); for (let i = 0; i < 20; i++) press("ArrowUp"); press("ArrowDown"); press("ArrowDown"); press("F3"); enter("MC"); press("F9"); enter("GL"); press("F4"); enter("MC"); press("F9"); enter("RL");
check("선을 그어 만든 회로가 과제 2 통과", grade() && !ed.check().length);
press("F3"); enter("P20"); press("F9"); enter("M7"); check("연결 안 된 주소 알림", ed.check().some(s => s.includes("P00020")));

// 칸 삽입·삭제 (Ctrl+I, Ctrl+T)
{ const I = () => press("i", { ctrlKey: true }), T = () => press("t", { ctrlKey: true });
  const home = () => { press("Home"); for (let i = 0; i < 20; i++) press("ArrowUp"); };
  const snap = () => { const q = ed.program(); return JSON.stringify([q.contacts.map(c => [c.row, c.col, c.dev]).sort(), q.links.map(v => v.row + ":" + v.at).sort(), q.outputs.map(o => [o.row, o.text]), q.cols]); };
  const where = () => ed.program().contacts.map(c => c.row + ":" + c.col + " " + c.dev.slice(-2)).sort().join("|");

  ed.open("c1", false); press("F3"); enter("M1"); press("F3"); enter("M2"); press("F9"); enter("M9");
  home(); press("ArrowRight"); let before = snap(); I();
  check("Ctrl+I: 두 접점 사이에 빈 칸", where() === "0:0 01|0:2 02");
  T(); check("Ctrl+T: 다시 붙음", snap() === before);
  I(); press("F3"); enter("M3"); check("빈 칸에 접점 넣기", where() === "0:0 01|0:1 03|0:2 02" && !ed.check().length);
  home(); press("ArrowRight"); press("ArrowRight"); press("Delete"); press("ArrowRight"); press("F3"); enter("M4");
  home(); for (let i = 0; i < 3; i++) press("ArrowRight"); T(); check("접점 위에서 Ctrl+T: 왼쪽 빈 칸으로 당김", where() === "0:0 01|0:1 03|0:2 04");

  // 자기유지(OR) 회로: 세로선으로 이어진 줄도 함께 움직인다
  ed.open("c2", false); press("F3"); enter("M1"); press("F4"); enter("M2"); press("F9"); enter("M9"); press("F3"); enter("M3");
  press("ArrowUp"); press("F6"); home(); before = snap(); I();
  let q = ed.program(); check("OR 앞에 끼우면 세로선과 아랫줄도 밀림", q.links[0].at === 2 && where() === "0:1 01|0:2 02|1:1 03" && q.wires.some(w => w.row === 1 && w.from === 0));
  T(); check("OR 회로 되돌아옴", snap() === before);
  home(); press("ArrowRight"); I(); q = ed.program(); check("세로선 바로 뒤에 끼우면 가지는 그대로", q.links[0].at === 1 && where() === "0:0 01|0:2 02|1:0 03");
  T(); check("다시 당김", snap() === before);

  // 칸이 꽉 차면 늘어나고, 당기면 다시 줄어든다
  ed.open("c3", false); for (let i = 1; i <= 8; i++) { press("F3"); enter("M" + i); } press("F9"); enter("M99");
  home(); before = snap(); I(); check("꽉 차면 칸이 늘어남", ed.program().cols === 9 && ed.program().contacts.length === 8);
  T(); check("당기면 원래 칸 수", snap() === before);
}

// 블록 선택, 잘라내기·복사·붙여넣기
ed.open("y3", false);
const C = { ctrlKey: true }, S = { shiftKey: true }, outs = () => ed.program().outputs.map(o => o.row + " " + o.text).join("|"), cons = () => ed.program().contacts.map(c => c.row + ":" + c.col + " " + c.dev).join("|");
press("F3"); enter("PB1"); press("F10"); enter("TON T1 50");
press("ArrowUp"); press("End"); press("x", C); check("TON 잘라내기", outs() === "");
press("ArrowDown"); press("ArrowDown"); press("Home"); press("v", C); check("다른 줄에 붙여넣으면 출력 자리로", outs() === "2 TON,T0001,50");
press("Home"); for (let i = 0; i < 9; i++) press("ArrowUp"); press("c", C); press("ArrowDown"); press("ArrowDown"); press("v", C); check("접점 복사", cons() === "0:0 P00000|2:0 P00000");
press("z", C); press("z", C); press("z", C); check("되돌리기로 복구", outs() === "0 TON,T0001,50");
// 자기유지 두 줄을 통째로 복사
ed.open("y4", false);
press("F3"); enter("PB1"); press("F9"); enter("MC"); press("F3"); enter("MC"); press("ArrowUp"); press("ArrowDown", C);
press("Home"); press("ArrowUp"); press("ArrowDown", S); press("End", S); press("c", C); press("Home"); press("ArrowDown"); press("ArrowDown"); press("ArrowDown"); press("v", C);
const q2 = ed.program(); check("두 줄 블록 복사 (세로선 포함)", q2.links.length === 2 && q2.outputs.length === 2 && q2.contacts.length === 4);
press("Home"); press("ArrowDown", S); press("End", S); press("Delete"); check("블록 지우기", ed.program().contacts.length === 2 && ed.program().links.length === 1);

// D 레지스터, 펄스 명령, 비교 접점
ed.open("t1", false);
press("F3"); enter("PB1"); press("F10"); enter("INCP D0");
press("F10"); enter(">= D0 2"); press("F9"); enter("RL");
press("F3"); enter("= D0 1"); press("F9"); enter("GL");
press("F3"); enter("PB2"); press("F10"); enter("MOVP 7 D1");
const plc = createPlc(ed.program()), scan = (a, b) => { plc.bit.P00000 = a; plc.bit.P00001 = b; plc.scan(10); plc.scan(10); };
scan(true, false); check("INCP는 누를 때 한 번만", plc.word.D00000 === 1 && plc.bit.P00012 === true && !plc.bit.P00010);
scan(false, false); scan(true, true); check("비교 접점 >= 와 MOVP", plc.word.D00000 === 2 && plc.bit.P00010 === true && !plc.bit.P00012 && plc.word.D00001 === 7);
check("D 값 보기", plc.value("D00001") === "D00001=7");
check("비교가 비교 접점으로 들어감", ed.program().contacts.filter(c => c.type === "cmp").length === 2);

// 예시 정답을 편집기로 옮겨도 채점 통과
globalThis.confirm = () => true;
for (const raw of LESSON_TASKS) {
  task = prepareTask(raw); ed.open("x" + raw.id, false); ed.take(taskLadder(raw));
  check(`과제 ${raw.id} 옮겨 오기`, grade() && ed.check().filter(s => !s.includes("이중 코일")).length === 0);
}
console.log(bad ? `✗ ${bad}건` : "모두 통과"); process.exitCode = bad ? 1 : 0;
