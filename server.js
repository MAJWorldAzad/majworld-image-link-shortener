
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const multer = require("multer");
const helmet = require("helmet");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const { createClient } = require("@supabase/supabase-js");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const DATA_DIR =
  process.env.DATA_DIR || path.join(ROOT, "data");

fs.mkdirSync(DATA_DIR, { recursive: true });

// ======================================
// SUPABASE CONFIGURATION
// ======================================

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY;

const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY;

const SUPABASE_BUCKET =
  process.env.SUPABASE_BUCKET || "majworld-images";

if (
  !SUPABASE_URL ||
  !SUPABASE_SERVICE_ROLE_KEY ||
  !SUPABASE_ANON_KEY
) {
  throw new Error(
    "Supabase URL, Service Role Key and Anon Key are required."
  );
}

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);
// Public Auth client factory
function createAuthClient() {
  return createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  );
}
// ======================================
// APP CONFIGURATION
// ======================================

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!ADMIN_PASSWORD || !SESSION_SECRET) {
  throw new Error(
    "ADMIN_PASSWORD and SESSION_SECRET must be configured."
  );
}

const PUBLIC_BASE_URL =
  (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");

app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: false
}));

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

app.use(express.static(path.join(ROOT, "public"), {
  index: false
}));

// ======================================
// HELPER FUNCTIONS
// ======================================

function esc(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function slug() {
  return crypto.randomBytes(4).toString("hex");
}

function absoluteUrl(req, p) {
  return PUBLIC_BASE_URL
    ? `${PUBLIC_BASE_URL}${p}`
    : `${req.protocol}://${req.get("host")}${p}`;
}

function loggedIn(req, res, next) {
  if (req.session && req.session.admin) {
    return next();
  }

  res.redirect("/admin/login");
}

function publicImageUrl(imagePath) {
  if (!imagePath) {
    return "";
  }

  const { data } = supabase.storage
    .from(SUPABASE_BUCKET)
    .getPublicUrl(imagePath);

  return data.publicUrl;
}

function formatItem(row) {
  return {
    code: row.code,
    title: row.title,
    description: row.description || "",
    destination: row.destination,
    image: publicImageUrl(row.image_path),
    imagePath: row.image_path,
   clicks: Number(row.clicks || 0),
createdAt: Number(row.created_at || 0),
isDisabled: Boolean(row.is_disabled)
  };
}

async function getLink(code) {
  const { data, error } = await supabase
    .from("links")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (error) throw error;

  return data ? formatItem(data) : null;
}

// ======================================
// USER AUTHENTICATION MIDDLEWARE
// ======================================

async function requireUser(req, res, next) {
  try {
    const authHeader = req.get("authorization") || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "প্রথমে Login করুন।"
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        error: "Authentication token পাওয়া যায়নি।"
      });
    }

    const {
      data,
      error
    } = await supabase.auth.getUser(token);

    if (error || !data || !data.user) {
      return res.status(401).json({
        error: "Login session সঠিক নয়। আবার Login করুন।"
      });
    }

    const user = data.user;

    // Only verified email accounts can use user APIs.
    if (!user.email_confirmed_at) {
      return res.status(403).json({
        error: "প্রথমে ইমেইল Verify করুন।"
      });
    }

    req.user = {
      id: user.id,
      email: user.email
    };

    next();

  } catch (err) {
    console.error("User authentication error:", err);

    res.status(401).json({
      error: "User authentication করা যায়নি।"
    });
  }
}

// ======================================
// IMAGE UPLOAD CONFIGURATION
// ======================================

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error(
      "শুধু JPG, PNG, WEBP বা GIF ছবি আপলোড করা যাবে।"
    ));
  }
});
// ======================================
// CREATE TEXT LINK HELPER
// ======================================

