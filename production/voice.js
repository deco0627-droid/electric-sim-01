/* 선생님 목소리. 미리 만들어 둔 음성(Supertonic 6번 목소리)을 들려주고, 없는 말만 브라우저의 글 읽어 주기로 읽는다.
   음성 파일과 목록(lines.js)은 tools/build-voice.mjs 로 만든다. 생산자동화의 윤부장과 범용선반의 김부장이 함께 쓴다 */
(function (g) {
  const MALE = /injoon|hyunsu|bongjin|gookmin|minsu|인준|현수|봉진|국민|민수|남성|남자|\bmale\b/i, synth = g.speechSynthesis;
  const SILENT = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";
  // box: 켜고 끄는 체크 상자, folder: 음성 파일 자리, lines: { 말: 파일 이름 }, spoken: 화면의 글 → 읽을 말, key: 켜고 끈 것을 기억할 이름
  function createVoice({ box, folder, lines = {}, spoken = t => t, first = /injoon|인준/i, pitch = 0.6, rate = 0.95, key }) {
    const player = new Audio(); player.preload = "auto";
    let waiting = null, opened = false, turn = 0;
    try { const v = key && localStorage.getItem(key); if (v) box.checked = v === "1"; } catch { /* 저장소를 못 쓰면 기본값 */ }
    const awake = () => opened || (navigator.userActivation ? navigator.userActivation.hasBeenActive : false);
    const playing = () => !player.paused && !player.ended && player.src !== SILENT;
    function pick() {
      const ko = synth.getVoices().filter(v => /^ko/i.test(v.lang)), man = ko.filter(v => MALE.test(v.name));
      return { voice: man.find(v => first.test(v.name)) || man[0] || ko.find(v => v.localService) || ko[0], man: man.length > 0 };
    }
    function read(text) {
      if (!synth) return;
      if (!synth.getVoices().length) { waiting = text; return; }                    // 목소리 목록은 조금 늦게 온다
      const { voice, man } = pick(), u = new SpeechSynthesisUtterance(text);
      u.lang = "ko-KR"; if (voice) u.voice = voice; u.pitch = man ? pitch : 0.1; u.rate = man ? rate : 0.92; synth.speak(u);
    }
    function stop() { turn++; waiting = null; player.pause(); synth?.cancel(); }
    // soft: 다른 말을 하고 있으면 끼어들지 않는다
    function speak(text, soft) {
      if (!box.checked || !text) return;
      if (!awake()) { waiting = text; return; }                                    // 브라우저는 화면을 한 번 누른 뒤부터 소리를 허락한다
      if (soft && (playing() || synth?.speaking)) return;
      stop(); const mine = turn, say = spoken(text), id = lines[say];
      if (!id) return read(say);
      player.src = folder + id + ".mp3"; player.play().catch(e => { if (mine !== turn) return; if (e.name === "NotAllowedError") waiting = text; else read(say); });
    }
    const late = () => { if (waiting) { const w = waiting; waiting = null; speak(w); } };
    synth?.addEventListener?.("voiceschanged", late);
    for (const t of ["pointerup", "click", "keyup"]) addEventListener(t, () => {
      if (!opened) { opened = true; if (!waiting && !playing()) { player.src = SILENT; player.play().catch(() => { opened = false; }); } }      // 아이폰은 손가락이 닿은 순간에 한 번 틀어야 한다
      late();
    });
    box.addEventListener("change", () => { try { if (key) localStorage.setItem(key, box.checked ? "1" : "0"); } catch { /* 기억하지 않는다 */ } if (!box.checked) stop(); });
    return { speak, stop, get talking() { return playing() || !!synth?.speaking; } };
  }
  g.createVoice = createVoice;
})(globalThis);
