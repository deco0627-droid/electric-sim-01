/* 내부회로도 · 동작사항 · 채점표 · 재료목록 */
(function () {
  const $ = s => document.querySelector(s);
  const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ── 내부회로도 ── */
  const t = (x, y, s, size = 13) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#111827">${s}</text>`;
  const line = d => `<path d="${d}" fill="none" stroke="#111827" stroke-width="2"/>`;
  const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#111827" stroke-width="2"/>`;
  const column = (x, top, bottom, mid) => dot(x, 40) + dot(x, 170) + t(x, 26, top) + t(x, 196, bottom) + mid;
  const no = x => line(`M${x} 44 V85 M${x} 135 V166 M${x} 135 L${x + 14} 80`);
  const nc = x => line(`M${x} 44 V85 h14 M${x} 135 V166 M${x} 135 L${x + 14} 78`);
  const coil = x => line(`M${x} 44 V85 M${x} 135 V166`) + `<circle cx="${x}" cy="110" r="25" fill="#fff" stroke="#111827" stroke-width="2"/>` + t(x, 114, "전원", 11);
  const mc = `<svg viewBox="0 0 300 210">${[0, 1, 2].map(i => column(30 + i * 45, i + 1, i + 7, no(30 + i * 45) + line(`M${44 + i * 45} 80 a7 7 0 0 0 -4 13 Z`))).join("")}${column(165, 4, 10, no(165))}${column(210, 5, 11, nc(210))}${column(262, 6, 12, coil(262))}</svg>`;
  const eocr = `<svg viewBox="0 0 300 210">${[0, 1, 2].map(i => column(30 + i * 45, i + 1, i + 7, line(`M${30 + i * 45} 44 V166`))).join("")}<rect x="14" y="92" width="122" height="38" fill="#fff" stroke="#111827" stroke-width="2"/>${t(75, 117, "EOCR", 16)}${column(165, 4, 10, nc(165))}${column(210, 5, 11, no(210))}${line("M165 152 H210")}${column(262, 6, 12, coil(262))}</svg>`;
  const pins8 = [[1, 130, 162], [2, 87, 125], [3, 87, 65], [4, 130, 30], [5, 174, 30], [6, 217, 65], [7, 217, 125], [8, 174, 162]]
    .map(([n, x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#e2e8f0" stroke="#111827" stroke-width="2"/>${t(x, y + 5, n, 14)}`).join("");
  const ring = (x, y) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" stroke="#111827" stroke-width="2"/>`;
  const no2 = y => ring(262, y) + ring(274, y) + line(`M256 ${y - 11} H280 M268 ${y - 11} v-1`);
  const nc2 = y => ring(262, y) + ring(274, y) + line(`M256 ${y} H280 M268 ${y} v1`);
  const socketRound = `<circle cx="152" cy="95" r="92" fill="#fff" stroke="#111827" stroke-width="2"/>` +
    line("M87 141 V236 M217 141 V236 M87 228 H217 M95 223 l-8 5 l8 5 M209 223 l8 5 l-8 5") + t(152, 221, "AC 220V", 13);
  const right = line("M190 30 H258 M278 30 H300 V65 M233 65 H258 M278 65 H300 V200 H174 V178"); // 8번 공통 (b 8-5, a 8-6)
  const timer = `<svg viewBox="0 0 320 250">${socketRound}${line("M71 65 H35 V104 M35 128 V200 H130 V178")}${ring(35, 108)}${ring(35, 124)}${line("M47 104 V128")}${right}${nc2(30)}${no2(65)}${t(268, 16, "한시 b", 11)}${t(268, 86, "한시 a", 11)}${pins8}</svg>`;
  const flicker = timer.replace("한시 b", "플리커 b").replace("한시 a", "플리커 a");
  const relay = `<svg viewBox="0 0 320 250">${socketRound}${right}${nc2(30)}${no2(65)}${line("M114 30 H46 M26 30 H4 V65 M71 65 H46 M26 65 H4 V200 H130 V178")}${ring(30, 30)}${ring(42, 30)}${line("M24 30 H48")}${ring(30, 65)}${ring(42, 65)}${line("M24 54 H48")}${t(36, 16, "b", 11)}${t(36, 86, "a", 11)}${pins8}</svg>`;
  // 제어판과 같은 소켓 그림. 번호는 흰 바탕 쪽에 크게 적는다
  const socketArt = (name, count) => {
    const art = (count === 12 ? socket12 : socket8)(name, 0, 0).replace(/url\(#bakelite\)/g, "#27272a").replace(/ filter="url\(#drop\)"/g, "");
    const labels = Array.from({ length: count }, (_, i) => {
      const id = `${name}:${i + 1}`, p = PINS[id], up = p.y < 0, y = up ? -178 : 178;
      delete PINS[id];
      return `<path d="M${p.x} ${up ? y + 6 : y - 6} V${p.y + (up ? -14 : 14)}" stroke="#2563eb" stroke-width="2.5"/>${t(p.x, up ? y : y + 18, i + 1, 26)}`;
    }).join("");
    return `<svg viewBox="-170 -208 340 416" role="img" aria-label="${name} 소켓 단자 번호">${art}${labels}</svg>`;
  };
  const card = (name, art, text) => `<div class="card"><h3>${name}</h3>${art}<p>${text}</p></div>`;
  const pair = (file, name, art) => `<div class="pair"><figure><img src="${file}" alt="${name} 정면"><figcaption>기구 정면</figcaption></figure><figure>${art}<figcaption>내부 회로</figcaption></figure></div>`;
  $("#tab-inner").innerHTML = `<div class="cards">
    ${card("전자접촉기 MC1·MC2 (12P)", pair("assets/relays/mc.svg", "전자접촉기", mc), "주접점 1-7 · 2-8 · 3-9<br>a접점 4-10, b접점 5-11, 코일 6-12")}
    ${card("EOCR (12P)", pair("assets/relays/eocr.svg", "EOCR", eocr), "b접점 4-10, a접점 5-11 (10·11은 내부 연결)<br>전원 6-12")}
    ${card(Y23 ? "타이머 T1 (8P)" : "타이머 T1·T2 (8P)", pair("assets/relays/timer.svg", "타이머", timer), "전원 2-7, 순시 a접점 1-3<br>한시 a접점 8-6, 한시 b접점 8-5")}
    ${Y23 ? card("플리커릴레이 FR (8P)", pair("assets/relays/flicker.svg", "플리커릴레이", flicker), "전원 2-7, 순시 a접점 1-3<br>플리커 a접점 8-6, 플리커 b접점 8-5<br>전원이 들어오면 설정시간마다 번갈아 붙는다") : ""}
    ${card("릴레이 X1·X2 (8P)", pair("assets/relays/relay.svg", "8핀 릴레이", relay), "전원 2-7<br>a접점 1-3 · 8-6, b접점 1-4 · 8-5")}
    ${card("12P 소켓", socketArt("12P", 12), "위 1~6, 아래 7~12 (전자접촉기·EOCR)")}
    ${card("8P 소켓", socketArt("8P", 8), "위 6·5·4·3, 아래 7·8·1·2 (릴레이·타이머)")}
    ${card("PLC (XBC-DR32H)", '<img src="assets/master/plc.jpg" alt="PLC 단자">', `입력 P00~P0${PLC_IO.input.length - 1}, 출력 P20~P2${PLC_IO.output.length - 1}. 배선은 ① 제어판의 PLC 결선도를 보세요.`)}
  </div>`;

  /* ── 동작사항 ── */
  $("#tab-ops").innerHTML = `<div class="doc">
    <p class="sub">제${Y23 ? 2 : 1}회 전국고교생 기술경기대회 · 전동기 및 자동제어 · 학생부 · 5시간</p>
    <h2>제어회로의 동작 사항</h2>${Y23 ? `
    <p class="hint">23년도 과제지에는 동작사항이 생략되어 있어, 시퀀스 회로도를 보고 정리한 내용입니다.</p>
    <h3>가) 전원</h3><p>전원을 투입하면 EOCR 및 퓨즈 F2를 통한 제어회로에 전원이 공급된다.</p>
    <h3>나) 순차 운전</h3>
    <ol><li>PB1을 누르면 릴레이 X1과 타이머 T1이 여자되고, MC1이 동작해 전동기 M1이 회전하고 RL1이 점등된다. X1 접점으로 자기유지된다.</li>
    <li>T1의 설정시간 후 릴레이 X2가 여자된다. MC1이 떨어져 M1과 RL1이 꺼지고, MC2가 동작해 전동기 M2가 회전하고 RL2가 점등된다.</li>
    <li>PB0를 누르면 모든 동작이 정지한다.</li></ol>
    <h3>다) EOCR 동작</h3>
    <ol><li>과전류로 EOCR이 동작하면 전동기는 정지하고, 플리커릴레이 FR이 여자되어 부저(BZ)가 단속으로 울린다.</li><li>EOCR을 리셋하면 부저가 멈추고 초기 상태로 복귀된다.</li></ol>` : `
    <h3>가) 전원</h3><p>전원을 투입하면 전자식과전류계전기 EOCR 및 퓨즈 F2를 통한 제어회로에 전원이 공급된다.</p>
    <h3>나) 제어회로 동작 (PB1·PB2 후입력 우선)</h3>
    <ol><li>PB1을 누르면 릴레이 X1 및 타이머 T1이 여자되며, T1의 설정시간 후 MC1이 동작해 전동기 M1이 회전하고 RL1이 점등된다.</li>
    <li>PB2를 누르면 릴레이 X2 및 타이머 T2가 여자되며, T2의 설정시간 후 MC2가 동작해 전동기 M2가 회전하고 RL2가 점등된다.</li>
    <li>전동기가 회전하는 중 PB0를 누르면 모든 동작은 리셋(RESET)된다.</li></ol>
    <h3>다) EOCR 동작</h3>
    <ol><li>운전 중 과부하로 과전류가 흐르면 EOCR이 동작해 전동기는 정지하고 부저(BZ)가 작동된다.</li><li>EOCR을 리셋하면 제어회로는 초기 상태로 복귀된다.</li></ol>`}
    <h2>과제 특이사항</h2>
    <ol><li>주회로는 2.5SQ (L1 갈, L2 흑, L3 회, PE 녹황), 그 밖의 모든 회로는 1.5SQ 황색으로 시공한다.</li>
    <li>PLC 전원(F1 2차측) 배선은 노이즈 방지를 위해 2~3회 이상 꼬아(twist) 결선한다.</li>
    <li>치수 허용오차: 제어함 내부 ${Y23 ? "±2~5mm" : "±5mm"}, 배관 및 기구 배치 ${Y23 ? "±10~20mm" : "±10mm"}.</li>
    <li>동점이면 단축시간이 빠른 선수가 우선한다.${Y23 ? " 경기 시간 종료 후의 동점은 채점위원 전체의 감평에서 다수 표를 얻은 작품을 선정한다." : ""}</li></ol>
    <h2>경기 유의사항</h2>
    <ol><li>PLC 프로그램 작성 때에만 전원을 쓸 수 있고, 동작시험은 회로시험기·벨 시험기로만 한다(전원 투입 시험 금지).</li>
    <li>작업할 때는 보안경·안전화(운동화)·안전장갑을 착용한다.</li>
    <li>종료를 선언한 뒤에는 작품에 손댈 수 없다.</li>
    ${Y23 ? "<li>지급 재료는 목록과 대조해 직접 확인하고, 불량품은 교환할 수 있다(지참재료 제외).</li><li>점심시간(12시부터 30분) 외에는 따로 휴식시간이 없다.</li>" : "<li>제어회로·배관·PLC 과제의 작업 순서는 선수가 정한다. 점심시간(12:00~12:30) 외에는 따로 휴식시간이 없다.</li>"}</ol></div>`;

  /* ── 채점표 ── [항목, 배점] */
  const SCORE = [
    ["1. 과제완성도", [["done", "과제완료 (기본시간)", 30]]],
    ["2. 배관시스템", [["p1", "기구의 타입·위치·버튼 색상", 2], ["p2", "PE관 접힘", 2], ["p3", "치수 허용범위", 2], ["p4", "배관 바뀜·작업방법", 2], ["p5", "새들 설치", 2]]],
    ["3. 배선시스템", [["w1", "전선 색상 (L1 갈, L2 흑, L3 회, PE 녹황)", 2], ["w2", "접지(PE) 배선", 2], ["w3", "피복 물림", 2], ["w4", "PLC 전원 노이즈 방지대책", 2], ["w5", "F1(PLC)·F2(전동기) 전원 바뀜", 2]]],
    ["4. 전동기제어동작", [["motor", "전동기 제어 오동작", 20]]],
    ["5. PLC제어동작", [["plc1", "PLC 제1과제 동작", 10], ["plc2", "PLC 제2과제 동작", 15], ["run", "PLC RUN 모드 설정", 5]]]
  ];
  const ITEMS = SCORE.flatMap(([, list]) => list);
  $("#tab-score").innerHTML = `<div class="doc"><h2>개별 선수 채점표</h2>${Y23 ? '<p class="hint">23년도 과제지에는 채점표가 없어 22년도 채점표를 함께 씁니다.</p>' : ""}
    <p class="who"><label>학번 <input data-who="no"></label><label>이름 <input data-who="name"></label><label>날짜 <input data-who="date" type="date"></label></p>
    <table><thead><tr><th>주요 항목</th><th>배점</th><th>감점 항목</th><th>득점</th></tr></thead><tbody>
    ${SCORE.map(([group, list]) => `<tr class="group"><td>${group}</td><td>${list.reduce((a, x) => a + x[2], 0)}</td><td></td><td data-group="${group}"></td></tr>` +
      list.map(([id, name, max]) => `<tr><td>${name}</td><td>${max}</td><td><label><input type="checkbox" data-cut="${id}"> 감점</label></td><td><input type="number" min="0" max="${max}" step="1" data-score="${id}"></td></tr>`).join("")).join("")}
    <tr><td>시간 단축 가산점</td><td>+α</td><td colspan="2"><select data-who="bonus"><option value="0">없음</option><option value="3">30분 이상 ~ 1시간 미만 단축 (+3)</option><option value="5">1시간 이상 단축 (+5)</option></select></td></tr>
    <tr class="total"><td>합 계</td><td>100</td><td></td><td id="total"></td></tr></tbody></table>
    <p class="hint">감점에 표시하면 그 항목은 0점이 되고, 득점 칸에서 부분 점수를 직접 적을 수 있습니다. 항목별 감점 기준은 감독용 채점기준에 따릅니다.</p>
    <p><button type="button" id="scoreprint">🖨 인쇄</button> <button type="button" id="scorereset">↺ 새로 채점</button></p></div>`;
  let sheet = store.get(STORE_KEY + "_score_v1");
  sheet.score ||= {};
  sheet.who ||= {};
  const points = id => { const max = ITEMS.find(x => x[0] === id)[2], v = sheet.score[id]; return v === undefined ? max : Math.max(0, Math.min(max, v)); };
  const paint = () => {
    ITEMS.forEach(([id]) => { $(`[data-score="${id}"]`).value = points(id); $(`[data-cut="${id}"]`).checked = points(id) === 0; });
    SCORE.forEach(([group, list]) => { $(`[data-group="${group}"]`).textContent = list.reduce((a, x) => a + points(x[0]), 0); });
    document.querySelectorAll("#tab-score [data-who]").forEach(el => { el.value = sheet.who[el.dataset.who] || (el.dataset.who === "bonus" ? "0" : ""); });
    const bonus = +(sheet.who.bonus || 0);
    $("#total").textContent = ITEMS.reduce((a, x) => a + points(x[0]), 0) + bonus + "점" + (bonus ? ` (가산 ${bonus}점 포함)` : "");
    store.set(STORE_KEY + "_score_v1", sheet);
  };
  $("#tab-score").addEventListener("change", e => {
    const d = e.target.dataset;
    if (d.cut) { if (e.target.checked) sheet.score[d.cut] = 0; else delete sheet.score[d.cut]; }
    else if (d.score) sheet.score[d.score] = +e.target.value;
    else if (d.who) sheet.who[d.who] = e.target.value;
    paint();
  });
  $("#scoreprint").onclick = () => window.print();
  $("#scorereset").onclick = () => { if (confirm("채점표를 처음 상태로 되돌릴까요?")) { sheet = { score: {}, who: {} }; paint(); } };
  // PLC 타임차트 채점 결과를 채점표에도 반영한다
  document.addEventListener("plcgrade", e => {
    [["plc1", 1], ["plc2", 2]].forEach(([id, task]) => { if (e.detail[task]) delete sheet.score[id]; else sheet.score[id] = 0; });
    paint();
  });
  paint();

  /* ── 재료목록 ── [재료명, 규격, 단위, 1인, 30인, 비고] */
  const PARTS_LIST = [
    ["제어반 (합판)", "500 × 450 × 12㎜", "EA", 1, 30], ["PE 전선관", "PE-16㎜", "M", 4, 120], ["CD 전선관", "CD-16㎜", "M", 5, 150], ["PE 커넥터", "PE-16㎜", "EA", 5, 150], ["CD 커넥터", "CD-16㎜", "EA", 8, 240],
    ["비닐절연전선", "HIV-1.5㎟, 황색", "M", 60, 1800], ["비닐절연전선", "HIV-2.5㎟, 갈색", "M", 5, 150], ["비닐절연전선", "HIV-2.5㎟, 흑색", "M", 5, 150], ["비닐절연전선", "HIV-2.5㎟, 회색", "M", 5, 150], ["비닐절연전선", "HIV-2.5㎟, 녹-황", "M", 5, 150],
    ["8각 박스", "철제", "EA", 1, 30], ["새들", "16㎜ 전선관용", "EA", 35, 1050], ["HI BOX", "∅25-2구", "EA", 1, 30], ["HI BOX", "∅25-3구", "EA", 5, 150],
    ["단자대 TB 20P", "20A 220V", "EA", 2, 60], ["단자대 TB 4P", "20A 220V", "EA", 3, 90], ["12P 베이스", "MC, EOCR용", "EA", 3, 90], ["8P 베이스", "릴레이, 타이머용", "EA", 4, 120],
    ["PL 램프", "WL (백색)", "EA", 5, 150], ["PL 램프", "RL (적색)", "EA", 2, 60], ["부저", "220V용", "EA", 1, 30], ["푸시버튼 S/W", "1a1b (적1, 녹2, 청3)", "EA", 6, 180], ["셀렉터 스위치", "1a1b", "EA", 3, 90],
    ["유리관용 퓨즈 및 홀더", "250V 30A", "EA", 2, 60, "퓨즈 10A 4개 포함"], ["비스 (나사못)", "3.5 × 25", "EA", 4, 120, "납작머리"], ["비스 (나사못)", "4 × 12㎜", "EA", 100, 3000, "납작머리"],
    ["비스 (나사못)", "4 × 16㎜", "EA", 20, 600, "둥근머리"], ["비스 (나사못)", "4 × 18㎜", "EA", 10, 300, "둥근머리"], ["케이블 타이", "100㎜", "EA", 10, 300]
  ];
  // 23년도는 22년도 목록에서 바뀐 수량만 고친다: [번호, 1인 소요량]
  if (Y23) {
    [[2, 3], [5, 10], [7, 4], [8, 4], [9, 4], [10, 4], [12, 30], [13, 3], [14, 2], [19, 3], [22, 5], [23, 1]].forEach(([no, one]) => { PARTS_LIST[no - 1][3] = one; PARTS_LIST[no - 1][4] = one * 30; });
    Object.assign(PARTS_LIST[21], { 1: "1a1b", 5: "적1, 녹1, 청3" });
    PARTS_LIST[26][5] = PARTS_LIST[27][5] = "납작머리";
  }
  const TOOLS = [["충전용 전동 드라이버", "DC 18V 이하 제품"], ["각종 드라이버", "+, -", "필요 수량"], ["전공 플라이어(펜치)"], ["PE관용 커터기"], ["CD관용 커터기", "", "화신가위 대체 가능"], ["와이어스트리퍼", "규격별"], ["줄자", "3m, 5m"], ["방안자", "50cm"], ["각도기", "직각 외"],
    ["보안경, 운동화, 안전장갑"], ["절연저항 측정기"], ["회로시험기", "", "벨 테스터기"], ["PE관 16㎜용 스프링 벤더"], ["작업용 벨트", "공구주머니 포함"], ["PLC", "XBC-DR14E 이상"], ["PLC 코딩용 케이블"], ["노트북", "Pentium4 이상"]];
  let checked = store.get(STORE_KEY + "_parts_v1");
  $("#tab-parts").innerHTML = `<div class="doc wide"><h2>지급 재료 목록</h2>
    <table><thead><tr><th>확인</th><th>번호</th><th>재료명</th><th>규격 (치수)</th><th>단위</th><th>1인당</th><th>비고</th><th><input id="people" type="number" min="1" max="200" value="30" aria-label="인원">인</th></tr></thead><tbody>
    ${PARTS_LIST.map(([name, spec, unit, one, , memo = ""], i) => `<tr><td><input type="checkbox" data-part="${i}"${checked[i] ? " checked" : ""} aria-label="${name} 확인"></td><td>${i + 1}</td><td>${name}</td><td>${spec}</td><td>${unit}</td><td>${one}</td><td>${memo}</td><td data-all="${one}"></td></tr>`).join("")}
    </tbody></table><p id="partsum" class="hint"></p>
    ${Y23 ? `<h2>선수 지참 공구 목록</h2><table><thead><tr><th>확인</th><th>번호</th><th>공구(재료)명</th><th>규격</th><th>수량</th><th>비고</th></tr></thead><tbody>
    ${TOOLS.map(([name, spec = "", memo = ""], i) => `<tr><td><input type="checkbox" data-part="t${i}"${checked["t" + i] ? " checked" : ""} aria-label="${name} 확인"></td><td>${i + 1}</td><td>${name}</td><td>${spec}</td><td>1</td><td>${memo}</td></tr>`).join("")}
    </tbody></table><p class="hint">과제에 필요한 공구는 더 가져올 수 있습니다. PLC 기종은 XBC-DR14E 이상, 프로그램은 XG5000을 권장합니다.</p>` : ""}<p><button type="button" id="partsprint">🖨 인쇄</button> <button type="button" id="partsreset">↺ 확인 표시 지우기</button></p></div>`;
  const people = $("#people");
  const paintParts = () => {
    document.querySelectorAll("#tab-parts [data-all]").forEach(td => { td.textContent = td.dataset.all * Math.max(1, +people.value || 1); });
    $("#partsum").textContent = `확인 ${PARTS_LIST.filter((_, i) => checked[i]).length} / ${PARTS_LIST.length}`;
  };
  people.oninput = paintParts;
  $("#tab-parts").addEventListener("change", e => {
    const i = e.target.dataset.part;
    if (i === undefined) return;
    checked[i] = e.target.checked;
    store.set(STORE_KEY + "_parts_v1", checked);
    paintParts();
  });
  $("#partsprint").onclick = () => window.print();
  $("#partsreset").onclick = () => { checked = {}; store.set(STORE_KEY + "_parts_v1", checked); document.querySelectorAll("[data-part]").forEach(c => { c.checked = false; }); paintParts(); };
  paintParts();
})();
