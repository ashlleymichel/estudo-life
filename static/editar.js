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
  editingSavedId: "",
  savedName: "",
  busy: false,
};


const $ = (id) => document.getElementById(id);

function setStatus(message, type = "") {
  const status = $("status");
  status.textContent = message;
  status.className = "srOnly";
}

function buttonContent(label, loading = false) {
  return loading ? `<span class="spinner" aria-hidden="true"></span><span>${label}</span>` : label;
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
  const title = data?.titulo || $("titulo")?.value || "";
  return `${fileBaseName(title, "Folha de Estudo Life Group")}.${extension}`;
}

function setBusy(isBusy, action = "") {
  state.busy = isBusy;
  const buttons = [$("saveOnlineBtn"), $("downloadMenuBtn"), $("downloadPdfBtn"), $("downloadDocxBtn"), $("addQuestion")];
  const fieldsToToggle = [
    ...fields.map((field) => $(field)),
    ...document.querySelectorAll("#questions textarea, .questionRow button"),
  ];

  buttons.forEach((button) => {
    if (button) {
      button.disabled = isBusy;
    }
  });
  fieldsToToggle.forEach((field) => {
    if (field) {
      field.disabled = isBusy;
    }
  });

  $("saveOnlineBtn").classList.toggle("loading", isBusy && action === "save");
  $("downloadMenuBtn").classList.toggle("loading", isBusy && (action === "pdf" || action === "word"));
  $("saveOnlineBtn").innerHTML = buttonContent(action === "save" ? "Salvando..." : "Salvar", isBusy && action === "save");
  $("downloadMenuBtn").innerHTML = buttonContent(action === "pdf" ? "Gerando PDF..." : action === "word" ? "Gerando DOCX..." : "Baixar", isBusy && (action === "pdf" || action === "word"));
  document.body.classList.toggle("isBusy", isBusy);
}

function setMode() {
  state.tipo = "life_group";
  $("tituloLabel").textContent = "Título da ministração ou da série";
  $("subtituloLabel").textContent = "Linha do culto";
  $("resumoLabel").textContent = "Resumo";
  document.querySelectorAll(".lifeOnly").forEach((element) => {
    element.classList.remove("hidden");
  });
}

