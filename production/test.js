// 사용법: node test.js <xgwx 파일이 있는 폴더>  (예: C:/XG5000/Projects)
const fs = require("fs"), path = require("path");
require("./bunzip2.js"); require("./xgwx.js"); require("./ladder.js");

// 모든 접점을 닫았다고 가정했을 때, 왼쪽 모선에서 닿지 않는 출력 = 선을 잘못 읽은 것
function unreachable(p) {
  const key = (r, b) => r + ":" + b, next = {};
  const join = (a, b) => (next[a] = next[a] || []).push(b);
  p.contacts.forEach(c => join(key(c.row, c.col), key(c.row, c.col + 1)));
  p.wires.forEach(w => { for (let b = w.from; b < w.to; b++) join(key(w.row, b), key(w.row, b + 1)); });
  p.links.forEach(v => { join(key(v.row, v.at), key(v.row + 1, v.at)); join(key(v.row + 1, v.at), key(v.row, v.at)); });
  const rows = new Set([...p.contacts, ...p.wires].map(e => e.row));
  const queue = [...rows].map(r => key(r, 0)), seen = new Set(queue);
  while (queue.length) for (const n of next[queue.pop()] || []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  return p.outputs.filter(o => !seen.has(key(o.row, o.col)));
}

(async () => {
  const root = process.argv[2] || "C:/XG5000/Projects";
  for (const f of fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith(".xgwx"))) {
    try {
      const { programs } = await parseXgwx(new Uint8Array(fs.readFileSync(path.join(root, f))));
      if (!programs.length) { console.log("-", path.basename(f), ": 레더 없음"); continue; }
      for (const p of programs) {
        drawLadder(p);
        const bad = unreachable(p);
        console.log(bad.length || p.unknown.length ? "✗" : "✓", path.basename(f), `접점 ${p.contacts.length} 출력 ${p.outputs.length} 세로선 ${p.links.length} 미해석 ${p.unknown.length} 끊긴출력 ${bad.length}`,
          bad.slice(0, 5).map(o => `${o.row}줄:${o.text}`).join(" "));
      }
    } catch (e) { console.log("✗", path.basename(f), e.message); }
  }
})();

