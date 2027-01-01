/* 옆에서 안내하는 실습 선생님. 키 172 cm, 어깨가 넓고 다부진 체격, 스포츠 머리(앞머리 위쪽이 둥글게), 부리부리한 눈.
   길이 단위: 1 = 250 mm → 키 6.88. 기본 도형으로 직접 만든 가상 인물이다 */
(function (g) {
  const REST = { turn: 0, lean: 0, yaw: 0, pitch: 0, ls: 0.05, lz: 0.16, le: -0.25, rs: 0.05, rz: 0.16, re: -0.25, brow: 0, mouth: 0, thumb: 0, hop: 0 };
  // rs/ls: 팔을 앞으로(−), rz/lz: 옆으로 벌리기, re/le: 팔꿈치
  const POSES = {
    idle: t => ({ ...REST, yaw: Math.sin(t / 1.9) * 0.18, ls: 0.1, lz: 0.62, le: -1.75, rs: 0.04 + Math.sin(t) * 0.03 }),
    talk: t => ({ ...REST, turn: 0.1, yaw: Math.sin(t * 1.3) * 0.12, pitch: Math.sin(t * 3) * 0.04, rs: -0.62 + Math.sin(t * 2.6) * 0.12, re: -1.05 + Math.sin(t * 2.6 + 1) * 0.16, rz: 0.3, ls: -0.3, le: -0.9, lz: 0.22, mouth: Math.abs(Math.sin(t * 9)) }),
    point: t => ({ ...REST, turn: -0.35, yaw: 0.28, rs: -1.18 + Math.sin(t * 4) * 0.04, rz: 0.42, re: -0.12, ls: 0.1, lz: 0.62, le: -1.75, mouth: t < 3 ? Math.abs(Math.sin(t * 9)) : 0 }),
    warn: t => ({ ...REST, lean: 0.07, turn: 0.15, rs: -1.5, rz: 0.16, re: -0.1, ls: -1.45 + Math.sin(t * 14) * 0.06, le: -0.1, lz: 0.16, brow: -1, mouth: 0.9, hop: t < 0.35 ? Math.sin(t / 0.35 * Math.PI) * 0.16 : 0 }),
    cheer: t => ({ ...REST, turn: 0.15, rs: -1.3, re: -0.95, rz: 0.22, thumb: 1, brow: 0.6, mouth: 0.5, ls: 0.1, lz: 0.62, le: -1.75, hop: Math.max(0, Math.sin(t * 6)) * (t < 1 ? 0.14 : 0) })
  };
  function createTeacher3d(k, at) {
    const T = g.THREE, { scene, M, mat, add, rbox, canvasTexture, FONT } = k, hits = [];
    const skin = mat(0xc98f69, 0, 0.62), hair = mat(0x14110f, 0.05, 0.62), suit = mat(0x1f3557, 0, 0.78), suit2 = mat(0x16263f, 0, 0.8), pants = mat(0x3c424b, 0, 0.85), shoe = mat(0x1a1613, 0.1, 0.5), lip = mat(0x94483d, 0, 0.6), mouthIn = mat(0x3c1212, 0, 0.8), band = mat(0xd7e84a, 0, 0.4, { emissive: 0x555c10, emissiveIntensity: 0.5 });
    const white = mat(0xffffff, 0, 0.25), iris = mat(0x3a1f0e, 0, 0.2), dark = mat(0x050505, 0, 0.15), shine = new T.MeshBasicMaterial({ color: 0xffffff });
    const lens = mat(0xe8f6ff, 0, 0.05, { transparent: true, opacity: 0.1, depthWrite: false });
    const joint = (x, y, z, p) => { const o = new T.Group(); o.position.set(x, y, z); p.add(o); return o; };
    const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => { const o = add(new T.Mesh(new T.SphereGeometry(r, 28, 20), m), x, y, z, p); o.scale.set(sx, sy, sz); return o; };
    const limb = (r0, r1, h, m, x, y, z, p) => add(new T.Mesh(new T.CylinderGeometry(r0, r1, h, 22), m), x, y, z, p);
    const man = joint(at[0], 0, at[1], scene); man.userData.live = true;

    // 다리: 굵고 튼튼하게
    for (const s of [-1, 1]) {
      rbox(0.44, 0.24, 0.92, shoe, s * 0.38, 0.16, 0.12, man, 0.07); rbox(0.46, 0.07, 0.96, M.rubber, s * 0.38, 0.04, 0.12, man, 0.02);
      ball(0.2, shoe, s * 0.38, 0.24, 0.4, man, 1.05, 0.75, 1.1);
      limb(0.24, 0.2, 1.45, pants, s * 0.37, 0.98, 0, man); ball(0.245, pants, s * 0.36, 1.68, 0.02, man);
      limb(0.34, 0.25, 1.4, pants, s * 0.33, 2.35, 0, man);
    }
    ball(0.6, pants, 0, 3.02, 0, man, 1.0, 0.55, 0.72);
    const body = joint(0, 3.1, 0, man);
    // 몸통: 어깨가 넓고 두툼하다
    const torso = add(new T.Mesh(new T.LatheGeometry([[0, 0], [0.6, 0.02], [0.66, 0.3], [0.67, 0.75], [0.76, 1.25], [0.88, 1.62], [0.88, 1.88], [0.6, 2.1], [0.26, 2.22], [0, 2.24]].map(p => new T.Vector2(...p)), 40), suit), 0, 0, 0, body); torso.scale.set(1, 1, 0.66);
    rbox(1.3, 0.13, 0.9, M.black, 0, 0.06, 0, body, 0.05); rbox(0.2, 0.15, 0.04, M.brass, 0, 0.06, 0.46, body, 0.01);
    for (const y of [0.62]) { const o = add(new T.Mesh(new T.TorusGeometry(0.675, 0.035, 8, 48), band), 0, y, 0, body); o.rotation.x = Math.PI / 2; o.scale.set(1, 0.67, 1.7); }
    rbox(0.025, 1.5, 0.02, suit2, 0, 1.05, 0.5, body, 0.006).rotation.x = -0.09;
    for (const s of [-1, 1]) { rbox(0.34, 0.3, 0.03, suit2, s * 0.37, 1.42, 0.53, body, 0.01).rotation.set(-0.03, s * 0.24, 0); const c = rbox(0.34, 0.1, 0.2, suit2, s * 0.16, 2.17, 0.16, body, 0.03); c.rotation.set(0.4, 0, -s * 0.5); }
    const tag = add(new T.Mesh(new T.PlaneGeometry(0.34, 0.12), mat(0xffffff, 0, 0.6, { map: canvasTexture(256, 90, c => { c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 90); c.fillStyle = "#0f172a"; c.font = `bold 54px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("윤부장", 128, 49); }) })), 0.37, 1.68, 0.575, body); tag.rotation.set(-0.02, 0.24, 0); tag.castShadow = false;

    // 팔. 손은 맨손(선반에서는 장갑 금지)
    const arms = [-1, 1].map(s => {
      const shoulder = joint(s * 0.86, 1.82, 0, body); ball(0.27, suit, 0, -0.03, 0, shoulder, 1, 1.02, 1);
      limb(0.26, 0.21, 0.95, suit, 0, -0.5, 0, shoulder); const e = joint(0, -1.0, 0, shoulder); ball(0.212, suit, 0, 0, 0, e);
      limb(0.2, 0.15, 0.8, suit, 0, -0.42, 0, e); limb(0.16, 0.16, 0.09, suit2, 0, -0.8, 0, e);
      const hand = joint(0, -0.94, 0, e); ball(0.15, skin, 0, -0.03, 0, hand, 0.62, 1.1, 1);
      for (let i = 0; i < 4; i++) { const f = limb(0.035, 0.03, 0.24, skin, 0, -0.25 + Math.abs(i - 1.4) * 0.012, -0.095 + i * 0.064, hand); f.name = "finger"; }
      const thumb = limb(0.04, 0.034, 0.2, skin, -s * 0.03, -0.06, 0.15, hand); thumb.rotation.x = -0.7;
      return { shoulder, e, hand, thumb, s };
    });
    limb(0.25, 0.3, 0.3, skin, 0, 2.24, 0, body);
    // 머리
    const head = joint(0, 2.34, 0.03, body);
    // 얼굴은 공 하나를 눌러 만든다: 턱은 각지고 넓게, 앞은 조금 편평하게
    { const geo = new T.SphereGeometry(0.43, 56, 44), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const low = Math.max(0, -y / 0.43), wide = 1 + 0.42 * low * low * (1 - 0.35 * low); x *= 0.93 * wide; y *= y < 0 ? 1.12 : 1.06; z *= z > 0 ? 0.94 * (1 + 0.3 * low * low) : 0.97; p.setXYZ(i, x, y, z); } geo.computeVertexNormals(); add(new T.Mesh(geo, skin), 0, 0.5, 0, head); }
    for (const s of [-1, 1]) ball(0.1, skin, s * 0.405, 0.48, -0.02, head, 0.5, 1.05, 0.8);
    ball(0.062, skin, 0, 0.42, 0.41, head, 1.05, 0.8, 0.85); ball(0.04, skin, 0, 0.5, 0.4, head, 0.75, 2, 0.7);
    // 부리부리한 눈: 크고 또렷한 흰자, 짙은 눈동자, 진한 눈썹
    const eyes = [-1, 1].map(s => {
      const e = joint(s * 0.165, 0.575, 0.345, head); e.rotation.y = s * 0.2;
      ball(0.118, white, 0, 0, 0, e, 1.06, 0.86, 0.5); ball(0.068, iris, 0, 0, 0.034, e, 1, 1, 0.5); ball(0.038, dark, 0, 0, 0.055, e, 1, 1, 0.5); ball(0.016, shine, 0.022, 0.026, 0.07, e).castShadow = false;
      const lid = add(new T.Mesh(new T.TorusGeometry(0.115, 0.017, 8, 24, Math.PI * 0.86), hair), 0, 0.004, 0.03, e); lid.rotation.z = Math.PI * 0.07; lid.scale.set(1.07, 0.9, 1);
      return e;
    });
    const brows = [-1, 1].map(s => { const b = rbox(0.27, 0.06, 0.06, hair, s * 0.175, 0.745, 0.375, head, 0.02); b.userData.s = s; return b; });
    const mouth = ball(0.1, lip, 0, 0.235, 0.385, head, 1.05, 0.2, 0.35), inner = ball(0.085, mouthIn, 0, 0.235, 0.398, head, 0.95, 0.1, 0.35);
    // 투명 보안경
    for (const s of [-1, 1]) { const o = add(new T.Mesh(new T.SphereGeometry(0.19, 24, 12, 0, Math.PI * 2, 0, 1.1), lens), s * 0.165, 0.575, 0.33, head); o.rotation.x = Math.PI / 2; o.castShadow = false; const t = rbox(0.02, 0.035, 0.5, M.black, s * 0.41, 0.6, 0.16, head, 0.006); t.rotation.y = s * 0.05; }
    rbox(0.72, 0.022, 0.03, M.black, 0, 0.69, 0.44, head, 0.006);
    // 스포츠 머리: 옆과 뒤는 바짝, 앞머리 위쪽은 둥글게 솟는다. 한 장의 곡면이라 옆머리와 윗머리가 이어진다
    {
      const smooth = x => x * x * (3 - 2 * x), edge = [[0, 0.82], [0.7, 0.9], [1.15, 1.22], [1.6, 1.3], [2.3, 1.85], [Math.PI, 2.0]];   // [방향, 머리선까지의 각도]
      const line = q => { const i = edge.findIndex(e => e[0] >= q) || 1, [q0, h0] = edge[i - 1], [q1, h1] = edge[i]; return h0 + (h1 - h0) * smooth((q - q0) / (q1 - q0)); };
      const at = (az, v) => {
        const q = Math.atan2(Math.sin(az), Math.cos(az)), th = v * line(Math.abs(q)), x = Math.sin(th) * Math.sin(q), y = Math.cos(th), z = Math.sin(th) * Math.cos(q);
        const top = Math.exp(-(x * x / 0.95 + (z - 0.42) * (z - 0.42) / 0.85)) * Math.max(0, y), thick = 0.004 + (1 - v ** 8) * (0.016 + 0.072 * top);
        const pos = new T.Vector3(x * 0.4, 0.5 + y * (y > 0 ? 0.456 : 0.48), z * (z > 0 ? 0.404 : 0.417)), out = new T.Vector3(x, y, z);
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

    const hit = new T.Mesh(new T.BoxGeometry(2.1, 6.9, 1.2), new T.MeshBasicMaterial()); hit.position.y = 3.45; hit.visible = false; hit.userData = { key: "teacher", live: true }; man.add(hit); hits.push(hit);

    /* 말풍선: 긴 말은 줄을 바꾼다 */
    const bubble = new T.Sprite(new T.SpriteMaterial({ depthTest: false, toneMapped: false, sizeAttenuation: false })); bubble.renderOrder = 12; bubble.visible = false; bubble.userData.live = true; bubble.center.set(0.84, 0); scene.add(bubble);
    function speech(text, kind) {
      const f = `bold 44px ${FONT}`, c = document.createElement("canvas").getContext("2d"); c.font = f;
      const lines = []; let line = ""; for (const w of text.split(" ")) { const next = line ? line + " " + w : w; if (c.measureText(next).width > 560 && line) { lines.push(line); line = w; } else line = next; } lines.push(line);
      const w = Math.ceil(Math.max(...lines.map(l => c.measureText(l).width))) + 64, h = lines.length * 56 + 34, H = h + 28, edge = { bad: "#dc2626", accident: "#dc2626", ok: "#15803d" }[kind] || "#1f2937";
      bubble.material.map?.dispose();
      bubble.material.map = canvasTexture(w, H, x => {
        x.fillStyle = "#fff"; x.strokeStyle = edge; x.lineWidth = 6; x.lineJoin = "round"; const r = 24, b = h, p = w * 0.84; x.beginPath(); x.moveTo(r, 4); x.arcTo(w - 4, 4, w - 4, b, r); x.arcTo(w - 4, b, 4, b, r); x.lineTo(p + 16, b); x.lineTo(p, H - 4); x.lineTo(p - 16, b); x.arcTo(4, b, 4, 4, r); x.arcTo(4, 4, w, 4, r); x.closePath(); x.fill(); x.stroke();
        x.font = f; x.fillStyle = kind === "bad" || kind === "accident" ? "#991b1b" : "#111827"; x.textAlign = "center"; x.textBaseline = "middle"; lines.forEach((l, i) => x.fillText(l, w / 2, 46 + i * 56));
      }); bubble.material.needsUpdate = true;
      const s = 0.00044; bubble.scale.set(w * s, H * s, 1);
    }

    const pose = { ...REST }; let name = "idle", from = 0, until = 0, last = 0;
    function say(text, kind = "say", now = performance.now()) {
      speech(text, kind); bubble.visible = true; from = now; until = now + Math.min(16000, 7000 + text.length * 120);
      name = kind === "bad" || kind === "accident" ? "warn" : kind === "ok" ? "cheer" : kind === "point" ? "point" : "talk";
    }
    function update(now) {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (now > until) { bubble.visible = false; if (name !== "idle") { name = "idle"; from = now; } }
      const t = (now - from) / 1000, want = POSES[name](t), soft = 1 - Math.exp(-dt * 8); for (const q in pose) pose[q] += (want[q] - pose[q]) * soft;
      const p = pose;
      man.rotation.y = -0.42 + p.turn; man.position.y = p.hop; body.rotation.set(p.lean, 0, 0); body.scale.y = 1 + Math.sin(now / 800) * 0.004;
      head.rotation.set(p.pitch, p.yaw, 0);
      const [L, R] = [arms[1], arms[0]];                  // 사람의 오른팔은 화면 왼쪽
      R.shoulder.rotation.set(p.rs, 0, -p.rz); R.e.rotation.x = p.re; L.shoulder.rotation.set(p.ls, 0, p.lz); L.e.rotation.x = p.le; L.e.rotation.y = 0;
      R.hand.children.forEach(f => { if (f.name) f.scale.y = 1 - p.thumb * 0.55; }); R.thumb.rotation.x = -0.7 - p.thumb * 0.9; R.thumb.scale.y = 1 + p.thumb * 0.7;
      const blink = now % 4100 < 120 ? 0.12 : 1; for (const e of eyes) e.scale.y = blink * (1 + Math.max(0, -p.brow) * 0.12);
      for (const b of brows) { b.rotation.z = b.userData.s * (0.13 - p.brow * 0.2); b.position.y = 0.745 + p.brow * 0.03; }
      mouth.scale.y = 0.2 + p.mouth * 0.5; inner.scale.y = p.mouth * 0.48 + 0.01;
      head.getWorldPosition(bubble.position); bubble.position.y += 1.2;
    }
    return { hits, say, update, man };
  }
  g.createTeacher3d = createTeacher3d;
})(globalThis);
