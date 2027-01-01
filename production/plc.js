/* 해석한 레더를 XG5000처럼 위에서부터 한 단(rung)씩 스캔해서 실행한다 */
(function (g) {
  // XGK 기본 설정 가정: T0000~T0499 100ms, T0500~T0999 10ms, T1000 이상 1ms
  const unit = n => n < 500 ? 100 : n < 1000 ? 10 : 1;
  const CLOCK = [20, 100, 200, 1000, 2000, 10000, 20000, 60000];   // F0090 ~ F0097
  const SUPPORTED = /^(TON|TOFF|TMR|CTU|CTR|MOV|INC|DEC|ADD|SUB|MUL|DIV|BSET|BRST|FMOV|END|NOP)P?$/;

  // 비교 접점: dev = ">=,D00000,5"
  const COMPARE = { "=": (a, b) => a === b, "<>": (a, b) => a !== b, ">": (a, b) => a > b, "<": (a, b) => a < b, ">=": (a, b) => a >= b, "<=": (a, b) => a <= b };

  // 세로선으로 이어진 줄끼리 한 단으로 묶는다
  function rungs(prog) {
    const parent = [], find = r => parent[r] === undefined || parent[r] === r ? r : (parent[r] = find(parent[r]));
    for (const v of prog.links) { const a = find(v.row), b = find(v.row + 1); parent[Math.max(a, b)] = Math.min(a, b); }
    const map = new Map();
    const get = r => { const k = find(r); if (!map.has(k)) map.set(k, { rows: new Set(), edges: {}, links: {}, outputs: [] }); const u = map.get(k); u.rows.add(r); return u; };
    const edge = (u, r, b, e) => (u.edges[r + ":" + b] = u.edges[r + ":" + b] || []).push(e);
    prog.contacts.forEach((c, i) => edge(get(c.row), c.row, c.col, { to: c.row + ":" + (c.col + 1), contact: i }));
    for (const w of prog.wires) for (let b = w.from; b < w.to; b++) edge(get(w.row), w.row, b, { to: w.row + ":" + (b + 1) });
    for (const v of prog.links) {
      const u = get(v.row); u.rows.add(v.row + 1);
      edge(u, v.row, v.at, { to: (v.row + 1) + ":" + v.at }); edge(u, v.row + 1, v.at, { to: v.row + ":" + v.at });
    }
    prog.outputs.forEach((o, i) => get(o.row).outputs.push(i));
    const list = [...map.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
    list.forEach(u => u.outputs.sort((a, b) => prog.outputs[a].row - prog.outputs[b].row));
    return list;
  }

  function createPlc(prog) {
    const list = rungs(prog), bit = {}, word = {}, timers = {}, counters = {};
    const prev = [], was = [];   // 접점의 지난 값, 출력의 지난 전원
    const live = { node: new Set(), contact: [], out: [] };
    let time = 0;

    const isWordArea = d => /^[DRN]/.test(d);
    const bitsOf = (d, i) => d[0] + String(parseInt(d.slice(1, 5), 10) + (i >> 4)).padStart(4, "0") + (i & 15).toString(16).toUpperCase();
    const bitAdd = (d, i) => bitsOf(d, parseInt(d.slice(5), 16) + i);
    const read = s => {
      if (/^-?\d+$/.test(s)) return +s;
      if (/^H[0-9A-F]+$/.test(s)) return parseInt(s.slice(1), 16);
      if (isWordArea(s)) return word[s] || 0;
      if (/^[TC]/.test(s)) return Math.floor((s[0] === "T" ? (timers[s]?.ms || 0) / unit(+s.slice(1)) : counters[s]?.n || 0));
      let v = 0; for (let i = 0; i < 16; i++) v |= (bit[bitsOf(s, i)] ? 1 : 0) << i;
      return v;
    };
    const write = (d, v) => {
      if (isWordArea(d)) word[d] = v | 0;
      else for (let i = 0; i < 16; i++) bit[bitsOf(d, i)] = !!(v >> i & 1);
    };
    const contactValue = dev => {
      const clk = /^F0009([0-7])$/.exec(dev);
      if (clk) return time % CLOCK[clk[1]] < CLOCK[clk[1]] / 2;
      if (dev === "F00099") return true;
      return !!bit[dev];
    };

    function run(i, power) {
      const o = prog.outputs[i], rise = power && !was[i];
      was[i] = power;
      if (o.kind === "coil") {
        const dev = o.text;
        if (o.mode === "R") {
          if (power) { if (timers[dev]) timers[dev].ms = 0; if (counters[dev]) counters[dev].n = 0; bit[dev] = false; }
        } else if (o.mode === "S") { if (power) bit[dev] = true; }
        else bit[dev] = power;
        live.out[i] = o.mode ? power : bit[dev];
        return;
      }
      const [name, a, b, c] = o.text.split(",");
      live.out[i] = power;
      if (name === "TON" || name === "TOFF" || name === "TMR") {
        const t = timers[a] = timers[a] || { ms: 0 }, set = t.set = read(b) * unit(+a.slice(1));
        if (name === "TOFF") {
          if (power) { t.ms = 0; t.used = true; bit[a] = true; }
          else if (bit[a]) { t.ms = Math.min(set, t.ms + t.dt); if (t.ms >= set) bit[a] = false; }
        } else {
          if (power) t.ms = Math.min(set, t.ms + t.dt);
          else if (name === "TON") t.ms = 0;
          bit[a] = t.ms >= set && (power || name === "TMR");
        }
        return;
      }
      if (name === "CTU" || name === "CTR") {
        const k = counters[a] = counters[a] || { n: 0 };
        k.set = read(b);
        if (rise) k.n = name === "CTR" && k.n >= read(b) ? 1 : k.n + 1;
        bit[a] = k.n >= read(b) && k.n > 0;
        return;
      }
      if (!SUPPORTED.test(name)) return;
      const pulse = name.length > 3 && name.endsWith("P"), base = pulse ? name.slice(0, -1) : name;
      if (pulse ? !rise : !power) return;
      if (base === "MOV") write(b, read(a));
      else if (base === "INC") write(a, read(a) + 1);
      else if (base === "DEC") write(a, read(a) - 1);
      else if (base === "ADD") write(c, read(a) + read(b));
      else if (base === "SUB") write(c, read(a) - read(b));
      else if (base === "MUL") write(c, read(a) * read(b));
      else if (base === "DIV") { if (read(b)) write(c, Math.trunc(read(a) / read(b))); }
      else if (base === "BSET" || base === "BRST") for (let n = 0; n < read(b); n++) bit[bitAdd(a, n)] = base === "BSET";
      else if (base === "FMOV") for (let n = 0; n < read(c); n++) write(b[0] + String(+b.slice(1) + n).padStart(b.length - 1, "0"), read(a));
    }

    function scan(ms) {
      time += ms;
      for (const t of Object.values(timers)) t.dt = ms;
      prog.outputs.forEach(o => { if (o.kind === "func" && /^(TON|TOFF|TMR),/.test(o.text)) { const a = o.text.split(",")[1]; (timers[a] = timers[a] || { ms: 0 }).dt = ms; } });
      live.node.clear();
      for (const u of list) {
        // 이 단의 접점 값을 먼저 정한 뒤, 왼쪽 모선에서 전원이 닿는 곳을 찾는다
        for (const edges of Object.values(u.edges)) for (const e of edges) if (e.contact !== undefined) {
          const c = prog.contacts[e.contact], v = contactValue(c.dev), old = !!prev[e.contact];
          live.contact[e.contact] = c.type === "a" ? v : c.type === "b" ? !v : c.type === "up" ? v && !old : !v && old;
          prev[e.contact] = v;
          if (c.type === "cmp") { const [op, x, y] = c.dev.split(","); live.contact[e.contact] = COMPARE[op](read(x), read(y)); }
        }
        const q = [...u.rows].map(r => r + ":0"), on = new Set(q);
        while (q.length) for (const e of u.edges[q.pop()] || []) {
          if (e.contact !== undefined && !live.contact[e.contact]) continue;
          if (!on.has(e.to)) { on.add(e.to); q.push(e.to); }
        }
        on.forEach(n => live.node.add(n));
        for (const i of u.outputs) run(i, on.has(prog.outputs[i].row + ":" + prog.outputs[i].col));
      }
    }

    const unsupported = [...new Set(prog.outputs.filter(o => o.kind === "func" && !SUPPORTED.test(o.text.split(",")[0])).map(o => o.text.split(",")[0]))];
    // 타이머·카운터의 현재값/설정값 (화면 표시용)
    const value = d => d.includes(" ") || d[0] === "D" ? d.split(" ").map(x => x[0] === "D" ? `${x}=${word[x] || 0}` : value(x)).join("  ") : timers[d] ? `${(timers[d].ms / 1000).toFixed(1)}/${((timers[d].set || 0) / 1000).toFixed(1)}초` : counters[d] ? `${counters[d].n}/${counters[d].set ?? "?"}회` : "";
    return { bit, word, live, scan, unsupported, value };
  }

  g.createPlc = createPlc;
})(globalThis);
