/* 여닫는 정리 공간: 공구 수레의 서랍 네 칸, 기계 밑 소재 보관함(왼쪽)과 절삭유 탱크(오른쪽).
   안의 물건을 누르면 바로 쓴다. 쓰는 중인 공구는 제자리가 비어 보인다 */
(function (g) {
  const { TOOLS, TAILS } = g.LATHE;
  function createStore3d(kit, o) {
    const T = g.THREE, { M, mat, add, rbox, box, cyl, cylX, cylZ, lathe, canvasTexture, FONT } = kit, { spot, group, base, cast, accent, carbide } = o;
    const inside = mat(0xc9d3d8, 0, 0.8, { emissive: 0x3a4448, emissiveIntensity: 0.55 }), foam = mat(0x1e3a5f, 0, 0.95), slot = mat(0xf2c230, 0, 0.9), wood = mat(0xa8763e, 0, 0.7);
    const tag = (s, w, h, x, y, z, parent, flat) => { const t = add(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(Math.round(w / h * 64), 64, (c, W, H) => { c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; c.font = `bold 42px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, W / 2, H / 2 + 3, W - 8); }) })), x, y, z, parent); if (flat) t.rotation.x = -Math.PI / 2; t.castShadow = false; return t; };

    /* ── 공구 수레 ── */
    const TX = -6.3, TZ = 0.2, red = M.red, D = 1.1;
    box(1.5, 2.7, 0.05, red, TX, 1.65, TZ - D / 2 + 0.025); for (const s of [-1, 1]) box(0.05, 2.7, D, red, TX + s * 0.725, 1.65, TZ); box(1.5, 0.08, D, red, TX, 2.98, TZ); box(1.5, 0.08, D, red, TX, 0.34, TZ);
    for (const a of [-0.6, 0.6]) for (const b of [-0.2, 0.6]) cylX(0.14, 0.08, M.rubber, TX + a, 0.14, b); box(1.42, 0.03, 1.02, M.rubber, TX, 3.03, TZ);
    const names = ["넷째 서랍: 척 공구·청소", "셋째 서랍: 드릴·센터", "둘째 서랍: 바이트", "첫째 서랍: 측정기"], short = ["척 공구·청소", "드릴·센터", "바이트", "측정기"];
    const drawers = names.map((n, i) => {
      const d = group(TX, 0.68 + i * 0.58, TZ, o.scene, true);
      rbox(1.38, 0.54, 0.05, red, 0, 0, D / 2, d, 0.012); rbox(0.9, 0.05, 0.05, M.steel, 0, 0.17, D / 2 + 0.05, d, 0.01); tag(short[i], 0.62, 0.1, 0, 0.0, D / 2 + 0.028, d);
      box(1.34, 0.03, 0.98, cast, 0, -0.22, 0.02, d); for (const s of [-1, 1]) box(0.02, 0.3, 0.98, cast, s * 0.66, -0.09, 0.02, d); box(1.34, 0.3, 0.02, cast, 0, -0.09, -0.46, d);
      box(1.3, 0.05, 0.94, foam, 0, -0.18, 0.02, d); spot("drawer" + i, names[i], 1.38, 0.54, 0.16, 0, 0, D / 2 + 0.04, d); return d;
    });
    const Y = -0.15, items = {};      // 서랍 바닥 높이
    // 노란 자리 표시 위에 물건을 놓는다. 물건이 나가면 노란 자리만 남는다
    function place(d, key, name, label, x, z, w, h, make) { box(w, 0.006, h, slot, x, Y + 0.004, z, drawers[d]); tag(label, Math.min(w, 0.34), 0.055, x, Y + 0.012, z + h / 2 + 0.035, drawers[d], true); const q = group(x, Y + 0.01, z, drawers[d]); make(q); spot(key, name, w, 0.16, h + 0.08, x, Y + 0.06, z + 0.02, drawers[d]); items[key] = q; }
    place(3, "use:measure", "외경 마이크로미터 (눌러서 재기)", "마이크로미터", -0.35, -0.2, 0.52, 0.34, q => { const c = add(new T.Mesh(new T.TorusGeometry(0.1, 0.02, 8, 24, Math.PI * 1.1), M.dull), -0.08, 0.03, 0, q); c.rotation.x = Math.PI / 2; cylX(0.022, 0.2, M.steel, 0.1, 0.03, 0, q); cylX(0.03, 0.1, M.black, 0.19, 0.03, 0, q); });
    place(3, "use:measure2", "버니어 캘리퍼스 (눌러서 재기)", "버니어 캘리퍼스", 0.3, -0.24, 0.6, 0.26, q => { box(0.56, 0.02, 0.04, M.steel, 0, 0.02, -0.06, q); box(0.03, 0.02, 0.15, M.steel, -0.24, 0.02, 0.02, q); box(0.03, 0.02, 0.15, M.steel, -0.17, 0.02, 0.02, q); box(0.13, 0.03, 0.07, M.dull, -0.12, 0.025, -0.06, q); });
    place(3, "use:dial", "다이얼 게이지 (눌러서 흔들림 확인)", "다이얼 게이지", -0.35, 0.2, 0.4, 0.28, q => { cyl(0.1, 0.05, M.black, 0, 0.03, 0, q); cyl(0.085, 0.052, M.white, 0, 0.031, 0, q); box(0.006, 0.004, 0.07, M.red, 0.01, 0.06, -0.03, q); cylX(0.012, 0.16, M.steel, 0.16, 0.03, 0, q); });
    place(3, "use:measure3", "내경·깊이 마이크로미터 (눌러서 재기)", "내경·깊이", 0.3, 0.2, 0.56, 0.24, q => { box(0.24, 0.03, 0.04, M.steel, -0.1, 0.02, 0, q); cylZ(0.02, 0.16, M.steel, -0.1, 0.03, 0, q); cylX(0.02, 0.22, M.dull, 0.15, 0.03, 0.04, q); cylX(0.028, 0.08, M.black, 0.2, 0.03, 0.04, q); });
    Object.keys(TOOLS).forEach((k, i) => place(2, "tool:" + k, TOOLS[k].name + " (눌러서 끼우기)", ["외경·단면", "홈·절단", "모따기", "나사", "내경"][i], -0.5 + i * 0.25, -0.02, 0.17, 0.62, q => {
      if (k === "bore") cylZ(0.03, 0.5, M.dull, 0, 0.035, 0, q); else rbox(0.085, 0.07, 0.46, M.black, 0, 0.04, 0.05, q, 0.008);
      const P = { turn: [[-0.05, 0.05], [-0.05, -0.05], [0.05, 0], [0.04, 0.07]], groove: [[-0.012, 0.07], [-0.012, -0.08], [0.012, -0.08], [0.012, 0.07]], chamfer: [[0, -0.05], [0.05, 0], [0, 0.05], [-0.05, 0]], thread: [[0, -0.06], [0.045, 0.02], [-0.045, 0.02]], bore: [[-0.05, 0], [0.01, -0.03], [0.02, 0.03]] }[k], s = new T.Shape(P.map(p => new T.Vector2(p[0], -p[1]))), c = add(new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), carbide), 0, 0.075, -0.2, q); c.rotation.x = -Math.PI / 2; }));
    Object.keys(TAILS).forEach((k, i) => place(1, "tail:" + k, TAILS[k].name + " (눌러서 심압대에 끼우기)", ["회전 센터", "센터 드릴", "드릴 φ10", "드릴 φ18"][i], -0.48 + i * 0.32, -0.02, 0.22, 0.66, q => {
      const r = { center: 0.06, cdrill: 0.022, d10: 0.022, d18: 0.038 }[k], L = { center: 0.14, cdrill: 0.16, d10: 0.34, d18: 0.38 }[k]; cylZ(k === "center" ? 0.075 : 0.05, 0.2, k === "center" ? M.dull : M.black, 0, 0.07, 0.18, q); cylZ(r, L, M.steel, 0, 0.07, 0.08 - L / 2, q); const c = add(new T.Mesh(new T.ConeGeometry(r, r * 1.5, 20), M.steel), 0, 0.07, 0.08 - L - r * 0.74, q); c.rotation.x = -Math.PI / 2; if (L > 0.2) for (let j = 0; j < 7; j++) { const a = add(new T.Mesh(new T.TorusGeometry(r * 0.92, r * 0.16, 6, 16), M.dull), 0, 0.07, 0.04 - j * L / 8, q); a.rotation.y = 0.5; } }));
    place(0, "use:key", "척 핸들 (눌러서 꽂기·뽑기)", "척 핸들", -0.45, -0.05, 0.3, 0.6, q => { cylZ(0.03, 0.46, M.dull, 0, 0.04, 0, q); cylX(0.022, 0.26, M.dull, 0, 0.04, -0.2, q); box(0.05, 0.05, 0.08, M.steel, 0, 0.04, 0.24, q); });
    place(0, "use:mallet", "고무망치 (눌러서 흔들림 맞추기)", "고무망치", -0.1, -0.05, 0.28, 0.6, q => { cylX(0.06, 0.2, M.rubber, 0, 0.065, -0.18, q); cylZ(0.022, 0.44, wood, 0, 0.065, 0.06, q); });
    place(0, "use:brush", "칩 솔 (눌러서 칩 치우기)", "칩 솔", 0.2, -0.05, 0.2, 0.6, q => { rbox(0.07, 0.03, 0.5, wood, 0, 0.06, 0, q, 0.01); box(0.06, 0.05, 0.24, M.black, 0, 0.03, -0.11, q); });
    place(0, "use:rag", "걸레·렌치", "렌치·걸레", 0.48, -0.05, 0.28, 0.6, q => { box(0.04, 0.02, 0.44, M.steel, -0.07, 0.02, 0, q); for (const s of [-1, 1]) { const a = add(new T.Mesh(new T.TorusGeometry(0.035, 0.014, 6, 14, 4.6), M.steel), -0.07, 0.025, s * 0.23, q); a.rotation.x = Math.PI / 2; } rbox(0.13, 0.05, 0.3, M.wWhite, 0.07, 0.035, 0, q, 0.015); });

    /* ── 기계 밑 수납장: 속이 빈 상자에 문을 단다 ── */
    function cabinet(key, name, x, w, d, ow, front) {
      const y = 1.3, h = 2.45, side = (w - ow) / 2;
      box(w, h, 0.04, base, x, y, -d / 2 + 0.02); for (const s of [-1, 1]) box(side, h, d, base, x + s * (w - side) / 2, y, 0); box(w, 0.5, d, base, x, 2.275, 0); box(w, 0.4, d, base, x, 0.28, 0);
      box(ow, 1.56, 0.02, inside, x, 1.25, -d / 2 + 0.06); for (const s of [-1, 1]) box(0.02, 1.56, d - 0.14, inside, x + s * (ow / 2 - 0.01), 1.25, 0); box(ow, 0.02, d - 0.14, inside, x, 0.49, 0); box(ow, 0.02, d - 0.14, inside, x, 2.02, 0);
      const door = group(x - ow / 2, 1.26, front, o.scene, true); rbox(ow + 0.06, 1.6, 0.04, cast, ow / 2, 0, 0.02, door, 0.012); cylZ(0.05, 0.05, M.black, ow - 0.1, 0.1, 0.05, door); spot(key, name, ow, 1.6, 0.16, ow / 2, 0, 0.06, door); return door;
    }
    const door1 = cabinet("cab1", "소재 보관함 문", -3.25, 2.35, 1.55, 1.84, 0.775), door2 = cabinet("cab2", "절삭유 탱크 문", 3.2, 1.5, 1.35, 1.1, 0.675);
    for (let i = 0; i < 8; i++) box(1.0, 0.03, 0.02, M.black, 0.92, -0.5 + i * 0.07, 0.045, door1);
    tag("소재 보관함", 0.7, 0.13, 0.92, 0.5, 0.045, door1); tag("절삭유 탱크", 0.62, 0.12, 0.55, 0.5, 0.045, door2);
    // 소재: 재질별로 나눠 세워 둔다
    const scale = mat(0x35322f, 0.6, 0.6), alu = mat(0xc9ced3, 0.85, 0.35), brass = mat(0xc49a45, 0.9, 0.32), cut = mat(0x9ea4aa, 0.9, 0.35);
    box(1.8, 0.04, 1.2, cast, -3.25, 1.24, 0);
    const bar = (m, r, h, x, y, z) => { cyl(r, h, m, x, y + h / 2, z, o.scene, 28); cyl(r * 0.97, 0.004, m === scale ? cut : m, x, y + h + 0.001, z, o.scene, 28); };
    for (const z of [0.38, 0.06]) { for (let i = 0; i < 4; i++) bar(scale, 0.12, 0.46, -4.0 + i * 0.27, 0.5, z); for (let i = 0; i < 2; i++) bar(scale, 0.1, 0.62, -2.86 + i * 0.25, 0.5, z); for (let i = 0; i < 3; i++) bar(alu, 0.12, 0.46, -4.0 + i * 0.27, 1.26, z); for (let i = 0; i < 3; i++) bar(brass, 0.12, 0.42, -3.03 + i * 0.27, 1.26, z); }
    tag("SM45C φ60", 0.6, 0.1, -3.6, 0.56, 0.62, o.scene); tag("SM45C φ50", 0.46, 0.1, -2.74, 0.56, 0.62, o.scene); tag("A6061 φ60", 0.6, 0.1, -3.73, 1.32, 0.62, o.scene); tag("C3604 φ60", 0.6, 0.1, -2.76, 1.32, 0.62, o.scene);
    spot("stock", "소재 (눌러서 척에 넣기)", 1.7, 1.4, 0.7, -3.25, 1.25, 0.2);
    // 절삭유 탱크와 펌프
    const X = 3.2, tankGlass = mat(0xe3f1f5, 0, 0.1, { transparent: true, opacity: 0.3, depthWrite: false }), fluid = mat(0xbfe6dc, 0, 0.25, { transparent: true, opacity: 0.85 });
    add(new T.Mesh(new T.BoxGeometry(0.66, 0.8, 0.7), tankGlass), X - 0.16, 0.92, 0.1).castShadow = false; for (const s of [-1, 1]) for (const e of [-1, 1]) box(0.025, 0.82, 0.025, M.steel, X - 0.16 + s * 0.33, 0.92, 0.1 + e * 0.35);
    const level = group(X - 0.16, 0.53, 0.1, o.scene, true), liquid = box(0.63, 1, 0.67, fluid, 0, 0.5, 0, level); liquid.castShadow = false;
    cyl(0.13, 0.3, M.blue, X - 0.16, 1.5, 0.05); cyl(0.14, 0.04, M.dull, X - 0.16, 1.34, 0.05); const fan = group(X - 0.16, 1.67, 0.05, o.scene, true); for (let i = 0; i < 4; i++) { const b = box(0.1, 0.015, 0.035, M.black, 0.06, 0, 0, fan); const p = group(0, 0, 0, fan); p.rotation.y = i * Math.PI / 2; p.add(b); }
    kit.pipe([[X - 0.05, 1.4, 0.05], [X + 0.2, 1.6, -0.1], [X + 0.25, 1.95, -0.2]], 0.03, M.blue);
    rbox(0.24, 0.5, 0.3, M.yellow, X + 0.36, 0.76, 0.2, o.scene, 0.03); cyl(0.05, 0.08, M.black, X + 0.36, 1.05, 0.2); tag("절삭유 원액", 0.22, 0.09, X + 0.36, 0.8, 0.355, o.scene);
    spot("tank", "절삭유 탱크 (눌러서 채우기)", 0.95, 1.2, 0.8, X, 1.05, 0.05);

    const to = (v, goal, dt) => v + (goal - v) * (1 - Math.exp(-dt * 8)), slide = [0, 0, 0, 0]; let a1 = 0, a2 = 0;
    return { update(m, dt) {
      drawers.forEach((d, i) => { slide[i] = to(slide[i], m.open.drawer === i ? 1 : 0, dt); d.position.z = TZ + slide[i] * 0.9; });
      a1 = to(a1, m.open.cab1 ? 1 : 0, dt); a2 = to(a2, m.open.cab2 ? 1 : 0, dt); door1.rotation.y = -a1 * 1.9; door2.rotation.y = -a2 * 1.9;
      for (const k in TOOLS) items["tool:" + k].visible = m.tool !== k; for (const k in TAILS) items["tail:" + k].visible = m.tail.tool !== k; items["use:key"].visible = !m.key;
      level.scale.y = Math.max(0.001, 0.78 * m.tank / 100); if (m.coolant && m.power) fan.rotation.y += dt * 20;
    } };
  }
  g.createStore3d = createStore3d;
})(globalThis);