async function createTextLink(req, ownerId = null) {
  const { title, description, destination } = req.body;

  let parsed;

  try {
    parsed = new URL(String(destination || "").trim());
  } catch {
    const error = new Error("সঠিক Destination URL দিন।");
    error.status = 400;
    throw error;
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    const error = new Error("শুধু HTTP/HTTPS লিংক গ্রহণযোগ্য।");
    error.status = 400;
    throw error;
  }

  let code = slug();
  let unique = false;

  for (let i = 0; i < 10; i++) {
    const { data, error } = await supabase
      .from("links")
      .select("code")
      .eq("code", code)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      unique = true;
      break;
    }

    code = slug();
  }

  if (!unique) {
    throw new Error("Unique link code তৈরি করা যায়নি।");
  }

  const itemData = {
    code,
    title: (title || "MAJ World Link").slice(0, 120),
    description: (description || "Short Link").slice(0, 300),
    destination: parsed.href,
    image_path: null,
    clicks: 0,
    created_at: Date.now(),
    user_id: ownerId
  };

  const { data, error } = await supabase
    .from("links")
    .insert(itemData)
    .select("*")
    .single();

  if (error) throw error;

  return formatItem(data);
}
// ======================================
// CREATE IMAGE LINK HELPER
// ======================================

async function createImageLink(req, ownerId = null) {
  const {
    title,
    description,
    destination
  } = req.body;

  if (!req.file) {
    const error = new Error("একটি ছবি নির্বাচন করুন।");
    error.status = 400;
    throw error;
  }

  let parsed;

  try {
    parsed = new URL(destination);
  } catch {
    const error = new Error("সঠিক Destination URL দিন।");
    error.status = 400;
    throw error;
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    const error = new Error(
      "শুধু http/https লিংক গ্রহণযোগ্য।"
    );
    error.status = 400;
    throw error;
  }

  const webpBuffer = await sharp(req.file.buffer)
    .rotate()
    .webp({ quality: 88 })
    .toBuffer();

  let code = slug();
  let unique = false;

  for (let i = 0; i < 10; i++) {
    const { data, error } = await supabase
      .from("links")
      .select("code")
      .eq("code", code)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      unique = true;
      break;
    }

    code = slug();
  }

  if (!unique) {
    throw new Error("Unique link code তৈরি করা যায়নি।");
  }

  const uploadedPath = `${code}.webp`;

  const { error: uploadError } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(uploadedPath, webpBuffer, {
      contentType: "image/webp",
      upsert: false
    });

  if (uploadError) throw uploadError;

  try {
    const itemData = {
      code,
      title: (title || "MAJ World Link").slice(0, 120),
      description: (description || "Open this link").slice(0, 300),
      destination: parsed.href,
      image_path: uploadedPath,
      clicks: 0,
      created_at: Date.now(),
      user_id: ownerId
    };

    const { data, error } = await supabase
      .from("links")
      .insert(itemData)
      .select("*")
      .single();

    if (error) throw error;

    return formatItem(data);

  } catch (err) {
    await supabase.storage
      .from(SUPABASE_BUCKET)
      .remove([uploadedPath]);

    throw err;
  }
}

// ======================================
// FACEBOOK PREVIEW IMAGE
// ======================================

async function createPreviewJpeg(item) {
  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .download(item.imagePath);

  if (error || !data) {
    throw new Error("Supabase থেকে ছবিটি পাওয়া যায়নি।");
  }

  const imageBuffer = Buffer.from(
    await data.arrayBuffer()
  );

  return sharp(imageBuffer)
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
}
// ======================================
// USER LOGIN & PASSWORD RESET API
// ======================================

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function findEmailByUsername(username) {
  const target = String(username || "").trim().toLowerCase();

  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000
    });

    if (error) throw error;

    const users = data.users || [];

    const found = users.find(user =>
      String(user.user_metadata?.username || "").toLowerCase() === target
    );

    if (found) return found.email;
    if (users.length < 1000) break;
  }

  return null;
}

// LOGIN: Username অথবা Email
app.post("/api/auth/login", async (req, res) => {
  try {
    const identifier = String(req.body.identifier || "").trim();
    const password = String(req.body.password || "");

    if (!identifier || !password) {
      return res.status(400).json({
        error: "Username/Email এবং Password দিন।"
      });
    }

    let email = identifier;

    if (!looksLikeEmail(identifier)) {
      email = await findEmailByUsername(identifier);

      if (!email) {
        return res.status(401).json({
          error: "Login তথ্য সঠিক নয়।"
        });
      }
    }

    const authClient = createAuthClient();

    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password
    });

    if (error || !data.user) {
      return res.status(401).json({
        error: "Login তথ্য সঠিক নয়।"
      });
    }

    if (!data.user.email_confirmed_at) {
      await authClient.auth.signOut();

      return res.status(403).json({
        error: "আগে Email Verification সম্পন্ন করুন।"
      });
    }

    return res.json({
      ok: true,
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      error: "Login করতে সমস্যা হয়েছে।"
    });
  }
});

