// node test.js : 모든 과제를 시범으로 끝까지 깎아 1/1000 공차로 채점하고, 안전 규칙도 확인한다
require("./profile.js"); require("./machine.js"); require("./tasks.js");
const { Lathe, LTASK } = globalThis, assert = require("assert");
let bad = 0;
const mine = LTASK.custom([{ d: 22.5, len: 30 }, { d: 31.25, len: 20 }, { d: 47, len: 18.5 }], 1, "alu");
// 소재 크기를 바꿔도 같은 도면이 나와야 한다. node test.js size 로 이것만 돌린다
const S = (i, o) => LTASK.sized(LTASK.TASKS[i], { mat: "steel", ...o });
const sizes = [S(0, { D: 100, L: 130, S: 70 }), S(1, { D: 57, L: 400, S: 74 }), S(2, { mat: "brass", D: 80, L: 130, S: 90 }), S(4, { mat: "alu", D: 75, L: 90, S: 60 }), S(5, { D: 62, L: 106, S: 79 }), S(6, { D: 41, L: 200, S: 115 })];
for (const bad of [{ D: 50, L: 140, S: 82 }, { D: 120, L: 140, S: 82 }, { D: 60, L: 100, S: 82 }, { D: 70, L: 200, S: 82 }, { D: 60, L: 140, S: 50 }, { D: NaN, L: 140, S: 82 }]) assert.equal(typeof S(1, bad), "string");
for (const t of process.argv[2] === "size" ? sizes : [...LTASK.TASKS, mine]) {
  assert.equal(typeof t, "object", t);
  const m = new Lathe(), ctx = { graded: false, grade() { this.graded = true; this.r = LTASK.grade(m, t, 0.001); } }, demo = LTASK.createDemo(m, ctx), notes = [];
  m.say = (k, s) => { if (k !== "ok") notes.push(`${k}: ${s}`); };
  m.speed = 5;
  for (const [i, st] of LTASK.plan(t, 0.001).entries()) {
    if (st.done(m, ctx)) console.log(`  ${t.id} ${i} "${st.title}" 시작 전에 이미 끝남`);
    demo.start(st); let n = 0;
    while (demo.on && n++ < 80000) { demo.tick(); m.tick(0.02); }
    if (!st.done(m, ctx) || n >= 80000) { bad++; console.log(`✗ ${t.id} ${i} ${st.title} n=${n} acc=${m.accident?.title} tip=${JSON.stringify(m.tip())} read=${JSON.stringify(m.read())} rpm=${m.rpm}`); console.log(notes.slice(-4)); if (m.work) console.log(LTASK.grade(m, t, 0.001).rows.map(r => `${r.label} ${r.dev}`).join(" | ")); break; }
  }
  const r = ctx.r;
  console.log(`${r?.pass && r.fine && m.score === 100 ? "✓" : (bad++, "✗")} ${t.id} ${t.name} ${m.time.toFixed(0)}s 안전 ${m.score} 토막 ${m.work?.o.segs.length}`);
  for (const x of r?.rows || []) if (!x.ok || !x.raOk) console.log("   ", x.label, x.real, x.dev, x.ra);
  if (notes.length) console.log("   ", [...new Set(notes)].join("\n    "));
}
/* 안전 규칙 */
function up() { const m = new Lathe(); for (const p of LATHE.PPE) m.ppe[p.key] = p.good; m.gate = m.power = true; m.estop = false; m.load("steel", 60, 120, 60); m.key = true; m.tighten(100); m.key = false; m.guard = true; m.setTool("turn"); m.setHeight(0); m.checked = true; m.runout = .02; return m; }
const run = (m, s) => { for (let i = 0; i < s * 50; i++) m.tick(0.02); };
let m = up(); m.key = true; m.setLever(1); assert.equal(m.accident.kind, "key");
m = up(); m.torque = 30; m.setLever(1); assert.equal(m.accident.kind, "loose");
m = up(); m.ppe.gloves = true; m.setLever(1); assert.equal(m.lever, 0); assert(m.score < 100);
m = up(); m.guard = false; m.setLever(1); assert.equal(m.lever, 0);
m = up(); m.setLever(1); run(m, 2); assert(!m.canMeasure()); m.setGuard(false); run(m, 3); assert(!m.running);
// 멈춘 공작물에 밀어 넣으면 바로 앞에서 선다
m = up(); m.goTo("z", m.read().z - 200); run(m, 8); assert(Math.abs(m.tip().z - 2) < 1 || m.tip().x > 30);
m = up(); m.goTo("x", m.read().x - 2 * (m.tip().x - 10)); run(m, 6); m.goTo("z", m.read().z - 200); run(m, 12); assert(Math.abs(m.tip().z - 60) < 0.001, "멈춤 접촉 " + m.tip().z);
// 너무 깊게 깎으면 부러지고, 굵게 깎으면 지름이 크게 남는다
m = up(); m.setRpm(450); m.setLever(1); run(m, 2); m.goTo("x", m.read().x - 2 * (m.tip().x - 20)); run(m, 6); m.engage("z", -1); run(m, 90); assert.equal(m.accident.kind, "tool");
m = up(); m.setRpm(450); m.setLever(1); run(m, 2); m.goTo("x", m.read().x - 2 * (m.tip().x - 28)); run(m, 6); m.stopZ = m.read().z - (m.tip().z - 30); m.engage("z", -1); m.speed = 10; run(m, 20); assert(!m.accident); const d = m.diameter(20); console.log("2 mm 깊이로 깎은 φ56:", d); assert(d > 56.003 && d < 56.05);
// 날 높이가 틀리면 꼭지가 남는다
m = up(); m.setHeight(-1); m.setRpm(450); m.setLever(1); run(m, 2); m.goTo("x", m.read().x - 2 * (m.tip().x - 33)); run(m, 5); m.goTo("z", m.read().z - (m.tip().z - 59)); run(m, 8); m.speed = 10; m.goTo("x", m.read().x - 2 * m.tip().x); run(m, 40); assert(Math.abs(m.work.o.at(59.5) - 1) < 0.2 && m.work.S === 60, "꼭지 " + m.work.o.at(59.5));
// 마른 절삭은 뜨거워지고 날이 닳는다. 절삭유를 켜면 식는다
function heat(wet) { const m = up(); m.setRpm(450); m.coolant = wet; m.setLever(1); run(m, 2); m.goTo("x", m.read().x - 2 * (m.tip().x - 28.5)); run(m, 6); m.speed = 10; m.stopZ = m.read().z - (m.tip().z - 5); m.engage("z", -1); let top = 0; for (let i = 0; i < 700; i++) { m.tick(0.02); top = Math.max(top, m.edge); } return [Math.round(top), +m.temp.toFixed(1), +(m.wear.turn || 0).toFixed(2), +(m.swell(57) * 1000).toFixed(1)]; }
const dry = heat(false), wet = heat(true); console.log("마른 절삭 [날끝℃, 공작물℃, 마모, 팽창µm]", dry, "절삭유", wet); assert(dry[0] > 450 && dry[1] > wet[1] + 1 && dry[2] > 0 && wet[2] === 0 && wet[3] <= 1);
// 척 충돌
m = up(); m.setLever(1); run(m, 1); m.goTo("z", m.read().z - 300); run(m, 10); assert.equal(m.accident.kind, "chuck");
console.log(bad ? `실패 ${bad}` : "모두 통과"); process.exit(bad ? 1 : 0);
