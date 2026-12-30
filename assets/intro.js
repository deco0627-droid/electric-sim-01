/* 접속 인트로(약 9초): 통신선로 설치 → 승강기 점검 → 배전반 수리 → 전자 제작 → 종합. 끝나면 사라지고 종목 선택 화면이 남는다. */
(function () {
  const KEY = "intro_seen";
  const force = /[?&]intro=1/.test(location.search);
  try { if (!force && (sessionStorage.getItem(KEY) || location.hash || matchMedia("(prefers-reduced-motion: reduce)").matches)) return; sessionStorage.setItem(KEY, "1"); } catch (e) {}

  const R = (x, y, w, h, f, a = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${a}/>`;
  const C = (x, y, r, f, a = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`;
  const P = (d, f, a = "") => `<path d="${d}" fill="${f}" ${a}/>`;
  const L = (d, s, w, a = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
  const T = (x, y, t, size, f, a = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${f}" ${a}>${t}</text>`;
  const draw = (d, s, w, delay, dur) => L(d, s, w, `pathLength="1" class="it-draw" style="animation-delay:${delay}s;animation-duration:${dur}s"`);
  const late = (inner, cls, delay) => `<g class="${cls}" style="animation-delay:${delay}s">${inner}</g>`;

  // 작업자: (x, y)는 발밑 가운데. arm = 작업하는 오른팔 끝점(몸 기준 좌표), tool = 손에 든 도구
  function worker(x, y, s, { hat = "#facc15", vest = "#f97316", arm = [96, -190], tool = "", flip = false, sit = false } = {}) {
    const legs = sit ? "" : L("M-24 -110 L-30 -14", "#1e3a5f", 30) + L("M24 -110 L30 -14", "#1e3a5f", 30) + R(-52, -18, 44, 18, "#111827", 'rx="8"') + R(10, -18, 44, 18, "#111827", 'rx="8"');
    const [hx, hy] = arm;
    return `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})">${legs}
      ${L("M-42 -214 Q-76 -170 -62 -122", "#2563eb", 24)}${C(-62, -116, 14, "#f3c29b")}
      ${R(-50, -232, 100, 132, "#2563eb", 'rx="30"')}
      ${P("M-46 -224 L-14 -230 L0 -196 L14 -230 L46 -224 L48 -108 L-48 -108 Z", vest)}
      ${R(-48, -156, 96, 13, "#fef9c3")}${R(-50, -116, 100, 16, "#334155", 'rx="5"')}${R(18, -112, 20, 30, "#92400e", 'rx="5"')}
      ${C(0, -270, 46, "#fbd7b5")}${C(14, -272, 5.5, "#1f2937")}${C(36, -272, 5.5, "#1f2937")}${L("M14 -250 Q27 -240 38 -251", "#b45309", 4)}
      ${P("M-52 -286 Q-50 -340 2 -342 Q52 -340 54 -286 Z", hat)}${R(-58, -292, 124, 13, hat, 'rx="6"')}${L("M2 -338 L2 -296", "#ffffff", 7, 'opacity=".55"')}
      <g class="it-arm" style="transform-origin:38px -206px">${L(`M38 -206 Q${(38 + hx) / 2 + 6} ${(hy - 206) / 2 + 34} ${hx} ${hy}`, "#1d4ed8", 24)}<g transform="translate(${hx},${hy})">${tool}${C(0, 0, 15, "#f3c29b")}</g></g>
    </g>`;
  }
  const SPARK = P("M0 -26 L7 -7 L27 -4 L9 6 L15 26 L0 13 L-15 26 L-9 6 L-27 -4 L-7 -7 Z", "#fde047", 'stroke="#f59e0b" stroke-width="3"');
  const spark = (x, y, delay) => `<g transform="translate(${x},${y})">${late(SPARK, "it-blink", delay)}</g>`;
  const sky = (top, bottom, id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` + R(-2000, -2000, 5600, 4900, `url(#${id})`);
  const caption = (t, sub) => late(R(420, 790, 760, 92, "#0f172a", 'rx="46" opacity=".86"') + T(800, 838, t, 42, "#fff") + T(800, 869, sub, 21, "#93c5fd"), "it-up", 0);

  // 1) 철도 통신선로 설치
  function scene1() {
    let s = sky("#7dd3fc", "#e0f2fe", "itg1");
    s += late(C(1380, 140, 62, "#fde68a"), "it-pop", .1);
    s += P("M-2000 640 Q200 470 520 610 T1100 590 T1700 570 T3600 640 L3600 3000 L-2000 3000 Z", "#86efac");
    s += R(-2000, 660, 5600, 2400, "#a8a29e");
    for (let x = -800; x < 2400; x += 92) s += R(x, 678, 34, 74, "#78350f");
    s += R(-2000, 686, 5600, 11, "#475569") + R(-2000, 734, 5600, 11, "#475569");
    [250, 760, 1270].forEach(x => { s += R(x - 11, 250, 22, 410, "#8b5e34") + R(x - 70, 270, 140, 14, "#8b5e34") + C(x - 56, 264, 9, "#e2e8f0") + C(x + 56, 264, 9, "#e2e8f0"); });
    s += draw("M-200 250 Q50 330 194 264", "#1f2937", 6, .1, .4) + draw("M306 264 Q510 370 704 264", "#1f2937", 6, .35, .5) + draw("M816 264 Q1020 370 1214 264", "#1f2937", 6, .7, .5) + draw("M1326 264 Q1560 360 1800 250", "#1f2937", 6, 1.0, .5);
    s += draw("M306 264 Q510 370 704 264 M816 264 Q1020 370 1214 264", "#22d3ee", 3, .8, .9);
    s += R(1430, 380, 18, 290, "#334155") + R(1400, 300, 78, 150, "#1f2937", 'rx="30"') + C(1439, 340, 20, "#450a0a") + C(1439, 405, 20, "#14532d") + late(C(1439, 405, 20, "#22c55e") + C(1439, 405, 36, "#22c55e", 'opacity=".3"'), "it-in", 1.0);
    // 작업 발판 위의 작업자
    s += L("M862 690 L862 560 M962 690 L962 560 M862 690 L962 600 M962 690 L862 600", "#f59e0b", 11) + R(838, 548, 150, 18, "#f59e0b", 'rx="6"');
    s += worker(908, 548, 1.05, { flip: true, arm: [96, -270], tool: L("M0 0 L22 -16", "#475569", 11) });
    s += spark(806, 262, .6);
    // 케이블 드럼
    s += C(520, 640, 74, "#b45309") + C(520, 640, 50, "#1f2937") + C(520, 640, 18, "#d97706") + draw("M560 600 C640 540 700 420 740 290", "#1f2937", 6, .3, .7);
    s += worker(1130, 712, .92, { hat: "#f8fafc", vest: "#a3e635", arm: [84, -170], tool: R(-8, -26, 40, 30, "#111827", 'rx="4"') + R(-3, -21, 30, 20, "#22d3ee") });
    return s + caption("철도 통신선로 설치", "RAILWAY SIGNAL & COMMUNICATION");
  }

  // 2) 승강기 점검
  function sceneEv() {
    let s = sky("#cbd5e1", "#e2e8f0", "itgE");
    // 승강로 단면
    s += R(520, -2000, 560, 4900, "#334155") + R(520, -2000, 22, 4900, "#1e293b") + R(1058, -2000, 22, 4900, "#1e293b");
    [592, 1008].forEach(x => { s += R(x - 8, -2000, 16, 4900, "#94a3b8"); for (let y = 40; y < 900; y += 120) s += R(x - 20, y, 40, 14, "#64748b"); });
    s += C(800, 70, 52, "#64748b") + C(800, 70, 34, "#1f2937") + late(L("M800 40 L800 100 M770 70 L830 70", "#cbd5e1", 8), "it-spin", 0) + C(800, 70, 9, "#f59e0b");
    s += L("M762 70 L762 460 M838 70 L838 460", "#0f172a", 8) + L("M780 70 L780 460 M820 70 L820 460", "#475569", 4);
    // 승강기 카와 카 위의 점검자(함께 천천히 올라간다)
    let car = R(615, 470, 370, 330, "#cbd5e1", 'rx="10" stroke="#475569" stroke-width="8"') + R(600, 452, 400, 26, "#475569", 'rx="6"') + R(720, 494, 160, 38, "#0f172a", 'rx="6"') + T(800, 523, "▲ 3", 30, "#f87171");
    car += R(660, 548, 280, 252, "#1f2937") + R(664, 552, 100, 248, "#e2e8f0", 'stroke="#64748b" stroke-width="4"') + R(836, 552, 100, 248, "#e2e8f0", 'stroke="#64748b" stroke-width="4"') + L("M800 560 L800 790", "#facc15", 4, 'stroke-dasharray="14 12"');
    car += L("M628 452 L628 372 L972 372 L972 452", "#facc15", 9) + R(868, 402, 74, 52, "#f59e0b", 'rx="8"') + C(888, 428, 10, "#dc2626") + C(920, 428, 10, "#16a34a");
    car += worker(722, 452, .92, { hat: "#f8fafc", vest: "#facc15", arm: [128, -168], tool: L("M0 0 L34 6", "#94a3b8", 10) + R(30, -6, 18, 24, "#1f2937", 'rx="4"') });
    car += spark(886, 300, .55);
    s += late(car, "it-rise", 0);
    // 승강장의 점검표
    s += R(-2000, 752, 2520, 2400, "#94a3b8") + R(1080, 752, 2500, 2400, "#94a3b8");
    s += worker(330, 752, 1.3, { hat: "#facc15", vest: "#22d3ee", arm: [92, -196], tool: R(-6, -52, 62, 78, "#92400e", 'rx="6"') + R(2, -40, 46, 58, "#fff") });
    s += R(1180, 260, 250, 270, "#fff", 'rx="16" stroke="#334155" stroke-width="6"') + T(1305, 308, "점검 항목", 30, "#0f172a");
    ["와이어로프", "브레이크", "도어 장치"].forEach((t, i) => { const y = 362 + i * 58; s += R(1204, y - 26, 34, 34, "#e2e8f0", 'rx="6"') + T(1324, y, t, 27, "#334155") + late(L(`M1210 ${y - 10} L1219 ${y} L1234 ${y - 21}`, "#16a34a", 8), "it-in", .45 + i * .3); });
    return s + caption("승강기 점검 · 유지보수", "ELEVATOR INSPECTION & MAINTENANCE");
  }

  // 3) 배전반 수리
  function scene2() {
    let s = sky("#fef3c7", "#fde68a", "itg2");
    s += R(-2000, 700, 5600, 2400, "#a16207") + R(-2000, 700, 5600, 14, "#854d0e");
    s += R(590, 110, 620, 600, "#64748b", 'rx="16"') + R(612, 132, 576, 556, "#e2e8f0", 'rx="8"');
    s += P("M1210 110 L1370 160 L1370 660 L1210 710 Z", "#94a3b8") + C(1338, 420, 13, "#334155") + P("M1290 260 L1324 325 L1256 325 Z", "#facc15", 'stroke="#111827" stroke-width="5"') + T(1290, 317, "⚡", 34, "#111827");
    ["#ef4444", "#facc15", "#2563eb"].forEach((c, i) => s += R(650, 168 + i * 30, 500, 16, c, 'rx="5"'));
    for (let i = 0; i < 6; i++) { const x = 652 + i * 86; s += R(x, 290, 66, 128, "#f8fafc", 'rx="6" stroke="#475569" stroke-width="4"') + R(x + 20, 324, 26, 56, "#1f2937", 'rx="4"') + late(R(x + 22, 326, 22, 26, "#22c55e", 'rx="3"'), "it-in", .35 + i * .13); }
    for (let i = 0; i < 3; i++) { const x = 700 + i * 150; s += R(x, 470, 108, 110, "#475569", 'rx="8"') + R(x + 16, 488, 76, 34, "#cbd5e1", 'rx="4"'); [0, 1, 2].forEach(k => s += C(x + 22 + k * 32, 556, 9, "#d97706")); }
    ["M722 250 C722 275 685 265 685 290", "M722 418 C722 450 754 440 754 470", "M858 418 C858 455 904 430 904 470", "M1030 418 C1030 450 1054 440 1054 470"].forEach((d, i) => s += draw(d, ["#ef4444", "#facc15", "#2563eb", "#ef4444"][i], 9, .1 + i * .15, .4));
    ["#ef4444", "#22c55e"].forEach((c, i) => s += C(830 + i * 140, 640, 24, i ? "#14532d" : "#7f1d1d") + late(C(830 + i * 140, 640, 24, c) + C(830 + i * 140, 640, 42, c, 'opacity=".3"'), i ? "it-in" : "it-out", 1.15));
    s += worker(440, 760, 1.5, { arm: [132, -232], tool: L("M6 -4 L58 -24", "#94a3b8", 9) + R(-14, -10, 30, 20, "#dc2626", 'rx="7"') });
    s += spark(724, 388, .5);
    s += R(130, 610, 150, 90, "#dc2626", 'rx="12"') + R(172, 585, 66, 34, "none", 'rx="10" stroke="#7f1d1d" stroke-width="12"') + R(130, 645, 150, 10, "#7f1d1d");
    return s + caption("배전반 점검 · 수리", "DISTRIBUTION PANEL MAINTENANCE");
  }

  // 4) 전자회로 제작
  function scene3() {
    let s = sky("#312e81", "#6366f1", "itg3");
    s += R(130, 130, 420, 270, "#1f2937", 'rx="18"') + R(154, 154, 372, 196, "#022c22", 'rx="8"');
    for (let i = 1; i < 6; i++) s += L(`M${154 + i * 62} 154 L${154 + i * 62} 350`, "#065f46", 2);
    s += L("M154 252 L526 252", "#065f46", 2) + draw("M160 290 L200 290 L200 200 L260 200 L260 290 L320 290 L320 200 L380 200 L380 290 L440 290 L440 200 L520 200", "#4ade80", 7, .2, 1.2);
    [200, 260, 320].forEach(x => s += C(x, 376, 12, "#94a3b8"));
    s += R(-2000, 640, 5600, 36, "#b45309") + R(-2000, 676, 5600, 2400, "#78350f");
    s += R(560, 470, 560, 172, "#15803d", 'rx="14" stroke="#064e3b" stroke-width="8"');
    for (let x = 590; x < 1110; x += 32) for (let y = 494; y < 630; y += 30) s += C(x, y, 5, "#d9a441");
    s += draw("M622 554 L718 554 L718 524 L814 524 M878 584 L974 584 L974 524 L1038 524", "#e2e8f0", 8, .5, .9);
    const parts = [
      [R(630, 512, 92, 30, "#d6b48c", 'rx="12"') + R(648, 512, 9, 30, "#7c2d12") + R(668, 512, 9, 30, "#111827") + R(688, 512, 9, 30, "#dc2626"), .15],
      [R(790, 500, 130, 66, "#111827", 'rx="6"') + [0, 1, 2, 3].map(i => R(802 + i * 30, 486, 10, 16, "#cbd5e1") + R(802 + i * 30, 564, 10, 16, "#cbd5e1")).join("") + T(855, 542, "IC", 30, "#e5e7eb"), .4],
      [C(1000, 560, 36, "#1d4ed8") + C(1000, 560, 24, "#93c5fd"), .65],
      [P("M1040 500 Q1040 468 1064 468 Q1088 468 1088 500 L1088 516 L1040 516 Z", "#ef4444") + C(1064, 490, 40, "#fca5a5", 'opacity=".35"'), .9]];
    parts.forEach(([g, d]) => s += late(g, "it-drop", d));
    s += worker(1300, 800, 1.55, { flip: true, hat: "#38bdf8", vest: "#e2e8f0", arm: [126, -176], tool: L("M0 0 L54 16", "#f97316", 17) + L("M54 16 L90 34", "#cbd5e1", 7) });
    s += spark(1062, 564, .3);
    [0, .5, 1].forEach(d => s += `<g transform="translate(1070,530)">${late(L("M0 0 C-18 -24 18 -44 0 -72", "#e5e7eb", 7, 'opacity=".7"'), "it-smoke", d)}</g>`);
    return s + caption("전자회로 설계 · 제작", "ELECTRONIC CIRCUIT PRODUCTION");
  }

  // 5) 종합
  function scene4() {
    let s = sky("#0f172a", "#1e3a8a", "itg4");
    const node = (x, y, who, label, color, delay) => late(C(x, y, 138, "#fff") + C(x, y, 138, "none", `stroke="${color}" stroke-width="12"`) + who + R(x - 112, y + 112, 224, 54, color, 'rx="27"') + T(x, y + 149, label, 30, "#fff"), "it-pop", delay);
    s += draw("M250 470 L250 290 L800 290 L800 250", "#38bdf8", 10, .2, .7) + draw("M1350 470 L1350 290 L800 290", "#38bdf8", 10, .2, .7) + draw("M620 470 L620 290 M980 470 L980 290", "#38bdf8", 10, .45, .45);
    s += node(250, 470, worker(242, 586, .66, { hat: "#fb923c", vest: "#facc15", arm: [92, -200], tool: L("M0 0 L34 -10", "#dc2626", 12) }), "전기", "#f59e0b", .15);
    s += node(620, 470, worker(612, 586, .66, { hat: "#f8fafc", vest: "#22d3ee", arm: [92, -196], tool: R(-4, -28, 34, 46, "#92400e", 'rx="4"') }), "승강기", "#10b981", .27);
    s += node(980, 470, worker(972, 586, .66, { arm: [80, -250], tool: L("M0 0 L18 -16", "#475569", 10) }), "철도 신호", "#0ea5e9", .39);
    s += node(1350, 470, worker(1342, 586, .66, { hat: "#38bdf8", vest: "#e2e8f0", arm: [90, -180], tool: L("M0 0 L40 14", "#f97316", 12) }), "전자", "#8b5cf6", .51);
    s += late(C(800, 190, 120, "#fde047", 'opacity=".25"') + C(800, 190, 68, "#fde047") + R(772, 250, 56, 36, "#94a3b8", 'rx="8"') + L("M780 190 L792 222 L808 222 L820 190", "#b45309", 6), "it-in", .9);
    s += late(T(800, 790, "실기 연습장", 76, "#fff") + T(800, 846, "전기기능사 · 승강기기능사 · 철도전기신호기능사 · 전자기능사", 30, "#bae6fd"), "it-up", .5);
    return s;
  }

  const START = [0, 1.8, 3.6, 5.4, 7.2], TOTAL = 9.5;
  const scenes = [scene1, sceneEv, scene2, scene3, scene4].map((f, i) => {
    // 장면 안의 지연시간은 장면 시작 기준이므로 시작 시각을 더한다.
    const body = f().replace(/animation-delay:([\d.]+)s/g, (m, d) => `animation-delay:${(+d + START[i]).toFixed(2)}s`);
    return `<g class="it-scene${i ? "" : " first"}" style="animation-delay:${START[i]}s">${body}</g>`;
  }).join("");

  const css = document.createElement("style");
  css.textContent = `
  #intro{position:fixed;inset:0;z-index:10100;background:#0f172a;overflow:hidden;cursor:pointer;transition:opacity .45s}
  #intro.bye{opacity:0;pointer-events:none}
  #intro .it-gate{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;cursor:default;font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif}
  #intro .it-gate svg{width:auto;height:min(34vh,300px)}
  #intro .it-gate p{margin:0;color:#93c5fd;font-size:15px}
  #intro svg{display:block;width:100%;height:100%;font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif}
  #intro .it-skip{position:absolute;right:16px;top:16px;padding:11px 20px;font-size:15px;font-weight:800;color:#fff;background:rgba(15,23,42,.72);border:2px solid rgba(255,255,255,.7);border-radius:999px;cursor:pointer}
  #intro .it-go{padding:18px 46px;font-size:26px;font-weight:900;color:#0f172a;background:#fde047;border:0;border-radius:999px;cursor:pointer;box-shadow:0 8px 0 #ca8a04}
  #intro .it-no{margin-top:8px;padding:8px 16px;font-size:14px;font-weight:700;color:#cbd5e1;background:none;border:1px solid #64748b;border-radius:999px;cursor:pointer}
  #intro i{position:absolute;left:0;bottom:0;height:6px;width:100%;background:#38bdf8;transform-origin:0 50%;animation:it-bar ${TOTAL}s linear both}
  #intro .it-scene{animation:it-slide .55s cubic-bezier(.22,.8,.3,1) both}
  #intro .it-scene.first{animation-name:it-fade}
  #intro .it-draw{stroke-dasharray:1 1;animation:it-draw .6s ease-out both}
  #intro .it-in{animation:it-fade .25s both}
  #intro .it-out{animation:it-gone .25s both}
  #intro .it-pop{transform-box:fill-box;transform-origin:center;animation:it-pop .45s cubic-bezier(.3,1.5,.5,1) both}
  #intro .it-up{animation:it-up .5s .2s ease-out both}
  #intro .it-drop{animation:it-drop .4s cubic-bezier(.3,1.3,.5,1) both}
  #intro .it-blink{animation:it-blink .42s 3 both}
  #intro .it-smoke{opacity:0;animation:it-smoke 1.1s ease-out both}
  #intro .it-arm{animation:it-arm .5s ease-in-out infinite alternate}
  #intro .it-rise{animation:it-rise 2.2s ease-in-out both}
  #intro .it-spin{transform-box:fill-box;transform-origin:center;animation:it-spin 1.1s linear 4 both}
  @keyframes it-rise{from{transform:translateY(60px)}to{transform:translateY(-30px)}}
  @keyframes it-spin{to{transform:rotate(360deg)}}
  @keyframes it-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  @keyframes it-slide{from{transform:translateX(1900px);opacity:0}1%{opacity:1}to{transform:none;opacity:1}}
  @keyframes it-fade{from{opacity:0}to{opacity:1}}
  @keyframes it-gone{from{opacity:1}to{opacity:0}}
  @keyframes it-draw{from{stroke-dashoffset:1;opacity:0}1%{opacity:1}to{stroke-dashoffset:0;opacity:1}}
  @keyframes it-pop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
  @keyframes it-up{from{transform:translateY(60px);opacity:0}to{transform:none;opacity:1}}
  @keyframes it-drop{from{transform:translateY(-190px);opacity:0}to{transform:none;opacity:1}}
  @keyframes it-blink{0%,100%{opacity:0}50%{opacity:1}}
  @keyframes it-smoke{0%{transform:translateY(20px);opacity:0}30%{opacity:.8}100%{transform:translateY(-70px);opacity:0}}
  @keyframes it-arm{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}`;
  // ── 아이 목소리 대사: intro-voice.js에 담긴 음성 파일을 장면에 맞춰 재생 ──
  const voiceTag = document.createElement("script");
  voiceTag.src = new URL("intro-voice.js", document.currentScript.src).href;
  document.head.appendChild(voiceTag);
  let ac = null;
  function speak() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !window.INTRO_VOICE) return;
    ac = new AC(); // 버튼을 누른 순간에 만들어야 태블릿에서 소리가 난다.
    ac.resume();
    const ctx = ac, t0 = ctx.currentTime;
    window.INTRO_VOICE.forEach((data, n) => {
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      ctx.decodeAudioData(bytes.buffer, buffer => {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(t0 + START[n] + .15);
      });
    });
  }
  function hush() {
    ac?.close().catch(() => {});
    ac = null;
  }

  const box = document.createElement("div");
  box.id = "intro";
  box.innerHTML = `<div class="it-gate"><svg viewBox="-130 -360 260 380" aria-hidden="true">${worker(0, 0, 1, { arm: [86, -268] })}</svg>
    <button type="button" class="it-go">▶ 시작하기</button><button type="button" class="it-no">바로 선택하기</button><p>소리가 나요 🔊</p></div>`;
  document.head.appendChild(css);
  document.body.appendChild(box);

  let done = false;
  const end = () => { if (done) return; done = true; hush(); box.classList.add("bye"); setTimeout(() => { box.remove(); css.remove(); }, 500); };
  function play(sound) {
    box.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-label="소개 영상">${scenes}</svg><i></i><button type="button" class="it-skip">건너뛰기 ▶</button>`;
    box.querySelector(".it-skip").addEventListener("click", end);
    box.addEventListener("click", end);
    if (sound) speak();
  }
  box.querySelector(".it-go").addEventListener("click", e => { e.stopPropagation(); play(true); setTimeout(end, TOTAL * 1000); });
  box.querySelector(".it-no").addEventListener("click", e => { e.stopPropagation(); end(); });
  // 시험용: ?at=초 로 열면 그 순간에서 멈춘다.
  const at = location.search.match(/[?&]at=([\d.]+)/);
  if (at) { play(false); document.getAnimations().forEach(a => { a.pause(); a.currentTime = +at[1] * 1000; }); }
})();
