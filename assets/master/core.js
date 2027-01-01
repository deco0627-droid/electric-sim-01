/* 전기기능장 1번 과제: 회로 데이터와 동작 엔진. 회로도·정답 배선·동작시험이 모두 이 데이터에서 나온다. */
/* 과제 번호: 주소의 ?no= → 저장해 둔 선택 → 1번 */
const TASK = (() => {
  if (typeof location === "undefined") return +(globalThis.MASTER_TASK || 1);
  let saved = null;
  try { saved = localStorage.getItem("master_task"); } catch (e) {}
  const no = +(new URLSearchParams(location.search).get("no") || saved);
  return no === 2 || no === 3 ? no : 1;
})();

/* 제어회로: [기구, 종류, 위 단자, 아래 단자, 위 노드, 아래 노드, x, y] · 종류 a/b=접점, ta/tb=한시접점, coil=코일·램프
   단자가 null이면 컨트롤 박스 안에서 점퍼로 이어진 곳이라 제어판에서는 배선하지 않는다. */
/* ext: 컨트롤 박스 쪽 기구가 물리는 단자대 칸. ss = [공통, K1 쪽, K2 쪽, SS3] */
const TASKS = {
  1: {
    strips: {
  TB4A: { name: "TB1 전원 (4P)", labels: ["L1", "L2", "L3", "PE"] },
  TB4: { name: "TB4 (20P)", labels: ["PL_A", "PL_B", "PL_C", "PL_D", "PL_E", "공통", "PB1", "PB1", "PB0", "PB0", "BZ", "PL0", "PL1", "PL2", "PL3", "공통", "PB_A", "PB_B", "PB_C", "공통"] },
  TB4S: { name: "예비 (4P)", labels: ["", "", "", ""] },
  TB5U: { name: "TB2 (4P)", labels: ["U1", "V1", "W1", "PE"] },
  TB5V: { name: "TB3 (4P)", labels: ["U2", "V2", "W2", "PE"] },
  TB5: { name: "TB5 (20P)", labels: ["SS_A", "SS_B", "SS_C", "공통", "", "", "", "", "", "", "", "", "SEN", "SEN", "PL4", "공통", "공통", "SS→K1", "SS→K2", "SS3"] }
},
    plc: { input: ["TB4:17", "TB4:18", "TB4:19", "TB5:1", "TB5:2", "TB5:3"], output: ["TB4:1", "TB4:2", "TB4:3", "TB4:4", "TB4:5"], com: { pb: "TB4:20", ss: "TB5:4", lamp: "TB4:6" } },
    ext: {
      PB1: ["TB4:7", "TB4:8"], PB0: ["TB4:9", "TB4:10"], SEN: ["TB5:13", "TB5:14"], ss: ["TB5:17", "TB5:18", "TB5:19", "TB5:20"],
      lamp: { PL0: ["TB4:12", "TB4:16"], BZ: ["TB4:11", "TB4:16"], PL1: ["TB4:13", "TB4:16"], PL2: ["TB4:14", "TB4:16"], PL3: ["TB4:15", "TB4:16"], PL4: ["TB5:15", "TB5:16"],
        PL_A: ["TB4:1", "TB4:6"], PL_B: ["TB4:2", "TB4:6"], PL_C: ["TB4:3", "TB4:6"], PL_D: ["TB4:4", "TB4:6"], PL_E: ["TB4:5", "TB4:6"] }
    },
    ladder: [
  ["EOCR", "coil", "EOCR:6", "EOCR:12", "P", "N", 510, 600],
  ["EOCR", "eb", "EOCR:10", "EOCR:4", "P", "T", 690, 70],
  ["EOCR", "ea", "EOCR:10", "EOCR:5", "P", "Q", 580, 140],
  ["PL0", "coil", "TB4:12", "TB4:16", "Q", "N", 580, 600],
  ["BZ", "coil", "TB4:11", "TB4:16", "Q", "N", 645, 600],

  ["SS1", "a", "TB5:17", null, "T", "j1", 750, 140],
  ["SS2", "b", null, "TB5:18", "j1", "n1", 750, 240],
  ["K3", "b", "K3:9", "K3:1", "n1", "n1b", 750, 440],
  ["K2", "b", "K2:9", "K2:1", "n1b", "n1c", 750, 520],
  ["K1", "coil", "K1:14", "K1:13", "n1c", "N", 750, 600],

  ["SS1", "b", "TB5:17", null, "T", "j2", 835, 140],
  ["SS2", "a", null, "TB5:19", "j2", "n2", 835, 240],
  ["K3", "b", "K3:10", "K3:2", "n2", "n2b", 835, 440],
  ["K1", "b", "K1:11", "K1:3", "n2b", "n2c", 835, 520],
  ["K2", "coil", "K2:14", "K2:13", "n2c", "N", 835, 600],

  ["SS3", "a", "TB5:17", "TB5:20", "T", "n3", 925, 140],
  ["K3", "coil", "K3:14", "K3:13", "n3", "N", 925, 600],

  ["PB1", "a", "TB4:7", "TB4:8", "T", "A", 1085, 140],
  ["K4", "a", "K4:9", "K4:5", "T", "A", 1165, 140],
  ["K1", "a", "K1:9", "K1:5", "A", "B", 1085, 240],
  ["K2", "a", "K2:10", "K2:6", "A", "B", 1165, 240],
  ["K1", "a", "K1:10", "K1:6", "B", "t1", 1005, 370],
  ["T1", "coil", "T1:2", "T1:7", "t1", "N", 1005, 600],
  ["PB0", "b", "TB4:9", "TB4:10", "B", "p0", 1085, 370],
  ["K3", "b", "K3:11", "K3:3", "p0", "C", 1085, 440],
  ["MC4", "b", "MC4:5", "MC4:11", "C", "m1", 1085, 530],
  ["MC1", "coil", "MC1:6", "MC1:12", "m1", "N", 1085, 600],
  ["K4", "coil", "K4:14", "K4:13", "C", "N", 1165, 600],

  ["K4", "a", "K4:10", "K4:6", "T", "D", 1255, 140],
  ["T2", "tb", "T2:8", "T2:5", "D", "d1", 1255, 370],
  ["K2", "b", "K2:11", "K2:3", "d1", "m2", 1255, 440],
  ["MC2", "coil", "MC2:6", "MC2:12", "m2", "N", 1255, 600],
  ["T1", "ta", "T1:8", "T1:6", "D", "E", 1335, 370],
  ["K2", "a", "K2:12", "K2:8", "D", "E", 1415, 370],
  ["MC3", "coil", "MC3:6", "MC3:12", "E", "N", 1415, 600],
  ["T2", "coil", "T2:2", "T2:7", "E", "N", 1485, 600],

  ["K3", "a", "K3:12", "K3:8", "T", "s1", 1565, 140],
  ["SEN", "b", "TB5:13", "TB5:14", "s1", "s2", 1565, 240],
  ["MC1", "b", "MC1:5", "MC1:11", "s2", "m4", 1565, 530],
  ["MC4", "coil", "MC4:6", "MC4:12", "m4", "N", 1565, 600],

  ["MC1", "a", "MC1:4", "MC1:10", "T", "l1", 1645, 140],
  ["PL1", "coil", "TB4:13", "TB4:16", "l1", "N", 1645, 600],
  ["MC2", "a", "MC2:4", "MC2:10", "T", "l2", 1710, 140],
  ["PL2", "coil", "TB4:14", "TB4:16", "l2", "N", 1710, 600],
  ["MC3", "a", "MC3:4", "MC3:10", "T", "l3", 1775, 140],
  ["PL3", "coil", "TB4:15", "TB4:16", "l3", "N", 1775, 600],
  ["MC4", "a", "MC4:4", "MC4:10", "T", "l4", 1840, 140],
  ["PL4", "coil", "TB5:15", "TB5:16", "l4", "N", 1840, 600]
]
  },
  2: {
    strips: {
      TB4: { name: "TB4 (20P)", labels: ["공통", "SS→K1", "SS→K2", "SS3", "", "", "PL0", "PL1", "PL2", "PL3", "BZ", "공통", "", "", "", "", "", "", "", ""] },
      TB4A: { name: "TB1 전원 (4P)", labels: ["L1", "L2", "L3", "PE"] },
      TB4S: { name: "SS_A~C (4P)", labels: ["SS_A", "SS_B", "SS_C", "공통"] },
      TB5U: { name: "TB2 (4P)", labels: ["U1", "V1", "W1", "PE"] },
      TB5V: { name: "TB3 (4P)", labels: ["U2", "V2", "W2", "PE"] },
      TB5: { name: "TB5 (20P)", labels: ["PB_A", "PB_B", "PB_C", "공통", "PB1", "PB1", "PB0", "PB0", "PL_A", "PL_B", "PL_C", "PL_D", "PL_E", "공통", "SEN", "SEN", "PL4", "공통", "", ""] }
    },
    plc: { input: ["TB5:1", "TB5:2", "TB5:3", "TB4S:1", "TB4S:2", "TB4S:3"], output: ["TB5:9", "TB5:10", "TB5:11", "TB5:12", "TB5:13"], com: { pb: "TB5:4", ss: "TB4S:4", lamp: "TB5:14" } },
    ext: {
      PB1: ["TB5:5", "TB5:6"], PB0: ["TB5:7", "TB5:8"], SEN: ["TB5:15", "TB5:16"], ss: ["TB4:1", "TB4:2", "TB4:3", "TB4:4"],
      lamp: { PL0: ["TB4:7", "TB4:12"], BZ: ["TB4:11", "TB4:12"], PL1: ["TB4:8", "TB4:12"], PL2: ["TB4:9", "TB4:12"], PL3: ["TB4:10", "TB4:12"], PL4: ["TB5:17", "TB5:18"],
        PL_A: ["TB5:9", "TB5:14"], PL_B: ["TB5:10", "TB5:14"], PL_C: ["TB5:11", "TB5:14"], PL_D: ["TB5:12", "TB5:14"], PL_E: ["TB5:13", "TB5:14"] }
    },
    ladder: [
  ["EOCR", "coil", "EOCR:6", "EOCR:12", "P", "N", 510, 600],
  ["EOCR", "eb", "EOCR:10", "EOCR:4", "P", "T", 690, 70],
  ["EOCR", "ea", "EOCR:10", "EOCR:5", "P", "Q", 580, 140],
  ["PL0", "coil", "TB4:7", "TB4:12", "Q", "N", 580, 600],
  ["BZ", "coil", "TB4:11", "TB4:12", "Q", "N", 645, 600],

  ["SS1", "a", "TB4:1", null, "T", "j1", 750, 140],
  ["SS2", "b", null, "TB4:2", "j1", "n1", 750, 240],
  ["K3", "b", "K3:9", "K3:1", "n1", "n1b", 750, 440],
  ["K2", "b", "K2:9", "K2:1", "n1b", "n1c", 750, 520],
  ["K1", "coil", "K1:14", "K1:13", "n1c", "N", 750, 600],

  ["SS1", "b", "TB4:1", null, "T", "j2", 835, 140],
  ["SS2", "a", null, "TB4:3", "j2", "n2", 835, 240],
  ["K3", "b", "K3:10", "K3:2", "n2", "n2b", 835, 440],
  ["K1", "b", "K1:11", "K1:3", "n2b", "n2c", 835, 520],
  ["K2", "coil", "K2:14", "K2:13", "n2c", "N", 835, 600],

  ["SS3", "a", "TB4:1", "TB4:4", "T", "n3", 925, 140],
  ["K3", "coil", "K3:14", "K3:13", "n3", "N", 925, 600],

  ["PB1", "a", "TB5:5", "TB5:6", "T", "A", 1055, 140],
  ["K4", "a", "K4:9", "K4:5", "T", "A", 1135, 140],
  ["K1", "a", "K1:9", "K1:5", "A", "B", 1055, 240],
  ["K2", "a", "K2:10", "K2:6", "A", "B", 1135, 240],
  ["PB0", "b", "TB5:7", "TB5:8", "B", "p0", 1055, 370],
  ["K3", "b", "K3:11", "K3:3", "p0", "C", 1055, 440],
  ["K4", "coil", "K4:14", "K4:13", "C", "N", 1055, 600],
  ["K1", "a", "K1:10", "K1:6", "B", "t1", 1135, 370],
  ["T1", "coil", "T1:2", "T1:7", "t1", "N", 1135, 600],

  ["K4", "a", "K4:10", "K4:6", "T", "D", 1295, 140],
  ["MC4", "b", "MC4:5", "MC4:11", "D", "m1", 1225, 500],
  ["MC1", "coil", "MC1:6", "MC1:12", "m1", "N", 1225, 600],
  ["K2", "b", "K2:11", "K2:3", "D", "m2", 1295, 370],
  ["MC2", "coil", "MC2:6", "MC2:12", "m2", "N", 1295, 600],
  ["T1", "ta", "T1:8", "T1:6", "D", "E", 1375, 370],
  ["K2", "a", "K2:12", "K2:8", "D", "E", 1455, 370],
  ["MC3", "coil", "MC3:6", "MC3:12", "E", "N", 1455, 600],

  ["K3", "a", "K3:12", "K3:8", "T", "s1", 1530, 140],
  ["T2", "coil", "T2:2", "T2:7", "s1", "N", 1530, 600],

  ["T2", "ta", "T2:8", "T2:6", "T", "u1", 1600, 140],
  ["SEN", "b", "TB5:15", "TB5:16", "u1", "u2", 1600, 240],
  ["MC1", "b", "MC1:5", "MC1:11", "u2", "m4", 1600, 530],
  ["MC4", "coil", "MC4:6", "MC4:12", "m4", "N", 1600, 600],

  ["MC1", "a", "MC1:4", "MC1:10", "T", "l1", 1665, 140],
  ["PL1", "coil", "TB4:8", "TB4:12", "l1", "N", 1665, 600],
  ["MC2", "a", "MC2:4", "MC2:10", "T", "l2", 1725, 140],
  ["PL2", "coil", "TB4:9", "TB4:12", "l2", "N", 1725, 600],
  ["MC3", "a", "MC3:4", "MC3:10", "T", "l3", 1785, 140],
  ["PL3", "coil", "TB4:10", "TB4:12", "l3", "N", 1785, 600],
  ["MC4", "a", "MC4:4", "MC4:10", "T", "l4", 1845, 140],
  ["PL4", "coil", "TB5:17", "TB5:18", "l4", "N", 1845, 600]
]
  },
  3: {
    strips: {
      TB4: { name: "TB4 (20P)", labels: ["PB_A", "PB_B", "PB_C", "공통", "PL0", "PL1", "PL2", "PL3", "PL4", "공통", "SS1 C", "SS1 정", "SS1 역", "LS1", "LS1", "LS2", "LS2", "", "", ""] },
      TB4A: { name: "TB1 전원 (4P)", labels: ["L1", "L2", "L3", "PE"] },
      TB4S: { name: "예비 (4P)", labels: ["", "", "", ""] },
      TB5U: { name: "TB2 (4P)", labels: ["U", "V", "W", "PE"] },
      TB5V: { name: "TB3 (4P)", labels: ["X", "Y", "Z", "SP"] },
      TB5: { name: "TB5 (20P)", labels: ["BZ", "BZ", "SS2 b", "SS2 b", "SS2 a", "SS2 a", "PB1", "PB1", "PB0", "PB0", "PL_A", "PL_B", "PL_C", "PL_D", "PL_E", "공통", "SS_A", "SS_B", "SS_C", "공통"] }
    },
    ext: {
      PB1: ["TB5:7", "TB5:8"], PB0: ["TB5:9", "TB5:10"],
      ss1: ["TB4:11", "TB4:12", "TB4:13"], ss2b: ["TB5:3", "TB5:4"], ss2a: ["TB5:5", "TB5:6"], ls1: ["TB4:14", "TB4:15"], ls2: ["TB4:16", "TB4:17"],
      lamp: { PL0: ["TB4:5", "TB4:10"], PL1: ["TB4:6", "TB4:10"], PL2: ["TB4:7", "TB4:10"], PL3: ["TB4:8", "TB4:10"], PL4: ["TB4:9", "TB4:10"], BZ: ["TB5:1", "TB5:2"],
        PL_A: ["TB5:11", "TB5:16"], PL_B: ["TB5:12", "TB5:16"], PL_C: ["TB5:13", "TB5:16"], PL_D: ["TB5:14", "TB5:16"], PL_E: ["TB5:15", "TB5:16"] }
    },
    plc: { input: ["TB4:1", "TB4:2", "TB4:3", "TB5:17", "TB5:18", "TB5:19"], output: ["TB5:11", "TB5:12", "TB5:13", "TB5:14", "TB5:15"], com: { pb: "TB4:4", ss: "TB5:20", lamp: "TB5:16" } },
    // 주회로: MC2는 전원 쪽 L1·L3를 바꿔 역회전, MC3는 Y, MC4는 Δ(U-Z, V-X, W-Y). TB3 4번(SP)은 비워 둔다.
    main: [
      ["L1", "TB4A:1", "EOCR:1", "F2:1", "F1:1"], ["L2", "TB4A:2", "EOCR:2"], ["L3", "TB4A:3", "EOCR:3", "F2:3", "F1:3"],
      ["PE", "TB4A:4", "TB5U:4", "PLC:PE"],
      ["L1", "EOCR:7", "MC1:1", "MC2:3"], ["L2", "EOCR:8", "MC1:2", "MC2:2"], ["L3", "EOCR:9", "MC1:3", "MC2:1"],
      ["L1", "MC1:7", "MC2:7", "MC4:1", "TB5U:1"], ["L2", "MC1:8", "MC2:8", "MC4:2", "TB5U:2"], ["L3", "MC1:9", "MC2:9", "MC4:3", "TB5U:3"],
      ["L1", "MC4:7", "MC3:7", "TB5V:3"], ["L2", "MC4:8", "MC3:8", "TB5V:1"], ["L3", "MC4:9", "MC3:9", "TB5V:2"],
      ["L2", "MC3:1", "MC3:2", "MC3:3"],
      ["CTRL", "F1:2", "PLC:L"], ["CTRL", "F1:4", "PLC:N"]
    ],
    ladder: [
  ["EOCR", "coil", "EOCR:6", "EOCR:12", "P", "N", 510, 600],
  ["EOCR", "eb", "EOCR:10", "EOCR:4", "P", "T", 690, 70],
  ["EOCR", "ea", "EOCR:10", "EOCR:5", "P", "Q", 580, 140],
  ["BZ", "coil", "TB5:1", "TB5:2", "Q", "N", 580, 600],

  ["PB1", "a", "TB5:7", "TB5:8", "T", "A", 760, 140],
  ["K1", "a", "K1:9", "K1:5", "T", "A", 840, 140],
  ["PB0", "b", "TB5:9", "TB5:10", "A", "B", 760, 240],
  ["K1", "coil", "K1:14", "K1:13", "B", "N", 660, 600],
  ["K3", "a", "K3:9", "K3:5", "B", "C", 730, 370],
  ["K4", "a", "K4:9", "K4:5", "B", "C", 800, 370],
  ["T1", "coil", "T1:2", "T1:7", "C", "N", 730, 600],
  ["T1", "ta", "T1:8", "T1:6", "B", "D", 955, 370],
  ["K2", "coil", "K2:14", "K2:13", "D", "N", 885, 600],
  ["T2", "coil", "T2:2", "T2:7", "D", "N", 955, 600],

  ["SS1", "b", "TB4:11", "TB4:12", "B", "E", 1050, 370],
  ["SS1", "a", "TB4:11", "TB4:13", "B", "F", 1230, 370],
  ["K2", "a", "K2:10", "K2:6", "E", "e1", 1050, 465],
  ["MC2", "b", "MC2:5", "MC2:11", "e1", "e2", 1050, 525],
  ["MC1", "coil", "MC1:6", "MC1:12", "e2", "N", 1050, 600],
  ["LS1", "b", "TB4:14", "TB4:15", "E", "g1", 1135, 465],
  ["K4", "b", "K4:10", "K4:2", "g1", "g2", 1135, 525],
  ["K3", "coil", "K3:14", "K3:13", "g2", "N", 1135, 600],
  ["K2", "a", "K2:11", "K2:7", "F", "f1", 1230, 465],
  ["MC1", "b", "MC1:5", "MC1:11", "f1", "f2", 1230, 525],
  ["MC2", "coil", "MC2:6", "MC2:12", "f2", "N", 1230, 600],
  ["LS2", "b", "TB4:16", "TB4:17", "F", "h1", 1315, 465],
  ["K3", "b", "K3:10", "K3:2", "h1", "h2", 1315, 525],
  ["K4", "coil", "K4:14", "K4:13", "h2", "N", 1315, 600],

  ["K2", "a", "K2:9", "K2:5", "T", "G", 1450, 140],
  ["T2", "tb", "T2:8", "T2:5", "G", "m1", 1420, 370],
  ["SS2", "b", "TB5:3", "TB5:4", "m1", "m2", 1420, 440],
  ["MC4", "b", "MC4:5", "MC4:11", "m2", "m3", 1420, 525],
  ["MC3", "coil", "MC3:6", "MC3:12", "m3", "N", 1420, 600],
  ["SS2", "a", "TB5:5", "TB5:6", "G", "H", 1500, 440],
  ["T2", "ta", "T2:8", "T2:6", "G", "H", 1580, 370],
  ["MC3", "b", "MC3:5", "MC3:11", "H", "n1", 1500, 525],
  ["MC4", "coil", "MC4:6", "MC4:12", "n1", "N", 1500, 600],

  ["K1", "a", "K1:10", "K1:6", "T", "l0", 1635, 140],
  ["PL0", "coil", "TB4:5", "TB4:10", "l0", "N", 1635, 600],
  ["MC1", "a", "MC1:4", "MC1:10", "T", "l1", 1685, 140],
  ["PL1", "coil", "TB4:6", "TB4:10", "l1", "N", 1685, 600],
  ["MC2", "a", "MC2:4", "MC2:10", "T", "l2", 1740, 140],
  ["PL2", "coil", "TB4:7", "TB4:10", "l2", "N", 1740, 600],
  ["MC3", "a", "MC3:4", "MC3:10", "T", "l3", 1795, 140],
  ["PL3", "coil", "TB4:8", "TB4:10", "l3", "N", 1795, 600],
  ["MC4", "a", "MC4:4", "MC4:10", "T", "l4", 1848, 140],
  ["PL4", "coil", "TB4:9", "TB4:10", "l4", "N", 1848, 600]
]
  }
};
const { strips: TB_STRIPS, ext: EXT, ladder: LADDER } = TASKS[TASK];

