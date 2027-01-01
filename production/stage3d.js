/* 3D 화면의 공통 부분: 장면, 조명, 재질, 기본 도형, 이름표, 램프 빛. 설비(view3d.js)와 실습판(board3d.js)이 함께 쓴다 */
(function (g) {
  const FONT = "ElectricalSafety, 'Malgun Gothic', sans-serif";

  function createStage3d(host) {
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
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 11, bottom: -8, near: 2, far: 30 });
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

    // 켜지면 빛이 번지고 빛살이 돈다 (전기기능장의 램프와 같은 효과). size: 램프 크기 배율
    function lampFlare(color, home, size = 1) {
    const css = "#" + new T.Color(color).getHexString();
    const flare = paint => { const s = new T.Sprite(new T.SpriteMaterial({ map: canvasTexture(256, 256, paint), depthWrite: false, toneMapped: false })); s.visible = false; scene.add(s); return s; };
    const halo = flare(ctx => { const g2 = ctx.createRadialGradient(128, 128, 30, 128, 128, 126); g2.addColorStop(0, css + "e6"); g2.addColorStop(0.35, css + "8c"); g2.addColorStop(1, css + "00"); ctx.fillStyle = g2; ctx.fillRect(0, 0, 256, 256); });
    const rays = flare(ctx => {
      ctx.lineCap = "round"; ctx.translate(128, 128);
      for (let n = 0; n < 10; n++) { ctx.rotate(Math.PI / 5); for (const [w, c] of [[17, "#ffffffcc"], [11, css]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(116, 0); ctx.stroke(); } }
    });
      return (on, camera) => {
        const clock = performance.now(), beat = Math.sin(clock / 1100 * Math.PI * 2);
        for (const s of [halo, rays]) { s.visible = on; s.position.copy(camera.position).sub(home).setLength(0.24 * size).add(home); }       // 램프 앞쪽에 둔다
        halo.scale.setScalar(0.82 * size * (1 + beat * 0.14)); halo.material.opacity = 0.82 + beat * 0.18;
        rays.scale.setScalar(1.05 * size); rays.material.rotation = -clock / 6000 * Math.PI * 2;
      };
    }

    return { renderer, scene, camera, canvasTexture, rnd, concrete, mat, M, add, box, rbox, cyl, cylX, cylZ, ring, lathe, pipe, arc, screw, screwZ, fitting, labels, label, lampFlare, FONT };
  }
  g.createStage3d = createStage3d;
})(globalThis);
