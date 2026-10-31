const fields = [
  "titulo",
  "subtitulo",
  "momentoGenerosidade",
  "avisos",
  "momentoVisao",
  "resumo",
  "conclusao",
];

const state = {
  perguntas: [],
  tipo: "life_group",
  textoExtraido: "",
  busy: false,
  editingSavedId: "",
  view: "preview",
  readyToSubmit: false,
};

const DB_NAME = "folha-estudo-arquivos";
const DB_VERSION = 1;
const STORE_NAME = "arquivos";
const LIFE_STRUCTURE = [
  "Título da ministração ou da série",
  "Linha do culto",
  "Momento Generosidade",
  "Aviso/Agenda",
  "Momento da visão",
  "Resumo",
  "Perguntas + Adicionar",
  "Conclusão",
  "Life Group",
];
const TADEL_STRUCTURE = [
  "Título do TADEL",
  "Data ou texto base",
  "Resumo introdutório",
  "Conteúdo resumido",
  "Conclusão",
];

const $ = (id) => document.getElementById(id);

async function redirectGuestToLogin() {
  if (!window.folhaSupabase?.isReady()) {
    return;
  }
  const user = await window.folhaSupabase.currentUser().catch(() => null);
  if (!user) {
    window.location.replace("/login.html");
  }
}

redirectGuestToLogin();

function setStatus(message, type = "") {
  const status = $("status");
  status.textContent = message;
  status.className = `status ${type}`.trim();
}

function buttonContent(label, loading = false) {
  return loading ? `<span class="spinner" aria-hidden="true"></span><span>${label}</span>` : label;
}

function getExtractLabel() {
  return state.tipo === "tadel" ? "Criar Resumo" : "Criar PDF";
}

function startFileSelection() {
  if (state.busy) {
    return;
  }
  state.readyToSubmit = false;
  $("pdfFile").click();
}

function fileBaseName(value, fallback) {
  return String(value || "")
    .normalize("NFC")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120) || fallback;
}

function getFileName(data = null, extension = "pdf") {
  const fallback = state.tipo === "tadel" ? "Resumo TADEL" : "Folha de Estudo Life Group";
  const title = data?.titulo || $("titulo")?.value || "";
  return `${fileBaseName(title, fallback)}.${extension}`;
}

function updateStructureCards() {
  const labels = state.tipo === "tadel" ? TADEL_STRUCTURE : LIFE_STRUCTURE;
  document.querySelectorAll(".structCard").forEach((card) => {
    const spans = Array.from(card.querySelectorAll(":scope > span"));
    if (!spans.length) {
      return;
    }
    labels.forEach((label, index) => {
      if (!spans[index]) {
        const span = document.createElement("span");
        card.append(span);
        spans[index] = span;
      }
      spans[index].textContent = label;
      spans[index].classList.remove("hidden");
    });
    spans.slice(labels.length).forEach((span) => span.classList.add("hidden"));
  });
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.erro || "Não foi possível concluir a ação.");
  }
  return payload;
}

