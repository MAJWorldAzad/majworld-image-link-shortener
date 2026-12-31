
let supabaseClient;
let currentSession = null;
let currentLanguage = localStorage.getItem("majworld_language") || "bn";
let dashboardLinks = [];
let currentPage = 1;
const perPage = 10;

const imageFile = document.getElementById("imageFile");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const destinationInput = document.getElementById("destination");

const createForm = document.getElementById("createForm");
const createButton = document.getElementById("createButton");
const createNotice = document.getElementById("createNotice");
const imagePreview = document.getElementById("imagePreview");
const linksList = document.getElementById("linksList");
const pagination = document.getElementById("pagination");
const refreshButton = document.getElementById("refreshButton");
const languageToggle = document.getElementById("languageToggle");
const logoutButton = document.getElementById("logoutButton");

const translations = {
  bn: {
    pageTitle: "Image to Link",
    subtitle: "ছবি দিয়ে প্রফেশনাল লিংক তৈরি করুন",
    upload: "ছবি নির্বাচন করুন",
    title: "Title",
    description: "Description",
    destination: "Destination URL",
    create: "Create Image Link",
    creating: "তৈরি হচ্ছে...",
    refresh: "Refresh",
    yourLinks: "আপনার Image Links",
    noLinks: "এখনো কোনো Image Link তৈরি করেননি।",
    copy: "Copy",
    copied: "লিংক Copy হয়েছে।",
    analytics: "Analytics",
    edit: "Edit",
    enable: "Enable",
    disable: "Disable",
    delete: "Delete",
    confirmDelete: "আপনি কি এই Image Link মুছে ফেলতে চান?",
    editPrompt: "নতুন Destination URL লিখুন:",
    success: "Image Link সফলভাবে তৈরি হয়েছে।",
    failed: "Image Link তৈরি করা যায়নি।",
    loading: "লোড হচ্ছে...",
    previous: "Previous",
    next: "Next",
    page: "Page",
    logout: "Logout",
    invalidImage: "একটি JPG, PNG, WEBP অথবা GIF ছবি নির্বাচন করুন।",
    invalidUrl: "সঠিক HTTP/HTTPS Destination URL দিন।",
    login: "প্রথমে Login করুন।",
    error: "একটি সমস্যা হয়েছে।",
    image: "Image"
  },
  en: {
    pageTitle: "Image to Link",
    subtitle: "Create professional links with images",
    upload: "Choose Image",
    title: "Title",
    description: "Description",
    destination: "Destination URL",
    create: "Create Image Link",
    creating: "Creating...",
    refresh: "Refresh",
    yourLinks: "Your Image Links",
    noLinks: "You have not created any Image Links yet.",
    copy: "Copy",
    copied: "Link copied.",
    analytics: "Analytics",
    edit: "Edit",
    enable: "Enable",
    disable: "Disable",
    delete: "Delete",
    confirmDelete: "Do you want to delete this Image Link?",
    editPrompt: "Enter the new Destination URL:",
    success: "Image Link created successfully.",
    failed: "Could not create Image Link.",
    loading: "Loading...",
    previous: "Previous",
    next: "Next",
    page: "Page",
    logout: "Logout",
    invalidImage: "Choose a JPG, PNG, WEBP or GIF image.",
    invalidUrl: "Enter a valid HTTP/HTTPS Destination URL.",
    login: "Please login first.",
    error: "Something went wrong.",
    image: "Image"
  }
};

function t(key) {
  return translations[currentLanguage]?.[key] ||
    translations.en[key] ||
    key;
}

function showMessage(message, isError = false) {
  if (!createNotice) return;

  createNotice.textContent = message;
  createNotice.style.color = isError ? "#dc2626" : "#16a34a";
  createNotice.style.display = "block";
}

function getToken() {
  return currentSession?.access_token || "";
}