/* 사용자가 고친 핀 번호. el: 제어회로 기구별 계전기 핀, tb: 단자대 번호 맞바꿈(외부 기구와 단자대 이름표도 함께 옮겨 간다). */
const STORE_KEY = TASK === 1 ? "master" : `master${TASK}`;
const PIN_STORE = `${STORE_KEY}_pins_v1`;
const PIN_EDIT = (() => {
  try { return JSON.parse(localStorage.getItem(PIN_STORE)) || {}; } catch (e) { return {}; }
})();
const T = id => PIN_EDIT.tb?.[id] || id;
const ORIGINAL_PINS = LADDER.map(e => [e[2], e[3]]);
const setLadderPins = () => LADDER.forEach((e, i) => {
  const own = PIN_EDIT.el?.[i];
  ORIGINAL_PINS[i].forEach((pin, c) => { if (pin) e[c + 2] = own ? own[c] : T(pin); });
});
setLadderPins();
/* 자리를 바꿀 수 있는 단자대(전원·전동기 단자대는 주회로에 고정). TB4S는 회로도 번호 표기가 겹치지 않게 그 안에서만 바꾼다. */
const SWAP_STRIPS = ["TB4", "TB5", "TB4S"];
const swapGroup = id => { const head = id.split(":")[0]; return !SWAP_STRIPS.includes(head) ? "" : head === "TB4S" ? "S" : "M"; };
const OLD_LABELS = Object.keys(TB_STRIPS).map(s => [s, [...TB_STRIPS[s].labels]]);
/* 사용자가 적은 단자 이름. 원래 칸을 기준으로 저장해서 자리를 바꾸면 이름도 따라간다. */
const NAME_STORE = `${STORE_KEY}_names_v1`;
const TB_NAMES = (() => {
  try { return JSON.parse(localStorage.getItem(NAME_STORE)) || {}; } catch (e) { return {}; }
})();
const placeLabels = () => OLD_LABELS.forEach(([s, labels]) => labels.forEach((label, i) => {
  const id = `${s}:${i + 1}`, [head, n] = T(id).split(":");
  TB_STRIPS[head].labels[n - 1] = TB_NAMES[id] ?? label;
}));
placeLabels();

