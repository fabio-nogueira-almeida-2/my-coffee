/* My Coffee — Timers (Tetsu Kasuya 4:6 Guiado + Cronômetro Livre)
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

  var kSteps = [];
  var kElapsed = 0;
  var kInterval = null;
  var kTotalDuration = 210; // 3:30 padrão para 5 despejos

  function buildKasuyaPlan() {
    var coffee = parseFloat(kCoffeeInput.value);
    if (isNaN(coffee) || coffee < 5) { coffee = 20; }
    var totalWater = Math.round(coffee * 15); // Proporção 1:15

    var first40 = Math.round(totalWater * 0.4);
    var last60 = totalWater - first40;

    var flavor = kFlavorSelect.value;
    var p1, p2;
    if (flavor === "sweet") {
      // 1º despejo menor (~42%), 2º despejo maior (~58%)
      p1 = Math.round(first40 * 0.4167);
      p2 = first40 - p1;
    } else if (flavor === "bright") {
      // 1º despejo maior (~58%), 2º despejo menor (~42%)
      p1 = Math.round(first40 * 0.5833);
      p2 = first40 - p1;
    } else {
      // Equilibrado (50% / 50%)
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

    // Atualiza lista de passos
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
    kCoffeeInput.disabled = true;
    kFlavorSelect.disabled = true;
    kStrengthSelect.disabled = true;
    kStartBtn.disabled = true;
    kPauseBtn.disabled = false;

    if (kElapsed >= kTotalDuration) {
      kElapsed = 0;
    }

    renderKasuyaState();
    kInterval = window.setInterval(function () {
      kElapsed += 1;
      if (kElapsed >= kTotalDuration) {
        kElapsed = kTotalDuration;
        pauseKasuya();
      }
      renderKasuyaState();
    }, 1000);
  }

  function pauseKasuya() {
    if (kInterval) {
      window.clearInterval(kInterval);
      kInterval = null;
    }
    kStartBtn.disabled = false;
    kPauseBtn.disabled = true;
  }

  function resetKasuya() {
    pauseKasuya();
    kElapsed = 0;
    kCoffeeInput.disabled = false;
    kFlavorSelect.disabled = false;
    kStrengthSelect.disabled = false;
    buildKasuyaPlan();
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
    } else {
      freeStartBtn.innerHTML = "Pausar";
      freeBloomBtn.disabled = false;
      freeInterval = window.setInterval(function () {
        freeElapsed += 1;
        renderFreeClock();
      }, 1000);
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
    renderFreeClock();
  }

  function initTimers() {
    // Subtabs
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
  }

  window.MyCoffee.initTimers = initTimers;
})(window);