async function apiRequest(url, options = {}) {
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${getToken()}`
  };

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

function applyLanguage() {
  document.documentElement.lang = currentLanguage;

  const pageTitle = document.getElementById("pageTitle");
  const subtitle = document.getElementById("pageSubtitle");
  const uploadLabel = document.getElementById("uploadLabel");
  const titleLabel = document.getElementById("titleLabel");
  const descriptionLabel = document.getElementById("descriptionLabel");
  const destinationLabel = document.getElementById("destinationLabel");
  const yourLinksTitle = document.getElementById("yourLinksTitle");

  if (pageTitle) pageTitle.textContent = t("pageTitle");
  if (subtitle) subtitle.textContent = t("subtitle");
  if (uploadLabel) uploadLabel.textContent = t("upload");
  if (titleLabel) titleLabel.textContent = t("title");
  if (descriptionLabel) descriptionLabel.textContent = t("description");
  if (destinationLabel) destinationLabel.textContent = t("destination");
  if (yourLinksTitle) yourLinksTitle.textContent = t("yourLinks");

  if (createButton && !createButton.disabled) {
    createButton.textContent = t("create");
  }

  if (refreshButton) refreshButton.textContent = t("refresh");
  if (logoutButton) logoutButton.textContent = t("logout");

  if (languageToggle) {
    languageToggle.textContent =
      currentLanguage === "bn" ? "English" : "বাংলা";
  }

  if (imageFile) imageFile.setAttribute("aria-label", t("upload"));
  if (titleInput) titleInput.placeholder = t("title");
  if (descriptionInput) descriptionInput.placeholder = t("description");
  if (destinationInput) destinationInput.placeholder = "https://example.com";

  renderLinks();
}

function validateForm() {
  const file = imageFile?.files?.[0];

  if (!file) {
    throw new Error(t("invalidImage"));
  }

  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
    throw new Error(t("invalidImage"));
  }

  const destination = destinationInput.value.trim();

  let parsed;

  try {
    parsed = new URL(destination);
  } catch {
    throw new Error(t("invalidUrl"));
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error(t("invalidUrl"));
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।");
  }

  return parsed.href;
}

function previewSelectedImage() {
  const file = imageFile?.files?.[0];

  if (!imagePreview) return;

  if (!file) {
    imagePreview.innerHTML = "";
    return;
  }

  if (imagePreview.dataset.objectUrl) {
    URL.revokeObjectURL(imagePreview.dataset.objectUrl);
  }

  const objectUrl = URL.createObjectURL(file);
  imagePreview.dataset.objectUrl = objectUrl;

  imagePreview.innerHTML = "";

  const img = document.createElement("img");
  img.src = objectUrl;
  img.alt = "Image Preview";
  img.style.width = "100%";
  img.style.maxHeight = "240px";
  img.style.objectFit = "contain";
  img.style.borderRadius = "12px";

  imagePreview.appendChild(img);
}

async function createImageLink(event) {
  event.preventDefault();

  try {
    const destination = validateForm();

    const formData = new FormData();
    formData.append("image", imageFile.files[0]);
    formData.append("title", titleInput.value.trim());
    formData.append("description", descriptionInput.value.trim());
    formData.append("destination", destination);

    createButton.disabled = true;
    createButton.textContent = t("creating");

    const result = await apiRequest("/api/user/links", {
      method: "POST",
      body: formData
    });

    createForm.reset();
    previewSelectedImage();

    currentPage = 1;

    showMessage(t("success"));

    await loadLinks();

    if (result.link) {
      const linkText = document.createElement("p");
      linkText.textContent = result.link;
      linkText.style.wordBreak = "break-all";
      createNotice.appendChild(linkText);

      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.textContent = t("copy");

      copyButton.addEventListener("click", async () => {
        await navigator.clipboard.writeText(result.link);
        showMessage(t("copied"));
      });

      createNotice.appendChild(copyButton);
    }

  } catch (error) {
    showMessage(error.message || t("failed"), true);

  } finally {
    createButton.disabled = false;
    createButton.textContent = t("create");
  }
}

function getImageLinks() {
  return dashboardLinks.filter(item =>
    Boolean(item.imagePath || item.image)
  );
}

function makeButton(label, callback, className = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;

  if (className) button.className = className;

  button.addEventListener("click", callback);

  return button;
}

function renderLinks() {
  if (!linksList) return;

  const items = getImageLinks();

  linksList.innerHTML = "";
  if (pagination) pagination.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("p");
    empty.textContent = t("noLinks");
    linksList.appendChild(empty);
    return;
  }

  const totalPages = Math.ceil(items.length / perPage);
  currentPage = Math.min(currentPage, totalPages);

  const start = (currentPage - 1) * perPage;
  const pageItems = items.slice(start, start + perPage);

  pageItems.forEach(item => {
    const card = document.createElement("article");
    card.className = "link-card";

    const image = document.createElement("img");
    image.src = item.image || "";
    image.alt = item.title || t("image");
    image.loading = "lazy";
    image.style.width = "100%";
    image.style.maxWidth = "180px";
    image.style.maxHeight = "120px";
    image.style.objectFit = "cover";
    image.style.borderRadius = "10px";

    const heading = document.createElement("h3");
    heading.textContent = item.title || "MAJ World";

    const description = document.createElement("p");
    description.textContent = item.description || "";

    const shortUrl = `${location.origin}/${item.code}`;

    const link = document.createElement("a");
    link.href = shortUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = shortUrl;
    link.style.wordBreak = "break-all";

    const destination = document.createElement("p");
    destination.textContent = item.destination || "";
    destination.style.wordBreak = "break-all";

    const status = document.createElement("p");
    status.textContent = item.isDisabled
      ? "Disabled"
      : "Active";

    card.append(image, heading, description, link, destination, status);

    const actions = document.createElement("div");
    actions.className = "link-actions";

    actions.appendChild(
      makeButton(t("copy"), async () => {
        try {
          await navigator.clipboard.writeText(shortUrl);
          alert(t("copied"));
        } catch {
          alert(t("error"));
        }
      })
    );

    actions.appendChild(
      makeButton(t("edit"), async () => {
        const newUrl = prompt(t("editPrompt"), item.destination || "");

        if (newUrl === null) return;

        try {
          const parsed = new URL(newUrl.trim());

          if (!["http:", "https:"].includes(parsed.protocol)) {
            throw new Error(t("invalidUrl"));
          }

          await apiRequest(
            `/api/user/links/${encodeURIComponent(item.code)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ destination: parsed.href })
            }
          );

          await loadLinks();
          alert("Destination URL পরিবর্তন হয়েছে।");

        } catch (error) {
          alert(error.message || t("error"));
        }
      })
    );

    actions.appendChild(
      makeButton(t("analytics"), () => {
        location.href =
          `/link-analytics.html?code=${encodeURIComponent(item.code)}`;
      })
    );

    actions.appendChild(
      makeButton(
        item.isDisabled ? t("enable") : t("disable"),
        async () => {
          try {
            await apiRequest(
              `/api/user/links/${encodeURIComponent(item.code)}/status`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  isDisabled: !item.isDisabled
                })
              }
            );

            await loadLinks();

          } catch (error) {
            alert(error.message || t("error"));
          }
        }
      )
    );

    actions.appendChild(
      makeButton(t("delete"), async () => {
        if (!confirm(t("confirmDelete"))) return;

        try {
          await apiRequest(
            `/api/user/links/${encodeURIComponent(item.code)}`,
            { method: "DELETE" }
          );

          await loadLinks();

        } catch (error) {
          alert(error.message || t("error"));
        }
      })
    );

    card.appendChild(actions);
    linksList.appendChild(card);
  });

  if (pagination && totalPages > 1) {
    const previous = makeButton(t("previous"), () => {
      if (currentPage > 1) {
        currentPage--;
        renderLinks();
      }
    });

    previous.disabled = currentPage === 1;
    pagination.appendChild(previous);

    for (let page = 1; page <= totalPages; page++) {
      const pageButton = makeButton(String(page), () => {
        currentPage = page;
        renderLinks();
      });

      if (page === currentPage) {
        pageButton.disabled = true;
      }

      pagination.appendChild(pageButton);
    }

    const next = makeButton(t("next"), () => {
      if (currentPage < totalPages) {
        currentPage++;
        renderLinks();
      }
    });

    next.disabled = currentPage === totalPages;
    pagination.appendChild(next);
  }
}

