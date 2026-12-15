/* My Coffee — Timers (Tetsu Kasuya 4:6 Guiado + Cronômetro Livre)
 * Inclui alertas sonoros por fase (Web Audio API) e bloqueio de descanso de tela (Wake Lock API + fallback).
 * Escrito em ES5 puro para compatibilidade total com Safari 9 (iPad Mini 1).
 */
(function (window) {
  window.MyCoffee = window.MyCoffee || {};

  function formatTime(totalSeconds) {
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    var mStr = mins < 10 ? "0" + mins : String(mins);
    var sStr = secs < 10 ? "0" + secs : String(secs);
    return mStr + ":" + sStr;
  }

  /* ==================== AUDIO (WEB AUDIO API — ES5) ==================== */
  var audioCtx = null;
  var soundEnabled = true;

  function getAudioContext() {
    if (audioCtx) { return audioCtx; }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) { return null; }
    try {
      audioCtx = new Ctx();
    } catch (e) {
      audioCtx = null;
    }
    return audioCtx;
  }

  function unlockAudio() {
    var ctx = getAudioContext();
    if (!ctx) { return; }
    try {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        ctx.resume();
      }
      // Buffer silencioso curto para desbloquear áudio no iOS Safari
      var buffer = ctx.createBuffer(1, 1, 22050);
      var source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      if (typeof source.start === "function") {
        source.start(0);
      } else if (typeof source.noteOn === "function") {
        source.noteOn(0);
      }
    } catch (e) {
      // Ignora caso o navegador bloqueie áudio
    }
  }

  function playTone(freq, offsetSec, durationSec, volume) {
    if (!soundEnabled) { return; }
    var ctx = getAudioContext();
    if (!ctx) { return; }
    try {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        ctx.resume();
      }
      var now = ctx.currentTime + (offsetSec || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.25, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch (e) {
      // Fallback silencioso
    }
  }

  function playStartChime() {
    playTone(660, 0, 0.22, 0.22);
  }

  function playPhaseChime() {
    playTone(880, 0, 0.22, 0.28);
    playTone(1174.66, 0.24, 0.32, 0.28);
    if (window.navigator && typeof window.navigator.vibrate === "function") {
      try {
        window.navigator.vibrate([120, 60, 120]);
      } catch (e) {}
    }
  }

  function playFinishChime() {
    playTone(523.25, 0, 0.22, 0.28);
    playTone(659.25, 0.22, 0.22, 0.28);
    playTone(783.99, 0.44, 0.45, 0.30);
    if (window.navigator && typeof window.navigator.vibrate === "function") {
      try {
        window.navigator.vibrate([180, 80, 180, 80, 260]);
      } catch (e) {}
    }
  }

  /* ==================== KEEP AWAKE (WAKE LOCK + FALLBACK) ==================== */
  var wakeLockSentinel = null;
  var wakeKeepAliveInterval = null;
  var kWakeStatusEl = document.getElementById("kasuya-wakelock-status");
  var freeWakeStatusEl = document.getElementById("free-wakelock-status");

  function setWakeStatusUI(text, isOn) {
    var cls = isOn ? "timer-status-pill is-wakelock-on" : "timer-status-pill";
    if (kWakeStatusEl) {
      kWakeStatusEl.innerHTML = text;
      kWakeStatusEl.className = cls;
    }
    if (freeWakeStatusEl) {
      freeWakeStatusEl.innerHTML = text;
      freeWakeStatusEl.className = cls;
    }
  }

  function isAnyTimerRunning() {
    return (kInterval !== null) || (freeInterval !== null);
  }

  function startSilentKeepAlive() {
    if (wakeKeepAliveInterval) { return; }
    // Mantém o contexto de áudio acordado periodicamente em dispositivos antigos (ex: iPad Mini 1 / Safari 9)
    wakeKeepAliveInterval = window.setInterval(function () {
      if (!isAnyTimerRunning()) { return; }
      var ctx = getAudioContext();
      if (!ctx) { return; }
      try {
        var buffer = ctx.createBuffer(1, 1, 22050);
        var src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        if (typeof src.start === "function") {
          src.start(0);
        }
      } catch (e) {}
    }, 20000);
  }

  function stopSilentKeepAlive() {
    if (wakeKeepAliveInterval) {
      window.clearInterval(wakeKeepAliveInterval);
      wakeKeepAliveInterval = null;
    }
  }

  function requestWakeLock() {
    unlockAudio();
    startSilentKeepAlive();

    if (window.navigator && window.navigator.wakeLock && typeof window.navigator.wakeLock.request === "function") {
      try {
        var req = window.navigator.wakeLock.request("screen");
        if (req && typeof req.then === "function") {
          req.then(function (sentinel) {
            if (!isAnyTimerRunning()) {
              if (sentinel && typeof sentinel.release === "function") {
                try { sentinel.release(); } catch (e) {}
              }
              setWakeStatusUI("Tela ativa: aguardando", false);
              return;
            }
            wakeLockSentinel = sentinel;
            setWakeStatusUI("Tela ativa: ligada", true);
            if (sentinel && typeof sentinel.addEventListener === "function") {
              sentinel.addEventListener("release", function () {
                wakeLockSentinel = null;
                if (!isAnyTimerRunning()) {
                  setWakeStatusUI("Tela ativa: aguardando", false);
                }
              });
            }
          }, function () {
            setWakeStatusUI("Tela ativa: modo compatível", true);
          });
          return;
        }
      } catch (e) {
        // Segue para modo compatível
      }
    }

    setWakeStatusUI("Tela ativa: modo compatível", true);
  }

  function releaseWakeLockIfIdle() {
    if (isAnyTimerRunning()) { return; }
    stopSilentKeepAlive();
    if (wakeLockSentinel && typeof wakeLockSentinel.release === "function") {
      try {
        wakeLockSentinel.release();
      } catch (e) {}
      wakeLockSentinel = null;
    }
    setWakeStatusUI("Tela ativa: aguardando", false);
  }

  function handleVisibilityChange() {
    if (document.visibilityState === "visible" && isAnyTimerRunning() && !wakeLockSentinel) {
      requestWakeLock();
    }
  }

  /* ==================== 1. TETSU KASUYA 4:6 ==================== */
  var kCoffeeInput = document.getElementById("kasuya-coffee");
  var kFlavorSelect = document.getElementById("kasuya-flavor");
  var kStrengthSelect = document.getElementById("kasuya-strength");
  var kTotalTimeEl = document.getElementById("kasuya-total-time");
  var kNextCountdownEl = document.getElementById("kasuya-next-countdown");
  var kProgressBar = document.getElementById("kasuya-progress-bar");
  var kCurrentStepEl = document.getElementById("kasuya-current-step");
  var kStepsListEl = document.getElementById("kasuya-steps-list");
  var kStartBtn = document.getElementById("kasuya-start-btn");
  var kPauseBtn = document.getElementById("kasuya-pause-btn");
  var kResetBtn = document.getElementById("kasuya-reset-btn");
  var kSoundBtn = document.getElementById("kasuya-sound-btn");

  var kSteps = [];
  var kElapsed = 0;
  var kInterval = null;
  var kTotalDuration = 210; // 3:30 padrão para 5 despejos
  var kLastStepIndex = -1;
  var kFlashTimeout = null;

  function flashCurrentStep() {
    if (!kCurrentStepEl) { return; }
    kCurrentStepEl.className = "current-step-box is-phase-flash";
    if (kFlashTimeout) {
      window.clearTimeout(kFlashTimeout);
    }
    kFlashTimeout = window.setTimeout(function () {
      kCurrentStepEl.className = "current-step-box";
    }, 1200);
  }

  function buildKasuyaPlan() {
    var coffee = parseFloat(kCoffeeInput.value);
    if (isNaN(coffee) || coffee < 5) { coffee = 20; }
    var totalWater = Math.round(coffee * 15); // Proporção 1:15

    var first40 = Math.round(totalWater * 0.4);
    var last60 = totalWater - first40;

    var flavor = kFlavorSelect.value;
    var p1, p2;
    if (flavor === "sweet") {
      p1 = Math.round(first40 * 0.4167);
      p2 = first40 - p1;
    } else if (flavor === "bright") {
      p1 = Math.round(first40 * 0.5833);
      p2 = first40 - p1;
    } else {
      p1 = Math.round(first40 / 2);
      p2 = first40 - p1;
    }

    var strength = kStrengthSelect.value;
    var finalCount = 3;
    if (strength === "light") { finalCount = 2; }
    if (strength === "strong") { finalCount = 4; }

    var pours = [
      { amount: p1, label: "Despejo 1 — Base de Acidez/Doçura (40%)" },
      { amount: p2, label: "Despejo 2 — Equilíbrio de Sabor (40%)" }
    ];

    var eachFinal = Math.floor(last60 / finalCount);
    var remainder = last60 - eachFinal * finalCount;
    var i;
    for (i = 0; i < finalCount; i++) {
      var amt = eachFinal + (i === finalCount - 1 ? remainder : 0);
      pours.push({
        amount: amt,
        label: "Despejo " + (i + 3) + " — Corpo e Intensidade (60%)"
      });
    }

    kSteps = [];
    var acc = 0;
    for (i = 0; i < pours.length; i++) {
      acc += pours[i].amount;
      kSteps.push({
        index: i,
        startSec: i * 45,
        amount: pours[i].amount,
        accumulated: acc,
        label: pours[i].label
      });
    }

    // Tempo total = último despejo + 30s de drenagem
    kTotalDuration = (pours.length - 1) * 45 + 30;
    renderKasuyaState();
  }

  function getActiveStepIndex(elapsedSec) {
    var idx = 0;
    var i;
    for (i = 0; i < kSteps.length; i++) {
      if (elapsedSec >= kSteps[i].startSec) {
        idx = i;
      }
    }
    return idx;
  }

  function renderKasuyaState() {
    kTotalTimeEl.innerHTML = formatTime(kElapsed);

    var pct = Math.min(100, Math.round((kElapsed / kTotalDuration) * 100));
    kProgressBar.style.width = pct + "%";

    var activeIdx = getActiveStepIndex(kElapsed);
    var current = kSteps[activeIdx];
    var nextStep = activeIdx + 1 < kSteps.length ? kSteps[activeIdx + 1] : null;

    if (kElapsed === 0 && !kInterval) {
      kNextCountdownEl.innerHTML = "00:45";
      var totalWater = kSteps.length ? kSteps[kSteps.length - 1].accumulated : 300;
      kCurrentStepEl.innerHTML =
        "Pronto para iniciar: <strong>" + (kCoffeeInput.value || 20) + "g</strong> de café &rarr; <strong>" + totalWater + " ml</strong> de água.";
    } else if (kElapsed >= kTotalDuration) {
      kNextCountdownEl.innerHTML = "00:00";
      kCurrentStepEl.innerHTML = "Extração concluída! Retire o coador e aproveite seu café.";
    } else {
      var remaining = nextStep ? (nextStep.startSec - kElapsed) : (kTotalDuration - kElapsed);
      kNextCountdownEl.innerHTML = formatTime(Math.max(0, remaining));
      kCurrentStepEl.innerHTML =
        "<strong>" + current.label + "</strong><br>" +
        "Adicione <strong>+" + current.amount + " ml</strong> (total na balança: <strong>" + current.accumulated + " ml</strong>)";
    }

    var html = "";
    var i;
    for (i = 0; i < kSteps.length; i++) {
      var st = kSteps[i];
      var cls = "";
      if (kElapsed > 0 || kInterval) {
        if (kElapsed >= kTotalDuration || i < activeIdx) {
          cls = "is-done";
        } else if (i === activeIdx) {
          cls = "is-current";
        }
      }
      html +=
        "<li class=\"" + cls + "\">" +
        "<strong>" + formatTime(st.startSec) + "</strong> · +" + st.amount + " ml " +
        "(total: " + st.accumulated + " ml) — " + st.label +
        "</li>";
    }
    html +=
      "<li class=\"" + (kElapsed >= kTotalDuration ? "is-done" : "") + "\">" +
      "<strong>" + formatTime(kTotalDuration) + "</strong> · Fim da drenagem e retirada do coador" +
      "</li>";
    kStepsListEl.innerHTML = html;
  }

  function startKasuya() {
    if (kInterval) { return; }
    unlockAudio();

    kCoffeeInput.disabled = true;
    kFlavorSelect.disabled = true;
    kStrengthSelect.disabled = true;
    kStartBtn.disabled = true;
    kPauseBtn.disabled = false;

    if (kElapsed >= kTotalDuration) {
      kElapsed = 0;
      kLastStepIndex = -1;
    }

    var initialIdx = getActiveStepIndex(kElapsed);
    if (kElapsed === 0) {
      kLastStepIndex = 0;
      playStartChime();
      flashCurrentStep();
    } else {
      kLastStepIndex = initialIdx;
    }

    kInterval = window.setInterval(function () {
      kElapsed += 1;

      if (kElapsed >= kTotalDuration) {
        kElapsed = kTotalDuration;
        playFinishChime();
        flashCurrentStep();
        pauseKasuya();
        renderKasuyaState();
        return;
      }

      var newIdx = getActiveStepIndex(kElapsed);
      if (newIdx !== kLastStepIndex) {
        kLastStepIndex = newIdx;
        playPhaseChime();
        flashCurrentStep();
      }

      renderKasuyaState();
    }, 1000);

    requestWakeLock();
    renderKasuyaState();
  }

  function pauseKasuya() {
    if (kInterval) {
      window.clearInterval(kInterval);
      kInterval = null;
    }
    kStartBtn.disabled = false;
    kPauseBtn.disabled = true;
    releaseWakeLockIfIdle();
  }

  function resetKasuya() {
    pauseKasuya();
    kElapsed = 0;
    kLastStepIndex = -1;
    kCoffeeInput.disabled = false;
    kFlavorSelect.disabled = false;
    kStrengthSelect.disabled = false;
    buildKasuyaPlan();
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    if (kSoundBtn) {
      kSoundBtn.innerHTML = soundEnabled ? "Som: Ligado" : "Som: Desligado";
      kSoundBtn.setAttribute("aria-pressed", soundEnabled ? "true" : "false");
    }
    if (soundEnabled) {
      unlockAudio();
      playStartChime();
    }
  }

  /* ==================== 2. CRONÔMETRO LIVRE ==================== */
  var freeClockEl = document.getElementById("free-clock-display");
  var freeBloomEl = document.getElementById("free-bloom-display");
  var freeStartBtn = document.getElementById("free-start-btn");
  var freeBloomBtn = document.getElementById("free-bloom-btn");
  var freeResetBtn = document.getElementById("free-reset-btn");
  var freeToNoteBtn = document.getElementById("free-to-note-btn");

  var freeElapsed = 0;
  var freeInterval = null;
  var freeBloomSec = null;

  function renderFreeClock() {
    freeClockEl.innerHTML = formatTime(freeElapsed);
    freeBloomEl.innerHTML = "Bloom marcado: " + (freeBloomSec !== null ? formatTime(freeBloomSec) : "—");
  }

  function toggleFreeClock() {
    if (freeInterval) {
      window.clearInterval(freeInterval);
      freeInterval = null;
      freeStartBtn.innerHTML = "Retomar";
      freeBloomBtn.disabled = true;
      releaseWakeLockIfIdle();
    } else {
      freeStartBtn.innerHTML = "Pausar";
      freeBloomBtn.disabled = false;
      freeInterval = window.setInterval(function () {
        freeElapsed += 1;
        renderFreeClock();
      }, 1000);
      requestWakeLock();
    }
  }

  function markFreeBloom() {
    freeBloomSec = freeElapsed;
    renderFreeClock();
  }

  function resetFreeClock() {
    if (freeInterval) {
      window.clearInterval(freeInterval);
      freeInterval = null;
    }
    freeElapsed = 0;
    freeBloomSec = null;
    freeStartBtn.innerHTML = "Iniciar";
    freeBloomBtn.disabled = true;
    releaseWakeLockIfIdle();
    renderFreeClock();
  }

  function initTimers() {
    var subBtns = document.querySelectorAll(".subtab-btn");
    var i;
    for (i = 0; i < subBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-subtab");
          var j;
          for (j = 0; j < subBtns.length; j++) {
            subBtns[j].className = subBtns[j].getAttribute("data-subtab") === target ? "subtab-btn is-active" : "subtab-btn";
          }
          var panels = document.querySelectorAll(".subtab-panel");
          for (j = 0; j < panels.length; j++) {
            panels[j].className = panels[j].id === "subtab-" + target ? "subtab-panel is-active" : "subtab-panel";
          }
        });
      })(subBtns[i]);
    }

    // Kasuya listeners
    kCoffeeInput.addEventListener("input", buildKasuyaPlan);
    kCoffeeInput.addEventListener("change", buildKasuyaPlan);
    kFlavorSelect.addEventListener("change", buildKasuyaPlan);
    kStrengthSelect.addEventListener("change", buildKasuyaPlan);
    kStartBtn.addEventListener("click", startKasuya);
    kPauseBtn.addEventListener("click", pauseKasuya);
    kResetBtn.addEventListener("click", resetKasuya);
    if (kSoundBtn) {
      kSoundBtn.addEventListener("click", toggleSound);
    }
    buildKasuyaPlan();

    // Free clock listeners
    freeStartBtn.addEventListener("click", toggleFreeClock);
    freeBloomBtn.addEventListener("click", markFreeBloom);
    freeResetBtn.addEventListener("click", resetFreeClock);
    freeToNoteBtn.addEventListener("click", function () {
      if (window.MyCoffee.prefillTimeFromTimer) {
        window.MyCoffee.prefillTimeFromTimer(
          freeBloomSec !== null ? formatTime(freeBloomSec) : "",
          freeElapsed > 0 ? formatTime(freeElapsed) : ""
        );
      }
      if (window.MyCoffee.switchTab) {
        window.MyCoffee.switchTab("notes");
      }
    });
    renderFreeClock();

    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  window.MyCoffee.initTimers = initTimers;
})(window);
