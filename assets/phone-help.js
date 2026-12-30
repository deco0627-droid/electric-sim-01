/* 핸드폰 화면에서는 일부를 숨기므로, 처음 들어온 사람에게 사용 방법을 알려주고 "❓ 사용법" 버튼을 둔다. */
(function () {
  const phone = matchMedia("(max-width: 600px), (max-height: 500px) and (max-width: 960px)");
  const ZOOM = "<li>작아서 누르기 어려우면 <b>두 손가락으로 확대</b>하세요.</li>";
  const GUIDE = {
    elec: ["전기·승강기 사용법", `<li>위에서 <b>도면 번호</b>를 고릅니다.</li>
      <li><b>배선:</b> 제어판의 나사 단자 두 곳을 차례로 누르면 선이 연결됩니다.</li>
      <li>색 버튼 줄을 <b>옆으로 밀면</b> 선 삭제 · 취소 · 동작시험 · 정답 회로가 나옵니다.</li>
      <li>시퀀스도는 제어판 <b>아래</b>에 있습니다. 내부회로도는 전기기능사 내부회로도는 <b>③ 내부회로도</b> 탭에서 봅니다.</li>${ZOOM}`,
      "핸드폰에서는 작업 시간(타이머)과 파일 저장·불러오기를 숨겼습니다. 태블릿이나 PC에서 쓸 수 있습니다."],
    rail: ["철도전기신호 사용법", `<li>위에서 <b>과제</b>를 고릅니다. <b>📋 동작사항</b>을 먼저 읽어 보세요.</li>
      <li><b>배선:</b> 단자 두 곳을 차례로 누르면 연결되고, 선을 누르면 지워집니다.</li>
      <li><b>▶ 동작시험</b>을 누른 뒤 전원을 넣고 버튼을 눌러 봅니다.</li>
      <li>시퀀스도는 제어판 <b>아래</b>에 있습니다.</li>${ZOOM}`, ""],
    etron: ["전자기능사 사용법", `<li>위에서 <b>과제</b>를 고릅니다. 메뉴 줄은 <b>옆으로 밀면</b> 더 있습니다.</li>
      <li><b>부품 배치</b>를 누르고 부품을 고른 뒤 기판의 구멍을 누릅니다.</li>
      <li><b>배선</b>을 누르고 구멍을 차례로 누릅니다. 버튼 줄도 옆으로 밉니다.</li>
      <li><b>회로도</b>와 <b>학생 안내</b>는 제목을 누르면 펼쳐집니다.</li>
      <li>기판은 크게 보입니다. <b>부품 배치</b> 상태에서 밀어서 옮기고, <b>전체 보기</b>로 한눈에 볼 수 있습니다.</li>
      <li><b>⛶ 크게 작업</b>을 누르면 기판이 화면을 채웁니다.</li>${ZOOM}`, ""]
  };
  const shown = el => el && !el.hidden && !el.classList.contains("hidden");
  // 지금 보고 있는 화면의 종류. 메인 화면에서는 null.
  const current = () => {
    if (document.getElementById("tab-board")) return "etron";
    if (shown(document.getElementById("main-menu"))) return null;
    return shown(document.getElementById("rail-screen")) ? "rail" : "elec";
  };
  const style = document.createElement("style");
  style.textContent = `.ph-btn { display: none; }
    @media (max-width: 600px), (max-height: 500px) and (max-width: 960px) { header .ph-btn { display: inline-block; flex: none; order: -1; font: inherit; font-size: 12px; font-weight: 900; padding: 6px 8px; border-radius: 6px; border: 1px solid #38bdf8; background: #0c4a6e; color: #e0f2fe; cursor: pointer; white-space: nowrap; } }
    #ph-help { position: fixed; inset: 0; z-index: 10000; display: flex; padding: 14px; overflow: auto; background: rgba(2,6,23,.82); }
    #ph-help > div { margin: auto; width: min(420px, 100%); padding: 18px; border-radius: 16px; background: #fff; color: #0f172a; font-size: 15px; line-height: 1.6; }
    #ph-help h2 { margin: 0 0 8px; font-size: 20px; } #ph-help ul { margin: 0; padding-left: 20px; } #ph-help p { margin: 10px 0 0; font-size: 13px; color: #64748b; }
    #ph-help button { width: 100%; margin-top: 14px; padding: 13px; border: 0; border-radius: 10px; background: #2563eb; color: #fff; font: inherit; font-size: 18px; font-weight: 900; cursor: pointer; }`;
  document.head.appendChild(style);
  function open(kind) {
    if (document.getElementById("ph-help")) return;
    const [title, items, note] = GUIDE[kind], box = document.createElement("div");
    box.id = "ph-help";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = `<div><h2>📱 ${title}</h2><ul>${items}</ul>${note ? `<p>${note}</p>` : ""}<p>위쪽의 <b>❓ 사용법</b> 버튼으로 다시 볼 수 있습니다.</p><button type="button">알겠어요</button></div>`;
    box.querySelector("button").addEventListener("click", () => {
      try { localStorage.setItem("phone_help_" + kind, "1"); } catch (e) {}
      box.remove();
    });
    document.body.appendChild(box);
  }
  document.querySelectorAll("body > header, #rail-screen > header").forEach(header => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ph-btn";
    b.textContent = "❓ 사용법";
    b.addEventListener("click", () => open(current() || "elec"));
    header.appendChild(b);
  });
  const auto = () => {
    const kind = phone.matches && current();
    let seen = true;
    try { seen = !kind || localStorage.getItem("phone_help_" + kind) === "1"; } catch (e) {}
    // 철도의 "이어서 하기" 창이 떠 있으면 그 뒤에 보여준다.
    if (!seen && !document.getElementById("rail-resume")) open(kind);
  };
  setInterval(auto, 700);
})();
