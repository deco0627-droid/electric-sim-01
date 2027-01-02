/* 전기기능사 시퀀스도 배치: 원본 도면처럼 열 간격을 같게 하고 접점을 같은 높이의 줄에 맞춘다.
   요소의 좌표만 옮기므로 id·결선·동작은 그대로다. */
(() => {
  // 지금 열 x → 원본 도면의 열 번호(EOCR 코일 = 0). 간격은 72.
  const COL = {
    "01": { 405: 0, 465: 1, 525: 2, 585: 3, 629: 4, 715: 6, 795: 7, 855: 8, 920: 9, 985: 10, 1050: 11, 1110: 12 },
    "02": { 405: 0, 470: 1, 525: 2, 569: 3, 655: 5, 735: 6, 803: 7, 963: 8, 1028: 9, 1093: 10, 1153: 11, 1213: 12 },
    "03": { 405: 0, 470: 1, 525: 2, 595: 3, 660: 4, 790: 5, 865: 6, 960: 8, 1028: 9, 1100: 9, 1175: 10, 1235: 11 },
    "04": { 405: 0, 470: 1, 525: 2, 665: 3, 595: 5, 755: 6, 823: 7, 885: 8, 950: 9, 1020: 10, 1095: 11, 1155: 12 },
    "05": { 405: 0, 470: 1, 525: 2, 665: 3, 595: 5, 755: 6, 823: 7, 885: 7, 950: 8, 1020: 9, 1085: 10, 1165: 11, 1230: 12 },
    "06": { 405: 0, 530: 1, 590: 2, 645: 3, 755: 5, 835: 6, 903: 7, 975: 8, 1055: 9, 1120: 10, 1250: 11, 1315: 11, 1185: 12 },
    "07": { 405: 0, 470: 1, 525: 2, 665: 3, 595: 5, 755: 6, 823: 7, 885: 8, 950: 9, 1020: 10, 1095: 11, 1155: 12 },
    "08": { 405: 0, 465: 1, 665: 2, 595: 4, 755: 5, 820: 6, 885: 7, 950: 8, 1020: 9, 1090: 10, 1155: 11, 1220: 12 },
    "09": { 405: 0, 465: 1, 535: 2, 605: 3, 675: 4, 745: 5, 815: 6, 905: 8, 975: 9, 1045: 10, 1115: 11, 1185: 12 }
  };
  const NODE = { 215: 275, 220: 275, 225: 275, 240: 275, 325: 358, 328: 358, 330: 358, 341: 358 }; // 갈림점 높이
  const ROW = [170, 235, 315, 400]; // 접점 줄(가운데 높이)
  const rowOf = c => c <= 200 ? ROW[0] : c < 250 ? ROW[1] : c <= 320 ? ROW[2] : ROW[3];
  const OVERRIDE = { "02": { "t-on": ROW[1] } };
  // 10~18번: 열은 [첫 열 x, 마지막 열 x, 새 간격], node는 갈림점 높이, row는 접점 높이(적지 않은 접점은 맨 윗줄 170).
  // wl은 WL 두 열에서만 다른 갈림점 높이.
  const LOW = { "eocr-no": 395 }, LOW2 = { "eocr-no": 420 };
  const WIDE = {
    "10": { cols: [675, 1225, 56], node: { 215: 345, 325: 425, 254: 210, 320: 345, 405: 275 }, row: { ...LOW, ls1: 395, "t1-on": 395, ls2: 395, "t2-on": 395, "mc1-nc-wl": 235, "mc2-nc-wl": 235 } },
    "11": { cols: [675, 1125, 67], node: { 215: 345, 325: 425, 254: 210, 290: 345, 405: 275 }, row: { ...LOW, ls1: 395, "x2-ref": 395, ls2: 395, "x1-ref": 395, "mc1-nc-wl": 235, "mc2-nc-wl": 235 } },
    "12": { cols: [645, 1095, 67], node: { 215: 345, 325: 425, 254: 210, 290: 345 }, wl: [945, 995, 210], row: { ...LOW, ls1: 395, "mc1-aux": 395, ls2: 395 } },
    "13": { cols: [645, 1095, 67], node: { 215: 345, 325: 425, 254: 210, 290: 345, 330: 345 }, wl: [945, 995, 210], row: { ...LOW, "t2-gate": 275, ls2: 395, "mc1-aux": 395, "x1-cross": 395 } },
    "14": { cols: [645, 1045, 72], node: { 215: 370, 325: 450, 254: 210, 330: 290, 334: 290, 440: 445 }, row: { ...LOW2, x1a: 245, x2a: 315, "t1-cut": 400, "x1-par": 245, "x2-par": 245, "t2-cut": 400, "mc2-nc-wl": 235 } },
    "15": { cols: [645, 1095, 67], node: { 215: 370, 325: 450, 250: 210, 330: 290, 374: 355, 440: 445 }, row: { ...LOW2, "x1aux-a": 245, "x2aux-a": 245, "t1-cut": 400, "x1aux-b": 240, "x2aux-b": 310, "t2-cut": 400, "mc2-no-wl": 235 } },
    "16": { cols: [645, 1095, 67], node: { 215: 370, 325: 450, 250: 210, 310: 445, 400: 370 }, row: { ...LOW2, "t1-aux": 245, "t2-mc2": 420, "t2-wl": 420 } },
    "17": { cols: [645, 1045, 72], node: { 215: 370, 325: 450, 250: 210, 442: 365, 400: 370 }, row: { ...LOW2, "x1aux-a": 245, "x1aux-b": 245, "x2aux-a": 315, "x2aux-b": 315, "t1-gate": 245, "t2-mc2": 420, "t2-wl": 420 } },
    "18": { cols: [645, 1095, 67], node: { 215: 370, 325: 450, 442: 365, 270: 210 }, row: { ...LOW2, "x1aux-m1": 245, "x2aux-m1": 315, "x1aux-m2": 245, "x2aux-m2": 315 } }
  };

  function relayout(dNum) {
    const svg = document.getElementById(dNum === "01" ? "ns-circuit" : `ns-circuit-${dNum}`);
    const wide = WIDE[dNum], node = wide ? wide.node : NODE;
    let col = COL[dNum];
    if (wide) { // 새 x를 열 번호(72 간격)로 바꿔 같은 계산을 쓴다.
      const [first, last, pitch] = wide.cols;
      col = { 405: 0, 465: 1 };
      for (let x = first; x <= last; x += 50) col[x] = (645 + (x - first) / 50 * pitch - 405) / 72;
    }
    if (!svg || !col || svg.dataset.relaid) return;
    svg.dataset.relaid = "1";
    const num = (el, a) => +el.getAttribute(a);
    const anchors = Object.keys(col).map(Number).sort((a, b) => a - b);
    const delta = a => Math.round(405 + 72 * col[a]) - a;
    const flsEl = svg.querySelector('[id$="-coil-fls"]');
    const fls = flsEl ? num(flsEl, "x") + num(flsEl, "width") / 2 : null;

    // 접점: 바로 앞의 단자 점 두 개로 위치를 안다.
    const contacts = [];
    svg.querySelectorAll('[id*="-c-"]').forEach(el => {
      const a = el.previousElementSibling, b = a?.previousElementSibling;
      let x, y1, y2;
      if ([a, b].every(n => n?.matches("circle.pin-dot")) && num(a, "cx") === num(b, "cx")) {
        x = num(a, "cx"); y1 = Math.min(num(a, "cy"), num(b, "cy")); y2 = Math.max(num(a, "cy"), num(b, "cy"));
      } else if (el.matches("line") && num(el, "x1") === num(el, "x2")) { // 점이 따로 그려진 접점은 접점 바로 계산
        x = num(el, "x1") + (el.matches(".nc-bar") ? 4 : -8); y1 = num(el, "y1") + 3; y2 = num(el, "y2") - 3;
      } else return;
      const name = el.id.replace(/^ns\d*-c-/, "");
      const target = wide ? wide.row[name] ?? ROW[0] : OVERRIDE[dNum]?.[name] ?? rowOf((y1 + y2) / 2);
      contacts.push({ x, y1, y2, dy: Math.round(target - (y1 + y2) / 2) });
    });

    const fx = (x, y) => {
      if (x <= 430 || (y < 130 && x <= (wide ? 615 : 510))) return x;
      if (fls && x <= fls + 70 && ((y >= 425 && x >= fls - 17) || (y >= 525 && x >= fls - 70))) return x + delta(fls);
      const near = anchors.reduce((p, a) => Math.abs(x - a) < Math.abs(x - p) ? a : p);
      if (Math.abs(x - near) <= 45) return x + delta(near);
      const hi = anchors.find(a => a > x), lo = [...anchors].reverse().find(a => a < x);
      if (hi === undefined || lo === undefined) return x + delta(near);
      return Math.round(lo + delta(lo) + (x - lo) / (hi - lo) * (hi + delta(hi) - lo - delta(lo)));
    };
    const fy = (x, y) => {
      if (x <= 380) return y; // 주회로는 그대로
      const c = contacts.find(c => Math.abs(x - c.x) <= 6 && y >= c.y1 - 6 && y <= c.y2 + 6);
      if (c) return y + c.dy;
      if (wide?.wl && y === 290 && x >= wide.wl[0] && x <= wide.wl[1]) return wide.wl[2];
      return node[y] ?? y;
    };
    // 기호와 이름표는 가까운 접점을 따라 통째로 옮긴다.
    const shift = (x, y) => {
      let best = null;
      contacts.forEach(c => {
        if (y >= c.y1 - 10 && y <= c.y2 + 10 && Math.abs(x - c.x) <= 40 && (!best || Math.abs(x - c.x) < Math.abs(x - best.x))) best = c;
      });
      return best ? [fx(best.x, y < 130 ? 200 : y) - best.x, best.dy] : [fx(x, y) - x, 0];
    };
    const set = (el, o) => Object.entries(o).forEach(([k, v]) => el.setAttribute(k, v));

    svg.querySelectorAll("path, circle, line, rect, text, polygon").forEach(el => {
      if (el.matches("path.wire")) {
        let x = 0, y = 0;
        set(el, { d: el.getAttribute("d").match(/[MHVL][^MHVL]*/g).map(cmd => {
          const n = cmd.slice(1).trim().split(/[ ,]+/).map(Number);
          if (cmd[0] === "H") { x = n[0]; return `H${fx(x, y)}`; }
          if (cmd[0] === "V") { y = n[0]; return `V${fy(x, y)}`; }
          [x, y] = n;
          return `${cmd[0]}${fx(x, y)} ${fy(x, y)}`;
        }).join(" ") });
      } else if (el.matches("circle.junction")) {
        const x = num(el, "cx"), y = num(el, "cy");
        set(el, { cx: fx(x, y), cy: fy(x, y) });
      } else if (el.matches("circle")) {
        const [dx, dy] = shift(num(el, "cx"), num(el, "cy"));
        set(el, { cx: num(el, "cx") + dx, cy: num(el, "cy") + dy });
      } else if (el.matches("line")) {
        const x1 = num(el, "x1"), x2 = num(el, "x2"), y1 = num(el, "y1"), y2 = num(el, "y2");
        if (Math.abs(x2 - x1) > 40) set(el, { x1: fx(x1, y1), x2: fx(x2, y2) });
        else {
          const [dx, dy] = shift((x1 + x2) / 2, (y1 + y2) / 2);
          set(el, { x1: x1 + dx, x2: x2 + dx, y1: y1 + dy, y2: y2 + dy });
        }
      } else if (el.matches("rect")) {
        const dx = shift(num(el, "x") + num(el, "width") / 2, num(el, "y") + num(el, "height") / 2);
        set(el, { x: num(el, "x") + dx[0], y: num(el, "y") + dx[1] });
      } else if (el.matches("text")) {
        const [dx, dy] = shift(num(el, "x"), num(el, "y") - 4);
        set(el, { x: num(el, "x") + dx, y: num(el, "y") + dy });
      } else {
        const attr = el.matches("polygon") ? "points" : "d", value = el.getAttribute(attr);
        const first = value.match(/-?[\d.]+/g).map(Number);
        const [dx, dy] = shift(first[0], first[1]);
        if (!dx && !dy) return;
        if (attr === "points") set(el, { points: first.map((v, i) => v + (i % 2 ? dy : dx)).join(" ") });
        else set(el, { d: value.replace(/([MLQCAZ])([^MLQCAZ]*)/g, (m, c, body) => {
          const n = (body.match(/-?[\d.]+/g) || []).map(Number);
          return c + " " + n.map((v, i) => c === "A" ? (i % 7 === 5 ? v + dx : i % 7 === 6 ? v + dy : v) : v + (i % 2 ? dy : dx)).join(" ") + " ";
        }) });
      }
    });
    // SS 이름은 두 접점 사이에 둔다.
    const ssX = ["ss-a", "ss-m"].map(n => svg.querySelector(`[id$="-c-${n}"]`)?.previousElementSibling).filter(Boolean).map(d => num(d, "cx"));
    if (ssX.length === 2) svg.querySelectorAll("text").forEach(t => { if (t.textContent.trim() === "SS") set(t, { x: (ssX[0] + ssX[1]) / 2, y: 140, "text-anchor": "middle" }); });
    const box = svg.getAttribute("viewBox").split(" ");
    svg.setAttribute("viewBox", `-30 ${box[1]} ${box[2]} ${box[3]}`);
  }
  window.elecSeqLayout = { relayout };
  relayout("01"); // 01번 도면은 HTML에 그대로 있어 바로 옮긴다.
})();