function setBusy(isBusy, action = "") {
  state.busy = isBusy;
  const extractBtn = $("extractBtn");
  const mobileExtractBtn = $("mobileExtractBtn");
  const downloadMenuBtn = $("downloadMenuBtn");
  const downloadPdfBtn = $("downloadPdfBtn");
  const downloadDocxBtn = $("downloadDocxBtn");
  const saveOnlineBtn = $("saveOnlineBtn");
  const addQuestion = $("addQuestion");
  const fileInput = $("pdfFile");
  const loadingState = $("loadingState");
  const processingBadge = $("processingBadge");
  const fieldsToToggle = [
    ...fields.map((field) => $(field)),
    ...document.querySelectorAll("#questions textarea, .questionRow button"),
  ];

  extractBtn.disabled = isBusy;
  if (mobileExtractBtn) {
    mobileExtractBtn.disabled = isBusy;
    mobileExtractBtn.innerHTML = buttonContent(isBusy && action === "extract" ? "Gerando..." : state.tipo === "tadel" ? "Gerar Resumo" : "Gerar PDF", isBusy && action === "extract");
    mobileExtractBtn.classList.toggle("loading", isBusy && action === "extract");
  }
  downloadMenuBtn.disabled = isBusy;
  downloadPdfBtn.disabled = isBusy;
  downloadDocxBtn.disabled = isBusy;
  saveOnlineBtn.disabled = isBusy;
  addQuestion.disabled = isBusy;
  fileInput.disabled = isBusy;
  fieldsToToggle.forEach((field) => {
    field.disabled = isBusy;
  });

  extractBtn.classList.toggle("loading", isBusy && action === "extract");
  downloadMenuBtn.classList.toggle("loading", isBusy && (action === "pdf" || action === "word"));
  saveOnlineBtn.classList.toggle("loading", isBusy && action === "save");
  loadingState.classList.add("hidden");
  extractBtn.innerHTML = getExtractLabel();
  downloadMenuBtn.innerHTML = buttonContent(action === "pdf" ? "Gerando PDF..." : action === "word" ? "Gerando DOCX..." : "Baixar", isBusy && (action === "pdf" || action === "word"));
  saveOnlineBtn.innerHTML = buttonContent(action === "save" ? "Salvando..." : "Salvar", isBusy && action === "save");
  document.body.classList.toggle("isBusy", isBusy);
  document.body.classList.toggle("isExtracting", isBusy && action === "extract");
  if (processingBadge) {
    processingBadge.classList.toggle("hidden", !(isBusy && action === "extract"));
  }
}

function fillForm(data) {
  if (data.tipo) {
    setMode(data.tipo);
  }
  fields.forEach((field) => {
    $(field).value = data[field] || "";
  });
  state.perguntas = Array.isArray(data.perguntas) ? data.perguntas : [];
  state.textoExtraido = data.textoExtraido || "";
  renderQuestions();
  renderPreview();
}

