
/* ==========================================
   MAJ WORLD - LINK SHORTENER
   ========================================== */

let supabaseClient = null;
let currentSession = null;
let currentLanguage = localStorage.getItem("majworld_language") || "bn";

let allLinks = [];
let currentPage = 1;
const LINKS_PER_PAGE = 10;

const translations = {
  bn: {
    dashboard: "▦ ড্যাশবোর্ড",
    shortener: "↗ লিংক শর্টনার",
    imageLink: "▧ ইমেজ টু লিংক",
    analytics: "▥ অ্যানালিটিক্স",
    qrCode: "▣ QR কোড",
    profile: "⚙ প্রোফাইল সেটিংস",
    logout: "⇥ লগআউট",
    pageTitle: "লিংক শর্টনার",
    pageSubtitle: "তোমার Short Link তৈরি ও পরিচালনা করো।",
    createTitle: "নতুন Short Link তৈরি",
    createDescription: "লম্বা URL দিয়ে সহজেই Short Link তৈরি করো।",
    destinationLabel: "Destination URL",
    createButton: "Short Link তৈরি করো",
    creating: "তৈরি হচ্ছে...",
    myLinks: "আমার Short Links",
    listDescription: "তোমার তৈরি করা Short Link এখানে পরিচালনা করো।",
    refresh: "↻ রিফ্রেশ",
    loading: "লিংক লোড হচ্ছে...",
    noLinks: "এখনো কোনো Short Link তৈরি করোনি।",
    copy: "Copy",
    edit: "Edit URL",
    analyticsButton: "Analytics",
    disable: "Disable",
    enable: "Enable",
    delete: "Delete",
    active: "Active",
    disabled: "Disabled",
    clicks: "Clicks",
    unique: "Unique Visitors",
    created: "তৈরি হয়েছে",
    copied: "Short Link Copy হয়েছে!",
    createSuccess: "Short Link সফলভাবে তৈরি হয়েছে!",
    createError: "Short Link তৈরি করা যায়নি।",
    loadError: "লিংক লোড করা যায়নি।",
    invalidUrl: "সঠিক Destination URL দিন।",
    editPrompt: "নতুন Destination URL লিখুন:",
    editSuccess: "Original URL পরিবর্তন হয়েছে।",
    editError: "URL পরিবর্তন করা যায়নি।",
    confirmDelete: "এই Short Link স্থায়ীভাবে Delete করতে চাও?",
    deleteSuccess: "লিংক Delete হয়েছে।",
    deleteError: "লিংক Delete করা যায়নি।",
    confirmDisable: "এই লিংকটি Disable করতে চাও?",
    confirmEnable: "এই লিংকটি আবার Enable করতে চাও?",
    statusError: "লিংকের Status পরিবর্তন করা যায়নি।",
    previous: "← আগের",
    next: "পরের →",
    page: "পৃষ্ঠা",
    of: "এর",
    loginError: "তোমার Session পাওয়া যায়নি। আবার Login করো।",
    error: "সমস্যা হয়েছে। আবার চেষ্টা করো।"
  },

  en: {
    dashboard: "▦ Dashboard",
    shortener: "↗ Link Shortener",
    imageLink: "▧ Image to Link",
    analytics: "▥ Analytics",
    qrCode: "▣ QR Code",
    profile: "⚙ Profile Settings",
    logout: "⇥ Logout",
    pageTitle: "Link Shortener",
    pageSubtitle: "Create and manage your short links.",
    createTitle: "Create New Short Link",
    createDescription: "Create a short link using your destination URL.",
    destinationLabel: "Destination URL",
    createButton: "Create Short Link",
    creating: "Creating...",
    myLinks: "My Short Links",
    listDescription: "Manage your created short links here.",
    refresh: "↻ Refresh",
    loading: "Loading links...",
    noLinks: "You haven't created any short links yet.",
    copy: "Copy",
    edit: "Edit URL",
    analyticsButton: "Analytics",
    disable: "Disable",
    enable: "Enable",
    delete: "Delete",
    active: "Active",
    disabled: "Disabled",
    clicks: "Clicks",
    unique: "Unique Visitors",
    created: "Created",
    copied: "Short link copied!",
    createSuccess: "Short link created successfully!",
    createError: "Could not create short link.",
    loadError: "Could not load links.",
    invalidUrl: "Please enter a valid destination URL.",
    editPrompt: "Enter the new destination URL:",
    editSuccess: "Original URL updated successfully.",
    editError: "Could not update the URL.",
    confirmDelete: "Are you sure you want to permanently delete this short link?",
    deleteSuccess: "Link deleted successfully.",
    deleteError: "Could not delete the link.",
    confirmDisable: "Do you want to disable this link?",
    confirmEnable: "Do you want to enable this link again?",
    statusError: "Could not change link status.",
    previous: "← Previous",
    next: "Next →",
    page: "Page",
    of: "of",
    loginError: "Your session was not found. Please login again.",
    error: "Something went wrong. Please try again."
  }
};

