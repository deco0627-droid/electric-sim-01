/* 선생님 목소리(브라우저의 글 읽어 주기). 굵은 남자 목소리를 찾고, 없으면 있는 목소리를 가장 낮게 읽는다.
   생산자동화의 윤부장과 범용선반의 김부장이 함께 쓴다 */
(function (g) {
  const MALE = /injoon|hyunsu|bongjin|gookmin|minsu|인준|현수|봉진|국민|민수|남성|남자|\bmale\b/i, synth = g.speechSynthesis;
  // box: 켜고 끄는 체크 상자, first: 먼저 찾을 목소리, key: 켜고 끈 것을 기억할 이름
  function createVoice({ box, first, pitch = 0.6, rate = 0.95, key }) {
    let waiting = null;
    try { const v = key && localStorage.getItem(key); if (v) box.checked = v === "1"; } catch { /* 저장소를 못 쓰면 기본값 */ }
    const awake = () => navigator.userActivation ? navigator.userActivation.hasBeenActive : true;
    function pick() {
      const ko = synth.getVoices().filter(v => /^ko/i.test(v.lang)), man = ko.filter(v => MALE.test(v.name));
      return { voice: man.find(v => first.test(v.name)) || man[0] || ko.find(v => v.localService) || ko[0], man: man.length > 0 };
    }
    // soft: 다른 말을 하고 있으면 끼어들지 않는다
    function speak(text, soft) {
      if (!synth || !box.checked || !text) return;
      if (!awake() || !synth.getVoices().length) { waiting = text; return; }        // 화면을 한 번 누르기 전이나 목소리 목록이 오기 전에는 기다린다
      if (soft && (synth.speaking || synth.pending)) return;
      waiting = null; synth.cancel(); const { voice, man } = pick(), u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR"; if (voice) u.voice = voice; u.pitch = man ? pitch : 0.1; u.rate = man ? rate : 0.92; synth.speak(u);
      box.parentNode.title = man ? "목소리: " + voice.name : "이 브라우저에는 한국어 남자 목소리가 없어 낮은 음으로 읽습니다. 인터넷에 연결된 Microsoft Edge에서 열면 남자 목소리로 나옵니다.";
    }
    const late = () => { if (waiting) { const w = waiting; waiting = null; speak(w); } };
    synth?.addEventListener?.("voiceschanged", late);
    for (const t of ["pointerup", "keyup"]) addEventListener(t, () => setTimeout(late, 0));
    box.addEventListener("change", () => { try { if (key) localStorage.setItem(key, box.checked ? "1" : "0"); } catch { /* 기억하지 않는다 */ } if (!box.checked) { waiting = null; synth?.cancel(); } });
    return { speak, pick, get talking() { return !!synth?.speaking; } };
  }
  g.createVoice = createVoice;
})(globalThis);
