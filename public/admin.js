
const form = document.getElementById("createForm");
const notice = document.getElementById("notice");
const linksBox = document.getElementById("links");

const previewBox = document.getElementById("previewBox");
const previewImage = document.getElementById("previewImage");
const previewTitle = document.getElementById("previewTitle");
const previewDescription = document.getElementById("previewDescription");

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

async function loadLinks() {
  const r = await fetch("/api/admin/links");

  if (!r.ok) {
    linksBox.textContent = "লিংক লোড করা যায়নি।";
    return;
  }

  const data = await r.json();

  if (!data.length) {
    linksBox.innerHTML =
      '<p class="muted">এখনো কোনো লিংক তৈরি হয়নি।</p>';
    return;
  }

  linksBox.innerHTML = data.map(x => `
    <article class="linkrow">
      <img src="${esc(x.image)}" alt="">

      <div class="linkinfo">
        <b>${esc(x.title)}</b>
        <small>${esc(x.code)} · ${x.clicks || 0} clicks</small>

        <a target="_blank" rel="noopener"
          href="/${encodeURIComponent(x.code)}">
          ${esc(location.origin)}/${esc(x.code)}
        </a>

        <small>Destination: ${esc(x.destination)}</small>

        <a target="_blank" rel="noopener"
          href="/preview/${encodeURIComponent(x.code)}.jpg">
          Preview Image দেখুন
        </a>
      </div>

      <button class="delete" data-code="${esc(x.code)}">
        Delete
      </button>
    </article>
  `).join("");
}

form.addEventListener("submit", async e => {
  e.preventDefault();

  notice.textContent = "তৈরি হচ্ছে...";
  previewBox.hidden = true;

  try {
    const r = await fetch("/api/admin/links", {
      method: "POST",
      body: new FormData(form)
    });

    const d = await r.json();

    if (!r.ok) {
      notice.textContent = d.error || "সমস্যা হয়েছে";
      return;
    }

    notice.innerHTML = `
      তৈরি হয়েছে:
      <a href="${esc(d.link)}" target="_blank">
        ${esc(d.link)}
      </a>
      <button type="button" id="copy">Copy</button>
      <p>Facebook-এ এই লিংক পোস্ট করো।</p>
    `;

    document.getElementById("copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(d.link);
        notice.querySelector("#copy").textContent = "Copied!";
      } catch {
        notice.querySelector("#copy").textContent = "Copy হয়নি";
      }
    };

    previewTitle.textContent = d.item.title;
    previewDescription.textContent = d.item.description;

    previewImage.src =
      `/preview/${encodeURIComponent(d.item.code)}.jpg?t=${Date.now()}`;

    previewImage.onload = () => {
      previewBox.hidden = false;
    };

    previewImage.onerror = () => {
      notice.textContent += " Preview তৈরি হয়নি। পরে আবার পরীক্ষা করো।";
    };

    form.reset();
    loadLinks();

  } catch (error) {
    notice.textContent = "সার্ভারের সঙ্গে সংযোগ করা যায়নি।";
  }
});

linksBox.addEventListener("click", async e => {
  if (e.target.matches(".delete")) {
    if (!confirm("এই লিংকটি মুছে ফেলবে?")) return;

    const code = e.target.dataset.code;

    const r = await fetch(
      "/api/admin/links/" + encodeURIComponent(code),
      { method: "DELETE" }
    );

    if (r.ok) {
      loadLinks();
    } else {
      alert("লিংক মুছতে সমস্যা হয়েছে।");
    }
  }
});

document.getElementById("refresh").onclick = loadLinks;

loadLinks();