async function loadLinks() {
  if (linksList) {
    linksList.textContent = t("loading");
  }

  const data = await apiRequest("/api/user/links");

  dashboardLinks = Array.isArray(data) ? data : [];
  renderLinks();
}

async function initializeApp() {
  try {
    const configResponse = await fetch("/api/config");

    if (!configResponse.ok) {
      throw new Error(t("error"));
    }

    const config = await configResponse.json();

    if (!window.supabase || !config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error("Supabase configuration পাওয়া যায়নি।");
    }

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

    const {
      data: { session },
      error
    } = await supabaseClient.auth.getSession();

    if (error) throw error;

    if (!session) {
      location.href = "/login";
      return;
    }

    currentSession = session;

    if (!session.user?.email_confirmed_at) {
      alert("প্রথমে Email Verify করুন।");
      location.href = "/login";
      return;
    }

    applyLanguage();
    await loadLinks();

  } catch (error) {
    console.error("Image to Link initialization error:", error);
    alert(error.message || t("error"));
  }
}

if (createForm) {
  createForm.addEventListener("submit", createImageLink);
}

if (imageFile) {
  imageFile.addEventListener("change", previewSelectedImage);
}

if (refreshButton) {
  refreshButton.addEventListener("click", async () => {
    try {
      await loadLinks();
    } catch (error) {
      alert(error.message || t("error"));
    }
  });
}

if (languageToggle) {
  languageToggle.addEventListener("click", () => {
    currentLanguage = currentLanguage === "bn" ? "en" : "bn";
    localStorage.setItem("majworld_language", currentLanguage);
    applyLanguage();
  });
}

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    const confirmed = confirm("আপনি কি Logout করতে চান?");
    if (!confirmed) return;

    try {
      await supabaseClient.auth.signOut();
    } catch (error) {
      console.error("Logout error:", error);
    }

    currentSession = null;
    location.href = "/login";
  });
}

initializeApp();
