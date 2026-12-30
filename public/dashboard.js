
let supabaseClient;
let currentSession = null;

const linksList = document.getElementById("linksList");
const createForm = document.getElementById("createForm");
const createButton = document.getElementById("createButton");
const createNotice = document.getElementById("createNotice");

const textCreateForm = document.getElementById("textCreateForm");
const textCreateButton = document.getElementById("textCreateButton");
const textCreateNotice = document.getElementById("textCreateNotice");

function showMessage(message, isError = false) {
  createNotice.textContent = message;
  createNotice.style.color = isError ? "#dc2626" : "#15803d";
}

function showTextMessage(message, isError = false) {
  textCreateNotice.textContent = message;
  textCreateNotice.style.color = isError ? "#dc2626" : "#15803d";
}

function escapeText(value) {
  return String(value ?? "");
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

async function apiRequest(url, options = {}) {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    window.location.href = "/login";
    throw new Error("আবার Login করুন।");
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
      result.error || result.message || "Request ব্যর্থ হয়েছে।"
    );
  }

  return result;
}

function createLinkElement(item) {
  const row = document.createElement("div");
  row.className = "linkrow";

  const info = document.createElement("div");
  info.className = "linkinfo";

  const title = document.createElement("strong");
  title.textContent = escapeText(item.title || "Untitled");

  const type = document.createElement("span");
  type.className = "link-type";
  type.textContent = item.imagePath || item.image
    ? "Image Link"
    : "Short Link";

  const url = document.createElement("a");
  url.href =
    `${window.location.origin}/${encodeURIComponent(item.code)}`;
  url.target = "_blank";
  url.rel = "noopener noreferrer";
  url.textContent = url.href;

  const clicks = document.createElement("p");
  clicks.textContent = `Clicks: ${Number(item.clicks || 0)}`;

  const destination = document.createElement("small");
  destination.textContent = `Destination: ${escapeText(item.destination)}`;

  info.append(title, type, url, clicks, destination);

  const actions = document.createElement("div");
  actions.className = "link-actions";

  const copyButton = document.createElement("button");
  copyButton.className = "ghost";
  copyButton.type = "button";
  copyButton.textContent = "Copy";

  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(url.href);
      copyButton.textContent = "Copied!";

      setTimeout(() => {
        copyButton.textContent = "Copy";
      }, 1500);

    } catch {
      alert("লিংক Copy করা যায়নি।");
    }
  });

  const editButton = document.createElement("button");
  editButton.className = "ghost";
  editButton.type = "button";
  editButton.textContent = "Edit Destination";

  editButton.addEventListener("click", async () => {
    const newDestination = prompt(
      "নতুন Destination URL লিখুন:",
      item.destination || ""
    );

    if (newDestination === null) return;

    const destinationValue = newDestination.trim();

    if (!destinationValue) {
      alert("Destination URL খালি রাখা যাবে না।");
      return;
    }

    try {
      const parsed = new URL(destinationValue);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("শুধু HTTP অথবা HTTPS URL গ্রহণযোগ্য।");
      }

      editButton.disabled = true;

      await apiRequest(
        `/api/user/links/${encodeURIComponent(item.code)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            destination: parsed.href
          })
        }
      );

      alert("Destination সফলভাবে পরিবর্তন হয়েছে।");
      await loadLinks();

    } catch (error) {
      alert(error.message || "লিংক পরিবর্তন করা যায়নি।");

    } finally {
      editButton.disabled = false;
    }
  });

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete";
  deleteButton.type = "button";
  deleteButton.textContent = "Delete";

  deleteButton.addEventListener("click", async () => {
    if (!confirm("আপনি কি এই লিংকটি Delete করতে চান?")) {
      return;
    }

    deleteButton.disabled = true;

    try {
      await apiRequest(
        `/api/user/links/${encodeURIComponent(item.code)}`,
        { method: "DELETE" }
      );

      await loadLinks();

    } catch (error) {
      alert(error.message);
      deleteButton.disabled = false;
    }
  });

  actions.append(copyButton, editButton, deleteButton);
  row.append(info, actions);

  return row;
}

async function loadLinks() {
  linksList.textContent = "লিংক লোড হচ্ছে...";

  try {
    const result = await apiRequest("/api/user/links");
    const links = Array.isArray(result)
      ? result
      : result.links || [];

    updateStatistics(links);

    linksList.replaceChildren();

    if (!links.length) {
      linksList.textContent = "এখনো কোনো লিংক তৈরি করেননি।";
      return;
    }

    links.forEach(item => {
      linksList.appendChild(createLinkElement(item));
    });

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
      throw new Error("Supabase configuration পাওয়া যায়নি।");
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

    document.getElementById("userEmail").textContent =
      currentSession.user.email || "";

    await loadLinks();

  } catch (error) {
    showMessage(error.message, true);
    showTextMessage(error.message, true);
  }
}

// LOGOUT

document.getElementById("logoutButton")
  .addEventListener("click", async () => {
    if (!supabaseClient) return;

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    window.location.href = "/login";
  });

// REFRESH

document.getElementById("refreshButton")
  .addEventListener("click", loadLinks);

// IMAGE PREVIEW

document.getElementById("image")
  .addEventListener("change", event => {
    const file = event.target.files[0];

    const previewBox =
      document.getElementById("previewBox");

    const previewImage =
      document.getElementById("previewImage");

    if (!file) {
      previewImage.removeAttribute("src");
      previewBox.style.display = "none";
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      alert("শুধু JPG, PNG অথবা WebP ছবি নির্বাচন করুন।");
      event.target.value = "";
      previewBox.style.display = "none";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।");
      event.target.value = "";
      previewBox.style.display = "none";
      return;
    }

    previewImage.src = URL.createObjectURL(file);
    previewBox.style.display = "block";
  });

// IMAGE TO LINK

createForm.addEventListener("submit", async event => {
  event.preventDefault();

  const image = document.getElementById("image").files[0];
  const title = document.getElementById("title").value.trim();
  const description =
    document.getElementById("description").value.trim();
  const destination =
    document.getElementById("destination").value.trim();

  if (!image) {
    showMessage("একটি ছবি নির্বাচন করুন।", true);
    return;
  }

  createButton.disabled = true;
  createButton.textContent = "Creating...";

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

    createForm.reset();

    document.getElementById("previewImage")
      .removeAttribute("src");

    document.getElementById("previewBox").style.display = "none";

    await loadLinks();

    showMessage(
      result.link || result.url
        ? `লিংক তৈরি হয়েছে: ${result.link || result.url}`
        : "আপনার Image Link তৈরি হয়েছে!"
    );

  } catch (error) {
    showMessage(error.message, true);

  } finally {
    createButton.disabled = false;
    createButton.textContent = "Create Image Link";
  }
});

// URL ONLY SHORT LINK

textCreateForm.addEventListener("submit", async event => {
  event.preventDefault();

  const title =
    document.getElementById("textTitle").value.trim();

  const description =
    document.getElementById("textDescription").value.trim();

  const destination =
    document.getElementById("textDestination").value.trim();

  textCreateButton.disabled = true;
  textCreateButton.textContent = "Creating...";

  try {
    const parsed = new URL(destination);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("শুধু HTTP অথবা HTTPS URL গ্রহণযোগ্য।");
    }

    const result = await apiRequest(
      "/api/user/links/short",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          title,
          description,
          destination: parsed.href
        })
      }
    );

    textCreateForm.reset();

    await loadLinks();

    showTextMessage(
      result.link
        ? `Short Link তৈরি হয়েছে: ${result.link}`
        : "আপনার Short Link তৈরি হয়েছে!"
    );

  } catch (error) {
    showTextMessage(error.message, true);

  } finally {
    textCreateButton.disabled = false;
    textCreateButton.textContent = "Create Short Link";
  }
});

// LANGUAGE BUTTON

document.getElementById("languageButton")
  .addEventListener("click", () => {
    alert("বাংলা ও English ভাষা পরিবর্তনের সুবিধা পরবর্তী ধাপে যুক্ত হবে।");
  });

// START

initializeDashboard();