// FORGOT PASSWORD: Username অথবা Email
app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    const identifier = String(req.body.identifier || "").trim();

    if (!identifier) {
      return res.status(400).json({
        error: "Username অথবা Email দিন।"
      });
    }

    let email = identifier;

    if (!looksLikeEmail(identifier)) {
      email = await findEmailByUsername(identifier);
    }

    if (email && looksLikeEmail(email)) {
      const authClient = createAuthClient();

      const { error } = await authClient.auth.resetPasswordForEmail(
        email,
        {
          redirectTo: absoluteUrl(req, "/reset-password")
        }
      );

      if (error) {
        console.error("Password reset error:", error.message);
      }
    }

    return res.json({
      ok: true,
      message: "অ্যাকাউন্ট থাকলে Password Reset Link ইমেইলে পাঠানো হয়েছে।"
    });

  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      error: "অনুরোধটি সম্পন্ন করা যায়নি।"
    });
  }
});

// PASSWORD RESET PAGE
app.get("/reset-password", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "reset-password.html"));
});

// ======================================
// END USER LOGIN & PASSWORD RESET API
// ======================================
// ======================================
// PUBLIC AUTH CONFIG
// ======================================

app.get("/api/config", (_req, res) => {
  res.json({
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY
  });
});

// ======================================
// HEALTH CHECK
// ======================================

app.get("/health", async (_req, res) => {
  try {
    const { error } = await supabase
      .from("links")
      .select("code")
      .limit(1);

    if (error) throw error;

    res.json({
      ok: true,
      app: "MAJ World Image Link Shortener",
      version: "4.0.0",
      storage: "Supabase connected",
      authentication: "Supabase Auth enabled"
    });

  } catch (err) {
    console.error("Health check error:", err);

    res.status(503).json({
      ok: false,
      app: "MAJ World Image Link Shortener",
      storage: "Supabase connection failed"
    });
  }
});

// ======================================
// HOME AND USER PAGES
// ======================================

app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "home.html"));
});

app.get("/register", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "register.html"));
});

app.get("/login", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "user-login.html"));
});

app.get("/dashboard", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "dashboard.html"));
});

// ======================================
// ADMIN LOGIN
// ======================================

app.get("/admin/login", (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "login.html"));
});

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

app.post("/admin/logout", loggedIn, (req, res) => {
  req.session.destroy(() => res.redirect("/"));
});

// ======================================
// ADMIN PANEL
// ======================================

app.get("/admin", loggedIn, (_req, res) => {
  res.sendFile(path.join(ROOT, "public", "admin.html"));
});

// ======================================
// ADMIN: GET ALL LINKS
// ======================================

// ======================================
// PUBLIC: HOMEPAGE STATISTICS
// ======================================

app.get("/api/public/stats", async (_req, res) => {
  try {
    // Count all registered users
    let totalUsers = 0;
    let page = 1;

    while (true) {
      const { data, error } = await supabase.auth.admin.listUsers({
        page,
        perPage: 1000
      });

      if (error) throw error;

      const batch = data.users || [];
      totalUsers += batch.length;

      if (batch.length < 1000) break;
      page++;
    }

    // Count all links and calculate total clicks
    let totalLinks = 0;
    let totalClicks = 0;
    let offset = 0;
    const batchSize = 1000;

    while (true) {
      const { data, error } = await supabase
        .from("links")
        .select("clicks")
        .range(offset, offset + batchSize - 1);

      if (error) throw error;

      const rows = data || [];

      totalLinks += rows.length;

      for (const row of rows) {
        totalClicks += Number(row.clicks || 0);
      }

      if (rows.length < batchSize) break;
      offset += batchSize;
    }

    res.set("Cache-Control", "public, max-age=60");

    res.json({
      users: totalUsers,
      links: totalLinks,
      clicks: totalClicks
    });

  } catch (error) {
    console.error("Public statistics error:", error);

    res.status(500).json({
      error: "Statistics load failed"
    });
  }
});

