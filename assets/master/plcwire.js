/* ── PLC 결선도(2번 과제): core.js의 PLC_IO를 그대로 그리고, 이어진 전선은 파랗게 칠한다 ── */
function plcDiagram() {
  const no = id => {
    const [head, n] = id.split(":");
    return head === "TB4S" ? `SS단자 ${n}` : pinText(id);
  };
  const text = (x, y, s, cls = "pn", anchor = "middle") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
  // 전선: 두 단자(a, b)가 제어판에서 이어지면 파랗게
  const wire = (d, a, b) => `<path class="pw" d="${d}"${a ? ` data-a="${a}" data-b="${b}"` : ""}/>`;
  const dot = (x, y) => `<circle class="pd" cx="${x}" cy="${y}" r="4"/>`;
  const box = (x, y, id) => `<rect class="tb" x="${x - 34}" y="${y - 12}" width="68" height="24" rx="4"/>${text(x, y + 5, no(id), "tn")}`;
  const term = (x, y, name, side) => `<circle class="pt" cx="${x}" cy="${y}" r="5"/>${text(x + (side === "l" ? 10 : -10), y + 5, name, "pn", side === "l" ? "start" : "end")}`;
  const { input, output, com } = PLC_IO;
  let s = `<rect class="plcbody" x="330" y="50" width="240" height="490" rx="12"/>${text(450, 82, "PLC", "title")}${text(450, 102, "XBC-DR32H", "sub")}${text(390, 130, "입력", "sub")}${text(510, 130, "출력", "sub")}`;

  // 입력: 24G → 스위치 → 단자대 → PLC 입력
  const inY = [150, 200, 250, 300, 350, 400];
  input.forEach(([name, addr, plc, tb], i) => {
    const y = inY[i], ss = name.startsWith("SS");
    s += wire(`M50 ${y} H100`) + wire(`M140 ${y} H196`) + wire(`M264 ${y} H330`, tb, plc) + dot(50, y);
    s += `<path class="sym" d="M100 ${y} L138 ${y - 13}"/>` + (ss ? `<path class="sym dash" d="M119 ${y - 7} V${y - 22}"/><path class="sym" d="M119 ${y - 22} h8 l6 -6"/>`
      : `<path class="sym dash" d="M119 ${y - 7} V${y - 22}"/><path class="sym" d="M109 ${y - 18} v-5 h20 v5"/>`);
    s += `<circle class="pt" cx="100" cy="${y}" r="3"/><circle class="pt" cx="140" cy="${y}" r="3"/>`;
    s += text(86, y - 9, name, "dn") + box(230, y, tb) + term(330, y, plc.split(":")[1], "l") + text(297, y - 7, addr, "addr");
  });
  // 입력 COM0 ← 24V, 스위치 공통 ← 24G
  s += wire("M330 445 H300 V480 H330", "PLC:24V", "PLC:COM0") + term(330, 445, "COM0", "l") + term(330, 480, "24V", "l");
  s += wire("M50 150 V515 H80", com.ss, com.ss) + wire("M148 515 H196", com.ss, com.pb) + wire("M264 515 H330", com.pb, "PLC:24G") +
    box(114, 515, com.ss) + box(230, 515, com.pb) + term(330, 515, "24G", "l");

  // 출력: PLC → 단자대 → 램프 → 공통 → N
  const outY = [150, 200, 250, 300, 400];
  output.forEach(([name, addr, plc, tb], i) => {
    const y = outY[i];
    s += wire(`M570 ${y} H646`, plc, tb) + wire(`M714 ${y} H750`) + wire(`M786 ${y} H830`) + dot(830, y);
    s += `<circle class="lamp" cx="768" cy="${y}" r="18"/><path class="sym" d="M755 ${y - 13} l26 26 M781 ${y - 13} l-26 26"/>`;
    s += text(733, y - 7, name, "addr name") + box(680, y, tb) + term(570, y, plc.split(":")[1], "r") + text(603, y - 7, addr, "addr");
  });
  // 출력 공통 COM0(P20~P23), COM1(P24~P27) ← L
  s += wire("M570 350 H632 V450", "PLC:OUT-COM0", "PLC:L") + wire("M570 450 H632", "PLC:COM1", "PLC:OUT-COM0") + wire("M632 450 V625", "PLC:OUT-COM0", "PLC:L") +
    dot(632, 450) + term(570, 350, "COM0", "r") + term(570, 450, "COM1", "r");
  s += wire("M830 150 V470", com.lamp, com.lamp) + wire("M830 530 V585", com.lamp, "PLC:N") + box(830, 500, com.lamp) + wire("M830 470 V488") + wire("M830 512 V530") + dot(830, 585);

  // PLC 전원과 접지
  s += wire("M470 540 V585 H830", "PLC:N", com.lamp) + wire("M830 585 H880", "F1:4", "PLC:N") + wire("M520 540 V625 H632", "PLC:L", "PLC:L") + wire("M632 625 H880", "F1:2", "PLC:L") + dot(632, 625) +
    wire("M410 540 V590", "TB4A:4", "PLC:PE") + `<path class="sym" d="M394 590 h32 M400 597 h20 M406 604 h8"/>`;
  s += text(410, 532, "PE", "pn") + text(470, 532, "N", "pn") + text(520, 532, "L", "pn");
  s += text(890, 607, "N  (F1 4번)", "src", "end") + text(890, 645, "L  (F1 2번) · AC 220V", "src", "end");
  s += text(50, 40, "입력 DC 24V", "sub", "start") + text(830, 40, "램프 AC 220V", "sub");
  return `<svg class="plcsvg" viewBox="0 0 900 660" role="img" aria-label="PLC 결선도">${s}</svg>`;
}

function paintPlcWires(uf) {
  document.querySelectorAll("#refplc [data-a]").forEach(p => {
    const a = key(p.dataset.a), b = key(p.dataset.b);
    // 단자대 공통처럼 한 단자만 가리키는 선은 그 단자에 전선이 있으면 칠한다
    p.classList.toggle("done", a === b ? wires.some(w => w.slice(0, 2).some(id => key(id) === a)) : uf.same(a, b));
  });
}