/* 주회로·접지·PLC 전원: [선 색, 단자...] */
const MAIN_NETS = TASKS[TASK].main || [
  ["L1", "TB4A:1", "EOCR:1", "F2:1", "F1:1"],
  ["L2", "TB4A:2", "EOCR:2"],
  ["L3", "TB4A:3", "EOCR:3", "F2:3", "F1:3"],
  ["PE", "TB4A:4", "TB5U:4", "TB5V:4", "PLC:PE"],
  ["L1", "EOCR:7", "MC1:1"], ["L2", "EOCR:8", "MC1:2"], ["L3", "EOCR:9", "MC1:3"],
  ["L1", "MC1:7", "MC3:1", "MC2:1"], ["L2", "MC1:8", "MC3:2", "MC2:2"], ["L3", "MC1:9", "MC3:3", "MC2:3"],
  ["L1", "MC3:7", "TB5U:1"], ["L2", "MC3:8", "TB5U:2"], ["L3", "MC3:9", "TB5U:3"],
  ["L1", "MC2:7", "MC4:7", "TB5V:1"], ["L2", "MC2:8", "MC4:8", "TB5V:2"], ["L3", "MC2:9", "MC4:9", "TB5V:3"],
  ["L2", "MC4:1", "MC4:2", "MC4:3"],
  ["CTRL", "F1:2", "PLC:L"], ["CTRL", "F1:4", "PLC:N"]
];

