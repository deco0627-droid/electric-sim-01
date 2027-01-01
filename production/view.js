/* 가상 설비 그림 (위에서 본 배치) */
(function (g) {
  const R = (x, y, w, h, cls, rx = 4) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
  const T = (x, y, s, cls = "cap", anchor = "middle") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  const piece = (x, y, p) => `<circle class="${p.metal ? "metal" : "plastic"}" cx="${x}" cy="${y}" r="22"/>` +
    (p.drilled ? `<circle class="hole" cx="${x}" cy="${y}" r="12"/>` : "") + T(x, y + 4, p.metal ? "금속" : "비금", p.drilled ? "tiny light" : "tiny");
  const dot = (x, y, on, name) => `<circle class="sensor${on ? " on" : ""}" cx="${x}" cy="${y}" r="7"/>` + (name ? T(x, y - 12, name, "tiny") : "");

  // 실린더: (x, y)에서 dir 방향으로. 몸통 120, 행정 stroke
  function cylinder(x, y, dir, pos, stroke, back, front) {
    const rod = 20 + pos * stroke, angle = { right: 0, down: 90 }[dir];
    return `<g transform="translate(${x} ${y}) rotate(${angle})">${R(120, -5, rod, 10, "rod", 2)}${R(120 + rod, -18, 14, 36, "head", 3)}${R(0, -17, 120, 34, "body", 6)}` +
      `${dot(22, -17, back)}${dot(98, -17, front)}</g>`;
  }

  function drawRig(rig, s) {
    const c = rig.cyl, o = rig.out, AT = g.RIG_AT;
    const SY = 210, MX = 200, SX = 390;            // 공급 줄 높이, 매거진, 가공 위치
    const BX = 370, BW = 420, BY = 390;            // 벨트
    const bx = x => BX + x * BW, EJ = 100;         // 배출 밀대 행정
    let v = R(2, 2, 996, 536, "table", 10);

    // 매거진과 공급 실린더
    v += cylinder(20, SY, "right", c.sup, SX - MX, s.supB, s.supF) + T(80, SY + 38, "공급실린더");
    v += `<circle class="tube" cx="${MX}" cy="${SY}" r="32"/>` + (rig.mag[0] ? piece(MX, SY, rig.mag[0]) : "") + dot(MX, SY - 46, s.mag, "매거진 센서");
    v += T(MX, SY + 58, `매거진 ${rig.mag.length}개`);
    rig.mag.forEach((p, i) => { v += `<rect class="${p.metal ? "metal" : "plastic"}" x="${MX - 24}" y="${SY + 68 + i * 14}" width="48" height="11" rx="2"/>`; });

    // 송출 실린더 (가공 위치 → 컨베이어)
    v += cylinder(SX, 12, "down", c.trf, 196, s.trfB, s.trfF) + T(SX - 30, 60, "송출실린더", "cap", "end");

    // 컨베이어
    v += R(BX - 30, BY - 32, BW + 40, 64, "belt", 28);
    if (o.conv) v += `<path class="flow" style="stroke-dashoffset:${-rig.time / 20}" d="M${BX - 14} ${BY}H${BX + BW - 6}"/>`;
    v += T(bx(0.9), BY - 42, o.conv ? "컨베이어 구동 ▶" : "컨베이어 정지");

    // 가공 위치와 가공 실린더: 위에서 보면 내려올수록 크게 보인다
    const size = 20 + c.prc * 10;
    v += R(SX - 42, SY - 34, 84, 68, "station", 6) + T(SX - 52, SY - 42, "가공 위치", "cap", "end");
    if (rig.station) v += piece(SX, SY, rig.station);
    if (rig.supPiece) v += piece(MX + (SX - MX) * c.sup, SY, rig.supPiece);
    v += R(470, SY - 30, 110, 60, "body", 6) + `<path class="arm" d="M470 ${SY}H${SX + size}"/>`;
    v += `<circle class="drill" cx="${SX}" cy="${SY}" r="${size}" opacity="${0.15 + c.prc * 0.6}"/>`;
    v += `<path class="blade${o.motor ? " spin" : ""}" style="transform-origin:${SX}px ${SY}px" d="M${SX - size} ${SY}h${size * 2}M${SX} ${SY - size}v${size * 2}"/>`;
    v += T(525, SY - 3, "가공실린더") + T(525, SY + 15, o.motor ? "모터 회전" : "모터 정지", "tiny") + dot(493, SY - 30, s.prcU, "상승") + dot(557, SY - 30, s.prcD, "하강");

    const tp = rig.trfPiece;
    if (tp) v += piece(SX, SY + (BY - SY) * c.trf, tp);
    for (const p of rig.belt) v += piece(bx(p.x), BY + (p.push || 0) * EJ, p);
    // 유도형과 용량형은 마주 보고, 포토는 그 위(그림에서는 벨트 가운데)에 있다
    v += dot(bx(AT.cap), BY - 46, s.cap, "용량형") + dot(bx(AT.ind), BY + 46, s.ind) + T(bx(AT.ind), BY + 68, "유도형", "tiny") + dot(bx(AT.photo), BY, s.photo) + T(bx(AT.photo) - 28, BY + 4, "포토(위)", "tiny light", "end");

    v += cylinder(bx(AT.ej), 180, "down", c.ej, EJ, s.ejB, s.ejF) + T(bx(AT.ej) + 30, 240, "배출실린더", "cap", "start");

    const box = (x, y, name, list) => R(x, y, 120, 66, "bin", 6) + T(x + 60, y + 27, name, "binText") +
      T(x + 60, y + 50, `금속 ${list.filter(p => p.metal).length} · 비금속 ${list.filter(p => !p.metal).length}`, "binSub");
    v += box(bx(AT.ej) - 60, 462, "배출박스", rig.ejected) + box(850, BY - 33, "저장박스", rig.stored);

    // 타워 램프
    v += R(920, 40, 30, 130, "pole", 6) + [["red", 45], ["yellow", 85], ["green", 125]].map(([k, y]) => R(912, y, 46, 38, `lamp ${k}${o[k] ? " on" : ""}`, 6)).join("");
    // 켜진 램프: 빛 번짐과 도는 빛살. 화면을 계속 다시 그리므로 각도는 시간으로 정한다
    const clock = performance.now(), turn = (clock / 6000 % 1) * 360, grow = 1 + Math.sin(clock / 1100 * Math.PI * 2) * 0.14;
    const rays = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `M${(30 * Math.cos(a)).toFixed(1)} ${(30 * Math.sin(a)).toFixed(1)}L${(46 * Math.cos(a)).toFixed(1)} ${(46 * Math.sin(a)).toFixed(1)}`; }).join("");
    for (const [k, y, color] of [["red", 64, "#ff3b30"], ["yellow", 104, "#ffb300"], ["green", 144, "#16c24e"]]) if (o[k])
      v += `<g transform="translate(935 ${y})"><circle r="${(34 * grow).toFixed(1)}" fill="${color}" opacity=".28"/><path d="${rays}" transform="rotate(${turn.toFixed(1)})" stroke="${color}" stroke-width="5" stroke-linecap="round" fill="none"/></g>`;
    v += T(935, 210, "타워램프");
    return `<svg viewBox="0 0 1000 540" xmlns="http://www.w3.org/2000/svg">${v}</svg>`;
  }
  g.drawRig = drawRig;
})(globalThis);
