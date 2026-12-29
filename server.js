const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const multer = require("multer");
const helmet = require("helmet");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "links.json");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, "[]");

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";
const SESSION_SECRET = process.env.SESSION_SECRET || "change-this-session-secret-before-deploying";
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");

app.set("trust proxy", 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: "1mb" }));
app.use(session({
  store: new SQLiteStore({ db: "sessions.sqlite", dir: DATA_DIR }),
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use("/uploads", express.static(UPLOAD_DIR));
app.use(express.static(path.join(ROOT, "public"), { index: false }));

function readLinks() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); } catch { return []; }
}
function writeLinks(items) { fs.writeFileSync(DB_FILE, JSON.stringify(items, null, 2)); }
function esc(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function slug() { return crypto.randomBytes(4).toString("hex"); }
function absoluteUrl(req, p) {
  return PUBLIC_BASE_URL ? `${PUBLIC_BASE_URL}${p}` : `${req.protocol}://${req.get("host")}${p}`;
}
function loggedIn(req, res, next) {
  if (req.session && req.session.admin) return next();
  res.redirect("/admin/login");
}
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error("শুধু JPG, PNG, WEBP বা GIF ছবি আপলোড করা যাবে।"));
  }
});

app.get("/health", (_req, res) => res.json({ ok: true, app: "MAJ World Image Link Shortener" }));

app.get("/", (_req, res) => res.sendFile(path.join(ROOT, "public", "home.html")));

app.get("/admin/login", (_req, res) => res.sendFile(path.join(ROOT, "public", "login.html")));
app.post("/admin/login", (req, res) => {
  if (req.body.password === ADMIN_PASSWORD) {
    req.session.admin = true;
    return res.redirect("/admin");
  }
  res.status(401).send(`<meta charset="utf-8"><p>পাসওয়ার্ড সঠিক নয়। <a href="/admin/login">আবার চেষ্টা করুন</a></p>`);
});
app.post("/admin/logout", loggedIn, (req, res) => req.session.destroy(() => res.redirect("/")));

app.get("/admin", loggedIn, (_req, res) => res.sendFile(path.join(ROOT, "public", "admin.html")));

app.get("/api/admin/links", loggedIn, (_req, res) => {
  const items = readLinks().sort((a,b) => b.createdAt - a.createdAt);
  res.json(items);
});

app.post("/api/admin/links", loggedIn, upload.single("image"), (req, res) => {
  const { title, description, destination } = req.body;
  if (!req.file) return res.status(400).json({ error: "একটি ছবি নির্বাচন করুন।" });
  let parsed;
  try { parsed = new URL(destination); } catch { return res.status(400).json({ error: "সঠিক Destination URL দিন।" }); }
  if (!["http:", "https:"].includes(parsed.protocol)) return res.status(400).json({ error: "শুধু http/https লিংক গ্রহণযোগ্য।" });
  const items = readLinks();
  let code = slug();
  while (items.some(x => x.code === code)) code = slug();
  const item = {
    code, title: (title || "MAJ World Link").slice(0, 120),
    description: (description || "Open this link").slice(0, 300),
    destination: parsed.href,
    image: `/uploads/${req.file.filename}`,
    clicks: 0, createdAt: Date.now()
  };
  items.push(item);
  writeLinks(items);
  res.json({ ok: true, link: absoluteUrl(req, `/${code}`), item });
});

app.delete("/api/admin/links/:code", loggedIn, (req, res) => {
  const items = readLinks();
  const item = items.find(x => x.code === req.params.code);
  if (!item) return res.status(404).json({ error: "লিংক পাওয়া যায়নি।" });
  const filename = path.basename(item.image);
  const imagePath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(imagePath)) fs.unlinkSync(imagePath);
  writeLinks(items.filter(x => x.code !== req.params.code));
  res.json({ ok: true });
});

app.get("/:code", (req, res, next) => {
  if (["admin", "api", "uploads", "health", "favicon.ico"].includes(req.params.code)) return next();
  const items = readLinks();
  const item = items.find(x => x.code === req.params.code);
  if (!item) return res.status(404).sendFile(path.join(ROOT, "public", "404.html"));

  const ua = req.get("user-agent") || "";
  const isCrawler = /facebookexternalhit|Facebot|Twitterbot|WhatsApp|TelegramBot|LinkedInBot|Slackbot|Discordbot|Googlebot/i.test(ua);
  const pageUrl = absoluteUrl(req, `/${item.code}`);
  const imageUrl = absoluteUrl(req, item.image);
  if (isCrawler) {
    return res.type("html").send(`<!doctype html><html><head><meta charset="utf-8">
      <meta property="og:type" content="website">
      <meta property="og:title" content="${esc(item.title)}">
      <meta property="og:description" content="${esc(item.description)}">
      <meta property="og:image" content="${esc(imageUrl)}">
      <meta property="og:image:secure_url" content="${esc(imageUrl)}">
      <meta property="og:image:type" content="image/jpeg">
      <meta property="og:url" content="${esc(pageUrl)}">
      <meta property="og:site_name" content="MAJ World">
      <meta name="twitter:card" content="summary_large_image">
      <title>${esc(item.title)}</title></head><body><h1>${esc(item.title)}</h1><p>${esc(item.description)}</p></body></html>`);
  }
  item.clicks = (item.clicks || 0) + 1;
  writeLinks(items);
  res.redirect(302, item.destination);
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || "একটি সমস্যা হয়েছে।" });
});

app.listen(PORT, "0.0.0.0", () => console.log(`MAJ World Shortener running on http://localhost:${PORT}`));