/* PLC 입출력: [기구, 레더 번지, PLC 단자, 단자대 칸]. 번지는 plc.js의 레더와 같아야 한다.
   입력은 DC 24V(COM0←24V, 스위치 공통←24G), 램프는 AC 220V(COM0·COM1←L, 램프 공통←N). */
const PLC_IO = !TASKS[TASK].plc ? null : (() => {
  const { input, output, com } = TASKS[TASK].plc;
  return {
    input: [["PB_A", "P08"], ["PB_B", "P0B"], ["PB_C", "P06"], ["SS_A", "P0A"], ["SS_B", "P07"], ["SS_C", "P09"]].map(([name, term], i) => [name, "P000" + term.slice(-1), "PLC:" + term, T(input[i])]),
    output: [["PL_A", "P20"], ["PL_B", "P21"], ["PL_C", "P22"], ["PL_D", "P23"], ["PL_E", "P24"]].map(([name, term], i) => [name, "P00" + term.slice(1), "PLC:" + term, T(output[i])]),
    com: { pb: T(com.pb), ss: T(com.ss), lamp: T(com.lamp) }
  };
})();
if (PLC_IO) {
  const net = pins => MAIN_NETS.find(n => n[1] === pins);
  net("F1:2").push("PLC:OUT-COM0", "PLC:COM1"); // 출력 공통 L
  net("F1:4").push(PLC_IO.com.lamp);            // 램프 공통 N
  MAIN_NETS.push(["CTRL", "PLC:24V", "PLC:COM0"], ["CTRL", "PLC:24G", PLC_IO.com.pb, PLC_IO.com.ss],
    ...[...PLC_IO.input, ...PLC_IO.output].map(([, , term, tb]) => ["CTRL", term, tb]));
}

