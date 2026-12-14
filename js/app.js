/* My Coffee — Inicialização, Navegação por Abas e Filtro de Receitas
 * Escrito em ES5 puro para compatibilidade total com Safari 9 (iPad Mini 1).
 */
(function (window) {
  window.MyCoffee = window.MyCoffee || {};

  function switchTab(tabName) {
    var tabBtns = document.querySelectorAll(".tab-btn");
    var tabPanels = document.querySelectorAll(".tab-panel");
    var i;

    for (i = 0; i < tabBtns.length; i++) {
      var btnTab = tabBtns[i].getAttribute("data-tab");
      tabBtns[i].className = btnTab === tabName ? "tab-btn is-active" : "tab-btn";
    }

    for (i = 0; i < tabPanels.length; i++) {
      var panelId = tabPanels[i].id;
      tabPanels[i].className = panelId === "tab-" + tabName ? "tab-panel is-active" : "tab-panel";
    }
  }

  function initRecipeFilters() {
    var filterBtns = document.querySelectorAll(".filter-btn");
    var recipeCards = document.querySelectorAll(".recipe-card");
    var i;

    function applyFilter(category) {
      var j;
      for (j = 0; j < filterBtns.length; j++) {
        var btnCat = filterBtns[j].getAttribute("data-recipe-filter");
        filterBtns[j].className = btnCat === category ? "filter-btn is-active" : "filter-btn";
      }
      for (j = 0; j < recipeCards.length; j++) {
        var cardCat = recipeCards[j].getAttribute("data-category");
        if (category === "all" || cardCat === category) {
          recipeCards[j].className = "recipe-card";
        } else {
          recipeCards[j].className = "recipe-card is-hidden";
        }
      }
    }

    for (i = 0; i < filterBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          applyFilter(btn.getAttribute("data-recipe-filter"));
        });
      })(filterBtns[i]);
    }
  }

  function initApp() {
    var tabBtns = document.querySelectorAll(".tab-btn");
    var i;
    for (i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          switchTab(btn.getAttribute("data-tab"));
        });
      })(tabBtns[i]);
    }

    initRecipeFilters();

    if (window.MyCoffee.initCalculator) { window.MyCoffee.initCalculator(); }
    if (window.MyCoffee.initTimers) { window.MyCoffee.initTimers(); }
    if (window.MyCoffee.initNotes) { window.MyCoffee.initNotes(); }
  }

  window.MyCoffee.switchTab = switchTab;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
})(window);
