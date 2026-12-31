
// ======================================
// MAJ WORLD - DASHBOARD JAVASCRIPT
// Dashboard Only
// ======================================

let supabaseClient = null;
let currentSession = null;
let currentLanguage =
  localStorage.getItem("majworld_language") || "bn";

let dashboardLinks = [];

// ======================================
// TRANSLATIONS
// ======================================

const translations = {
  bn: {
    pageTitle: "MAJ World - ড্যাশবোর্ড",
    dashboard: "ড্যাশবোর্ড",
    premium: "প্রিমিয়াম ওয়ার্কস্পেস",
    workspace: "ওয়ার্কস্পেস",
    account: "অ্যাকাউন্ট",
    shortener: "লিংক শর্টনার",
    imageLink: "ইমেজ টু লিংক",
    analytics: "অ্যানালিটিক্স",
    qrCode: "QR কোড",
    profile: "প্রোফাইল সেটিংস",
    logout: "লগআউট",
    welcome: "আপনার ডিজিটাল ওয়ার্কস্পেস",
    welcomeText: "আপনার MAJ World অ্যাকাউন্টের সার্বিক কার্যক্রম এক নজরে দেখুন।",
    totalLinks: "মোট লিংক",
    totalClicks: "মোট ক্লিক",
    imageLinks: "ইমেজ লিংক",
    shortLinks: "শর্ট লিংক",
    totalLinksHelp: "আপনার তৈরি মোট লিংক",
    totalClicksHelp: "সর্বমোট লিংক ক্লিক",
    imageLinksHelp: "ছবি দিয়ে তৈরি লিংক",
    shortLinksHelp: "সাধারণ URL Short Link",
    footer: "© 2026 MAJ World. সর্বস্বত্ব সংরক্ষিত।",
    language: "English",
    loading: "লোড হচ্ছে...",
    loginAgain: "আবার লগইন করুন।",
    configError: "Supabase configuration পাওয়া যায়নি।",
    loadError: "ড্যাশবোর্ডের তথ্য লোড করা যায়নি।"
  },

  en: {
    pageTitle: "MAJ World - Dashboard",
    dashboard: "Dashboard",
    premium: "PREMIUM WORKSPACE",
    workspace: "WORKSPACE",
    account: "ACCOUNT",
    shortener: "Link Shortener",
    imageLink: "Image to Link",
    analytics: "Analytics",
    qrCode: "QR Code",
    profile: "Profile Settings",
    logout: "Logout",
    welcome: "Your Digital Workspace",
    welcomeText: "View your MAJ World account activity at a glance.",
    totalLinks: "Total Links",
    totalClicks: "Total Clicks",
    imageLinks: "Image Links",
    shortLinks: "Short Links",
    totalLinksHelp: "Total links you have created",
    totalClicksHelp: "Total clicks on your links",
    imageLinksHelp: "Links created with images",
    shortLinksHelp: "Regular URL short links",
    footer: "© 2026 MAJ World. All Rights Reserved.",
    language: "বাংলা",
    loading: "Loading...",
    loginAgain: "Please login again.",
    configError: "Supabase configuration not found.",
    loadError: "Could not load dashboard information."
  }
};

// ======================================
// TRANSLATION HELPER
// ======================================

function t(key) {
  return translations[currentLanguage]?.[key] || key;
}

// ======================================
// APPLY LANGUAGE
// ======================================

function applyLanguage() {
  const lang = translations[currentLanguage];

  document.documentElement.lang = currentLanguage;
  document.title = lang.pageTitle;

  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  // Sidebar headings
  const sidebarLabels = document.querySelectorAll(".sidebar-label");

  if (sidebarLabels[0]) {
    sidebarLabels[0].textContent = lang.workspace;
  }

  if (sidebarLabels[1]) {
    sidebarLabels[1].textContent = lang.account;
  }

  // Sidebar menu
  const navItems = document.querySelectorAll(".side-nav .nav-item");

  const navLabels = [
    lang.dashboard,
    lang.shortener,
    lang.imageLink,
    lang.analytics,
    lang.qrCode
  ];

  navItems.forEach((item, index) => {
    const spans = item.querySelectorAll("span");

    if (spans[1] && navLabels[index]) {
      spans[1].textContent = navLabels[index];
    }
  });

  // Profile and Logout
  const profileText = document.querySelector(
    ".sidebar-bottom a.nav-item span:last-child"
  );

  if (profileText) {
    profileText.textContent = lang.profile;
  }

  const logoutText = document.querySelector(
    "#logoutButton span:last-child"
  );

  if (logoutText) {
    logoutText.textContent = lang.logout;
  }

  // Header
  setText(".dashboard-topbar .tag", lang.premium);
  setText(".dashboard-topbar h2", lang.dashboard);
  setText("#languageButton", lang.language);

  // Welcome section
  setText(".welcome-section h1", lang.welcome);

  const welcomeText = document.querySelector(
    ".welcome-section > div > p:not(.welcome-small):not(.user-email)"
  );

  if (welcomeText) {
    welcomeText.textContent = lang.welcomeText;
  }

  // Statistics
  const statCards = document.querySelectorAll(".stat-card");

  const statTranslations = [
    ["totalLinks", "totalLinksHelp"],
    ["totalClicks", "totalClicksHelp"],
    ["imageLinks", "imageLinksHelp"],
    ["shortLinks", "shortLinksHelp"]
  ];

  statCards.forEach((card, index) => {
    const keys = statTranslations[index];
    if (!keys) return;

    const title = card.querySelector("p");
    const help = card.querySelector("small");

    if (title) title.textContent = lang[keys[0]];
    if (help) help.textContent = lang[keys[1]];
  });

  // Footer
  setText(".dashboard-footer", lang.footer);

  // Save selected language
  localStorage.setItem("majworld_language", currentLanguage);
}

