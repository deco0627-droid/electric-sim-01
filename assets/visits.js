/* 방문자 카운터: 총합(오늘/누적)과 과목별 누적. index.html, electronics.html, master.html,
   course.html, contest.html, production/, lathe/ 가 함께 쓴다. 파일을 직접 열어 볼 때(file://)는 세지 않는다.
   내 기기 제외: 주소 끝에 ?me=1 을 붙여 한 번 접속하면 그 브라우저는 숫자만 읽고 올리지 않는다. (?me=0 해제) */
(function () {
  const BASE = "deco0627droid-electric-sim-01-";
  const EXAMS = { elec: "전기기능사", elevator: "승강기기능사", railway: "철도신호기능사", electronics: "전자기능사", master: "전기기능장", course: "전기공사산업기사", production: "생산자동화기능사", lathe: "범용선반", contest: "기능경기대회" };
  // 메인을 거치지 않고 따로 열리는 과목 페이지
  const direct = (location.pathname.match(/(electronics|master|course|contest)\.html$/) || location.pathname.match(/\/(production|lathe)\/[^/]*$/) || [])[1];
  let mine = false;
  try {
    const me = new URLSearchParams(location.search).get("me");
    if (me === "1") localStorage.setItem("visit_owner", "1");
    if (me === "0") localStorage.removeItem("visit_owner");
    mine = localStorage.getItem("visit_owner") === "1";
  } catch (e) {}
  if (location.protocol === "file:") mine = true;
  const seen = key => { try { return !!sessionStorage.getItem(key); } catch (e) { return false; } };
  const mark = key => { try { sessionStorage.setItem(key, "1"); } catch (e) {} };
  const url = (id, count) => `https://visitor-badge.laobi.icu/badge?page_id=${BASE}${id}${count && !mine ? "" : "&query_only=true"}`;
  const img = id => document.getElementById(id);
  // 외부 카운터 서비스는 요청이 몰리면 가끔 실패한다. 읽기 전용 요청만 다시 시도한다(카운트 요청은 두 번 셀 수 있어 제외).
  const show = (el, src, tries = 0) => {
    if (!el) return;
    el.onerror = src.includes("query_only") && tries < 3
      ? () => setTimeout(() => show(el, `${src}&r=${tries + 1}`, tries + 1), 1200 * (tries + 1)) : null;
    el.src = src;
  };

  // 총합: 메인 화면을 열 때마다 1회. 전자기능사·전기기능장은 메인을 거치지 않고 바로 들어온 경우에만 올린다.
  const countTotal = !direct || !seen("visit_total");
  mark("visit_total");
  const d = new Date();
  const day = `day-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // 배지 자리가 없는 페이지도 세어야 하므로 보이지 않는 그림으로 요청한다.
  show(img("visit-badge-today") || new Image(), url(day, countTotal));
  show(img("visit-badge-total") || new Image(), url("total", countTotal));
  [["visit-badge-today", "visit-menu-today", day], ["visit-badge-total", "visit-menu-total", "total"]].forEach(([from, to, id]) => {
    const src = img(from), sync = () => show(img(to), url(id, false) + `&t=${Date.now()}`);
    if (src) src.addEventListener("load", sync, { once: true });
  });

  // 과목별: 한 번 접속(탭)에서 과목당 1회만 올린다.
  const refresh = exam => show(img(`visit-menu-${exam}`), url(`exam-${exam}`, false) + `&t=${Date.now()}`);
  let current = null;
  function enter(exam) {
    // 메인에서 고르면 클릭과 선택상자 change가 연달아 온다. 두 번째가 배지 주소를 덮어쓰면 카운트 요청이 취소된다.
    if (!EXAMS[exam] || exam === current) return;
    current = exam;
    const count = !seen(`visit_exam_${exam}`);
    mark(`visit_exam_${exam}`);
    const rail = exam === "railway"; // 철도 화면은 따로 떠 있어 자체 배지를 쓴다.
    if (rail) {
      show(img("visit-rail-today"), url(day, false) + `&t=${Date.now()}`);
      show(img("visit-rail-total"), url("total", false) + `&t=${Date.now()}`);
    }
    const label = rail ? null : img("visit-exam-name"), badge = img(rail ? "visit-rail-exam" : "visit-badge-exam") || new Image();
    if (label) label.textContent = EXAMS[exam];
    badge.onload = () => refresh(exam);
    show(badge, url(`exam-${exam}`, count));
  }
  Object.keys(EXAMS).forEach(refresh);
  if (direct) enter(direct);
  else {
    const pick = v => enter(String(v).startsWith("rail") ? "railway" : v);
    document.addEventListener("click", e => { const b = e.target.closest?.("#main-menu [data-exam]"); if (b) pick(b.dataset.exam); }, true);
    img("examTypeSelect")?.addEventListener("change", e => pick(e.target.value));
    window.addEventListener("pageshow", () => Object.keys(EXAMS).forEach(refresh));
  }

  // 방문자 수는 화면에 보이지 않게 두고(세는 것은 그대로), 메인 화면의 톱니바퀴에서 비밀번호를 넣어야 보여준다.
  const hide = el => { if (el) el.style.display = "none"; };
  ["visit-badge-exam", "visit-badge-today", "visit-badge-total"].forEach(id => hide(img(id)?.parentElement));
  hide(img("visit-rail-exam")?.closest("div"));
  hide(document.querySelector("#main-menu .mm-visits"));
  hide(document.querySelector("#main-menu .mm-total"));

  // 비밀번호 확인용 값(SHA-256). 화면을 가리는 수준의 잠금이며 강한 보안은 아니다.
  const PASS = "4334efbdc5e026d5b30d838a0792f0aa2feb9876e633da9473c295d37083dc57";
  const sha = async text => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, "0")).join("");
  function openAdmin() {
    if (img("visit-admin")) return;
    const box = document.createElement("div");
    box.id = "visit-admin";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = `<form><h2>⚙ 관리</h2><input type="password" placeholder="비밀번호" autocomplete="off" aria-label="비밀번호">
      <p role="alert"></p><button type="submit">확인</button><button type="button" class="va-close">닫기</button></form>`;
    const form = box.querySelector("form"), input = box.querySelector("input");
    box.querySelector(".va-close").addEventListener("click", () => box.remove());
    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (await sha(input.value) !== PASS) { form.querySelector("p").textContent = "비밀번호가 맞지 않습니다."; input.select(); return; }
      const rows = [["오늘 총 방문", day], ["누적 총 방문", "total"], ...Object.entries(EXAMS).map(([k, name]) => [name, `exam-${k}`])];
      form.innerHTML = `<h2>📊 방문자 수</h2><dl>${rows.map(([name]) => `<dt>${name}</dt><dd><img alt="${name} 방문자 수"></dd>`).join("")}</dl>
        ${mine ? "<p>이 기기는 방문 집계에서 제외됩니다.</p>" : ""}<button type="button" class="va-close">닫기</button>`;
      form.querySelectorAll("img").forEach((el, i) => show(el, url(rows[i][1], false) + `&t=${Date.now()}`));
      form.querySelector(".va-close").addEventListener("click", () => box.remove());
    });
    document.body.appendChild(box);
    input.focus();
  }
  img("visit-admin-btn")?.addEventListener("click", openAdmin);
})();
