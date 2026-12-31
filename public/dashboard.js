
let supabaseClient;
let currentSession = null;
let currentLanguage = localStorage.getItem("majworld_language") || "bn";
let dashboardLinks = [];

const linksList = document.getElementById("linksList");
const createForm = document.getElementById("createForm");
const createButton = document.getElementById("createButton");
const createNotice = document.getElementById("createNotice");

const textCreateForm = document.getElementById("textCreateForm");
const textCreateButton = document.getElementById("textCreateButton");
const textCreateNotice = document.getElementById("textCreateNotice");

const translations = {
  bn: {
    pageTitle: "MAJ World - প্রিমিয়াম ড্যাশবোর্ড",
    dashboard: "আমার ড্যাশবোর্ড",
    premium: "প্রিমিয়াম ওয়ার্কস্পেস",
    workspace: "ওয়ার্কস্পেস",
    account: "অ্যাকাউন্ট",
    overview: "ওভারভিউ",
    linkManager: "লিংক ম্যানেজার",
    shortener: "লিংক শর্টনার",
    imageLink: "ইমেজ টু লিংক",
    analytics: "অ্যানালিটিক্স",
    qrCode: "QR কোড",
    profile: "প্রোফাইল সেটিংস",
    logout: "লগআউট",
    welcome: "আপনার ডিজিটাল ওয়ার্কস্পেস",
    welcomeText: "আপনার সব Short Link এক জায়গা থেকে তৈরি ও পরিচালনা করুন।",
    totalLinks: "মোট লিংক",
    totalClicks: "মোট ক্লিক",
    imageLinks: "ইমেজ লিংক",
    shortLinks: "সাধারণ শর্ট লিংক",
    totalLinksHelp: "আপনার তৈরি মোট লিংক",
    totalClicksHelp: "সর্বমোট লিংক ক্লিক",
    imageLinksHelp: "ছবি দিয়ে তৈরি লিংক",
    shortLinksHelp: "সাধারণ URL Short Link",
    createHeading: "নতুন লিংক তৈরি করুন",
    createDescription: "আপনার প্রয়োজন অনুযায়ী লিংক তৈরি করুন।",
    fastSimple: "দ্রুত ও সহজ",
    socialPreview: "সোশ্যাল প্রিভিউ",
    shortTitle: "Link Shortener",
    shortDescription: "শুধু Destination URL দিয়ে ছোট লিংক তৈরি করুন।",
    imageTitle: "Image to Link",
    imageDescription: "ছবি, Title ও Description দিয়ে Smart Link তৈরি করুন।",
    linkTitle: "লিংকের নাম",
    description: "বিবরণ",
    destination: "গন্তব্য URL",
    selectImage: "ছবি নির্বাচন করুন",
    imageTitleLabel: "ছবির শিরোনাম",
    imageDescriptionLabel: "ছবির বিবরণ",
    imageDestination: "গন্তব্য লিংক",
    createShort: "Short Link তৈরি করুন",
    createImage: "Image Link তৈরি করুন",
    creating: "তৈরি হচ্ছে...",
    linkManagerTitle: "Link Manager",
    linkManagerDescription: "আপনার তৈরি সব লিংক এখানে পরিচালনা করুন।",
    refresh: "রিফ্রেশ",
    analyticsDescription: "লিংকের ক্লিক ও পারফরম্যান্স বিশ্লেষণ করুন।",
    qrDescription: "আপনার Short Link-এর QR Code তৈরি করুন।",
    profileDescription: "আপনার Account ও Profile পরিচালনা করুন।",
    advancedAnalytics: "অ্যাডভান্সড অ্যানালিটিক্স",
    comingSoon: "শীঘ্রই আসছে",
    footer: "© 2026 MAJ World. সর্বস্বত্ব সংরক্ষিত।",
    loading: "লিংক লোড হচ্ছে...",
    noLinks: "এখনো কোনো লিংক তৈরি করেননি।",
    originalUrl: "মূল URL",
shortLink: "MAJ World শর্ট লিংক",
allClicks: "মোট ক্লিক",
uniqueVisitors: "ইউনিক ভিজিটর",
actions: "অ্যাকশন",
    viewAnalytics: "অ্যানালিটিক্স দেখুন",
enable: "চালু করুন",
disable: "বন্ধ করুন",
    copy: "কপি",
    copied: "কপি হয়েছে!",
    edit: "এডিট",
    delete: "ডিলিট",
    clicks: "ক্লিক",
    imageType: "ইমেজ লিংক",
    textType: "সাধারণ লিংক",
    editPrompt: "নতুন Destination URL লিখুন:",
    confirmDelete: "আপনি কি এই লিংকটি ডিলিট করতে চান?",
    copyFailed: "লিংক কপি করা যায়নি।",
    loginAgain: "আবার Login করুন।",
    configError: "Supabase configuration পাওয়া যায়নি।",
    imageRequired: "একটি ছবি নির্বাচন করুন।",
    invalidImage: "শুধু JPG, PNG অথবা WebP ছবি নির্বাচন করুন।",
    imageTooLarge: "ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।",
    imageSuccess: "আপনার Image Link তৈরি হয়েছে!",
    shortSuccess: "আপনার Short Link তৈরি হয়েছে!",
    updateSuccess: "Destination URL আপডেট হয়েছে!",
    deleteSuccess: "লিংক ডিলিট হয়েছে!",
    requestFailed: "Request ব্যর্থ হয়েছে।",
    untitled: "নামহীন লিংক",
    imagePlaceholder: "ছবির শিরোনাম লিখুন",
    descriptionPlaceholder: "ছবির বিবরণ লিখুন",
    linkPlaceholder: "লিংকের নাম লিখুন",
    textDescriptionPlaceholder: "লিংকের বিবরণ লিখুন",
    urlPlaceholder: "https://example.com",
    language: "English"
  },

  en: {
    pageTitle: "MAJ World - Premium Dashboard",
    dashboard: "My Dashboard",
    premium: "PREMIUM WORKSPACE",
    workspace: "WORKSPACE",
    account: "ACCOUNT",
    overview: "Overview",
    linkManager: "Link Manager",
    shortener: "Link Shortener",
    imageLink: "Image to Link",
    analytics: "Analytics",
    qrCode: "QR Code",
    profile: "Profile Settings",
    logout: "Logout",
    welcome: "Your Digital Workspace",
    welcomeText: "Create and manage all your short links from one place.",
    totalLinks: "Total Links",
    totalClicks: "Total Clicks",
    imageLinks: "Image Links",
    shortLinks: "Short Links",
    totalLinksHelp: "Total links you have created",
    totalClicksHelp: "Total clicks on your links",
    imageLinksHelp: "Links created with images",
    shortLinksHelp: "Regular URL short links",
    createHeading: "Create New Link",
    createDescription: "Create links according to your needs.",
    fastSimple: "FAST & SIMPLE",
    socialPreview: "SOCIAL PREVIEW",
    shortTitle: "Link Shortener",
    shortDescription: "Create a short link using only a destination URL.",
    imageTitle: "Image to Link",
    imageDescription: "Create a smart link with an image, title and description.",
    linkTitle: "Link Title",
    description: "Description",
    destination: "Destination URL",
    selectImage: "Choose Image",
    imageTitleLabel: "Image Title",
    imageDescriptionLabel: "Image Description",
    imageDestination: "Destination Link",
    createShort: "Create Short Link",
    createImage: "Create Image Link",
    creating: "Creating...",
    linkManagerTitle: "Link Manager",
    linkManagerDescription: "Manage all your created links here.",
    refresh: "Refresh",
    analyticsDescription: "Analyze link clicks and performance.",
    qrDescription: "Generate QR codes for your short links.",
    profileDescription: "Manage your account and profile.",
    advancedAnalytics: "ADVANCED ANALYTICS",
    comingSoon: "COMING SOON",
    footer: "© 2026 MAJ World. All Rights Reserved.",
    loading: "Loading links...",
    noLinks: "You have not created any links yet.",
    originalUrl: "Original URL",
shortLink: "MAJ World Short Link",
allClicks: "All Clicks",
uniqueVisitors: "Unique Visitors",
actions: "Actions",
    viewAnalytics: "View Analytics",
enable: "Enable",
disable: "Disable",
    copy: "Copy",
    copied: "Copied!",
    edit: "Edit",
    delete: "Delete",
    clicks: "Clicks",
    imageType: "Image Link",
    textType: "Regular Link",
    editPrompt: "Enter the new destination URL:",
    confirmDelete: "Are you sure you want to delete this link?",
    copyFailed: "Could not copy the link.",
    loginAgain: "Please login again.",
    configError: "Supabase configuration not found.",
    imageRequired: "Please select an image.",
    invalidImage: "Only JPG, PNG or WebP images are allowed.",
    imageTooLarge: "Image size must not exceed 5 MB.",
    imageSuccess: "Your Image Link has been created!",
    shortSuccess: "Your Short Link has been created!",
    updateSuccess: "Destination URL updated!",
    deleteSuccess: "Link deleted!",
    requestFailed: "Request failed.",
    untitled: "Untitled Link",
    imagePlaceholder: "Enter image title",
    descriptionPlaceholder: "Enter image description",
    linkPlaceholder: "Enter link title",
    textDescriptionPlaceholder: "Enter link description",
    urlPlaceholder: "https://example.com",
    language: "বাংলা"
  }
};

