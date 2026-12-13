/* My Coffee — Diário e Anotações de Preparo (localStorage + JSON Export/Import)
 * Escrito em ES5 puro para compatibilidade total com Safari 9 (iPad Mini 1).
 */
(function (window) {
  window.MyCoffee = window.MyCoffee || {};

  var STORAGE_KEY = "my_coffee_notes_v1";

  var form = document.getElementById("note-form");
  var formTitle = document.getElementById("note-form-title");
  var idInput = document.getElementById("note-id");
  var beanInput = document.getElementById("note-bean");
  var roastSelect = document.getElementById("note-roast");
  var roastDateInput = document.getElementById("note-roast-date");
  var methodSelect = document.getElementById("note-method");
  var grinderInput = document.getElementById("note-grinder");
  var tempInput = document.getElementById("note-temp");
  var coffeeInput = document.getElementById("note-coffee");
  var waterInput = document.getElementById("note-water");
  var ratioInput = document.getElementById("note-ratio");
  var bloomInput = document.getElementById("note-bloom");
  var totalTimeInput = document.getElementById("note-total-time");
  var ratingSelect = document.getElementById("note-rating");
  var aciditySelect = document.getElementById("note-acidity");
  var sweetnessSelect = document.getElementById("note-sweetness");
  var bodySelect = document.getElementById("note-body");
  var bitternessSelect = document.getElementById("note-bitterness");
  var commentsInput = document.getElementById("note-comments");
  var cancelBtn = document.getElementById("note-cancel-btn");
  var saveBtn = document.getElementById("note-save-btn");

  var searchInput = document.getElementById("notes-search");
  var notesListEl = document.getElementById("notes-list");
  var exportBtn = document.getElementById("export-notes-btn");
  var importInput = document.getElementById("import-notes-input");

  var notes = [];

  function escapeHtml(str) {
    if (!str) { return ""; }
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadNotes() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Object.prototype.toString.call(parsed) === "[object Array]") {
          notes = parsed;
          return;
        }
      }
    } catch (e) {
      // Fallback silencioso se localStorage estiver indisponível
    }
    notes = [];
  }

  function saveNotes() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch (e) {
      window.alert("Não foi possível salvar no navegador (verifique se o modo privado está ativo).");
    }
  }

  function formatDateBR(isoStr) {
    if (!isoStr) { return ""; }
    var parts = isoStr.split("-");
    if (parts.length === 3) {
      return parts[2] + "/" + parts[1] + "/" + parts[0];
    }
    return isoStr;
  }

  function renderStars(rating) {
    var n = parseInt(rating, 10) || 0;
    var out = "";
    var i;
    for (i = 0; i < 5; i++) {
      out += i < n ? "&#9733;" : "&#9734;";
    }
    return out;
  }

  function renderNotes() {
    var query = (searchInput.value || "").toLowerCase().replace(/^\s+|\s+$/g, "");
    var filtered = [];
    var i;
    for (i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (!query) {
        filtered.push(n);
      } else {
        var hay = (
          (n.bean || "") + " " +
          (n.method || "") + " " +
          (n.grinder || "") + " " +
          (n.roast || "") + " " +
          (n.comments || "")
        ).toLowerCase();
        if (hay.indexOf(query) !== -1) {
          filtered.push(n);
        }
      }
    }

    if (filtered.length === 0) {
      notesListEl.innerHTML =
        "<div class=\"empty-state\">Nenhuma anotação encontrada. Registre seu primeiro preparo acima!</div>";
      return;
    }

    var html = "";
    for (i = 0; i < filtered.length; i++) {
      var item = filtered[i];
      var pills = "";
      if (item.roast) { pills += "<span class=\"note-pill\">Torra " + escapeHtml(item.roast) + "</span>"; }
      if (item.roastDate) { pills += "<span class=\"note-pill\">Torrado em " + escapeHtml(formatDateBR(item.roastDate)) + "</span>"; }
      if (item.coffee || item.water) {
        pills += "<span class=\"note-pill\">" + escapeHtml(item.coffee || "?") + "g / " + escapeHtml(item.water || "?") + "ml</span>";
      }
      if (item.ratio) { pills += "<span class=\"note-pill\">" + escapeHtml(item.ratio) + "</span>"; }
      if (item.temp) { pills += "<span class=\"note-pill\">" + escapeHtml(item.temp) + "°C</span>"; }
      if (item.grinder) { pills += "<span class=\"note-pill\">Moedor: " + escapeHtml(item.grinder) + "</span>"; }
      if (item.bloom) { pills += "<span class=\"note-pill\">Bloom: " + escapeHtml(item.bloom) + "</span>"; }
      if (item.totalTime) { pills += "<span class=\"note-pill\">Tempo: " + escapeHtml(item.totalTime) + "</span>"; }

      var sensory =
        "Acidez: " + escapeHtml(item.acidity || "—") +
        " · Doçura: " + escapeHtml(item.sweetness || "—") +
        " · Corpo: " + escapeHtml(item.body || "—") +
        " · Amargor: " + escapeHtml(item.bitterness || "—");

      html +=
        "<div class=\"note-item\">" +
          "<div class=\"note-item-head\">" +
            "<p class=\"note-item-title\">" + escapeHtml(item.bean) + " — " + escapeHtml(item.method) + "</p>" +
            "<p class=\"note-item-meta\">" + escapeHtml(item.createdAt || "") + " · " + renderStars(item.rating) + "</p>" +
          "</div>" +
          "<div class=\"note-pills\">" + pills + "</div>" +
          "<p class=\"note-item-meta\">" + sensory + "</p>" +
          (item.comments ? "<p class=\"note-comments\">" + escapeHtml(item.comments) + "</p>" : "") +
          "<div class=\"actions-row\">" +
            "<button type=\"button\" class=\"btn btn-small btn-secondary\" data-action=\"edit\" data-id=\"" + escapeHtml(item.id) + "\">Editar</button>" +
            "<button type=\"button\" class=\"btn btn-small btn-danger\" data-action=\"delete\" data-id=\"" + escapeHtml(item.id) + "\">Excluir</button>" +
          "</div>" +
        "</div>";
    }

    notesListEl.innerHTML = html;
  }

  function resetForm() {
    idInput.value = "";
    form.reset();
    formTitle.innerHTML = "Nova Anotação de Café";
    saveBtn.innerHTML = "Salvar Anotação";
    cancelBtn.className = "btn btn-secondary is-hidden";
  }

  function findNoteIndexById(id) {
    var i;
    for (i = 0; i < notes.length; i++) {
      if (notes[i].id === id) { return i; }
    }
    return -1;
  }

  function formatNow() {
    var d = new Date();
    var day = d.getDate() < 10 ? "0" + d.getDate() : String(d.getDate());
    var month = (d.getMonth() + 1) < 10 ? "0" + (d.getMonth() + 1) : String(d.getMonth() + 1);
    var year = d.getFullYear();
    var hr = d.getHours() < 10 ? "0" + d.getHours() : String(d.getHours());
    var min = d.getMinutes() < 10 ? "0" + d.getMinutes() : String(d.getMinutes());
    return day + "/" + month + "/" + year + " " + hr + ":" + min;
  }

  function onSubmitNote(e) {
    e.preventDefault();
    var beanVal = beanInput.value.replace(/^\s+|\s+$/g, "");
    if (!beanVal) {
      window.alert("Informe o nome do grão ou torrefação.");
      beanInput.focus();
      return;
    }

    var existingId = idInput.value;
    var record = {
      id: existingId || ("note_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000)),
      createdAt: formatNow(),
      bean: beanVal,
      roast: roastSelect.value,
      roastDate: roastDateInput.value,
      method: methodSelect.value,
      grinder: grinderInput.value,
      temp: tempInput.value,
      coffee: coffeeInput.value,
      water: waterInput.value,
      ratio: ratioInput.value,
      bloom: bloomInput.value,
      totalTime: totalTimeInput.value,
      rating: ratingSelect.value,
      acidity: aciditySelect.value,
      sweetness: sweetnessSelect.value,
      body: bodySelect.value,
      bitterness: bitternessSelect.value,
      comments: commentsInput.value
    };

    if (existingId) {
      var idx = findNoteIndexById(existingId);
      if (idx !== -1) {
        record.createdAt = notes[idx].createdAt;
        notes[idx] = record;
      }
    } else {
      notes.unshift(record);
    }

    saveNotes();
    resetForm();
    renderNotes();
  }

  function handleListClick(e) {
    var target = e.target || e.srcElement;
    if (!target || target.tagName !== "BUTTON") { return; }
    var action = target.getAttribute("data-action");
    var id = target.getAttribute("data-id");
    var idx = findNoteIndexById(id);
    if (idx === -1) { return; }

    if (action === "delete") {
      if (window.confirm("Deseja excluir esta anotação?")) {
        notes.splice(idx, 1);
        saveNotes();
        renderNotes();
      }
    } else if (action === "edit") {
      var item = notes[idx];
      idInput.value = item.id;
      beanInput.value = item.bean || "";
      roastSelect.value = item.roast || "Média";
      roastDateInput.value = item.roastDate || "";
      methodSelect.value = item.method || "V60";
      grinderInput.value = item.grinder || "";
      tempInput.value = item.temp || "";
      coffeeInput.value = item.coffee || "";
      waterInput.value = item.water || "";
      ratioInput.value = item.ratio || "";
      bloomInput.value = item.bloom || "";
      totalTimeInput.value = item.totalTime || "";
      ratingSelect.value = item.rating || "4";
      aciditySelect.value = item.acidity || "Equilibrada";
      sweetnessSelect.value = item.sweetness || "Média";
      bodySelect.value = item.body || "Médio";
      bitternessSelect.value = item.bitterness || "Baixo";
      commentsInput.value = item.comments || "";

      formTitle.innerHTML = "Editando Anotação";
      saveBtn.innerHTML = "Atualizar Anotação";
      cancelBtn.className = "btn btn-secondary";
      window.scrollTo(0, 0);
    }
  }

  function exportNotes() {
    var dataStr = JSON.stringify(notes, null, 2);
    var blob = new Blob([dataStr], { type: "application/json" });
    var url = (window.URL || window.webkitURL).createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "my-coffee-anotacoes.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function importNotes(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) { return; }
    var reader = new FileReader();
    reader.onload = function (evt) {
      try {
        var imported = JSON.parse(evt.target.result);
        if (Object.prototype.toString.call(imported) !== "[object Array]") {
          window.alert("Arquivo JSON inválido.");
          return;
        }
        var count = 0;
        var i;
        for (i = 0; i < imported.length; i++) {
          if (imported[i] && imported[i].bean) {
            if (!imported[i].id || findNoteIndexById(imported[i].id) === -1) {
              notes.push(imported[i]);
              count += 1;
            }
          }
        }
        saveNotes();
        renderNotes();
        window.alert(count + " anotação(ões) importada(s)!");
      } catch (err) {
        window.alert("Erro ao ler o arquivo JSON.");
      }
      importInput.value = "";
    };
    reader.readAsText(file);
  }

  function prefillNoteFromCalc(data) {
    if (!data) { return; }
    if (data.coffee) { coffeeInput.value = data.coffee; }
    if (data.water) { waterInput.value = data.water; }
    if (data.ratio) { ratioInput.value = data.ratio; }
  }

  function prefillTimeFromTimer(bloomStr, totalStr) {
    if (bloomStr) { bloomInput.value = bloomStr; }
    if (totalStr) { totalTimeInput.value = totalStr; }
  }

  function initNotes() {
    loadNotes();
    renderNotes();
    form.addEventListener("submit", onSubmitNote);
    cancelBtn.addEventListener("click", resetForm);
    notesListEl.addEventListener("click", handleListClick);
    searchInput.addEventListener("input", renderNotes);
    searchInput.addEventListener("keyup", renderNotes);
    exportBtn.addEventListener("click", exportNotes);
    importInput.addEventListener("change", importNotes);
  }

  window.MyCoffee.initNotes = initNotes;
  window.MyCoffee.prefillNoteFromCalc = prefillNoteFromCalc;
  window.MyCoffee.prefillTimeFromTimer = prefillTimeFromTimer;
})(window);
