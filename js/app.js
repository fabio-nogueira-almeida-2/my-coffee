/* My Coffee — Inicialização e Navegação por Abas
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