function autoSizeQuestion(textarea) {
  if (!textarea || !textarea.isConnected || textarea.offsetParent === null) {
    return;
  }
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight + 2}px`;
}

const AUTO_SIZE_SELECTOR = ".formEditor textarea, .editEditor textarea, .questionRow textarea";

function autoSizeAllQuestions() {
  document.querySelectorAll(AUTO_SIZE_SELECTOR).forEach(autoSizeQuestion);
}

document.addEventListener("input", (event) => {
  if (event.target instanceof HTMLTextAreaElement && event.target.matches(AUTO_SIZE_SELECTOR)) {
    autoSizeQuestion(event.target);
  }
});

window.addEventListener("resize", autoSizeAllQuestions);
window.addEventListener("load", autoSizeAllQuestions);
document.fonts?.ready?.then(autoSizeAllQuestions);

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
    input.rows = 1;
    input.value = question;
    input.className = "questionInput";
    input.addEventListener("input", () => {
      autoSizeQuestion(input);
      state.perguntas[index] = input.value;
    });

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Remover pergunta";
    remove.addEventListener("click", () => {
      state.perguntas.splice(index, 1);
      renderQuestions();
    });

    row.append(number, input, remove);
    container.append(row);
  });
  window.requestAnimationFrame(autoSizeAllQuestions);
}

function fillForm(data) {
  setMode();
  fields.forEach((field) => {
    $(field).value = data[field] || "";
  });
  state.perguntas = Array.isArray(data.perguntas) ? data.perguntas : [];
  state.textoExtraido = data.textoExtraido || "";
  renderQuestions();
  window.requestAnimationFrame(autoSizeAllQuestions);
}

function collectData() {
  const data = {};
  fields.forEach((field) => {
    data[field] = $(field).value.trim();
  });
  data.perguntas = state.perguntas.map((item) => item.trim()).filter(Boolean);
  data.tipo = "life_group";
  data.textoExtraido = state.textoExtraido;
  return data;
}

function validateData(data) {
  if (!data.titulo || !data.resumo) {
    setStatus("Preencha pelo menos o título e o resumo antes de baixar ou salvar.", "error");
    return false;
  }
  return true;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function updateHeading(saved) {
  const date = saved.createdAt ? ` - ${formatDate(saved.createdAt)}` : "";
  $("editTitle").textContent = `Folha de Estudo Life Group${date}`;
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

async function savePdfOnline(blob, data) {
  if (!window.folhaSupabase?.isReady()) {
    throw new Error("Não foi possível conectar ao servidor de arquivos. Verifique sua internet e tente de novo. Você ainda pode baixar o PDF.");
  }
  let record;
  try {
    record = await window.folhaSupabase.saveStudyFile({
      id: state.editingSavedId || "",
      name: getFileName(data),
      title: data.titulo || "Arquivo sem título",
      size: blob.size,
      data,
      pdfBlob: blob,
    });
  } catch (error) {
    if (/entre na sua conta|sem permissão/i.test(error.message || "")) {
      throw error;
    }
    console.error("Falha ao salvar no Supabase.", error);
    throw new Error("Não foi possível salvar online. Tente de novo em instantes ou baixe o PDF para não perder o conteúdo.");
  }
  state.editingSavedId = record?.id || state.editingSavedId;
  state.savedName = record?.name || state.savedName;
  return record;
}

function loadSavedDraftForEditing() {
  const raw = sessionStorage.getItem("folhaEstudoSavedDraft") || sessionStorage.getItem("folhaEstudoEditDraft");
  if (!raw) {
    setStatus("Nenhum arquivo foi selecionado para edição. Volte para Arquivos salvos e escolha Editar.", "error");
    return false;
  }
  sessionStorage.removeItem("folhaEstudoSavedDraft");
  sessionStorage.removeItem("folhaEstudoEditDraft");
  try {
    const saved = JSON.parse(raw);
    if (!saved || !saved.data) {
      setStatus("Este arquivo não possui dados editáveis. Gere e salve novamente para editar online.", "error");
      return false;
    }
    state.editingSavedId = saved.id || "";
    state.savedName = saved.name || "";
    fillForm(saved.data);
    updateHeading(saved);
    setStatus("Arquivo aberto. Ao salvar, as alterações ficam neste mesmo arquivo.", "ok");
    return true;
  } catch (error) {
    setStatus("Não foi possível abrir o arquivo salvo para edição.", "error");
    return false;
  }
}

$("addQuestion").addEventListener("click", () => {
  if (state.busy) {
    return;
  }
  state.perguntas.push("");
  renderQuestions();
});

$("saveOnlineBtn").addEventListener("click", async () => {
  if (state.busy) {
    return;
  }
  const data = collectData();
  if (!validateData(data)) {
    return;
  }

  setStatus("Salvando alterações...");
  setBusy(true, "save");
  try {
    const blob = await generatePdfBlob(data);
    await savePdfOnline(blob, data);
    $("saveOnlineBtn").textContent = "Salvo ✓";
    setStatus("Alterações salvas.", "ok");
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
  if (!validateData(data)) {
    return;
  }

  setStatus("Gerando PDF...");
  setBusy(true, "pdf");
  try {
    const blob = await generatePdfBlob(data);
    downloadBlob(blob, getFileName(data));
    setStatus("PDF baixado.", "ok");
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
  if (!validateData(data)) {
    return;
  }

  setStatus("Gerando Word...");
  setBusy(true, "word");
  try {
    const blob = await generateWordBlob(data);
    downloadBlob(blob, getFileName(data, "docx"));
    setStatus("Word baixado.", "ok");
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

loadSavedDraftForEditing();
window.folhaSupabase?.hydrateHeaderProfile();
