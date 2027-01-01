/* 비밀번호로 문제 데이터를 풀고, 풀린 뒤에 화면 코드를 불러온다. 비밀번호가 틀리면 데이터를 읽을 수 없다. */
(() => {
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function decrypt(pw) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: bytes(LOCKED.salt), iterations: LOCKED.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(LOCKED.iv) }, key, bytes(LOCKED.data)));
}
const add = props => new Promise((done, fail) => {
  const s = Object.assign(document.createElement("script"), props);
  s.onload = done; s.onerror = fail;
  document.body.appendChild(s);
  if (!props.src) done();
});
const form = document.getElementById("lock"), msg = document.getElementById("lockmsg"), STORE = "course_pw";
let busy = false;
async function open(pw) {
  if (busy) return;
  busy = true; msg.textContent = "확인 중…";
  let code;
  try { code = await decrypt(pw); }
  catch (e) { busy = false; msg.textContent = "비밀번호가 맞지 않습니다."; sessionStorage.removeItem(STORE); return; }
  sessionStorage.setItem(STORE, pw);        // 이 탭을 닫기 전까지만 기억
  await add({ textContent: code });
  form.remove(); document.body.classList.remove("locked");
  for (const f of ["panel-core", "panel", "app"]) await add({ src: `assets/course/${f}.js` });
}
form.addEventListener("submit", e => { e.preventDefault(); open(document.getElementById("pw").value); });
if (sessionStorage.getItem(STORE)) open(sessionStorage.getItem(STORE));
})();