// ======================================
// SUPABASE API REQUEST
// ======================================

async function apiRequest(url, options = {}) {
  if (!supabaseClient) {
    throw new Error(t("loginAgain"));
  }

  const { data, error } =
    await supabaseClient.auth.getSession();

  if (error || !data.session) {
    window.location.href = "/login";
    throw new Error(t("loginAgain"));
  }

  currentSession = data.session;

  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${currentSession.access_token}`
  };

  const response = await fetch(url, {
    ...options,
    headers
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.error ||
      result.message ||
      t("loadError")
    );
  }

  return result;
}

// ======================================
// UPDATE DASHBOARD STATISTICS
// ======================================

function updateStatistics(links) {
  const totalLinks = links.length;

  const totalClicks = links.reduce(
    (sum, item) =>
      sum + Number(item.clicks || 0),
    0
  );

  const imageLinks = links.filter(
    item => Boolean(item.imagePath || item.image)
  ).length;

  const shortLinks = totalLinks - imageLinks;

  const elements = {
    totalLinks,
    totalClicks,
    imageLinks,
    shortLinks
  };

  Object.entries(elements).forEach(([id, value]) => {
    const element = document.getElementById(id);

    if (element) {
      element.textContent =
        Number(value).toLocaleString(
          currentLanguage === "bn" ? "bn-BD" : "en-US"
        );
    }
  });
}

// ======================================
// LOAD DASHBOARD LINKS
// ======================================

async function loadDashboardData() {
  try {
    const result = await apiRequest("/api/user/links");

    dashboardLinks = Array.isArray(result)
      ? result
      : result.links || [];

    updateStatistics(dashboardLinks);

  } catch (error) {
    console.error("Dashboard loading error:", error);

    const totalLinks = document.getElementById("totalLinks");
    const totalClicks = document.getElementById("totalClicks");
    const imageLinks = document.getElementById("imageLinks");
    const shortLinks = document.getElementById("shortLinks");

    [totalLinks, totalClicks, imageLinks, shortLinks]
      .forEach(element => {
        if (element) element.textContent = "—";
      });

    const userEmail = document.getElementById("userEmail");

    if (userEmail) {
      userEmail.textContent = t("loadError");
    }
  }
}

// ======================================
// INITIALIZE DASHBOARD
// ======================================

async function initializeDashboard() {
  try {
    applyLanguage();

    const response = await fetch("/api/config");

    const config = await response.json();

    if (
      !response.ok ||
      !config.supabaseUrl ||
      !config.supabaseAnonKey
    ) {
      throw new Error(t("configError"));
    }

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

    const { data, error } =
      await supabaseClient.auth.getSession();

    if (error || !data.session) {
      window.location.href = "/login";
      return;
    }

    currentSession = data.session;

    if (!currentSession.user.email_confirmed_at) {
      await supabaseClient.auth.signOut();
      window.location.href = "/login";
      return;
    }

    const userEmail = document.getElementById("userEmail");

    if (userEmail) {
      userEmail.textContent =
        currentSession.user.email || "";
    }

    await loadDashboardData();

  } catch (error) {
    console.error("Dashboard initialization error:", error);

    const userEmail = document.getElementById("userEmail");

    if (userEmail) {
      userEmail.textContent = error.message;
    }
  }
}

// ======================================
// LANGUAGE SWITCH
// ======================================

const languageButton =
  document.getElementById("languageButton");

if (languageButton) {
  languageButton.addEventListener("click", () => {
    currentLanguage =
      currentLanguage === "bn" ? "en" : "bn";

    applyLanguage();

    // Update number format without another API request
    updateStatistics(dashboardLinks);
  });
}

// ======================================
// LOGOUT
// ======================================

const logoutButton =
  document.getElementById("logoutButton");

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    if (!supabaseClient) return;

    logoutButton.disabled = true;

    try {
      const { error } =
        await supabaseClient.auth.signOut();

      if (error) {
        throw error;
      }

      window.location.href = "/login";

    } catch (error) {
      alert(error.message);
      logoutButton.disabled = false;
    }
  });
}

// ======================================
// START
// ======================================

initializeDashboard();
