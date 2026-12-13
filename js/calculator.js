/* My Coffee — Calculadora de Proporção (Base: Franskenstein CoffeeView.swift)
 * Escrito em ES5 puro para compatibilidade total com Safari 9 (iPad Mini 1).
 */
(function (window) {
  window.MyCoffee = window.MyCoffee || {};

  var formulaInput = document.getElementById("calc-formula");
  var waterInput = document.getElementById("calc-water");
  var coffeeInput = document.getElementById("calc-coffee");
  var resultText = document.getElementById("calc-result-text");
  var extrasBox = document.getElementById("calc-extras");
  var bloomInfo = document.getElementById("calc-bloom-info");
  var cupsInfo = document.getElementById("calc-cups-info");
  var resetBtn = document.getElementById("calc-reset-btn");
  var toNoteBtn = document.getElementById("calc-to-note-btn");

  var lastComputed = null;

  function parsePositiveNumber(str) {
    if (!str) { return null; }
    var cleaned = str.replace(",", ".").replace(/^\s+|\s+$/g, "");
    if (!cleaned) { return null; }
    var num = parseFloat(cleaned);
    if (isNaN(num) || num <= 0) { return null; }
    return num;
  }

  function formatNum(num) {
    if (Math.abs(num - Math.round(num)) < 0.05) {
      return String(Math.round(num));
    }
    return num.toFixed(1).replace(".", ",");
  }

  function hasRawText(input) {
    return input.value.replace(/^\s+|\s+$/g, "") !== "";
  }

  function updateExtras(coffeeGrams, waterMl) {
    var bloomMin = Math.round(coffeeGrams * 2);
    var bloomMax = Math.round(coffeeGrams * 3);
    var mugs = (waterMl / 250).toFixed(1).replace(".", ",");
    var smallCups = Math.max(1, Math.round(waterMl / 100));

    bloomInfo.innerHTML = "Bloom (2x–3x): " + bloomMin + " a " + bloomMax + " ml";
    cupsInfo.innerHTML = "Rendimento: ~" + mugs + " caneca(s) (" + smallCups + " xíc. peq.)";
    extrasBox.className = "calc-extras";
    toNoteBtn.className = "btn btn-primary";
  }

  function hideExtras() {
    extrasBox.className = "calc-extras is-hidden";
    toNoteBtn.className = "btn btn-primary is-hidden";
    lastComputed = null;
  }

  function calculate() {
    var hasFormula = hasRawText(formulaInput);
    var hasWater = hasRawText(waterInput);
    var hasCoffee = hasRawText(coffeeInput);

    var formulaVal = parsePositiveNumber(formulaInput.value);
    var waterVal = parsePositiveNumber(waterInput.value);
    var coffeeVal = parsePositiveNumber(coffeeInput.value);

    // Mesma regra do Franskenstein CoffeeView.swift
    if (hasFormula && hasWater && hasCoffee) {
      resultText.innerHTML = "Informe apenas dois campos para calcular a variável restante.";
      hideExtras();
      return;
    }

    if ((hasFormula && formulaVal === null) || (hasWater && waterVal === null) || (hasCoffee && coffeeVal === null)) {
      resultText.innerHTML = "Informe apenas números maiores que zero.";
      hideExtras();
      return;
    }

    if (formulaVal !== null && waterVal !== null) {
      var neededCoffee = waterVal / formulaVal;
      resultText.innerHTML =
        "Proporção 1:" + formatNum(formulaVal) + "\nVocê precisa de " + formatNum(neededCoffee) + " g de café";
      lastComputed = {
        ratio: "1:" + formatNum(formulaVal),
        water: Math.round(waterVal),
        coffee: Math.round(neededCoffee * 10) / 10
      };
      updateExtras(neededCoffee, waterVal);
      return;
    }

    if (coffeeVal !== null && waterVal !== null) {
      var computedRatio = waterVal / coffeeVal;
      resultText.innerHTML = "Proporção é de 1:" + formatNum(computedRatio);
      lastComputed = {
        ratio: "1:" + formatNum(computedRatio),
        water: Math.round(waterVal),
        coffee: Math.round(coffeeVal * 10) / 10
      };
      updateExtras(coffeeVal, waterVal);
      return;
    }

    if (coffeeVal !== null && formulaVal !== null) {
      var neededWater = coffeeVal * formulaVal;
      resultText.innerHTML =
        "Proporção 1:" + formatNum(formulaVal) + "\nVocê precisa de " + formatNum(neededWater) + " ml de água";
      lastComputed = {
        ratio: "1:" + formatNum(formulaVal),
        water: Math.round(neededWater),
        coffee: Math.round(coffeeVal * 10) / 10
      };
      updateExtras(coffeeVal, neededWater);
      return;
    }

    resultText.innerHTML = "Informe ao menos dois campos para calcular a proporção.";
    hideExtras();
  }

  function resetCalculator() {
    formulaInput.value = "";
    waterInput.value = "";
    coffeeInput.value = "";
    calculate();
    formulaInput.focus();
  }

  function initCalculator() {
    var inputs = [formulaInput, waterInput, coffeeInput];
    var i;
    for (i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener("input", calculate);
      inputs[i].addEventListener("keyup", calculate);
      inputs[i].addEventListener("change", calculate);
    }

    resetBtn.addEventListener("click", resetCalculator);

    var chipBtns = document.querySelectorAll(".chip-btn");
    for (i = 0; i < chipBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          formulaInput.value = btn.getAttribute("data-ratio");
          calculate();
        });
      })(chipBtns[i]);
    }

    toNoteBtn.addEventListener("click", function () {
      if (!lastComputed) { return; }
      if (window.MyCoffee.prefillNoteFromCalc) {
        window.MyCoffee.prefillNoteFromCalc(lastComputed);
      }
      if (window.MyCoffee.switchTab) {
        window.MyCoffee.switchTab("notes");
      }
    });

    calculate();
  }

  window.MyCoffee.initCalculator = initCalculator;
})(window);