function renderQuestions() {
  const container = $("questions");
  container.innerHTML = "";
  state.perguntas.forEach((question, index) => {
    const row = document.createElement("div");
    row.className = "questionRow";

    const number = document.createElement("div");
    number.className = "number";
    number.textContent = index + 1;

    const input = document.createElement("textarea");
    input.rows = 2;
    input.value = question;
    input.addEventListener("input", () => {
      state.perguntas[index] = input.value;
      renderPreview();
    });

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Remover pergunta";
    remove.addEventListener("click", () => {
      state.perguntas.splice(index, 1);
      renderQuestions();
      renderPreview();
    });

    row.append(number, input, remove);
    container.append(row);
  });
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function previewLines(value) {
  return String(value || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function stripQuestionNumberPrefix(value) {
  return String(value || "").replace(/^(?:\s*\d+\s*[\).]\s*)+/, "").trim();
}

function previewText(value) {
  const lines = previewLines(value);
  if (!lines.length) {
    return "";
  }
  return lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("");
}

function renderPreviewSection(label, value) {
  const body = previewText(value);
  if (!body) {
    return "";
  }
  return `<section class="previewSection"><h3>${escapeHtml(label)}</h3>${body}</section>`;
}

function renderPreviewAgenda(value) {
  const lines = previewLines(value);
  if (!lines.length) {
    return "";
  }
  const items = lines.map((line) => `<li>${escapeHtml(line.replace(/^-+\s*/, ""))}</li>`).join("");
  return `<section class="previewSection previewAgenda"><h3>Agenda: Paz Church</h3><ul>${items}</ul></section>`;
}

function renderPreview() {
  const preview = $("previewPane");
  if (!preview) {
    return;
  }
  const data = collectData();
  const hasContent = fields.some((field) => data[field]) || data.perguntas.length > 0;
  if (!hasContent) {
    preview.innerHTML = '<p class="previewEmpty">A prévia aparecerá aqui depois que você anexar um arquivo e gerar o conteúdo.</p>';
    return;
  }

  const questions = data.tipo === "tadel" ? "" : data.perguntas
    .map((question, index) => {
      const lines = previewLines(question);
      if (!lines.length) {
        return "";
      }
      const first = `<strong>${index + 1}) ${escapeHtml(stripQuestionNumberPrefix(lines[0]))}</strong>`;
      const rest = lines.slice(1).map((line) => `<span>${escapeHtml(line)}</span>`).join("");
      return `<div class="previewQuestion">${first}${rest}</div>`;
    })
    .filter(Boolean)
    .join("");

  if (data.tipo === "tadel") {
    preview.innerHTML = `
      <article class="previewSheet">
        <header class="previewHeader">
          <span>Resumo TADEL</span>
          <h3>Resumo TADEL</h3>
        </header>
        ${data.titulo ? `<p class="previewSeries"><strong>Tema:</strong> ${escapeHtml(data.titulo)}</p>` : ""}
        ${data.subtitulo ? `<p class="previewSubtitle">${escapeHtml(data.subtitulo)}</p>` : ""}
        ${renderPreviewSection("Resumo introdutório", data.resumo)}
        ${renderPreviewSection("Conteúdo resumido", data.momentoVisao)}
        ${renderPreviewSection("Conclusão", data.conclusao)}
        <footer class="previewFooter">PAZ Church Barueri · Resumo TADEL</footer>
      </article>
    `;
    return;
  }

  preview.innerHTML = `
    <article class="previewSheet">
      <header class="previewHeader">
        <span>Estudo Life Group</span>
        <h3>Estudo de Life Group</h3>
      </header>
      ${data.titulo ? `<p class="previewSeries">${escapeHtml(data.titulo)}</p>` : ""}
      ${data.subtitulo ? `<p class="previewSubtitle">${escapeHtml(data.subtitulo)}</p>` : ""}
      ${renderPreviewSection("Momento Generosidade", data.momentoGenerosidade)}
      ${renderPreviewAgenda(data.avisos)}
      ${renderPreviewSection("Momento Visão e Missão Paz Church", data.momentoVisao)}
      ${renderPreviewSection("Introdução", data.resumo)}
      ${questions ? `<section class="previewSection"><h3>Perguntas</h3><div class="previewQuestions">${questions}</div></section>` : ""}
      ${renderPreviewSection("Conclusão", data.conclusao)}
      <footer class="previewFooter">PAZ Church Barueri · Folha de Estudo</footer>
    </article>
  `;
}

function highlightPreviewUpdate() {
  const preview = $("previewPane");
  if (!preview) {
    return;
  }
  preview.classList.remove("previewUpdated");
  window.requestAnimationFrame(() => {
    preview.classList.add("previewUpdated");
    window.setTimeout(() => preview.classList.remove("previewUpdated"), 1200);
  });
}

function setView(view) {
  state.view = view;
  $("previewPane").classList.toggle("hidden", view !== "preview");
  $("formEditor").classList.toggle("hidden", view !== "edit");
  $("previewViewBtn").classList.toggle("active", view === "preview");
  $("editViewBtn").classList.toggle("active", view === "edit");
  document.body.classList.toggle("editingReview", view === "edit");
  document.body.classList.toggle("previewingReview", view === "preview" && document.body.classList.contains("reviewOpen"));
}

function showReviewLoading() {
  const reviewLayout = $("reviewLayout");
  $("uploadForm").classList.add("hidden");
  reviewLayout.classList.remove("hidden", "isBuilding");
  document.body.classList.add("reviewOpen");
  document.body.classList.add("reviewBuilding");
  document.body.classList.add("previewingReview");
  setView("preview");
  void reviewLayout.offsetWidth;
  reviewLayout.classList.add("isBuilding");
  document.querySelectorAll(".reviewSideCol .structCard span").forEach((item) => {
    item.classList.remove("done");
  });
  document.querySelectorAll(".reviewSideCol .structCard span:nth-child(-n+3)").forEach((item) => {
    item.classList.add("done");
  });
  $("previewPane").innerHTML = `
    <article class="loadingPreviewCard" aria-label="Conteúdo em construção">
      <div class="loadingStatusRow">
        <span class="loadingStatusDot" aria-hidden="true"></span>
        <div>
          <strong>Montando estrutura...</strong>
          <small>Estamos lendo o documento e preparando o conteúdo.</small>
        </div>
      </div>
      <div class="loadingSkeletonLines">
        <span class="skeletonLine blue w28"></span>
        <span class="skeletonLine w66"></span>
        <span class="skeletonLine w61"></span>
        <span class="skeletonLine w43"></span>
        <span class="skeletonGap"></span>
        <span class="skeletonLine blue w25"></span>
        <span class="skeletonLine w63"></span>
        <span class="skeletonLine w38"></span>
        <span class="skeletonGap"></span>
        <span class="skeletonLine blue w23"></span>
        <span class="skeletonLine w58"></span>
      </div>
      <p class="loadingPreviewNote">A prévia aparecerá aqui depois que você gerar o PDF.</p>
    </article>
  `;
}

function markReviewReady() {
  document.body.classList.remove("reviewBuilding");
  document.body.classList.add("reviewOpen", "previewingReview");
  $("reviewLayout").classList.remove("isBuilding");
  document.querySelectorAll(".reviewSideCol .structCard span").forEach((item) => {
    item.classList.add("done");
  });
  highlightPreviewUpdate();
}

function showReview() {
  $("uploadForm").classList.add("hidden");
  $("reviewLayout").classList.remove("hidden");
  document.body.classList.add("reviewOpen");
  document.body.classList.add("previewingReview");
}

function collectData() {
  const data = {};
  fields.forEach((field) => {
    data[field] = $(field).value.trim();
  });
  data.perguntas = state.tipo === "tadel" ? [] : state.perguntas.map((item) => stripQuestionNumberPrefix(item)).filter(Boolean);
  data.tipo = state.tipo;
  data.textoExtraido = state.textoExtraido;
  return data;
}

function validatePdfData(data) {
  if (!data.titulo || !data.resumo) {
    setStatus("Preencha pelo menos o título e o resumo antes de baixar.", "error");
    return false;
  }
  return true;
}

function hasGeneratedContent(data) {
  return fields.some((field) => data[field]) || data.perguntas.length > 0;
}

async function generatePdfBlob(data) {
  const response = await fetch("/api/pdf", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.erro || "Não foi possível gerar o PDF.");
  }
  return response.blob();
}

async function generateWordBlob(data) {
  const response = await fetch("/api/word", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.erro || "Não foi possível gerar o Word.");
  }
  return response.blob();
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function openSavedDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function savePdfOnline(blob, data) {
  if (window.folhaSupabase?.isReady()) {
    try {
      const record = await window.folhaSupabase.saveStudyFile({
        id: state.editingSavedId || "",
        name: getFileName(data),
        title: data.titulo || "Arquivo sem título",
        size: blob.size,
        data,
        pdfBlob: blob,
      });
      if (record) {
        state.editingSavedId = record.id || state.editingSavedId;
        return record;
      }
    } catch (error) {
      if (/entre na sua conta/i.test(error.message || "")) {
        throw error;
      }
      console.warn("Supabase indisponível, usando salvamento antigo.", error);
    }
  }

  const payload = {
    id: state.editingSavedId || "",
    name: getFileName(data),
    title: data.titulo || "Arquivo sem título",
    size: blob.size,
    data,
  };
  try {
    const record = await fetchJson("/api/saved", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    state.editingSavedId = record.id || state.editingSavedId;
    return record;
  } catch (error) {
    console.warn("Salvamento online indisponível, usando navegador.", error);
  }

  const db = await openSavedDb();
  const id = state.editingSavedId || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const file = {
    id,
    name: getFileName(data),
    title: data.titulo || "Arquivo sem título",
    type: data.tipo,
    size: blob.size,
    createdAt: new Date().toISOString(),
    data,
    blob,
  };

  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(file);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  state.editingSavedId = id;
  return file;
}

function formatRecentDate(value) {
  if (!value) {
    return "";
  }
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

async function getRecentSavedFiles() {
  if (window.folhaSupabase?.isReady()) {
    try {
      const files = await window.folhaSupabase.listStudyFiles();
      if (files) {
        return files
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5);
      }
    } catch (error) {
      console.warn("Lista do Supabase indisponível, usando salvamento antigo.", error);
    }
  }

  try {
    const payload = await fetchJson("/api/saved");
    return (payload.files || [])
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
  } catch (error) {
    console.warn("Lista online indisponível, usando navegador.", error);
  }

  const db = await openSavedDb();
  const files = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return files
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);
}

function openRecentFile(file) {
  if (!file.data) {
    window.location.href = "/salvos.html";
    return;
  }
  sessionStorage.setItem(
    "folhaEstudoSavedDraft",
    JSON.stringify({
      id: file.id,
      name: file.name,
      createdAt: file.createdAt,
      data: file.data,
      mode: "preview",
    }),
  );
  window.location.href = "/index.html";
}

async function renderRecentFiles() {
  const container = $("recentFiles");
  if (!container) {
    return;
  }
  try {
    const files = await getRecentSavedFiles();
    if (!files.length) {
      container.innerHTML = '<p class="recentEmpty">Nenhum PDF salvo ainda.</p>';
      return;
    }
    container.innerHTML = "";
    files.forEach((file) => {
      const button = document.createElement("button");
      button.className = "recentItem";
      button.type = "button";
      button.addEventListener("click", () => openRecentFile(file));

      const icon = document.createElement("span");
      icon.className = "recentIcon";
      icon.setAttribute("aria-hidden", "true");

      const text = document.createElement("span");
      text.className = "recentText";

      const title = document.createElement("strong");
      title.textContent = file.title || "Folha salva";

      const meta = document.createElement("span");
      meta.textContent = formatRecentDate(file.createdAt);

      text.append(title, meta);
      button.append(icon, text);
      container.append(button);
    });
  } catch (error) {
    container.innerHTML = '<p class="recentEmpty">Não foi possível carregar os recentes.</p>';
  }
}

function loadSavedDraftForEditing() {
  const raw = sessionStorage.getItem("folhaEstudoSavedDraft") || sessionStorage.getItem("folhaEstudoEditDraft");
  if (!raw) {
    return false;
  }
  sessionStorage.removeItem("folhaEstudoSavedDraft");
  sessionStorage.removeItem("folhaEstudoEditDraft");
  try {
    const saved = JSON.parse(raw);
    if (!saved || !saved.data) {
      return false;
    }
    state.editingSavedId = "";
    fillForm(saved.data);
    showReview();
    markReviewReady();
    setView(saved.mode === "edit" ? "edit" : "preview");
    setStatus("Arquivo salvo aberto como cópia. Ao salvar, um novo arquivo será criado.", "ok");
    return true;
  } catch (error) {
    setStatus("Não foi possível abrir o arquivo salvo para edição.", "error");
    return false;
  }
}

function setMode(tipo = "life_group") {
  if (state.busy) {
    return;
  }
  state.tipo = tipo === "tadel" ? "tadel" : "life_group";
  const isTadel = state.tipo === "tadel";
  document.body.classList.toggle("isTadel", isTadel);
  $("modeEyebrow").textContent = isTadel ? "Resumo TADEL" : "Life Group";
  $("tituloLabel").textContent = isTadel ? "Título do TADEL" : "Título da ministração ou da série";
  $("subtituloLabel").textContent = isTadel ? "Data ou linha do encontro" : "Linha do culto";
  $("resumoLabel").textContent = isTadel ? "Resumo introdutório" : "Resumo";
  $("conteudoLabel").textContent = isTadel ? "Conteúdo resumido" : "Momento da visão";
  document.querySelectorAll(".lifeOnly").forEach((element) => {
    element.classList.toggle("hidden", isTadel);
  });
  $("extractBtn").innerHTML = getExtractLabel();
  const mobileExtractBtn = $("mobileExtractBtn");
  if (mobileExtractBtn) {
    mobileExtractBtn.textContent = isTadel ? "Gerar Resumo" : "Gerar PDF";
  }
  updateStructureCards();
  renderPreview();
}

function openContentTypePrompt() {
  if (!$("pdfFile").files[0]) {
    return;
  }
  $("contentTypeModal").classList.remove("hidden");
  document.body.classList.add("modalOpen");
}

function closeContentTypePrompt({ clearFile = false } = {}) {
  $("contentTypeModal").classList.add("hidden");
  document.body.classList.remove("modalOpen");
  if (clearFile) {
    $("pdfFile").value = "";
    $("fileName").textContent = "Nenhum arquivo escolhido";
    state.readyToSubmit = false;
  }
}

function chooseImportType(tipo) {
  setMode(tipo);
  state.readyToSubmit = true;
  closeContentTypePrompt();
  $("uploadForm").requestSubmit();
}

$("pdfFile").addEventListener("change", (event) => {
  const file = event.target.files[0];
  $("fileName").textContent = file ? file.name : "Nenhum arquivo escolhido";
  if (file) {
    state.readyToSubmit = false;
    openContentTypePrompt();
  }
});

$("uploadForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state.busy) {
    return;
  }
  const file = $("pdfFile").files[0];
  if (!file) {
    setStatus("Escolha um PDF ou Word antes de extrair.", "error");
    return;
  }
  if (!state.readyToSubmit) {
    openContentTypePrompt();
    return;
  }
  state.readyToSubmit = false;

  setStatus("Lendo o arquivo e organizando os campos...");
  showReviewLoading();
  setBusy(true, "extract");
  const form = new FormData();
  form.append("arquivo", file);
  form.append("tipo", state.tipo);

  try {
    const response = await fetch("/api/extract", {
      method: "POST",
      body: form,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.erro || "Não foi possível extrair o arquivo.");
    }
    fillForm(data);
    markReviewReady();
    setView("preview");
    setStatus("Conteúdo extraído. Revise e ajuste o que precisar antes de baixar.", "ok");
  } catch (error) {
    $("reviewLayout").classList.add("hidden");
    document.body.classList.remove("reviewOpen");
    document.body.classList.remove("reviewBuilding");
    $("uploadForm").classList.remove("hidden");
    setStatus(error.message, "error");
  } finally {
    setBusy(false);
  }
});

