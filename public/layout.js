// Estrutura comum das páginas internas: barra lateral (desktop) e menu (celular).
(() => {
  const ICONS = {
    home: '<path d="M2.125 7.08339C2.12495 6.87731 2.16986 6.6737 2.2566 6.48677C2.34334 6.29984 2.46982 6.13408 2.62721 6.00105L7.58554 1.75105C7.84124 1.53495 8.16521 1.41638 8.5 1.41638C8.83479 1.41638 9.15876 1.53495 9.41446 1.75105L14.3728 6.00105C14.5302 6.13408 14.6567 6.29984 14.7434 6.48677C14.8301 6.6737 14.875 6.87731 14.875 7.08339V13.4584C14.875 13.8341 14.7257 14.1944 14.4601 14.4601C14.1944 14.7258 13.8341 14.8751 13.4583 14.8751H3.54167C3.16594 14.8751 2.80561 14.7258 2.53993 14.4601C2.27426 14.1944 2.125 13.8341 2.125 13.4584V7.08339Z"/><path d="M6.375 12.2084H10.625"/>',
    create: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 11v6M9 14h6"/>',
    saved: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
  };

  // Ícones desenhados em outra grade (viewBox próprio)
  const VIEWBOX = { home: ["0 0 17 17", "1.5"] };

  const icon = (name) => {
    const [box, width] = VIEWBOX[name] || ["0 0 24 24", "1.7"];
    return `<svg viewBox="${box}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  };

  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const page =
    path === "/" || path.endsWith("/index.html")
      ? "create"
      : path.endsWith("/dashboard.html")
        ? "home"
        : path.endsWith("/salvos.html") || path.endsWith("/editar.html")
          ? "saved"
          : path.endsWith("/perfil.html")
            ? "profile"
            : "";

  const links = [
    { key: "home", href: "/dashboard.html", label: "Início" },
    { key: "create", href: "/", label: "Criar folha" },
    { key: "saved", href: "/salvos.html", label: "Arquivos salvos", badge: true },
  ];

  const nav = links
    .map(
      (link) => `
      <a class="shellNavItem${link.key === page ? " active" : ""}" href="${link.href}"${link.key === page ? ' aria-current="page"' : ""}>
        ${icon(link.key)}
        <span>${link.label}</span>
        ${link.badge ? '<em class="shellBadge" data-saved-count hidden>0</em>' : ""}
      </a>`,
    )
    .join("");

  const sidebar = document.createElement("aside");
  sidebar.className = "shellSidebar";
  sidebar.setAttribute("aria-label", "Menu principal");
  sidebar.innerHTML = `
    <div class="shellBrand">
      <span class="shellLogo"><img src="/paz-logo.svg" alt=""></span>
      <span class="shellBrandText"><strong>PAZ Church</strong><small>Folha de Estudo</small></span>
      <button class="shellCollapse" type="button" aria-label="Recolher menu">${icon("panel")}</button>
      <button class="shellClose" type="button" aria-label="Fechar menu">${icon("close")}</button>
    </div>
    <nav class="shellNav">${nav}</nav>
    <div class="shellUser">
      <a class="shellUserInfo" href="/perfil.html">
        <span class="shellAvatar" data-shell-avatar>PC</span>
        <span class="shellUserText"><strong data-shell-name>Minha conta</strong><small data-shell-email></small></span>
      </a>
      <button class="shellLogout" type="button">${icon("logout")}<span>Sair</span></button>
    </div>`;

  const topbar = document.createElement("header");
  topbar.className = "shellTopbar";
  topbar.innerHTML = `
    <button class="shellMenuButton" type="button" aria-label="Abrir menu">${icon("menu")}</button>
    <a class="shellTopBrand" href="/dashboard.html"><img src="/paz-logo.svg" alt=""><span>Folha de Estudo</span></a>
    <a class="shellAvatar shellTopAvatar" data-shell-avatar href="/perfil.html" aria-label="Perfil">PC</a>`;

  const backdrop = document.createElement("div");
  backdrop.className = "shellBackdrop";

  document.body.classList.add("hasShell");
  document.body.prepend(backdrop);
  document.body.prepend(topbar);
  document.body.prepend(sidebar);

  try {
    if (localStorage.getItem("folhaSidebar") === "collapsed") {
      document.body.classList.add("shellCollapsed");
    }
  } catch (error) {
    /* sem armazenamento: menu aberto */
  }

  const openMenu = () => document.body.classList.add("shellMenuOpen");
  const closeMenu = () => document.body.classList.remove("shellMenuOpen");
  topbar.querySelector(".shellMenuButton").addEventListener("click", openMenu);
  sidebar.querySelector(".shellClose").addEventListener("click", closeMenu);
  backdrop.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  sidebar.querySelector(".shellCollapse").addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("shellCollapsed");
    try {
      localStorage.setItem("folhaSidebar", collapsed ? "collapsed" : "open");
    } catch (error) {
      /* ignora */
    }
  });

  sidebar.querySelector(".shellLogout").addEventListener("click", async () => {
    try {
      await window.folhaSupabase?.signOut();
    } catch (error) {
      /* segue para o login mesmo assim */
    }
    window.location.href = "/login.html";
  });

  const initials = (value) =>
    String(value || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "PC";

  async function hydrate() {
    const api = window.folhaSupabase;
    if (!api?.isReady?.()) return;
    const user = await api.currentUser().catch(() => null);
    if (!user) return;
    const profile = await api.getProfile(user.id).catch(() => null);
    const name = profile?.name || user.user_metadata?.name || user.email?.split("@")[0] || "Minha conta";
    document.querySelectorAll("[data-shell-name]").forEach((el) => (el.textContent = name));
    document.querySelectorAll("[data-shell-email]").forEach((el) => (el.textContent = profile?.email || user.email || ""));
    document.querySelectorAll("[data-shell-avatar]").forEach((el) => {
      if (profile?.avatar_url) {
        el.textContent = "";
        el.style.backgroundImage = `url("${profile.avatar_url}")`;
        el.classList.add("hasPhoto");
      } else {
        el.textContent = initials(name);
      }
    });
    const files = await api.listStudyFiles().catch(() => null);
    if (Array.isArray(files)) {
      document.querySelectorAll("[data-saved-count]").forEach((el) => {
        el.textContent = String(files.length);
        el.hidden = false;
      });
    }
  }

  hydrate();
})();
