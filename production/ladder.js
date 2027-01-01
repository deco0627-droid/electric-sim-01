/* 해석한 레더를 SVG로 그린다. 실행 상태는 다시 그리지 않고 표시(class)만 바꾼다 */
(function (g) {
  const CW = 88, RH = 60, LEFT = 40, OUT = 176;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // node: 이 선에 전원이 왔는지 알려 주는 지점("줄:칸")
  const line = (x1, y1, x2, y2, node) => `<path class="w"${node ? ` data-n="${node}"` : ""} d="M${x1} ${y1}L${x2} ${y2}"/>`;
  const label = (x, y, s, cls, anchor = "middle", more = "") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}"${more}>${esc(s)}</text>`;

  // 현재값을 보여 줄 디바이스: 타이머·카운터는 자기 값, 그 밖의 명령은 쓰는 D 레지스터
  const watched = text => { const [name, ...ops] = text.split(","); return /^(TON|TOFF|TMR|CTU|CTR)$/.test(name) ? ops[0] : [...new Set(ops.filter(v => /^D\d/.test(v)))].join(" "); };

  function drawLadder(prog) {
    const cols = Math.max(prog.cols || 5, ...prog.contacts.map(c => c.col + 1), ...prog.links.map(v => v.at));
    const rows = Math.max(prog.rows || 0, 1 + Math.max(0, ...[prog.contacts, prog.wires, prog.outputs, prog.comments, prog.links].flat().map(e => e.row)));
    const X = b => LEFT + Math.min(b, cols) * CW, Y = r => r * RH + 36;
    const right = X(cols) + OUT, height = rows * RH + 24, width = right + (prog.comments.some(c => !c.title) ? 220 : 10);
    const name = (x, y, dev) => prog.names?.[dev] ? label(x, y, prog.names[dev], "name") : "";
    let s = "";
    for (let r = 0; r < rows; r++) s += label(LEFT - 8, Y(r) + 4, r, "num", "end");
    s += line(LEFT, 8, LEFT, height - 8) + line(right, 8, right, height - 8);
    for (const w of prog.wires) for (let b = w.from; b < Math.min(w.to, cols); b++) s += line(X(b), Y(w.row), X(b + 1), Y(w.row), w.row + ":" + b);
    for (const v of prog.links) s += line(X(v.at), Y(v.row), X(v.at), Y(v.row + 1), v.row + ":" + v.at);
    for (const [i, c] of prog.contacts.entries()) {
      const x = X(c.col), y = Y(c.row), m = x + CW / 2;
      if (c.type === "cmp") {                          // 비교 접점은 상자로
        const [op, a, b] = c.dev.split(","), watch = [a, b].filter(v => /^[DTC]/.test(v)).join(" ");
        s += line(x, y, x + 5, y, c.row + ":" + c.col) + line(x + CW - 5, y, x + CW, y, c.row + ":" + (c.col + 1)) + `<rect class="box" data-c="${i}" x="${x + 5}" y="${y - 12}" width="${CW - 10}" height="24" rx="3"/>` +
          label(m, y + 4, `${op} ${a} ${b}`, "name cmp") + (watch ? label(m, y + 25, "", "val", "middle", ` data-v="${esc(watch)}"`) : "");
        continue;
      }
      s += `<rect class="glow" data-c="${i}" x="${m - 8}" y="${y - 10}" width="16" height="20"/>`;
      s += line(x, y, m - 9, y, c.row + ":" + c.col) + line(m + 9, y, x + CW, y, c.row + ":" + (c.col + 1)) + line(m - 9, y - 11, m - 9, y + 11) + line(m + 9, y - 11, m + 9, y + 11);
      if (c.type === "b") s += line(m - 11, y + 10, m + 11, y - 10);
      if (c.type === "up" || c.type === "down") s += label(m, y + 5, c.type === "up" ? "↑" : "↓", "edge");
      s += label(m, y - 16, c.dev, "dev") + name(m, y + 24, c.dev);
    }
    for (const [i, o] of prog.outputs.entries()) {
      const x = X(cols), y = Y(o.row), node = o.row + ":" + o.col;
      if (o.kind === "coil") s += `<rect class="glow" data-o="${i}" x="${right - 56}" y="${y - 13}" width="28" height="26"/>` + line(x, y, right - 60, y, node) +
        `<path class="w" d="M${right - 54} ${y - 13}q-12 13 0 26M${right - 30} ${y - 13}q12 13 0 26"/>` + line(right - 24, y, right, y) +
        label(right - 42, y - 16, o.text, "dev") + name(right - 42, y + 25, o.text) + (o.mode ? label(right - 42, y + 5, o.mode, "edge") : "");
      else s += line(x, y, x + 12, y, node) + `<rect class="box" data-o="${i}" x="${x + 12}" y="${y - 15}" width="${OUT - 20}" height="30" rx="3"/>` +
        label(x + 12 + (OUT - 20) / 2, y + 5, o.text.split(",").join("  "), "dev") + line(right - 8, y, right, y) +
        (watched(o.text) ? label(x + 12 + (OUT - 20) / 2, y + 29, "", "val", "middle", ` data-v="${esc(watched(o.text))}"`) : "");
    }
    for (const c of prog.comments) s += c.title ? label(LEFT + 10, Y(c.row) + 5, c.text, "title", "start") : label(right + 14, Y(c.row) + 5, c.text, "note", "start");
    for (const u of prog.unknown) s += label(X(u.col) + CW / 2, Y(u.row) + 4, "?", "bad");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" data-fit="${right + 10}" width="${width}" height="${height}">${s}</svg>`;
  }

  /* 실행 상태를 보여 주는 레더. update(plc)를 부를 때마다 바뀐 곳만 표시한다 */
  function liveLadder(host, prog) {
    host.innerHTML = drawLadder(prog);
    const svg = host.querySelector("svg"), width = +svg.getAttribute("width"), fitW = +svg.dataset.fit, height = +svg.getAttribute("height");
    const list = a => [...svg.querySelectorAll(`[data-${a}]`)].map(el => ({ el, key: el.dataset[a], on: false }));
    const nodes = list("n"), contacts = list("c"), outs = list("o"), values = list("v");
    const set = (it, on) => { if (it.on !== on) { it.on = on; it.el.classList.toggle("on", on); } };
    let started = false;
    function show(row, flash) {
      const k = svg.getBoundingClientRect().height / height, y = (row * RH + 36) * k;
      if (flash || y < host.scrollTop + 50 * k || y > host.scrollTop + host.clientHeight - 60 * k) host.scrollTo({ top: y - host.clientHeight * 0.4 });
      if (!flash) return;
      svg.querySelector(".mark")?.remove();
      svg.insertAdjacentHTML("afterbegin", `<rect class="mark" x="0" y="${row * RH + 6}" width="${width}" height="${RH}"/>`);
    }
    return {
      show,
      fit(on) {                                      // 맞춤일 때는 오른쪽 설명을 잘라 글자를 크게 본다
        svg.setAttribute("viewBox", `0 0 ${on ? fitW : width} ${height}`);
        svg.style.width = on ? "100%" : width * 1.25 + "px"; svg.style.height = "auto";
      },
      update(plc, follow) {
        const live = plc.live;
        let lit = null;
        for (const n of nodes) set(n, live.node.has(n.key));
        for (const c of contacts) set(c, !!live.contact[c.key]);
        for (const o of outs) { const on = !!live.out[o.key]; if (on && !o.on) lit = prog.outputs[o.key].row; set(o, on); }
        for (const v of values) { const t = plc.value(v.key); if (v.on !== t) v.el.textContent = v.on = t; }
        if (follow && started && lit !== null) show(lit);
        started = true;
      }
    };
  }

  Object.assign(g, { drawLadder, liveLadder });
})(globalThis);
