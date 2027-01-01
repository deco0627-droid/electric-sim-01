/* 콤프레셔에 전기를 보내는 제어반과, 그 앞에서 점검하는 윤부장. 톡톡 건드리면 반응한다.
   설비가 움직이면 물러서서 제어반 문을 닫고, 멈추면 다시 열고 점검한다. 문이 열린 채로 자꾸 건드리면 감전된다 */
(function (g) {
  const CYCLE = 19;                                  // 점검 동작 한 바퀴(초)
  const REST = { turn: 0, lean: 0, roll: 0, bend: 0, jump: 0, headYaw: 0, headPitch: 0, headRoll: 0, rs: 0, rz: -0.08, re: -0.15, rt: 0, ls: -0.3, lz: 0.08, le: -1.45, hop: 0, slip: 0, brow: 0, smile: 1 };
  // 오른손: 안경(얼굴) 쪽, 머리 쪽
  const TO_FACE = { rs: -1.32, re: -2.3, rt: 0.42, rz: 0 }, TO_HAIR = { rs: -1.95, re: -2.05, rt: 0.35, rz: 0 };
  const ZAP = 1.5;                                   // 감전되어 떠는 시간(초)
  // 이름: [말풍선, 자세(초), 길이(초), ZAP 뒤의 말풍선]
  const REACT = {
    no: ["그러지 마아~", t => ({ headYaw: Math.sin(t * 13) * 0.5, rs: -1.1, re: -1.5, rz: -0.35 + Math.sin(t * 13) * 0.3, ls: -1.0, le: -1.5, lz: 0.35, lean: -0.08, smile: 0 })],
    tickle: ["아하하, 간지러워어~", t => ({ roll: Math.sin(t * 17) * 0.13, bend: 0.3 + Math.sin(t * 17) * 0.06, rs: -0.7, re: -1.9, rt: 0.7, ls: -0.7, le: -1.9, lean: 0.2, headRoll: Math.sin(t * 17) * 0.16 })],
    jump: ["앗, 깜짝이야!", t => ({ jump: t < 0.6 ? Math.sin(t / 0.6 * Math.PI) * 0.75 : 0, rz: t < 1.2 ? -2.3 : -0.3, lz: t < 1.2 ? 2.3 : 0.3, re: -0.3, ls: 0, le: -0.3, brow: 1, smile: 0 })],
    glasses: ["안경! 안경 떨어져요~", t => ({ ...TO_FACE, slip: t < 1.3 ? 1 : 0, headPitch: t < 1.3 ? 0.25 : 0, brow: 1, smile: 0 })],
    hair: ["방금 자른 머리란 말이야~", t => ({ ...TO_HAIR, rt: 0.35 + Math.sin(t * 11) * 0.12, headRoll: 0.16, headPitch: 0.12 })],
    leg: ["어이쿠, 내 다리!", t => ({ hop: 1, jump: Math.abs(Math.sin(t * 8)) * 0.2, lean: 0.15, rs: -0.9, re: -0.6, ls: -0.9, le: -0.6, smile: 0, brow: 1 })],
    angry: ["전기 작업 중엔 장난 금지!", t => ({ rs: -1.5, re: -1.35, rz: -0.1 + Math.sin(t * 9) * 0.16, lz: 0.75, ls: 0.15, le: -1.5, lean: 0.12, headYaw: Math.sin(t * 9) * 0.12, brow: -1, smile: 0 })],
    zap: ["찌리리릿!!", t => t < ZAP ? { jump: 0.1 + Math.abs(Math.sin(t * 23)) * 0.09, roll: Math.sin(t * 31) * 0.07, headRoll: Math.sin(t * 29) * 0.12, rs: -1.4, re: -0.25, rz: -0.25 + Math.sin(t * 27) * 0.12, ls: -0.4, le: -0.6, lz: 1.0 + Math.sin(t * 25) * 0.15, slip: 0.5, brow: 1, smile: 0 }
      : { lean: 0.16, bend: 0.14, roll: Math.sin(t * 4) * 0.06, headRoll: Math.sin(t * 4 + 1) * 0.12, headPitch: 0.2, ls: 0, le: -0.15, re: -0.15, slip: 0.8, brow: 1, smile: 0 }, 5.2, "휴... 점검 전엔 전원부터 차단!"],
    // 안내하는 말: 보는 사람 쪽으로 돌아서서 손짓한다
    talk: ["", t => ({ rs: -0.75 + Math.sin(t * 3) * 0.14, re: -1.35 + Math.sin(t * 3 + 1) * 0.18, rz: -0.25, headPitch: Math.sin(t * 3.4) * 0.05, headYaw: Math.sin(t * 1.7) * 0.1 }), 4.5],
    safe: ["문을 닫아서 안전해요~", t => ({ rs: -0.5, re: -2.1, rz: -0.5, rt: 0.2, headPitch: 0.15 * Math.max(0, Math.sin(t * 7)) })],
    sigh: ["에휴... 나 일 좀 하자~", t => ({ lean: 0.22, headPitch: 0.5, headYaw: Math.sin(t * 3) * 0.25, ls: 0, le: -0.1, re: -0.1, bend: 0.12, smile: 0 })]
  };
  const PARTS = { pokeHead: ["glasses", "hair", "no"], pokeBody: ["no", "tickle", "jump"], pokeLeg: ["leg", "jump", "no"] };

  // 점검 순서: 위쪽 재기 → 계측기 보기 → 아래쪽 재기 → 안경 고쳐 쓰기 → 끄덕끄덕
  function inspect(t) {
    if (t < 5) return { rs: -1.3 - 0.16 * Math.sin(t * 1.3), re: -0.3 - 0.12 * Math.sin(t * 2.6), rt: 0.12 * Math.sin(t * 1.3), lean: 0.05, headPitch: -0.06, headYaw: 0.1 * Math.sin(t * 1.3) };
    if (t < 7.5) return { rs: -0.9, re: -1.0, headPitch: 0.45, headYaw: 0.15 };
    if (t < 12) return { bend: 0.62, lean: 0.35, rs: -1.35 + 0.1 * Math.sin(t * 2), re: -0.35, headPitch: 0.1, headYaw: 0.12 * Math.sin(t * 1.6) };
    if (t < 14.5) return { ...TO_FACE, rs: TO_FACE.rs + 0.04 * Math.sin(t * 8), headPitch: 0.06 };
    return { headPitch: 0.12 + 0.2 * Math.max(0, Math.sin(t * 6)), rs: -0.25, re: -0.5 };
  }

  // k: view3d.js의 재질과 도형 함수들. floor: 바닥 높이
  function createPanel3d(T, k) {
    const { scene, M, mat, box, rbox, cyl, cylX, cylZ, ring, pipe, add, canvasTexture, font, floor } = k;

    /* ── 제어반 ── */
    const AT = [3.3, -7.2], TURN = -1.25, gray = mat(0xd5d8d2, 0.15, 0.5), rail = mat(0xf1efe6, 0, 0.6), beige = mat(0xe9dfc2, 0, 0.55);
    const cab = new T.Group(); cab.position.set(AT[0], floor, AT[1]); cab.rotation.y = TURN; scene.add(cab); cab.updateWorldMatrix(true, false);
    const at = p => cab.localToWorld(new T.Vector3(...p)), wire = (pts, r, m) => pipe(pts.map(at), r, m);
    rbox(2.0, 0.25, 0.92, M.black, 0, 0.125, 0, cab);
    for (const s of [-1, 1]) box(0.05, 4.7, 0.9, gray, s * 0.975, 2.6, 0, cab);
    box(2, 4.7, 0.05, gray, 0, 2.6, -0.43, cab); box(1.96, 0.05, 0.9, gray, 0, 0.27, 0, cab);
    rbox(2.1, 0.08, 1.02, gray, 0, 4.98, 0, cab); rbox(1.96, 0.86, 0.05, gray, 0, 4.51, 0.43, cab, 0.01);
    box(1.76, 3.66, 0.03, rail, 0, 2.18, -0.38, cab);
    for (const y of [3.02, 2.06, 1.12]) { box(1.66, 0.17, 0.2, gray, 0, y, -0.27, cab); for (let x = -0.78; x < 0.8; x += 0.09) box(0.012, 0.13, 0.01, M.groove, x, y, -0.166, cab); }
    // 주차단기, 분기 차단기, 전자접촉기, 릴레이, 단자대
    rbox(0.5, 0.66, 0.26, M.black, -0.5, 3.53, -0.22, cab); rbox(0.13, 0.2, 0.1, M.wWhite, -0.5, 3.58, -0.06, cab, 0.01); box(0.34, 0.1, 0.01, M.wWhite, -0.5, 3.33, -0.085, cab);
    for (const x of [0.02, 0.28, 0.54]) { rbox(0.22, 0.52, 0.22, M.wWhite, x, 3.53, -0.24, cab, 0.012); box(0.1, 0.13, 0.07, x > 0.5 ? M.collet : M.black, x, 3.58, -0.1, cab); }
    for (const x of [-0.58, -0.19, 0.2, 0.6]) { rbox(0.32, 0.44, 0.26, M.ivory, x, 2.54, -0.24, cab, 0.015); rbox(0.24, 0.2, 0.06, M.black, x, 2.55, -0.09, cab, 0.01); for (const d of [-0.1, 0, 0.1]) for (const y of [2.36, 2.72]) cylZ(0.022, 0.012, M.brass, x + d, y, -0.106, cab, 10); }
    for (let i = 0; i < 6; i++) { rbox(0.2, 0.3, 0.28, i % 3 === 2 ? M.navy : M.bowl, -0.66 + i * 0.26, 1.58, -0.22, cab, 0.012); rbox(0.22, 0.07, 0.24, M.black, -0.66 + i * 0.26, 1.4, -0.24, cab, 0.01); }
    box(1.56, 0.2, 0.14, beige, 0, 0.74, -0.29, cab); for (let i = 0; i < 15; i++) { box(0.008, 0.2, 0.16, M.groove, -0.73 + i * 0.104, 0.74, -0.285, cab); for (const y of [0.69, 0.79]) cylZ(0.018, 0.012, M.steel, -0.68 + i * 0.097, y, -0.215, cab, 8); }
    const colors = [M.wBrown, M.wBlack, M.wGray, M.wBlue, M.wRed, M.wYellow];
    for (let i = 0; i < 12; i++) { const x = -0.68 + i * 0.12, m = colors[i % 6]; wire([[x, 3.22, -0.2], [x + 0.01, 3.16, -0.13], [x, 3.08, -0.2]], 0.012, m); wire([[x, 2.32, -0.2], [x, 2.24, -0.12], [x - 0.01, 2.13, -0.2]], 0.012, m); wire([[x, 2.76, -0.18], [x, 2.85, -0.11], [x, 2.96, -0.2]], 0.012, m); wire([[x, 1.36, -0.16], [x, 1.28, -0.11], [x, 1.18, -0.2]], 0.01, M.wYellow); wire([[x, 1.06, -0.2], [x, 0.95, -0.12], [x, 0.8, -0.2]], 0.01, i % 2 ? M.wBlue : M.wRed); }
    wire([[-0.5, 3.86, -0.2], [-0.5, 4.02, -0.16], [-0.2, 4.05, -0.2], [0.02, 4.0, -0.2], [0.02, 3.8, -0.2]], 0.02, M.wBlack);
    // 문: 점검할 때는 활짝 열고, 설비가 움직이면 닫는다
    const OPEN = -2.7;
    const door = new T.Group(); door.position.set(-0.985, 2.18, 0.45); door.rotation.y = OPEN; door.userData.live = true; cab.add(door);
    rbox(1.94, 3.72, 0.05, gray, 0.97, 0, 0, door, 0.01); rbox(0.08, 0.34, 0.06, M.black, 1.8, 0, 0.05, door, 0.01); for (const y of [-1.4, 0, 1.4]) cyl(0.03, 0.2, M.steel, 0, y, 0, door, 12);
    const plane = (w, h, tex, x, y, z, parent) => { const o = add(new T.Mesh(new T.PlaneGeometry(w, h), mat(0xffffff, 0, 0.8, { map: tex, envMapIntensity: 0.6 })), x, y, z, parent); o.castShadow = false; return o; };
    plane(1.2, 1.5, canvasTexture(768, 960, ctx => {
      ctx.fillStyle = "#fffef8"; ctx.fillRect(0, 0, 768, 960); ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 5; ctx.strokeRect(24, 24, 720, 912);
      ctx.fillStyle = "#111827"; ctx.textAlign = "center"; ctx.font = `bold 58px ${font}`; ctx.fillText("콤프레셔 제어회로도", 384, 104); ctx.lineWidth = 6;
      const l = (...p) => { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
      l([90, 160], [678, 160]); l([90, 860], [678, 860]);
      for (const x of [170, 320, 470, 610]) { l([x, 160], [x, 300]); l([x - 26, 300], [x, 360]); l([x, 360], [x, 520]); ctx.strokeRect(x - 30, 520, 60, 70); l([x, 590], [x, 700]); ctx.beginPath(); ctx.arc(x, 735, 35, 0, 7); ctx.stroke(); l([x, 770], [x, 860]); }
      l([320, 440], [470, 440]);
    }), 0.98, 0.45, -0.032, door).rotation.y = Math.PI;
    // 윗부분: 명판, 전압계, 표시등(운전·정지는 콤프레셔와 함께 바뀐다)
    plane(1.14, 0.24, canvasTexture(1140, 240, ctx => { ctx.fillStyle = "#10233f"; ctx.fillRect(0, 0, 1140, 240); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `bold 124px ${font}`; ctx.fillText("콤프레셔 제어반", 570, 126, 1060); }), -0.24, 4.74, 0.462, cab);
    plane(0.4, 0.4, canvasTexture(400, 400, ctx => {
      ctx.fillStyle = "#1f2937"; ctx.fillRect(0, 0, 400, 400); ctx.fillStyle = "#fff"; ctx.fillRect(26, 26, 348, 348); ctx.strokeStyle = "#111"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(200, 290, 170, Math.PI * 1.17, Math.PI * 1.83); ctx.stroke();
      for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.17 + i * 0.066); ctx.beginPath(); ctx.moveTo(200 + Math.cos(a) * 170, 290 + Math.sin(a) * 170); ctx.lineTo(200 + Math.cos(a) * 142, 290 + Math.sin(a) * 142); ctx.stroke(); }
      ctx.strokeStyle = "#c81e1e"; ctx.beginPath(); ctx.moveTo(200, 290); ctx.lineTo(262, 138); ctx.stroke(); ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.font = "bold 76px Arial"; ctx.fillText("V", 200, 352);
    }), 0.66, 4.6, 0.462, cab);
    const lamps = {};
    [["power", 0xfff2c0, "전원"], ["run", 0x14b84a, "운전"], ["stop", 0xea1f16, "정지"]].forEach(([key, color, text], i) => {
      const x = -0.66 + i * 0.42, m = lamps[key] = mat(new T.Color(color).multiplyScalar(0.6), 0, 0.3, { emissive: color, emissiveIntensity: 0 });
      cylZ(0.1, 0.04, M.steel, x, 4.42, 0.47, cab); cylZ(0.078, 0.05, m, x, 4.42, 0.49, cab);
      plane(0.24, 0.1, canvasTexture(240, 100, ctx => { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 240, 100); ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `bold 74px ${font}`; ctx.fillText(text, 120, 54); }), x, 4.24, 0.462, cab);
    });
    lamps.power.emissiveIntensity = 1;

    /* ── 점검하는 윤부장 ── */
    const man = new T.Group(); man.userData.live = true; scene.add(man);
    // 점검하는 자리와, 문이 도는 반경 밖으로 물러선 자리
    const near = at([-0.85, 0, 2.15]), away = at([0.75, 0, 2.5]), aim = at([0.1, 0, 0]), spot = near.clone();
    const skin = mat(0xeebd98, 0, 0.65), hair = mat(0x17130f, 0, 0.95), coat = mat(0x2c6396, 0, 0.75), pants = mat(0x2b303a, 0, 0.8), vest = mat(0xd8f032, 0, 0.5), dark = mat(0x141414, 0, 0.35), lip = mat(0x9c3f36, 0, 0.6), lens = mat(0xe8f6ff, 0, 0.05, { transparent: true, opacity: 0.22, depthWrite: false });
    const joint = (x, y, z, parent) => { const o = new T.Group(); o.position.set(x, y, z); parent.add(o); return o; };
    const limb = (r, len, m, y, parent) => add(new T.Mesh(new T.CapsuleGeometry(r, len, 6, 16), m), 0, y, 0, parent);
    const ball = (r, m, x, y, z, parent, sx = 1, sy = 1, sz = 1) => { const o = add(new T.Mesh(new T.SphereGeometry(r, 28, 20), m), x, y, z, parent); o.scale.set(sx, sy, sz); return o; };

    const hips = joint(0, 2.88, 0, man), legs = [-1, 1].map(s => {
      const hip = joint(s * 0.17, 0, 0, hips), knee = joint(0, -1.42, 0, hip), foot = joint(0, -1.34, 0, knee);
      limb(0.145, 1.15, pants, -0.7, hip); limb(0.115, 1.1, pants, -0.64, knee); rbox(0.25, 0.2, 0.56, M.rubber, 0, -0.01, 0.1, foot, 0.05); rbox(0.26, 0.05, 0.58, M.black, 0, -0.1, 0.1, foot, 0.012);
      return { hip, knee, foot };
    });
    const body = joint(0, 0, 0, hips);
    const chest = limb(0.33, 1.05, coat, 0.86, body); chest.scale.z = 0.68;
    const yoke = add(new T.Mesh(new T.CapsuleGeometry(0.17, 0.62, 6, 16), coat), 0, 1.56, 0, body); yoke.rotation.z = Math.PI / 2;
    for (const y of [0.72, 1.12]) { const b = cyl(0.342, 0.085, vest, 0, y, 0, body); b.scale.z = 0.69; }
    for (const s of [-0.2, 0.2]) box(0.07, 0.56, 0.02, vest, s, 1.38, 0.205, body); rbox(0.68, 0.12, 0.48, M.black, 0, 0.16, 0, body, 0.04); rbox(0.1, 0.09, 0.03, M.brass, 0, 0.16, 0.25, body, 0.01);
    { const o = plane(0.27, 0.1, canvasTexture(270, 100, c => { c.fillStyle = "#fff"; c.fillRect(0, 0, 270, 100); c.fillStyle = "#0f172a"; c.font = `bold 66px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("윤부장", 135, 54); }), 0.0, 1.3, 0.236, body); o.rotation.x = -0.02; }
    cyl(0.105, 0.3, skin, 0, 1.84, 0, body);
    const arm = s => {
      const shoulder = joint(s * 0.46, 1.56, 0, body), elbow = joint(0, -0.9, 0, shoulder), hand = joint(0, -0.94, 0, elbow);
      limb(0.105, 0.78, coat, -0.43, shoulder); limb(0.085, 0.66, coat, -0.4, elbow); ball(0.1, skin, 0, 0, 0, hand, 0.9, 1.15, 0.7); return { shoulder, elbow, hand };
    };
    const R = arm(-1), L = arm(1);
    // 계측기(왼손)와 탐침(오른손), 둘을 잇는 빨간 선
    const meter = joint(0, -0.08, 0.06, L.hand); meter.rotation.x = 2.5; const shell = joint(0, 0, 0, meter); shell.rotation.y = Math.PI;
    rbox(0.3, 0.46, 0.11, M.yellow, 0, 0.12, 0, shell, 0.025); box(0.22, 0.13, 0.01, mat(0xb7d3b0, 0, 0.4), 0, 0.23, 0.058, shell); cylZ(0.06, 0.03, M.black, 0, 0.05, 0.06, shell);
    cyl(0.022, 0.28, M.wRed, 0, -0.18, 0.03, R.hand, 10); cyl(0.007, 0.14, M.steel, 0, -0.38, 0.03, R.hand, 8);
    const lead = new T.Mesh(new T.BufferGeometry(), M.wRed); lead.userData.live = true; lead.castShadow = true; lead.frustumCulled = false; scene.add(lead);

    const head = joint(0, 1.95, 0, body);
    ball(0.42, skin, 0, 0.46, 0, head, 0.86, 1.14, 0.93);
    // 스포츠 머리: 옆과 뒤는 바짝, 앞머리 위쪽은 둥글게 솟는다. 한 장의 곡면이라 옆머리와 윗머리가 이어진다
    {
      const smooth = x => x * x * (3 - 2 * x), edge = [[0, 0.82], [0.7, 0.9], [1.15, 1.22], [1.6, 1.3], [2.3, 1.85], [Math.PI, 2.0]];   // [방향, 머리선까지의 각도]
      const line = q => { const i = edge.findIndex(e => e[0] >= q) || 1, [q0, h0] = edge[i - 1], [q1, h1] = edge[i]; return h0 + (h1 - h0) * smooth((q - q0) / (q1 - q0)); };
      const at = (az, v) => {
        const q = Math.atan2(Math.sin(az), Math.cos(az)), th = v * line(Math.abs(q)), x = Math.sin(th) * Math.sin(q), y = Math.cos(th), z = Math.sin(th) * Math.cos(q);
        const top = Math.exp(-(x * x / 0.95 + (z - 0.42) * (z - 0.42) / 0.85)) * Math.max(0, y), thick = 0.004 + (1 - v ** 8) * (0.016 + 0.072 * top);
        const pos = new T.Vector3(x * 0.364, 0.46 + y * 0.482, z * 0.394), out = new T.Vector3(x, y, z);
        return { pos: pos.addScaledVector(out, thick), out, top };
      };
      const A = 72, V = 28, ps = [], cs = [], ids = [], dark = new T.Color(0x030202), fade = new T.Color(0x0e0a08);
      for (let j = 0; j <= V; j++) for (let i = 0; i <= A; i++) { const h = at(i / A * Math.PI * 2, j / V), c = fade.clone().lerp(dark, Math.min(1, h.top * 1.6)); ps.push(h.pos.x, h.pos.y, h.pos.z); cs.push(c.r, c.g, c.b); }
      for (let j = 0; j < V; j++) for (let i = 0; i < A; i++) { const n = j * (A + 1) + i; ids.push(n, n + A + 1, n + 1, n + 1, n + A + 1, n + A + 2); }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(ps, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(cs, 3)); geo.setIndex(ids); geo.computeVertexNormals();
      add(new T.Mesh(geo, mat(0xffffff, 0, 0.85, { vertexColors: true, side: T.DoubleSide })), 0, 0, 0, head);
      // 짧게 선 머리카락
      const N = 900, bristles = new T.InstancedMesh(new T.ConeGeometry(0.008, 0.036, 4), hair, N), O = new T.Object3D(), up = new T.Vector3(0, 1, 0);
      for (let i = 0; i < N; i++) { const h = at(i * 2.39996, Math.sqrt((i + 0.5) / N) * 0.93); O.position.copy(h.pos); O.quaternion.setFromUnitVectors(up, h.out); O.scale.setScalar(0.5 + h.top * 0.65 + (i * 7 % 10) * 0.02); O.updateMatrix(); bristles.setMatrixAt(i, O.matrix); }
      head.add(bristles);
    }
    for (const s of [-1, 1]) ball(0.085, skin, s * 0.365, 0.44, -0.01, head, 0.5, 1, 0.8);
    ball(0.06, skin, 0, 0.42, 0.4, head, 0.75, 1.1, 1);
    const eyes = [-1, 1].map(s => { const e = joint(s * 0.145, 0.52, 0.352, head); ball(0.058, M.wWhite, 0, 0, 0, e, 1, 0.9, 0.5); ball(0.034, dark, 0, 0, 0.024, e, 1, 1, 0.5); return e; });
    const brows = [-1, 1].map(s => box(0.16, 0.026, 0.03, hair, s * 0.15, 0.7, 0.355, head));
    const glasses = joint(0, 0.52, 0.43, head);
    for (const s of [-1, 1]) { ring(0.125, 0.015, dark, s * 0.15, 0, 0, glasses, "z"); const l = add(new T.Mesh(new T.CircleGeometry(0.12, 32), lens), s * 0.15, 0, 0, glasses); l.castShadow = false; const t = box(0.018, 0.022, 0.46, dark, s * 0.32, 0.02, -0.22, glasses); t.rotation.y = -s * 0.19; }
    box(0.06, 0.018, 0.02, dark, 0, 0.02, 0, glasses);
    const smile = add(new T.Mesh(new T.TorusGeometry(0.09, 0.014, 8, 20, Math.PI), lip), 0, 0.27, 0.355, head); smile.rotation.z = Math.PI;
    const gasp = ball(0.06, lip, 0, 0.22, 0.345, head, 0.85, 1, 0.5);

    const hits = [["pokeHead", 1.0, 1.1, head, 0.48], ["pokeBody", 1.25, 1.95, body, 0.85], ["pokeLeg", 0.85, 2.7, man, 1.35]].map(([key, w, h, parent, y]) => { const o = new T.Mesh(new T.BoxGeometry(w, h, 0.9), new T.MeshBasicMaterial()); o.position.y = y; o.visible = false; o.userData = { key }; parent.add(o); return o; });

    const touch = new T.Mesh(new T.BoxGeometry(2.1, 5, 1.1), new T.MeshBasicMaterial()); touch.position.y = 2.5; touch.visible = false; touch.userData = { key: "pokeCab", live: true }; cab.add(touch); hits.push(touch);

    // 감전: 곤두선 머리, 번개, 연기
    const spikes = joint(0, 0.46, 0, head), bolts = joint(0, 0, 0, man), smoke = [];
    for (let i = 0; i < 26; i++) { const a = i * 2.4, up = 1 - i / 30, r = Math.sqrt(1 - up * up), c = add(new T.Mesh(new T.ConeGeometry(0.055, 0.34, 8), hair), 0, 0, 0, spikes), d = new T.Vector3(Math.cos(a) * r, up, Math.sin(a) * r - 0.25).normalize(); c.position.set(d.x * 0.45, d.y * 0.58, d.z * 0.48); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); }
    const spark = new T.MeshBasicMaterial({ color: 0xffe14a, toneMapped: false });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2, s = new T.Shape([[0, 0.5], [-0.2, 0.02], [-0.03, 0.02], [-0.12, -0.5], [0.2, 0.1], [0.03, 0.1], [0.16, 0.5]].map(p => new T.Vector2(...p)));
      const b = add(new T.Mesh(new T.ShapeGeometry(s), spark), Math.cos(a) * 1.15, 1.7 + (i % 3) * 1.45, Math.sin(a) * 0.75, bolts); b.castShadow = false; b.userData.spin = (i % 2 ? 1 : -1) * 0.5;
    }
    spark.side = T.DoubleSide;
    for (let i = 0; i < 4; i++) { const o = ball(0.14, new T.MeshBasicMaterial({ color: 0x6b7280, transparent: true, depthWrite: false }), 0, 0, 0, head); o.castShadow = false; smoke.push(o); }

    // 말풍선
    const made = {}, bubble = new T.Sprite(new T.SpriteMaterial({ depthTest: false, toneMapped: false, sizeAttenuation: false })); bubble.renderOrder = 12; bubble.visible = false; bubble.userData.live = true; bubble.center.set(0.5, 0); scene.add(bubble);
    function say(text) {
      if (!made[text]) {
        const f = `bold 46px ${font}`, c = document.createElement("canvas").getContext("2d"); c.font = f;
        const lines = []; let line = ""; for (const s of text.split(" ")) { const next = line ? line + " " + s : s; if (c.measureText(next).width > 620 && line) { lines.push(line); line = s; } else line = next; } lines.push(line);
        const w = Math.ceil(Math.max(...lines.map(l => c.measureText(l).width))) + 64, more = (lines.length - 1) * 58;
        made[text] = [canvasTexture(w, 116 + more, ctx => {
          ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 5; ctx.lineJoin = "round"; const r = 26, b = 86 + more; ctx.beginPath(); ctx.moveTo(r + 4, 4); ctx.arcTo(w - 4, 4, w - 4, b, r); ctx.arcTo(w - 4, b, 4, b, r); ctx.lineTo(w / 2 + 16, b); ctx.lineTo(w / 2, 111 + more); ctx.lineTo(w / 2 - 16, b); ctx.arcTo(4, b, 4, 4, r); ctx.arcTo(4, 4, w, 4, r); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.font = f; ctx.fillStyle = "#111827"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; lines.forEach((l, i) => ctx.fillText(l, w / 2, 48 + i * 58));
        }), w, 116 + more];
      }
      const [map, w, h] = made[text];
      if (bubble.material.map !== map) { bubble.material.map = map; bubble.material.needsUpdate = true; }
      bubble.scale.set(0.05 * w / 116, 0.05 * h / 116, 1);
    }

    const pose = { ...REST }; let last = 0, work = 0, react = null, shut = 0, step = 0, busyAt = -1e9, closedAt = -1e9, count = 0, pokedAt = -1e9, before = "";
    function poke(key, now = performance.now()) {
      count = now - pokedAt < 5000 ? count + 1 : 1; pokedAt = now;
      let name;
      if (key === "pokeCab") name = shut > 0.5 ? "safe" : "zap";
      else if (count === 3 && shut < 0.05) name = "zap";                  // 문이 열린 채로 자꾸 건드리면 감전
      else if (count >= 7) { name = "sigh"; count = 0; } else if (count === 4) name = "angry";
      else { const list = PARTS[key].filter(n => n !== before); name = list[Math.floor(Math.random() * list.length)]; }
      before = name; react = { name, from: now };
      return REACT[name][0];
    }
    // 안내 말. 감전되어 떠는 동안에는 끼어들지 않는다
    function talk(text, now = performance.now()) { if (react?.name !== "zap") react = { name: "talk", text, from: now }; }
    let told = "";
    const tipA = new T.Vector3(), tipB = new T.Vector3();
    // running: 콤프레셔 운전, moving: 설비가 움직이는 중
    function update(now, camera, running, moving) {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      if (react && now - react.from > (REACT[react.name][2] || 2.6) * 1000) react = null;
      // 움직이면 물러선 뒤 문을 닫고, 5초 넘게 멈춰 있으면 문을 열고 다시 다가간다
      if (moving) busyAt = now;
      const busy = now - busyAt < 5000, toward = (v, to, sec) => v < to ? Math.min(to, v + dt / sec) : Math.max(to, v - dt / sec), wasShut = shut, wasStep = step;
      if (react?.name !== "zap") { if (busy) { step = toward(step, 1, 0.9); if (step === 1) shut = toward(shut, 1, 1.1); } else { shut = toward(shut, 0, 1.1); if (shut === 0) step = toward(step, 0, 0.9); } }
      if (shut === 1 && wasShut < 1) closedAt = now;
      const ease = v => v * v * (3 - 2 * v), walking = step !== wasStep, swinging = shut !== wasShut;
      door.rotation.y = OPEN * (1 - ease(shut)); spot.lerpVectors(near, away, ease(step)); man.position.x = spot.x; man.position.z = spot.z;
      const base = Math.atan2(aim.x - spot.x, aim.z - spot.z), zap = react?.name === "zap" ? (now - react.from) / 1000 : -1;
      if (!react && !step) work += dt;
      const watch = swinging ? { rs: -1.25, re: -0.35, rt: 0.5 - ease(shut) * 0.5, lean: 0.12 } : walking ? { ls: 0.35 * Math.sin(now / 110), le: -0.9, rs: -0.35 * Math.sin(now / 110), re: -0.6 } : { headYaw: 0.3 * Math.sin(now / 1400), headPitch: now - closedAt < 2200 ? 0.2 * Math.max(0, Math.sin(now / 130)) : 0.05, rs: 0.1, re: -0.2, ls: 0.1, le: -0.25 };
      const t = work % CYCLE, want = { ...REST, ...(react ? REACT[react.name][1]((now - react.from) / 1000) : step ? watch : inspect(t)) };
      if (react && (zap < 0 || zap > ZAP)) { let d = Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z) - base; d = Math.atan2(Math.sin(d), Math.cos(d)); want.turn = d; }      // 건드린 사람 쪽으로 돌아본다
      const soft = 1 - Math.exp(-dt * (react ? 13 : 6));
      for (const n in pose) pose[n] += (want[n] - pose[n]) * soft;
      const p = pose, breath = Math.sin(now / 700) * 0.008;
      man.rotation.y = base + p.turn; man.position.y = floor + 0.13 + p.jump;
      legs.forEach((l, i) => { const up = i ? p.hop : 0, gait = walking ? Math.sin(now / 110 + i * Math.PI) : 0; l.hip.rotation.x = -p.bend - up * 1.1 - gait * 0.4; l.knee.rotation.x = p.bend * 2 + up * 1.7 + Math.max(0, gait) * 0.5; l.foot.rotation.x = -p.bend - up * 0.3; });
      hips.position.y = 2.76 * Math.cos(p.bend); hips.position.z = 0;
      body.rotation.set(p.lean, 0, p.roll); chest.scale.x = 1 + breath;
      head.rotation.set(p.headPitch - p.lean * 0.6, p.headYaw, p.headRoll);
      R.shoulder.rotation.set(p.rs, p.rt, p.rz); R.elbow.rotation.x = p.re; L.shoulder.rotation.set(p.ls, 0, p.lz); L.elbow.rotation.x = p.le;
      const blink = now % 3700 < 130 ? 0.1 : 1; for (const e of eyes) e.scale.y = blink;
      glasses.position.y = 0.52 - p.slip * 0.13; glasses.rotation.set(p.slip * 0.25, 0, p.slip * 0.14);
      brows.forEach((b, i) => { b.position.y = 0.7 + Math.max(0, p.brow) * 0.05 + Math.min(0, p.brow) * 0.03; b.rotation.z = (i ? -1 : 1) * p.brow * 0.35 * (p.brow < 0 ? 1 : 0.5); });
      smile.visible = p.smile > 0.5; gasp.visible = !smile.visible;
      spikes.visible = zap >= 0; bolts.visible = zap >= 0 && zap < ZAP;
      if (bolts.visible) { bolts.rotation.y = zap * 1.6; bolts.children.forEach((b, i) => { const s = 0.75 + 0.4 * Math.abs(Math.sin(zap * 8 + i * 1.9)); b.scale.set(s, s, s); b.rotation.y = camera.position.x > spot.x ? 0.6 - bolts.rotation.y : -0.6 - bolts.rotation.y; b.rotation.z = b.userData.spin; }); }
      smoke.forEach((o, i) => { const s = ((zap - ZAP) * 0.55 + i / 4) % 1; o.visible = zap > ZAP; o.position.set(Math.sin(i * 2 + s * 4) * 0.14, 1.0 + s * 1.1, 0); o.scale.setScalar(0.6 + s * 1.3); o.material.opacity = 0.55 * (1 - s); });
      man.updateMatrixWorld(true);
      R.hand.localToWorld(tipA.set(0, -0.05, 0.05)); meter.localToWorld(tipB.set(0, -0.1, 0));
      const mid = tipA.clone().lerp(tipB, 0.5); mid.y -= 0.55;
      lead.geometry.dispose(); lead.geometry = new T.TubeGeometry(new T.QuadraticBezierCurve3(tipA.clone(), mid, tipB.clone()), 16, 0.013, 6);
      const text = react ? zap > ZAP ? REACT.zap[3] : react.text || REACT[react.name][0] : busy && shut < 1 ? "잠깐, 문부터 닫고!" : now - closedAt < 2200 && shut === 1 ? "문 닫힘 확인, 운전!" : !step && t > 15 && t < 17.6 ? "전압 정상, 이상 없음!" : "";
      if (text !== told) { told = text; if (text && !react?.text) k.onSay?.(text, !react); }        // 말풍선과 같은 말을 소리로도 낸다
      if (k.talking?.()) { gasp.visible = Math.sin(now / 55) > 0; smile.visible = !gasp.visible; }
      bubble.visible = !!text && !react?.text;            // 안내 말은 화면 왼쪽 위에 크게 나온다
      if (bubble.visible) { say(text); head.localToWorld(bubble.position.set(0, 1.12, 0)); }
      lamps.run.emissiveIntensity = running ? 1.3 : 0; lamps.stop.emissiveIntensity = running ? 0 : 1.1;
    }
    // 콤프레셔 전선이 들어가는 자리
    return { hits, poke, talk, spot: near, update, inlet: [[-1.35, 0.03, -0.3], [-1.14, 0.1, -0.2], [-1.0, 0.45, -0.18], [-0.9, 0.5, -0.18]].map(p => at(p).toArray()), state: () => ({ react: react && react.name, pose: { ...pose }, shut, step: step }), skip: s => { work = s; } };
  }
  g.createPanel3d = createPanel3d;
})(globalThis);