$("addQuestion").addEventListener("click", () => {
  if (state.busy) {
    return;
  }
  state.perguntas.push("");
  renderQuestions();
  renderPreview();
});

function closeDownloadMenu() {
  $("downloadOptions").classList.add("hidden");
  $("downloadMenuBtn").setAttribute("aria-expanded", "false");
}

$("downloadMenuBtn").addEventListener("click", () => {
  if (state.busy) {
    return;
  }
  const isOpen = !$("downloadOptions").classList.contains("hidden");
  $("downloadOptions").classList.toggle("hidden", isOpen);
  $("downloadMenuBtn").setAttribute("aria-expanded", String(!isOpen));
});

$("downloadPdfBtn").addEventListener("click", async () => {
  if (state.busy) {
    return;
  }
  closeDownloadMenu();
  const data = collectData();
  if (!validatePdfData(data)) {
    return;
  }

  setStatus("Gerando o PDF final...");
  setBusy(true, "pdf");
  try {
    const blob = await generatePdfBlob(data);
    downloadBlob(blob, getFileName(data));
    setStatus("PDF gerado e baixado.", "ok");
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    setBusy(false);
  }
});

$("downloadDocxBtn").addEventListener("click", async () => {
  if (state.busy) {
    return;
  }
  closeDownloadMenu();
  const data = collectData();
  if (!validatePdfData(data)) {
    return;
  }

  setStatus("Gerando o arquivo Word...");
  setBusy(true, "word");
  try {
    const blob = await generateWordBlob(data);
    downloadBlob(blob, getFileName(data, "docx"));
    setStatus("Arquivo Word gerado e baixado.", "ok");
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    setBusy(false);
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".downloadMenu")) {
    closeDownloadMenu();
  }
});