function t(key) {
  return translations[currentLanguage][key] ||
    translations.en[key] ||
    key;
}

/* ==========================================
   SUPABASE SCRIPT LOADER
   ========================================== */

function loadSupabaseLibrary() {
  return new Promise((resolve, reject) => {
    if (window.supabase && window.supabase.createClient) {
      resolve();
      return;
    }

    const script = document.createElement("script");

    script.src =
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

    script.onload = resolve;

    script.onerror = () => {
      reject(new Error("Supabase library could not be loaded."));
    };

    document.head.appendChild(script);
  });
}

/* ==========================================
   LANGUAGE
   ========================================== */

function applyLanguage() {
  document.documentElement.lang = currentLanguage;

  document.querySelectorAll("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;

    if (key && t(key)) {
      element.textContent = t(key);
    }
  });

  const languageButton = document.getElementById("languageToggle");

  if (languageButton) {
    languageButton.textContent =
      currentLanguage === "bn" ? "English" : "বাংলা";
  }

  document.getElementById("destination").placeholder =
    "https://example.com/your-long-url";

  renderLinks();
  renderPagination();
}

function toggleLanguage() {
  currentLanguage = currentLanguage === "bn" ? "en" : "bn";

  localStorage.setItem("majworld_language", currentLanguage);

  applyLanguage();
}

/* ==========================================
   NOTIFICATION
   ========================================== */

function showNotice(message, type = "success") {
  const notice = document.getElementById("createNotice");

  notice.textContent = message;
  notice.className = `notice ${type}`;

  setTimeout(() => {
    notice.className = "notice";
    notice.textContent = "";
  }, 4500);
}

/* ==========================================
   API REQUEST
   ========================================== */