// ── PLC 실행기와 가상 설비 검사 ──
require("./plc.js"); require("./rig.js"); require("./view.js");
const check = (name, ok) => { console.log(ok ? "✓" : "✗", name); if (!ok) process.exitCode = 1; };
const prog = () => ({ contacts: [], wires: [], links: [], outputs: [], comments: [], unknown: [] });
// 한 줄: 접점 목록("M1" a접점, "/M1" b접점) + 출력
function rung(p, row, contacts, out, mode = "") {
  contacts.forEach((d, col) => p.contacts.push({ row, col, type: d[0] === "/" ? "b" : "a", dev: d.replace("/", "") }));
  p.wires.push({ row, from: contacts.length, to: 31 });
  p.outputs.push({ row, col: 31, kind: out.includes(",") ? "func" : "coil", mode, text: out });
}
{
  const p = prog();
  rung(p, 0, ["P00000", "/P00001"], "M00000");                  // 0·1줄: 자기유지
  p.contacts.push({ row: 1, col: 0, type: "a", dev: "M00000" }); p.links.push({ row: 0, at: 1 });
  rung(p, 2, ["M00000"], "TON,T0000,10");
  rung(p, 3, ["T0000"], "P00010");
  rung(p, 4, ["P00002"], "CTU,C0000,2");
  rung(p, 5, ["C0000"], "P00011");
  rung(p, 6, ["P00001"], "C0000", "R");
  const plc = createPlc(p), run = ms => { for (let t = 0; t < ms; t += 10) plc.scan(10); };
  plc.bit.P00000 = true; run(10); plc.bit.P00000 = false; run(900);
  check("자기유지", plc.bit.M00000 && !plc.bit.P00010);
  run(200); check("TON 1초", plc.bit.P00010);
  for (let i = 0; i < 2; i++) { plc.bit.P00002 = true; run(30); plc.bit.P00002 = false; run(30); }
  check("카운터 2회", plc.bit.P00011);
  plc.bit.P00001 = true; run(20);
  check("정지·리셋", !plc.bit.M00000 && !plc.bit.P00010 && !plc.bit.P00011);
}
{
  const rig = createRig(), single = { sup: false, prc: false, trf: false, ej: false };
  const run = (ms, out) => { for (let t = 0; t < ms; t += 10) rig.step(10, out, single); };
  rig.add(true); rig.add(false);
  for (let i = 0; i < 2; i++) {
    run(700, { supA: true, motor: true }); run(700, { supA: true, prcA: true, motor: true }); run(700, { supA: true });
    run(700, {}); run(700, { trfA: true }); run(700, {});
    run(3500, { conv: true }); run(700, { conv: true, ejA: i === 0 }); run(2500, { conv: true });
  }
  check("금속 배출·비금속 저장", rig.ejected.length === 1 && rig.ejected[0].metal && rig.stored.length === 1 && rig.ejected[0].drilled === 1);
  drawRig(rig, rig.sensors());
}
{
  const inputs = new Set(["P00000"]), outputs = new Set(["P00014", "P00013"]);
  const m = autoMap([{ name: "DR", comment: "가공", addr: "P00013" }, { name: "CV", comment: "컨베이어", addr: "P00014" }, { name: "ls1", comment: "공급후진", addr: "P00000" }], inputs, outputs);
  check("자동 매칭", m["out.motor"] === "P00013" && m["out.conv"] === "P00014" && m["in.supB"] === "P00000" && !m["out.supR"]);
}
{
  // 전진 센서가 켜지자마자 되돌려도 공작물이 옮겨져야 한다
  const rig = createRig(), single = { sup: false, prc: false, trf: false, ej: false };
  const stroke = (key, sensor, extra) => {
    for (let t = 0; t < 2000 && !rig.sensors()[sensor]; t += 10) rig.step(10, { ...extra, [key]: true }, single);
    for (let t = 0; t < 700; t += 10) rig.step(10, extra, single);
  };
  rig.add(true);
  stroke("supA", "supF", {}); stroke("prcA", "prcD", { motor: true }); stroke("trfA", "trfF", {});
  check("센서에서 바로 후진해도 이송·가공", rig.belt.length === 1 && rig.belt[0].drilled === 1 && !rig.station && !rig.supPiece);
}
{
  // 배출 밀대가 먼저 나와 있으면 막히고, 제때 밀면 닿은 만큼 밀린 뒤 떨어진다
  const single = { sup: false, prc: false, trf: false, ej: false }, go = (rig, ms, out) => { for (let t = 0; t < ms; t += 10) rig.step(10, out, single); };
  const early = createRig(); early.belt.push({ metal: true, drilled: 1, x: 0.5 }); go(early, 3000, { conv: true, ejA: true });
  check("미리 나온 밀대에는 막힘", early.belt.length === 1 && !early.ejected.length && early.belt[0].x < 0.63);
  const good = createRig(); good.belt.push({ metal: true, drilled: 1, x: 0.7 }); go(good, 400, { conv: true, ejA: true });
  check("밀대가 민 만큼 이동", good.belt[0].push > 0.2 && good.belt[0].x < 0.73);
  go(good, 300, { conv: true, ejA: true }); check("밀려서 배출박스로", good.ejected.length === 1);
}
{
  // 공기압: 기준은 0.5 MPa, 낮추면 느려지고 0.15 아래나 차단밸브를 닫으면 멈춘다
  const none = { sup: false, prc: false, trf: false, ej: false };
  const time = (pressure, air = true) => { const rig = createRig(); rig.pressure = pressure; rig.air = air; rig.line = air ? pressure : 0; let t = 0; while (rig.cyl.sup < 1 && t < 5000) { rig.step(10, { supA: true }, none); t += 10; } return t; };
  check("압력에 따른 실린더 속도", Math.abs(time(0.5) - 600) <= 10 && time(0.3) > 1100 && time(0.3) < 1300 && time(0.7) < 420);
  check("압력이 낮거나 차단하면 정지", time(0.1) === 5000 && time(0.5, false) === 5000);
  const rig = createRig(); rig.air = false; for (let i = 0; i < 300; i++) rig.step(10, {}, none);
  check("차단하면 배관 압력이 빠짐", rig.line === 0);
}