function t(key) {
  return translations[currentLanguage][key] || key;
}

function showMessage(message, isError = false, target = createNotice) {
  if (!target) return;

  target.textContent = message;
  target.style.color = isError ? "#dc2626" : "#15803d";
}

function escapeText(value) {
  return String(value ?? "");
}

function applyLanguage() {
  const lang = translations[currentLanguage];

  document.documentElement.lang = currentLanguage;
  document.title = lang.pageTitle;

  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  setText(".sidebar-label", lang.workspace);
  setText(".sidebar-bottom .sidebar-label", lang.account);

  const navItems = document.querySelectorAll(".side-nav .nav-item span");
  const navKeys = [
    "overview",
    "linkManager",
    "shortener",
    "imageLink",
    "analytics",
    "qrCode"
  ];

  navItems.forEach((element, index) => {
    if (navKeys[index]) element.textContent = lang[navKeys[index]];
  });

  const profileNav = document.querySelector(
    '.sidebar-bottom a.nav-item span'
  );
  if (profileNav) profileNav.textContent = lang.profile;

  const logoutText = document.querySelector(".logout-nav span");
  if (logoutText) logoutText.textContent = lang.logout;

  setText(".dashboard-topbar .tag", lang.premium);
  setText(".dashboard-topbar h2", lang.dashboard);
  setText("#languageButton", lang.language);

  setText(".welcome-section h1", lang.welcome);
  setText(".welcome-section > div > p:not(.welcome-small):not(.user-email)", lang.welcomeText);

  const statCards = document.querySelectorAll(".stat-card");
  const statKeys = [
    ["totalLinks", "totalLinksHelp"],
    ["totalClicks", "totalClicksHelp"],
    ["imageLinks", "imageLinksHelp"],
    ["shortLinks", "shortLinksHelp"]
  ];

  statCards.forEach((card, index) => {
    if (!statKeys[index]) return;
    const texts = card.querySelectorAll("p, small");
    if (texts[0]) texts[0].textContent = lang[statKeys[index][0]];
    if (texts[1]) texts[1].textContent = lang[statKeys[index][1]];
  });

  setText(".section-heading h2", lang.createHeading);
  setText(".section-heading p", lang.createDescription);

  const shortCard = document.getElementById("shortener");
  if (shortCard) {
    setText("#shortener .feature-tag", lang.fastSimple);
    setText("#shortener h2", lang.shortTitle);
    setText("#shortener > p", lang.shortDescription);
    setText('#shortener label[for="textTitle"]', lang.linkTitle);
    setText('#shortener label[for="textDescription"]', lang.description);
    setText('#shortener label[for="textDestination"]', lang.destination);
    setText("#textCreateButton", lang.createShort);

    document.getElementById("textTitle").placeholder = lang.linkPlaceholder;
    document.getElementById("textDescription").placeholder = lang.textDescriptionPlaceholder;
    document.getElementById("textDestination").placeholder = lang.urlPlaceholder;
  }

  const imageCard = document.getElementById("imageLink");
  if (imageCard) {
    setText("#imageLink .feature-tag", lang.socialPreview);
    setText("#imageLink h2", lang.imageTitle);
    setText("#imageLink > p", lang.imageDescription);
    setText('#imageLink label[for="image"]', lang.selectImage);
    setText('#imageLink label[for="title"]', lang.imageTitleLabel);
    setText('#imageLink label[for="description"]', lang.imageDescriptionLabel);
    setText('#imageLink label[for="destination"]', lang.imageDestination);
    setText("#createButton", lang.createImage);

    document.getElementById("title").placeholder = lang.imagePlaceholder;
    document.getElementById("description").placeholder = lang.descriptionPlaceholder;
    document.getElementById("destination").placeholder = lang.urlPlaceholder;
  }

  setText("#linkManager h2", lang.linkManagerTitle);
  setText("#linkManager .listhead p", lang.linkManagerDescription);
  setText("#refreshButton", "↻ " + lang.refresh);

  const toolCards = document.querySelectorAll(".tool-card");

  const toolData = [
    ["analytics", "analyticsDescription", "advancedAnalytics"],
    ["qrCode", "qrDescription", "comingSoon"],
    ["profile", "profileDescription", "comingSoon"]
  ];

  toolCards.forEach((card, index) => {
    if (!toolData[index]) return;
    const [titleKey, descriptionKey, badgeKey] = toolData[index];

    const heading = card.querySelector("h3");
    const description = card.querySelector("p");
    const badge = card.querySelector(".coming-soon");

    if (heading) heading.textContent = lang[titleKey];
    if (description) description.textContent = lang[descriptionKey];
    if (badge) badge.textContent = lang[badgeKey];
  });

  setText(".dashboard-footer", lang.footer);

  localStorage.setItem("majworld_language", currentLanguage);

  if (dashboardLinks.length) {
    renderLinks();
  }
}

