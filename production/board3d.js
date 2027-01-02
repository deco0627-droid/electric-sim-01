/* 제어 실습판 3D: 누르는 스위치, 켜지는 램프, 도는 모터, 움직이는 실린더 */
(function (g) {
  const W = 8.6, HT = 5.5, TILT = -0.3;
  const LAMP = { RL: [-3.5, 0xea1f16], YL: [-2.6, 0xffae00], GL: [-1.7, 0x14b84a], WL: [-0.8, 0xfff2d0] };
  const PB = { PB1: [-3.5, 0x16944a], PB2: [-2.6, 0xb5201b], PB3: [-1.7, 0xd49a00], PB4: [-0.8, 0x1d56c0] };
  const LY = 0.5, SY = -1.25;

  // onSwitch(key, 눌림, 잠금): 잠금은 Shift나 오른쪽 버튼으로 눌렀을 때
  function createBoard3d(host, onSwitch) {
    const T = g.THREE, { renderer, scene, camera, canvasTexture, concrete, mat, M, add, box, rbox, cyl, cylX, cylZ, ring, lathe, lampFlare, FONT } = g.createStage3d(host);
    const wood = mat(0x8a6a48, 0, 0.7); rbox(13, 0.3, 6.5, wood, 0, -3.15, 0.6, scene, 0.05);
    const floor = add(new T.Mesh(new T.PlaneGeometry(90, 90), mat(0xffffff, 0, 0.95, { map: concrete })), 0, -7, 0); floor.rotation.x = -Math.PI / 2;
    const f = new T.Group(); f.position.set(0, 0, 0); f.rotation.x = TILT; scene.add(f);
    rbox(W + 0.3, HT + 0.3, 0.22, M.alu, 0, 0, -0.16, f, 0.05); rbox(W, HT, 0.1, M.ivory, 0, 0, -0.05, f, 0.02);
    for (const s of [-1, 1]) { const leg = rbox(0.22, 5.6, 0.22, M.alu, s * 3.7, -0.35, -1.85, scene, 0.03); leg.rotation.x = 0.16; rbox(0.3, 0.16, 2.9, M.black, s * 3.7, -2.94, -0.3, scene, 0.03); }

    // 글자판: 주소가 바뀌면 다시 그린다
    const K = 240, tex = canvasTexture(W * K, HT * K, () => {}), ctx = tex.image.getContext("2d"), px = x => (x + W / 2) * K, py = y => (HT / 2 - y) * K;
    const face = add(new T.Mesh(new T.PlaneGeometry(W, HT), mat(0xffffff, 0, 0.85, { map: tex, envMapIntensity: 0.6 })), 0, 0, 0.004, f); face.castShadow = false;
    function setMap(map) {
      const text = (s, x, y, size, color = "#111827", w = 900) => { ctx.fillStyle = color; ctx.font = `bold ${size}px ${FONT}`; ctx.fillText(s, px(x), py(y), w); };
      const frame = (x, y, w, h, title, color) => { ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.strokeRect(px(x), py(y), w * K, h * K); ctx.fillStyle = color; ctx.fillRect(px(x), py(y), w * K, 0.27 * K); text(title, x + w / 2, y - 0.14, 44, "#fff"); };
      const dev = (k, x, y, name) => { text(k, x, y, 54); text(map[k] || "연결 안 함", x, y - 0.2, 40, "#1d4ed8"); if (name) text(name, x, y - 0.38, 36, "#475569", 210); };
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f1efe6"; ctx.fillRect(0, 0, W * K, HT * K);
      ctx.fillStyle = "#10233f"; ctx.fillRect(px(-0.75), py(2.62), 4.9 * K, 0.62 * K); text("꾹일렉트로닉스", 0.62, 2.31, 76, "#facc15", 560); text("PLC 제어 실습판", 2.95, 2.31, 76, "#fff", 620);
      frame(-4.15, 1.3, 4.9, 1.78, "출력 : 표시등·버저", "#0f766e"); frame(0.9, 1.3, 1.0, 1.78, "출력 : 모터", "#0f766e"); frame(2.05, 1.75, 2.1, 2.23, "출력 : 실린더", "#0f766e");
      frame(-4.15, -0.62, 5.95, 1.95, "입력 : 스위치", "#1d4ed8"); frame(2.05, -0.62, 2.1, 1.95, "입력 : 감지 센서", "#1d4ed8");
      for (const k in LAMP) dev(k, LAMP[k][0], -0.05); dev("BZ", 0.1, -0.05); dev("MC", 1.4, -0.12);
      for (const k in PB) dev(k, PB[k][0], -1.83, g.BOARD_INFO[k].name); dev("SS1", 0.15, -1.83, "선택스위치"); dev("EMG", 1.2, -1.83, "비상정지"); dev("S1", 2.58, -1.83, "물체"); dev("S2", 3.62, -1.83, "금속");
      for (const [c, y] of [["A", 1.14], ["B", 0.22]]) { text(c + "실린더", 2.5, y + 0.2, 42); text("SOL" + c + " " + (map["SOL" + c] || "-"), 3.5, y + 0.2, 38, "#1d4ed8", 260); text("LS" + c + "1 " + (map["LS" + c + "1"] || "-"), 2.55, y - 0.57, 34, "#1d4ed8", 230); text("LS" + c + "2 " + (map["LS" + c + "2"] || "-"), 3.6, y - 0.57, 34, "#1d4ed8", 230); }
      tex.needsUpdate = true;
    }
    for (const x of [-W / 2 + 0.12, W / 2 - 0.12]) for (const y of [-HT / 2 + 0.12, HT / 2 - 0.12]) cylZ(0.05, 0.03, M.steel, x, y, 0.02, f, 20);

    // PLC 모듈: 입력·출력 표시등이 실제로 켜진다
    const leds = {};
    rbox(3.3, 1.02, 0.34, M.black, -2.5, 2.02, 0.17, f, 0.04); rbox(0.62, 0.94, 0.06, mat(0x2b3440, 0.1, 0.5), -3.78, 2.02, 0.36, f, 0.02); rbox(1.28, 0.94, 0.06, mat(0x2b3440, 0.1, 0.5), -2.78, 2.02, 0.36, f, 0.02); rbox(1.2, 0.94, 0.06, mat(0x2b3440, 0.1, 0.5), -1.5, 2.02, 0.36, f, 0.02);
    const tag = (s, x, y, w, color = "#e2e8f0") => { const p = add(new T.Mesh(new T.PlaneGeometry(w, 0.17), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTexture(w * 400, 68, (c, cw) => { c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `bold 52px ${FONT}`; c.fillText(s, cw / 2, 36, cw); }) })), x, y, 0.394, f); p.castShadow = false; };
    tag("PLC", -3.78, 2.36, 0.5); tag("RUN", -3.78, 1.92, 0.5, "#86efac"); tag("입력", -2.78, 2.36, 0.9); tag("출력", -1.5, 2.36, 0.9);
    const led = (key, x, y, color) => { const m = mat(0x26322b, 0, 0.4, { emissive: color, emissiveIntensity: 0 }); box(0.1, 0.07, 0.02, m, x, y, 0.4, f); leds[key] = m; };
    g.BOARD_IN.forEach(([k], i) => led(k, -3.2 + (i % 6) * 0.17, i < 6 ? 2.12 : 1.9, 0x35ff6b)); g.BOARD_OUT.forEach(([k], i) => led(k, -1.76 + (i % 4) * 0.17, i < 4 ? 2.12 : 1.9, 0xff5a36)); led("RUN", -3.78, 2.1, 0x35ff6b); leds.RUN.emissiveIntensity = 2;
    for (let i = 0; i < 24; i++) cylZ(0.022, 0.02, M.steel, -3.35 + (i % 12) * 0.105 + (i > 11 ? 1.28 : 0), 1.62, 0.39, f, 8);

    // 램프, 버저
    const shines = [], lampMat = {};
    f.updateMatrixWorld(true);
    for (const [k, [x, color]] of Object.entries(LAMP)) {
      cylZ(0.3, 0.1, M.steel, x, LY, 0.05, f, 48); ring(0.27, 0.025, M.steel, x, LY, 0.1, f, "z");
      const m = lampMat[k] = mat(new T.Color(color).multiplyScalar(0.42), 0, 0.2, { emissive: color, emissiveIntensity: 0 });
      cylZ(0.24, 0.16, m, x, LY, 0.16, f, 48); const dome = lathe([[0, 0.1], [0.12, 0.085], [0.2, 0.05], [0.24, 0]], m, x, LY, 0.24, f); dome.rotation.x = Math.PI / 2;
      shines.push([k, lampFlare(color, f.localToWorld(new T.Vector3(x, LY, 0.3)), 1.15)]);
    }
    cylZ(0.3, 0.16, M.black, 0.1, LY, 0.08, f, 48); for (let i = 0; i < 3; i++) ring(0.07 + i * 0.07, 0.012, M.dull, 0.1, LY, 0.165, f, "z");
    const waves = [0, 1].map(() => { const o = ring(0.3, 0.014, new T.MeshBasicMaterial({ color: 0xf59e0b, transparent: true }), 0.1, LY, 0.2, f, "z"); o.castShadow = false; return o; });

    // 모터
    cylZ(0.4, 0.3, M.navy, 1.4, 0.42, 0.15, f, 48); cylZ(0.34, 0.06, M.dull, 1.4, 0.42, 0.32, f, 48); cylZ(0.05, 0.3, M.steel, 1.4, 0.42, 0.42, f);
    const fan = new T.Group(); fan.position.set(1.4, 0.42, 0.52); f.add(fan); cylZ(0.09, 0.1, M.black, 0, 0, 0, fan);
    for (let i = 0; i < 4; i++) { const arm = new T.Group(); arm.rotation.z = i * Math.PI / 2; fan.add(arm); const blade = rbox(0.3, 0.14, 0.02, i ? M.alu : M.red, 0.21, 0, 0, arm, 0.008); blade.rotation.x = 0.5; }

    // 실린더
    const rods = {};
    for (const [c, y] of [["A", 0.96], ["B", 0.04]]) {
      cylX(0.13, 0.86, M.steel, 2.68, y, 0.2, f, 40); for (const x of [2.25, 3.11]) rbox(0.14, 0.32, 0.32, M.alu, x, y, 0.2, f, 0.025);
      const group = new T.Group(); f.add(group); const rod = cylX(0.04, 1, M.steel, 0, y, 0.2, group), head = rbox(0.1, 0.26, 0.26, M.red, 0, y, 0.2, group, 0.02); rods[c] = { rod, head };
      for (const [n, x] of [[1, 2.42], [2, 2.94]]) { rbox(0.16, 0.07, 0.1, M.black, x, y + 0.14, 0.3, f, 0.012); const m = mat(0x4a1c14, 0, 0.3, { emissive: 0xffa800, emissiveIntensity: 0 }); add(new T.Mesh(new T.SphereGeometry(0.032, 14, 10), m), x, y + 0.155, 0.355, f); leds["LS" + c + n + "x"] = m; }
    }

    // 스위치
    const hits = [], moving = {}, hit = (key, x, y, r) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, 0.5, 16), new T.MeshBasicMaterial()); o.rotation.x = Math.PI / 2; o.position.set(x, y, 0.25); o.visible = false; o.userData = { key }; f.add(o); hits.push(o); };
    const glow = {};
    for (const [k, [x, color]] of Object.entries(PB)) {
      cylZ(0.3, 0.1, M.steel, x, SY, 0.05, f, 48); ring(0.265, 0.028, M.steel, x, SY, 0.11, f, "z");
      const b = new T.Group(); f.add(b); b.position.set(x, SY, 0); const m = glow[k] = mat(color, 0, 0.3, { emissive: color, emissiveIntensity: 0 }); cylZ(0.225, 0.16, m, 0, 0, 0.16, b, 48); moving[k] = b; hit(k, x, SY, 0.34);
    }
    cylZ(0.3, 0.1, M.steel, 0.15, SY, 0.05, f, 48); cylZ(0.24, 0.1, M.black, 0.15, SY, 0.13, f, 40); const knob = new T.Group(); knob.position.set(0.15, SY, 0.22); f.add(knob); rbox(0.13, 0.46, 0.14, M.black, 0, 0, 0, knob, 0.03); box(0.025, 0.2, 0.01, M.wWhite, 0, 0.11, 0.073, knob); hit("SS1", 0.15, SY, 0.34);
    cylZ(0.38, 0.02, M.yellow, 1.2, SY, 0.02, f, 48); cylZ(0.26, 0.1, M.steel, 1.2, SY, 0.06, f, 48); const emg = new T.Group(); emg.position.set(1.2, SY, 0); f.add(emg); cylZ(0.13, 0.2, M.red, 0, 0, 0.17, emg); const cap = lathe([[0, 0.13], [0.13, 0.125], [0.24, 0.09], [0.28, 0.035], [0.26, 0]], M.red, 0, 0, 0.23, emg); cap.rotation.x = Math.PI / 2; hit("EMG", 1.2, SY, 0.38);
    const pucks = {};
    for (const [k, x, m, tip] of [["S1", 2.58, M.plastic, M.black], ["S2", 3.62, M.metal, M.green]]) {
      cylZ(0.15, 0.3, M.steel, x, SY + 0.02, 0.15, f, 40); for (let i = 0; i < 6; i++) ring(0.15, 0.01, M.dull, x, SY + 0.02, 0.05 + i * 0.04, f, "z"); cylZ(0.148, 0.05, tip, x, SY + 0.02, 0.32, f, 40); cylZ(0.22, 0.05, M.steel, x, SY + 0.02, 0.05, f, 6);
      const p = new T.Group(); f.add(p); cylZ(0.24, 0.16, m, 0, 0, 0, p, 48); p.position.set(x, SY + 0.02, 0.55); pucks[k] = p; hit(k, x, SY, 0.36);
      const l = leds[k + "x"] = mat(0x4a1c14, 0, 0.3, { emissive: 0xffa800, emissiveIntensity: 0 }); add(new T.Mesh(new T.SphereGeometry(0.04, 14, 10), l), x + 0.3, SY + 0.2, 0.03, f);
    }
    scene.updateMatrixWorld(true);

    /* ── 시점과 조작 ── */
    const HOME = { yaw: 0, pitch: 0.2, dist: 10.2, at: [0, -0.1, 0] }, view = JSON.parse(JSON.stringify(HOME));
    function look() {
      view.pitch = Math.max(-0.2, Math.min(1.4, view.pitch)); view.yaw = Math.max(-1.3, Math.min(1.3, view.yaw)); view.dist = Math.max(2.5, Math.min(18, view.dist));
      const d = view.dist * Math.max(1, 1.5 / camera.aspect), [x, y, z] = view.at;
      camera.position.set(x + Math.sin(view.yaw) * Math.cos(view.pitch) * d, y + Math.sin(view.pitch) * d, z + Math.cos(view.yaw) * Math.cos(view.pitch) * d); camera.lookAt(x, y, z);
    }
    const el = renderer.domElement, ray = new T.Raycaster(), touches = new Map(), down = new Map();
    const pan = (mx, my) => { const k = view.dist * 0.611 / el.clientHeight; view.at[0] = Math.max(-4, Math.min(4, view.at[0] - mx * k)); view.at[1] = Math.max(-3, Math.min(3, view.at[1] + my * k)); };
    function pick(e) { const r = el.getBoundingClientRect(); camera.updateMatrixWorld(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); return ray.intersectObjects(hits)[0]?.object.userData.key; }
    el.addEventListener("pointerdown", e => {
      el.setPointerCapture(e.pointerId);
      const key = e.ctrlKey ? null : pick(e);
      if (key) { const lock = e.shiftKey || e.button === 2; if (!lock) down.set(e.pointerId, key); onSwitch(key, true, lock); return; }
      touches.set(e.pointerId, e);
    });
    el.addEventListener("pointermove", e => {
      const prev = touches.get(e.pointerId);
      if (!prev) { if (e.pointerType === "mouse" && !down.size) el.style.cursor = pick(e) ? "pointer" : "grab"; return; }
      touches.set(e.pointerId, e); const mx = e.clientX - prev.clientX, my = e.clientY - prev.clientY;
      if (touches.size > 1) { const o = [...touches].find(([id]) => id !== e.pointerId)[1], far = p => Math.hypot(p.clientX - o.clientX, p.clientY - o.clientY); view.dist *= (far(prev) || 1) / (far(e) || 1); pan(mx / 2, my / 2); }
      else if (e.ctrlKey || e.buttons & 2) pan(mx, my);
      else { view.yaw -= mx * 0.006; view.pitch += my * 0.006; }
      look();
    });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, e => { touches.delete(e.pointerId); const k = down.get(e.pointerId); if (k) { down.delete(e.pointerId); onSwitch(k, false); } });
    el.addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("wheel", e => { e.preventDefault(); view.dist *= e.deltaY > 0 ? 1.08 : 0.92; look(); }, { passive: false });

    let cw = 0, ch = 0, last = 0;
    function draw(b) {
      const w = host.clientWidth, h = host.clientHeight, now = performance.now(), dt = Math.min(100, now - last); last = now;
      if (!w || !h) return;
      if (w !== cw || h !== ch) { cw = w; ch = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); look(); }
      const on = { ...g.boardInputs(b), ...b.out };
      for (const k in LAMP) lampMat[k].emissiveIntensity = on[k] ? 1.5 : 0;
      for (const [k, shine] of shines) shine(!!on[k], camera);
      for (const k in leds) if (k !== "RUN") leds[k].emissiveIntensity = on[k.replace(/x$/, "")] ? 2.2 : 0;
      for (const k in PB) { moving[k].position.z = b.held[k] ? -0.06 : 0; glow[k].emissiveIntensity = b.held[k] ? 0.5 : 0; }
      emg.position.z = b.held.EMG ? -0.07 : 0; knob.rotation.z = b.held.SS1 ? -0.7 : 0.7;
      for (const k in pucks) pucks[k].visible = !!b.held[k];
      if (on.MC) fan.rotation.z -= dt * 0.014;
      waves.forEach((o, i) => { const t = (now / 500 + i / 2) % 1; o.visible = !!on.BZ; o.scale.setScalar(1 + t * 0.9); o.material.opacity = 1 - t; });
      for (const c of ["A", "B"]) { const len = 0.14 + b.cyl[c] * 0.62; rods[c].rod.scale.y = len; rods[c].rod.position.x = 3.18 + len / 2; rods[c].head.position.x = 3.18 + len; }
      renderer.render(scene, camera);
    }
    return { draw, setMap, home() { Object.assign(view, JSON.parse(JSON.stringify(HOME))); look(); }, zoom(k) { view.dist *= k; look(); },
      switchPoint(key) { look(); camera.updateMatrixWorld(); const r = el.getBoundingClientRect(), v = hits.find(h => h.userData.key === key).getWorldPosition(new T.Vector3()).project(camera); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; } };
  }
  g.createBoard3d = createBoard3d;
})(globalThis);
