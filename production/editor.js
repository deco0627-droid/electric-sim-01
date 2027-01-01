/* XG5000처럼 레더를 직접 입력하는 편집기. 그림과 실행은 ladder.js·plc.js를 그대로 쓴다.
   rows[i] = { note } (설명문) 또는 { cells: [null | {t, d}], out: null | {mode, text} }, links = ["윗줄:칸", …] */
(function (g) {
  const CW = 88, RH = 60, LEFT = 40, OUT_W = 176, MIN_COLS = 8, MIN_ROWS = 7;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CONTACT = { a: "a접점", b: "b접점", up: "상승 펄스 접점", down: "하강 펄스 접점", cmp: "비교 접점" };
  const OPS = /^\s*(<>|!=|>=|<=|==|=|>|<)\s*/;
  // 명령: 피연산자 종류 (t 타이머, c 카운터, v 값, d 저장할 곳, n 개수, m 비트 시작)
  const FUNC = { TON: "tv", TOFF: "tv", TMR: "tv", CTU: "cv", CTR: "cv", MOV: "vd", INC: "d", DEC: "d", ADD: "vvd", SUB: "vvd", MUL: "vvd", DIV: "vvd", MOVP: "vd", INCP: "d", DECP: "d", ADDP: "vvd", SUBP: "vvd", MULP: "vvd", DIVP: "vvd", BSET: "mn", BRST: "mn" };

  function createEditor({ host, bar, table, keysOf, getMap, setAddr, onChange }) {
    const $ = s => bar.querySelector(s);
    let st = null, cur = { r: 0, c: 0 }, undo = [], storeKey = null, live = null, asking = null, anchor = null, clip = null;

    const row = () => ({ cells: Array(st.cols).fill(null), out: null });
    const blank = () => { st = { cols: MIN_COLS, rows: [], links: [], board: {}, user: {} }; pad(); };
    const used = r => r.note !== undefined || r.out || r.cells.some(Boolean);
    function pad() {
      let last = -1;
      st.rows.forEach((r, i) => { if (used(r)) last = i; });
      for (const k of st.links) last = Math.max(last, +k.split(":")[0] + 1);
      const want = Math.max(MIN_ROWS, last + 3, cur.r + 1);
      while (st.rows.length < want) st.rows.push(row());
      st.rows.length = want;
    }

    /* ── 디바이스와 변수 ── */
    const boardName = k => st.board[k]?.name || k;
    const boardDesc = k => st.board[k]?.desc ?? g.BOARD_INFO[k].name;
    function device(text) {
      const s = String(text).trim(), u = s.toUpperCase();
      if (!s) return null;
      for (const k in g.BOARD_INFO) if (u === k || u === boardName(k).toUpperCase()) return getMap()[k] || null;
      for (const a in st.user) if (st.user[a].name && st.user[a].name.toUpperCase() === u) return a;
      let m = /^([PMKLF])(\d{0,4}[0-9A-F])$/.exec(u); if (m) return m[1] + m[2].padStart(5, "0");
      m = /^([TC])(\d{1,4})$/.exec(u); if (m) return m[1] + m[2].padStart(4, "0");
      m = /^D(\d{1,5})$/.exec(u); if (m) return "D" + m[1].padStart(5, "0");
      return null;
    }
    function names() {
      const out = {}, map = getMap();
      for (const a in st.user) if (st.user[a].name) out[a] = st.user[a].name;
      for (const k in g.BOARD_INFO) if (map[k]) out[map[k]] = boardName(k);
      for (let i = 0; i < 8; i++) out["F0009" + i] = out["F0009" + i] || ["0.02초클록", "0.1초클록", "0.2초클록", "1초클록", "2초클록", "10초클록", "20초클록", "60초클록"][i];
      return out;
    }

    /* ── 입력한 글자를 접점·출력으로 ── */
    function contactDev(text) {
      const d = device(text);
      if (!d || d[0] === "D") throw `'${text}'은(는) 접점으로 쓸 수 없습니다. P00000, M0, T1 또는 변수명을 넣으세요.`;
      return d;
    }
    function compare(text) {
      const m = OPS.exec(text), args = m ? text.slice(m[0].length).trim().split(/[\s,]+/) : [];
      const ops = args.map(a => /^\d+$/.test(a) ? a : device(a));
      if (!m || ops.length !== 2 || !ops.every(v => v && /^[\dDTC]/.test(v))) throw "비교는 '> D0 5'처럼 기호와 값 두 개를 넣으세요. (=, <>, >, <, >=, <= / 값은 숫자, D, T, C)";
      return [m[1] === "!=" ? "<>" : m[1] === "==" ? "=" : m[1], ...ops].join(",");
    }
    function coil(text, mode) {
      const d = device(text), ok = d && ("PMKL".includes(d[0]) || (mode === "R" && "TC".includes(d[0])));
      if (!ok) throw `'${text}'은(는) 코일로 쓸 수 없습니다. P, M 디바이스나 출력 변수명을 넣으세요.`;
      return { mode, text: d };
    }
    function command(text) {
      const [head, ...args] = text.trim().split(/[\s,]+/), name = head.toUpperCase();
      if (name === "SET" || name === "RST") return coil(args.join(""), name === "SET" ? "S" : "R");
      const kinds = FUNC[name];
      if (!kinds) throw `'${head}' 명령은 지원하지 않습니다. 쓸 수 있는 명령: SET, RST, ${Object.keys(FUNC).join(", ")}`;
      if (args.length !== kinds.length) throw `${name}은(는) 값이 ${kinds.length}개 필요합니다. 예: ${example(name)}`;
      const ops = args.map((a, i) => {
        const k = kinds[i], d = device(a), num = /^\d+$/.test(a);
        if ((k === "v" || k === "n") && num) return a;
        if (d && (k === "t" ? d[0] === "T" : k === "c" ? d[0] === "C" : k === "v" ? "DTC".includes(d[0]) : k === "d" ? d[0] === "D" : k === "m" && "PMKL".includes(d[0]))) return d;
        throw `${name}의 ${i + 1}번째 값 '${a}'이(가) 맞지 않습니다. 예: ${example(name)}`;
      });
      return { mode: "", text: [name, ...ops].join(",") };
    }
    const example = n => ({ t: `${n} T1 50 (5초)`, c: `${n} C1 3`, v: /^MOV/.test(n) ? `${n} 5 D0` : `${n} D0 1 D1`, d: `${n} D0`, m: `${n} M10 5` })[FUNC[n][0]];

    /* ── 레더로 바꾸기 ── */
    function ends(i) {                                  // 이 줄에서 선이 닿는 마지막 칸
      let end = 0;
      st.rows[i].cells?.forEach((c, b) => { if (c) end = b + 1; });
      for (const k of st.links) { const [r, at] = k.split(":").map(Number); if (r === i || r === i - 1) end = Math.max(end, at); }
      return end;
    }
    function program() {
      const p = { contacts: [], wires: [], links: [], outputs: [], comments: [], unknown: [], cols: st.cols, rows: st.rows.length, names: names() };
      st.rows.forEach((r, i) => {
        if (r.note !== undefined) { p.comments.push({ row: i, title: true, text: r.note }); return; }
        r.cells.forEach((c, b) => { if (!c) return; if (c.t === "-") p.wires.push({ row: i, from: b, to: b + 1 }); else p.contacts.push({ row: i, col: b, type: c.t, dev: c.d }); });
        if (r.out) {
          const end = ends(i), m = r.out.text.includes(",") ? "func" : "coil";
          if (end < st.cols) p.wires.push({ row: i, from: end, to: st.cols });     // 코일까지는 선을 알아서 잇는다
          p.outputs.push({ row: i, col: st.cols, kind: m, mode: r.out.mode, text: r.out.text });
        }
      });
      for (const k of st.links) { const [r, at] = k.split(":").map(Number); p.links.push({ row: r, at }); }
      return p;
    }
    // 프로그램 검사: 끊긴 선, 접점 없는 출력, 이중 코일
    function check() {
      const p = program(), next = {}, edge = (a, b) => (next[a] = next[a] || []).push(b), list = [], seen = {};
      for (const c of p.contacts) edge(c.row + ":" + c.col, c.row + ":" + (c.col + 1));
      for (const w of p.wires) for (let b = w.from; b < w.to; b++) edge(w.row + ":" + b, w.row + ":" + (b + 1));
      for (const v of p.links) { edge(v.row + ":" + v.at, (v.row + 1) + ":" + v.at); edge((v.row + 1) + ":" + v.at, v.row + ":" + v.at); }
      const q = st.rows.map((_, i) => i + ":0"), on = new Set(q);
      while (q.length) for (const n of next[q.pop()] || []) if (!on.has(n)) { on.add(n); q.push(n); }
      for (const o of p.outputs) {
        if (!ends(o.row)) list.push(`${o.row}줄: 접점 없이 출력만 있습니다.`);
        else if (!on.has(o.row + ":" + o.col)) list.push(`${o.row}줄: 출력까지 선이 이어지지 않았습니다.`);
        if (o.kind === "coil" && !o.mode) { if (seen[o.text] !== undefined) list.push(`${o.row}줄: ${o.text} 코일이 ${seen[o.text]}줄에도 있습니다 (이중 코일).`); else seen[o.text] = o.row; }
      }
      const wired = new Set(Object.values(getMap())), lost = [...p.contacts.map(c => c.dev), ...p.outputs.map(o => o.text)].filter(d => /^P[0-9A-F]{5}$/.test(d) && !wired.has(d));
      for (const d of new Set(lost)) list.push(`${d}은(는) 실습판에 연결되지 않은 주소입니다.`);
      return list;
    }
    // 열어 본 프로그램을 편집할 수 있게 옮긴다
    function load_(p) {
      const all = [p.contacts, p.wires, p.outputs, p.comments, p.links].flat(), n = 1 + Math.max(0, ...all.map(e => e.row));
      st.cols = Math.max(MIN_COLS, ...p.contacts.map(c => c.col + 1), ...p.links.map(v => v.at));
      st.rows = Array.from({ length: n }, row); st.links = [...new Set(p.links.map(v => v.row + ":" + v.at))];
      for (const c of p.contacts) st.rows[c.row].cells[c.col] = { t: c.type, d: c.dev };
      for (const o of p.outputs) st.rows[o.row].out = { mode: o.mode || "", text: o.text };
      for (const w of p.wires) {
        const limit = st.rows[w.row].out ? ends(w.row) : st.cols;
        for (let b = w.from; b < Math.min(w.to, limit, st.cols); b++) st.rows[w.row].cells[b] = st.rows[w.row].cells[b] || { t: "-" };
      }
      for (const c of p.comments) if (!used(st.rows[c.row])) st.rows[c.row] = { note: c.text };
      for (const [a, name] of Object.entries(p.names || {})) if (/^[MKLTCD]/.test(a)) st.user[a] = { name, desc: "" };
    }

    /* ── 저장 ── */
    const save = () => { if (storeKey) try { localStorage.setItem(storeKey, JSON.stringify(st)); } catch { /* 저장을 막은 브라우저 */ } };
    function restore(data) {
      blank();
      if (!data || !Array.isArray(data.rows)) return;
      const cols = Math.max(MIN_COLS, Math.min(31, data.cols | 0));
      st.cols = cols;
      st.rows = data.rows.slice(0, 500).map(r => typeof r.note === "string" ? { note: r.note } :
        { cells: Array.from({ length: cols }, (_, b) => { const c = r.cells?.[b]; return c && (c.t === "-" || CONTACT[c.t]) ? { t: c.t, d: String(c.d || "") } : null; }), out: r.out ? { mode: ["S", "R"].includes(r.out.mode) ? r.out.mode : "", text: String(r.out.text) } : null });
      st.links = (data.links || []).filter(k => /^\d+:\d+$/.test(k));
      for (const [k, v] of Object.entries(data.board || {})) if (g.BOARD_INFO[k]) st.board[k] = { name: String(v.name || ""), desc: String(v.desc ?? "") };
      for (const [a, v] of Object.entries(data.user || {})) if (/^[A-Z]\w{1,6}$/.test(a)) st.user[a] = { name: String(v.name || ""), desc: String(v.desc || "") };
      pad();
    }

    /* ── 화면 ── */
    function render() {
      const top = host.scrollTop, left = host.scrollLeft;
      live = g.liveLadder(host, program());
      host.scrollTop = top; host.scrollLeft = left;
      const svg = host.querySelector("svg");
      svg.insertAdjacentHTML("afterbegin", `<rect class="sel" rx="3"/><rect class="cursor" rx="3" y="0" height="${RH - 4}"/>`);
      const cellAt = e => { const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return { r: Math.max(0, Math.min(st.rows.length - 1, Math.floor((pt.y - 6) / RH))), c: Math.max(0, Math.min(st.cols, Math.floor((pt.x - LEFT) / CW))) }; };
      // 누르면 커서, Shift+누르기나 끌기는 블록 선택
      svg.onpointerdown = e => { anchor = e.shiftKey ? anchor || cur : null; cur = cellAt(e); mark(); host.focus({ preventScroll: true }); e.preventDefault(); };
      svg.onpointermove = e => { if (!(e.buttons & 1) || e.pointerType !== "mouse") return; const to = cellAt(e); if (to.r === cur.r && to.c === cur.c) return; anchor = anchor || cur; cur = to; mark(); };
      svg.ondblclick = () => edit();
      mark();
      return live;
    }
    function mark() {
      const r = host.querySelector(".cursor"); if (!r) return;
      r.setAttribute("x", LEFT + cur.c * CW + 2); r.setAttribute("y", cur.r * RH + 8); r.setAttribute("width", (cur.c === st.cols ? OUT_W : CW) - 4);
      const s = host.querySelector(".sel"), a = anchor && area();
      s.setAttribute("width", a ? (a.c1 - a.c0 + 1) * CW + (a.c1 === st.cols ? OUT_W - CW : 0) : 0); s.setAttribute("height", a ? (a.r1 - a.r0 + 1) * RH - 4 : 0);
      if (a) { s.setAttribute("x", LEFT + a.c0 * CW); s.setAttribute("y", a.r0 * RH + 8); }
      const box = r.getBoundingClientRect(), view = host.getBoundingClientRect();
      if (box.bottom > view.bottom) host.scrollTop += box.bottom - view.bottom + 8; else if (box.top < view.top) host.scrollTop -= view.top - box.top + 8;
      if (box.right > view.right) host.scrollLeft += box.right - view.right + 8; else if (box.left < view.left) host.scrollLeft -= view.left - box.left + 8;
    }
    function move(dr, dc, extend) {
      anchor = extend ? anchor || { ...cur } : null;
      cur.r = Math.max(0, cur.r + dr); cur.c = Math.max(0, Math.min(st.cols, cur.c + dc));
      if (cur.r >= st.rows.length) { pad(); render(); } else mark();
    }
    // Ctrl+방향키: 지나가는 자리에 선을 긋고, 이미 있으면 지운다
    function draw(dr, dc) {
      const flip = () => { const k = cur.r + ":" + cur.c, i = st.links.indexOf(k); if (i >= 0) st.links.splice(i, 1); else st.links.push(k); };
      anchor = null;
      change(() => {
        if (dc) {
          if (dc < 0) { if (!cur.c) return; cur.c--; }
          const r = st.rows[cur.r];
          if (r.note === undefined && cur.c < st.cols) { const c = r.cells[cur.c]; if (!c || c.t === "-") r.cells[cur.c] = c ? null : { t: "-" }; }
          if (dc > 0) cur.c = Math.min(st.cols, cur.c + 1);
          return;
        }
        if (!cur.c) throw "세로선은 두 번째 칸부터 그을 수 있습니다.";
        if (dr < 0) { if (!cur.r) return; cur.r--; flip(); } else { flip(); cur.r++; }
      });
      mark();
    }
    const say = (text, bad) => { const m = $(".msg"); m.textContent = text; m.classList.toggle("warn", !!bad); };
    function vars() {
      const map = getMap(), seen = new Set(Object.values(map)), devs = new Set(Object.keys(st.user));
      for (const r of st.rows) { for (const w of [...(r.cells || []).map(c => c?.d || ""), r.out?.text || ""].join(",").split(",")) if (/^[PMKLTCD]\d{3,4}[0-9A-F]$|^[TC]\d{4}$/.test(w)) devs.add(w); }
      const input = (kind, id, f, value, label) => `<input data-${kind}="${id}" data-f="${f}" value="${esc(value)}" aria-label="${label}">`;
      table.innerHTML = `<table><tr><th>디바이스<br><small>직접변수</small></th><th>변수명<br><small>간접변수</small></th><th>설명</th></tr>` +
        keysOf().map(k => `<tr><td>${input("b", k, "addr", map[k] || "", k + " 주소")}</td><td>${input("b", k, "name", boardName(k), k + " 변수명")}</td><td>${input("b", k, "desc", boardDesc(k), k + " 설명")}</td></tr>`).join("") +
        [...devs].filter(a => !seen.has(a) && a[0] !== "F").sort().map(a => `<tr><td>${a}</td><td>${input("u", a, "name", st.user[a]?.name || "", a + " 변수명")}</td><td>${input("u", a, "desc", st.user[a]?.desc || "", a + " 설명")}</td></tr>`).join("") +
        `</table><form class="addVar"><input placeholder="디바이스 (예: M1)" aria-label="추가할 디바이스"><button>변수 추가</button></form>`;
      table.querySelector(".addVar").onsubmit = e => {
        e.preventDefault(); const d = device(e.target[0].value);
        if (!d) { say("디바이스를 M1, T1, C1, D0처럼 넣으세요.", true); return; }
        st.user[d] = st.user[d] || { name: "", desc: "" }; save(); vars();
      };
      bar.querySelector("datalist").innerHTML = [...Object.keys(g.BOARD_INFO).map(k => [boardName(k), boardDesc(k)]), ...Object.entries(st.user).filter(([, v]) => v.name).map(([a, v]) => [v.name, a + " " + v.desc])].map(([v, d]) => `<option value="${esc(v)}">${esc(d)}</option>`).join("");
    }
    table.onchange = e => {
      const { b, u, f } = e.target.dataset, value = e.target.value.trim();
      if (!f) return;
      if (f === "addr") { const d = value && device(value); if (value && (!d || d[0] !== "P")) { say("실습판의 주소는 P00000처럼 P 디바이스로 넣으세요.", true); vars(); return; } setAddr(b, d || ""); }
      else if (b) st.board[b] = { name: boardName(b), desc: boardDesc(b), [f]: value };
      else st.user[u] = { name: "", desc: "", ...st.user[u], [f]: value };
      save(); vars(); render(); onChange();
    };

    /* ── 블록: 복사·잘라내기·붙여넣기. 출력(코일·타이머 …)은 어느 칸에 붙여도 출력 자리로 간다 ── */
    function area() {
      const a = anchor || cur;
      return { r0: Math.min(a.r, cur.r), r1: Math.max(a.r, cur.r), c0: Math.min(a.c, cur.c), c1: Math.max(a.c, cur.c) };
    }
    function copy() {
      const { r0, r1, c0, c1 } = area(), rows = st.rows.slice(r0, r1 + 1).map(r => r.note !== undefined ? { note: r.note } :
        { cells: r.cells.slice(c0, Math.min(c1 + 1, st.cols)).map(c => c && { ...c }), out: c1 === st.cols && r.out ? { ...r.out } : null });
      // 세로선은 두 줄 이상 잡았을 때 함께 옮긴다
      const links = st.links.map(k => k.split(":").map(Number)).filter(([r, at]) => r >= r0 && r < r1 && at >= c0 && at <= c1 + 1).map(([r, at]) => [r - r0, at - c0]);
      if (!rows.some(r => r.note !== undefined || r.out || r.cells.some(Boolean)) && !links.length) { say("복사할 것이 없습니다.", true); return false; }
      clip = { rows, links }; say("복사했습니다. 붙일 곳으로 가서 Ctrl+V를 누르세요.");
      return true;
    }
    function erase() {
      const { r0, r1, c0, c1 } = area();
      for (let i = r0; i <= r1; i++) {
        const r = st.rows[i];
        if (r.note !== undefined) { st.rows[i] = row(); continue; }
        for (let b = c0; b <= Math.min(c1, st.cols - 1); b++) r.cells[b] = null;
        if (c1 === st.cols) r.out = null;
      }
      st.links = st.links.filter(k => { const [r, at] = k.split(":").map(Number); return !(r >= r0 && r < r1 && at >= c0 && at <= c1 + 1); });
    }
    function paste() {
      if (!clip) { say("먼저 Ctrl+C나 Ctrl+X로 복사하세요.", true); return; }
      anchor = null;
      change(() => {
        clip.rows.forEach((from, i) => {
          while (st.rows.length <= cur.r + i) st.rows.push(row());
          const r = st.rows[cur.r + i];
          if (from.note !== undefined) { if (!used(r) || r.note !== undefined) st.rows[cur.r + i] = { note: from.note }; return; }
          if (r.note !== undefined) return;
          from.cells.forEach((c, b) => { if (cur.c + b < st.cols) r.cells[cur.c + b] = c && { ...c }; });
          if (from.out) r.out = { ...from.out };
        });
        for (const [dr, dat] of clip.links) { const at = cur.c + dat, k = (cur.r + dr) + ":" + at; if (at > 0 && at <= st.cols && !st.links.includes(k)) st.links.push(k); }
      });
      mark();
    }

    // 칸 삽입·삭제: 커서 줄(과 세로선으로 이어진 줄)의 접점을 한 칸 밀거나 당긴다
    const linkAt = k => k.split(":").map(Number);
    function joined(r) {
      const set = new Set([r]);
      for (let n = 0; n !== set.size;) { n = set.size; for (const [a] of st.links.map(linkAt)) if (set.has(a) || set.has(a + 1)) { set.add(a); set.add(a + 1); } }
      return [...set].filter(i => st.rows[i]?.cells);
    }
    function insCell() {
      here();
      const c = cur.c, rows = joined(cur.r), old = st.cols;
      if (c >= old) throw "맨 오른쪽 칸은 출력 자리라서 밀 수 없습니다.";
      if (rows.some(i => st.rows[i].cells[old - 1] && st.rows[i].cells[old - 1].t !== "-")) {
        if (old >= 31) throw "더 이상 오른쪽으로 밀 수 없습니다.";
        st.cols++; for (const r of st.rows) r.cells?.push(null);
      }
      // 다른 줄은 선이 지나가던 자리면 가로선으로 이어 준다
      const fill = rows.map(i => i !== cur.r && st.rows[i].cells.slice(c).some(Boolean) && (!c || !!st.rows[i].cells[c - 1] || st.links.includes(i + ":" + c) || st.links.includes((i - 1) + ":" + c)));
      st.links = st.links.map(k => { const [r, at] = linkAt(k); return rows.includes(r) ? r + ":" + (at > c ? at + 1 : at) : r + ":" + (at === old ? st.cols : at); });
      rows.forEach((i, n) => { const cells = st.rows[i].cells; cells.splice(c, 0, fill[n] ? { t: "-" } : null); cells.length = st.cols; });
    }
    function delCell() {
      const cells = here().cells, c = cur.c;
      if (c >= st.cols) throw "맨 오른쪽 칸은 출력 자리라서 당길 수 없습니다.";
      const k = cells[c] && c && !cells[c - 1] ? c - 1 : c;     // 왼쪽이 빈 칸이면 그 빈 칸을 없애고 당긴다
      const rows = joined(cur.r), moves = st.links.map(linkAt).some(([r, at]) => rows.includes(r) && at > k);
      const others = moves ? rows.filter(i => i !== cur.r) : [];
      if (others.some(i => st.rows[i].cells[k] && st.rows[i].cells[k].t !== "-")) throw "세로선으로 이어진 다른 줄에 접점이 있어 당길 수 없습니다.";
      for (const i of [cur.r, ...others]) { st.rows[i].cells.splice(k, 1); st.rows[i].cells.push(null); }
      st.links = [...new Set(st.links.map(v => { const [r, at] = linkAt(v); return r + ":" + (rows.includes(r) && at > k ? at - 1 : at); }))].filter(v => linkAt(v)[1]);
      cur.c = k;
      while (st.cols > MIN_COLS && st.rows.every(r => !r.cells?.[st.cols - 1])) {     // 늘렸던 칸은 비면 다시 줄인다
        st.links = [...new Set(st.links.map(v => { const [r, at] = linkAt(v); return r + ":" + Math.min(at, st.cols - 1); }))];
        st.cols--; for (const r of st.rows) if (r.cells) r.cells.length = st.cols;
        cur.c = Math.min(cur.c, st.cols);
      }
    }

    /* ── 고치기 ── */
    function change(fn) {
      if (fn === shiftDown) anchor = null;
      const before = JSON.stringify(st);
      try { fn(); } catch (e) { if (typeof e !== "string") throw e; say(e, true); return false; }
      pad();
      if (JSON.stringify(st) === before) return true;
      undo.push(before); if (undo.length > 100) undo.shift();
      say(""); save(); vars(); render(); onChange();
      return true;
    }
    function back() { if (!undo.length) return; st = JSON.parse(undo.pop()); save(); vars(); render(); onChange(); say("한 단계 되돌렸습니다."); }
    const here = () => { const r = st.rows[cur.r]; if (r.note !== undefined) throw "설명문 줄입니다. 다른 줄에 입력하거나 설명문을 지우세요."; return r; };
    const ACT = {
      a: () => ask("a"), cmp: () => ask("cmp"), b: () => ask("b"), up: () => ask("up"), down: () => ask("down"), coil: () => ask("coil"), set: () => ask("set"), rst: () => ask("rst"), func: () => ask("func"), note: () => ask("note"),
      hline: () => change(() => { const r = here(); if (cur.c >= st.cols) return; const c = r.cells[cur.c]; r.cells[cur.c] = c?.t === "-" ? null : { t: "-" }; cur.c++; }),
      vline: () => change(() => { if (!cur.c) throw "세로선은 커서 칸의 왼쪽에 그립니다. 두 번째 칸부터 쓸 수 있습니다."; const k = cur.r + ":" + cur.c, i = st.links.indexOf(k); if (i >= 0) st.links.splice(i, 1); else st.links.push(k); }),
      copy: () => { copy(); }, paste,
      cut: () => { if (copy()) { change(erase); anchor = null; mark(); say("잘라냈습니다. 붙일 곳으로 가서 Ctrl+V를 누르세요."); } },
      del: () => change(() => {
        if (anchor) { erase(); return; }
        const r = st.rows[cur.r];
        if (r.note !== undefined) st.rows[cur.r] = row();
        else if (cur.c === st.cols) r.out = null;
        else if (r.cells[cur.c]) r.cells[cur.c] = null;
        else st.links = st.links.filter(k => k !== cur.r + ":" + cur.c);
      }),
      insCell: () => { anchor = null; change(insCell); mark(); },
      delCell: () => { anchor = null; change(delCell); mark(); },
      insRow: () => change(shiftDown),
      delRow: () => change(() => { st.rows.splice(cur.r, 1); st.links = st.links.flatMap(k => { const [r, at] = k.split(":").map(Number); return r === cur.r || r === cur.r - 1 ? [] : [(r > cur.r ? r - 1 : r) + ":" + at]; }); }),
      undo: back,
      // Ctrl+T(칸 삭제)는 일반 창에서는 브라우저의 새 탭이다. 전체 화면에서 키를 잠가야 편집기로 들어온다 (크롬·엣지)
      full: async () => {
        if (document.fullscreenElement) { await document.exitFullscreen(); return; }
        try { await document.documentElement.requestFullscreen(); await navigator.keyboard.lock(["KeyT"]); say("전체 화면입니다. Ctrl+T로 접점을 당길 수 있습니다. Esc로 나갑니다."); }
        catch { say("이 브라우저에서는 Ctrl+T를 쓸 수 없습니다. 칸 삭제 단추를 누르세요.", true); }
        host.focus({ preventScroll: true });
      },
      clear: () => { if (confirm("이 과제에 작성한 레더를 모두 지울까요?")) change(() => { st.rows = []; st.links = []; st.cols = MIN_COLS; cur = { r: 0, c: 0 }; }); },
      save: () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: "application/json" })); a.download = "레더_" + (storeKey ? storeKey.split("-").pop() : "프로그램") + ".json"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      },
      load: () => $("input[type=file]").click()
    };
    $("input[type=file]").onchange = async e => {
      const f = e.target.files[0]; e.target.value = "";
      if (!f) return;
      try { const data = JSON.parse(await f.text()); if (!Array.isArray(data.rows)) throw 0; change(() => { restore(data); cur = { r: 0, c: 0 }; }); say(f.name + "을(를) 불러왔습니다."); }
      catch { say("이 편집기에서 저장한 파일이 아닙니다.", true); }
    };

    const PROMPT = { ...CONTACT, coil: "코일", set: "셋(SET) 코일", rst: "리셋(RST) 코일", func: "명령 (예: TON T1 50, CTU C1 3, MOV 5 D0, INCP D0)", note: "설명문" };
    function ask(kind) {
      const form = $(".edAsk"), input = form.querySelector("input");
      asking = kind; form.hidden = false; say("");
      form.querySelector("span").textContent = PROMPT[kind] + (kind === "func" || kind === "note" ? "" : kind === "cmp" ? " (예: > D0 5, = C1 3)" : " : 디바이스 또는 변수명");
      const r = st.rows[cur.r], c = r.cells?.[cur.c];
      input.value = kind === "note" ? r.note || "" : CONTACT[kind] && c?.d ? c.d.split(",").join(" ") : ["coil", "set", "rst", "func"].includes(kind) && r.out && r.out.text.includes(",") === (kind === "func") ? r.out.text.split(",").join(" ") : "";
      if (kind === "note" || kind === "cmp") input.removeAttribute("list"); else input.setAttribute("list", "edVars");
      input.focus(); input.select();
    }
    const close = () => { asking = null; $(".edAsk").hidden = true; host.focus({ preventScroll: true }); };
    function commit(text) {
      const kind = asking;
      return change(() => {
        if (kind === "note") {
          const r = st.rows[cur.r];
          if (r.note === undefined && used(r)) shiftDown();
          if (text) st.rows[cur.r] = { note: text }; else if (st.rows[cur.r].note !== undefined) st.rows[cur.r] = row();
          if (text) cur.r++;
          return;
        }
        const r = here(), isCmp = kind === "cmp" || ((kind === "a" || kind === "func") && OPS.test(text));     // 비교는 F10이나 a접점 칸에 써도 된다
        if (isCmp || CONTACT[kind]) {
          if (cur.c >= st.cols) throw "맨 오른쪽 칸은 출력 자리입니다.";
          r.cells[cur.c] = isCmp ? { t: "cmp", d: compare(text) } : { t: kind, d: contactDev(text) }; cur.c++;
        } else {
          r.out = kind === "func" ? command(text) : coil(text, kind === "set" ? "S" : kind === "rst" ? "R" : "");
          cur = { r: cur.r + 1, c: 0 };
        }
      });
    }
    // 설명문은 자기 줄을 차지한다
    function shiftDown() { st.rows.splice(cur.r, 0, row()); st.links = st.links.map(k => { const [r, at] = k.split(":").map(Number); return (r >= cur.r ? r + 1 : r) + ":" + at; }); }
    $(".edAsk").onsubmit = e => { e.preventDefault(); const text = e.target.querySelector("input").value.trim(); if (!text && asking !== "note") { close(); return; } if (commit(text)) close(); };
    $(".edAsk").onkeydown = e => { if (e.key === "Escape") { e.preventDefault(); close(); } };
    $(".edAsk button[type=button]").onclick = close;
    function edit() {
      const r = st.rows[cur.r];
      if (r.note !== undefined) ask("note");
      else if (cur.c === st.cols) ask(!r.out ? "coil" : r.out.text.includes(",") ? "func" : r.out.mode === "S" ? "set" : r.out.mode === "R" ? "rst" : "coil");
      else ask(CONTACT[r.cells[cur.c]?.t] ? r.cells[cur.c].t : "a");
    }
    for (const b of bar.querySelectorAll("[data-act]")) b.onclick = () => { ACT[b.dataset.act](); if (!asking) host.focus({ preventScroll: true }); };

    host.addEventListener("keydown", e => {
      if (bar.hidden) return;
      const ctrl = e.ctrlKey || e.metaKey, k = e.key;
      const F = e.shiftKey ? { F1: "up", F2: "down", F3: "set", F4: "rst" } : { F3: "a", F4: "b", F5: "hline", F6: "vline", F9: "coil", F10: "func" };
      const letter = e.code?.startsWith("Key") ? e.code[3].toLowerCase() : k.toLowerCase();      // 한글 입력 상태에서도 단축키가 되게
      const act = ctrl ? { z: "undo", i: "insCell", t: "delCell", l: "insRow", d: "delRow", c: "copy", x: "cut", v: "paste" }[letter] : F[k] || (k === "Delete" ? "del" : null);
      const arrowKey = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
      if (act) ACT[act](); else if (arrowKey && ctrl) draw(...arrowKey); else if (arrowKey) move(...arrowKey, e.shiftKey); else if (k === "Enter") edit(); else if (k === "Home") move(0, -cur.c, e.shiftKey); else if (k === "End") move(0, st.cols - cur.c, e.shiftKey); else if (k === "Escape") { anchor = null; mark(); } else return;
      e.preventDefault(); e.stopPropagation();
    });

    blank();
    return {
      // persist 가 아니면 이 브라우저에 남기지 않는다
      open(id, persist) {
        storeKey = persist ? "production-lesson-prog-" + id : null; undo = []; cur = { r: 0, c: 0 }; asking = null; $(".edAsk").hidden = true; say("");
        let data = null;
        if (storeKey) try { data = JSON.parse(localStorage.getItem(storeKey)); } catch { /* 처음부터 */ }
        restore(data); vars();
      },
      render, program, check, refresh: vars,
      empty: () => !st.rows.some(r => r.out),
      take(p) { change(() => { st.board = {}; st.user = {}; load_(p); cur = { r: 0, c: 0 }; }); },
      table: () => ({ board: keysOf().map(k => [getMap()[k] || "", boardName(k), boardDesc(k)]), user: Object.entries(st.user).filter(([, v]) => v.name || v.desc).map(([a, v]) => [a, v.name, v.desc]) })
    };
  }
  g.createEditor = createEditor;
})(globalThis);
