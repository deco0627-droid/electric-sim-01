/* 도면(SVG)과 가공 단면 그림(canvas) */
(function (g) {
  const { outline, rootOf, angleOf } = g.LTASK, { MATS, TOOLS, TAILS } = g.LATHE, FONT = "ElectricalSafety, 'Malgun Gothic', sans-serif";

  /* ── 도면: 오른쪽 끝이 기준면 ── */
  function drawSheet(t, tol) {
    const B = t.sideB, total = B ? B.total : t.steps[t.steps.length - 1].len, maxD = Math.max(...t.steps.map(s => s.d2 || s.d), B ? 0 : t.D), rest = B ? 0 : 20;
    const k = Math.min(430 / (total + rest), 190 / maxD), R0 = Math.max(70 + (total + rest) * k, 400), W = R0 + 76, CY = 78 + maxD * k / 2, X = u => R0 - u * k, Y = r => CY - r * k;
    const out = [], ln = (x1, y1, x2, y2, c = "o") => out.push(`<line class="${c}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`), tx = (x, y, s, a = "middle", more = "") => out.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}" ${more}>${s}</text>`);
    const ptsA = outline(t), ptsB = B ? outline(t, "B").map(([u, r]) => [total - u, r]).reverse() : [[total, t.D / 2], [total + rest, t.D / 2]], all = [...ptsA, ...ptsB];
    for (const s of [1, -1]) out.push(`<path class="o" d="M${all.map(([u, r]) => `${X(u).toFixed(1)} ${Y(r * s).toFixed(1)}`).join("L")}"/>`);
    for (let i = 1; i < all.length; i++) if (Math.abs(all[i][0] - all[i - 1][0]) < 1e-9) { const r = Math.min(all[i][1], all[i - 1][1]); if (r > 0) ln(X(all[i][0]), Y(r), X(all[i][0]), Y(-r)); }
    if (t.cham) { const c = t.cham, r = t.steps[0].d / 2; ln(X(c), Y(r), X(c), Y(-r)); tx(X(0) + 12, Y(r) - 12, `C${c}`, "start"); ln(X(c / 2), Y(r - c / 2), X(0) + 10, Y(r) - 16, "d"); }
    if (!B) { const x = X(total + rest), h = t.D / 2; out.push(`<path class="d" d="M${x} ${Y(h)}C${x - 9} ${Y(h / 2)} ${x + 9} ${Y(h / 4)} ${x} ${CY}S${x - 9} ${Y(-h / 2)} ${x} ${Y(-h)}"/>`); tx(X(total + rest / 2), Y(t.D / 2) - 8, `소재 φ${t.D}`); }
    ln(X(total + rest) - 14, CY, R0 + 16, CY, "c");
    // 지름
    const dia = (u, d, label) => { const x = X(u); ln(x, Y(d / 2), x, Y(-d / 2), "a"); out.push(`<rect class="bg" x="${x - 10}" y="${CY - 34}" width="20" height="68"/>`); tx(x, CY, label, "middle", `dominant-baseline="central" transform="rotate(-90 ${x.toFixed(1)} ${CY.toFixed(1)})"`); };
    t.steps.forEach((s, i) => {
      const gs = (t.groove || []).filter(v => v.u >= s.at && v.u < s.len), span = Math.min(s.len, B && i === t.steps.length - 1 ? total - B.steps[B.steps.length - 1].len : s.len); let u = (s.at + span) / 2; for (const v of gs) if (Math.abs(u - v.u - v.w / 2) < 6) u = s.at + (v.u - s.at) / 2;
      if (s.d2) { dia(s.at + 3, s.d, `φ${s.d}`); dia(s.len - 3, s.d2, `φ${s.d2}`); tx(X(u), Y(s.d2 / 2) - 12, `기울기 ${angleOf(s)}°`); }
      else if (t.bore && !i) { const x = X(total) - 26 - rest * k; ln(x, Y(s.d / 2), x, Y(-s.d / 2), "a"); ln(x - 4, Y(s.d / 2), X(total), Y(s.d / 2), "d"); ln(x - 4, Y(-s.d / 2), X(total), Y(-s.d / 2), "d"); tx(x - 8, CY, `φ${s.d}`, "middle", `transform="rotate(-90 ${x - 8} ${CY})"`); }
      else dia(t.thread && !i ? 16 : u, s.d, t.thread && !i ? `M${s.d}×${t.thread.p}` : `φ${s.d}`);
    });
    if (B) B.steps.forEach((s, i) => dia(total - (s.at + s.len) / 2, s.d, `φ${s.d}`));
    if (t.thread) { const r = rootOf(t.steps[0].d, t.thread.p) / 2; for (const s of [1, -1]) ln(X(t.cham || 0), Y(r * s), X(t.thread.len), Y(r * s), "d"); }
    for (const v of t.groove || []) { const x = X(v.u + v.w / 2), y = Y(v.d / 2), up = Y(maxD / 2) - 16; ln(x, y, x - 12, up, "d"); tx(x - 14, up - 4, `${v.w}×φ${v.d}`); }
    if (t.bore) { const b = t.bore; for (const s of [1, -1]) { ln(X(0), Y(b.d / 2 * s), X(b.depth), Y(b.d / 2 * s), "h"); ln(X(b.depth), Y(9 * s), X(b.drill - 5.4), Y(9 * s), "h"); ln(X(b.drill - 5.4), Y(9 * s), X(b.drill), CY, "h"); } ln(X(b.depth), Y(b.d / 2), X(b.depth), Y(-b.d / 2), "h"); dia(b.depth * 0.4, b.d, `φ${b.d}`); tx(X(b.drill / 2), Y(maxD / 2) - 8, `드릴 φ18 깊이 ${b.drill}`); }
    // 길이: 기준면에서 바로 재는 병렬 치수
    let y = Y(-maxD / 2) + 26; const bot = y;
    const len = (a, b, v) => { ln(X(a), y, X(b), y, "a"); tx((X(a) + X(b)) / 2, y - 5, v); y += 24; };
    const marks = new Set([0]); for (const v of t.groove || []) { len(0, v.u, v.u); marks.add(v.u); } if (t.bore) { len(0, t.bore.depth, t.bore.depth); marks.add(t.bore.depth); }
    t.steps.forEach((s, i) => { if (B && i === t.steps.length - 1) return; len(0, s.len, s.len); marks.add(s.len); });
    if (B) { y -= 24; B.steps.forEach(s => { len(total - s.len, total, s.len); marks.add(total - s.len); }); len(0, total, total); marks.add(total); }
    for (const u of marks) ln(X(u), bot - 20, X(u), y - 18, "d");
    // 표제란
    const H = y + 58, cells = [["품명", t.name.replace(/ \(.*/, "")], ["재질", MATS[t.mat].short], ["소재", `φ${t.D}×${t.L}`], ["공차", `±${tol}`], ["표면", "Ra 3.2"], ["단위", "mm"]], cw = (W - 24) / 6;
    cells.forEach(([a, b], i) => { const x = 12 + i * cw; out.push(`<rect class="cell" x="${x}" y="${H - 50}" width="${cw}" height="38"/>`); tx(x + 5, H - 38, a, "start", 'class="small"'); tx(x + cw / 2, H - 20, b, "middle", b.length > 8 ? `class="mid" textLength="${cw - 12}" lengthAdjust="spacingAndGlyphs"` : 'class="mid"'); });
    return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="${t.name} 도면"><defs><marker id="ar" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 2L10 5L0 8z" fill="#1d4ed8"/></marker></defs>${out.join("")}</svg>`;
  }

  /* ── 가공 단면: 위는 자른 면, 아래는 겉모습과 바이트 ── */
  function paintSection(cv, m, t, close) {
    const dpr = Math.min(2, g.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    if (cv.width !== Math.round(W * dpr)) { cv.width = W * dpr; cv.height = H * dpr; }
    const c = cv.getContext("2d"), w = m.work, tip = m.tip(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#0b1526"; c.fillRect(0, 0, W, H);
    const S = w ? w.S : t.S, k = close ? 14 : Math.min((W - 60) / (S + 75), (H - 24) / 120), x0 = close ? W / 2 - tip.z * k : 42 * k, cy = close ? H / 2 - Math.max(0, tip.x) * k : H / 2, X = z => x0 + z * k, Y = r => cy + r * k;
    const label = (s, x, y, col = "#cbd5e1", a = "left", size = 12) => { c.font = `${size}px ${FONT}`; c.fillStyle = col; c.textAlign = a; c.fillText(s, x, y); };
    c.strokeStyle = "#1e2c44"; c.lineWidth = 1; c.beginPath(); const gs = close ? 1 : 10; for (let z = Math.ceil((0 - x0) / k / gs) * gs; X(z) < W; z += gs) { c.moveTo(X(z), 0); c.lineTo(X(z), H); } for (let r = Math.ceil(-cy / k / gs) * gs; Y(r) < H; r += gs) { c.moveTo(0, Y(r)); c.lineTo(W, Y(r)); } c.stroke();
    // 척
    const jr = w ? w.o.max(-500, 0) : 15; c.fillStyle = "#475569"; for (const s of [1, -1]) c.fillRect(X(-60), s > 0 ? Y(jr) : Y(-jr - 38), 60 * k, 38 * k); c.fillStyle = "#334155"; c.fillRect(X(-95), Y(-90), 35 * k, 180 * k);
    if (w) {
      const path = (P, s, close) => { c.beginPath(); c.moveTo(X(P.left), Y(0)); for (const q of P.segs) { c.lineTo(X(q.a), Y(s * Math.abs(q.p))); c.lineTo(X(q.b), Y(s * Math.abs(q.q))); } c.lineTo(X(P.right), Y(0)); if (close) c.closePath(); };
      const tint = { steel: "#9fb0c3", alu: "#c6d0da", brass: "#d9b356" }[w.mat];
      path(w.o, 1, true); c.fillStyle = tint; c.fill();
      c.save(); path(w.o, -1, true); c.fillStyle = "#26364f"; c.fill(); c.clip(); c.strokeStyle = tint; c.lineWidth = 1; c.beginPath(); for (let i = -H; i < W + H; i += 9) { c.moveTo(i, H); c.lineTo(i + H, 0); } c.stroke(); c.restore();
      path(w.i, -1, true); c.fillStyle = "#0b1526"; c.fill();
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.5; path(w.o, 1); c.stroke(); path(w.o, -1); c.stroke();
      if (w.pitch) { c.strokeStyle = "#475569"; c.beginPath(); w.t.each(w.o.left, w.S, (a, b, p) => { if (p > 900) return; for (let z = a; z < b; z += w.pitch) for (const s of [1, -1]) { const R = w.o.at(Math.min(z, w.S - 1e-4)); c.moveTo(X(z), Y(s * R)); c.lineTo(X(z + w.pitch / 2), Y(s * p)); c.lineTo(X(Math.min(b, z + w.pitch)), Y(s * R)); } }); c.stroke(); }
      // 도면 윤곽
      const side = w.flipped ? "B" : "A", zero = m.dro.turn.okZ ? -m.dro.turn.z : w.S - 1; c.setLineDash([6, 4]); c.strokeStyle = "#f87171"; c.lineWidth = 1.6;
      for (const s of [1, -1]) { c.beginPath(); outline(t, t.sideB ? side : "A").forEach(([u, r], i) => c[i ? "lineTo" : "moveTo"](X(zero - u), Y(s * r))); c.stroke(); }
      if (t.bore) { const b = t.bore; c.beginPath(); c.moveTo(X(zero), Y(-b.d / 2)); c.lineTo(X(zero - b.depth), Y(-b.d / 2)); c.lineTo(X(zero - b.depth), Y(0)); c.stroke(); }
      c.setLineDash([]);
    }
    c.strokeStyle = "#38bdf8"; c.setLineDash([12, 4, 3, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(0, cy); c.lineTo(W, cy); c.stroke(); c.setLineDash([]);
    if (m.tail.tool) { const z = m.tailTip(), q = TAILS[m.tail.tool], R = q.d ? q.d / 2 : 14, h = q.d ? R / Math.tan(q.half * Math.PI / 180) : 25; c.fillStyle = "#94a3b8"; c.beginPath(); c.moveTo(X(z), Y(0)); c.lineTo(X(z + h), Y(-R)); c.lineTo(X(z + 120), Y(-R)); c.lineTo(X(z + 120), Y(R)); c.lineTo(X(z + h), Y(R)); c.fill(); }
    if (m.tool) {
      const P = { turn: [[0, 0], [20, 2.8], [18, 26], [3, 24]], groove: [[0, 0], [3, 0], [3, 22], [20, 24], [20, 40], [0, 40]], chamfer: [[0, 0], [8, 8], [8, 30], [-8, 30], [-8, 8]], thread: [[0, 0], [5, 8.7], [5, 30], [-5, 30], [-5, 8.7]], bore: [[0, 0], [5, 0.7], [7, -4], [70, -4], [70, -14], [2, -14]] }[m.tool];
      c.beginPath(); P.forEach(([z, r], i) => c[i ? "lineTo" : "moveTo"](X(tip.z + z), Y(tip.x + r))); c.closePath(); c.fillStyle = m.broken[m.tool] ? "#7f1d1d" : m.cut ? "#fb923c" : "#eab308"; c.fill(); c.strokeStyle = "#111827"; c.stroke();
    }
    label("위: 자른 면 · 아래: 겉모습", 8, 16); label("빨간 점선 = 도면", W - 8, 16, "#fca5a5", "right");
    if (m.cut) label(`깊이 ${m.cut.ap.toFixed(2)} · 이송 ${m.cut.f.toFixed(2)} · V ${m.cut.vc.toFixed(0)} m/min · Ra ${m.cut.ra}`, 8, H - 8, "#fdba74");
  }
  Object.assign(g, { drawSheet, paintSection });
})(globalThis);
