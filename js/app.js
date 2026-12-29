(function () {
  "use strict";

  let state = window.AlertasStorage.loadState();
  let activeFilter = "todas";

  const inputOdometro = document.getElementById("input-odometro");
  const btnSalvarOdometro = document.getElementById("btn-salvar-odometro");
  const resumoUrgencia = document.getElementById("resumo-urgencia");
  const modelosRapidos = document.getElementById("modelos-rapidos");
  const formItem = document.getElementById("form-item");
  const itemTitulo = document.getElementById("item-titulo");
  const itemCategoria = document.getElementById("item-categoria");
  const itemData = document.getElementById("item-data");
  const itemKm = document.getElementById("item-km");
  const itemObs = document.getElementById("item-obs");
  const campoKm = document.getElementById("campo-km");
  const gradeItens = document.getElementById("grade-itens");
  const listaHistorico = document.getElementById("lista-historico");
  const totalGasto = document.getElementById("total-gasto");
  const mensagemStatus = document.getElementById("mensagem-status");
  const btnExportarIcs = document.getElementById("btn-exportar-ics");
  const btnExportarJson = document.getElementById("btn-exportar-json");
  const inputImportarJson = document.getElementById("input-importar-json");

  function setStatus(texto, erro) {
    mensagemStatus.textContent = texto;
    mensagemStatus.classList.toggle("erro", Boolean(erro));
  }

  function formatDateBr(isoDate) {
    if (!isoDate) {
      return "Sem data";
    }
    const parts = isoDate.split("-");
    return parts.length === 3 ? parts[2] + "/" + parts[1] + "/" + parts[0] : isoDate;
  }

  function formatCurrency(value) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function toggleKmField() {
    campoKm.style.display = itemCategoria.value === "carro" ? "flex" : "none";
  }

  function renderTemplates() {
    const fragment = document.createDocumentFragment();
    window.AlertasPresets.QUICK_TEMPLATES.forEach((tpl) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tpl-key";
      btn.textContent = "+ " + tpl.label;
      btn.addEventListener("click", () => {
        itemTitulo.value = tpl.titulo;
        itemCategoria.value = tpl.categoria;
        itemData.value = window.AlertasPresets.addDaysIso(tpl.dias);
        itemKm.value = tpl.kmDelta ? String(state.odometro + tpl.kmDelta) : "";
        itemObs.value = tpl.obs;
        toggleKmField();
        setStatus("Modelo preenchido: " + tpl.label + ".", false);
      });
      fragment.append(btn);
    });
    modelosRapidos.replaceChildren(fragment);
  }

  function renderSummary() {
    const counts = { ok: 0, warn: 0, late: 0 };
    state.items.forEach((item) => {
      const urg = window.AlertasStorage.computeUrgency(item, state.odometro);
      counts[urg.level] += 1;
    });

    const items = [
      { cls: "stamp-late", text: counts.late + " vencido(s)" },
      { cls: "stamp-warn", text: counts.warn + " próximo(s) · 30d / 1.000 km" },
      { cls: "stamp-ok", text: counts.ok + " em dia" }
    ];

    const fragment = document.createDocumentFragment();
    items.forEach((entry) => {
      const span = document.createElement("span");
      span.className = "stamp " + entry.cls;
      span.textContent = entry.text;
      fragment.append(span);
    });
    resumoUrgencia.replaceChildren(fragment);
  }

  function buildMetaText(item, urgency) {
    const parts = [];
    if (item.dueDate) {
      let datePart = "Data: " + formatDateBr(item.dueDate);
      if (urgency.daysLeft !== null) {
        if (urgency.daysLeft < 0) {
          datePart += " (" + Math.abs(urgency.daysLeft) + " dia(s) em atraso)";
        } else {
          datePart += " (em " + urgency.daysLeft + " dia(s))";
        }
      }
      parts.push(datePart);
    }
    if (item.categoria === "carro" && typeof item.dueKm === "number") {
      const diff = urgency.kmLeft;
      const kmInfo = diff <= 0 ? "ultrapassou " + Math.abs(diff) + " km" : "faltam " + diff + " km";
      parts.push("Meta: " + item.dueKm.toLocaleString("pt-BR") + " km (" + kmInfo + ")");
    }
    return parts.join(" | ") || "Sem prazo definido";
  }

  function markAsDone(item) {
    const custoInput = window.prompt("Custo do serviço em R$ (opcional):", "0");
    if (custoInput === null) {
      return;
    }
    const custo = Math.max(0, Number(String(custoInput).replace(",", ".")) || 0);
    const nota = window.prompt("Observação para o histórico (opcional):", item.obs || "");
    if (nota === null) {
      return;
    }
    state.history.unshift({
      id: "hist-" + Date.now(),
      titulo: item.titulo,
      categoria: item.categoria,
      data: window.AlertasPresets.addDaysIso(0),
      custo,
      obs: String(nota).trim().slice(0, 160)
    });
    state.items = state.items.filter((it) => it.id !== item.id);
    state = window.AlertasStorage.saveState(state);
    renderAll();
    setStatus("Serviço registrado no histórico.", false);
  }

  function removeItem(itemId) {
    state.items = state.items.filter((it) => it.id !== itemId);
    state = window.AlertasStorage.saveState(state);
    renderAll();
    setStatus("Lembrete removido.", false);
  }

  function renderItems() {
    const filtered = state.items.filter((it) => activeFilter === "todas" || it.categoria === activeFilter);
    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "vazio";
      empty.textContent = "Nenhum lembrete nesta categoria.";
      gradeItens.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((item) => {
      const urgency = window.AlertasStorage.computeUrgency(item, state.odometro);
      const row = document.createElement("article");
      row.className = "registro-linha urgencia-" + urgency.level;

      const statusCol = document.createElement("div");
      statusCol.className = "registro-status";
      const badge = document.createElement("span");
      badge.className = "stamp stamp-" + urgency.level;
      badge.textContent = urgency.label.toUpperCase();
      const cat = document.createElement("span");
      cat.className = "registro-cat";
      cat.textContent = window.AlertasPresets.CATEGORIES[item.categoria] || item.categoria;
      statusCol.append(badge, cat);

      const bodyCol = document.createElement("div");
      bodyCol.className = "registro-corpo";
      const title = document.createElement("h3");
      title.className = "registro-titulo";
      title.textContent = item.titulo;
      const meta = document.createElement("p");
      meta.className = "registro-meta";
      meta.textContent = buildMetaText(item, urgency);
      const obs = document.createElement("p");
      obs.className = "registro-obs";
      obs.textContent = item.obs || "Sem observações.";
      bodyCol.append(title, meta, obs);

      const actions = document.createElement("div");
      actions.className = "registro-acoes";
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.className = "btn btn-secundario";
      doneBtn.textContent = "Concluir";
      doneBtn.addEventListener("click", () => markAsDone(item));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-perigo";
      delBtn.textContent = "Excluir";
      delBtn.addEventListener("click", () => removeItem(item.id));
      actions.append(doneBtn, delBtn);

      row.append(statusCol, bodyCol, actions);
      fragment.append(row);
    });
    gradeItens.replaceChildren(fragment);
  }

  function renderHistory() {
    const sum = state.history.reduce((acc, entry) => acc + (Number(entry.custo) || 0), 0);
    totalGasto.textContent = "Total registrado: " + formatCurrency(sum);

    if (state.history.length === 0) {
      const empty = document.createElement("p");
      empty.className = "vazio";
      empty.textContent = "Nenhum serviço concluído ainda.";
      listaHistorico.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    state.history.forEach((entry) => {
      const row = document.createElement("div");
      row.className = "linha-historico";
      const left = document.createElement("span");
      left.textContent = formatDateBr(entry.data) + " — " + entry.titulo + (entry.obs ? " (" + entry.obs + ")" : "");
      const right = document.createElement("strong");
      right.textContent = formatCurrency(entry.custo || 0);
      row.append(left, right);
      fragment.append(row);
    });
    listaHistorico.replaceChildren(fragment);
  }

  function renderAll() {
    inputOdometro.value = String(state.odometro);
    renderSummary();
    renderItems();
    renderHistory();
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  btnSalvarOdometro.addEventListener("click", () => {
    state.odometro = Math.max(0, Math.round(Number(inputOdometro.value) || 0));
    state = window.AlertasStorage.saveState(state);
    renderAll();
    setStatus("Odômetro atualizado para " + state.odometro.toLocaleString("pt-BR") + " km.", false);
  });

  itemCategoria.addEventListener("change", toggleKmField);

  formItem.addEventListener("submit", (event) => {
    event.preventDefault();
    const newItem = window.AlertasStorage.sanitizeItem({
      id: "item-" + Date.now(),
      titulo: itemTitulo.value,
      categoria: itemCategoria.value,
      dueDate: itemData.value,
      dueKm: itemCategoria.value === "carro" ? itemKm.value : null,
      obs: itemObs.value
    });
    if (!newItem) {
      setStatus("Informe um nome válido para o lembrete.", true);
      return;
    }
    state.items.unshift(newItem);
    state = window.AlertasStorage.saveState(state);
    formItem.reset();
    toggleKmField();
    renderAll();
    setStatus("Lembrete adicionado.", false);
  });

  document.querySelectorAll(".filtros .filtro-tab").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".filtros .filtro-tab").forEach((c) => c.classList.remove("ativo"));
      chip.classList.add("ativo");
      activeFilter = chip.dataset.filtro || "todas";
      renderItems();
    });
  });

  btnExportarIcs.addEventListener("click", () => {
    const ics = window.AlertasIcs.buildIcs(state.items, state.odometro);
    downloadFile(ics, "casa-carro-alertas.ics", "text/calendar;charset=utf-8");
    setStatus("Arquivo .ics gerado para importação no calendário.", false);
  });

  btnExportarJson.addEventListener("click", () => {
    downloadFile(JSON.stringify(state, null, 2), "casa-carro-backup.json", "application/json");
    setStatus("Backup JSON exportado.", false);
  });

  inputImportarJson.addEventListener("change", () => {
    const file = inputImportarJson.files && inputImportarJson.files[0];
    if (!file) {
      return;
    }
    if (file.size > window.AlertasStorage.MAX_IMPORT_BYTES) {
      setStatus("Arquivo acima do limite de 512 KB.", true);
      inputImportarJson.value = "";
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      try {
        state = window.AlertasStorage.parseImportedJson(String(reader.result || ""));
        renderAll();
        setStatus("Backup JSON restaurado com sucesso.", false);
      } catch (err) {
        setStatus(err.message || "Falha ao restaurar JSON.", true);
      }
      inputImportarJson.value = "";
    });
    reader.readAsText(file);
  });

  renderTemplates();
  toggleKmField();
  renderAll();
})();
