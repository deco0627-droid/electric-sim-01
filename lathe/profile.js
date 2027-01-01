/* 공작물의 반지름 윤곽. 칸(격자)이 아니라 직선 토막의 목록이라서 치수가 반올림되지 않는다.
   토막: { a, b: 축 방향 시작·끝(mm), p, q: 그 두 끝의 반지름(mm), s: 표면거칠기 Ra (0 = 안 깎은 면) } */
(function (g) {
  const E = 1e-9;
  class Profile {
    constructor(a, b, r, s = 0) { this.segs = [{ a, b, p: r, q: r, s }]; }
    get left() { return this.segs[0].a; }
    get right() { return this.segs[this.segs.length - 1].b; }
    static val(t, z) { return t.b - t.a < E ? t.p : t.p + (t.q - t.p) * (z - t.a) / (t.b - t.a); }
    // z에서의 반지름. 단이 진 자리에서는 dir 쪽(-1 왼쪽, 1 오른쪽)의 값
    at(z, dir = 1) {
      const S = this.segs;
      if (dir > 0) { for (const t of S) if (z >= t.a - E && z < t.b - E) return Profile.val(t, z); }
      else for (let i = S.length - 1; i >= 0; i--) if (z > S[i].a + E && z <= S[i].b + E) return Profile.val(S[i], z);
      return null;
    }
    each(a, b, fn) { for (const t of this.segs) { const l = Math.max(a, t.a), h = Math.min(b, t.b); if (h - l > E) fn(l, h, Profile.val(t, l), Profile.val(t, h), t.s); } }
    max(a, b) { let m = -Infinity; this.each(a, b, (l, h, p, q) => { m = Math.max(m, p, q); }); return m; }
    min(a, b) { let m = Infinity; this.each(a, b, (l, h, p, q) => { m = Math.min(m, p, q); }); return m; }
    rough(a, b) { let m = 0, raw = false; this.each(a, b, (l, h, p, q, s) => { m = Math.max(m, s); if (!s) raw = true; }); return raw ? null : m; }
    // [a, b] 구간을 r0→r1 직선보다 크지 않게 깎는다. 깎인 단면적을 돌려준다 (dry면 계산만)
    cut(a, b, r0, r1, s, dry) {
      if (b - a < E) return 0;
      let area = 0; const out = [], put = (x, y, p, q, k) => { if (y - x > E) out.push({ a: x, b: y, p, q, s: k }); };
      for (const t of this.segs) {
        const l = Math.max(a, t.a), h = Math.min(b, t.b);
        if (h - l <= E) { out.push(t); continue; }
        const v = z => Profile.val(t, z), w = z => r0 + (r1 - r0) * (z - a) / (b - a);
        const d0 = v(l) - w(l), d1 = v(h) - w(h);
        if (d0 <= E && d1 <= E) { out.push(t); continue; }
        put(t.a, l, t.p, v(l), t.s);
        if (d0 >= -E && d1 >= -E) { area += (d0 + d1) / 2 * (h - l); put(l, h, w(l), w(h), s); }
        else {
          const m = l + (h - l) * d0 / (d0 - d1);
          if (d0 > 0) { area += d0 / 2 * (m - l); put(l, m, w(l), w(m), s); put(m, h, v(m), v(h), t.s); }
          else { area += d1 / 2 * (h - m); put(l, m, v(l), v(m), t.s); put(m, h, w(m), w(h), s); }
        }
        put(h, t.b, v(h), t.q, t.s);
      }
      if (!dry && area > 0) { this.segs = out; this.tidy(); }
      return area;
    }
    // 한 직선 위에 있는 이웃 토막을 합친다
    tidy() {
      const out = [];
      for (const t of this.segs) {
        const u = out[out.length - 1];
        if (u && u.s === t.s && Math.abs(u.q - t.p) < 1e-7) {
          const k = (u.q - u.p) / (u.b - u.a), m = (t.q - t.p) / (t.b - t.a);
          if (Math.abs(k - m) < 1e-6) { out[out.length - 1] = { a: u.a, b: t.b, p: u.p, q: t.q, s: u.s }; continue; }
        }
        out.push(t);
      }
      this.segs = out;
    }
    trim(z) { this.segs = this.segs.filter(t => t.a < z - E).map(t => t.b <= z ? t : { ...t, b: z, q: Profile.val(t, z) }); }
    shift(d) { for (const t of this.segs) { t.a += d; t.b += d; } }
    flip() { this.segs = this.segs.map(t => ({ a: -t.b, b: -t.a, p: t.q, q: t.p, s: t.s })).reverse(); }
    // z에서 dir 쪽으로 가며 test(반지름)가 처음 참이 되는 자리
    edge(z, dir, test) {
      const S = dir > 0 ? this.segs : [...this.segs].reverse();
      for (const t of S) {
        if (dir > 0 ? t.b <= z + E : t.a >= z - E) continue;
        const from = dir > 0 ? Math.max(z, t.a) : Math.min(z, t.b), to = dir > 0 ? t.b : t.a, f = Profile.val(t, from), e = Profile.val(t, to);
        if (test(f)) return from;
        if (test(e)) { let x = from, y = to; for (let i = 0; i < 40; i++) { const m = (x + y) / 2; if (test(Profile.val(t, m))) y = m; else x = m; } return y; }
      }
      return null;
    }
  }
  g.Profile = Profile;
})(globalThis);