app.get("/api/admin/links", loggedIn, async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from("links")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json((data || []).map(formatItem));

  } catch (err) {
    console.error("Admin load links error:", err);

    res.status(500).json({
      error: "লিংক লোড করা যায়নি।"
    });
  }
});

// ======================================
// ADMIN: CREATE LINK
// ======================================

app.post(
  "/api/admin/links",
  loggedIn,
  upload.single("image"),
  async (req, res) => {
    try {
      const item = await createImageLink(req, null);

      res.json({
        ok: true,
        link: absoluteUrl(req, `/${item.code}`),
        item
      });

    } catch (err) {
      console.error("Admin create link error:", err);

      res.status(err.status || 500).json({
        error: err.message || "লিংক তৈরি করা যায়নি।"
      });
    }
  }
);


// ======================================
// USER: CREATE TEXT SHORT LINK
// ======================================

app.post(
  "/api/user/links/short",
  requireUser,
  async (req, res) => {
    try {
      const item = await createTextLink(req, req.user.id);

      res.json({
        ok: true,
        link: absoluteUrl(req, `/${item.code}`),
        item
      });

    } catch (err) {
      console.error("User create short link error:", err);

      res.status(err.status || 500).json({
        error: err.message || "Short Link তৈরি করা যায়নি।"
      });
    }
  }
);
// ======================================
// USER: CREATE IMAGE LINK
// ======================================

app.post(
  "/api/user/links",
  requireUser,
  upload.single("image"),
  async (req, res) => {
    try {
      const item = await createImageLink(
        req,
        req.user.id
      );

      res.json({
        ok: true,
        link: absoluteUrl(req, `/${item.code}`),
        item
      });

    } catch (err) {
      console.error("User create image link error:", err);

      res.status(err.status || 500).json({
        error: err.message || "Image Link তৈরি করা যায়নি।"
      });
    }
  }
);
 // ======================================
// USER: GET OWN LINKS
// ======================================