$("saveOnlineBtn").addEventListener("click", async () => {
  if (state.busy) {
    return;
  }
  const data = collectData();
  if (!validatePdfData(data)) {
    return;
  }

  setStatus("Gerando e salvando o arquivo...");
  setBusy(true, "save");
  try {
    const blob = await generatePdfBlob(data);
    await savePdfOnline(blob, data);
    await renderRecentFiles();
    $("saveOnlineBtn").textContent = "Salvo ✓";
    setStatus("Arquivo salvo. Abra a página Arquivos salvos para ver seus PDFs.", "ok");
    window.setTimeout(() => {
      if (!state.busy) {
        $("saveOnlineBtn").textContent = "Salvar";
      }
    }, 1500);
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    setBusy(false);
  }
});

fillForm({
  titulo: "",
  subtitulo: "",
  momentoGenerosidade: "",
  avisos: "",
  momentoVisao: "",
  resumo: "",
  perguntas: [],
  conclusao: "",
});

setMode();
fields.forEach((field) => {
  $(field).addEventListener("input", renderPreview);
});
$("previewViewBtn").addEventListener("click", () => setView("preview"));
$("editViewBtn").addEventListener("click", () => setView("edit"));
$("extractBtn").addEventListener("click", startFileSelection);
document.querySelectorAll("[data-import-mode]").forEach((button) => {
  button.addEventListener("click", () => chooseImportType(button.dataset.importMode));
});
$("cancelContentType").addEventListener("click", () => closeContentTypePrompt({ clearFile: true }));
const topCreateBtn = $("topCreateBtn");
if (topCreateBtn) {
  topCreateBtn.addEventListener("click", startFileSelection);
}
setView("preview");