/* 단자 이름 → 같은 점. 단자대 위·아래 나사는 한 점, EOCR 10·11번은 내부에서 이어져 있다. */
const key = id => id.replace(/^(TB[0-9A-Z]+:\d+)[ab]$/, "$1").replace(/^EOCR:11$/, "EOCR:10");

// 정답 결선망: [{ color, pins: [...] }]
const NETS = [], NET_OF = {};
function buildNets() {
  const nodes = { P: ["F2:2"], N: ["F2:4"] };
  LADDER.forEach(([, , p1, p2, n1, n2]) => {
    [[p1, n1], [p2, n2]].forEach(([p, n]) => {
      if (!p) return;
      (nodes[n] ||= []).includes(p) || nodes[n].push(p);
    });
  });
  const ctrl = Object.entries(nodes).filter(([, pins]) => pins.length > 1).map(([node, pins]) => ({ node, color: "CTRL", pins }));
  NETS.splice(0, NETS.length, ...MAIN_NETS.map(([color, ...pins]) => ({ color, pins })), ...ctrl);
  Object.keys(NET_OF).forEach(k => { delete NET_OF[k]; });
  NETS.forEach((net, i) => net.pins.forEach(p => { NET_OF[p] = i; }));
}
buildNets();

/* 고친 핀 번호를 새로고침 없이 반영한다. 돌려주는 함수는 옮긴 단자대 칸의 예전 이름을 새 이름으로 바꾼다. */
function applyPinEdit(data) {
  const ids = OLD_LABELS.flatMap(([s, labels]) => labels.map((_, i) => `${s}:${i + 1}`));
  const moved = new Map(ids.map(id => [T(id), data.tb?.[id] || id]));
  const mv = pin => pin.replace(/^((?:TB4S?|TB5):\d+)([ab]?)$/, (_, id, side) => (moved.get(id) || id) + side);
  PIN_EDIT.el = data.el;
  PIN_EDIT.tb = data.tb;
  setLadderPins();
  placeLabels();
  MAIN_NETS.forEach(net => net.forEach((pin, i) => { if (i) net[i] = mv(pin); }));
  if (PLC_IO) {
    [...PLC_IO.input, ...PLC_IO.output].forEach(row => { row[3] = mv(row[3]); });
    Object.keys(PLC_IO.com).forEach(k => { PLC_IO.com[k] = mv(PLC_IO.com[k]); });
  }
  buildNets();
  return mv;
}