app.get(
  "/api/user/links",
  requireUser,
  async (req, res) => {
    try {
      const { data, error } = await supabase
        .from("links")
        .select("*")
        .eq("user_id", req.user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const items = (data || []).map(formatItem);

      const { data: visitorCounts, error: visitorError } =
        await supabase.rpc("get_user_link_unique_counts", {
          p_user_id: req.user.id
        });

      if (visitorError) throw visitorError;

      const visitorMap = new Map(
        (visitorCounts || []).map(row => [
          row.code,
          Number(row.unique_visitors || 0)
        ])
      );

      res.json(
        items.map(item => ({
          ...item,
          uniqueVisitors: visitorMap.get(item.code) || 0
        }))
      );

    } catch (err) {
      console.error("User load links error:", err);

      res.status(500).json({
        error: "তোমার লিংক লোড করা যায়নি।"
      });
    }
  }
);
// ======================================
// USER: INDIVIDUAL LINK ANALYTICS API
// ======================================

app.get(
  "/api/user/links/:code/analytics",
  requireUser,
  async (req, res) => {
    try {
      const code = req.params.code;

      // প্রথমে নিশ্চিত হবে লিংকটি এই ইউজারের
      // এবং এটি URL-only Link Shortener-এর লিংক।
      const { data: link, error: linkError } = await supabase
        .from("links")
        .select("code,title,destination,clicks,created_at")
        .eq("code", code)
        .eq("user_id", req.user.id)
        .is("image_path", null)
        .maybeSingle();

      if (linkError) throw linkError;

      if (!link) {
        return res.status(404).json({
          error: "লিংকটি পাওয়া যায়নি।"
        });
      }

      // সব Human Click Event লোড করা
      const humanEvents = [];
      let humanStart = 0;

      while (true) {
        const { data, error } = await supabase
          .from("link_click_events")
          .select(
            "visitor_hash,clicked_at,device_type,browser,operating_system,accept_language,referrer,country_code,region,city"
          )
          .eq("code", code)
          .order("clicked_at", { ascending: false })
          .range(humanStart, humanStart + 999);

        if (error) throw error;

        humanEvents.push(...(data || []));

        if (!data || data.length < 1000) break;

        humanStart += 1000;
      }

      // সব Bot Event লোড করা
      const botEvents = [];
      let botStart = 0;

      while (true) {
        const { data, error } = await supabase
          .from("link_bot_events")
          .select("bot_name,clicked_at,referrer,country_code")
          .eq("code", code)
          .order("clicked_at", { ascending: false })
          .range(botStart, botStart + 999);

        if (error) throw error;

        botEvents.push(...(data || []));

        if (!data || data.length < 1000) break;

        botStart += 1000;
      }

      // Breakdown তৈরি করার Helper
      function makeBreakdown(items, getValue) {
        const counts = {};

        for (const item of items) {
          const value = getValue(item) || "Unknown";
          counts[value] = (counts[value] || 0) + 1;
        }

        return Object.entries(counts)
          .map(([name, count]) => ({
            name,
            count
          }))
          .sort((a, b) => b.count - a.count);
      }

      // Unique এবং Returning Visitor গণনা
      const visitorCounts = new Map();

      for (const event of humanEvents) {
        if (!event.visitor_hash) continue;

        visitorCounts.set(
          event.visitor_hash,
          (visitorCounts.get(event.visitor_hash) || 0) + 1
        );
      }

      const uniqueVisitors = visitorCounts.size;

      const returningVisitors = [...visitorCounts.values()]
        .filter(count => count > 1).length;

      const newVisitors = uniqueVisitors - returningVisitors;

      // Daily Click Report
      const dailyCounts = {};

      for (const event of humanEvents) {
        if (!event.clicked_at) continue;

        const day = new Date(event.clicked_at)
          .toISOString()
          .slice(0, 10);

        dailyCounts[day] = (dailyCounts[day] || 0) + 1;
      }

      const daily = Object.entries(dailyCounts)
        .map(([date, clicks]) => ({
          date,
          clicks
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

      const humanClicks = Number(link.clicks || 0);
      const botClicks = botEvents.length;

      res.json({
        link: {
          code: link.code,
          title: link.title,
          destination: link.destination,
          createdAt: link.created_at
        },

        summary: {
          totalClicks: humanClicks + botClicks,
          humanClicks,
          botClicks,
          uniqueVisitors,
          newVisitors,
          returningVisitors
        },

        humanAnalytics: {
          daily,

          devices: makeBreakdown(
            humanEvents,
            item => item.device_type
          ),

          browsers: makeBreakdown(
            humanEvents,
            item => item.browser
          ),

          operatingSystems: makeBreakdown(
            humanEvents,
            item => item.operating_system
          ),

          languages: makeBreakdown(
            humanEvents,
            item => item.accept_language
          ),

          referrers: makeBreakdown(
            humanEvents,
            item => item.referrer
          ),

          countries: makeBreakdown(
            humanEvents,
            item => item.country_code
          ),

          regions: makeBreakdown(
            humanEvents,
            item => item.region
          ),

          cities: makeBreakdown(
            humanEvents,
            item => item.city
          )
        },

        botAnalytics: {
          total: botClicks,

          types: makeBreakdown(
            botEvents,
            item => item.bot_name
          ),

          referrers: makeBreakdown(
            botEvents,
            item => item.referrer
          )
        }
      });

    } catch (err) {
      console.error("Individual link analytics error:", err);

      res.status(500).json({
        error: "Analytics রিপোর্ট লোড করা যায়নি।"
      });
    }
  }
);
// ======================================
// USER: EDIT LINK DESTINATION
// ======================================


// ======================================
// USER: EDIT TEXT SHORT LINK DESTINATION
// ======================================

app.patch(
  "/api/user/links/:code",
  requireUser,
  async (req, res) => {
    try {
      const destination = String(
        req.body.destination || ""
      ).trim();

      let parsed;

      try {
        parsed = new URL(destination);
      } catch {
        return res.status(400).json({
          error: "সঠিক Destination URL দিন।"
        });
      }

      if (!["http:", "https:"].includes(parsed.protocol)) {
        return res.status(400).json({
          error: "শুধু HTTP/HTTPS লিংক গ্রহণযোগ্য।"
        });
      }

      const { data, error } = await supabase
        .from("links")
        .update({
          destination: parsed.href
        })
        .eq("code", req.params.code)
        .eq("user_id", req.user.id)
        .is("image_path", null)
        .select("*")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return res.status(404).json({
          error: "URL Short Link পাওয়া যায়নি।"
        });
      }

      res.json({
        ok: true,
        message: "Original URL সফলভাবে পরিবর্তন হয়েছে।",
        item: formatItem(data)
      });

    } catch (err) {
      console.error("User edit link error:", err);

      res.status(500).json({
        error: "Original URL পরিবর্তন করা যায়নি।"
      });
    }
  }
);

// ======================================
// USER: ENABLE / DISABLE TEXT SHORT LINK
// ======================================

app.patch(
  "/api/user/links/:code/status",
  requireUser,
  async (req, res) => {
    try {
      const isDisabled = req.body.isDisabled;

      if (typeof isDisabled !== "boolean") {
        return res.status(400).json({
          error: "সঠিক Link Status দিন।"
        });
      }

      const { data, error } = await supabase
        .from("links")
        .update({
          is_disabled: isDisabled
        })
        .eq("code", req.params.code)
        .eq("user_id", req.user.id)
        .is("image_path", null)
        .select("*")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return res.status(404).json({
          error: "URL Short Link পাওয়া যায়নি।"
        });
      }

      res.json({
        ok: true,
        item: formatItem(data)
      });

    } catch (err) {
      console.error("Link status error:", err);

      res.status(500).json({
        error: "লিংকের Status পরিবর্তন করা যায়নি।"
      });
    }
  }
);

// ======================================
// USER: DELETE OWN LINK
// ======================================

app.delete(
  "/api/user/links/:code",
  requireUser,
  async (req, res) => {
    try {
      // Ownership is checked in the database query.
      const { data: item, error: findError } = await supabase
        .from("links")
        .select("*")
        .eq("code", req.params.code)
        .eq("user_id", req.user.id)
        .maybeSingle();

      if (findError) throw findError;

      if (!item) {
        return res.status(404).json({
          error: "লিংক পাওয়া যায়নি অথবা এটি তোমার লিংক নয়।"
        });
      }

      const { error: deleteError } = await supabase
        .from("links")
        .delete()
        .eq("code", req.params.code)
        .eq("user_id", req.user.id);

      if (deleteError) throw deleteError;

      if (item.image_path) {
  const { error: storageError } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .remove([item.image_path]);

  if (storageError) {
    console.error("User storage delete error:", storageError);
  }
}

      res.json({ ok: true });

    } catch (err) {
      console.error("User delete link error:", err);

      res.status(500).json({
        error: "লিংক মুছতে সমস্যা হয়েছে।"
      });
    }
  }
);

// ======================================
// ADMIN: DELETE ANY LINK
// ======================================

app.delete(
  "/api/admin/links/:code",
  loggedIn,
  async (req, res) => {
    try {
      const item = await getLink(req.params.code);

      if (!item) {
        return res.status(404).json({
          error: "লিংক পাওয়া যায়নি।"
        });
      }

      const { error: deleteError } = await supabase
        .from("links")
        .delete()
        .eq("code", req.params.code);

      if (deleteError) throw deleteError;

      const { error: storageError } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .remove([item.imagePath]);

      if (storageError) {
        console.error("Admin storage delete error:", storageError);
      }

      res.json({ ok: true });

    } catch (err) {
      console.error("Admin delete link error:", err);

      res.status(500).json({
        error: "লিংক মুছতে সমস্যা হয়েছে।"
      });
    }
  }
);

// ======================================
// FACEBOOK PREVIEW IMAGE ENDPOINT
// ======================================

app.get("/preview/:code.jpg", async (req, res) => {
  try {
    const item = await getLink(req.params.code);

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

    res.status(500).send(
      "Preview image could not be generated."
    );
  }
});

// ======================================
// SHORT LINK ROUTE
// ======================================

// ======================================
// SHORT LINK ROUTE
// ======================================

app.get("/:code", async (req, res, next) => {
  if ([
    "admin",
    "api",
    "uploads",
    "preview",
    "health",
    "favicon.ico",
    "register",
    "login",
    "dashboard"
  ].includes(req.params.code)) {
    return next();
  }

  try {
    const item = await getLink(req.params.code);

    if (!item) {
      return res.status(404).sendFile(
        path.join(ROOT, "public", "404.html")
      );
    }

    if (item.isDisabled) {
      return res.status(410).send(
        "এই লিংকটি বর্তমানে বন্ধ রয়েছে।"
      );
    }

    // Request information
    const ua = req.get("user-agent") || "";
    const botName = detectBot(ua);

    const pageUrl = absoluteUrl(
      req,
      `/${item.code}`
    );

    const imageUrl = absoluteUrl(
      req,
      `/preview/${item.code}.jpg`
    );

    // ======================================
    // BOT TRAFFIC TRACKING
    // ======================================

    if (botName) {

      const { error: botError } = await supabase
        .from("link_bot_events")
        .insert({
          code: item.code,
          bot_name: botName,
          user_agent: ua,
          referrer: detectReferrer(req)
        });

      if (botError) {
        console.error("Bot tracking error:", botError);
      }

      // Social preview bots
      if (isPreviewBot(ua)) {

        const hasImage = Boolean(item.imagePath);

        const imageMeta = hasImage
          ? `
<meta property="og:image" content="${esc(imageUrl)}">
<meta property="og:image:secure_url" content="${esc(imageUrl)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(item.title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(imageUrl)}">
`
          : `
<meta name="twitter:card" content="summary">
`;

        return res.type("html").send(`<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">

<meta property="og:type" content="website">
<meta property="og:title" content="${esc(item.title)}">
<meta property="og:description" content="${esc(item.description)}">
${imageMeta}
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:site_name" content="MAJ World">

<title>${esc(item.title)}</title>
</head>
<body>
<h1>${esc(item.title)}</h1>
<p>${esc(item.description)}</p>
${hasImage ? `<img src="${esc(imageUrl)}" alt="${esc(item.title)}">` : ""}
</body>
</html>`);
      }

      // Other bots do not count as human clicks
      return res.redirect(302, item.destination);
    }

    // ======================================
    // HUMAN TRAFFIC TRACKING
    // ======================================

    const device = detectDevice(ua);
    const browser = detectBrowser(ua);
    const operatingSystem = detectOS(ua);
    const language = detectLanguage(
      req.get("accept-language") || ""
    );
    const referrer = detectReferrer(req);

    // Count human clicks
    const { error: clickError } = await supabase.rpc(
      "increment_link_click",
      { p_code: item.code }
    );

    if (clickError) {
      console.error("Click count error:", clickError);
    }

    // Get or create anonymous visitor ID
    const cookieName = "majworld_vid";
    const cookieHeader = req.get("cookie") || "";

    const visitorCookie = cookieHeader.match(
      /(?:^|;\s*)majworld_vid=([a-f0-9]{64})(?:;|$)/
    );

    let visitorId;

    if (visitorCookie) {
      visitorId = visitorCookie[1];
    } else {
      visitorId = crypto.randomBytes(32).toString("hex");

      const isSecure =
        req.secure ||
        req.get("x-forwarded-proto") === "https";

      res.append(
        "Set-Cookie",
        `${cookieName}=${visitorId}; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax${isSecure ? "; Secure" : ""}`
      );
    }

    // Hash visitor ID before storing
    const visitorHash = crypto
      .createHmac("sha256", SESSION_SECRET)
      .update(visitorId)
      .digest("hex");

    // Save human click analytics
    const { error: visitorError } = await supabase
      .from("link_click_events")
      .insert({
        code: item.code,
        visitor_hash: visitorHash,
        user_agent: ua,
        accept_language: language,
        device_type: device,
        browser: browser,
        operating_system: operatingSystem,
        referrer: referrer
      });

    if (visitorError) {
      console.error("Visitor tracking error:", visitorError);
    }

    // Redirect visitor
    res.redirect(302, item.destination);

  } catch (err) {
    console.error("Short link error:", err);

    res.status(500).send(
      "লিংক খুলতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।"
    );
  }
});
// ======================================
// ERROR HANDLER
// ======================================

app.use((err, _req, res, _next) => {
  console.error(err);

  res.status(err.status || 400).json({
    error: err.message || "একটি সমস্যা হয়েছে।"
  });
});

// ======================================
// START SERVER
// ======================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `MAJ World Shortener running on port ${PORT}`
  );
});
