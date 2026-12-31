/* 동작시험·시퀀스 시뮬레이션에서 BZ가 동작하는 동안(승강기는 EOCR 트립 동안) 부저음을 낸다(Web Audio, 음원 파일 없음). */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  const btn = document.getElementById("buzzer-toggle");
  let muted = false, ctx = null, out = null;
  try { muted = localStorage.getItem("buzzer_muted") === "1"; } catch (e) {}
  const label = () => { if (btn) btn.textContent = muted ? "🔕 부저 소리 끔" : "🔔 부저 소리 켬"; };
  label();
  btn?.addEventListener("click", () => {
    muted = !muted;
    try { localStorage.setItem("buzzer_muted", muted ? "1" : "0"); } catch (e) {}
    label();
  });
  if (!AC) { if (btn) btn.hidden = true; return; }

  function build() {
    ctx = new AC();
    out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    const tone = ctx.createGain(); tone.gain.value = 0.6; tone.connect(out);
    // 떨림(트레몰로)을 줘서 제어반 부저처럼 들리게 한다.
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.type = "square"; lfo.frequency.value = 28; depth.gain.value = 0.4;
    lfo.connect(depth); depth.connect(tone.gain); lfo.start();
    [620, 660].forEach(f => { const o = ctx.createOscillator(); o.type = "square"; o.frequency.value = f; o.connect(tone); o.start(); });
  }
  // 브라우저는 사용자가 화면을 누른 뒤에만 소리를 허용한다.
  const unlock = () => { if (!ctx) build(); if (ctx.state === "suspended") ctx.resume(); };
  ["pointerdown", "keydown"].forEach(t => document.addEventListener(t, unlock, true));

  const sounding = () => {
    if (document.hidden) return false;
    const menu = document.getElementById("main-menu"), rail = document.getElementById("rail-screen");
    if ((menu && !menu.classList.contains("hidden")) || (rail && !rail.hidden)) return false;
    // 승강기 도면에는 BZ가 없으므로, 전원이 들어온 상태에서 EOCR이 트립되면 경보음을 낸다.
    if (document.body.classList.contains("exam-elevator")) {
      if (typeof ptStateEv !== "undefined" && ptStateEv.active && evPowerOn && ptStateEv.eocrTrip) return true;
      if (!document.querySelector("#sheet-sim.active")) return false;
      const input = ns_curInput();
      return !!(input.mccb && input.eocr);
    }
    if (typeof ptState !== "undefined" && ptState.active && ptState.bz) return true;
    if (window.simBuzzing?.()) return true; // 전기기능장 시뮬레이션
    return [...document.querySelectorAll('#sheet-sim.active [id$="-coil-bz"].on')].some(el => el.getClientRects().length > 0);
  };
  setInterval(() => {
    const on = sounding();
    window.__buzzing = on;
    if (ctx) out.gain.setTargetAtTime(on && !muted ? 0.07 : 0, ctx.currentTime, 0.008);
  }, 80);
})();
