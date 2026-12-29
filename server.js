
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const multer = require("multer");
const helmet = require("helmet");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "links.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, "[]");
}

const ADMIN_PASSWORD =
  process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";

const SESSION_SECRET =
  process.env.SESSION_SECRET || "change-this-session-secret-before-deploying";

const PUBLIC_BASE_URL =
  (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");

app.set("trust proxy", 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: "1mb" }));

app.use(session({
  store: new SQLiteStore({
    db: "sessions.sqlite",
    dir: DATA_DIR
  }),
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use("/uploads", express.static(UPLOAD_DIR));

app.use(express.static(path.join(ROOT, "public"), {
  index: false
}));

// Read links
function readLinks() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return [];
  }
}

// Save links
function writeLinks(items) {
  fs.writeFileSync(DB_FILE, JSON.stringify(items, null, 2));
}

// HTML escape
function esc(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  }[c]));
}

// Generate random short code
function slug() {
  return crypto.randomBytes(4).toString("hex");
}

// Absolute URL
function absoluteUrl(req, p) {
  return PUBLIC_BASE_URL
    ? `${PUBLIC_BASE_URL}${p}`
    : `${req.protocol}://${req.get("host")}${p}`;
}

// Admin login check
function loggedIn(req, res, next) {
  if (req.session && req.session.admin) {
    return next();
  }

  res.redirect("/admin/login");
}

// Upload storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },

  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();

    cb(
      null,
      `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`
    );
  }
});

// Upload configuration
const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("শুধু JPG, PNG, WEBP বা GIF ছবি আপলোড করা যাবে।"));
    }
  }
});

// ======================================
// FACEBOOK PREVIEW IMAGE
// Only original photo will be displayed
// No title or description panel
// ======================================

async function createPreviewJpeg(item) {
  const filename = path.basename(item.image);
  const imagePath = path.join(UPLOAD_DIR, filename);

  if (!fs.existsSync(imagePath)) {
    throw new Error("মূল ছবিটি পাওয়া যায়নি।");
  }

  const preview = await sharp(imagePath)
    .rotate()
    .resize(1200, 630, {
      fit: "contain",
      background: {
        r: 255,
        g: 255,
        b: 255,
        alpha: 1
      }
    })
    .jpeg({ quality: 90 })
    .toBuffer();

  return preview;
}

// Health check
app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    app: "MAJ World Image Link Shortener",
    version: "2.0.0"
  });
});

// Home page
app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "home.html"));
});

// Admin login page
app.get("/admin/login", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "login.html"));
});

// Admin login
app.post("/admin/login", (req, res) => {
  if (req.body.password === ADMIN_PASSWORD) {
    req.session.admin = true;
    return res.redirect("/admin");
  }

  res.status(401).send(`
    <meta charset="utf-8">
    <p>পাসওয়ার্ড সঠিক নয়।
    <a href="/admin/login">আবার চেষ্টা করুন</a></p>
  `);
});

// Admin logout
app.post("/admin/logout", loggedIn, (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

// Admin panel
app.get("/admin", loggedIn, (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "admin.html"));
});

// Get all links
app.get("/api/admin/links", loggedIn, (_req, res) => {
  const items = readLinks().sort(
    (a, b) => b.createdAt - a.createdAt
  );

  res.json(items);
});

// Create new image link
app.post(
  "/api/admin/links",
  loggedIn,
  upload.single("image"),
  (req, res) => {
    const { title, description, destination } = req.body;

    if (!req.file) {
      return res.status(400).json({
        error: "একটি ছবি নির্বাচন করুন।"
      });
    }

    let parsed;

    try {
      parsed = new URL(destination);
    } catch {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        error: "সঠিক Destination URL দিন।"
      });
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        error: "শুধু http/https লিংক গ্রহণযোগ্য।"
      });
    }

    const items = readLinks();
    let code = slug();

    while (items.some(x => x.code === code)) {
      code = slug();
    }

    const item = {
      code,
      title: (title || "MAJ World Link").slice(0, 120),
      description: (description || "Open this link").slice(0, 300),
      destination: parsed.href,
      image: `/uploads/${req.file.filename}`,
      clicks: 0,
      createdAt: Date.now()
    };

    items.push(item);
    writeLinks(items);

    res.json({
      ok: true,
      link: absoluteUrl(req, `/${code}`),
      item
    });
  }
);

// ======================================
// FACEBOOK PREVIEW IMAGE ENDPOINT
// ======================================

app.get("/preview/:code.jpg", async (req, res) => {
  try {
    const items = readLinks();
    const item = items.find(x => x.code === req.params.code);

    if (!item) {
      return res.status(404).send("Preview not found");
    }

    const jpeg = await createPreviewJpeg(item);

    res.set({
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600",
      "Content-Length": jpeg.length
    });

    res.send(jpeg);

  } catch (err) {
    console.error("Preview generation error:", err);

    res.status(500).send("Preview image could not be generated.");
  }
});

// Delete link
app.delete("/api/admin/links/:code", loggedIn, (req, res) => {
  const items = readLinks();
  const item = items.find(x => x.code === req.params.code);

  if (!item) {
    return res.status(404).json({
      error: "লিংক পাওয়া যায়নি।"
    });
  }

  const filename = path.basename(item.image);
  const imagePath = path.join(UPLOAD_DIR, filename);

  if (fs.existsSync(imagePath)) {
    fs.unlinkSync(imagePath);
  }

  writeLinks(items.filter(x => x.code !== req.params.code));

  res.json({ ok: true });
});

// ======================================
// SHORT LINK ROUTE
// ======================================

app.get("/:code", (req, res, next) => {
  if ([
    "admin",
    "api",
    "uploads",
    "preview",
    "health",
    "favicon.ico"
  ].includes(req.params.code)) {
    return next();
  }

  const items = readLinks();
  const item = items.find(x => x.code === req.params.code);

  if (!item) {
    return res.status(404).sendFile(
      path.join(ROOT, "public", "404.html")
    );
  }

  const ua = req.get("user-agent") || "";

  const isCrawler =
    /facebookexternalhit|Facebot|Twitterbot|WhatsApp|TelegramBot|LinkedInBot|Slackbot|Discordbot|Googlebot/i.test(ua);

  const pageUrl = absoluteUrl(req, `/${item.code}`);

  const imageUrl = absoluteUrl(
    req,
    `/preview/${item.code}.jpg`
  );

  // Facebook and other crawler preview
  if (isCrawler) {
    return res.type("html").send(`<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">

<meta property="og:type" content="website">
<meta property="og:title" content="${esc(item.title)}">
<meta property="og:description" content="${esc(item.description)}">
<meta property="og:image" content="${esc(imageUrl)}">
<meta property="og:image:secure_url" content="${esc(imageUrl)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(item.title)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:site_name" content="majworld.onrender.com">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(item.title)}">
<meta name="twitter:description" content="${esc(item.description)}">
<meta name="twitter:image" content="${esc(imageUrl)}">

<title>${esc(item.title)}</title>
</head>

<body>
<h1>${esc(item.title)}</h1>
<p>${esc(item.description)}</p>
<img src="${esc(imageUrl)}" alt="${esc(item.title)}">
</body>
</html>`);
  }

  // Count clicks and redirect visitors
  item.clicks = (item.clicks || 0) + 1;
  writeLinks(items);

  res.redirect(302, item.destination);
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(400).json({
    error: err.message || "একটি সমস্যা হয়েছে।"
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `MAJ World Shortener running on port ${PORT}`
  );
});
