/* 가상 설비 3D 화면. 배치는 생산자동화기능사 실기 장비의 표준 위치를 따르고, 모양은 기본 도형으로 직접 만든다.
   x: 오른쪽, y: 위, z: 작업자 쪽. 작업면(벨트 윗면) 높이 H */
(function (g) {
  const H = 1.0, PR = 0.2, PH = 0.22;
  const STX = -2.0, LZ = -0.4, MGZ = 0.75;          // 가공 위치 x, 컨베이어 줄 z, 매거진 z
  const B0 = -1.55, BL = 5.0;                       // 벨트 시작 x, 길이
  const Y = H + 0.12;                               // 실린더 축 높이
  const DZ = -2.7, DX = -5.2;                       // 뒤쪽 덕트 z, 왼쪽 덕트 x
  const CX = -3.2, CY = -3.4, CZ = -6.5;            // 콤프레셔 (바닥 높이 -3.4)
  const FONT = "ElectricalSafety, 'Malgun Gothic', sans-serif";

  // onSwitch(key, 눌림): 조작함의 스위치를 눌렀을 때
  function createView3d(host, onSwitch) {
    const T = g.THREE;
    T.ColorManagement.legacyMode = false;
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, g.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.74;
    host.appendChild(renderer.domElement);
    const scene = new T.Scene();
    scene.background = new T.Color(0xb9bfc6);
    const camera = new T.PerspectiveCamera(34, 16 / 9, 0.1, 120);

    // 금속에 비칠 주변(밝은 실내)을 만든다
    const room = new T.Scene();
    room.background = new T.Color(0x6c737c);
    const glow = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    glow(9, 4, -4, 10, 0, 4); glow(9, 4, 5, 10, 3, 3); glow(3, 10, -10, 3, 2, 2); glow(3, 10, 10, 3, -2, 1.4); glow(14, 3, 0, 4, 10, 1.1); glow(14, 2, 0, 5, -10, 1.8);
    scene.environment = new T.PMREMGenerator(renderer).fromScene(room, 0.03).texture;

    scene.add(new T.HemisphereLight(0xffffff, 0x6d6a66, 0.3));
    const sun = new T.DirectionalLight(0xfff4e6, 1.25);
    sun.position.set(-5, 11, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 26 });
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    /* ── 재질과 기본 도형 ── */
    function canvasTexture(w, h, paint) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      paint(c.getContext("2d"), w, h);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
      return t;
    }
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const concrete = canvasTexture(512, 512, ctx => {
      ctx.fillStyle = "#96928b"; ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5000; i++) { const v = 120 + rnd() * 60; ctx.fillStyle = `rgba(${v},${v - 3},${v - 9},.16)`; const r = 1 + rnd() * 9; ctx.beginPath(); ctx.arc(rnd() * 512, rnd() * 512, r, 0, 7); ctx.fill(); }
    });
    concrete.wrapS = concrete.wrapT = T.RepeatWrapping; concrete.repeat.set(14, 14);
    const mat = (color, metalness = 0, roughness = 0.6, extra) => new T.MeshStandardMaterial({ color, metalness, roughness, ...extra });
    const M = {
      alu: mat(0xbcc2c9, 0.8, 0.38), plate: mat(0xaeb4bb, 0.65, 0.5), groove: mat(0x4d5359, 0.5, 0.6), steel: mat(0xe3e7ec, 0.97, 0.16), dull: mat(0x959ca4, 0.8, 0.42),
      black: mat(0x15171a, 0.2, 0.5), rubber: mat(0x1d1f22, 0, 0.85), bin: mat(0x1c1e22, 0.1, 0.55), red: mat(0xa81c18, 0.15, 0.35), white: mat(0xe6e4dc, 0, 0.5), ivory: mat(0xcfccbd, 0, 0.55),
      brass: mat(0xc9a04e, 0.95, 0.26), blue: mat(0x1746ad, 0.25, 0.3), navy: mat(0x14346f, 0.25, 0.4), teal: mat(0x17627d, 0.35, 0.32),
      hose: mat(0x2b93ea, 0, 0.28, { transparent: true, opacity: 0.86 }), collet: mat(0x1767c0, 0, 0.35),
      belt: mat(0x0f5a45, 0, 0.8), green: mat(0x1c9a4c, 0, 0.35), yellow: mat(0xf0bd00, 0, 0.45), metal: mat(0xcfd5dc, 0.95, 0.24), plastic: mat(0xf0ac00, 0, 0.4),
      glass: mat(0xd8efff, 0, 0.05, { transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false }), bowl: mat(0xdfe9ee, 0, 0.1, { transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false }),
      wGray: mat(0x777c82, 0, 0.6), wBlack: mat(0x1b1c1f, 0, 0.55), wBrown: mat(0x6b3a1d, 0, 0.6), wBlue: mat(0x1f4fa0, 0, 0.6), wRed: mat(0xa82020, 0, 0.6), wYellow: mat(0xc9a013, 0, 0.6), wWhite: mat(0xdcdcd6, 0, 0.6)
    };
    const add = (mesh, x, y, z, parent = scene) => { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
    const box = (w, h, d, m, x, y, z, parent) => add(new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z, parent);
    // 모서리를 둥글린 상자
    function rbox(w, h, d, m, x, y, z, parent, b = 0.018) {
      const sw = w / 2 - b, sh = h / 2 - b, s = new T.Shape();
      s.moveTo(-sw, -sh); s.lineTo(sw, -sh); s.lineTo(sw, sh); s.lineTo(-sw, sh); s.closePath();
      const geo = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 });
      geo.translate(0, 0, -(d - 2 * b) / 2);
      return add(new T.Mesh(geo, m), x, y, z, parent);
    }
    const cyl = (r, h, m, x, y, z, parent, seg = 32) => add(new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m), x, y, z, parent);
    const cylX = (r, h, m, x, y, z, parent, seg) => { const o = cyl(r, h, m, x, y, z, parent, seg); o.rotation.z = Math.PI / 2; return o; };
    const cylZ = (r, h, m, x, y, z, parent, seg) => { const o = cyl(r, h, m, x, y, z, parent, seg); o.rotation.x = Math.PI / 2; return o; };
    const ring = (R, r, m, x, y, z, parent, axis = "y") => { const o = add(new T.Mesh(new T.TorusGeometry(R, r, 12, 48), m), x, y, z, parent); if (axis === "y") o.rotation.x = Math.PI / 2; if (axis === "x") o.rotation.y = Math.PI / 2; return o; };
    const lathe = (pts, m, x, y, z, parent) => add(new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 36), m), x, y, z, parent);
    const V = p => Array.isArray(p) ? new T.Vector3(...p) : p;
    const pipe = (points, r, m) => add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V), false, "centripetal"), points.length * 7, r, 8), m), 0, 0, 0);
    // 두 끝이 위를 보고 자연스럽게 휘는 공압 호스
    const arc = (a, b, lift, r = 0.026) => { const p = V(a), q = V(b); return add(new T.Mesh(new T.TubeGeometry(new T.CubicBezierCurve3(p, p.clone().setY(p.y + lift), q.clone().setY(q.y + lift), q), 56, r, 12), M.hose), 0, 0, 0); };
    const screw = (x, y, z, parent) => { cyl(0.033, 0.024, M.steel, x, y, z, parent, 16); cyl(0.016, 0.027, M.black, x, y, z, parent, 6); };
    const screwZ = (x, y, z, dir, parent) => { cylZ(0.033, 0.024, M.steel, x, y, z, parent, 16); cylZ(0.016, 0.004, M.black, x, y, z + dir * 0.013, parent, 6); };
    // 원터치 피팅. 호스를 꽂는 자리를 돌려준다
    function fitting(x, y, z, parent = scene) {
      cyl(0.05, 0.05, M.brass, x, y, z, parent, 6); cyl(0.032, 0.04, M.brass, x, y + 0.04, z, parent, 16);
      cyl(0.045, 0.1, M.white, x, y + 0.1, z, parent, 20); cyl(0.05, 0.022, M.collet, x, y + 0.16, z, parent, 20);
      parent.updateWorldMatrix(true, false);
      return parent.localToWorld(new T.Vector3(x, y + 0.15, z));
    }

    const labels = new T.Group();
    scene.add(labels);
    function label(text, x, y, z, size = 1) {
      const font = `bold 42px ${FONT}`, probe = document.createElement("canvas").getContext("2d");
      probe.font = font;
      const w = Math.ceil(probe.measureText(text).width) + 36;
      const map = canvasTexture(w, 64, ctx => {
        ctx.font = font; ctx.fillStyle = "rgba(15,23,42,.84)"; ctx.beginPath();
        ctx.moveTo(14, 0); ctx.arcTo(w, 0, w, 64, 14); ctx.arcTo(w, 64, 0, 64, 14); ctx.arcTo(0, 64, 0, 0, 14); ctx.arcTo(0, 0, w, 0, 14); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(text, w / 2, 34);
      });
      const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, toneMapped: false, sizeAttenuation: false }));
      const k = 0.021 * size;                       // 확대해도 화면에서 같은 크기
      sprite.scale.set(k * w / 64, k, 1); sprite.position.set(x, y, z); sprite.renderOrder = 10;
      labels.add(sprite);
    }

    const leds = {};
    function led(key, x, y, z, parent = scene, r = 0.034) {
      const m = mat(0x4a1c14, 0, 0.3, { emissive: 0xffa800, emissiveIntensity: 0 });
      add(new T.Mesh(new T.SphereGeometry(r, 14, 10), m), x, y, z, parent);
      (leds[key] = leds[key] || []).push(m);
    }

    /* 알루미늄 프로파일: 옆면에 홈이 있는 각재. axis 방향으로 len */
    function profile(axis, len, w, x, y, z) {
      const group = new T.Group(); group.position.set(x, y, z); scene.add(group);
      box(len, w, w, M.alu, 0, 0, 0, group);
      for (const s of [-1, 1]) { box(len + 0.002, w * 0.2, 0.008, M.groove, 0, 0, s * w / 2, group); box(len + 0.002, 0.008, w * 0.2, M.groove, 0, s * w / 2, 0, group); }
      if (axis === "y") group.rotation.z = Math.PI / 2;
      if (axis === "z") group.rotation.y = Math.PI / 2;
    }
    // 기둥: 작업판에 L 브래킷으로 고정하고 위 판까지 닿는다
    function post(x, z, top, w = 0.24) {
      profile("y", top, w, x, top / 2, z);
      for (const s of [-1, 1]) {
        rbox(0.2, 0.045, w, M.dull, x + s * (w / 2 + 0.1), 0.023, z, scene, 0.008);
        rbox(0.045, 0.22, w, M.dull, x + s * (w / 2 + 0.023), 0.11, z, scene, 0.008);
        for (const e of [-1, 1]) { const rib = new T.Shape(); rib.moveTo(0, 0); rib.lineTo(s * 0.17, 0); rib.lineTo(0, 0.19); rib.closePath(); add(new T.Mesh(new T.ExtrudeGeometry(rib, { depth: 0.018, bevelEnabled: false }), M.dull), x + s * (w / 2 + 0.03), 0.03, z + e * (w / 2 - 0.012) - 0.009); }
        screw(x + s * (w / 2 + 0.12), 0.055, z);
      }
    }

    /* ── 작업대 ── */
    const floor = add(new T.Mesh(new T.PlaneGeometry(90, 90), mat(0xffffff, 0, 0.95, { map: concrete })), 0, -3.4, 0.1);
    floor.rotation.x = -Math.PI / 2;
    box(11.2, 0.18, 6.4, M.plate, 0, -0.09, 0.15);
    for (let z = -2.9; z <= 3.25; z += 0.31) { box(11.15, 0.006, 0.05, M.groove, 0, 0.001, z); box(11.15, 0.007, 0.012, M.alu, 0, 0.003, z + 0.155); }
    for (const z of [-3.02, 3.32]) profile("x", 11.2, 0.22, 0, -0.11, z);
    for (const x of [-5.6, 5.6]) profile("z", 6.4, 0.22, x, -0.11, 0.15);
    for (const x of [-5.6, 5.6]) for (const z of [-3.02, 3.32]) {
      rbox(0.28, 0.26, 0.28, M.black, x, -0.11, z, scene, 0.03);
      profile("y", 3.0, 0.24, x, -1.7, z); cyl(0.05, 0.16, M.steel, x, -3.25, z); cyl(0.19, 0.06, M.rubber, x, -3.36, z);
    }
    for (const z of [-3.02, 3.32]) profile("x", 11.0, 0.18, 0, -2.5, z);
    for (const x of [-5.6, 5.6]) profile("z", 6.1, 0.18, x, -2.5, 0.15);

    /* ── 배선 덕트: 안에 배선이 지나가고, 뚜껑은 덮었다 뗄 수 있다 ── */
    const lidMat = mat(0xe6e4dc, 0, 0.5, { transparent: true }), lids = [], ductHits = [];
    function duct(axis, len, x, z) {
      const group = new T.Group(); group.position.set(x, 0, z); scene.add(group);
      box(len, 0.03, 0.42, M.white, 0, 0.015, 0, group);
      for (const s of [-0.2, 0.2]) {
        box(len, 0.1, 0.022, M.white, 0, 0.05, s, group);
        for (let i = -len / 2 + 0.06; i < len / 2; i += 0.15) box(0.085, 0.36, 0.022, M.white, i, 0.25, s, group);
        for (let i = -len / 2 + 0.06; i < len / 2; i += 0.15) box(0.1, 0.025, 0.04, M.white, i, 0.425, s * 0.96, group);
      }
      const lid = new T.Group(); lid.userData.live = true; group.add(lid); lids.push(lid);
      box(len, 0.03, 0.47, lidMat, 0, 0.456, 0, lid); for (const s of [-0.228, 0.228]) box(len, 0.06, 0.014, lidMat, 0, 0.426, s, lid);
      for (const s of [-0.07, 0.07]) box(len, 0.004, 0.012, lidMat, 0, 0.473, s, lid);
      const hit = new T.Mesh(new T.BoxGeometry(len, 0.48, 0.47), new T.MeshBasicMaterial()); hit.position.y = 0.24; hit.visible = false; hit.userData = { key: "lid", live: true }; group.add(hit); ductHits.push(hit);
      if (axis === "z") group.rotation.y = Math.PI / 2;
    }
    duct("x", 9.15, -0.42, DZ); duct("z", 5.35, DX, 0.2);

    // 덕트 속 자리(줄)를 번갈아 쓴다
    const WIRES = [M.wGray, M.wBlack, M.wGray, M.wBlack, M.wBlue, M.wBrown];
    let lane = 0;
    const slot = () => { const i = lane++; return { o: -0.14 + (i * 5 % 9) * 0.035, h: 0.06 + (i * 7 % 10) * 0.03 }; };
    const wave = () => (rnd() - 0.5) * 0.035;
    function runLeft(pts, s, fromZ, toZ = 2.75) {
      const step = fromZ < toZ ? 0.7 : -0.7;
      for (let z = fromZ; (toZ - z) * step > 0; z += step) pts.push([DX + s.o + wave(), s.h + Math.abs(wave()), z]);
      pts.push([DX + s.o, s.h, toZ]);
    }
    function runBack(pts, s, fromX) {
      for (let x = fromX; x > -4.7; x -= 0.8) pts.push([x, s.h + Math.abs(wave()), DZ + s.o + wave()]);
      pts.push([-4.95, s.h, DZ + s.o * 0.8], [DX + s.o, s.h, -2.35]);
    }
    // 기기에서 나온 선 → 뒤쪽(또는 왼쪽) 덕트의 틈으로 들어가 왼쪽 앞까지 간다
    function cableBack(pts, x, r = 0.02, m) {
      const s = slot(), list = [...pts, [x, 0.05, DZ + 0.5], [x, 0.16, DZ + 0.26], [x - 0.08, 0.24, DZ + 0.12]];
      runBack(list, s, x - 0.4); runLeft(list, s, -1.8);
      pipe(list, r, m || WIRES[lane % WIRES.length]);
    }
    function cableLeft(pts, z, r = 0.02, m) {
      const s = slot(), list = [...pts, [DX + 0.5, 0.05, z], [DX + 0.26, 0.16, z], [DX + 0.12, 0.24, z + 0.06]];
      runLeft(list, s, z + 0.35);
      pipe(list, r, m || WIRES[lane % WIRES.length]);
    }
    // 전원·공통선 묶음
    [M.wRed, M.wBlue, M.wBrown, M.wYellow, M.wBlack, M.wWhite, M.wRed, M.wBlue].forEach((m, i) => {
      const s = slot(), list = []; runBack(list, s, 4.0 - i * 0.25); runLeft(list, s, -1.8); pipe(list, 0.016, m);
    });

    /* ── 실린더: 몸통은 고정, 로드와 밀대만 움직인다. 로컬 +x가 미는 방향 ── */
    function cylinder(x, z, turn, rod0, stroke, back, front, headShape) {
      const group = new T.Group(); group.position.set(x, Y, z); group.rotation.y = turn; scene.add(group);
      cylX(0.145, 0.86, M.steel, 0.6, 0, 0, group, 48);
      const ports = [];
      for (const end of [0.1, 1.1]) {
        rbox(0.2, 0.33, 0.33, M.alu, end, 0, 0, group, 0.03);
        cylX(0.155, 0.03, M.dull, end + (end < 0.5 ? 0.115 : -0.115), 0, 0, group, 40);
        ports.push(fitting(end, 0.185, 0, group));
        const out = end < 0.5 ? -1 : 1;
        rbox(0.045, 0.3, 0.38, M.dull, end + out * 0.122, -0.01, 0, group, 0.01);       // 발 브래킷
        rbox(0.18, 0.04, 0.46, M.dull, end + out * 0.19, -0.1, 0, group, 0.01);
        for (const s of [-0.17, 0.17]) { screw(end + out * 0.21, -0.07, s, group); cylX(0.022, 0.03, M.steel, end + out * 0.15, 0.08, s * 0.7, group, 6); }
      }
      cylX(0.085, 0.13, M.dull, 1.27, 0, 0, group, 32); cylX(0.1, 0.05, M.steel, 1.29, 0, 0, group, 6);
      const reeds = [];
      for (const [at, key] of [[0.3, back], [0.9, front]]) {
        ring(0.15, 0.014, M.dull, at, 0, 0, group, "x");
        rbox(0.15, 0.075, 0.09, M.black, at, 0.17, 0.06, group, 0.012); led(key, at + 0.035, 0.212, 0.06, group, 0.024);
        group.updateWorldMatrix(true, false);
        reeds.push([group.localToWorld(new T.Vector3(at - 0.07, 0.17, 0.07)), group.localToWorld(new T.Vector3(at - 0.16, 0.12, 0.2)), group.localToWorld(new T.Vector3(at - 0.17, -0.3, 0.52))]);
      }
      const moving = new T.Group(); moving.userData.live = true; group.add(moving);
      const rod = cylX(0.05, 1, M.steel, 1.2, 0, 0, moving);
      const head = new T.Group(); moving.add(head); headShape(head);
      cylX(0.07, 0.05, M.dull, -0.03, 0, 0, head, 6);
      return { ports, reeds, move(pos) { const len = rod0 + pos * stroke; rod.scale.y = len; rod.position.x = 1.2 + len / 2; head.position.x = 1.2 + len; } };
    }
    const pusher = head => { rbox(0.14, 0.22, 0.36, M.red, 0.07, 0, 0, head, 0.02); screw(0.07, 0.115, 0.09, head); screw(0.07, 0.115, -0.09, head); };
    // 배출 밀대는 ㄱ자: 턱이 하류 쪽에서 공작물을 잡아 준다
    const hook = head => { rbox(0.12, 0.22, 0.64, M.red, 0.06, 0.01, 0.02, head, 0.02); rbox(0.24, 0.22, 0.09, M.red, 0.18, 0.01, -0.28, head, 0.02); screw(0.06, 0.125, 0, head); };

    const EJX = B0 + g.RIG_AT.ej * BL, EJ0 = -0.9, EJS = 0.88;      // 배출 밀대 면의 후진 위치, 행정
    const sup = cylinder(STX, 3.0, Math.PI / 2, 0.66, 1.18, "supB", "supF", pusher);
    const trf = cylinder(-4.2, LZ, 0, 0.61, 0.48, "trfB", "trfF", pusher);
    const ej = cylinder(EJX, -2.45, -Math.PI / 2, EJ0 + 2.45 - 1.2 - 0.12, EJS, "ejB", "ejF", hook);

    /* ── 받침판과 기둥 ── */
    rbox(0.84, 0.09, 4.0, M.alu, STX, H - 0.075, 1.22, scene, 0.01);
    rbox(1.95, 0.09, 0.84, M.alu, -3.41, H - 0.075, LZ, scene, 0.01);
    rbox(0.84, 0.09, 1.35, M.alu, EJX, H - 0.075, -1.78, scene, 0.01);
    for (const z of [0.15, 1.65, 2.85]) post(STX, z, H - 0.12);
    for (const x of [-4.15, -2.95]) post(x, LZ, H - 0.12);
    post(EJX, -1.75, H - 0.12, 0.34);
    for (const s of [-0.43, 0.43]) profile("z", 4.0, 0.08, STX + s, H - 0.17, 1.22);
    rbox(0.5, 0.2, 0.05, M.black, STX, H - 0.17, 3.24);

    /* ── 매거진 ── */
    const sleeve = (r, h, m, y) => { const o = add(new T.Mesh(new T.CylinderGeometry(r, r, h, 48, 1, true), m), STX, y, MGZ); o.castShadow = false; return o; };
    sleeve(PR + 0.045, 1.3, M.glass, H + 0.93); sleeve(PR + 0.065, 1.3, M.glass, H + 0.93);
    const both = mat(0x8f969e, 0.85, 0.35, { side: T.DoubleSide });
    sleeve(PR + 0.1, 0.22, both, H + 0.4); sleeve(PR + 0.07, 0.22, both, H + 0.4);
    for (const y of [H + 0.29, H + 0.51]) ring(PR + 0.085, 0.022, M.dull, STX, y, MGZ);
    ring(PR + 0.055, 0.016, M.steel, STX, H + 1.58, MGZ);
    for (const s of [-1, 1]) { rbox(0.09, 0.56, 0.18, M.dull, STX + s * 0.36, H + 0.22, MGZ, scene, 0.012); rbox(0.1, 0.1, 0.16, M.dull, STX + s * 0.31, H + 0.4, MGZ, scene, 0.012); cylX(0.024, 0.02, M.steel, STX + s * 0.41, H + 0.4, MGZ, scene, 6); }
    rbox(0.2, 0.2, 0.3, M.black, STX + 0.54, H + 0.4, MGZ); cylX(0.04, 0.12, M.black, STX + 0.4, H + 0.4, MGZ);
    led("mag", STX + 0.56, H + 0.51, MGZ + 0.07);
    cableBack([[STX + 0.63, H + 0.38, MGZ], [STX + 0.74, H + 0.25, MGZ], [STX + 0.76, 0.5, MGZ - 0.05], [STX + 0.72, 0.05, 0.35], [STX + 0.7, 0.04, -0.9]], STX + 0.6);
    label("매거진", STX + 0.75, H + 1.35, MGZ);
    label("공급실린더", STX + 1.05, H + 0.1, 2.5);

    /* ── 가공 유닛: 뒤쪽 슬라이드를 따라 모터가 오르내린다 ── */
    for (const s of [-0.22, 0.22]) post(STX + s, -1.3, H + 0.55, 0.2);
    rbox(0.74, 0.09, 0.56, M.alu, STX, H + 0.59, -1.25, scene, 0.01);
    rbox(0.5, 1.25, 0.24, M.black, STX, H + 1.25, -1.28, scene, 0.03);
    for (const y of [H + 0.78, H + 1.72]) for (const s of [-0.18, 0.18]) screwZ(STX + s, y, -1.155, 1);
    rbox(0.34, 1.05, 0.03, M.dull, STX, H + 1.25, -1.15, scene, 0.006);
    for (const s of [-0.17, 0.17]) cyl(0.034, 1.3, M.steel, STX + s, H + 1.28, -1.0);
    rbox(0.52, 0.07, 0.34, M.alu, STX, H + 1.94, -1.08, scene, 0.012);
    for (const s of [-0.17, 0.17]) screw(STX + s, H + 1.98, -1.0);
    const prcPorts = [H + 0.82, H + 1.6].map(y => { cylX(0.045, 0.05, M.brass, STX - 0.28, y, -1.28, scene, 6); cylX(0.045, 0.1, M.white, STX - 0.35, y, -1.28); cylX(0.05, 0.02, M.collet, STX - 0.41, y, -1.28); return new T.Vector3(STX - 0.4, y, -1.28); });
    [["prcD", H + 0.9], ["prcU", H + 1.55]].forEach(([key, y], i) => {
      rbox(0.08, 0.15, 0.09, M.black, STX + 0.29, y, -1.24, scene, 0.012); led(key, STX + 0.335, y + 0.03, -1.24, scene, 0.024);
      cableBack([[STX + 0.3, y - 0.07, -1.25], [STX + 0.38, y - 0.3, -1.4], [STX + 0.42, 0.7, -1.62], [STX + 0.4 + i * 0.06, 0.08, -1.85]], STX + 0.38 + i * 0.06);
    });
    const carriage = new T.Group(); carriage.userData.live = true; carriage.position.set(STX, H + 1.2, LZ); scene.add(carriage);
    rbox(0.64, 0.07, 0.9, M.alu, 0, 0, -0.25, carriage, 0.012);
    rbox(0.5, 0.24, 0.16, M.alu, 0, 0.02, -0.6, carriage, 0.02);
    for (const s of [-0.17, 0.17]) cyl(0.055, 0.26, M.dull, s, 0.02, -0.6, carriage);
    cyl(0.25, 0.06, M.steel, 0, 0.065, 0, carriage, 48);
    for (let a = 0; a < 6; a++) screw(Math.cos(a * Math.PI / 3) * 0.215, 0.1, Math.sin(a * Math.PI / 3) * 0.215, carriage);
    cyl(0.185, 0.44, M.blue, 0, 0.31, 0, carriage, 48);
    for (let a = 0; a < 18; a++) { const fin = box(0.014, 0.34, 0.03, M.navy, Math.cos(a * Math.PI / 9) * 0.19, 0.3, Math.sin(a * Math.PI / 9) * 0.19, carriage); fin.rotation.y = -a * Math.PI / 9 + Math.PI / 2; }
    cyl(0.19, 0.03, M.steel, 0, 0.54, 0, carriage, 48); lathe([[0, 0.1], [0.11, 0.095], [0.17, 0.06], [0.18, 0]], M.blue, 0, 0.555, 0, carriage);
    rbox(0.14, 0.12, 0.08, M.black, 0, 0.42, -0.21, carriage, 0.012);
    const chuck = new T.Group(); carriage.add(chuck);
    cyl(0.1, 0.05, M.dull, 0, -0.06, 0, chuck); lathe([[0.03, -0.2], [0.06, -0.17], [0.085, -0.08], [0.085, 0]], M.steel, 0, -0.08, 0, chuck);
    for (let a = 0; a < 3; a++) { const key = cylX(0.014, 0.06, M.black, Math.cos(a * 2.1) * 0.08, -0.13, Math.sin(a * 2.1) * 0.08, chuck, 8); key.rotation.y = -a * 2.1; }
    cyl(0.02, 0.22, M.steel, 0, -0.37, 0, chuck, 12);
    for (let i = 0; i < 7; i++) { const turn = ring(0.019, 0.006, M.dull, 0, -0.3 - i * 0.024, 0, chuck); turn.rotation.y = 0.35; }
    cableBack([[STX + 0.1, H + 1.86, -1.44], [STX + 0.16, H + 1.5, -1.62], [STX + 0.1, 1.0, -1.72], [STX + 0.08, 0.1, -1.95]], STX + 0.06, 0.03, M.wBlack);
    label("가공모터", STX + 0.9, H + 1.75, -0.9);
    label("송출실린더", -3.6, Y + 0.72, LZ);

    /* ── 컨베이어 ── */
    const weave = canvasTexture(256, 64, ctx => {
      ctx.fillStyle = "#14664e"; ctx.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 1300; i++) { ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.06)"; ctx.fillRect(rnd() * 256, rnd() * 64, 2, 1); }
      ctx.fillStyle = "rgba(190,235,215,.28)"; ctx.fillRect(0, 0, 5, 64);
    });
    weave.wrapS = weave.wrapT = T.RepeatWrapping; weave.repeat.set(8, 1);
    const mid = B0 + BL / 2;
    box(BL + 0.04, 0.15, 0.6, M.belt, mid, H - 0.083, LZ);
    const top = add(new T.Mesh(new T.PlaneGeometry(BL + 0.04, 0.6), mat(0xffffff, 0, 0.78, { map: weave })), mid, H - 0.004, LZ);
    top.rotation.x = -Math.PI / 2;
    for (const end of [-1, 1]) {
      const ex = mid + end * (BL / 2 + 0.02);
      cylZ(0.0785, 0.6, M.belt, ex, H - 0.083, LZ, scene, 40); cylZ(0.034, 0.9, M.steel, ex, H - 0.083, LZ);
      for (const s of [-1, 1]) { rbox(0.5, 0.25, 0.05, M.alu, ex - end * 0.12, H - 0.14, LZ + s * 0.35, scene, 0.012); cylZ(0.085, 0.03, M.steel, ex, H - 0.083, LZ + s * 0.385, scene, 40); cylZ(0.045, 0.036, M.black, ex, H - 0.083, LZ + s * 0.385); for (const k of [0.16, 0.28]) screwZ(ex - end * k, H - 0.14, LZ + s * 0.382, s); }
    }
    for (const s of [-1, 1]) {
      profile("x", BL - 0.55, 0.15, mid, H - 0.13, LZ + s * 0.36);
      for (const x of [B0 + 1.0, B0 + BL - 1.0]) { rbox(0.44, 0.3, 0.035, M.dull, x, H - 0.25, LZ + s * 0.455, scene, 0.01); for (const k of [-0.13, 0.13]) screwZ(x + k, H - 0.15, LZ + s * 0.478, s); }
    }
    for (const x of [B0 + 1.0, B0 + BL - 1.0]) { box(0.3, 0.1, 0.86, M.alu, x, H - 0.25, LZ); post(x, LZ, H - 0.28, 0.3); }
    const gx = B0 + BL - 0.1;
    rbox(0.42, 0.4, 0.22, M.alu, gx, H - 0.15, LZ - 0.52, scene, 0.03); rbox(0.36, 0.36, 0.16, M.teal, gx, H - 0.15, LZ - 0.7, scene, 0.03);
    cylZ(0.19, 0.44, M.teal, gx, H - 0.15, LZ - 0.99, scene, 48);
    for (let i = 0; i < 7; i++) ring(0.19, 0.01, M.teal, gx, H - 0.15, LZ - 0.84 - i * 0.055, scene, "z");
    cylZ(0.175, 0.05, M.black, gx, H - 0.15, LZ - 1.235, scene, 48); rbox(0.16, 0.1, 0.18, M.black, gx, H + 0.07, LZ - 1.0, scene, 0.015);
    cableBack([[gx, H + 0.1, LZ - 1.09], [gx, H + 0.05, LZ - 1.4], [gx + 0.05, 0.4, LZ - 1.62], [gx + 0.05, 0.06, LZ - 1.75]], gx - 0.05, 0.03, M.wBlack);
    label("컨베이어", B0 + BL * 0.53, H + 0.42, LZ);

    /* ── 센서: 유도형(앞)과 용량형(뒤)이 마주 보고, 포토가 그 위에서 내려다본다 ── */
    const SX = B0 + g.RIG_AT.ind * BL, SYY = H + 0.13;
    function barrel(dir, cap, key) {                     // dir: 벨트를 향하는 방향
      const z = LZ - dir * 0.6;
      cylZ(0.072, 0.38, M.steel, SX, SYY, z, scene, 40);
      for (let i = 0; i < 12; i++) ring(0.072, 0.0055, M.dull, SX, SYY, z - 0.17 + i * 0.031, scene, "z");
      cylZ(0.071, 0.06, cap, SX, SYY, z + dir * 0.215, scene, 40);
      for (const k of [-0.075, 0.03]) cylZ(0.105, 0.035, M.steel, SX, SYY, z + k * dir, scene, 6);
      cylZ(0.055, 0.14, M.black, SX, SYY, z - dir * 0.25); cylZ(0.035, 0.08, M.rubber, SX, SYY, z - dir * 0.35);
      led(key, SX, SYY + 0.058, z - dir * 0.25, scene, 0.026);
      rbox(0.3, 0.42, 0.04, M.alu, SX, H + 0.07, z - dir * 0.022, scene, 0.01); rbox(0.3, 0.04, 0.16, M.alu, SX, H - 0.12, z + dir * 0.05, scene, 0.01);
      for (const k of [-0.1, 0.1]) screw(SX + k, H - 0.09, z + dir * 0.07);
      return z - dir * 0.39;
    }
    const front = barrel(-1, M.green, "ind"), rear = barrel(1, M.black, "cap");
    cableBack([[SX, SYY, front], [SX, SYY - 0.06, front + 0.16], [SX + 0.02, 0.5, front + 0.2], [SX + 0.03, 0.05, front + 0.02], [SX + 0.03, 0.035, LZ]], SX + 0.03, 0.022, M.wBlack);
    cableBack([[SX, SYY, rear], [SX, SYY - 0.08, rear - 0.16], [SX - 0.1, 0.45, rear - 0.3], [SX - 0.12, 0.05, rear - 0.5]], SX - 0.14, 0.022, M.wGray);
    // 포토: 뒤쪽 기둥에서 벨트 위로 뻗은 팔에 수직으로 달린다
    const ax = SX + 0.3;
    rbox(0.08, 0.95, 0.22, M.alu, ax, H + 0.27, LZ - 0.56, scene, 0.01); rbox(0.5, 0.05, 0.26, M.alu, SX + 0.11, H + 0.74, LZ, scene, 0.01); rbox(0.08, 0.05, 0.62, M.alu, ax, H + 0.74, LZ - 0.34, scene, 0.01);
    cyl(0.07, 0.34, M.white, SX, H + 0.7, LZ, scene, 40); cyl(0.071, 0.04, M.black, SX, H + 0.51, LZ, scene, 40);
    for (const y of [H + 0.69, H + 0.79]) cyl(0.105, 0.035, M.steel, SX, y, LZ, scene, 6);
    cyl(0.055, 0.14, M.black, SX, H + 0.94, LZ); cyl(0.035, 0.07, M.rubber, SX, H + 1.04, LZ); led("photo", SX, H + 0.95, LZ + 0.055, scene, 0.026);
    const beam = cyl(0.012, 0.48, mat(0xff2a1a, 0, 0.4, { emissive: 0xff2a1a, emissiveIntensity: 1, transparent: true, opacity: 0.35, depthWrite: false }), SX, H + 0.25, LZ, scene, 8);
    beam.castShadow = false;
    cableBack([[SX, H + 1.07, LZ], [SX, H + 1.24, LZ - 0.06], [SX + 0.12, H + 1.24, LZ - 0.45], [SX + 0.2, H + 0.75, LZ - 0.85], [SX + 0.2, 0.5, LZ - 1.15], [SX + 0.18, 0.05, LZ - 1.5]], SX + 0.16, 0.022, M.wBlack);
    label("포토센서", SX + 0.05, H + 1.48, LZ, 0.9); label("유도형", SX, H - 0.42, LZ + 1.0, 0.9); label("용량형", SX - 0.5, H + 0.42, LZ - 0.95, 0.9);
    label("배출실린더", EJX - 0.1, Y + 0.75, -2.0);

    for (const c of [trf, sup, ej]) c.reeds.forEach((pts, i) => {
      const p = pts[2];
      if (c === ej) cableBack([...pts, [p.x, 0.3, p.z], [p.x, 0.05, p.z - 0.1]], p.x - 0.05 - i * 0.05);
      else if (c === trf) cableLeft([...pts, [p.x, 0.35, p.z + 0.05], [p.x - 0.1, 0.05, p.z + 0.15]], p.z + 0.25 + i * 0.1);
      else cableLeft([...pts, [p.x, 0.35, p.z], [p.x - 0.1, 0.05, 2.55 + i * 0.08]], 2.3 + i * 0.1);
    });

    /* ── 박스 ── */
    function bin(x, z, name) {
      const w = 1.06, h = 0.72, d = 0.98;
      box(w, 0.05, d, M.bin, x, 0.03, z);
      for (const s of [-1, 1]) { rbox(0.05, h, d, M.bin, x + s * w / 2, h / 2, z, scene, 0.01); rbox(w, h, 0.05, M.bin, x, h / 2, z + s * d / 2, scene, 0.01); }
      label(name, x, 0.3, z + d / 2 + 0.1);
    }
    const EJ = [EJX, 0.66], ST = [B0 + BL + 0.78, LZ];
    bin(...EJ, "배출박스"); bin(...ST, "저장박스");

    /* ── 타워램프 ── */
    const TX = 4.95, TZ = -2.0;
    rbox(0.5, 0.05, 0.5, M.white, TX, 0.025, TZ); for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) screw(TX + a, 0.06, TZ + b);
    lathe([[0.2, 0], [0.19, 0.06], [0.12, 0.12], [0.1, 0.2]], M.white, TX, 0.05, TZ); cyl(0.085, 1.4, M.steel, TX, 0.88, TZ);
    const lamps = {}, flares = [];
    [["green", 0x14b84a], ["yellow", 0xffae00], ["red", 0xea1f16]].forEach(([key, color], i) => {
      const m = mat(new T.Color(color).multiplyScalar(0.5), 0, 0.2, { emissive: color, emissiveIntensity: 0 }), y = 1.75 + i * 0.34;
      cyl(0.165, 0.31, m, TX, y, TZ, scene, 48);
      for (let k = -5; k <= 5; k++) ring(0.165, 0.007, m, TX, y + k * 0.027, TZ);
      cyl(0.175, 0.028, M.dull, TX, y - 0.17, TZ, scene, 48);
      lamps[key] = m;
      // 켜지면 빛이 번지고 빛살이 돈다 (전기기능장의 램프와 같은 효과)
      const css = "#" + new T.Color(color).getHexString();
      const flare = paint => { const s = new T.Sprite(new T.SpriteMaterial({ map: canvasTexture(256, 256, paint), depthWrite: false, toneMapped: false })); s.visible = false; s.userData.home = new T.Vector3(TX, y, TZ); scene.add(s); return s; };
      const halo = flare(ctx => { const g2 = ctx.createRadialGradient(128, 128, 30, 128, 128, 126); g2.addColorStop(0, css + "e6"); g2.addColorStop(0.35, css + "8c"); g2.addColorStop(1, css + "00"); ctx.fillStyle = g2; ctx.fillRect(0, 0, 256, 256); });
      const rays = flare(ctx => {
        ctx.lineCap = "round"; ctx.translate(128, 128);
        for (let n = 0; n < 10; n++) { ctx.rotate(Math.PI / 5); for (const [w, c] of [[17, "#ffffffcc"], [11, css]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(116, 0); ctx.stroke(); } }
      });
      flares.push({ key, halo, rays });
    });
    lathe([[0, 0.1], [0.12, 0.09], [0.17, 0.05], [0.175, 0]], M.white, TX, 2.58, TZ);
    cableBack([[TX - 0.2, 0.08, TZ], [TX - 0.45, 0.04, TZ], [TX - 0.75, 0.04, TZ - 0.1]], 4.05, 0.03, M.wGray);

    /* ── 조작함: 앞으로 기울어진 윗면의 스위치를 직접 누를 수 있다 ── */
    const PX = 3.45, PZ = 2.35, TILT = 0.27, hits = [], buttons = {}, lever = new T.Group(); lever.userData.live = true;
    const side = new T.Shape(); side.moveTo(-0.62, 0); side.lineTo(-0.62, 0.3); side.lineTo(0.56, 0.63); side.lineTo(0.62, 0.6); side.lineTo(0.62, 0); side.closePath();
    const shell = add(new T.Mesh(new T.ExtrudeGeometry(side, { depth: 3.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }), M.ivory), PX - 1.65, 0.05, PZ);
    shell.rotation.y = Math.PI / 2;
    rbox(3.75, 0.05, 1.1, M.dull, PX, 0.025, PZ); for (const x of [-1.78, 1.78]) for (const z of [-0.4, 0.4]) screw(PX + x, 0.06, PZ + z);
    const face = new T.Group(); face.position.set(PX, 0.05 + 0.465 + 0.022, PZ + 0.03); face.rotation.x = TILT; scene.add(face);
    const SW = [["sel", -1.28, ""], ["pb1", -0.64, "PB1"], ["pb2", 0, "PB2"], ["pb3", 0.64, "PB3"], ["emg", 1.28, "EMERGENCY"]];
    const sign = canvasTexture(2048, 720, ctx => {
      const k = 2048 / 3.2, px = x => 1024 + x * k;
      ctx.fillStyle = "#eceade"; ctx.fillRect(0, 0, 2048, 720);
      ctx.strokeStyle = "#3d4650"; ctx.lineWidth = 6; ctx.strokeRect(22, 22, 2004, 676);
      ctx.fillStyle = "#14233b"; ctx.fillRect(560, 40, 928, 118);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.font = `bold 88px ${FONT}`; ctx.fillText("생산자동화기능사", 1024, 104);
      ctx.fillStyle = "#000"; ctx.font = `bold 76px ${FONT}`;
      for (const [, x, t] of SW) if (t) ctx.fillText(t, px(x), 216, 360);
      ctx.font = `bold 64px ${FONT}`; ctx.fillText("수동", px(-1.44), 236); ctx.fillText("자동", px(-1.1), 236);
      ctx.font = `bold 72px ${FONT}`; ctx.fillStyle = "#0b1f3a";
      [["테스트", -0.64], ["단속", 0], ["연속", 0.64]].forEach(([t, x]) => ctx.fillText(t, px(x), 650)); ctx.fillStyle = "#8f0000"; ctx.fillText("비상정지", px(1.28), 650);
    });
    const plate = add(new T.Mesh(new T.PlaneGeometry(3.2, 1.125), mat(0xffffff, 0, 0.9, { map: sign, envMapIntensity: 0.55 })), 0, 0.004, 0, face);
    plate.rotation.x = -Math.PI / 2; plate.castShadow = false;
    for (const [key, x] of SW) {
      const z = 0.13;
      if (key === "emg") { cyl(0.27, 0.012, M.yellow, x, 0.012, z, face, 48); }
      cyl(0.19, 0.05, M.steel, x, 0.03, z, face, 48); ring(0.175, 0.016, M.steel, x, 0.055, z, face);
      if (key === "sel") { cyl(0.145, 0.07, M.black, x, 0.08, z, face, 40); lever.position.set(x, 0.14, z); face.add(lever); rbox(0.09, 0.1, 0.25, M.black, 0, 0, 0.01, lever); rbox(0.07, 0.07, 0.2, M.black, 0, 0.01, -0.13, lever); box(0.018, 0.004, 0.2, M.wWhite, 0, 0.051, -0.1, lever); }
      const b = new T.Group(); b.userData.live = true; b.position.set(x, 0, z); face.add(b); if (key !== "sel") buttons[key] = b;
      if (key === "sel") { /* 위에서 만든 레버가 돌아간다 */ }
      else if (key === "emg") { cyl(0.1, 0.12, M.red, 0, 0.1, 0, b); lathe([[0, 0.1], [0.1, 0.097], [0.18, 0.075], [0.205, 0.035], [0.19, 0]], M.red, 0, 0.14, 0, b); }
      else {
        const m = key === "pb2" ? mat(0xb5201b, 0, 0.3, { emissive: 0xff3020, emissiveIntensity: 0 }) : mat(0x16944a, 0, 0.3, { emissive: 0x20ff70, emissiveIntensity: 0 });
        cyl(0.145, 0.09, m, 0, 0.075, 0, b, 48); lathe([[0, 0.016], [0.1, 0.014], [0.145, 0]], m, 0, 0.12, 0, b); b.userData.glow = m;
      }
      const hit = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.3, 16), new T.MeshBasicMaterial()); hit.position.set(x, 0.12, z); hit.visible = false; hit.userData = { key: key === "sel" ? "man" : key, live: true }; face.add(hit); hits.push(hit);
    }
    cableBack([[PX + 1.3, 0.25, PZ - 0.63], [PX + 1.5, 0.15, PZ - 0.8], [PX + 1.85, 0.05, PZ - 1.1], [5.36, 0.05, 0.6], [5.38, 0.05, -1.4], [5.2, 0.05, -2.35], [4.5, 0.05, -2.35]], 4.02, 0.035, M.wGray);

    /* ── 솔레노이드 밸브와 공압 호스 ── */
    const VX = -3.85, VZ = 1.72, ports = [];
    rbox(1.35, 0.05, 0.95, M.alu, VX, 0.025, VZ); for (const a of [-0.6, 0.6]) for (const b of [-0.4, 0.4]) screw(VX + a, 0.06, VZ + b);
    rbox(1.12, 0.26, 0.46, M.dull, VX, 0.18, VZ, scene, 0.02);
    for (const s of [-1, 1]) { rbox(0.07, 0.34, 0.5, M.alu, VX + s * 0.56, 0.22, VZ, scene, 0.015); lathe([[0.02, 0.15], [0.05, 0.14], [0.05, 0]], M.brass, VX + s * 0.35, 0.12, VZ + 0.24).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 5; i++) {
      const x = VX - 0.4 + i * 0.2;
      rbox(0.18, 0.2, 0.44, M.white, x, 0.41, VZ - 0.02, scene, 0.015); rbox(0.165, 0.17, 0.2, M.black, x, 0.4, VZ + 0.3, scene, 0.015);
      box(0.1, 0.012, 0.06, M.blue, x, 0.515, VZ + 0.16); led("valve" + i, x, 0.49, VZ + 0.33, scene, 0.022);
      ports.push([fitting(x, 0.53, VZ - 0.16), fitting(x, 0.53, VZ + 0.02)]);
      cableLeft([[x, 0.4, VZ + 0.4], [x, 0.3, VZ + 0.52], [x - 0.05, 0.05, VZ + 0.62], [x - 0.3, 0.04, VZ + 0.66 + i * 0.03]], VZ + 0.45 + i * 0.05, 0.016, i % 2 ? M.wBlack : M.wRed);
    }
    arc(ports[4][0], sup.ports[1], 0.85); arc(ports[4][1], sup.ports[0], 0.75);
    arc(ports[2][0], trf.ports[0], 0.8); arc(ports[3][0], trf.ports[1], 0.9);
    // 가공·배출 실린더의 호스는 덕트를 지나간다
    let hoses = 0;
    function hoseDuct(from, x, tail) {
      const s = { o: (hoses % 2 ? 0.06 : -0.06), h: 0.34 }, z = VZ - 0.72 - hoses++ * 0.15;
      const list = [from, from.clone().add(new T.Vector3(0, 0.28, 0)), [-4.6, 0.85, z + 0.35], [DX + 0.4, 0.42, z + 0.03], [DX + 0.21, 0.3, z], [DX + s.o, 0.33, z - 0.3]];
      for (let k = z - 0.9; k > -2.3; k -= 0.7) list.push([DX + s.o, s.h, k]);
      list.push([DX + 0.12, s.h, -2.55], [-4.85, s.h, DZ + s.o]);
      for (let k = -4.2; k < x - 0.5; k += 0.8) list.push([k, s.h, DZ + s.o]);
      list.push([x - 0.22, 0.33, DZ + s.o], [x, 0.29, DZ + 0.21], [x + 0.04, 0.48, DZ + 0.42], ...tail);
      pipe(list, 0.026, M.hose);
    }
    prcPorts.forEach((p, i) => hoseDuct(ports[i][0], STX - 0.78 + i * 0.15, [[STX - 0.75, p.y - 0.15, -1.75], [p.x - 0.22, p.y, -1.32], p]));
    ej.ports.forEach((p, i) => hoseDuct(ports[i][1], EJX - 0.66 + i * 0.15, [[EJX - 0.4, p.y + 0.22, p.z - 0.28], [EJX - 0.12, p.y + 0.34, p.z - 0.05], p.clone().add(new T.Vector3(0, 0.14, 0)), p]));

    /* ── 공압 조정 유닛 ── */
    const AX = -4.25, AZ = -1.85, FY = 2.2, FZ = AZ + 0.36;
    post(AX, AZ, 2.75, 0.3); rbox(0.34, 0.05, 0.34, M.black, AX, 2.775, AZ);
    rbox(0.8, 0.5, 0.04, M.dull, AX, FY, AZ + 0.17, scene, 0.01);
    for (const s of [-1, 1]) {
      const x = AX + s * 0.23;
      rbox(0.4, 0.34, 0.32, M.ivory, x, FY, FZ, scene, 0.035);
      cyl(0.15, 0.07, M.black, x, FY - 0.2, FZ, scene, 40);
      lathe([[0, -0.44], [0.05, -0.43], [0.11, -0.38], [0.13, -0.3], [0.13, 0]], M.bowl, x, FY - 0.23, FZ).castShadow = false;       // 투명 볼
      for (let a = 0; a < 6; a++) box(0.022, 0.3, 0.014, M.dull, x + Math.cos(a * Math.PI / 3) * 0.14, FY - 0.38, FZ + Math.sin(a * Math.PI / 3) * 0.14).rotation.y = -a * Math.PI / 3 + Math.PI / 2;
      cyl(0.03, 0.07, M.brass, x, FY - 0.7, FZ, scene, 16);
    }
    cyl(0.06, 0.2, M.wWhite, AX - 0.23, FY - 0.36, FZ); cyl(0.118, 0.12, mat(0xd9a521, 0, 0.1, { transparent: true, opacity: 0.6 }), AX + 0.23, FY - 0.55, FZ);
    // 압력 조절 손잡이(널링)와 윤활기 점적창
    cyl(0.13, 0.08, M.black, AX - 0.23, FY + 0.21, FZ, scene, 40); ring(0.148, 0.012, M.yellow, AX - 0.23, FY + 0.25, FZ);
    const dialKnob = new T.Group(); dialKnob.userData.live = true; dialKnob.position.set(AX - 0.23, FY + 0.37, FZ); scene.add(dialKnob);
    cyl(0.15, 0.24, M.black, 0, 0, 0, dialKnob, 40); lathe([[0, 0.05], [0.09, 0.045], [0.14, 0]], M.black, 0, 0.12, 0, dialKnob);
    for (let a = 0; a < 24; a++) box(0.014, 0.2, 0.014, M.rubber, Math.cos(a * Math.PI / 12) * 0.152, 0, Math.sin(a * Math.PI / 12) * 0.152, dialKnob);
    box(0.03, 0.2, 0.012, M.yellow, 0, 0, 0.156, dialKnob); box(0.025, 0.006, 0.1, M.yellow, 0, 0.165, 0.06, dialKnob);
    const valve = new T.Group(); valve.userData.live = true; valve.position.set(AX - 0.58, FY + 0.14, FZ); scene.add(valve);
    rbox(0.3, 0.035, 0.08, M.red, -0.1, 0, 0, valve, 0.012); cyl(0.03, 0.05, M.steel, 0, 0.01, 0, valve, 6);
    for (const [key, x, y, w, h] of [["reg", AX - 0.23, FY + 0.38, 0.4, 0.36], ["valve", AX - 0.66, FY + 0.12, 0.36, 0.2]]) { const hit = new T.Mesh(new T.BoxGeometry(w, h, 0.4), new T.MeshBasicMaterial()); hit.position.set(x, y, FZ); hit.visible = false; hit.userData = { key, live: true }; scene.add(hit); hits.push(hit); }
    cyl(0.1, 0.06, M.brass, AX + 0.23, FY + 0.2, FZ, scene, 6); lathe([[0, 0.16], [0.05, 0.15], [0.08, 0.1], [0.085, 0]], M.bowl, AX + 0.23, FY + 0.23, FZ);
    // 들어오는 쪽: 차단 밸브, 나가는 쪽: 피팅
    cylX(0.07, 0.1, M.brass, AX - 0.48, FY, FZ, scene, 6); cylX(0.05, 0.14, M.brass, AX - 0.58, FY, FZ); cyl(0.03, 0.1, M.brass, AX - 0.58, FY + 0.08, FZ);
    cylX(0.07, 0.08, M.brass, AX + 0.47, FY, FZ, scene, 6); cylX(0.05, 0.12, M.white, AX + 0.56, FY, FZ); cylX(0.054, 0.022, M.collet, AX + 0.63, FY, FZ);
    pipe([[AX + 0.6, FY, FZ], [AX + 0.86, FY - 0.03, FZ + 0.04], [AX + 1.02, FY - 0.4, FZ + 0.12], [AX + 0.98, 1.3, FZ + 0.35], [AX + 0.9, 0.55, 0.35], [VX + 0.95, 0.2, VZ - 0.75], [VX + 0.9, 0.2, VZ - 0.1], [VX + 0.6, 0.2, VZ]], 0.034, M.hose);
    pipe([[AX - 0.63, FY, FZ], [AX - 0.9, FY - 0.05, FZ], [-5.5, FY - 0.6, FZ - 0.15], [-5.62, 0.9, -2.5], [-5.64, 0.3, -3.05], [-5.64, -0.5, -3.5], [-5.7, -1.7, -4.1], [-5.85, -2.35, -5.0], [-5.75, -2.3, CZ + 0.15], [CX - 1.72, CY + 1.42, CZ + 0.28], [CX - 1.5, CY + 1.42, CZ + 0.28]], 0.034, M.hose);

    /* ── 콤프레셔: 작업대 뒤쪽 바닥. 탱크 압력이 떨어지면 돌아서 채운다 ── */
    const air = new T.Group(); air.position.set(CX, CY, CZ); scene.add(air);
    cylX(0.62, 2.1, M.teal, 0, 1.1, 0, air, 64);
    for (const s of [-1, 1]) { const cap = add(new T.Mesh(new T.SphereGeometry(0.62, 48, 24), M.teal), s * 1.05, 1.1, 0, air); cap.scale.x = 0.42; ring(0.622, 0.012, M.teal, s * 1.04, 1.1, 0, air, "x"); }
    for (const z of [-0.5, 0.5]) { cylZ(0.3, 0.14, M.rubber, 0.8, 0.3, z * 1.15, air, 40); cylZ(0.17, 0.15, M.dull, 0.8, 0.3, z * 1.15, air); rbox(0.1, 0.5, 0.06, M.black, -0.8, 0.3, z * 0.8, air, 0.01); cyl(0.09, 0.08, M.rubber, -0.8, 0.04, z * 0.8, air); rbox(0.12, 0.4, 0.06, M.black, 0.8, 0.48, z * 0.8, air, 0.01); }
    cylZ(0.04, 1.2, M.steel, 0.8, 0.3, 0, air);
    rbox(1.9, 0.06, 0.74, M.black, 0, 1.76, 0, air, 0.01); for (const s of [-0.75, 0.75]) rbox(0.08, 0.2, 0.6, M.black, s, 1.66, 0, air, 0.01);
    // 모터
    cylX(0.27, 0.72, M.navy, -0.5, 2.1, -0.06, air, 48); for (let a = 0; a < 20; a++) { const t = a * Math.PI / 10, fin = box(0.62, 0.014, 0.05, M.navy, -0.5, 2.1 + Math.sin(t) * 0.28, -0.06 + Math.cos(t) * 0.28, air); fin.rotation.x = -t; }
    rbox(0.5, 0.08, 0.46, M.black, -0.5, 1.83, -0.06, air, 0.01); rbox(0.26, 0.16, 0.2, M.black, -0.5, 2.44, -0.06, air, 0.02); cylX(0.25, 0.08, M.black, -0.9, 2.1, -0.06, air, 40);
    // 압축기 몸통과 방열핀
    rbox(0.56, 0.44, 0.5, M.dull, 0.5, 2.0, -0.06, air, 0.05); cyl(0.19, 0.5, M.dull, 0.5, 2.42, -0.06, air);
    for (let i = 0; i < 8; i++) cyl(0.27, 0.018, M.alu, 0.5, 2.28 + i * 0.05, -0.06, air, 40);
    rbox(0.5, 0.12, 0.44, M.dull, 0.5, 2.72, -0.06, air, 0.03); for (const a of [-0.17, 0.17]) for (const b of [-0.14, 0.14]) screw(0.5 + a, 2.79, -0.06 + b, air);
    cylX(0.13, 0.16, M.black, 0.84, 2.7, -0.06, air); cylX(0.14, 0.03, M.dull, 0.93, 2.7, -0.06, air);
    pipe([[CX + 0.5, CY + 2.72, CZ - 0.3], [CX + 0.5, CY + 2.7, CZ - 0.48], [CX + 0.35, CY + 2.3, CZ - 0.56], [CX + 0.1, CY + 1.95, CZ - 0.5], [CX + 0.05, CY + 1.6, CZ - 0.36]], 0.035, M.brass);
    // 풀리와 벨트: 압축기 쪽 큰 바퀴가 돈다
    const wheels = [[0.5, 2.05, 0.36], [-0.5, 2.1, 0.13]].map(([x, y, r]) => {
      const w = new T.Group(); w.userData.live = true; w.position.set(x, y, 0.36); air.add(w);
      ring(r, 0.035, M.black, 0, 0, 0, w, "z"); cylZ(0.07, 0.1, M.steel, 0, 0, 0, w);
      for (let a = 0; a < 5; a++) { const t = a * Math.PI * 0.4, spoke = box(r, 0.05, 0.03, M.dull, Math.cos(t) * r / 2, Math.sin(t) * r / 2, 0, w); spoke.rotation.z = t; }
      cylZ(0.035, 0.3, M.steel, x, y, 0.22, air); return [w, r];
    });
    pipe([[CX - 0.53, CY + 2.255, CZ + 0.36], [CX + 0.47, CY + 2.445, CZ + 0.36]], 0.022, M.rubber); pipe([[CX - 0.51, CY + 1.945, CZ + 0.36], [CX + 0.44, CY + 1.66, CZ + 0.36]], 0.022, M.rubber);
    // 압력 스위치, 탱크 압력계, 안전밸브, 토출 밸브, 배수 밸브, 손잡이
    rbox(0.22, 0.26, 0.18, M.black, -1.08, 1.95, 0.14, air, 0.02); cyl(0.03, 0.2, M.brass, -1.08, 1.78, 0.14, air); cyl(0.04, 0.05, M.red, -1.08, 2.1, 0.14, air);
    cyl(0.03, 0.12, M.brass, 1.02, 1.78, 0.1, air); cyl(0.05, 0.12, M.brass, 1.02, 1.88, 0.1, air, 6); ring(0.04, 0.008, M.steel, 1.02, 1.98, 0.1, air, "z");
    cylX(0.045, 0.3, M.brass, -1.32, 1.42, 0.28, air); cylX(0.07, 0.1, M.brass, -1.38, 1.42, 0.28, air, 6); rbox(0.22, 0.025, 0.06, M.red, -1.34, 1.53, 0.28, air, 0.008); cyl(0.022, 0.1, M.brass, -1.38, 1.48, 0.28, air);
    cyl(0.03, 0.12, M.brass, 0, 0.44, 0, air); cylX(0.02, 0.14, M.brass, 0, 0.4, 0, air);
    pipe([[CX + 1.15, CY + 1.45, CZ - 0.3], [CX + 1.7, CY + 1.75, CZ - 0.3], [CX + 1.75, CY + 1.78, CZ], [CX + 1.7, CY + 1.75, CZ + 0.3], [CX + 1.15, CY + 1.45, CZ + 0.3]], 0.035, M.black);
    pipe([[CX - 1.08, CY + 1.95, CZ + 0.05], [CX - 1.1, CY + 1.9, CZ - 0.5], [CX - 1.2, CY + 0.4, CZ - 0.85], [CX - 0.6, CY + 0.03, CZ - 1.2], [CX + 1.5, CY + 0.03, CZ - 1.6], [CX + 4, CY + 0.03, CZ - 1.3]], 0.03, M.wBlack);
    const brand = canvasTexture(1024, 256, ctx => {
      ctx.fillStyle = "#f4f4ee"; ctx.fillRect(0, 0, 1024, 256); ctx.fillStyle = "#c81e1e"; ctx.fillRect(0, 214, 1024, 42);
      ctx.fillStyle = "#0b1f3a"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `bold 128px ${FONT}`; ctx.fillText("꾹일렉트로닉스", 512, 112, 960);
    });
    const brandMat = mat(0xffffff, 0, 0.6, { map: brand });
    for (const turn of [0, Math.PI]) {               // 앞뒤 어느 쪽에서 봐도 보이게
      const side = new T.Group(); side.position.y = 1.1; side.rotation.y = turn; air.add(side);
      const sign = add(new T.Mesh(new T.PlaneGeometry(1.5, 0.375), brandMat), 0, Math.sin(0.35) * 0.648, Math.cos(0.35) * 0.648, side); sign.rotation.x = -0.35; sign.castShadow = false;
    }
    label("콤프레셔", CX + 0.1, CY + 3.25, CZ);

    /* ── 장비 명판 ── */
    const tag = new T.Group(); tag.position.set(0.42, 0.3, 2.5); tag.rotation.x = -0.75; scene.add(tag);
    rbox(1.9, 0.82, 0.04, M.steel, 0, 0, 0, tag, 0.012); for (const s of [-0.7, 0.7]) { rbox(0.06, 0.5, 0.05, M.dull, 0.42 + s, 0.16, 2.28, scene, 0.008); rbox(0.3, 0.03, 0.3, M.dull, 0.42 + s, 0.015, 2.34, scene, 0.008); }
    const tagFace = add(new T.Mesh(new T.PlaneGeometry(1.84, 0.76), mat(0xffffff, 0.1, 0.7, { envMapIntensity: 0.6, map: canvasTexture(1472, 608, ctx => {
      ctx.fillStyle = "#10233f"; ctx.fillRect(0, 0, 1472, 608); ctx.strokeStyle = "#d9dee5"; ctx.lineWidth = 8; ctx.strokeRect(26, 26, 1420, 556);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#facc15"; ctx.font = `bold 158px ${FONT}`; ctx.fillText("꾹일렉트로닉스", 736, 150, 1340);
      ctx.fillStyle = "#fff"; ctx.fillRect(70, 252, 1332, 5); ctx.font = `bold 92px ${FONT}`; ctx.fillText("생산자동화 PLC 실습장치", 736, 336, 1340);
      ctx.fillStyle = "#cbd5e1"; ctx.font = `bold 68px ${FONT}`; ctx.fillText("제어전원 DC 24V · 사용압력 0.5 MPa", 736, 480, 1340);
    }) })), 0, 0, 0.022, tag); tagFace.castShadow = false;
    for (const a of [-0.9, 0.9]) for (const b of [-0.36, 0.36]) cylZ(0.022, 0.02, M.steel, a, b, 0.024, tag, 16);

    // 압력계: 눈금판·바늘·유리. 실린더가 움직이면 바늘이 살짝 떨어졌다가 돌아온다
    const GX = AX - 0.23, GY = FY + 0.02, GZ = FZ + 0.27, GR = 0.235, START = 1.25 * Math.PI, SWEEP = 1.5 * Math.PI;      // 0~1.0 MPa
    cylZ(0.05, 0.14, M.brass, GX, GY, FZ + 0.2, scene, 6);
    cylZ(GR + 0.02, 0.1, M.black, GX, GY, GZ, scene, 64); ring(GR + 0.008, 0.024, M.steel, GX, GY, GZ + 0.055, scene, "z");
    const dial = add(new T.Mesh(new T.CircleGeometry(GR, 64), mat(0xffffff, 0, 0.5, { map: canvasTexture(1024, 1024, ctx => {
      const at = (v, r) => { const a = START - v * SWEEP; return [512 + Math.cos(a) * r, 512 - Math.sin(a) * r]; };
      ctx.fillStyle = "#fbfbf7"; ctx.fillRect(0, 0, 1024, 1024);
      const band = (from, to, color) => { ctx.strokeStyle = color; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(512, 512, 436, -(START - from * SWEEP), -(START - to * SWEEP)); ctx.stroke(); };
      band(0.4, 0.6, "#22a45a"); band(0.8, 1, "#d4281f");
      for (let i = 0; i <= 50; i++) {
        const v = i / 50, big = i % 10 === 0, half = i % 5 === 0;
        ctx.strokeStyle = "#111"; ctx.lineWidth = big ? 13 : half ? 9 : 5; ctx.beginPath(); ctx.moveTo(...at(v, 454)); ctx.lineTo(...at(v, big ? 376 : half ? 394 : 410)); ctx.stroke();
      }
      ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 84px Arial, sans-serif";
      for (let i = 0; i <= 5; i++) ctx.fillText(i ? (i / 5).toFixed(1) : "0", ...at(i / 5, 306));
      ctx.font = "bold 82px Arial, sans-serif"; ctx.fillText("MPa", 512, 716); ctx.font = `bold 58px ${FONT}`; ctx.fillStyle = "#475569"; ctx.fillText("공기압력계", 512, 836);
    }) })), GX, GY, GZ + 0.052);
    dial.castShadow = false;
    const needle = new T.Group(); needle.userData.live = true; needle.position.set(GX, GY, GZ + 0.064); scene.add(needle);
    const tip = new T.Shape(); tip.moveTo(-0.045, -0.008); tip.lineTo(0.17, -0.0025); tip.lineTo(0.182, 0); tip.lineTo(0.17, 0.0025); tip.lineTo(-0.045, 0.008); tip.closePath();
    const hand = new T.Mesh(new T.ShapeGeometry(tip), mat(0xc81e1e, 0, 0.4, { side: T.DoubleSide })); needle.add(hand); cylZ(0.02, 0.014, M.black, 0, 0, 0.004, needle, 24);
    const lens = add(new T.Mesh(new T.CircleGeometry(GR, 64), mat(0xffffff, 0, 0.02, { transparent: true, opacity: 0.1, depthWrite: false })), GX, GY, GZ + 0.08);
    lens.castShadow = lens.receiveShadow = false;
    label("공압 조정 유닛", AX + 0.2, FY + 0.95, FZ);
    label("솔레노이드 밸브", VX - 0.05, 0.02, VZ + 0.85);

    /* ── 움직이지 않는 도형을 재질별로 하나씩 합쳐 그리기 부담을 줄인다 ── */
    (function merge() {
      scene.updateMatrixWorld(true);
      const groups = new Map(), old = [];
      (function walk(o) {
        if (o.userData.live || o === labels) return;
        if (o.isMesh) { const k = o.material.uuid + o.castShadow; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); old.push(o); }
        o.children.forEach(walk);
      })(scene);
      for (const list of groups.values()) {
        const geos = list.map(o => { const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); return geo; });
        const out = new T.BufferGeometry();
        for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
          const data = new Float32Array(geos.reduce((n, x) => n + x.attributes[name].array.length, 0));
          let at = 0; for (const x of geos) { data.set(x.attributes[name].array, at); at += x.attributes[name].array.length; }
          out.setAttribute(name, new T.BufferAttribute(data, size));
        }
        const mesh = new T.Mesh(out, list[0].material); mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; mesh.renderOrder = list[0].material.transparent ? 2 : 0;
        scene.add(mesh); geos.forEach(x => x.dispose());
      }
      old.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
    })();

    /* ── 공작물 ── */
    const pool = [], pieceGeo = new T.LatheGeometry([[0, -PH / 2], [PR - 0.015, -PH / 2], [PR, -PH / 2 + 0.015], [PR, PH / 2 - 0.015], [PR - 0.015, PH / 2], [0, PH / 2]].map(p => new T.Vector2(...p)), 48);
    let used = 0;
    function piece(p, x, y, z, tilt = 0) {
      if (used === pool.length) {
        const group = new T.Group(); scene.add(group);
        pool.push({ group, body: add(new T.Mesh(pieceGeo, M.metal), 0, 0, 0, group), hole: cyl(0.045, 0.006, M.black, 0, PH / 2 + 0.002, 0, group, 24) });
      }
      const it = pool[used++];
      it.group.visible = true; it.group.position.set(x, y, z); it.group.rotation.set(tilt, 0, 0);
      it.body.material = p.metal ? M.metal : M.plastic; it.hole.visible = !!p.drilled;
    }

    /* ── 시점과 조작 ── */
    const VIEWS = { home: { yaw: -0.06, pitch: 0.68, dist: 13.3, at: [0.05, 0.3, 0.15] }, front: { yaw: 0, pitch: 0.24, dist: 15, at: [0, 0.3, 0.1] }, top: { yaw: 0, pitch: 1.5, dist: 15.5, at: [0, 0, 0.15] },
      left: { yaw: -0.95, pitch: 0.5, dist: 14.5, at: [0, 0.2, 0.1] }, back: { yaw: 2.6, pitch: 0.6, dist: 15, at: [0, 0.1, 0.1] },
      sensor: { yaw: 0.35, pitch: 0.42, dist: 5.2, at: [SX + 0.1, H + 0.2, LZ] }, comp: { yaw: 3.75, pitch: 0.3, dist: 7.4, at: [CX - 0.3, CY + 1.4, CZ + 0.3] }, gauge: { yaw: 0.05, pitch: 0.2, dist: 3.2, at: [AX - 0.1, FY + 0.06, FZ] }, panel: { yaw: 0, pitch: 0.9, dist: 6.2, at: [PX, 0.3, PZ] } };
    const view = JSON.parse(JSON.stringify(VIEWS.home));
    function look() {
      view.pitch = Math.max(0.04, Math.min(1.5, view.pitch));
      view.dist = Math.max(1.6, Math.min(28, view.dist));
      const d = view.dist * Math.max(1, 1.6 / camera.aspect), [ax, ay, az] = view.at;      // 좁은 화면에서도 작업대가 다 보이게
      camera.position.set(ax + Math.sin(view.yaw) * Math.cos(view.pitch) * d, ay + Math.sin(view.pitch) * d, az + Math.cos(view.yaw) * Math.cos(view.pitch) * d);
      camera.lookAt(ax, ay, az);
    }
    const el = renderer.domElement, touches = new Map(), ray = new T.Raycaster();
    let pinch = 0, pressing = null, tap = null, turning = null, setting = 0.5;
    function switchAt(e) {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
      const hit = ray.intersectObjects([...hits, ...ductHits])[0];
      return hit ? hit.object.userData.key : null;
    }
    const release = () => { if (pressing) { onSwitch?.(pressing, false); pressing = null; } };
    el.addEventListener("pointerdown", e => {
      el.setPointerCapture(e.pointerId);
      const key = touches.size || e.button || e.ctrlKey || e.shiftKey ? null : switchAt(e);
      // 덕트는 끌지 않고 눌렀다 뗄 때만 뚜껑을 여닫는다
      tap = key === "lid" ? [e.clientX, e.clientY] : null;
      if (key === "reg") { release(); turning = [e.clientX, setting]; return; }         // 손잡이를 잡고 좌우로 끌면 압력이 바뀐다
      if (key && !tap) { release(); pressing = key; onSwitch?.(key, true); return; }
      touches.set(e.pointerId, e); pinch = 0;
    });
    el.addEventListener("pointermove", e => {
      if (turning) { onSwitch?.("reg", turning[1] + (e.clientX - turning[0]) * 0.003); return; }
      const prev = touches.get(e.pointerId);
      if (!prev) { if (e.pointerType === "mouse" && !pressing) { const k = switchAt(e); el.style.cursor = k === "reg" ? "ew-resize" : k ? "pointer" : "grab"; } return; }
      touches.set(e.pointerId, e);
      const mx = e.clientX - prev.clientX, my = e.clientY - prev.clientY;
      if (touches.size > 1) {
        const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (pinch) view.dist *= pinch / d;
        pinch = d;
      } else if (e.ctrlKey || e.shiftKey || e.buttons & 2) {        // Ctrl(또는 오른쪽 버튼)로 끌면 화면이 상하좌우로 따라온다
        const k = view.dist * Math.max(1, 1.6 / camera.aspect) * 0.611 / ch, sy = Math.sin(view.yaw), cy = Math.cos(view.yaw), up = my * k, side = mx * k;
        view.at[0] += -cy * side - sy * Math.sin(view.pitch) * up; view.at[1] += Math.cos(view.pitch) * up; view.at[2] += sy * side - cy * Math.sin(view.pitch) * up;
        [[-8, 8], [-4, 4], [-9, 6]].forEach(([a, b], i) => { view.at[i] = Math.max(a, Math.min(b, view.at[i])); });
      } else { view.yaw -= mx * 0.008; view.pitch += my * 0.008; }
      look();
    });
    for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, e => {
      touches.delete(e.pointerId); pinch = 0; turning = null; release();
      if (tap && type === "pointerup" && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 6) onSwitch?.("lid", true);
      tap = null;
    });
    el.addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("wheel", e => { e.preventDefault(); if (switchAt(e) === "reg") return onSwitch?.("reg", setting + (e.deltaY > 0 ? -0.01 : 0.01)); view.dist *= e.deltaY > 0 ? 1.08 : 0.92; look(); }, { passive: false });

    let cw = 0, ch = 0;
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h || (w === cw && h === ch)) return;
      cw = w; ch = h;
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      look();
    }

    const mix = (a, b, k) => a + (b - a) * k;
    let lastTime = 0, before = null, pressure = 0.5, swing = 0, lift = 0, tank = 0.72, filling = false, lidOn = true, lidK = 0, lidAt = 0;
    function draw(rig, s, held = {}) {
      resize();
      const c = rig.cyl, o = rig.out, dt = Math.min(200, Math.max(0, rig.time - lastTime));
      if (rig.time < lastTime) before = null;
      lastTime = rig.time;
      sup.move(c.sup); trf.move(c.trf); ej.move(c.ej);
      const on = { ...s, valve0: o.prcA, valve1: o.ejA, valve2: o.trfA, valve3: o.trfA, valve4: o.supA };
      for (const k in leds) for (const m of leds[k]) m.emissiveIntensity = on[k] ? 2.4 : 0;
      for (const k in lamps) lamps[k].emissiveIntensity = o[k] ? 1.5 : 0;
      const clock = performance.now(), beat = Math.sin(clock / 1100 * Math.PI * 2);
      for (const f of flares) {
        for (const s of [f.halo, f.rays]) { s.visible = !!o[f.key]; s.position.copy(camera.position).sub(s.userData.home).setLength(0.24).add(s.userData.home); }       // 램프 앞쪽에 둔다
        f.halo.scale.setScalar(0.82 * (1 + beat * 0.14)); f.halo.material.opacity = 0.82 + beat * 0.18;
        f.rays.scale.setScalar(1.05); f.rays.material.rotation = -clock / 6000 * Math.PI * 2;
      }
      for (const k in buttons) { const b = buttons[k]; b.position.y = held[k] ? (k === "emg" ? -0.045 : -0.04) : 0; if (b.userData.glow) b.userData.glow.emissiveIntensity = held[k] ? 0.8 : 0; }
      carriage.position.y = H + 1.2 - c.prc * 0.5;                    // 끝까지 내려오면 드릴 끝이 공작물에 닿는다
      if (o.motor) chuck.rotation.y += dt / 40;
      if (o.conv) weave.offset.x -= dt / rig.beltTime * 8 * BL / (BL + 0.04);

      // 압력계 바늘: 움직이는 실린더 수만큼 압력이 잠깐 떨어진다
      const flow = before ? ["sup", "prc", "trf", "ej"].filter(k => Math.abs(before[k] - c[k]) > 1e-4).length : 0;
      before = { ...c };
      const goal = Math.max(0, rig.line - (rig.line > 0.1 ? flow * 0.035 : 0));
      setting = rig.pressure; dialKnob.rotation.y = -(setting - 0.5) * 9; valve.rotation.y = rig.air ? 0 : Math.PI / 2;
      for (let t = dt; t > 0; t -= 10) { swing += (goal - pressure) * 0.02 - swing * 0.16; pressure += swing; }
      needle.rotation.z = START - pressure * SWEEP;

      // 콤프레셔: 공기를 쓴 만큼 탱크 압력이 내려가고, 0.6 아래에서 돌기 시작해 0.72에서 멈춘다
      tank -= flow * dt / 60000;
      if (tank < 0.6) filling = true; else if (tank >= 0.72) filling = false;
      if (filling) { tank += dt / 50000; for (const [w, r] of wheels) w.rotation.z -= dt * 0.0025 / r; }

      lever.rotation.y = held.man ? 0.6 : -0.6;
      const real = performance.now(), lidStep = Math.min(50, real - lidAt) / 450; lidAt = real;
      lidK = Math.max(0, Math.min(1, lidK + (lidOn ? -lidStep : lidStep)));
      lidMat.opacity = 1 - lidK * lidK;
      for (const l of lids) { l.visible = lidK < 1; l.position.y = lidK * 0.9; }

      used = 0;
      const y = H + PH / 2;
      // 밀대가 나가 있는 동안 위에 쌓인 공작물은 밀대·로드 위에 얹혀 있다가, 돌아오면 내려온다
      const rest = c.sup < 0.05 ? 0 : c.sup < 0.45 ? 0.25 : 0.18;
      lift = rest >= lift ? rest : Math.max(rest, lift - dt / 900);
      rig.mag.forEach((p, i) => piece(p, STX, y + lift + i * (PH + 0.004), MGZ));
      if (rig.supPiece) piece(rig.supPiece, STX, y, Math.max(LZ, Math.min(MGZ, 1.0 - 1.18 * c.sup - PR)));
      if (rig.station) piece(rig.station, STX, y, LZ);
      if (rig.trfPiece) piece(rig.trfPiece, Math.min(B0, Math.max(STX, -2.25 + 0.48 * c.trf + PR)), y, LZ);
      const side = p => LZ + (p.push || 0) * EJS;
      for (const p of rig.belt) piece(p, B0 + p.x * BL, y, side(p));
      for (const [list, [bx, bz]] of [[rig.ejected, EJ], [rig.stored, ST]]) list.slice(-8).forEach((p, i) => {
        const tx = bx - 0.23 + (i % 2) * 0.46, ty = 0.17 + Math.floor(i / 4) * PH, tz = bz - 0.22 + (Math.floor(i / 2) % 2) * 0.44, k = Math.min(1, (rig.time - p.at) / 420);
        piece(p, mix(B0 + p.x * BL, tx, k), mix(y, ty, k * k), mix(side(p), tz, k), list === rig.ejected ? Math.sin(k * Math.PI) * 0.9 : 0);
      });
      for (let i = used; i < pool.length; i++) pool[i].group.visible = false;
      renderer.render(scene, camera);
    }

    return {
      draw,
      view(name) { Object.assign(view, JSON.parse(JSON.stringify(VIEWS[name] || VIEWS.home))); look(); },
      zoom(f) { view.dist *= f; look(); },
      labels(on) { labels.visible = on; },
      lid(on) { lidOn = on; },
      info: () => renderer.info.render,
      // 검사용: 스위치가 화면의 어디에 있는지
      switchPoint(key) { look(); camera.updateMatrixWorld(); const r = el.getBoundingClientRect(), v = hits.find(h => h.userData.key === key).getWorldPosition(new T.Vector3()).project(camera); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
    };
  }
  g.createView3d = createView3d;
})(globalThis);