async function apiRequest(url, options = {}) {
  if (!currentSession) {
    throw new Error(t("loginError"));
  }

  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${currentSession.access_token}`
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  let result = {};

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.error || t("error"));
  }

  return result;
}

/* ==========================================
   URL HELPERS
   ========================================== */

function getShortUrl(code) {
  return `${window.location.origin}/${encodeURIComponent(code)}`;
}

function isTextLink(link) {
  return !link.imagePath && !link.image;
}

function formatDate(timestamp) {
  if (!timestamp) return "—";

  let date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString(
    currentLanguage === "bn" ? "bn-BD" : "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric"
    }
  );
}

/* ==========================================
   LOAD LINKS
   ========================================== */

async function loadLinks() {
  const list = document.getElementById("linksList");

  list.innerHTML =
    `<div class="empty-state">${t("loading")}</div>`;

  try {
    const result = await apiRequest("/api/user/links");

    const links = Array.isArray(result)
      ? result
      : Array.isArray(result.links)
        ? result.links
        : [];

    allLinks = links
      .filter(isTextLink);

    if (currentPage > Math.ceil(allLinks.length / LINKS_PER_PAGE)) {
      currentPage = Math.max(
        1,
        Math.ceil(allLinks.length / LINKS_PER_PAGE)
      );
    }

    renderLinks();
    renderPagination();

  } catch (error) {
    console.error("Load links error:", error);

    list.innerHTML =
      `<div class="empty-state">${escapeHTML(error.message || t("loadError"))}</div>`;
  }
}

/* ==========================================
   SAFE HTML
   ========================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

/* ==========================================
   RENDER LINKS
   ========================================== */

function renderLinks() {
  const list = document.getElementById("linksList");

  if (!list) return;

  if (allLinks.length === 0) {
    list.innerHTML =
      `<div class="empty-state">${t("noLinks")}</div>`;
    return;
  }

  const start = (currentPage - 1) * LINKS_PER_PAGE;

  const pageLinks = allLinks.slice(
    start,
    start + LINKS_PER_PAGE
  );

  list.innerHTML = pageLinks.map(link => {
    const shortUrl = getShortUrl(link.code);

    const disabled = Boolean(link.isDisabled);

    return `
      <article class="link-item">

        <div class="link-item-top">

          <div class="link-details">

            <div class="short-url">
              ${escapeHTML(shortUrl)}
            </div>

            <div class="destination-url">
              ${escapeHTML(link.destination || "")}
            </div>

          </div>

          <span class="status-label ${
            disabled ? "status-disabled" : "status-active"
          }">
            ${disabled ? t("disabled") : t("active")}
          </span>

        </div>

        <div class="link-meta">
          <span>↗ ${t("clicks")}: ${Number(link.clicks || 0)}</span>

          <span>👥 ${t("unique")}: ${
            Number(link.uniqueVisitors || 0)
          }</span>

          <span>📅 ${t("created")}: ${
            formatDate(link.createdAt)
          }</span>
        </div>

        <div class="link-actions">

          <button
            class="action-button"
            data-action="copy"
            data-code="${escapeHTML(link.code)}">
            ${t("copy")}
          </button>

          <button
            class="action-button"
            data-action="edit"
            data-code="${escapeHTML(link.code)}">
            ${t("edit")}
          </button>

          <button
            class="action-button"
            data-action="analytics"
            data-code="${escapeHTML(link.code)}">
            ${t("analyticsButton")}
          </button>

          <button
            class="action-button"
            data-action="status"
            data-code="${escapeHTML(link.code)}">
            ${disabled ? t("enable") : t("disable")}
          </button>

          <button
            class="action-button danger"
            data-action="delete"
            data-code="${escapeHTML(link.code)}">
            ${t("delete")}
          </button>

        </div>

      </article>
    `;
  }).join("");
}

/* ==========================================
   PAGINATION
   ========================================== */

function renderPagination() {
  const pagination = document.getElementById("pagination");

  if (!pagination) return;

  const totalPages = Math.ceil(
    allLinks.length / LINKS_PER_PAGE
  );

  if (totalPages <= 1) {
    pagination.innerHTML = "";
    return;
  }

  let html = `
    <button
      class="page-button"
      data-page="${currentPage - 1}"
      ${currentPage === 1 ? "disabled" : ""}>
      ${t("previous")}
    </button>
  `;

  for (let page = 1; page <= totalPages; page++) {
    html += `
      <button
        class="page-button ${page === currentPage ? "active" : ""}"
        data-page="${page}">
        ${page}
      </button>
    `;
  }

  html += `
    <button
      class="page-button"
      data-page="${currentPage + 1}"
      ${currentPage === totalPages ? "disabled" : ""}>
      ${t("next")}
    </button>
  `;

  pagination.innerHTML = html;
}

function changePage(page) {
  const totalPages = Math.ceil(
    allLinks.length / LINKS_PER_PAGE
  );

  if (page < 1 || page > totalPages) return;

  currentPage = page;

  renderLinks();
  renderPagination();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

/* ==========================================
   CREATE SHORT LINK
   ========================================== */

async function createShortLink(event) {
  event.preventDefault();

  const input = document.getElementById("destination");
  const button = document.getElementById("createButton");

  const destination = input.value.trim();

  let parsedUrl;

  try {
    parsedUrl = new URL(destination);
  } catch {
    showNotice(t("invalidUrl"), "error");
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    showNotice(t("invalidUrl"), "error");
    return;
  }

  button.disabled = true;
  button.textContent = t("creating");

  try {
    const result = await apiRequest(
      "/api/user/links/short",
      {
        method: "POST",
        body: JSON.stringify({
          destination
        })
      }
    );

    if (!result.ok) {
      throw new Error(result.error || t("createError"));
    }

    input.value = "";

    currentPage = 1;

    showNotice(t("createSuccess"), "success");

    await loadLinks();

  } catch (error) {
    console.error("Create short link error:", error);

    showNotice(
      error.message || t("createError"),
      "error"
    );

  } finally {
    button.disabled = false;
    button.textContent = t("createButton");
  }
}

/* ==========================================
   COPY SHORT LINK
   ========================================== */

async function copyLink(code) {
  const shortUrl = getShortUrl(code);

  try {
    await navigator.clipboard.writeText(shortUrl);

    showNotice(t("copied"), "success");

  } catch (error) {
    const temporaryInput = document.createElement("textarea");

    temporaryInput.value = shortUrl;

    document.body.appendChild(temporaryInput);

    temporaryInput.select();

    try {
      document.execCommand("copy");
      showNotice(t("copied"), "success");
    } catch {
      showNotice(t("error"), "error");
    }

    temporaryInput.remove();
  }
}

/* ==========================================
   EDIT ORIGINAL URL
   ========================================== */

async function editLink(code) {
  const link = allLinks.find(item => item.code === code);

  if (!link) return;

  const newDestination = window.prompt(
    t("editPrompt"),
    link.destination || ""
  );

  if (newDestination === null) return;

  const destination = newDestination.trim();

  let parsedUrl;

  try {
    parsedUrl = new URL(destination);
  } catch {
    showNotice(t("invalidUrl"), "error");
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    showNotice(t("invalidUrl"), "error");
    return;
  }

  try {
    await apiRequest(
      `/api/user/links/${encodeURIComponent(code)}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          destination
        })
      }
    );

    showNotice(t("editSuccess"), "success");

    await loadLinks();

  } catch (error) {
    console.error("Edit link error:", error);

    showNotice(
      error.message || t("editError"),
      "error"
    );
  }
}

