const recent = document.getElementById("dashboardRecent");
const greeting = document.getElementById("greeting");
const todayLabel = document.getElementById("todayLabel");

async function requireSession() {
  if (!window.folhaSupabase?.isReady()) {
    return null;
  }
  const user = await window.folhaSupabase.currentUser().catch(() => null);
  if (!user) {
    window.location.replace("/login.html");
    return null;
  }
  return user;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  })
    .format(value)
    .replace(/^./, (letter) => letter.toUpperCase());
}

function greetingText(hour) {
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function formatTableDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
    .format(new Date(value))
    .replace(".", "");
}

function authorName(file) {
  return file.author || file.createdBy || file.owner || "PAZ Church";
}

function authorInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function firstName(value) {
  return String(value || "")
    .trim()
    .split(/\s+/)[0];
}

async function hydrateDashboardProfile() {
  if (!window.folhaSupabase?.isReady()) {
    return;
  }
  const user = await requireSession();
  if (!user) {
    return;
  }
  const profile = await window.folhaSupabase.getProfile(user.id).catch(() => null);
  const name = firstName(profile?.name || user.user_metadata?.name || user.email?.split("@")[0]);
  if (name) {
    greeting.textContent = `${greetingText(new Date().getHours())}, ${name}!`;
  }
}

async function loadFiles() {
  if (!window.folhaSupabase?.isReady()) {
    throw new Error("Falha ao carregar arquivos.");
  }
  const files = (await window.folhaSupabase.listStudyFiles()) || [];
  return files.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
}

function renderFiles(files) {
  const items = files.slice(0, 5);
  if (!items.length) {
    recent.innerHTML = '<p class="emptyState compactEmpty">Nenhum PDF salvo ainda.</p>';
    return;
  }
  recent.innerHTML = '<div class="dashboardTableHeader"><span>Documento</span><span>Editado por</span><span>Data</span><span>Status</span></div>';
  items.forEach((file) => {
    const row = document.createElement("a");
    row.className = "dashboardRow";
    row.href = `/salvos.html?arquivo=${encodeURIComponent(file.id)}`;

    const title = document.createElement("strong");
    title.textContent = file.title || "Arquivo salvo";

    const author = document.createElement("span");
    author.className = "dashboardAuthor";
    const avatar = document.createElement("span");
    avatar.className = "savedAuthorAvatar";
    if (file.avatarUrl) {
      avatar.classList.add("hasPhoto");
      avatar.style.backgroundImage = `url("${file.avatarUrl}")`;
    } else {
      avatar.textContent = authorInitials(authorName(file)) || "PC";
    }
    const authorLabel = document.createElement("span");
    authorLabel.textContent = authorName(file);
    author.append(avatar, authorLabel);

    const date = document.createElement("span");
    date.className = "dashboardDateCell";
    date.textContent = formatTableDate(file.updatedAt || file.createdAt);

    const status = document.createElement("span");
    status.className = "savedStatusPill";
    status.textContent = file.status || "Concluído";

    row.append(title, author, date, status);
    recent.append(row);
  });
}

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function niceMax(value) {
  if (value <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(value)));
  const candidates = [1, 2, 2.5, 4, 5, 10].map((m) => m * step);
  return candidates.find((c) => c >= value) || value;
}

function renderBarChart(container, items) {
  if (!container) return;
  if (!items.length || items.every((item) => !item.value)) {
    container.innerHTML = '<p class="emptyState compactEmpty">Ainda não há dados suficientes.</p>';
    return;
  }
  const max = niceMax(Math.max(...items.map((item) => item.value)));
  const ticks = [4, 3, 2, 1, 0].map((i) => Math.round((max / 4) * i * 10) / 10);
  container.innerHTML = "";
  const axis = document.createElement("div");
  axis.className = "barAxis";
  ticks.forEach((tick) => {
    const label = document.createElement("span");
    label.textContent = tick.toLocaleString("pt-BR");
    axis.append(label);
  });
  const plot = document.createElement("div");
  plot.className = "barPlot";
  items.forEach((item) => {
    const col = document.createElement("div");
    col.className = "barCol";
    const bar = document.createElement("div");
    bar.className = `bar${item.highlight ? " highlight" : ""}`;
    bar.style.height = `${(item.value / max) * 100}%`;
    const value = document.createElement("span");
    value.className = "barValue";
    value.textContent = item.value.toLocaleString("pt-BR");
    bar.append(value);
    const label = document.createElement("span");
    label.className = "barLabel";
    label.textContent = item.label;
    label.title = item.title || item.label;
    col.append(bar, label);
    plot.append(col);
  });
  container.append(axis, plot);
}

function renderStats(files) {
  const now = new Date();
  const sameMonth = (value, ref) => {
    const date = new Date(value);
    return date.getMonth() === ref.getMonth() && date.getFullYear() === ref.getFullYear();
  };
  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  setText("statTotal", files.length);
  setText("statLife", files.filter((file) => (file.type || file.data?.tipo) !== "tadel").length);
  setText("statTadel", files.filter((file) => (file.type || file.data?.tipo) === "tadel").length);
  const thisMonth = files.filter((file) => sameMonth(file.updatedAt || file.createdAt, now)).length;
  const prevRef = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = files.filter((file) => sameMonth(file.updatedAt || file.createdAt, prevRef)).length;
  setText("statMonth", thisMonth);
  const note = document.getElementById("statMonthNote");
  if (note && prevMonth) {
    const diff = Math.round(((thisMonth - prevMonth) / prevMonth) * 100);
    note.innerHTML = `<b class="${diff >= 0 ? "up" : "down"}">${diff >= 0 ? "+" : ""}${diff}%</b> em relação ao mês anterior`;
  }

  const months = [3, 2, 1, 0].map((back) => new Date(now.getFullYear(), now.getMonth() - back, 1));
  renderBarChart(
    document.getElementById("monthChart"),
    months.map((ref, index) => ({
      label: MONTHS[ref.getMonth()],
      value: files.filter((file) => sameMonth(file.createdAt, ref)).length,
      highlight: index === months.length - 1,
    })),
  );

  const byEditor = new Map();
  files.forEach((file) => {
    const name = authorName(file);
    byEditor.set(name, (byEditor.get(name) || 0) + 1);
  });
  const top = [...byEditor.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  renderBarChart(
    document.getElementById("editorChart"),
    top.map(([name, value]) => ({ label: firstName(name) || name, title: name, value })),
  );
}

async function initDashboard() {
  const user = await requireSession();
  if (!user) {
    return;
  }
  const now = new Date();
  todayLabel.textContent = `${formatDate(now)}.`;
  greeting.textContent = `${greetingText(now.getHours())}!`;
  await window.folhaSupabase?.hydrateHeaderProfile();
  await hydrateDashboardProfile();
  loadFiles()
    .then((files) => {
      renderStats(files);
      renderFiles(files);
    })
    .catch(() => {
    recent.innerHTML = '<p class="emptyState compactEmpty">Não foi possível carregar os PDFs recentes.</p>';
  });
}

initDashboard();