async function apiRequest(url, options = {}) {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    window.location.href = "/login";
    throw new Error(t("loginAgain"));
  }

  currentSession = data.session;

  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${currentSession.access_token}`
  };

 if (
  options.body &&
  !(options.body instanceof FormData)
) {
  headers["Content-Type"] = "application/json";
}

  const response = await fetch(url, {
    ...options,
    headers
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.error || result.message || t("requestFailed")
    
    );
  }

  return result;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
function updateStatistics(links) {
  const totalLinks = links.length;

  const totalClicks = links.reduce(
    (sum, item) => sum + Number(item.clicks || 0),
    0
  );

  const imageLinks = links.filter(
    item => Boolean(item.imagePath || item.image)
  ).length;

  const shortLinks = totalLinks - imageLinks;

  document.getElementById("totalLinks").textContent = totalLinks;
  document.getElementById("totalClicks").textContent = totalClicks;
  document.getElementById("imageLinks").textContent = imageLinks;
  document.getElementById("shortLinks").textContent = shortLinks;
}

function renderLinks() {
  const imageLinks = dashboardLinks.filter(
    item => Boolean(item.imagePath || item.image)
  );

  const textLinks = dashboardLinks.filter(
    item => !item.imagePath && !item.image
  );

  // সব ধরনের লিংকের Short URL তৈরি
dashboardLinks.forEach(item => {
  item.shortUrl =
    `${window.location.origin}/${encodeURIComponent(item.code)}`;
});

  if (dashboardLinks.length === 0) {
    linksList.textContent = t("noLinks");
    return;
  }

  let html = "";

  // URL SHORTENER TABLE
  if (textLinks.length > 0) {
    html += `
      <div class="link-table-wrap">
        <table class="link-table">
          <thead>
            <tr>
              <th>${t("originalUrl")}</th>
