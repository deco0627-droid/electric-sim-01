/* 선반 3D 화면. 실습실 크기(베드 위 스윙 400 mm급)의 범용 선반을 기본 도형으로 직접 설계했다. 특정 회사 제품의 모양이 아니다.
   길이 단위: 1 = 250 mm.  x: 심압대 쪽, y: 위, z: 작업자 쪽 */
(function (g) {
  const K = 1 / 250, X0 = -1.5, AY = 4.25, BED = 3.45, { TOOLS, TAILS, MATS, LENS } = { ...g.LATHE, LENS: { center: 75, cdrill: 60, d10: 125, d18: 155 } };

  function createLatheView(host, onPart) {
    const T = g.THREE, kit = g.createStage3d(host), { renderer, scene, camera, canvasTexture, rnd, concrete, mat, M, add, box, rbox, cyl, cylX, cylZ, ring, lathe, pipe, labels, label, FONT } = kit;
    scene.children.filter(o => o.isDirectionalLight).forEach(o => { o.position.set(-5, 15, 8); Object.assign(o.shadow.camera, { left: -11, right: 11, top: 12, bottom: -9, near: 2, far: 34 }); o.target.position.set(0, 2.5, 0); scene.add(o.target); });
    const body = mat(0xd5d9da, 0.15, 0.42), base = mat(0x23485a, 0.25, 0.45), accent = mat(0xe8a41a, 0.1, 0.4), cast = mat(0x8c959c, 0.55, 0.45), ways = mat(0xdde2e6, 0.95, 0.2);
    const group = (x, y, z, parent = scene, live) => { const o = new T.Group(); o.position.set(x, y, z); if (live) o.userData.live = true; parent.add(o); return o; };
    const hits = [], NAMES = {};
    // 눌러 볼 수 있는 자리
    function spot(key, name, w, h, d, x, y, z, parent = scene) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial()); o.position.set(x, y, z); o.visible = false; o.userData = { key, live: true }; parent.add(o); hits.push(o); NAMES[key] = name; return o; }
    const plate = (w, h, x, y, z, parent, paint, px = 512) => { const o = add(new T.Mesh(new T.PlaneGeometry(w, h), mat(0xffffff, 0, 0.7, { map: canvasTexture(px, Math.round(px * h / w), paint), envMapIntensity: 0.5 })), x, y, z, parent); o.castShadow = false; return o; };
    const text = (c, s, x, y, size, color = "#111827", align = "center") => { c.font = `bold ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y); };

    /* ── 바닥, 받침, 베드 ── */
    const floor = add(new T.Mesh(new T.PlaneGeometry(90, 90), mat(0xffffff, 0, 0.95, { map: concrete })), 0, 0, 0); floor.rotation.x = -Math.PI / 2;
    const mat0 = box(8.2, 0.05, 1.5, M.rubber, -0.2, 0.03, 2.1); for (let i = 0; i < 26; i++) box(0.05, 0.02, 1.4, M.black, -4.1 + i * 0.31, 0.06, 2.1); mat0.castShadow = false;
    for (const [x, w] of [[-3.25, 2.5], [3.2, 1.65]]) rbox(w, 0.14, 1.66, M.black, x, 0.09, 0, scene, 0.03);
    for (const x of [-3.25, 3.2]) box(x < 0 ? 2.36 : 1.51, 0.09, x < 0 ? 1.56 : 1.36, accent, x, 2.3, 0);
    // 칩 받이
    box(4.7, 0.05, 1.9, cast, 0.2, 2.2, 0.05); for (const z of [-0.9, 1.0]) box(4.7, 0.26, 0.04, cast, 0.2, 2.32, z);
    spot("tray", "칩 받이 (눌러서 칩 치우기)", 4.4, 0.3, 0.5, 0.2, 2.3, 0.85);
    box(6.6, 0.62, 0.86, body, 1.1, 3.0, 0); for (let i = 0; i < 5; i++) rbox(0.75, 0.34, 0.02, cast, -1.2 + i * 1.12, 3.0, 0.435, scene, 0.008);
    for (const z of [-0.4, 0.4]) { box(6.6, 0.1, 0.26, ways, 1.1, 3.35, z); const v = add(new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 6.6, 4), ways), 1.1, 3.4, z); v.rotation.set(Math.PI / 4, 0, Math.PI / 2); }
    // 뒤 가림판
    box(6.6, 2.1, 0.05, body, 1.05, 4.3, -1.05); box(6.6, 0.08, 0.1, accent, 1.05, 5.36, -1.05);
    plate(3.0, 0.5, 1.6, 4.95, -1.02, scene, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#b91c1c"; c.fillRect(0, 0, h, h); text(c, "!", h / 2, h / 2 + 4, 120, "#fff"); text(c, "장갑 금지 · 척 핸들 제거 · 정지 후 측정", w / 2 + h / 2, h / 2 + 4, 54, "#7f1d1d"); }, 1200);

    /* ── 주축대 ── */
    rbox(2.25, 1.8, 1.55, body, -3.3, 4.25, 0, scene, 0.08); rbox(2.1, 0.62, 1.3, body, -3.25, 3.05, 0, scene, 0.05); rbox(2.28, 0.1, 1.58, base, -3.3, 3.42, 0, scene, 0.02); rbox(2.05, 0.1, 1.35, base, -3.3, 5.18, 0, scene, 0.03);
    const P = 0.785;
    plate(2.0, 0.2, -3.3, 3.62, P, scene, (c, w, h) => { c.fillStyle = "#23485a"; c.fillRect(0, 0, w, h); text(c, "꾹일렉트로닉스  실습용 범용선반  KL-400", w / 2, h / 2 + 3, 50, "#fff"); }, 1200);
    // 회전수·이송 다이얼
    function dial(key, name, x, y, r, list, title) {
      plate(r * 3.5, r * 3.5, x, y, P, scene, (c, w) => { c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, w, w); text(c, title, w / 2, 30, 38, "#0f172a"); list.forEach((v, i) => { const a = (i / (list.length - 1) - 0.5) * 4.4 - Math.PI / 2; text(c, String(v), w / 2 + Math.cos(a) * w * 0.38, w / 2 + 16 + Math.sin(a) * w * 0.37, list.length > 8 ? 34 : 38); }); });
      const o = group(x, y - r * 0.1, P, scene, true); cylZ(r * 0.72, 0.1, M.black, 0, 0, 0.05, o, 40); rbox(0.05, r * 1.25, 0.06, accent, 0, r * 0.1, 0.12, o, 0.012); spot(key, name, r * 2.6, r * 2.6, 0.3, x, y, P + 0.1);
      return i => { const a = -(i / (list.length - 1) - 0.5) * 4.4; o.rotation.z += (a - o.rotation.z) * 0.25; };
    }
    const feeds = [...g.LATHE.FEEDS, ...g.LATHE.PITCHES.map(p => "P" + p)];
    const gearDial = dial("gear", "변속 (회전수)", -3.9, 4.55, 0.24, g.LATHE.RPMS, "rpm"), feedDial = dial("feedsel", "이송·나사 피치 선택", -3.02, 4.55, 0.24, feeds, "이송 mm/rev");
    // 전원, 비상정지, 절삭유, 조명
    const lampOn = mat(0x0c5c2c, 0, 0.3, { emissive: 0x22ff77, emissiveIntensity: 0 });
    const knob = group(-4.12, 3.95, P, scene, true); cylZ(0.1, 0.05, M.steel, -4.12, 3.95, P + 0.02); cylZ(0.075, 0.07, M.black, 0, 0, 0.06, knob); rbox(0.035, 0.16, 0.06, M.red, 0, 0, 0.11, knob, 0.008); cylZ(0.05, 0.05, lampOn, -3.86, 3.95, P + 0.02);
    const button = (key, name, x, color) => { const m = mat(color, 0, 0.35, { emissive: color, emissiveIntensity: 0 }); cylZ(0.09, 0.04, M.steel, x, 3.95, P + 0.02); cylZ(0.065, 0.06, m, x, 3.95, P + 0.05); spot(key, name, 0.24, 0.24, 0.2, x, 3.95, P + 0.08); return m; };
    const coolLamp = button("coolant", "절삭유", -3.56, 0x1d6fd6), lightLamp = button("light", "작업등", -3.26, 0xd9a514);
    spot("power", "주전원", 0.42, 0.28, 0.2, -4.02, 3.95, P + 0.08);
    plate(1.15, 0.13, -3.7, 3.79, P, scene, (c, w, h) => { c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, w, h); [["주전원", .13], ["절삭유", .62], ["작업등", .885]].forEach(([s, x]) => text(c, s, w * x, h / 2 + 3, 58)); }, 800);
    cylZ(0.26, 0.03, M.yellow, -2.5, 4.05, P + 0.01, scene, 44); cylZ(0.13, 0.1, M.steel, -2.5, 4.05, P + 0.06);
    const stopBtn = group(-2.5, 4.05, P + 0.1, scene, true); // 선명한 적색 버섯 버튼. 누르면 불이 들어오고, 전기기능사 램프처럼 빛이 번지며 빛살이 돈다
    const stopRed = mat(0xe00a0a, 0, 0.35, { emissive: 0xff0000, emissiveIntensity: 0.25, side: T.DoubleSide, envMapIntensity: 0.35 }), stopFlare = kit.lampFlare(0xff1a1a, new T.Vector3(-2.5, 4.05, P + 0.22), 1.25);
    const mush = lathe([[0, 0.12], [0.12, 0.115], [0.19, 0.08], [0.21, 0.03], [0.18, 0]], stopRed, 0, 0, 0.02, stopBtn); mush.rotation.x = Math.PI / 2; spot("estop", "비상정지", 0.5, 0.5, 0.35, -2.5, 4.05, P + 0.15);

    /* ── DRO (디지털 눈금 표시기) ── */
    const droTex = canvasTexture(640, 300, () => {}), droCtx = droTex.image.getContext("2d"); let droAt = 0;
    cyl(0.05, 0.85, M.dull, -2.75, 5.6, -0.3); const dro = group(-2.75, 6.1, -0.1, scene); dro.rotation.set(-0.06, 0.25, 0);
    rbox(1.55, 0.86, 0.22, M.black, 0, 0, 0, dro, 0.04); const screen = add(new T.Mesh(new T.PlaneGeometry(1.4, 0.656), new T.MeshBasicMaterial({ map: droTex, toneMapped: false })), 0, 0, 0.115, dro); screen.castShadow = false;
    spot("dro", "DRO 표시기", 1.55, 0.86, 0.4, 0, 0, 0, dro);
    // 작업등
    pipe([[-2.3, 5.2, -0.6], [-2.1, 6.0, -0.75], [-1.4, 6.3, -0.6], [-0.95, 6.0, -0.25]], 0.03, M.black); const shade = lathe([[0.05, 0.16], [0.09, 0.12], [0.2, -0.06], [0.19, -0.06], [0.08, 0.1]], accent, -0.92, 5.94, -0.2); shade.rotation.set(0.5, 0, -0.2);
    const bulb = mat(0xfff6d8, 0, 0.4, { emissive: 0xfff0c0, emissiveIntensity: 0 }); add(new T.Mesh(new T.SphereGeometry(0.1, 16, 12), bulb), -0.92, 5.88, -0.16).castShadow = false;
    const lamp = new T.SpotLight(0xfff3d6, 0, 7, 0.6, 0.5, 1); lamp.position.set(-0.9, 5.9, -0.1); lamp.target.position.set(-1.1, AY, 0.1); scene.add(lamp, lamp.target);

    /* ── 척 ── */
    cylX(0.3, 0.14, M.dull, -2.18, AY, 0, scene, 48);
    const spin = group(0, AY, 0, scene, true), chuckC = -1.94;
    cylX(0.42, 0.34, M.steel, chuckC, 0, 0, spin, 64); cylX(0.425, 0.05, M.dull, chuckC - 0.12, 0, 0, spin, 64); cylX(0.13, 0.02, M.black, chuckC + 0.175, 0, 0, spin, 40);
    const jaws = [0, 1, 2].map(i => {
      const a = group(0, 0, 0, spin); a.rotation.x = i * Math.PI * 2 / 3;
      box(0.012, 0.44, 0.13, M.black, chuckC + 0.172, 0.21, 0, a); const sq = cyl(0.05, 0.012, M.black, chuckC, 0.42, 0, a, 4); sq.rotation.y = Math.PI / 4; cyl(0.075, 0.008, M.dull, chuckC, 0.42, 0, a, 24);
      const j = group(0, 0, 0, a); rbox(0.1, 0.34, 0.11, M.dull, X0 - 0.22, 0.17, 0, j, 0.012); rbox(0.24, 0.16, 0.1, M.dull, X0 - 0.12, 0.08, 0, j, 0.012); return j;
    });
    const blur = add(new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.3, 48, 1, true), mat(0xcfd5da, 0.6, 0.4, { transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })), X0 - 0.14, AY, 0); blur.rotation.z = Math.PI / 2; blur.castShadow = false; blur.userData.live = true;
    spot("chuck", "연동척 (흔들림 확인)", 0.7, 0.9, 0.9, -1.8, AY, 0);
    // 척 핸들
    const key = group(chuckC, AY + 0.42, 0, scene, true); cyl(0.035, 0.62, M.dull, 0, 0.33, 0, key); cylX(0.025, 0.62, M.dull, 0, 0.6, 0, key); cyl(0.055, 0.16, M.black, 0, 0.12, 0, key); const hands = group(0, 0.6, 0, key); { const skin = mat(0xe0a67e, 0, 0.6), cuff = mat(0x23485a, 0, 0.8); for (const s of [-1, 1]) { const h = add(new T.Mesh(new T.SphereGeometry(0.075, 18, 14), skin), s * 0.24, 0, 0, hands); h.scale.set(1.15, 0.85, 0.9); for (let i = 0; i < 4; i++) { const f = cyl(0.02, 0.1, skin, s * 0.24 + (i - 1.5) * 0.037, 0, 0.055, hands, 10); f.rotation.x = 0.25; } const c = cyl(0.062, 0.09, cuff, s * 0.27, 0.085, -0.03, hands, 18); c.rotation.z = -s * 0.35; } } spot("key", "척 핸들", 0.66, 0.8, 0.24, 0, 0.36, 0, key);
    rbox(0.5, 0.12, 0.3, M.black, -3.9, 5.28, 0.2, scene, 0.02);
    // 척 커버
    // 축 방향 x, 척 중심에서 반지름 0.64인 둥근 투명 커버. 각도는 위(0)에서 작업자 쪽(+)으로 잰다
    const guard = group(0, AY + 0.3, -0.62, scene, true), at = a => [-0.3 + Math.cos(a) * 0.64, 0.62 + Math.sin(a) * 0.64], A0 = -1.1, A1 = 1.95;
    { const p = [], id = []; for (let n = 0; n <= 40; n++) { const [y, z] = at(A0 + (A1 - A0) * n / 40); p.push(-2.17, y, z, -1.31, y, z); if (n < 40) { const q = n * 2; id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(p, 3)); geo.setIndex(id); geo.computeVertexNormals(); add(new T.Mesh(geo, mat(0xfff0c2, 0, 0.1, { transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false })), 0, 0, 0, guard).castShadow = false; }
    for (const x of [-2.17, -1.31]) { const pts = []; for (let n = 0; n <= 20; n++) pts.push(new T.Vector3(x, ...at(A0 + (A1 - A0) * n / 20))); add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 50, 0.018, 8), accent), 0, 0, 0, guard); }
    for (const a of [A0, A1]) cylX(0.018, 0.86, accent, -1.74, ...at(a), guard, 10);
    cylX(0.04, 0.95, M.dull, -1.74, 0, 0, guard); spot("guard", "척 커버", 0.86, 0.3, 1.2, -1.74, 0.3, 0.62, guard); spot("guard", "척 커버", 0.86, 0.6, 0.14, -1.74, 0.0, 1.24, guard);

    /* ── 이송 축과 왕복대 ── */
    for (const [y, r, m] of [[2.96, 0.055, M.steel], [2.76, 0.04, M.dull], [2.58, 0.035, M.steel]]) cylX(r, 6.3, m, 1.0, y, 0.6, scene, 20);
    const screwLines = add(new T.Mesh(new T.CylinderGeometry(0.057, 0.057, 6.3, 20, 1, true), mat(0xffffff, 0.8, 0.35, { map: (() => { const t = canvasTexture(16, 32, c => { c.fillStyle = "#cbd2d8"; c.fillRect(0, 0, 16, 32); c.fillStyle = "#59636c"; c.fillRect(0, 0, 16, 13); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 120); return t; })() })), 1.0, 2.96, 0.6); screwLines.rotation.z = Math.PI / 2;
    rbox(0.25, 0.6, 0.3, body, 4.2, 2.78, 0.58, scene, 0.03);
    function wheel(r, parent, x, y, z, axis, key, name) {
      const o = group(x, y, z, parent), s = group(0, 0, 0, o); if (axis === "x") o.rotation.y = Math.PI / 2;
      add(new T.Mesh(new T.TorusGeometry(r, 0.032, 12, 40), M.steel), 0, 0, 0.1, s); for (let i = 0; i < 3; i++) { const a = i * 2.094; const b = rbox(0.045, r, 0.03, M.steel, Math.sin(a) * r / 2, Math.cos(a) * r / 2, 0.1, s, 0.008); b.rotation.z = -a; }
      cylZ(0.06, 0.14, M.dull, 0, 0, 0.07, s); cylZ(0.1, 0.07, M.dull, 0, 0, 0.0, s, 40); for (let i = 0; i < 20; i++) { const a = i * 0.314; const b = box(0.005, i % 5 ? 0.02 : 0.034, 0.072, M.black, Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0, s); b.rotation.z = -a; }
      cylZ(0.035, 0.18, M.black, r * 0.95, 0, 0.21, s); spot(key, name, r * 2.3, r * 2.3, 0.36, 0, 0, 0.12, o); return s;
    }
    const carriage = group(0, 0, 0, scene, true);
    rbox(1.0, 0.13, 1.45, cast, 0.16, 3.53, 0.06, carriage, 0.02); rbox(1.0, 0.8, 0.2, body, 0.16, 3.05, 0.76, carriage, 0.03); rbox(0.98, 0.05, 0.215, accent, 0.16, 3.42, 0.76, carriage, 0.01);
    const hwZ = wheel(0.21, carriage, -0.14, 3.02, 0.87, "z", "carriage", "왕복대 핸들 (Z)"), hwX = wheel(0.12, carriage, 0.12, 3.56, 0.86, "z", "cross", "가로 이송 핸들 (X)");
    const leverOn = (key, name, x, y, len, parent = carriage) => { const o = group(x, y, 0.88, parent); cylZ(0.06, 0.06, M.dull, 0, 0, 0, o); cyl(0.02, len, M.steel, 0, -len / 2, 0.05, o); add(new T.Mesh(new T.SphereGeometry(0.045, 16, 12), M.black), 0, -len, 0.05, o); spot(key, name, 0.2, len + 0.16, 0.24, 0, -len / 2, 0.06, o); return o; };
    const feedLever = leverOn("feed", "자동 이송 레버", 0.24, 3.16, 0.26), nutLever = leverOn("nut", "하프 너트 레버", 0.5, 3.2, 0.24);
    const startLever = group(0.72, 2.58, 0.6, carriage); rbox(0.12, 0.16, 0.14, M.dull, 0, 0, 0, startLever, 0.02); const sl = group(0, 0, 0, startLever); cylZ(0.022, 0.5, M.steel, 0, 0, 0.28, sl); add(new T.Mesh(new T.SphereGeometry(0.06, 18, 14), M.red), 0, 0, 0.55, sl); spot("lever", "주축 레버 (정회전·중립·역회전)", 0.26, 0.3, 0.5, 0, 0, 0.4, sl);
    plate(0.24, 0.3, 0.52, 2.78, 0.862, carriage, (c, w, h) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); text(c, "↑ 정회전", w / 2, h * .2, 54); text(c, "중립", w / 2, h * .5, 54); text(c, "↓ 역회전", w / 2, h * .8, 54); }, 256);
    const cross = group(0, 0, 0, carriage); rbox(0.44, 0.1, 1.15, cast, 0.16, 3.64, 0.4, cross, 0.015); for (const s of [-1, 1]) box(0.03, 0.012, 1.1, M.groove, 0.16 + s * 0.12, 3.692, 0.4, cross);
    const swivel = group(0.16, 3.72, 0.34, cross); cyl(0.24, 0.06, M.dull, 0, 0, 0, swivel, 48); rbox(0.86, 0.07, 0.3, cast, 0.14, 0.05, 0, swivel, 0.012);
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; const b = box(0.005, 0.01, i % 3 ? 0.02 : 0.04, M.black, Math.sin(a) * 0.235, 0.031, Math.cos(a) * 0.235, swivel); b.rotation.y = a; }
    const hwC = wheel(0.1, swivel, 0.58, 0.1, 0, "x", "compound", "복식 공구대 핸들");
    const top = group(0, 0, 0, cross), slide = rbox(0.6, 0.08, 0.28, M.dull, 0.16, 3.83, 0.34, top, 0.012);
    rbox(0.3, 0.42, 0.3, cast, 0.17, 4.08, 0.34, top, 0.02); cyl(0.05, 0.16, M.steel, 0.17, 4.36, 0.34, top); const ph = cylX(0.022, 0.36, M.steel, 0.32, 4.42, 0.34, top); ph.rotation.z = Math.PI / 2 - 0.5; add(new T.Mesh(new T.SphereGeometry(0.045, 14, 10), M.black), 0.49, 4.51, 0.34, top);
    for (const [x, z] of [[0.07, 0.24], [0.27, 0.24], [0.07, 0.44], [0.27, 0.44]]) { cyl(0.025, 0.05, M.dull, x, 4.31, z, top, 4); } spot("post", "공구대 (공구 고르기)", 0.42, 0.6, 0.46, 0.17, 4.2, 0.34, top);
    // 공구. 원점이 날끝
    const carbide = mat(0xd9a93a, 0.5, 0.35), tools = {}, tri = (pts, depth, m, parent) => { const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))), o = add(new T.Mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), m), 0, -depth, 0, parent); o.rotation.x = -Math.PI / 2; return o; };
    for (const k in TOOLS) { const o = tools[k] = group(TOOLS[k].off[1] * K, AY, TOOLS[k].off[0] * K, top); const ox = -o.position.x, oz = -o.position.z;
      // 섕크는 공구대까지 이어진다
      if (k === "bore") { cylX(0.024, 0.34, M.dull, 0.17, -0.005, 0.03, o, 20); tri([[0, 0], [0.04, 0.006], [0.035, 0.03], [0.006, 0.02]].map(([x, z]) => [x, z]), 0.014, carbide, o); rbox(0.12, 0.08, 0.22, M.black, ox + 0.1, -0.01, 0.1, o, 0.01); }
      else { const w = k === "groove" ? 0.014 : 0.08, x0 = k === "turn" ? 0.044 : k === "groove" ? 0.006 : 0; rbox(0.085, 0.08, 0.26 + oz, M.black, k === "turn" ? 0.05 : x0 + 0.02, -0.055, 0.06 + (0.26 + oz) / 2, o, 0.008);
        if (k === "turn") tri([[0, 0], [0.075, 0.011], [0.066, 0.085], [0.008, 0.075]], 0.018, carbide, o); else if (k === "groove") { box(0.012, 0.05, 0.1, M.dull, 0.006, -0.032, 0.05, o); box(0.012, 0.012, 0.03, carbide, 0.006, -0.006, 0.015, o); }
        else if (k === "chamfer") tri([[0, 0], [0.04, 0.04], [0, 0.09], [-0.04, 0.04]], 0.018, carbide, o); else tri([[0, 0], [0.03, 0.052], [0.03, 0.09], [-0.03, 0.09], [-0.03, 0.052]], 0.018, carbide, o); } }
    // 절삭유 노즐
    const nozzle = group(0, 0, 0, carriage); const nz = [[0.5, 3.6, -0.5], [0.55, 4.6, -0.55], [0.3, 4.95, -0.25], [0.12, 4.75, 0.02]].map(p => new T.Vector3(...p)); add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(nz), 40, 0.028, 10), M.blue), 0, 0, 0, nozzle); lathe([[0.012, -0.1], [0.032, 0], [0.032, 0.07]], accent, 0.118, 4.72, 0.022, nozzle);
    // 물줄기: 노즐에서 날끝으로 휘어 떨어지고, 닿은 자리에서 튀고, 칩 받이로 흘러내린다
    const fluidM = mat(0xd6f3ee, 0, 0.08, { transparent: true, opacity: 0.72, depthWrite: false, emissive: 0x8fc9c4, emissiveIntensity: 0.25 }), stream = add(new T.Mesh(new T.BufferGeometry(), fluidM), 0, 0, 0, nozzle); stream.castShadow = false;
    const dropM = mat(0xe4f8f4, 0, 0.05, { transparent: true, opacity: 0.8, depthWrite: false, emissive: 0x9fd4cf, emissiveIntensity: 0.3 }), drops = new T.InstancedMesh(new T.SphereGeometry(0.012, 7, 5), dropM, 130), wetDrops = []; drops.frustumCulled = false; scene.add(drops); for (let i = 0; i < 130; i++) wetDrops.push({ life: 0 });
    const pool = add(new T.Mesh(new T.PlaneGeometry(4.6, 1.8), mat(0xbfe6dc, 0.1, 0.08, { transparent: true, opacity: 0, depthWrite: false })), 0.2, 2.25, 0.05); pool.rotation.x = -Math.PI / 2; pool.castShadow = false; pool.userData.live = true;
    // 연기: 마른 채로 뜨겁게 깎을 때
    const smokeMap = canvasTexture(64, 64, c => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, "rgba(92,100,112,.95)"); q.addColorStop(1, "rgba(92,100,112,0)"); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }), smoke = []; for (let i = 0; i < 16; i++) { const q = new T.Sprite(new T.SpriteMaterial({ map: smokeMap, transparent: true, depthWrite: false })); q.visible = false; q.userData.live = true; scene.add(q); smoke.push({ q, life: 0 }); }
    let wetK = 0;

    /* ── 심압대 ── */
    const tail = group(0, 0, 0, scene, true); rbox(0.95, 0.24, 1.0, cast, 0.62, 3.58, 0, tail, 0.03); rbox(0.75, 0.5, 0.46, body, 0.6, 3.9, 0, tail, 0.05); cylX(0.25, 0.95, body, 0.6, AY, 0, tail, 44); cylX(0.255, 0.05, accent, 0.18, AY, 0, tail, 44);
    const hwQ = wheel(0.24, tail, 1.07, AY, 0, "x", "quill", "심압축 핸들"), clampLever = group(0.75, 3.72, 0.52, tail); cylZ(0.05, 0.1, M.dull, 0, 0, 0, clampLever); cyl(0.022, 0.42, M.steel, 0, 0.2, 0.05, clampLever); add(new T.Mesh(new T.SphereGeometry(0.05, 14, 10), M.black), 0, 0.42, 0.05, clampLever); spot("tclamp", "심압대 고정 레버", 0.24, 0.56, 0.24, 0, 0.22, 0.05, clampLever); spot("tail", "심압대 (끌어서 옮기기)", 0.7, 0.9, 0.56, 0.55, 3.95, 0, tail);
    const quill = group(0, AY, 0, tail), qbar = cylX(0.12, 1, M.steel, 0, 0, 0, quill, 40), tips = {};
    for (const k in TAILS) { const o = tips[k] = group(0, 0, 0, quill), L = LENS[k] * K, R = (TAILS[k].d || 0) / 2 * K;      // 원점이 끝
      if (k === "center") { lathe([[0.001, 0], [0.058, 0.1], [0.058, 0.13]], M.steel, 0, 0, 0, o).rotation.z = -Math.PI / 2; cylX(0.1, 0.12, M.dull, 0.2, 0, 0, o, 32); cylX(0.07, L - 0.2, M.steel, 0.16 + (L - 0.2) / 2, 0, 0, o); }
      else { const cone = R / Math.tan(TAILS[k].half * Math.PI / 180); lathe([[0.0005, 0], [R, cone], [R, cone + 0.04]], M.steel, 0, 0, 0, o).rotation.z = -Math.PI / 2; const fl = L - 0.16; if (fl > 0.05) { cylX(R * 0.94, fl, M.dull, cone + fl / 2, 0, 0, o, 20); for (let i = 0; i < fl / (R * 1.3); i++) { const q = ring(R * 0.9, R * 0.16, M.steel, cone + 0.02 + i * R * 1.3, 0, 0, o, "x"); q.rotation.y += 0.5; } } cylX(0.09, 0.16, M.black, L - 0.07, 0, 0, o, 28); } }

    /* ── 발 브레이크, 공구 수레 ── */
    const brake = group(-0.1, 0.36, 1.0, scene, true); rbox(5.0, 0.07, 0.16, accent, 0, 0, 0, brake, 0.015); for (const x of [-2.3, 2.3]) box(0.06, 0.06, 0.4, M.dull, x, 0, -0.22, brake); spot("brake", "발 브레이크 (누르고 있기)", 5.0, 0.26, 0.3, 0, 0, 0, brake);
    const TX = -6.3;
    { const o = group(TX - 0.3, 3.1, 0.3); const c = add(new T.Mesh(new T.TorusGeometry(0.17, 0.03, 10, 30, Math.PI * 1.1), M.dull), 0, 0, 0, o); c.rotation.x = Math.PI / 2; cylX(0.035, 0.34, M.steel, 0.34, 0, 0.0, o); cylX(0.05, 0.2, M.black, 0.5, 0, 0, o); const r = group(TX + 0.05, 3.06, -0.05); box(0.95, 0.03, 0.06, M.steel, 0, 0, 0, r); box(0.05, 0.03, 0.25, M.steel, -0.4, 0, 0.1, r); rbox(0.2, 0.05, 0.14, M.black, -0.18, 0.01, 0, r, 0.01); box(0.04, 0.03, 0.22, M.steel, -0.26, 0, 0.1, r); }
    for (let i = 0; i < 3; i++) cyl(0.12 - i * 0.02, 0.34, M.dull, TX + 0.45, 3.2, 0.5 - i * 0.28); spot("bench", "수레 위 측정기 (재기)", 1.5, 0.7, 1.1, TX, 3.2, 0.2);

    const store = g.createStore3d(kit, { scene, spot, group, base, cast, accent, carbide });

    /* ── 안전 펜스: 뒤와 양옆은 철망, 앞은 여닫는 출입문 ── */
    const FX = 8.2, FB = -4.2, FF = 5.2, FH = 4.6, yellow = mat(0xf5b800, 0.1, 0.45), wire = (() => { const t = canvasTexture(64, 64, c => { c.clearRect(0, 0, 64, 64); c.strokeStyle = "#2f353b"; c.lineWidth = 5; c.strokeRect(0, 0, 64, 64); }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
    const stripes = (c, w, h) => { c.fillStyle = "#facc15"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; for (let i = -h; i < w + h; i += h * 1.6) { c.beginPath(); c.moveTo(i, h); c.lineTo(i + h, 0); c.lineTo(i + h * 1.8, 0); c.lineTo(i + h * 0.8, h); c.fill(); } };
    const sign = (a, b, col) => (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.save(); stripes(c, w, h * 0.16); c.translate(0, h * 0.84); stripes(c, w, h * 0.16); c.restore(); text(c, a, w / 2, h * 0.42, 150, col); text(c, b, w / 2, h * 0.7, 62); };
    const fpost = (x, z) => { cyl(0.075, FH, yellow, x, FH / 2, z, scene, 18); cyl(0.19, 0.05, M.black, x, 0.03, z, scene, 22); };
    function run(x0, z0, x1, z1, n, signs = {}) {
      const len = Math.hypot(x1 - x0, z1 - z0) / n, turn = Math.atan2(-(z1 - z0), x1 - x0);
      for (let i = 0; i <= n; i++) fpost(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n);
      for (let i = 0; i < n; i++) { const o = group(x0 + (x1 - x0) * (i + 0.5) / n, 0, z0 + (z1 - z0) * (i + 0.5) / n); o.rotation.y = turn; for (const y of [0.3, FH - 0.12]) rbox(len - 0.1, 0.08, 0.06, yellow, 0, y, 0, o, 0.012);
        const t = wire.clone(); t.needsUpdate = true; t.repeat.set(Math.round(len / 0.24), Math.round((FH - 0.4) / 0.24)); const p = add(new T.Mesh(new T.PlaneGeometry(len - 0.14, FH - 0.46), mat(0xffffff, 0.3, 0.6, { map: t, transparent: true, alphaTest: 0.25, side: T.DoubleSide })), 0, FH / 2 + 0.09, 0, o); p.castShadow = false;
        if (signs[i]) for (const s of [1, -1]) { const q = plate(1.9, 1.1, 0, 2.9, s * 0.05, o, signs[i], 720); q.rotation.y = s > 0 ? 0 : Math.PI; } }
    }
    const safe = sign("안전제일", "보안경·안전화 착용", "#0b7a3b"), ban = sign("장갑 금지", "회전체 말림 주의", "#c81e1e"), no = sign("출입금지", "실습자 외 접근 금지", "#c81e1e");
    run(-FX, FB, FX, FB, 5, { 0: no, 1: ban, 3: safe, 4: no }); run(-FX, FF, -FX, FB, 3, { 1: no }); run(FX, FB, FX, FF, 3, { 1: no }); run(-FX, FF, -5.4, FF, 1); run(5.4, FF, FX, FF, 1);
    const gate = group(-5.4, 0, FF, scene, true), leaf = rbox(10.7, 0.22, 0.06, mat(0xffffff, 0, 0.6, { map: (() => { const t = canvasTexture(1024, 32, stripes); t.wrapS = T.RepeatWrapping; return t; })() }), 5.4, 2.1, 0, gate, 0.01); leaf.geometry.dispose(); leaf.geometry = new T.BoxGeometry(10.7, 0.2, 0.06);
    spot("gate", "안전 펜스 출입문", 10.7, 0.6, 0.3, 5.4, 2.1, 0, gate); spot("gate", "안전 펜스 출입문", 0.5, FH, 0.5, 0, FH / 2, 0, gate); cyl(0.11, 0.4, M.red, -5.4, 2.1, FF);
    const line = plate(15.9, 0.26, 0, 0.012, FF + 0.35, scene, stripes, 2048); line.rotation.x = -Math.PI / 2;

    const teacher = g.createTeacher3d(kit, [5.35, 1.35]); hits.push(...teacher.hits); NAMES.teacher = "김부장 (다시 듣기)";

    /* ── 이름표 ── */
    for (const [t, x, y, z] of [["주축대", -3.3, 5.5, 0.4], ["베드", 2.2, 3.1, 0.7], ["칩 받이", 0.2, 2.1, 1.2], ["발 브레이크", 1.2, 0.5, 1.2], ["비상정지", -2.5, 3.72, 1.0], ["변속", -3.9, 5.02, 0.9], ["이송 선택", -3.02, 5.02, 0.9], ["DRO", -2.75, 6.7, 0], ["공구 수레", -6.3, 3.75, 0.3], ["소재 보관함", -3.25, 2.05, 1.0], ["절삭유 탱크", 3.2, 2.05, 0.9]]) label(t, x, y, z, 0.82);
    const moving = [["척", -1.9, AY + 0.55, 0.3, scene], ["왕복대 핸들", -0.14, 2.68, 1.1, carriage], ["가로 핸들", 0.12, 3.78, 1.1, carriage], ["공구대", 0.17, 4.72, 0.34, top], ["복식 핸들", 0.62, 4.08, 0, swivel], ["주축 레버", 0.72, 2.38, 1.2, carriage], ["이송", 0.24, 2.8, 1.05, carriage], ["하프 너트", 0.55, 3.34, 1.05, carriage], ["심압대", 0.6, 4.7, 0.2, tail], ["심압축 핸들", 1.3, 4.65, 0.1, tail]].map(([t, x, y, z, p]) => { const n = labels.children.length; label(t, x, y, z, 0.82); const s = labels.children[n]; if (p !== scene) { s.userData.live = true; if (p === swivel) s.position.y = 0.36; p.add(s); } return s; });

    /* ── 움직이지 않는 부품은 재질별로 합친다 ── */
    (function merge() {
      scene.updateMatrixWorld(true); const by = new Map();
      (function walk(o) { if (o.userData.live || o === labels) return; if (o.isMesh && !o.isInstancedMesh && o.visible && !Array.isArray(o.material)) { const k = o.material.uuid + o.castShadow; (by.get(k) || by.set(k, []).get(k)).push(o); } o.children.forEach(walk); })(scene);
      for (const list of by.values()) { if (list.length < 2) continue; const geos = list.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld)), out = new T.BufferGeometry();
        for (const [n, s] of [["position", 3], ["normal", 3], ["uv", 2]]) { const d = new Float32Array(geos.reduce((a, x) => a + x.attributes[n].array.length, 0)); let at = 0; for (const x of geos) { d.set(x.attributes[n].array, at); at += x.attributes[n].array.length; } out.setAttribute(n, new T.BufferAttribute(d, s)); }
        const q = new T.Mesh(out, list[0].material); q.castShadow = list[0].castShadow; q.receiveShadow = true; scene.add(q); list.forEach(o => { o.parent.remove(o); }); geos.forEach(x => x.dispose()); }
    })();

    /* ── 공작물 ── */
    const workGroup = group(0, AY, 0, scene, true), wobble = group(0, 0, 0, workGroup), N = 72;
    const workMesh = add(new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.88, roughness: 0.3 })), 0, 0, 0, wobble), threadMesh = add(new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ metalness: 0.9, roughness: 0.28, side: T.DoubleSide })), 0, 0, 0, wobble);
    const TINT = { steel: [0.86, 0.88, 0.9], alu: [0.93, 0.94, 0.95], brass: [0.93, 0.72, 0.3] }, RAW = { steel: [0.2, 0.19, 0.19], alu: [0.5, 0.51, 0.53], brass: [0.5, 0.35, 0.13] };
    let built = -1;
    function buildWork(w) {
      const pos = [], nor = [], col = [], idx = [], C = s => s ? TINT[w.mat].map(v => v * (1 - Math.min(0.3, s * 0.03))) : RAW[w.mat];
      const X = z => X0 + z * K;
      function strip(x0, r0, x1, r1, nx, nr, c) { const b = pos.length / 3; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), f = 0.93 + 0.07 * Math.cos(a * 2); pos.push(x0, r0 * K * cs, r0 * K * sn, x1, r1 * K * cs, r1 * K * sn); nor.push(nx, nr * cs, nr * sn, nx, nr * cs, nr * sn); for (let j = 0; j < 2; j++) col.push(c[0] * f, c[1] * f, c[2] * f); if (i < N) { const q = b + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
      const tz = []; let th = null;
      w.t.each(w.o.left, w.S, (a, b, p, q) => { if (p < 900 && w.pitch) { th = th || [a, b]; th[1] = b; } });
      const side = (P, sgn) => P.segs.forEach((t, i) => {
        const p = Math.abs(t.p), q = Math.abs(t.q); if (sgn > 0 || p > 0.01 || q > 0.01) { const dx = t.b - t.a, dr = q - p, L = Math.hypot(dx, dr) || 1;
          let list = [[t.a, t.b]]; if (sgn > 0 && th) { list = []; if (t.a < th[0]) list.push([t.a, Math.min(t.b, th[0])]); if (t.b > th[1]) list.push([Math.max(t.a, th[1]), t.b]); if (t.b > th[0] && t.a < th[1]) tz.push([Math.max(t.a, th[0]), Math.min(t.b, th[1])]); }
          for (const [a, b] of list) { const v = z => p + dr * (z - t.a) / (dx || 1); strip(X(a), v(a), X(b), v(b), -sgn * dr / L, sgn * dx / L, C(t.s)); } }
        const n = P.segs[i + 1]; if (n) { const r = Math.abs(n.p); if (Math.abs(r - q) > 1e-4) strip(X(t.b), q, X(t.b), r, (q > r ? 1 : -1) * sgn, 0, C(Math.max(t.s && n.s ? Math.max(t.s, n.s) : t.s || n.s))); }
      });
      side(w.o, 1); side(w.i, -1);
      const S = w.S; strip(X(S), Math.abs(w.i.at(S, -1)), X(S), w.o.at(S, -1), 1, 0, C(w.face)); strip(X(w.o.left), Math.abs(w.i.at(w.o.left)), X(w.o.left), w.o.at(w.o.left), -1, 0, C(0));
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx); workMesh.geometry.dispose(); workMesh.geometry = geo; workMesh.material.side = T.DoubleSide;
      // 나사산: 오른나사 나선으로 파인 골
      threadMesh.visible = !!tz.length; threadMesh.geometry.dispose(); threadMesh.geometry = new T.BufferGeometry();
      if (tz.length) { const a = Math.min(...tz.map(v => v[0])), b = Math.max(...tz.map(v => v[1])), n = Math.ceil((b - a) / w.pitch * 10), ps = [], id = []; threadMesh.material.color.setRGB(...TINT[w.mat]);
        for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n, e = Math.min(b - 1e-6, Math.max(a + 1e-6, z)), R = w.o.at(e) ?? 1, root = Math.min(R, w.t.at(e) ?? R); for (let j = 0; j <= 48; j++) { const th2 = j / 48; let f = z / w.pitch - th2; f -= Math.floor(f); const r = Math.min(R, root + Math.abs(f - 0.5) * w.pitch * 1.732); ps.push(X(z), r * K * Math.cos(th2 * 2 * Math.PI), r * K * Math.sin(th2 * 2 * Math.PI)); if (i < n && j < 48) { const q = i * 49 + j; id.push(q, q + 49, q + 1, q + 49, q + 50, q + 1); } } }
        threadMesh.geometry.setAttribute("position", new T.Float32BufferAttribute(ps, 3)); threadMesh.geometry.setIndex(id); threadMesh.geometry.computeVertexNormals(); }
    }

    /* ── 칩: 깎는 동안 튀고, 칩 받이에 쌓인다 ── */
    const chipMat = mat(0xffffff, 0.85, 0.3), chipGeo = new T.TorusGeometry(0.03, 0.007, 5, 10, 4.6), chips = new T.InstancedMesh(chipGeo, chipMat, 60), pile = new T.InstancedMesh(chipGeo, chipMat, 320), O = new T.Object3D(), fly = [];
    for (const q of [chips, pile]) { q.frustumCulled = false; q.castShadow = true; scene.add(q); } chips.count = 60;
    for (let i = 0; i < 320; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * (0.3 + i / 500); O.position.set(-1.15 + Math.cos(a) * r * 1.3, 2.25 + Math.max(0, 0.14 + i / 2600 - r * 0.2) * rnd(), 0.35 + Math.sin(a) * r * 0.55); O.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); O.scale.setScalar(0.8 + rnd()); O.updateMatrix(); pile.setMatrixAt(i, O.matrix); }
    for (let i = 0; i < 60; i++) fly.push({ life: 0 });

    // 지금 만질 부품을 가리키는 화살표
    const arrow = group(0, 0, 0, scene, true), glowM = new T.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false, depthTest: false, transparent: true }); { const c = new T.Mesh(new T.ConeGeometry(0.13, 0.26, 20), glowM); c.rotation.x = Math.PI; c.position.y = 0.13; c.renderOrder = 9; arrow.add(c); const s = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.24, 14), glowM); s.position.y = 0.36; s.renderOrder = 9; arrow.add(s); }

    /* ── 시점과 조작 ── */
    const VIEWS = { chuck: { yaw: 0.38, pitch: 0.42, dist: 3.5, at: [-1.75, AY + 0.25, 0.05] }, home: { yaw: 0.04, pitch: 0.25, dist: 15, at: [0.5, 3.65, 0] }, work: { yaw: 0.18, pitch: 0.62, dist: 3.6, at: [-1.1, AY - 0.05, 0.1] }, tip: { yaw: 0.1, pitch: 0.95, dist: 1.5, at: null }, head: { yaw: -0.05, pitch: 0.2, dist: 5, at: [-3.2, 4.3, 0.6] }, apron: { yaw: 0.05, pitch: 0.3, dist: 4.4, at: null }, tail: { yaw: 0.45, pitch: 0.4, dist: 5, at: null }, top: { yaw: 0, pitch: 1.45, dist: 11, at: [0, 3.5, 0] }, cart: { yaw: 0.16, pitch: 0.86, dist: 4.3, at: [-6.25, 2.0, 0.9] }, cab1: { yaw: 0.12, pitch: 0.16, dist: 5.4, at: [-3.3, 1.4, 0.6] }, cab2: { yaw: -0.12, pitch: 0.18, dist: 4.6, at: [3.1, 1.3, 0.5] }, teacher: { yaw: -0.15, pitch: 0.08, dist: 6.4, at: [5.2, 5.2, 1.2] } };
    const view = JSON.parse(JSON.stringify(VIEWS.home)); let follow = null;
    const el = renderer.domElement, touches = new Map(), ray = new T.Raycaster(); let press = null, cw = 0, ch = 0;
    const spread = () => Math.max(1, 1.5 / camera.aspect);
    function look() { view.pitch = Math.max(0.03, Math.min(1.5, view.pitch)); view.dist = Math.max(0.55, Math.min(26, view.dist)); const d = view.dist * spread(), [x, y, z] = view.at; camera.near = Math.min(0.1, d * 0.1); camera.updateProjectionMatrix(); camera.position.set(x + Math.sin(view.yaw) * Math.cos(view.pitch) * d, Math.max(0.2, y + Math.sin(view.pitch) * d), z + Math.cos(view.yaw) * Math.cos(view.pitch) * d); camera.lookAt(x, y, z); }
    function pick(e) { const r = el.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); const l = ray.intersectObjects(hits); if (!l.length) return null; const a = l[0]; /* 겹치면 작은 부품이 먼저 */ const big = { chuck: 1, tail: 1, post: 1, guard: 1 }; const s = l.find(h => h.distance < a.distance + 0.7 && !big[h.object.userData.key]); return (big[a.object.userData.key] && s || a).object.userData.key; }
    const TURN = { carriage: [1, 0], cross: [0, 1], compound: [-1, 0], quill: [-1, 0], tail: [1, 0], gear: [1, 0], feedsel: [1, 0], key: [1, 0] };
    const tip = document.createElement("div"); tip.className = "tip"; tip.hidden = true; host.appendChild(tip);
    // 화면을 상하좌우로 옮긴다: 끌린 만큼(px)
    function pan(mx, my) { const k = view.dist * spread() * 0.611 / ch, sy = Math.sin(view.yaw), cy = Math.cos(view.yaw), up = my * k, s = mx * k; follow = null; view.at[0] += -cy * s - sy * Math.sin(view.pitch) * up; view.at[1] += Math.cos(view.pitch) * up; view.at[2] += sy * s - cy * Math.sin(view.pitch) * up; [[-9, 9], [0, 9], [-5, 7]].forEach(([a, b], i) => { view.at[i] = Math.max(a, Math.min(b, view.at[i])); }); }
    el.addEventListener("pointerdown", e => { if (press && touches.size) { onPart(press.key, "up"); press = null; } el.setPointerCapture(e.pointerId); tip.hidden = true; const key = touches.size || e.button || e.ctrlKey || e.shiftKey ? null : pick(e); press = key ? { key, x: e.clientX, y: e.clientY, left: 0, moved: false } : null; if (key) onPart(key, "down"); touches.set(e.pointerId, e); });
    el.addEventListener("pointermove", e => {
      const prev = touches.get(e.pointerId);
      if (!prev) { if (e.pointerType === "mouse") { const k = pick(e), r = host.getBoundingClientRect(); el.style.cursor = k ? TURN[k] ? "ew-resize" : "pointer" : "grab"; tip.hidden = !k; if (k) { tip.textContent = NAMES[k] + (k === "cross" ? " · 위아래로 끌거나 휠" : TURN[k] ? " · 좌우로 끌거나 휠" : ""); tip.style.left = Math.min(r.width - 150, e.clientX - r.left + 14) + "px"; tip.style.top = e.clientY - r.top + 16 + "px"; } } return; }
      touches.set(e.pointerId, e); const mx = e.clientX - prev.clientX, my = e.clientY - prev.clientY;
      if (touches.size > 1) { const o = [...touches].find(([id]) => id !== e.pointerId)[1], far = p => Math.hypot(p.clientX - o.clientX, p.clientY - o.clientY); view.dist *= (far(prev) || 1) / (far(e) || 1); pan(mx / 2, my / 2); }        // 두 손가락: 벌리면 확대, 함께 밀면 이동
      else if (press && TURN[press.key]) { const t = TURN[press.key]; press.left += mx * t[0] + my * t[1]; const n = Math.trunc(press.left / 7); if (n) { press.left -= n * 7; press.moved = true; onPart(press.key, "turn", n); } return; }
      else if (press) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7) return; if (press.key === "brake") return; press.moved = true; view.yaw -= mx * 0.007; view.pitch += my * 0.007; }
      else if (e.ctrlKey || e.shiftKey || e.buttons & 2) pan(mx, my);
      else { view.yaw -= mx * 0.007; view.pitch += my * 0.007; }
      look();
    });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, e => { touches.delete(e.pointerId); if (press) { onPart(press.key, "up"); if (type === "pointerup" && !press.moved) onPart(press.key, "click"); } press = null; });
    el.addEventListener("pointerleave", () => { tip.hidden = true; }); el.addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("wheel", e => { e.preventDefault(); const k = pick(e); if (TURN[k] && !e.ctrlKey) return onPart(k, "turn", e.deltaY < 0 ? -1 : 1); view.dist *= e.deltaY > 0 ? 1.08 : 0.92; look(); }, { passive: false });
    function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h || w === cw && h === ch) return; cw = w; ch = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); look(); }

    let last = 0, keyK = 0, keyA = 0, guardK = 1, gateK = 0, flying = null, hw = {}; const V = new T.Vector3();
    function draw(m, o = {}) {
      resize(); const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      const w = m.work, t = m.tip(), to = (v, goal, s = 6) => v + (goal - v) * (1 - Math.exp(-dt * s));
      // 주축
      spin.rotation.x = m.angle; workGroup.rotation.x = m.angle; blur.material.opacity = Math.min(0.28, m.rpm / 2500);
      const grip = w ? w.o.max(-200, 0) * K : 0.06, open = w ? 0.05 * Math.max(0, 1 - m.torque / 25) : 0.05; for (const j of jaws) j.position.y = Math.max(0.03, grip) + open;
      workGroup.visible = !!w && !(m.accident?.kind === "loose"); wobble.position.y = w ? m.runout * 1.6 * K : 0;
      if (w && built !== m.version) { built = m.version; buildWork(w); }
      // 척 핸들과 커버
      keyK = to(keyK, m.key ? 1 : 0); const fk = m.accident?.kind === "key", fw = m.accident?.kind === "loose";
      if ((fk || fw) && !flying) flying = now; if (!m.accident) { flying = null; if (loose.visible) loose.visible = false; }
      const ft = flying ? (now - flying) / 1000 : 0;
      if (fk) { key.position.set(chuckC + ft * 0.6, Math.max(0.1, AY + 0.5 + ft * 5 - ft * ft * 4.5), ft * 5.5); key.rotation.set(ft * 14, 0, ft * 6); if (ft > 1.6) { key.position.set(-1, 0.1, 4.4); key.rotation.set(1.57, 0, 0.5); } }
      else { const q = keyK * keyK * (3 - 2 * keyK), up = Math.sin(q * Math.PI) * 0.4; key.position.set(-3.9 + (chuckC + 3.9) * q, (5.36 + (AY + 0.4 - 5.36) * q) + up, 0.2 * (1 - q)); keyA = to(keyA, -m.torque * 0.17, 14); key.rotation.set(0, keyA * q, (1 - q) * 1.45); hands.visible = q > 0.02 && q < 0.999 || m.key; }
      if (fw && w) { loose.visible = true; loose.scale.set(w.D * K, w.L * K, w.D * K); const q = Math.min(ft, 1.3); loose.position.set(-0.6 + q * 1.8, Math.max(0.15, AY + q * 2.4 - q * q * 4.4), q * 3.6); loose.rotation.set(q * 9, q * 4, 1.57 + q * 5); }
      guardK = to(guardK, m.guard ? 0 : 1); guard.rotation.x = -guardK * 1.75; gateK = to(gateK, m.gate ? 0 : 1, 4); gate.rotation.y = -gateK * 1.5; gate.scale.x = 1 - gateK * 0.55;
      // 왕복대
      carriage.position.x = X0 + m.cz * K; cross.position.z = m.cx * K; const A = m.alpha * Math.PI / 180; top.position.set(-m.cc * Math.cos(A) * K, 0, m.cc * Math.sin(A) * K); swivel.rotation.y = A;
      for (const k in tools) { tools[k].visible = k === m.tool; if (k === m.tool) { tools[k].position.y = AY + m.height[k] * K; } }
      hwZ.rotation.z = -m.cz * 0.06; hwX.rotation.z = m.cx * 2 * Math.PI / 5 * 0.5; hwC.rotation.z = -m.cc * Math.PI / 2.5; hwQ.rotation.z = m.tail.quill * Math.PI / 2.5;
      hw.f = to(hw.f || 0, m.feed ? m.feed.axis === "z" ? 0.75 : -0.75 : 0, 12); feedLever.rotation.z = hw.f; hw.n = to(hw.n || 0, m.halfNut ? 0.9 : 0, 12); nutLever.rotation.z = -hw.n; hw.s = to(hw.s || 0, m.lever, 12); sl.rotation.x = -hw.s * 0.42;
      gearDial(g.LATHE.RPMS.indexOf(m.rpmSet)); feedDial(feeds.indexOf(m.pitchSet ? "P" + m.pitchSet : m.feedSet));
      knob.rotation.z = m.power ? -1.57 : 0; lampOn.emissiveIntensity = m.power ? 1.6 : 0; coolLamp.emissiveIntensity = m.coolant ? 1 : 0; lightLamp.emissiveIntensity = m.light ? 1 : 0; stopBtn.position.z = P + (m.estop ? 0.06 : 0.1); bulb.emissiveIntensity = m.light ? 2 : 0; lamp.intensity = m.light ? 5 : 0; brake.position.y = m.brake ? 0.26 : 0.36;
      // 절삭유
      const wet = m.wet; stream.visible = wet; wetK = to(wetK, wet ? 1 : 0, 1.2); pool.material.opacity = wetK * 0.5;
      const tipW = [X0 + t.z * K, AY, t.x * K], drilling = m.tail.tool && m.tail.tool !== "center" && m.tail.quill > 0 && w && m.tailTip() < w.S;
      let hitAt = null;
      if (wet) {
        const a = [0.118, 4.63, 0.022], far = !m.tool || t.x * K > 0.5, lx = (t.z - m.cz) * K, top0 = w && t.z < w.S && t.z > 0 ? (w.o.at(Math.max(1, t.z)) || 0) * K : 0;
        const b = far ? [0.13, 3.72, 0.1] : [lx + 0.012, AY + 0.012, Math.max(top0 * 0.96, t.x * K) + 0.004], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.05, a[2] + (b[2] - a[2]) * 0.3], j = () => (Math.random() - 0.5) * 0.008;
        stream.geometry.dispose(); stream.geometry = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(...a), new T.Vector3(mid[0] + j(), mid[1], mid[2] + j()), new T.Vector3(b[0] + j(), b[1], b[2])), 14, 0.02 + Math.random() * 0.003, 8); hitAt = [carriage.position.x + b[0], b[1], b[2]];
      }
      wetDrops.forEach((f, i) => { if (f.life <= 0 && hitAt && Math.random() < dt * 9) { const throwing = m.running ? 1 : 0.4; Object.assign(f, { life: 0.9, x: hitAt[0], y: hitAt[1], z: hitAt[2], vx: (Math.random() - 0.5) * 0.9 * throwing, vy: Math.random() * 1.1 * throwing, vz: (0.1 + Math.random() * 0.8) * throwing, s: 0.6 + Math.random() }); }
        if (f.life > 0) { f.life -= dt; f.vy -= 8 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < 2.27) f.life = 0; O.position.set(f.x, f.y, f.z); O.rotation.set(0, 0, 0); O.scale.set(f.s, f.s * 1.5, f.s); } else O.scale.setScalar(0); O.updateMatrix(); drops.setMatrixAt(i, O.matrix); }); drops.instanceMatrix.needsUpdate = true;
      const hotEdge = !wet && m.cut && m.running && m.edge > 250, sp = drilling ? [X0 + w.S * K, AY + 0.05, 0.03] : tipW;
      for (const f of smoke) { if (f.life <= 0 && hotEdge && Math.random() < dt * (m.edge / 260)) Object.assign(f, { life: 1.6, x: sp[0], y: sp[1] + 0.03, z: sp[2], vx: (Math.random() - 0.5) * 0.12 }); f.q.visible = f.life > 0; if (f.life > 0) { f.life -= dt; f.x += f.vx * dt; f.y += 0.42 * dt; const q = 1.6 - f.life; f.q.position.set(f.x, f.y, f.z); f.q.scale.setScalar(0.09 + q * 0.24); f.q.material.opacity = Math.max(0, f.life / 1.6) * 0.75; } }
      store.update(m, dt); stopFlare(m.estop, camera); stopRed.emissiveIntensity = m.estop ? 1.5 + Math.sin(now / 1100 * Math.PI * 2) * 0.5 : 0.25;
      // 심압대
      const L = m.tail.tool ? LENS[m.tail.tool] : 40; tail.position.x = X0 + (m.tail.pos + L) * K; const ext = m.tail.quill * K; for (const k in tips) { tips[k].visible = k === m.tail.tool; tips[k].position.x = -ext - L * K; if (k === "center" && m.supported) tips[k].rotation.x = m.angle; }
      qbar.scale.y = ext + 0.5; qbar.position.x = -ext + (ext + 0.5) / 2 + 0.02; clampLever.rotation.z = to(clampLever.rotation.z, m.tail.clamp ? -1.0 : 0.5, 10);
      // 칩
      const cutting = m.cut && m.running; if (w) chipMat.color.setRGB(...(w.mat === "steel" ? m.edge > 400 ? [0.3, 0.36, 0.85] : [0.7, 0.72, 0.76] : TINT[w.mat]));
      const at = m.tail.tool && m.tail.quill > 0 && m.tailTip() < (w?.S ?? 0) && m.tail.tool !== "center" ? [X0 + w.S * K, AY, 0.03] : [X0 + t.z * K, AY + 0.02, t.x * K];
      fly.forEach((f, i) => { if (f.life <= 0 && cutting && Math.random() < dt * 5) Object.assign(f, { life: 1.1, x: at[0], y: at[1], z: at[2], vx: 0.3 + Math.random() * 0.6, vy: 0.5 + Math.random(), vz: 0.2 + Math.random() * 0.7, s: 0.5 + Math.random() * 0.9 }); if (f.life > 0) { f.life -= dt; f.vy -= 7 * dt; f.x += f.vx * dt; f.y = Math.max(2.28, f.y + f.vy * dt); f.z += f.vz * dt; O.position.set(f.x, f.y, f.z); O.rotation.set(i + f.life * 9, i * 2, f.life * 7); O.scale.setScalar(f.s); } else O.scale.setScalar(0); O.updateMatrix(); chips.setMatrixAt(i, O.matrix); });
      chips.instanceMatrix.needsUpdate = true; pile.count = Math.min(320, Math.round(m.chips * 9));
      // DRO 화면
      if (now - droAt > 90) { droAt = now; const r = m.read(), c = droCtx, on = m.power; c.fillStyle = on ? "#03150d" : "#0a0d10"; c.fillRect(0, 0, 640, 300); if (on) { const row = (n, v, ok, y) => { c.font = "bold 46px sans-serif"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#86efac"; c.fillText(n, 22, y); c.font = "bold 92px Consolas, monospace"; c.textAlign = "right"; c.fillStyle = ok ? "#4ade80" : "#a3a35a"; c.fillText(v.toFixed(3), 618, y); }; row("X φ", r.x, r.okX, 78); row("Z", r.z, r.okZ, 178); c.font = "bold 40px sans-serif"; c.textAlign = "left"; c.fillStyle = "#fde68a"; c.fillText(`${m.rpm.toFixed(0)} rpm`, 22, 262); c.textAlign = "right"; c.fillText(m.feed ? `이송 ${m.feedSet}` : m.halfNut ? `나사 ${m.pitchSet}` : r.okX && r.okZ ? "" : "0점 미설정", 618, 262); } droTex.needsUpdate = true; }
      // 안내 화살표
      const h = o.part && hits.find(h => h.userData.key === o.part); arrow.visible = !!h && o.part !== "teacher"; if (arrow.visible) { h.getWorldPosition(V); arrow.position.set(V.x, V.y + h.geometry.parameters.height / 2 + 0.06 + Math.abs(Math.sin(now / 260)) * 0.14, V.z + (o.part === "tray" || o.part === "gate" ? 0 : 0.1)); const s = Math.max(0.1, Math.min(1.3, camera.position.distanceTo(V) / 12)); arrow.scale.setScalar(s); if (o.part === "gate" && V.x < -3) arrow.position.x = -5.4; }
      if (follow) { const p = follow === "tip" ? [X0 + t.z * K, AY, Math.min(0.6, t.x * K * 0.8)] : follow === "apron" ? [carriage.position.x + 0.2, 3.3, 0.8] : [tail.position.x + 0.3, AY - 0.1, 0]; view.at = view.at.map((v, i) => to(v, p[i], 10)); look(); }
      teacher.update(now);
      renderer.render(scene, camera);
    }
    const loose = cyl(0.5, 1, M.dull, 0, 0, 0); loose.visible = false; loose.userData.live = true;
    return { draw, teacher, view(n) { const v = VIEWS[n] || VIEWS.home; follow = v.at ? null : n; Object.assign(view, { yaw: v.yaw, pitch: v.pitch, dist: v.dist, at: v.at ? [...v.at] : view.at }); look(); }, zoom(f) { view.dist *= f; look(); }, labels(on) { labels.visible = on; for (const s of moving) s.visible = on; }, info: () => renderer.info.render, hits,
      point(key) { look(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true); const r = el.getBoundingClientRect(), v = hits.find(h => h.userData.key === key).getWorldPosition(new T.Vector3()).project(camera); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };
  }
  g.createLatheView = createLatheView;
})(globalThis);
