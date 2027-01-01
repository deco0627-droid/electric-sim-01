/* XG5000 프로젝트(.xgwx) 해석기: gzip XML → ProgramData(base64 + bzip2) → 레더 요소.
   위치값 = 줄 × 1024 + x, 한 칸은 x 3만큼 (x = 1, 4, 7 …). 예제 파일을 분석해 알아낸 형식이다. */
(function (g) {
  const CONTACT = { 6: "a", 7: "b", 8: "up", 9: "down" };
  const COILS = { 14: "", 16: "S", 17: "R" };   // 일반, SET, RST
  const LINE1 = 1, LINE = 2, TITLE = 63, NOTE = 64, RUNG = 67;

  async function gunzipFrom(bytes, at) {
    const reader = new Blob([bytes.subarray(at)]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    const parts = [];
    try { for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); } }
    catch (e) { /* gzip 뒤에 다른 데이터가 붙어 있으면 오류가 나지만, 그 전까지 풀린 내용은 쓸 수 있다 */ }
    return new Blob(parts).text();
  }

  async function projectXml(bytes) {
    for (let i = 0; i < bytes.length - 3; i++)
      if (bytes[i] === 31 && bytes[i + 1] === 139 && bytes[i + 2] === 8) {
        const text = await gunzipFrom(bytes, i);
        if (text.includes("<Project")) return text;
      }
    throw new Error("XG5000 프로젝트(.xgwx) 파일이 아니거나 읽을 수 없는 형식입니다");
  }

  function parseProgram(p) {
    const view = new DataView(p.buffer, p.byteOffset, p.byteLength);
    const u32 = i => i >= 0 && i + 4 <= p.length ? view.getUint32(i, true) : 0;
    const at = pos => ({ row: pos >>> 10, col: Math.floor(((pos & 1023) - 1) / 3) });
    const isStr = i => p[i] === 255 && p[i + 1] === 254 && p[i + 2] === 255;
    const text = i => { let s = ""; for (let k = 0; k < p[i + 3]; k++) s += String.fromCharCode(p[i + 4 + 2 * k] | p[i + 5 + 2 * k] << 8); return s; };

    const prog = { contacts: [], wires: [], links: [], outputs: [], comments: [], unknown: [] };
    const strings = [], marks = [];
    for (let i = 0; i < p.length - 3; i++) {
      if (isStr(i)) { strings.push({ i, s: text(i) }); i += 3 + 2 * p[i + 3]; }
      else if (p[i] === 255 && p[i + 1] > 0 && p[i + 1] < 80 && !p[i + 2] && !p[i + 3] && !p[i + 4]) marks.push(i);
    }
    const textAfter = i => { const t = strings.find(x => x.i > i && x.i < i + 24); return t ? t.s : ""; };

    for (const m of marks) {
      const type = p[m + 1], pos = u32(m + 5), here = at(pos);
      if (CONTACT[type]) prog.contacts.push({ ...here, type: CONTACT[type], dev: textAfter(m) });
      else if (type === LINE1) prog.wires.push({ row: here.row, from: here.col, to: here.col + 1 });
      else if (type === LINE) {
        // 시작 위치, 6바이트 0, 끝 위치
        const end = at(u32(m + 15));
        prog.wires.push({ row: here.row, from: here.col, to: (end.row === here.row && end.col >= here.col ? end.col : here.col) + 1 });
      }
      else if (type in COILS) prog.outputs.push({ ...here, kind: "coil", mode: COILS[type], text: textAfter(m) });
      else if (type === TITLE || type === NOTE) prog.comments.push({ row: here.row, title: type === TITLE, text: textAfter(m) });
      else if (type !== RUNG) prog.unknown.push({ ...here, code: type, text: textAfter(m) });
    }

    // 응용 명령(TON, ADD …): 위치값 + 01 00 20 00 00 00 뒤에 "명령,오퍼랜드" 문자열이 온다
    for (const { i, s } of strings) {
      if (!/^[A-Z$][A-Z0-9_$<>=+\-*\/]*,/.test(s)) continue;
      for (let j = i - 6; j >= Math.max(4, i - 24); j--)
        if (p[j] === 1 && !p[j + 1] && p[j + 2] === 32 && !p[j + 3]) {
          prog.outputs.push({ ...at(u32(j - 4)), kind: "func", text: s });
          break;
        }
    }

    for (const { s } of strings) if (/^[<>=]{1,2}[A-Z0-9]*,/.test(s)) prog.unknown.push({ row: 0, col: 0, code: 0, text: s });

    // 세로선: 위쪽 점(x가 3의 배수), 6바이트 0, 아래쪽 점(위 + 1줄 - 1)
    const seen = new Set();
    for (let i = 0; i + 14 <= p.length; i++) {
      const top = u32(i), x = top & 1023;
      if (!x || x % 3 || x > 96 || (top >>> 10) > 20000 || u32(i + 4) !== 0 || p[i + 8] || p[i + 9] || u32(i + 10) !== top + 1023 || seen.has(top)) continue;
      seen.add(top);
      prog.links.push({ row: top >>> 10, at: x / 3 });
    }
    return prog;
  }

  const b64bytes = s => Uint8Array.from(atob(s.replace(/\s+/g, "")), c => c.charCodeAt(0));

  // 변수/설명: "SV…" 뒤로 이름, 영역(P·M), 번호(u32), 형, 설명 순서
  function parseSymbols(xml) {
    const m = xml.match(/<Symbols Count="[1-9]\d*"[^>]*>([^<]+)</);
    if (!m) return [];
    const p = g.bunzip2(b64bytes(m[1])), out = [], strs = [];
    for (let i = 0; i + 3 < p.length; i++) if (p[i] === 255 && p[i + 1] === 254 && p[i + 2] === 255) {
      let t = ""; for (let k = 0; k < p[i + 3]; k++) t += String.fromCharCode(p[i + 4 + 2 * k] | p[i + 5 + 2 * k] << 8);
      strs.push({ t, end: i + 4 + 2 * p[i + 3] }); i += 3 + 2 * p[i + 3];
    }
    for (let k = 0; k + 4 < strs.length; k++) {
      if (!/^SV\d/.test(strs[k].t)) continue;
      const name = strs[k + 1].t, area = strs[k + 2], comment = strs[k + 4].t;
      if (!/^[PMK]$/.test(area.t) || strs[k + 3].t !== "BIT") continue;
      const n = p[area.end] | p[area.end + 1] << 8;
      out.push({ name, comment, addr: area.t + String(n >> 4).padStart(4, "0") + (n & 15).toString(16).toUpperCase() });
    }
    return out;
  }

  async function parseXgwx(bytes) {
    const xml = await projectXml(bytes);
    const programs = [];
    for (const m of xml.matchAll(/<ProgramData[^>]*>([^<]*)</g)) {
      const b64 = m[1].replace(/\s+/g, "");
      if (!b64) continue;
      programs.push(parseProgram(g.bunzip2(b64bytes(b64))));
    }
    return { programs, symbols: parseSymbols(xml) };
  }

  g.parseXgwx = parseXgwx;
})(globalThis);
