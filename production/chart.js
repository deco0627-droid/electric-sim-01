/* 타이밍 차트와 순서도를 SVG로 그린다 */
(function (g) {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const text = (x, y, s, cls, anchor = "start") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${esc(s)}</text>`;
  const L = 62, R = 8, ROW = 26;

  // keys: 보여 줄 신호, want/got: { GL: [[ms, 0|1], …] }, from~to: 초. got이 있으면 내 동작을 주황 점선으로 겹친다
  function timingChart({ keys, want, got, from = 0, to, bad = {}, now, w: W = 640 }) {
    const X = t => L + (Math.max(from, Math.min(to, t)) - from) / (to - from) * (W - L - R), H = 22 + keys.length * ROW + 6;
    let s = "";
    const step = to - from > 12 ? 2 : W < 400 && to > 9 ? 2 : 1;
    for (let t = Math.ceil(from / step) * step; t <= to + 1e-6; t += step) s += `<path class="grid" d="M${X(t).toFixed(1)} 18V${H - 4}"/>` + text(X(t), 13, t, "tick", "middle");
    const path = (w, y) => {
      let v = g.waveAt(w, from * 1000), d = `M${L} ${y - v * 14}`;
      for (const [ms, x] of w) { const t = ms / 1000; if (t <= from || t > to) continue; d += `H${X(t).toFixed(1)}V${y - x * 14}`; v = x; }
      return d + `H${X(now ?? to).toFixed(1)}`;
    };
    keys.forEach((k, i) => {
      const y = 22 + i * ROW + 19, input = g.BOARD_IN.some(r => r[0] === k);
      if (i % 2) s += `<rect class="band" x="0" y="${y - 19}" width="${W}" height="${ROW}"/>`;
      if (bad[k]) s += `<rect class="wrong" x="${X(bad[k].t / 1000) - 3}" y="${y - 19}" width="${Math.max(10, X(bad[k].t / 1000 + 0.6) - X(bad[k].t / 1000))}" height="${ROW}"/>`;
      s += text(6, y - 2, k, input ? "key in" : "key out");
      if (want?.[k]) s += `<path class="wave ${input ? "in" : "out"}" d="${path(want[k], y)}"/>`;
      if (got?.[k] && !(input && want)) s += `<path class="wave got" d="${path(got[k], y - (want ? 2 : 0))}"/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="타이밍 차트: ${esc(keys.join(", "))}">${s}</svg>`;
  }

  // "(시작·끝)", "[처리]", "<판단>|아니오일 때 갈 번호", "[처리]|갈 번호" (번호는 0부터 센다)
  function flowChart(list) {
    const CX = 130, BW = 190, GAP = 28, nodes = [];
    let y = 8;
    for (const item of list) {
      const [, body, go] = /^(.*?)(?:\|(\d+))?$/.exec(item), kind = body[0], label = body.slice(1, -1), max = kind === "<" ? 13 : 17, lines = [""];
      for (const w of label.split(" ")) { const last = lines[lines.length - 1]; if ((last + " " + w).trim().length > max && last) lines.push(w); else lines[lines.length - 1] = (last + " " + w).trim(); }
      const h = kind === "<" ? 34 + lines.length * 17 : 14 + lines.length * 17;
      nodes.push({ kind, lines, go: go && +go, y, h }); y += h + GAP;
    }
    const arrow = (x, y, a) => `<path class="tip" transform="translate(${x} ${y}) rotate(${a})" d="M0 0l-4.5 -8h9z"/>`;
    let s = "", lane = { l: 0, r: 0 };
    nodes.forEach((n, i) => {
      const mid = n.y + n.h / 2, bottom = n.y + n.h;
      s += n.kind === "<" ? `<path class="node ask" d="M${CX} ${n.y}L${CX + BW / 2 + 12} ${mid}L${CX} ${bottom}L${CX - BW / 2 - 12} ${mid}Z"/>` : `<rect class="node${n.kind === "(" ? " end" : ""}" x="${CX - BW / 2}" y="${n.y}" width="${BW}" height="${n.h}" rx="${n.kind === "(" ? n.h / 2 : 3}"/>`;
      n.lines.forEach((t, j) => { s += text(CX, mid + 4.5 + (j - (n.lines.length - 1) / 2) * 17, t, "flowText", "middle"); });
      const jump = n.go !== undefined && n.kind !== "<";
      if (i < nodes.length - 1 && !jump) { s += `<path class="wire" d="M${CX} ${bottom}V${nodes[i + 1].y - 7}"/>` + arrow(CX, nodes[i + 1].y, 0); if (n.kind === "<") s += text(CX + 7, bottom + 14, "예", "flowTag"); }
      if (n.go === undefined) return;
      // 아래로 건너뛰면 오른쪽, 되돌아가면 왼쪽 길로 가서 그 칸 바로 위에서 만난다
      const to = nodes[n.go], down = n.go > i, side = down ? 1 : -1, edge = n.kind === "<" ? BW / 2 + 12 : BW / 2, out = CX + side * (BW / 2 + 18 + (lane[down ? "r" : "l"]++ % 3) * 6), ty = to.y - 14;
      s += `<path class="wire" d="M${CX + side * edge} ${mid}H${out}V${ty}H${CX + side * 7}"/>` + arrow(CX + side, ty, down ? 90 : -90) + `<path class="wire" d="M${CX} ${ty}V${to.y - 7}"/>` + arrow(CX, to.y, 0);
      if (n.kind === "<") s += text(CX + side * (edge + 2), mid - 15, "아니오", "flowTag", down ? "end" : "start");
    });
    return `<svg class="flow-svg" viewBox="-4 0 268 ${y - GAP + 8}" role="img" aria-label="순서도">${s}</svg>`;
  }
  Object.assign(g, { timingChart, flowChart });
})(globalThis);