/* ==========================================
   ENABLE / DISABLE
   ========================================== */

async function toggleLink(code) {
  const link = allLinks.find(item => item.code === code);

  if (!link) return;

  const currentlyDisabled = Boolean(link.isDisabled);

  const confirmed = window.confirm(
    currentlyDisabled
      ? t("confirmEnable")
      : t("confirmDisable")
  );

  if (!confirmed) return;

  try {
    await apiRequest(
      `/api/user/links/${encodeURIComponent(code)}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({
          isDisabled: !currentlyDisabled
        })
      }
    );

    await loadLinks();

  } catch (error) {
    console.error("Link status error:", error);

    showNotice(
      error.message || t("statusError"),
      "error"
    );
  }
}

/* ==========================================
   DELETE LINK
   ========================================== */

async function deleteLink(code) {
  const confirmed = window.confirm(t("confirmDelete"));

  if (!confirmed) return;

  try {
    await apiRequest(
      `/api/user/links/${encodeURIComponent(code)}`,
      {
        method: "DELETE"
      }
    );

    showNotice(t("deleteSuccess"), "success");

    await loadLinks();

  } catch (error) {
    console.error("Delete link error:", error);

    showNotice(
      error.message || t("deleteError"),
      "error"
    );
  }
}

/* ==========================================
   OPEN INDIVIDUAL ANALYTICS
   ========================================== */

function openLinkAnalytics(code) {
  window.location.href =
    `/link-analytics.html?code=${encodeURIComponent(code)}`;
}

/* ==========================================
   LINK ACTION HANDLER
   ========================================== */

document.getElementById("linksList").addEventListener(
  "click",
  event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const code = button.dataset.code;

    if (!code) return;

    if (action === "copy") {
      copyLink(code);
    }

    if (action === "edit") {
      editLink(code);
    }

    if (action === "analytics") {
      openLinkAnalytics(code);
    }

    if (action === "status") {
      toggleLink(code);
    }

    if (action === "delete") {
      deleteLink(code);
    }
  }
);

/* ==========================================
   PAGINATION CLICK HANDLER
   ========================================== */

document.getElementById("pagination").addEventListener(
  "click",
  event => {
    const button = event.target.closest("[data-page]");

    if (!button || button.disabled) return;

    changePage(Number(button.dataset.page));
  }
);

/* ==========================================
   INITIALIZE DASHBOARD
   ========================================== */

async function initializeLinkShortener() {
  try {
    applyLanguage();

    await loadSupabaseLibrary();

    const configResponse = await fetch("/api/config");

    if (!configResponse.ok) {
      throw new Error("Configuration could not be loaded.");
    }

    const config = await configResponse.json();

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

    const {
      data: { session },
      error
    } = await supabaseClient.auth.getSession();

    if (error || !session || !session.user) {
      alert(t("loginError"));
      window.location.href = "/login";
      return;
    }

    if (!session.user.email_confirmed_at) {
      await supabaseClient.auth.signOut();

      alert(t("loginError"));

      window.location.href = "/login";
      return;
    }

    currentSession = session;

    const { data: authListener } =
      supabaseClient.auth.onAuthStateChange(
        (_event, session) => {
          currentSession = session;

          if (!session) {
            window.location.href = "/login";
          }
        }
      );

    window.addEventListener("beforeunload", () => {
      authListener.subscription.unsubscribe();
    });

    await loadLinks();

  } catch (error) {
    console.error("Link Shortener initialization error:", error);

    document.getElementById("linksList").innerHTML =
      `<div class="empty-state">${escapeHTML(error.message || t("error"))}</div>`;
  }
}

/* ==========================================
   EVENT LISTENERS
   ========================================== */

document.getElementById("createForm").addEventListener(
  "submit",
  createShortLink
);

document.getElementById("refreshButton").addEventListener(
  "click",
  loadLinks
);

document.getElementById("languageToggle").addEventListener(
  "click",
  toggleLanguage
);

document.getElementById("logoutButton").addEventListener(
  "click",
  async () => {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }

    currentSession = null;

    window.location.href = "/login";
  }
);

/* ==========================================
   START
   ========================================== */

initializeLinkShortener();
