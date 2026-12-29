
let supabaseClient;
let currentSession = null;

const linksList = document.getElementById("linksList");
const createForm = document.getElementById("createForm");
const createButton = document.getElementById("createButton");
const createNotice = document.getElementById("createNotice");

function showMessage(message, isError = false) {
  createNotice.textContent = message;
  createNotice.style.color = isError ? "#dc2626" : "#15803d";
}

function escapeText(value) {
  return String(value ?? "");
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
    throw new Error(result.error || result.message || "Request ব্যর্থ হয়েছে।");
  }

  return result;
}

async function loadLinks() {
  linksList.textContent = "লিংক লোড হচ্ছে...";

  try {
    const result = await apiRequest("/api/user/links");
    const links = Array.isArray(result) ? result : result.links || [];

    linksList.replaceChildren();

    if (!links.length) {
      linksList.textContent = "এখনো কোনো লিংক তৈরি করেননি।";
      return;
    }

    links.forEach((item) => {
      const row = document.createElement("div");
      row.className = "linkrow";

      const info = document.createElement("div");
      info.className = "linkinfo";

      const title = document.createElement("strong");
      title.textContent = escapeText(item.title || "Untitled");

      const url = document.createElement("a");
      url.href = `${window.location.origin}/${encodeURIComponent(item.code)}`;
      url.target = "_blank";
      url.rel = "noopener noreferrer";
      url.textContent = url.href;

      const clicks = document.createElement("p");
      clicks.textContent = `Clicks: ${Number(item.clicks || 0)}`;

      info.append(title, url, clicks);

      const actions = document.createElement("div");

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

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete";
      deleteButton.type = "button";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        if (!confirm("আপনি কি এই লিংকটি Delete করতে চান?")) return;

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

      actions.append(copyButton, deleteButton);
      row.append(info, actions);
      linksList.appendChild(row);
    });

  } catch (error) {
    linksList.textContent = error.message;
  }
}

async function initializeDashboard() {
  try {
    const response = await fetch("/api/config");
    const config = await response.json();

    if (!response.ok || !config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error("Supabase configuration পাওয়া যায়নি।");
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

    await loadLinks();

  } catch (error) {
    showMessage(error.message, true);
  }
}

document.getElementById("logoutButton").addEventListener("click", async () => {
  if (!supabaseClient) return;

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    alert(error.message);
    return;
  }

  window.location.href = "/login";
});

document.getElementById("refreshButton").addEventListener("click", loadLinks);

document.getElementById("image").addEventListener("change", (event) => {
  const file = event.target.files[0];
  const previewBox = document.getElementById("previewBox");
  const previewImage = document.getElementById("previewImage");

  if (!file) {
    previewImage.removeAttribute("src");
    previewBox.style.display = "none";
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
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

createForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const image = document.getElementById("image").files[0];
  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const destination = document.getElementById("destination").value.trim();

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

    showMessage("আপনার Smart Link তৈরি হয়েছে!");
    createForm.reset();

    document.getElementById("previewImage").removeAttribute("src");
    document.getElementById("previewBox").style.display = "none";

    await loadLinks();

    if (result.url) {
      showMessage(`লিংক তৈরি হয়েছে: ${result.url}`);
    }

  } catch (error) {
    showMessage(error.message, true);
  } finally {
    createButton.disabled = false;
    createButton.textContent = "Create Smart Link";
  }
});

initializeDashboard();
