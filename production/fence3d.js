/* 설비 둘레의 안전 울타리. ㄷ자로 막고 정면만 연다 */
(function (g) {
  function createFence3d(T, k) {
    const { scene, M, mat, cyl, rbox, add, canvasTexture, font, floor } = k;
    const X = 7.6, BACK = -11.2, FRONT = 4.4, N = 5, TOP = 2.7;
    const yellow = mat(0xf5b800, 0.1, 0.45), stripes = (ctx, x, y, w, h) => {
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = "#facc15"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#111";
      for (let i = x - h; i < x + w; i += h * 1.5) { ctx.beginPath(); ctx.moveTo(i, y + h); ctx.lineTo(i + h, y); ctx.lineTo(i + h * 1.75, y); ctx.lineTo(i + h * 0.75, y + h); ctx.fill(); }
      ctx.restore();
    };
    const sign = (title, sub, color) => mat(0xffffff, 0, 0.75, { envMapIntensity: 0.6, map: canvasTexture(1024, 560, ctx => {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 1024, 560); stripes(ctx, 0, 0, 1024, 84); stripes(ctx, 0, 476, 1024, 84);
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.font = `bold 176px ${font}`;
      if (title === "안전제일") { ctx.fillRect(96, 166, 44, 132); ctx.fillRect(52, 210, 132, 44); ctx.fillText(title, 590, 236, 760); } else ctx.fillText(title, 512, 236, 940);
      ctx.fillStyle = "#111827"; ctx.font = `bold 78px ${font}`; ctx.fillText(sub, 512, 402, 960);
    }) });
    const signs = [sign("안전제일", "안전모·안전화 착용", "#0b7a3b"), sign("출입금지", "관계자 외 접근 금지", "#c81e1e")];
    const post = (x, z) => { cyl(0.07, TOP, yellow, x, floor + TOP / 2, z, scene, 20); cyl(0.22, 0.06, M.black, x, floor + 0.03, z, scene, 28); cyl(0.085, 0.07, M.black, x, floor + TOP, z, scene, 20); };
    // (x, z)에서 dir 쪽으로 한 칸씩
    function side(x, z, dx, dz, len) {
      const bay = len / N, turn = Math.atan2(-dz, dx);
      for (let i = 0; i <= N; i++) post(x + dx * bay * i, z + dz * bay * i);
      for (let i = 0; i < N; i++) {
        const group = new T.Group(); group.position.set(x + dx * bay * (i + 0.5), floor, z + dz * bay * (i + 0.5)); group.rotation.y = turn; scene.add(group);
        for (const y of [0.45, TOP - 0.2]) rbox(bay - 0.1, 0.09, 0.07, yellow, 0, y, 0, group, 0.012);
        rbox(bay - 0.36, 1.5, 0.04, M.wWhite, 0, 1.48, 0, group, 0.01);
        for (const s of [-1, 1]) { const p = add(new T.Mesh(new T.PlaneGeometry(bay - 0.4, 1.46), signs[i % 2]), 0, 1.48, s * 0.024, group); p.rotation.y = s > 0 ? 0 : Math.PI; p.castShadow = false; }
      }
    }
    side(-X, FRONT, 0, -1, FRONT - BACK); side(-X, BACK, 1, 0, X * 2); side(X, BACK, 0, 1, FRONT - BACK);
    // 바닥: 정면 출입구의 안전선과 안내
    const line = add(new T.Mesh(new T.PlaneGeometry(X * 2 - 0.5, 0.34), mat(0xffffff, 0, 0.9, { map: canvasTexture(2048, 48, (ctx, w, h) => stripes(ctx, 0, 0, w, h)) })), 0, floor + 0.012, FRONT); line.rotation.x = -Math.PI / 2; line.castShadow = false;
    const mark = add(new T.Mesh(new T.PlaneGeometry(6.4, 0.9), mat(0xffffff, 0, 0.9, { transparent: true, map: canvasTexture(1024, 144, ctx => { ctx.fillStyle = "#0b7a3b"; ctx.fillRect(0, 0, 1024, 144); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `bold 92px ${font}`; ctx.fillText("작업자 출입구 · 안전 확인 후 작업", 512, 76, 980); }) })), 0, floor + 0.014, FRONT + 0.85); mark.rotation.x = -Math.PI / 2; mark.castShadow = false;
  }
  g.createFence3d = createFence3d;
})(globalThis);
