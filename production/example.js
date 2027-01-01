/* 공개문제 ① 예시 정답. XG5000에 그대로 옮겨 입력할 수 있는 레더를 만든다.
   입력은 "P00000"(a접점), "/M00100"(b접점), "^P00000"(상승 접점), [[…],[…]](병렬).
   출력은 "M00001"(코일), "S M00001"(SET), "R M00001"(RST), "TON,T0001,10". */
(function (g) {
  const IO = [
    ["in.pb1", "P00000", "PB1"], ["in.pb2", "P00001", "PB2"], ["in.pb3", "P00002", "PB3"], ["in.emg", "P00003", "비상정지"],
    ["in.mag", "P00004", "매거진센서"], ["in.cap", "P00005", "용량형"], ["in.photo", "P00006", "포토"], ["in.ind", "P00007", "유도형"],
    ["in.supB", "P00008", "공급후진LS"], ["in.supF", "P00009", "공급전진LS"], ["in.prcU", "P0000A", "가공상승LS"], ["in.prcD", "P0000B", "가공하강LS"],
    ["in.trfB", "P0000C", "송출후진LS"], ["in.trfF", "P0000D", "송출전진LS"], ["in.ejB", "P0000E", "배출후진LS"], ["in.ejF", "P0000F", "배출전진LS"],
    ["out.green", "P00010", "녹색램프"], ["out.yellow", "P00011", "황색램프"], ["out.red", "P00012", "적색램프"], ["out.motor", "P00013", "가공모터"],
    ["out.conv", "P00014", "컨베이어"], ["out.supA", "P00015", "공급전진"], ["out.supR", "P00016", "공급후진"], ["out.prcA", "P00017", "가공하강"],
    ["out.trfA", "P00018", "송출전진"], ["out.ejA", "P00019", "배출전진"]
  ];
  const NAMES = {
    M00001: "단속", M00002: "연속", M00003: "테스트",
    M00010: "공급", M00011: "모터1초", M00012: "하강", M00013: "상승", M00014: "공급복귀", M00015: "송출", M00016: "송출복귀",
    M00017: "재질판별", M00018: "배출대기", M00022: "배출", M00019: "통과", M00020: "배출복귀", M00021: "사이클끝",
    M00030: "2회차", M00031: "금속", M00032: "황색점등", M00033: "황색점멸",
    M00040: "T하강", M00041: "T배출", M00042: "T송출", M00043: "T대기", M00044: "T후진", M00045: "T상승", M00046: "T공급", M00047: "T공급후",
    M00100: "비상", M00120: "초기복귀", F00093: "1초클록",
    T0001: "1초", T0002: "2초", T0003: "배출대기", T0005: "판정", T0004: "통과시간", T0010: "T 2초", T0100: "해제 2초"
  };

  const IDLE = ["/M00001", "/M00002", "/M00003", "/M00100"];
  // 단계 이동: 현재 단계 + 조건이 되면 다음 단계를 SET, 현재 단계를 RST
  const step = (from, cond, to, extra = []) => ({ in: [from, ...cond, "/M00100"], out: [...(to ? ["S " + to] : []), ...extra, "R " + from] });
  const out = (dev, branches, note) => ({ note, in: branches.length > 1 ? [branches] : branches[0], out: [dev] });

  const RUNGS = [
    { note: "시작 : PB1 테스트", in: ["^P00000", ...IDLE], out: ["S M00003", "S M00040"] },
    { note: "시작 : PB2 단속 (공작물이 있을 때)", in: ["^P00001", "P00004", ...IDLE], out: ["S M00001", "S M00010"] },
    { note: "시작 : PB3 연속", in: ["^P00002", "P00004", ...IDLE], out: ["S M00002", "S M00010"] },

    { note: "① 공급실린더 전진", ...step("M00010", ["P00009"], "M00011") },
    { note: "② 가공모터 회전 후 1초", in: ["M00011"], out: ["TON,T0001,10"] },
    step("M00011", ["T0001"], "M00012"),
    { note: "③ 가공실린더 하강 후 2초", in: ["M00012", "P0000B"], out: ["TON,T0002,20"] },
    step("M00012", ["T0002"], "M00013"),
    { note: "④ 상승 완료 : 연속동작의 첫 번째면 한 번 더", in: ["M00013", "P0000A", "M00002", "/M00030", "/M00100"], out: ["S M00030", "S M00012", "R M00013"] },
    { note: "④ 상승 완료 : 단속이거나 두 번째면 다음으로", in: ["M00013", "P0000A", [["/M00002"], ["M00030"]], "/M00100"], out: ["S M00014", "R M00030", "R M00013"] },
    { note: "⑤ 공급실린더 후진", ...step("M00014", ["P00008"], "M00015") },
    { note: "⑥ 송출실린더 전진", ...step("M00015", ["P0000D"], "M00016") },
    { note: "⑦ 송출실린더 후진", ...step("M00016", ["P0000C"], "M00017") },
    { note: "⑧ 컨베이어 : 유도형 감지를 기억", in: ["M00017", "P00007"], out: ["S M00031"] },
    { note: "⑨ 용량형이 감지하면 0.2초 뒤 재질 판정", in: ["M00017", "P00005"], out: ["TON,T0005,2"] },
    { note: "⑨ 유도형도 감지했으면 금속", ...step("M00017", ["T0005", "M00031"], "M00018", ["S M00032"]) },
    { note: "⑨ 아니면 비금속", ...step("M00017", ["T0005", "/M00031"], "M00019", ["S M00033"]) },
    { note: "⑩ 금속 : 배출 위치까지 가는 시간 (컨베이어 속도에 맞춤)", in: ["M00018"], out: ["TON,T0003,19"] },
    step("M00018", ["T0003"], "M00022"),
    { note: "⑩ 배출실린더 전진 후 후진", ...step("M00022", ["P0000F"], "M00020") },
    step("M00020", ["P0000E"], "M00021"),
    { note: "⑩ 비금속 : 저장박스까지 가는 시간 (컨베이어 속도에 맞춤)", in: ["M00019"], out: ["TON,T0004,40"] },
    step("M00019", ["T0004"], "M00021"),
    { note: "⑪ 사이클 끝 : 황색램프 소등", in: ["M00021"], out: ["R M00031", "R M00032", "R M00033"] },
    { note: "⑫ 연속동작이고 공작물이 있으면 반복", in: ["M00021", "M00002", "P00004", "/M00100"], out: ["S M00010", "R M00021"] },
    { note: "⑫ 그 밖에는 종료", in: ["M00021", "/M00100"], out: ["R M00001", "R M00002", "R M00021"] },

    { note: "테스트동작 1~2 : 가공 하강", ...step("M00040", ["P0000B"], "M00041") },
    { note: "테스트동작 2~3 : 배출 전진", ...step("M00041", ["P0000F"], "M00042") },
    { note: "테스트동작 3~4 : 송출 전진", ...step("M00042", ["P0000D"], "M00043") },
    { note: "테스트동작 4~5 : 2초 대기", in: ["M00043"], out: ["TON,T0010,20"] },
    step("M00043", ["T0010"], "M00044"),
    { note: "테스트동작 5~6 : 송출·배출 후진", ...step("M00044", ["P0000C", "P0000E"], "M00045") },
    { note: "테스트동작 6~7 : 가공 상승", ...step("M00045", ["P0000A"], "M00046") },
    { note: "테스트동작 7~8 : 공급 전진", ...step("M00046", ["P00009"], "M00047") },
    { note: "테스트동작 8~9 : 공급 후진 후 종료", ...step("M00047", ["P00008"], "", ["R M00003"]) },

    { note: "부가조건 3 : 비상정지 기억 (단계 이동이 모두 멈춘다)", in: ["P00003"], out: ["S M00100"] },
    { note: "해제하고 2초", in: ["M00100", "/P00003"], out: ["TON,T0100,20"] },
    { note: "초기화 : 모든 단계를 지우고 공급실린더를 복귀", in: ["T0100"], out: ["BRST,M00000,80", "R M00100", "S M00120"] },
    { in: ["M00120", "P00008"], out: ["R M00120"] },

    out("P00015", [["M00010"], ["M00046"]], "출력 : 공급실린더 (복동)"),
    out("P00016", [["M00014"], ["M00047"], ["M00120"]]),
    out("P00017", [["M00012"], ["M00040"], ["M00041"], ["M00042"], ["M00043"], ["M00044"]], "출력 : 가공·송출·배출 실린더 (단동)"),
    out("P00018", [["M00015"], ["M00042"], ["M00043"]]),
    out("P00019", [["M00022"], ["M00041"], ["M00042"], ["M00043"]]),
    { note: "출력 : 가공모터", in: [[["M00011"], ["M00012"], ["M00013"]], "/M00100"], out: ["P00013"] },
    { note: "출력 : 컨베이어", in: [[["M00017"], ["M00018"], ["M00022"], ["M00019"], ["M00020"]], "/M00100"], out: ["P00014"] },
    { note: "부가조건 1 : 녹색 = 매거진에 공작물 있음 (테스트동작 4~5)", in: [[["P00004"], ["M00043"]], "/M00100"], out: ["P00010"] },
    { note: "부가조건 1 : 황색 = 금속 점등, 비금속 점멸 (테스트동작 7~9)", in: [[["M00032"], ["M00033", "F00093"], ["M00046"], ["M00047"]], "/M00100"], out: ["P00011"] },
    { note: "부가조건 3 : 적색 점멸", in: ["M00100", "F00093"], out: ["P00012"] }
  ];

  // 단 목록 → 해석기와 같은 모양의 레더
  function build(rungs) {
    const p = { contacts: [], wires: [], links: [], outputs: [], comments: [], unknown: [] };
    const types = { "/": "b", "^": "up" };
    const contact = (row, col, s) => p.contacts.push({ row, col, type: types[s[0]] || "a", dev: s.replace(/^[\/^]/, "") });
    let top = 0;
    for (const r of rungs) {
      if (r.note) p.comments.push({ row: top++, title: true, text: r.note });
      let col = 0, height = r.out.length;
      for (const term of r.in) {
        if (typeof term === "string") { contact(top, col++, term); continue; }
        const width = Math.max(...term.map(b => b.length));
        term.forEach((branch, i) => {
          branch.forEach((s, k) => contact(top + i, col + k, s));
          if (branch.length < width) p.wires.push({ row: top + i, from: col + branch.length, to: col + width });
          if (i) { if (col) p.links.push({ row: top + i - 1, at: col }); p.links.push({ row: top + i - 1, at: col + width }); }
        });
        height = Math.max(height, term.length);
        col += width;
      }
      r.out.forEach((text, i) => {
        if (i) p.links.push({ row: top + i - 1, at: col });
        p.wires.push({ row: top + i, from: col, to: 31 });
        const coil = /^(?:([SR]) )?([PMKCT]\w+)$/.exec(text);
        p.outputs.push({ row: top + i, col: 31, kind: coil ? "coil" : "func", mode: coil?.[1] || "", text: coil ? coil[2] : text });
      });
      top += height;
    }
    return p;
  }

  function exampleProgram() {
    const prog = build(RUNGS);
    prog.names = { ...NAMES };
    for (const [, addr, name] of IO) prog.names[addr] = name;
    const symbols = IO.map(([, addr, name]) => ({ addr, name, comment: name }));
    const map = Object.fromEntries(IO.map(([key, addr]) => [key, addr]));
    return { prog, symbols, map, io: IO };
  }
  g.exampleProgram = exampleProgram;
  g.buildLadder = build;
})(globalThis);
