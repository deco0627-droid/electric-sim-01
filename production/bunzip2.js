/* bzip2 압축 풀기 (XG5000 레더 데이터용). CRC 검사는 하지 않고 길이·표 오류만 확인한다. */
(function (g) {
  function bunzip2(src) {
    let pos = 0, buf = 0, n = 0;
    const bit = () => {
      if (!n) { if (pos >= src.length) throw new Error("bzip2: 데이터가 잘렸습니다"); buf = src[pos++]; n = 8; }
      return (buf >> --n) & 1;
    };
    const bits = k => { let v = 0; while (k--) v = v * 2 + bit(); return v; };
    if (bits(24) !== 0x425a68) throw new Error("bzip2 형식이 아닙니다");
    const size = (bits(8) - 48) * 100000, out = [];
    for (;;) {
      const magic = bits(24) * 0x1000000 + bits(24);
      if (magic === 0x177245385090) break;
      if (magic !== 0x314159265359) throw new Error("bzip2: 블록이 손상되었습니다");
      bits(32); bits(1);
      const orig = bits(24), used = [], map16 = bits(16);
      for (let i = 0; i < 16; i++) if (map16 & (0x8000 >> i)) {
        const m = bits(16);
        for (let j = 0; j < 16; j++) if (m & (0x8000 >> j)) used.push(i * 16 + j);
      }
      const groups = bits(3), nsel = bits(15), order = [...Array(groups).keys()], sel = [];
      for (let i = 0; i < nsel; i++) {
        let j = 0; while (bit()) if (++j >= groups) throw new Error("bzip2: 선택표 오류");
        order.unshift(order.splice(j, 1)[0]); sel.push(order[0]);
      }
      const alpha = used.length + 2, tables = [];
      for (let t = 0; t < groups; t++) {
        let len = bits(5); const lens = [];
        for (let s = 0; s < alpha; s++) {
          while (bit()) len += bit() ? -1 : 1;
          if (len < 1 || len > 20) throw new Error("bzip2: 코드 길이 오류");
          lens.push(len);
        }
        const count = Array(21).fill(0), sym = [];
        for (let l = 1; l <= 20; l++) lens.forEach((x, s) => { if (x === l) { count[l]++; sym.push(s); } });
        tables.push({ count, sym });
      }
      const decode = t => {
        let code = 0, first = 0, index = 0;
        for (let l = 1; l <= 20; l++) {
          code |= bit();
          const c = t.count[l];
          if (code - first < c) return t.sym[index + code - first];
          index += c; first = (first + c) * 2; code *= 2;
        }
        throw new Error("bzip2: 허프만 오류");
      };
      const mtf = used.slice(), block = [], eob = alpha - 1;
      let run = 0, mul = 1;
      for (let i = 0, table; ; i++) {
        if (i % 50 === 0) table = tables[sel[i / 50]];
        const s = decode(table);
        if (s < 2) { run += (s + 1) * mul; mul *= 2; continue; }
        if (run) { if (block.length + run > size) throw new Error("bzip2: 블록 초과"); while (run) { block.push(mtf[0]); run--; } mul = 1; }
        if (s === eob) break;
        const v = mtf.splice(s - 1, 1)[0]; mtf.unshift(v); block.push(v);
        if (block.length > size) throw new Error("bzip2: 블록 초과");
      }
      const cnt = Array(256).fill(0), next = new Int32Array(block.length);
      block.forEach(c => cnt[c]++);
      for (let i = 0, sum = 0; i < 256; i++) { const c = cnt[i]; cnt[i] = sum; sum += c; }
      block.forEach((c, i) => { next[cnt[c]++] = i; });
      let p = next[orig], last = -1, same = 0;
      for (let i = 0; i < block.length; i++) {
        const c = block[p]; p = next[p];
        if (same === 4) { for (let k = 0; k < c; k++) out.push(last); same = 0; continue; }
        out.push(c);
        same = c === last ? same + 1 : 1; last = c;
      }
    }
    return Uint8Array.from(out);
  }
  g.bunzip2 = bunzip2;
})(globalThis);