function makeUF() {
  const up = new Map();
  const find = k => {
    let r = k;
    while (up.has(r)) r = up.get(r);
    if (r !== k) up.set(k, r);
    return r;
  };
  return { find, union: (a, b) => { const x = find(a), y = find(b); if (x !== y) up.set(x, y); }, same: (a, b) => find(a) === find(b) };
}

const RELAYS = ["K1", "K2", "K3", "K4"], MCS = ["MC1", "MC2", "MC3", "MC4"], TIMERS = ["T1", "T2"];

/* 배선(wires: [단자, 단자])과 조작 상태로 실제 동작을 계산한다. */
class Machine {
  constructor(wires) {
    this.wires = wires;
    this.in = { power: false, trip: false, PB0: false, PB1: false, SS1: false, SS2: false, ...(TASK === 3 ? { LS1: false, LS2: false } : { SS3: false, SEN: false }) };
    PLC_IO?.input.forEach(([name]) => { this.in[name] = false; });
    this.set = { T1: 3, T2: 3 };
    this.reset();
  }
  reset() {
    this.on = {};          // 여자된 계전기·접촉기·타이머
    this.elapsed = { T1: 0, T2: 0 };
    this.out = {};
    this.uf = makeUF();
    this.plc = null;       // PLC 전원이 들어와 있을 때의 프로그램 상태
  }
  network() {
    const uf = makeUF(), i = this.in, on = this.on;
    const join = (a, b) => uf.union(key(a), key(b));
    this.wires().forEach(([a, b]) => join(a, b));
    ["F1", "F2"].forEach(f => { join(`${f}:1`, `${f}:2`); join(`${f}:3`, `${f}:4`); });
    [1, 2, 3].forEach(n => join(`EOCR:${n}`, `EOCR:${n + 6}`));          // EOCR 주회로는 늘 통한다
    join("EOCR:10", i.trip ? "EOCR:5" : "EOCR:4");
    RELAYS.forEach(k => [1, 2, 3, 4].forEach(p => join(`${k}:${p + 8}`, on[k] ? `${k}:${p + 4}` : `${k}:${p}`)));
    MCS.forEach(m => {
      if (on[m]) { [1, 2, 3].forEach(n => join(`${m}:${n}`, `${m}:${n + 6}`)); join(`${m}:4`, `${m}:10`); }
      else join(`${m}:5`, `${m}:11`);
    });
    TIMERS.forEach(t => {
      if (on[t]) join(`${t}:1`, `${t}:3`);
      join(`${t}:8`, on[t] && this.elapsed[t] >= this.set[t] ? `${t}:6` : `${t}:5`);
    });
    // 외부 기구(컨트롤 박스)
    const wire = ([a, b]) => join(T(a), T(b));
    if (i.PB1) wire(EXT.PB1);
    if (!i.PB0) wire(EXT.PB0);
    if (TASK === 3) { // SS1은 공통 하나에 정(b)·역(a), SS2는 접점 두 개가 따로
      const [com, fwd, rev] = EXT.ss1;
      wire([com, i.SS1 ? rev : fwd]);
      wire(i.SS2 ? EXT.ss2a : EXT.ss2b);
      if (!i.LS1) wire(EXT.ls1);
      if (!i.LS2) wire(EXT.ls2);
    } else {
      const [com, k1, k2, ss3] = EXT.ss;
      if (i.SS1 && !i.SS2) wire([com, k1]);
      if (!i.SS1 && i.SS2) wire([com, k2]);
      if (i.SS3) wire([com, ss3]);
      if (!i.SEN) wire(EXT.SEN);
    }
    if (PLC_IO) {
      PLC_IO.input.forEach(([name, , , tb]) => { if (i[name]) join(tb, name.startsWith("SS") ? PLC_IO.com.ss : PLC_IO.com.pb); });
      // 출력 릴레이 접점: P20~P23은 COM0, P24는 COM1
      if (this.plc) PLC_IO.output.forEach(([, addr, term], n) => { if (this.plc.bits[addr]) join(term, n < 4 ? "PLC:OUT-COM0" : "PLC:COM1"); });
    }
    return uf;
  }
  // 두 단자에 L1과 L3가 걸리면 전압이 걸린 것
  across(a, b) {
    const u = this.uf, x = u.find(key(a)), y = u.find(key(b)), l = u.find("TB4A:1"), n = u.find("TB4A:3");
    return this.in.power && !this.short && ((x === l && y === n) || (x === n && y === l));
  }
  settle() {
    const coils = [...RELAYS.map(k => [k, `${k}:14`, `${k}:13`]), ...MCS.map(m => [m, `${m}:6`, `${m}:12`]), ...TIMERS.map(t => [t, `${t}:2`, `${t}:7`])];
    for (let round = 0; round < 30; round++) {
      let changed = false;
      for (const [name, a, b] of coils) { // 하나씩 반영해야 인터록이 먼저 동작한 쪽으로 정해진다
        this.uf = this.network();
        this.short = this.in.power && ["TB4A:2", "TB4A:3"].some(p => this.uf.same("TB4A:1", p)) || this.in.power && this.uf.same("TB4A:2", "TB4A:3");
        const next = this.across(a, b);
        if (!!this.on[name] !== next) { this.on[name] = next; if (!next && this.elapsed[name] !== undefined) this.elapsed[name] = 0; changed = true; }
      }
      if (!changed) break;
    }
    this.uf = this.network();
    if (this.runPlc(0)) this.uf = this.network();
    const u = this.uf, live = (p, src) => this.in.power && !this.short && u.same(p, src);
    const motor = set => ["1", "2", "3"].every(n => live(`${set}:${n}`, `TB4A:${n}`));
    const lamps = Object.fromEntries(Object.entries(EXT.lamp).map(([n, [a, b]]) => [n, this.across(T(a), T(b))]));
    this.out = {
      EOCR: this.across("EOCR:6", "EOCR:12"), ...lamps,
      PLC: this.across("PLC:L", "PLC:N"),
      run: motor("TB5U"), reactor: motor("TB5V"),
      brake: !!this.on.MC4 && u.same("TB5V:1", "TB5V:2") && u.same("TB5V:2", "TB5V:3")
    };
    if (TASK === 3) { // run=Δ 운전, reactor=Y 기동
      const phases = [1, 2, 3].map(n => [1, 2, 3].find(k => live(`TB5U:${n}`, `TB4A:${k}`)) || 0).join("");
      const supplied = phases === "123" || phases === "321";
      this.out.dir = phases === "321" ? "rev" : "fwd";
      this.out.run = supplied && u.same("TB5V:3", "TB5U:1") && u.same("TB5V:1", "TB5U:2") && u.same("TB5V:2", "TB5U:3");
      this.out.reactor = supplied && u.same("TB5V:1", "TB5V:2") && u.same("TB5V:2", "TB5V:3");
      this.out.brake = false;
    }
  }
  // 배선된 대로 PLC 입력을 읽어 plc.js의 레더를 돌린다. 출력이 바뀌면 true
  runPlc(ms) {
    const sim = globalThis.PLCSIM;
    if (!PLC_IO || !sim) return false; // PLC 프로그램
    const outputs = () => PLC_IO.output.map(([, addr]) => this.plc?.bits[addr] ? 1 : 0).join("");
    const before = outputs();
    if (!this.across("PLC:L", "PLC:N")) this.plc = null;
    else {
      this.plc ||= sim.newPlc();
      const on = (a, b) => this.uf.same(a, b), v = "PLC:24V", g = "PLC:24G", com = "PLC:COM0";
      const input = Object.fromEntries(PLC_IO.input.map(([, addr, term]) => [addr, (on(com, v) && on(term, g)) || (on(com, g) && on(term, v))]));
      sim.cycle(this.plc, input, ms);
    }
    return outputs() !== before;
  }
  tick(dt) {
    let moved = false;
    TIMERS.forEach(t => {
      if (this.on[t] && this.elapsed[t] < this.set[t]) { this.elapsed[t] = Math.min(this.set[t], this.elapsed[t] + dt); moved = true; }
    });
    const lamps = !!this.plc && this.runPlc(dt * 1000);
    if (moved || lamps) this.settle();
    return moved || lamps;
  }
  motorText() {
    const o = this.out;
    if (TASK === 3) return o.run || o.reactor ? `${o.dir === "rev" ? "역방향" : "정방향"} ${o.run ? "Δ결선 운전" : "Y결선 기동"}` : "정지";
    if (o.run && o.reactor) return "전전압 운전 (리액터 투입 중)";
    if (o.run) return "전전압 운전";
    if (o.reactor) return "리액터 저전압 기동";
    if (o.brake) return "감속 운전 (MC4)";
    return "정지";
  }
}

// 정답 배선: 결선망마다 단자를 차례로 잇는다(단자당 2가닥 이내). 단자대는 제어판 안쪽 나사를 쓴다.
const answerWires = () => NETS.flatMap(net => {
  const ids = net.pins.map(p => p.startsWith("TB4") ? p + "b" : p.startsWith("TB5") ? p + "a" : p);
  return ids.slice(1).map((id, i) => [ids[i], id]);
});

if (typeof module !== "undefined") module.exports = { PLC_IO, LADDER, MAIN_NETS, NETS, NET_OF, Machine, answerWires, key, TB_STRIPS, TASK, EXT };