<th>${t("shortLink")}</th>
<th>${t("allClicks")}</th>
<th>${t("uniqueVisitors")}</th>
<th>${t("actions")}</th>
            </tr>
          </thead>
          <tbody>
            ${textLinks.map(item => `
              <tr>
                <td class="original-url">
                  <a href="${escapeHtml(item.destination)}"
                     target="_blank"
                     rel="noopener noreferrer">
                    ${escapeHtml(item.destination)}
                  </a>
                </td>

                <td class="short-url">
                  <a href="${escapeHtml(item.shortUrl)}"
                     target="_blank">
                    ${escapeHtml(item.shortUrl)}
                  </a>
                </td>

                <td>${Number(item.clicks || 0)}</td>
                <td>${Number(item.uniqueVisitors || 0)}</td>

                <td class="link-actions">
                  <button type="button"
                    onclick="copyLink('${item.code}')"
                    title="${t("copy")}">📋</button>

                  <button type="button"
                    onclick="editLink('${item.code}')"
                    title="${t("edit")}">✏️</button>
<button type="button"
  onclick="openLinkAnalytics('${item.code}')"
  title="${t("viewAnalytics")}">📊</button>
                  <button type="button"
                    onclick="toggleLink('${item.code}')"
                    title="${item.isDisabled ? t("enable") : t("disable")}">
                    ${item.isDisabled ? "▶️" : "⏸️"}
                  </button>

                  <button type="button"
                    onclick="deleteLink('${item.code}')"
                    title="${t("delete")}">🗑️</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // IMAGE TO LINK - SEPARATE OLD STYLE
  if (imageLinks.length > 0) {
    html += `
      <div class="image-link-list">
        ${imageLinks.map(item => `
          <div class="linkrow">
            ${item.image ? `
              <img src="${escapeHtml(item.image)}"
                   alt=""
                   class="link-thumb">
            ` : ""}

            <div class="linkrow-content">
              <strong>${escapeHtml(item.title || t("untitled"))}</strong>
              <p>${escapeHtml(item.description || "")}</p>
              <small>${t("clicks")}: ${Number(item.clicks || 0)}</small>
              <p>
                <a href="${escapeHtml(item.shortUrl)}" target="_blank">
                  ${escapeHtml(item.shortUrl)}
                </a>
              </p>
            </div>

            <div class="link-actions">
              <button type="button"
                onclick="copyLink('${item.code}')">
                ${t("copy")}
              </button>

              <button type="button"
                onclick="deleteLink('${item.code}')">
                ${t("delete")}
              </button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  linksList.innerHTML = html;
}
async function loadLinks() {
  linksList.textContent = t("loading");

  try {
    const result = await apiRequest("/api/user/links");

    dashboardLinks = Array.isArray(result)
      ? result
      : result.links || [];

    updateStatistics(dashboardLinks);
    renderLinks();

  } catch (error) {
    linksList.textContent = error.message;
  }
}

async function initializeDashboard() {
  try {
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

    const { data, error } = await supabaseClient.auth.getSession();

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

    document.getElementById("userEmail").textContent =
      currentSession.user.email || "";

    applyLanguage();
    await loadLinks();

  } catch (error) {
    showMessage(error.message, true);
  }
}

/* LANGUAGE SWITCH */

document.getElementById("languageButton").addEventListener("click", () => {
  currentLanguage = currentLanguage === "bn" ? "en" : "bn";
  applyLanguage();
});

/* LOGOUT */

document.getElementById("logoutButton").addEventListener("click", async () => {
  if (!supabaseClient) return;

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  window.location.href = "/login";
});

/* REFRESH */

document.getElementById("refreshButton").addEventListener(
  "click",
  loadLinks
);

/* IMAGE PREVIEW */

document.getElementById("image").addEventListener("change", event => {
  const file = event.target.files[0];
  const previewBox = document.getElementById("previewBox");
  const previewImage = document.getElementById("previewImage");

  if (!file) {
    previewImage.removeAttribute("src");
    previewBox.style.display = "none";
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    alert(t("invalidImage"));
    event.target.value = "";
    previewBox.style.display = "none";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert(t("imageTooLarge"));
    event.target.value = "";
    previewBox.style.display = "none";
    return;
  }

  previewImage.src = URL.createObjectURL(file);
  previewBox.style.display = "block";
});

/* CREATE IMAGE LINK */

createForm.addEventListener("submit", async event => {
  event.preventDefault();

  const image = document.getElementById("image").files[0];
  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const destination = document.getElementById("destination").value.trim();

  if (!image) {
    showMessage(t("imageRequired"), true);
    return;
  }

  createButton.disabled = true;
  createButton.textContent = t("creating");

  try {
    const formData = new FormData();

    formData.append("image", image);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("destination", destination);

    const result = await apiRequest("/api/user/links", {
      method: "POST",
      body: formData
    });

    showMessage(t("imageSuccess"));
    createForm.reset();

    document.getElementById("previewImage").removeAttribute("src");
    document.getElementById("previewBox").style.display = "none";

    await loadLinks();

    const createdLink = result.link || result.url;

    if (createdLink) {
      showMessage(`${t("imageSuccess")} ${createdLink}`);
    }

  } catch (error) {
    showMessage(error.message, true);
  } finally {
    createButton.disabled = false;
    createButton.textContent = t("createImage");
  }
});

/* CREATE TEXT SHORT LINK */

textCreateForm.addEventListener("submit", async event => {
  event.preventDefault();

  const title = document.getElementById("textTitle").value.trim();
  const description = document.getElementById("textDescription").value.trim();
  const destination = document.getElementById("textDestination").value.trim();

  textCreateButton.disabled = true;
  textCreateButton.textContent = t("creating");

  try {
    const result = await apiRequest("/api/user/links/short", {
      method: "POST",
      body: JSON.stringify({
        title,
        description,
        destination
      })
    });

    textCreateForm.reset();

    showMessage(t("shortSuccess"), false, textCreateNotice);
    await loadLinks();

    if (result.link || result.url) {
      showMessage(
        `${t("shortSuccess")} ${result.link || result.url}`,
        false,
        textCreateNotice
      );
    }

  } catch (error) {
    showMessage(error.message, true, textCreateNotice);
  } finally {
    textCreateButton.disabled = false;
    textCreateButton.textContent = t("createShort");
  }
});
// ======================================
// OPEN INDIVIDUAL LINK ANALYTICS
// ======================================

async function openLinkAnalytics(code) {
  try {
    const report = await apiRequest(
      `/api/user/links/${encodeURIComponent(code)}/analytics`
    );

    console.log("Individual Link Analytics:", report);

    alert(
      `Analytics Report\n\n` +
      `Total Clicks: ${report.summary.totalClicks}\n` +
      `Human Clicks: ${report.summary.humanClicks}\n` +
      `Bot Clicks: ${report.summary.botClicks}\n` +
      `Unique Visitors: ${report.summary.uniqueVisitors}\n` +
      `New Visitors: ${report.summary.newVisitors}\n` +
      `Returning Visitors: ${report.summary.returningVisitors}`
    );

  } catch (error) {
    alert(error.message);
  }
}
async function copyLink(code) {
  const item = dashboardLinks.find(link => link.code === code);
  if (!item) return;

  const url = `${window.location.origin}/${encodeURIComponent(code)}`;

  try {
    await navigator.clipboard.writeText(url);
    alert(t("copied"));
  } catch {
    alert(t("copyFailed"));
  }
}

async function editLink(code) {
  const item = dashboardLinks.find(link => link.code === code);
  if (!item) return;

  const destination = prompt(t("editPrompt"), item.destination);
  if (destination === null) return;

  try {
    const result = await apiRequest(`/api/user/links/${encodeURIComponent(code)}`, {
      method: "PATCH",
      body: JSON.stringify({ destination })
    });

    item.destination = result.item.destination;
    renderLinks();
    alert(t("updateSuccess"));
  } catch (error) {
    alert(error.message);
  }
}

async function toggleLink(code) {
  const item = dashboardLinks.find(link => link.code === code);
  if (!item) return;

  try {
    await apiRequest(`/api/user/links/${encodeURIComponent(code)}/status`, {
      method: "PATCH",
      body: JSON.stringify({
        isDisabled: !item.isDisabled
      })
    });

    item.isDisabled = !item.isDisabled;
    renderLinks();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteLink(code) {
  if (!confirm(t("confirmDelete"))) return;

  try {
    await apiRequest(`/api/user/links/${encodeURIComponent(code)}`, {
      method: "DELETE"
    });

    dashboardLinks = dashboardLinks.filter(
      item => item.code !== code
    );

    updateStatistics(dashboardLinks);
    renderLinks();
    alert(t("deleteSuccess"));
  } catch (error) {
    alert(error.message);
  }
}
/* START */

applyLanguage();
initializeDashboard();
