/* 범용 선반 계산부 (화면과 무관).
   좌표(mm): z = 척 조(jaw) 앞면이 0, 심압대 쪽이 +.  x = 주축 중심이 0, 작업자 쪽이 + (반지름).
   DRO의 X는 지름, Z는 단면이 0이고 척 쪽이 −. */
(function (g) {
  const Profile = g.Profile, rad = Math.PI / 180;
  const RPMS = [45, 70, 110, 180, 280, 450, 710, 1120, 1800], FEEDS = [0.05, 0.1, 0.15, 0.2, 0.3], PITCHES = [1.5, 2, 3];
  // ex: 선팽창계수(1/K), heat: 부피 열용량(J/mm³K), hot: 마른 절삭에서 날끝 온도의 기준(℃)
  // vc: 초경 바이트의 교육용 절삭속도(m/min), hss: 드릴용, kc: 비절삭저항(N/mm²), e: 탄성계수
  const MATS = {
    steel: { name: "기계구조용 탄소강 SM45C", short: "SM45C", vc: 100, hss: 25, kc: 2000, e: 205000, ex: 11.7e-6, heat: 0.00382, hot: 600 },
    alu: { name: "알루미늄 합금 A6061", short: "A6061", vc: 250, hss: 70, kc: 700, e: 69000, ex: 23.6e-6, heat: 0.00242, hot: 330 },
    brass: { name: "황동 C3604", short: "C3604", vc: 180, hss: 55, kc: 900, e: 100000, ex: 20.5e-6, heat: 0.00323, hot: 340 }
  };
  // env: 날끝에서 본 날 모양 [z0, z1, r0, r1]. off: 공구를 바꿨을 때 날끝이 놓이는 차이
  const TOOLS = {
    turn: { name: "외경·단면 바이트", env: [[0, 20, 0, 2.8]], off: [0, 0], vk: 1, feed: 0.2 },
    groove: { name: "홈·절단 바이트 (폭 3)", env: [[0, 3, 0, 0]], off: [1.3, -4.2], vk: 0.6, feed: 0.06 },
    chamfer: { name: "45° 모따기 바이트", env: [[-8, 0, 8, 0], [0, 8, 0, 8]], off: [-0.8, 2.5], vk: 0.7, feed: 0.1 },
    thread: { name: "60° 나사 바이트", env: [[-2, 0, 3.464, 0], [0, 2, 0, 3.464]], off: [0.6, 3.1], vk: 0.25, feed: 0.1 },
    bore: { name: "내경(보링) 바이트", env: [[0, 18, 0, 2.5]], off: [-2, -30], vk: 0.7, feed: 0.1, inner: true }
  };
  const TAILS = {
    center: { name: "회전 센터" }, cdrill: { name: "센터 드릴", d: 10, half: 30, feed: 0.08, size: 4 },
    d10: { name: "드릴 φ10", d: 10, half: 59, feed: 0.15, size: 10 }, d18: { name: "드릴 φ18", d: 18, half: 59, feed: 0.2, size: 18 }
  };
  const RA = [0.4, 0.8, 1.6, 3.2, 6.3, 12.5, 25];
  const PPE = [
    { key: "glasses", name: "보안경", good: true, start: false, why: "칩이 눈으로 튑니다." },
    { key: "shoes", name: "안전화", good: true, start: false, why: "공작물과 척은 무겁습니다." },
    { key: "suit", name: "몸에 맞는 작업복 (소매 단추 채움)", good: true, start: false, why: "헐렁한 소매는 척에 감깁니다." },
    { key: "hair", name: "긴 머리 묶고 모자 안으로", good: true, start: false, why: "머리카락이 회전체에 말려 듭니다." },
    { key: "gloves", name: "면장갑", good: false, start: true, why: "선반에서 장갑은 금지입니다. 손까지 말려 들어갑니다." },
    { key: "chain", name: "목걸이·반지·손목시계", good: false, start: true, why: "걸리면 손가락을 크게 다칩니다." }
  ];
  const r3 = v => Math.round(v * 1000) / 1000;

  const THIRD = Math.PI * 2 / 3;
  class Lathe {
    constructor() {
      this.say = () => {};                                  // (종류, 글) 화면이 가져간다: ok · warn · bad · accident
      this.ppe = Object.fromEntries(PPE.map(p => [p.key, p.start]));
      this.gate = false; this.power = false; this.estop = true; this.guard = false; this.light = false;
      this.rpmSet = 180; this.lever = 0; this.rpm = 0; this.brake = false; this.angle = 0; this.index = null;
      this.coolant = false; this.feedSet = 0.2; this.pitchSet = 0; this.feed = null; this.halfNut = false; this.fine = false;
      this.tool = null; this.height = { turn: -1.4, groove: 0, chamfer: 0, thread: 0, bore: 0 };
      this.cx = 75; this.cz = 190; this.cc = 0; this.alpha = 0; this.hand = {};
      this.dro = {}; for (const k in TOOLS) this.dro[k] = { x: 7.315, z: -212.64, okX: false, okZ: false };
      this.stopZ = null; this.stopX = null;
      this.tail = { pos: 620, quill: 0, tool: null, clamp: false };
      this.work = null; this.torque = 0; this.key = false; this.runout = 0; this.checked = false;
      this.temp = 20; this.edge = 20; this.heatIn = 0; this.tank = 80; this.open = { drawer: null, cab1: false, cab2: false };   // 공작물·날끝 온도(℃), 절삭유 탱크(%), 열린 서랍과 문
      this.wear = {}; this.broken = {}; this.deep = 0;
      this.chips = 0; this.cut = null; this.speed = 1; this.time = 0; this.version = 0;
      this.log = []; this.score = 100; this.accident = null; this.last = {}; this.measured = 0; this.measuredAt = {};
    }
    warn(code, text, minus = 0) {
      if (this.time - (this.last[code] ?? -99) < 4) return;
      this.last[code] = this.time;
      if (minus) { this.score = Math.max(0, this.score - minus); this.log.push({ text, minus }); }
      this.say(minus ? "bad" : "warn", text);
    }
    crash(kind, title, text) {
      this.accident = { kind, title, text }; this.score = Math.max(0, this.score - 20); this.log.push({ text: title, minus: 20 });
      this.estop = true; this.lever = 0; this.feed = null; this.halfNut = false; this.hand = {}; this.coolant = false;
      this.say("accident", title);
    }
    get wet() { return this.coolant && this.power && this.tank > 0; }
    get tidy() { return this.open.drawer === null && !this.open.cab1 && !this.open.cab2; }
    // 지금 온도에서 지름 d가 20 ℃일 때보다 얼마나 늘어나 있는지
    swell(d) { return this.work ? d * MATS[this.work.mat].ex * (this.temp - 20) : 0; }
    get running() { return this.rpm > 3; }
    get ppeOk() { return PPE.every(p => this.ppe[p.key] === p.good); }

    /* ── 전원과 주축 ── */
    setPower(on) { if (!on && this.running) this.warn("poweroff", "주축을 먼저 세우고 전원을 끄세요."); this.power = on; if (!on) { this.lever = 0; this.feed = null; this.coolant = false; } }
    setEstop(on) { this.estop = on; if (on) { this.lever = 0; this.feed = null; this.halfNut = false; this.coolant = false; this.hand = {}; } }
    setGuard(shut) { if (!shut && this.running) { this.warn("guard", "회전 중에 척 커버를 열면 안 됩니다. 연동 스위치가 주축을 세웠습니다.", 5); this.lever = 0; this.feed = null; } this.guard = shut; }
    setRpm(v) { if (this.running) return this.warn("gear", "도는 중에 변속하면 기어 이가 상합니다. 주축을 세우고 바꾸세요.", 3); this.rpmSet = v; }
    setLever(d) {
      if (d === 0) { this.lever = 0; this.feed = null; return; }
      if (d === this.lever) return;
      if (this.running && d !== Math.sign(this.dir || d)) return this.warn("plug", "도는 중에 반대로 걸지 마세요. 완전히 멈춘 뒤 역회전합니다.", 5);
      if (!this.power) return this.warn("nopower", "주전원이 꺼져 있습니다.");
      if (this.estop) return this.warn("noestop", "비상정지 버튼이 눌려 있습니다. 오른쪽으로 돌려 풀어 주세요.");
      if (!this.ppeOk) { const p = PPE.find(p => this.ppe[p.key] !== p.good); return this.warn("ppe", `멈춰! ${p.name}${p.good ? " 착용부터!" : "부터 빼세요!"} ${p.why}`, 5); }
      if (this.key) return this.crash("key", "척 핸들이 날아갔습니다", "척 핸들을 꽂은 채 주축을 돌리면 핸들이 튀어 나가 사람을 칩니다. 선반의 대표적인 사고입니다. 척 핸들은 조이고 나면 손에서 놓기 전에 먼저 뽑습니다.");
      if (this.work && this.torque < 60) return this.crash("loose", "공작물이 튀어 나갔습니다", "척을 덜 조인 채 돌리면 원심력과 절삭력 때문에 공작물이 빠져나옵니다. 척 핸들로 끝까지 조이고, 손으로 돌려 흔들림을 확인한 뒤 돌립니다.");
      if (!this.guard) return this.warn("noguard", "척 커버가 열려 있어 연동 스위치가 기동을 막았습니다. 커버를 닫으세요.");
      if (!this.gate) this.warn("gate", "안전 펜스 출입문을 닫고 작업하세요.", 3);
      if (this.work && this.work.grip < 25) this.warn("grip", "척에 물린 길이가 짧습니다. 25 mm 이상 물리세요.", 3);
      if (this.tool && this.tipNear()) return this.warn("near", "바이트가 공작물에 닿아 있습니다. 떼어 놓고 돌리세요.");
      if (!this.tidy) this.warn("untidy", "열린 서랍과 문은 닫고 작업하자. 걸려 넘어진다.");
      this.lever = d; this.dir = d;
    }

    /* ── 척과 공작물 ── */
    still(what) { if (this.running) { this.warn("spin-" + what, `주축이 도는 중에 ${what} 작업을 하면 안 됩니다. 완전히 멈춘 뒤에 하세요.`, 10); return false; } return true; }
    // 척 핸들 구멍은 120°마다 하나씩, 세 개다. 손으로 돌려 구멍을 위로 맞춘다
    turnChuck(n = 1) { if (!this.still("척")) return; if (this.key) return this.warn("keyturn", "척 핸들을 뽑고 척을 돌리세요."); this.index = (Math.round(this.angle / THIRD) + n) * THIRD; }
    setKey(on) { if (!this.still("척")) return; if (on && this.guard) return this.warn("keyguard", "척 커버를 열어야 척 핸들을 꽂을 수 있습니다."); if (on && !this.key && this.index === null) this.index = Math.round(this.angle / THIRD) * THIRD; this.key = on; }
    load(mat, D, L, S) {
      if (!this.still("공작물 물리기")) return false;
      if (this.torque > 0) { this.warn("tight", "척이 조여 있습니다. 먼저 풀어 주세요."); return false; }
      const o = new Profile(S - L, S, D / 2), i = new Profile(S - L, S, 0), t = new Profile(S - L, S, 999);
      this.work = { mat, D, L, o, i, t, pitch: 0, face: 0, flipped: false, get S() { return this.o.right; }, get grip() { return -this.o.left; } };
      this.temp = 20; this.runout = 0.12 + (Math.sin(D * 7 + L + this.time) + 1) * 0.05; this.checked = false; this.version++;
      return true;
    }
    unload() { if (!this.still("공작물 빼기")) return; if (this.work && this.temp > 45) return this.warn("hot", `공작물이 ${this.temp.toFixed(0)} ℃로 뜨겁습니다. 식을 때까지 기다리거나 절삭유로 식히세요.`); if (this.torque > 0) return this.warn("tight", "척 핸들로 먼저 풀어 주세요."); this.work = null; this.version++; }
    stickout(S) {
      const w = this.work; if (!w || this.torque > 0) return this.warn("tight", "척을 풀어야 공작물을 밀거나 뺄 수 있습니다.");
      const d = S - w.S; for (const p of [w.o, w.i, w.t]) p.shift(d); this.version++; this.lostZero();
    }
    flip(S) {
      const w = this.work; if (!w || !this.still("돌려 물리기")) return;
      if (this.torque > 0) return this.warn("tight", "척을 풀어야 돌려 물릴 수 있습니다.");
      for (const p of [w.o, w.i, w.t]) { p.flip(); p.shift(S - p.right); }
      w.flipped = !w.flipped; w.face = 0; this.runout = 0.09; this.checked = false; this.version++; this.lostZero();
    }
    lostZero() { for (const k in this.dro) this.dro[k].okZ = false; }
    tighten(d) {
      if (!this.key) return this.warn("nokey", "척 핸들을 먼저 꽂으세요.");
      if (!this.work && d > 0) return this.warn("nowork", "공작물을 먼저 척에 넣으세요.");
      this.torque = Math.max(0, Math.min(100, this.torque + d));
    }
    tap() { if (!this.still("흔들림 확인")) return; if (this.torque < 60) return this.warn("tapfirst", "척을 조인 다음 흔들림을 봅니다."); this.runout = this.checked ? Math.max(0.01, this.runout * 0.4) : this.runout; this.checked = true; }

    /* ── 공구대 ── */
    setTool(k) {
      if (!this.still("공구 교환")) return;
      if (this.tool && k && this.tipClear() < 5) return this.warn("toolnear", "공구대를 공작물에서 5 mm 이상 떼고 공구를 바꾸세요.");
      this.tool = k; this.broken[k] = false; this.wear[k] = 0; this.feed = null;
    }
    setHeight(v) { if (this.tool && this.still("공구 높이 조정")) this.height[this.tool] = r3(v); }
    setAlpha(deg) { if (this.running) return this.warn("alpha", "주축을 세우고 각도를 맞추세요."); const t = this.tip(); this.alpha = Math.max(-60, Math.min(60, deg)); const n = this.tip(); this.cx += t.x - n.x; this.cz += t.z - n.z; }
    tip() { const o = this.tool ? TOOLS[this.tool].off : [0, 0], a = this.alpha * rad; return { x: this.cx + this.cc * Math.sin(a) + o[0], z: this.cz - this.cc * Math.cos(a) + o[1] }; }
    tipClear() { const w = this.work, t = this.tip(); return w ? Math.max(t.x - w.o.max(w.o.left, w.S), t.z - w.S) : 99; }
    tipNear() { const t = this.tip(), w = this.work; return !!w && this.removal(t.x - 0.0008, t.z - 0.0008) > 0; }

    /* ── DRO ── */
    read() { const t = this.tip(), d = this.dro[this.tool || "turn"]; return { x: 2 * t.x + d.x, z: t.z + d.z, okX: d.okX, okZ: d.okZ }; }
    setDro(axis, value) {
      if (!this.tool) return this.warn("notool", "공구를 먼저 끼우세요.");
      const t = this.tip(), d = this.dro[this.tool], k = axis === "x" ? 2 : 1;
      d[axis] = value - k * t[axis]; d[axis === "x" ? "okX" : "okZ"] = true;
      // 기준 공구를 맞추면 공구 길이가 등록된 나머지 공구도 함께 맞는다
      if (this.tool === "turn") for (const n in this.dro) if (n !== "turn") { this.dro[n][axis] = d[axis]; this.dro[n][axis === "x" ? "okX" : "okZ"] = true; }
      this.hand = {};
    }

    /* ── 손 이송 ── axis: x(지름) z c(복식) q(심압축) t(심압대) */
    pos(axis) { return axis === "c" ? this.cc : axis === "q" ? this.tail.quill : axis === "t" ? this.tail.pos : axis === "x" ? this.read().x : this.read().z; }
    jog(axis, d) { this.goTo(axis, r3((this.hand[axis] ?? this.pos(axis)) + d)); }
    goTo(axis, v) {
      if (this.accident) return;
      if (this.feed && (axis === "x" || axis === "z")) { if (this.feed.axis === axis) return this.warn("feeding", "자동 이송이 걸려 있습니다. 이송 레버를 먼저 푸세요."); }
      if (axis === "t" && this.tail.clamp) return this.warn("tclamp", "심압대 고정 레버를 풀어야 움직입니다.");
      if (axis === "q" && !this.tail.clamp) return this.warn("tfree", "심압대를 베드에 고정한 뒤 심압축을 내미세요.");
      if (axis === "q") v = Math.max(0, Math.min(150, v)); if (axis === "t") v = Math.max(20, Math.min(900, v)); if (axis === "c") v = Math.max(0, Math.min(90, v));
      this.hand[axis] = v;
    }

    /* ── 자동 이송 ── */
    engage(axis, dir) {
      if (!axis) { this.feed = null; return; }
      if (this.halfNut) return this.warn("both", "하프 너트와 자동 이송은 함께 걸 수 없습니다.");
      if (!this.feedSet) return this.warn("nofeed", "이송 기어가 나사 쪽에 있습니다. 이송량을 고르세요.");
      if (!this.running) return this.warn("feedstill", "자동 이송은 주축이 돌아야 움직입니다.");
      this.hand = {}; this.feed = { axis, dir };
    }
    setFeed(v) { if (this.feed || this.halfNut) return this.warn("fgear", "이송을 풀고 바꾸세요."); this.feedSet = v; this.pitchSet = 0; }
    setPitch(v) { if (this.feed || this.halfNut) return this.warn("fgear", "이송을 풀고 바꾸세요."); this.pitchSet = v; this.feedSet = 0; }
    setHalfNut(on) {
      if (!on) { this.halfNut = false; return; }
      if (this.feed) return this.warn("both", "하프 너트와 자동 이송은 함께 걸 수 없습니다.");
      if (!this.pitchSet) return this.warn("nopitch", "이송 기어를 나사 피치로 바꾼 뒤 하프 너트를 넣으세요.");
      this.hand = {}; this.halfNut = true;
    }

    /* ── 심압대 ── */
    setTail(k) { if (!this.still("심압대 공구 교환")) return; if (this.tail.quill > 0.01) return this.warn("quill", "심압축을 끝까지 당긴 뒤 공구를 바꾸세요."); this.tail.tool = k; }
    setClamp(on) { if (!on && this.tail.quill > 0.01) return this.warn("quill", "심압축을 당긴 다음 고정을 푸세요."); this.tail.clamp = on; }
    tailTip() { return this.tail.pos - this.tail.quill; }
    get supported() { const w = this.work; return !!w && this.tail.tool === "center" && this.tail.clamp && Math.abs(this.tailTip() - this.holeEnd()) < 0.02 && this.tailTip() < w.S - 1; }
    holeEnd() { const w = this.work, e = w.i.edge(w.S - 1e-6, -1, v => v > -1e-6); return e === null ? w.i.left : e; }

    /* ── 절삭 ── */
    lines(x, z, k = 0) {
      const t = TOOLS[this.tool], r = Math.hypot(Math.max(x, 0), this.height[this.tool]);
      return t.env.map(([a, b, p, q]) => t.inner ? [z + a, z + b, -(r - p) + k, -(r - q) + k] : [z + a, z + b, r + p + k, r + q + k]);
    }
    body() { return TOOLS[this.tool].inner ? this.work.i : this.work.o; }
    removal(x, z, x0 = x, z0 = z) {
      if (!this.work || !this.tool) return 0;
      if (TOOLS[this.tool].inner && (z >= this.work.S || x > this.work.o.max(this.work.o.left, this.work.S))) return 0;       // 보링 바가 공작물 밖에 있다
      const P = this.body(); let n = 0;
      if (this.tool === "thread" && this.halfNut) { const r = Math.hypot(Math.max(x, 0), this.height.thread), a = Math.min(z, z0), b = Math.max(z, z0), w = this.work; w.o.each(a, b, (l, h, p, q) => { n += Math.max(0, Math.min(p, w.t.max(l, h)) - r) * (h - l); }); return n; }
      for (const l of this.lines(x, z)) n += P.cut(...l, 1, true);
      const e = this.lines(x, z)[0], s = this.lines(x0, z0)[0], k = TOOLS[this.tool].env[0][0] < 0;
      if (Math.abs(z - z0) > 1e-9) { const a = k ? [x, z, e[3]] : [x, z, e[2]], b = k ? [x0, z0, s[3]] : [x0, z0, s[2]], [u, v] = z < z0 ? [a, b] : [b, a]; n = Math.max(n, P.cut(u[1], v[1], u[2], v[2], 1, true)); }
      return n;
    }
    // 지금 위치에서 (dx, dz)만큼 날끝을 옮긴다. 옮긴 비율(0~1)을 돌려준다
    move(dx, dz, dt, manual) {
      const w = this.work, t = this.tip(), dist = Math.hypot(dx, dz);
      if (!dist || !this.tool) return 1;
      let x = t.x + dx, z = t.z + dz;
      const T = TOOLS[this.tool];
      if (z < 2 && x < 100 && dz <= 0 && !T.inner) {
        if (this.running) { this.crash("chuck", "바이트가 척에 부딪혔습니다", "왕복대를 너무 왼쪽으로 보내 회전하는 척 조에 바이트가 부딪혔습니다. 가공을 시작하기 전에 왕복대를 끝까지 보내 보고, 자동 이송에는 Z 정지 값을 꼭 넣습니다."); return 0; }
        this.warn("jaw", "척 조에 닿겠습니다. 공작물을 더 길게 물리거나 왕복대를 멈추세요."); return 0;
      }
      if (x < -0.6) { this.warn("center", "날끝이 주축 중심까지 왔습니다."); return 0; }
      if (this.tail.tool && z > this.tailTip() + 1 && x < 9 && w && z > w.S) { this.warn("tailhit", "심압대에 부딪히겠습니다. 심압대를 뒤로 빼세요."); return 0; }
      if (!w) return 1;
      if (T.inner && z < w.S) {
        const R = w.o.max(Math.max(z, w.o.left), w.S); if (x > R) { if (x - 14 < R) { this.warn("narrow", "보링 바가 공작물 바깥에 부딪히겠습니다."); return 0; } return 1; }
        const hole = -w.i.max(Math.max(z, w.i.left), w.S);
        if (hole < 14 - x) { this.warn("narrow", hole < 1 ? "구멍 바닥입니다. 더 들어가면 보링 바가 부러집니다." : "구멍이 좁아 보링 바가 들어가지 않습니다. 드릴로 먼저 넓히세요."); return 0; }
      }
      let k = 1, area = this.removal(x, z, t.x, t.z);
      if (area < 1e-9) return 1;
      const revs = this.rpm / 60 * dt;
      if (this.rpm < 20 || this.dir < 0) {
        // 멈춘 공작물에 닿으면 그 자리에서 선다 (0점 잡을 때 쓸 수 있다)
        let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (this.removal(t.x + dx * m, t.z + dz * m, t.x, t.z) > 1e-9) b = m; else a = m; }
        this.warn("touch", this.dir < 0 && this.rpm >= 20 ? "역회전에서는 깎을 수 없습니다. 날이 상합니다." : "날끝이 공작물에 닿았습니다. 더 밀면 날이 깨집니다.");
        return a < 1e-6 ? 0 : a * 0.99999;
      }
      if (this.broken[this.tool]) { this.warn("brokentool", "날이 부러졌습니다. 주축을 세우고 공구를 새 날로 바꾸세요."); return 0; }
      if (manual) { const lim = (this.fine ? 0.05 : T.feed) * revs; if (dist > lim) { k = lim / dist; x = t.x + dx * k; z = t.z + dz * k; area = this.removal(x, z, t.x, t.z); } }
      const go = dist * k, f = go / revs, m = MATS[w.mat], rNow = Math.max(2, T.inner ? x : w.o.max(Math.min(z, t.z), Math.max(z, t.z) + 3) || x), vc = 2 * Math.PI * Math.max(x, 1) * this.rpm / 1000, axial = Math.abs(dz) >= Math.abs(dx);
      const ap = area / go;
      if (this.tool === "thread" && this.halfNut) {
        const over = w.o.max(Math.min(z, t.z), Math.max(z, t.z)) - x;
        if (over > 3.2) { this.broken.thread = true; this.crash("thread", "나사 바이트가 어깨에 부딪혔습니다", "나사 깎기에서는 왕복대가 빠르게 움직입니다. 릴리프 홈에서 하프 너트를 바로 풀어야 합니다. 회전수를 낮추거나 Z 정지 값을 넣고 연습하세요."); return 0; }
        if (ap > 0.5) this.warn("tdeep", "나사를 한 번에 너무 깊이 깎습니다. 지름으로 0.8 mm 아래로 나눠 깎으세요.");
        const r = Math.hypot(x, this.height.thread);
        w.o.each(Math.min(z, t.z), Math.max(z, t.z), (l, h, p) => { if (p > r) w.t.cut(l, h, r, r, 1.6); });
        w.pitch = this.pitchSet; this.noteCut(area, ap, f, vc, 1.6); return k;
      }
      // 어깨 벽을 살짝 다듬는 것은 괜찮지만, 깊은 절삭이 1 mm 넘게 이어지면 날이 못 버틴다
      const deepest = this.tool === "groove" ? 4 : 5;
      this.deep = ap > deepest ? this.deep + go : 0;
      const F = m.kc * Math.min(ap, 6) * f, kW = F * vc / 60000;
      if (this.deep > 1 || F > 4200) { this.broken[this.tool] = true; this.deep = 0; this.crash("tool", "바이트가 부러졌습니다", `한 번에 너무 많이 깎았습니다 (절삭 깊이 ${ap.toFixed(1)} mm). 거친 절삭은 지름으로 2~4 mm씩, 다듬질은 0.2 mm쯤 남겨서 깎습니다.`); return 0; }
      if (kW > 5.5) { this.warn("load", "모터가 과부하로 멈췄습니다. 절삭 깊이나 이송을 줄이세요.", 3); this.lever = 0; this.feed = null; }
      const best = m.vc * T.vk;
      if (vc > best * 1.9) { this.wear[this.tool] = (this.wear[this.tool] || 0) + go / 60; this.warn("fast", `절삭속도 ${vc.toFixed(0)} m/min은 너무 빠릅니다. 날이 빨리 닳습니다.`); if (this.wear[this.tool] > 1) { this.broken[this.tool] = true; this.warn("worn", "날이 다 닳았습니다. 공구를 새 날로 바꾸세요."); } }
      // 절삭력이 공구대와 공작물을 밀어내는 양 → 굵게 깎으면 지름이 조금 크게 남는다
      let bend = 0; const slim = w.S / (2 * w.o.at(Math.max(0.5, w.S / 2)));
      if (axial) {
        const Fr = F * 0.4, D = 2 * rNow, I = Math.PI * D ** 4 / 64, L = w.S, a = Math.max(0, Math.min(z, L)), b = L - a;
        bend = Fr / 40000 + (T.inner ? Fr / 15000 : this.supported ? Fr * a ** 3 * b * b * (3 * L + b) / (12 * m.e * I * L ** 3) : Fr * a ** 3 / (3 * m.e * I));
        bend = Math.floor(bend * 2000 + 1e-6) / 2000;
      }
      // 더운 공작물은 부풀어 있어서, 식고 나면 그만큼 작아진다 (반지름, 0.5 µm 단위)
      const grow = Math.floor(this.swell(2 * rNow) / 2 * 2000 + 1e-6) / 2000; bend += T.inner ? grow : -grow;
      let ra = f * f / 12.8 * 1000 * (vc < best * 0.35 && axial ? 2 : 1) * (this.coolant ? 1 : 1.25) * (1 + (this.wear[this.tool] || 0));
      if (slim > 4.5 && !this.supported && !T.inner) { ra = Math.max(ra * 4, 6.3); this.warn("slim", "공작물이 길게 나와 떨립니다. 심압대 센터로 끝을 받치세요."); }
      if (this.runout > 0.1 && !this.checked) this.warn("runout", "공작물이 흔들립니다. 세우고 다이얼 게이지로 확인하세요.");
      ra = RA.find(v => ra <= v) || 25;
      const P = this.body(), L = this.lines(x, z, bend), L0 = this.lines(t.x, t.z, bend), v = T.env[0][0] < 0 ? 3 : 2;
      if (Math.abs(z - t.z) > 1e-9) { const A = [z, L[0][v]], B = [t.z, L0[0][v]], [u, e] = z < t.z ? [A, B] : [B, A]; P.cut(u[0], e[0], u[1], e[1], ra); }
      for (const l of L) P.cut(...l, ra);
      if (!T.inner) this.dropOff(ra);
      this.noteCut(area, ap, f, vc, ra);
      return k;
    }
    // 깎는 일은 거의 다 열이 된다. 대부분 칩이 가져가고, 나머지가 공작물과 날에 남는다
    noteCut(area, ap, f, vc, ra) {
      const m = MATS[this.work.mat], r = vc * 1000 / (2 * Math.PI * Math.max(20, this.rpm)), J = m.kc * 2 * Math.PI * r * area / 1000;
      this.heatIn += J * (this.wet ? 0.05 : 0.2);
      this.edgeGoal = 20 + (m.hot - 20) * Math.min(1.5, (Math.max(vc, 5) / m.vc) ** 0.45) * Math.min(1.2, (Math.max(ap * f, 0.002) / 0.3) ** 0.18) * (this.wet ? 0.45 : 1); this.cut = { ap, f, vc, ra, at: this.time }; this.chips += area * 0.02; this.version++; }
    // 중심(또는 구멍)까지 깎이면 그 오른쪽은 떨어져 나간다
    dropOff(ra) {
      const w = this.work, gone = (z, r) => r <= Math.max(0.06, -(w.i.at(Math.min(z, w.S - 1e-6)) ?? 0) + 1e-6);
      for (const t of w.o.segs) {
        const z = gone(t.a, t.p) ? t.a : gone(t.b, t.q) ? t.b : null;
        if (z === null || z >= w.S - 1e-9) continue;
        if (z <= 0) return;
        if (w.S - z > 12) this.say("ok", "절단된 부분이 떨어져 나갔습니다.");
        for (const p of [w.o, w.i, w.t]) p.trim(z);
        w.face = ra; return;
      }
    }
    drill(q, dt) {
      const w = this.work, k = this.tail.tool, tip = this.tail.pos - q, now = this.tailTip();
      if (!k || !w || tip >= w.S || tip >= now) return q;
      if (k === "center") {
        const end = this.holeEnd();
        if (end > w.S - 1) { this.warn("nohole", "센터 구멍이 없습니다. 센터 드릴로 구멍부터 뚫으세요."); return this.tail.pos - w.S; }
        if (this.running) this.warn("centerspin", "센터는 주축을 세우고 맞춥니다.", 3);
        if (tip <= end) { this.hand.q = undefined; return this.tail.pos - end; }
        return q;
      }
      const T = TAILS[k], R = T.d / 2, cone = R / Math.tan(T.half * rad), had = -w.i.at(w.S - 1e-4, -1);
      const lines = R => [[tip, tip + cone, 0, -R], [tip + cone, Math.max(tip + cone, w.S + 1), -R, -R]];
      if (!lines(R).reduce((n, l) => n + w.i.cut(...l, 1, true), 0)) return q;
      if (this.rpm < 20 || this.dir < 0) { this.warn("drillstill", "주축을 정회전시키고 드릴을 밀어 넣으세요."); this.hand.q = undefined; return this.tail.quill; }
      const lim = T.feed * this.rpm / 60 * dt;
      if (q - this.tail.quill > lim + 1e-7) return this.drill(this.tail.quill + lim, dt);
      if (k === "cdrill" && w.S - tip > 9) { this.warn("cdeep", "센터 구멍은 여기까지면 충분합니다."); this.hand.q = undefined; return this.tail.quill; }
      let real = R;
      if (k !== "cdrill") { if (had < 1 && !this.wander) { this.wander = true; this.warn("wander", "센터 구멍 없이 뚫으면 드릴이 미끄러져 구멍이 비뚤어집니다.", 3); } real = R + (this.wander ? 0.25 : 0.05); }
      const vc = Math.PI * T.size * this.rpm / 1000; if (vc > MATS[w.mat].hss * 1.8) this.warn("dfast", `드릴에는 너무 빠른 회전수입니다 (${vc.toFixed(0)} m/min).`);
      let n = 0; for (const l of lines(real)) n += w.i.cut(...l, 6.3);
      if (n) this.noteCut(n, R, T.feed, vc, 6.3);
      return q;
    }

    /* ── 시간 ── */
    tick(real) {
      if (this.accident) { this.rpm = Math.max(0, this.rpm - real * 900); this.angle += this.rpm / 60 * real * 2 * Math.PI; return; }
      for (let left = real * this.speed; left > 1e-9;) { const dt = Math.min(left, 0.05); left -= dt; this.step(dt); if (this.accident) break; }
    }
    warm(dt) {
      const w = this.work, cutting = this.cut && this.time - this.cut.at < 0.15, goal = cutting ? this.edgeGoal : 20;
      this.edge += (goal - this.edge) * (1 - Math.exp(-dt / (cutting ? 1.5 : this.wet ? 2 : 12)));
      if (this.wet) { this.tank = Math.max(0, this.tank - dt / 90); if (!this.tank) this.warn("empty", "절삭유가 떨어졌습니다. 오른쪽 수납장의 탱크를 채우세요."); }
      if (w) { const C = MATS[w.mat].heat * Math.PI * w.D * w.D / 4 * (w.S - w.o.left); this.temp += this.heatIn / C; this.temp = 20 + (this.temp - 20) * Math.exp(-dt / (this.wet ? 25 : 700)); } else this.temp = 20;
      this.heatIn = 0;
      if (cutting && this.tool && !this.wet && this.edge > 400) {
        this.wear[this.tool] = (this.wear[this.tool] || 0) + dt / 240;
        this.warn("dry", `날끝이 ${Math.round(this.edge / 10) * 10} ℃까지 올랐다! 절삭유를 켜라. 날이 빨리 닳는다.`);
        if (this.wear[this.tool] > 1 && !this.broken[this.tool]) { this.broken[this.tool] = true; this.feed = null; this.warn("worn", "열 때문에 날이 다 닳았습니다. 공구를 새 날로 바꾸고 절삭유를 켜세요."); }
      }
    }
    step(dt) {
      this.time += dt; this.warm(dt);
      const goal = this.power && !this.estop && this.lever ? this.rpmSet : 0, rate = goal ? 900 : this.estop || this.brake ? 1400 : 420;
      this.rpm = this.rpm < goal ? Math.min(goal, this.rpm + rate * dt) : Math.max(goal, this.rpm - rate * dt);
      this.angle += this.rpm / 60 * dt * 2 * Math.PI * (this.dir || 1);
      if (this.running || this.lever) this.index = null; else if (this.index !== null) this.angle += (this.index - this.angle) * (1 - Math.exp(-dt * 6));
      if (!goal && this.feed && !this.running) this.feed = null;
      if (this.cut && this.time - this.cut.at > 0.15) { this.cut = null; this.deep = 0; }
      const real = dt / this.speed, RATE = { z: 40, x: 24, c: 5, q: 14, t: 220 };
      for (const a of ["x", "z", "c", "q", "t"]) {
        if (this.hand[a] === undefined) continue;
        const want = this.hand[a], now = this.pos(a), d = Math.max(-RATE[a] * real, Math.min(RATE[a] * real, want - now));
        let k = 1;
        if (a === "t") { const w = this.work, lim = w && this.tail.tool ? w.S + 1 : 20; if (now + d < lim) { this.warn("tailnear", "심압대 공구가 단면 바로 앞까지 왔습니다."); this.hand.t = undefined; continue; } this.tail.pos = now + d; }
        else if (a === "q") { const q = this.drill(now + d, dt); k = d ? (q - now) / d : 1; this.tail.quill = Math.max(0, q); if (Math.abs(k) < 1e-9 && d) { this.hand.q = undefined; continue; } }
        else {
          const A = this.alpha * rad, dx = a === "x" ? d / 2 : a === "c" ? d * Math.sin(A) : 0, dz = a === "z" ? d : a === "c" ? -d * Math.cos(A) : 0;
          k = this.move(dx, dz, dt, true);
          if (a === "x") this.cx += dx * k; else if (a === "z") this.cz += dz * k; else this.cc += d * k;
          if (k === 0 || (this.rpm < 20 && k < 1)) { this.hand[a] = undefined; continue; }
        }
        if (this.hand[a] !== undefined && Math.abs(want - this.pos(a)) < 1e-7) this.hand[a] = undefined;
      }
      if (this.feed || this.halfNut) {
        const axis = this.feed ? this.feed.axis : "z", dir = this.feed ? this.feed.dir : -(this.dir || 1);
        let d = dir * (this.feed ? this.feedSet * (axis === "x" ? 1 : 1) : this.pitchSet) * this.rpm / 60 * dt, end = false;
        const stop = axis === "z" ? this.stopZ : this.stopX, r = this.read(), v = axis === "x" ? r.x / 2 : r.z, s = stop === null ? null : axis === "x" ? stop / 2 : stop;
        if (s !== null && (v - s) * dir <= 1e-9 && (v + d - s) * dir >= -1e-9) { d = s - v; end = true; }
        const k = d ? this.move(axis === "x" ? d : 0, axis === "z" ? d : 0, dt, false) : 1;
        if (axis === "x") this.cx += d * k; else this.cz += d * k;
        if (end || !k) { this.feed = null; this.halfNut = false; }
      }
      this.cx = Math.max(-8, Math.min(140, this.cx)); this.cz = Math.max(-5, Math.min(760, this.cz));
    }

    /* ── 측정 ── */
    canMeasure() {
      if (this.running) { this.warn("measure", "도는 공작물을 재면 안 됩니다! 측정기가 튀고 손이 감깁니다. 완전히 세우고 재세요.", 10); return false; }
      if (!this.work) { this.warn("nowork", "잴 공작물이 없습니다."); return false; }
      if (this.temp > 23) this.warn("warm", `공작물이 ${this.temp.toFixed(0)} ℃다. 지름이 ${(this.swell(this.work.D) * 1000).toFixed(0)} µm쯤 부풀어 있다. 식혀서 다시 재라.`);
      else if (this.tool && this.tipClear() < 2) this.warn("measureclear", "바이트를 더 떼어 놓고 재면 손을 베지 않습니다.");
      return true;
    }
    // 지름 읽기. u: 오른쪽 끝에서 떨어진 거리
    diameter(u, inner) { const w = this.work, v = w && (inner ? w.i : w.o).at(w.S - u); if (v === null || v === undefined) return null; const d = 2 * Math.abs(v); return r3(d + this.swell(d)); }
    refill() { if (this.coolant) return this.warn("refill", "절삭유 펌프를 끄고 채우세요."); this.tank = 100; this.say("ok", "절삭유 탱크를 가득 채웠다."); }
    clean() { if (this.running) return this.warn("clean", "도는 중에 칩을 치우면 안 됩니다. 세우고 솔로 쓸어 내세요.", 10); this.chips = 0; }
  }
  // 지름에 맞는 회전수: n = 1000·V / (π·D), 기계에 있는 값 가운데 그보다 크지 않은 것
  function bestRpm(mat, D, tool = "turn") { const m = MATS[mat], v = TAILS[tool] ? m.hss : m.vc * TOOLS[tool].vk, d = TAILS[tool] ? TAILS[tool].size : D, n = 1000 * v / (Math.PI * d); return { n, v, rpm: tool === "thread" ? 70 : [...RPMS].reverse().find(r => r <= Math.min(n, tool === "cdrill" ? 1120 : 1800) * 1.03) || 45 }; }
  Object.assign(g, { Lathe, LATHE: { RPMS, FEEDS, PITCHES, MATS, TOOLS, TAILS, PPE, bestRpm, r3 } });
})(globalThis);
