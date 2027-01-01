/* 도움말 단추와 창. rows: [[묶음 제목, [[조작, 설명], …]], …] */
(function (g) {
  g.createHelp = function (rows) {
    const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const box = document.createElement("dialog");
    box.className = "help";
    box.innerHTML = `<h2>조작 도움말</h2><div class="helpBody">${rows.map(([t, list]) => `<section><h3>${esc(t)}</h3><dl>${list.map(([k, d]) => `<dt>${k.split("+").map(x => `<kbd>${esc(x)}</kbd>`).join(" + ")}</dt><dd>${esc(d)}</dd>`).join("")}</dl></section>`).join("")}</div><form method="dialog"><button>닫기</button></form>`;
    document.body.append(box);
    box.onclick = e => { if (e.target === box) box.close(); };
    for (const b of document.querySelectorAll("[data-help]")) b.onclick = () => box.showModal();
    addEventListener("keydown", e => { if ((e.key === "?" || e.key === "F1") && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); if (!box.open) box.showModal(); } });
  };
})(globalThis);