const dropzone = document.querySelector(".dropzone");
["dragenter", "dragover"].forEach((name) => dropzone.addEventListener(name, (event) => {
  event.preventDefault();
  dropzone.classList.add("dragging");
}));
["dragleave", "drop"].forEach((name) => dropzone.addEventListener(name, (event) => {
  event.preventDefault();
  dropzone.classList.remove("dragging");
}));
dropzone.addEventListener("drop", (event) => {
  const file = event.dataTransfer.files[0];
  if (!file) return;
  const transfer = new DataTransfer();
  transfer.items.add(file);
  $("pdfFile").files = transfer.files;
  $("fileName").textContent = file.name;
  state.readyToSubmit = false;
  openContentTypePrompt();
});

const themeToggle = $("themeToggle");
themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  themeToggle.innerHTML = dark
    ? '<img src="/figma-assets/light-mode.svg" alt=""><span>Modo escuro</span>'
    : '<img src="/figma-assets/light-mode.svg" alt=""><span>Modo claro</span>';
  localStorage.setItem("folhaTheme", dark ? "dark" : "light");
});
if (localStorage.getItem("folhaTheme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.innerHTML = '<img src="/figma-assets/light-mode.svg" alt=""><span>Modo escuro</span>';
}

loadSavedDraftForEditing();
renderRecentFiles();
window.folhaSupabase?.hydrateHeaderProfile();
