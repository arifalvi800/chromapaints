"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { exec } = require("child_process");

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const ASSETS_DIR = path.join(ROOT_DIR, "assets");
const PRODUCTS_JSON_PATH = path.join(DATA_DIR, "products.json");
const PRODUCTS_JS_PATH = path.join(DATA_DIR, "products-data.js");
const ENQUIRIES_JSON_PATH = path.join(DATA_DIR, "enquiries.json");
const ADMIN_JSON_PATH = path.join(DATA_DIR, "admin.json");

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 MB (covers 6 MB image uploads in base64)
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB decoded image limit
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Parse CLI flags: --port 8081  or  --no-browser
const args = process.argv.slice(2);
let port = Number(process.env.PORT) || 8080;
let noBrowser = false;

for (let i = 0; i < args.length; i++) {
  if ((args[i] === "--port" || args[i] === "-p") && args[i + 1]) {
    const parsed = Number(args[i + 1]);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < 65536) {
      port = parsed;
    }
    i++;
  } else if (args[i] === "--no-browser") {
    noBrowser = true;
  }
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2"
};

const BLOCKED_EXACT = new Set([
  "data/admin.json",
  "data/enquiries.json",
  "server.js",
  "package.json",
  "package-lock.json"
]);

const BLOCKED_EXTS = new Set([".ps1", ".bat", ".cmd", ".sh", ".env"]);

// Ensure required folders exist
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

/* --------------------------------------------------------------------------
   File & JSON Helpers
   -------------------------------------------------------------------------- */
function writeUtf8Atomic(filePath, content) {
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, content, "utf8");
  fs.renameSync(tmpPath, filePath);
}

function readJsonFile(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf8").trim();
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function sha256Hex(input) {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

function newSalt() {
  return crypto.randomBytes(16).toString("hex");
}

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/* --------------------------------------------------------------------------
   Admin Auth (compatible with existing data/admin.json)
   -------------------------------------------------------------------------- */
function ensureAdminConfig() {
  if (!fs.existsSync(ADMIN_JSON_PATH)) {
    const salt = newSalt();
    const cfg = {
      salt,
      passwordHash: sha256Hex(`${salt}:chroma123`),
      updatedAt: new Date().toISOString()
    };
    writeUtf8Atomic(ADMIN_JSON_PATH, JSON.stringify(cfg, null, 2));
  }
}

function getAdminConfig() {
  ensureAdminConfig();
  return readJsonFile(ADMIN_JSON_PATH, null);
}

function verifyAdminPassword(plain) {
  if (typeof plain !== "string" || !plain) return false;
  const cfg = getAdminConfig();
  if (!cfg || !cfg.salt || !cfg.passwordHash) return false;
  const candidate = sha256Hex(`${cfg.salt}:${plain}`);
  return safeEqualHex(candidate, String(cfg.passwordHash));
}

function setAdminPassword(newPlain) {
  const salt = newSalt();
  const cfg = {
    salt,
    passwordHash: sha256Hex(`${salt}:${newPlain}`),
    updatedAt: new Date().toISOString()
  };
  writeUtf8Atomic(ADMIN_JSON_PATH, JSON.stringify(cfg, null, 2));
}

// In-memory Bearer session tokens: token -> expiry epoch ms
const sessions = new Map();

function createSessionToken() {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function extractBearerToken(req) {
  const header = req.headers["authorization"];
  if (!header || typeof header !== "string") return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function isAuthenticated(req) {
  const token = extractBearerToken(req);
  if (!token || !sessions.has(token)) return false;
  const expiresAt = sessions.get(token);
  if (Date.now() > expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function requireAuth(req, res) {
  if (!isAuthenticated(req)) {
    sendError(res, 401, "Unauthorized");
    return false;
  }
  return true;
}

/* --------------------------------------------------------------------------
   Product Helpers
   -------------------------------------------------------------------------- */
function slugify(text) {
  const cleaned = String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || `product-${crypto.randomBytes(3).toString("hex")}`;
}

function normalizeStringList(val) {
  if (val == null) return [];
  if (typeof val === "string") {
    return val
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (Array.isArray(val)) {
    return val.map((item) => String(item ?? "").trim()).filter(Boolean);
  }
  return [];
}

function normalizeProduct(input, forcedId, defaultOrder) {
  const rawOrder = input.order;
  const order =
    rawOrder !== undefined && rawOrder !== null && /^\d+$/.test(String(rawOrder).trim())
      ? Number(String(rawOrder).trim())
      : defaultOrder;

  const rawCategory = String(input.category ?? "").trim().toLowerCase();
  const category = rawCategory === "primer" ? "primer" : "emulsion";

  const rawFit = String(input.imageFit ?? "").trim().toLowerCase();
  const imageFit = rawFit === "contain" ? "contain" : "cover";

  const rawTheme = String(input.slideTheme ?? "").trim().toLowerCase();
  const slideTheme = ["emerald", "warm", "sky"].includes(rawTheme) ? rawTheme : "emerald";

  const id = forcedId || (input.id ? slugify(input.id) : slugify(input.name));

  return {
    id,
    order,
    indexLabel: String(input.indexLabel ?? "").trim(),
    name: String(input.name ?? "").trim(),
    subtitle: String(input.subtitle ?? "").trim(),
    category,
    badge: String(input.badge ?? "").trim(),
    price: String(input.price ?? "").trim(),
    packSizes: String(input.packSizes ?? "").trim(),
    image: String(input.image ?? "").trim(),
    imageFit,
    description: String(input.description ?? "").trim(),
    chips: normalizeStringList(input.chips),
    highlights: normalizeStringList(input.highlights),
    note: String(input.note ?? "").trim(),
    featured: Boolean(input.featured),
    showInSlider: Boolean(input.showInSlider),
    slideTheme,
    slideTag: String(input.slideTag ?? "").trim(),
    slideTitle: String(input.slideTitle ?? "").trim(),
    slideAccent: String(input.slideAccent ?? "").trim(),
    slidePill: String(input.slidePill ?? "").trim(),
    slideCaptionSmall: String(input.slideCaptionSmall ?? "").trim(),
    slideCaptionTitle: String(input.slideCaptionTitle ?? "").trim(),
    slideCaptionSub: String(input.slideCaptionSub ?? "").trim()
  };
}

function readProducts() {
  const data = readJsonFile(PRODUCTS_JSON_PATH, []);
  return Array.isArray(data) ? data : [];
}

function saveProducts(items) {
  const sorted = [...items].sort((a, b) => {
    const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : 999;
    const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : 999;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  const json = JSON.stringify(sorted, null, 2);
  writeUtf8Atomic(PRODUCTS_JSON_PATH, json);

  // Keep offline fallback snapshot synced for file:// mode
  const jsSnapshot = `// Auto-generated from data/products.json by server.js — edit via Admin Panel\nwindow.CHROMA_PRODUCTS = ${json};\n`;
  writeUtf8Atomic(PRODUCTS_JS_PATH, jsSnapshot);

  return sorted;
}

/* --------------------------------------------------------------------------
   Enquiries Helpers
   -------------------------------------------------------------------------- */
function readEnquiries() {
  const data = readJsonFile(ENQUIRIES_JSON_PATH, []);
  return Array.isArray(data) ? data : [];
}

function saveEnquiries(items) {
  writeUtf8Atomic(ENQUIRIES_JSON_PATH, JSON.stringify(items, null, 2));
}

function formatTimestamp(date) {
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

/* --------------------------------------------------------------------------
   HTTP Helpers
   -------------------------------------------------------------------------- */
function sendResponse(res, statusCode, contentType, bodyBuffer) {
  res.writeHead(statusCode, {
    "Content-Type": contentType,
    "Content-Length": bodyBuffer.length,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(bodyBuffer);
}

function sendJson(res, statusCode, payload) {
  const json = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  sendResponse(res, statusCode, "application/json; charset=utf-8", Buffer.from(json, "utf8"));
}

function sendError(res, statusCode, message) {
  sendJson(res, statusCode, { error: message });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error("Payload too large.");
        err.statusCode = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error("Invalid JSON body.");
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on("error", reject);
  });
}

function openBrowser(targetUrl) {
  if (noBrowser) return;
  const cmd =
    process.platform === "win32"
      ? `start "" "${targetUrl}"`
      : process.platform === "darwin"
      ? `open "${targetUrl}"`
      : `xdg-open "${targetUrl}"`;
  exec(cmd, () => {});
}

/* --------------------------------------------------------------------------
   Request Router
   -------------------------------------------------------------------------- */
async function handleRequest(req, res) {
  const method = (req.method || "GET").toUpperCase();
  const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || `localhost:${port}`}`);
  let rawPath;
  try {
    rawPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    return sendError(res, 400, "Malformed URL path.");
  }

  // Health check
  if (rawPath === "/api/health" && method === "GET") {
    return sendJson(res, 200, {
      ok: true,
      server: "Chroma Paints Node.js Backend",
      runtime: "node",
      version: process.version,
      time: new Date().toISOString()
    });
  }

  // Auth routes
  if (rawPath === "/api/auth/login" && method === "POST") {
    const body = await readJsonBody(req);
    if (verifyAdminPassword(String(body.password ?? ""))) {
      const token = createSessionToken();
      return sendJson(res, 200, { ok: true, token });
    }
    return sendError(res, 401, "Invalid admin password.");
  }

  if (rawPath === "/api/auth/logout" && method === "POST") {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    return sendJson(res, 200, { ok: true });
  }

  if (rawPath === "/api/auth/check" && method === "GET") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, { ok: true });
  }

  if (rawPath === "/api/auth/password" && method === "POST") {
    if (!requireAuth(req, res)) return;
    const body = await readJsonBody(req);
    if (!verifyAdminPassword(String(body.currentPassword ?? ""))) {
      return sendError(res, 400, "Current password is incorrect.");
    }
    const newPassword = String(body.newPassword ?? "");
    if (newPassword.length < 4) {
      return sendError(res, 400, "New password must be at least 4 characters.");
    }
    setAdminPassword(newPassword);
    return sendJson(res, 200, { ok: true, message: "Password updated." });
  }

  // Products API
  if (rawPath === "/api/products" && method === "GET") {
    let items = readProducts();
    const categoryFilter = parsedUrl.searchParams.get("category");
    const featuredFilter = parsedUrl.searchParams.get("featured");
    if (categoryFilter && categoryFilter !== "all") {
      const cat = categoryFilter.trim().toLowerCase();
      items = items.filter((p) => String(p.category || "").toLowerCase() === cat);
    }
    if (featuredFilter === "true") {
      items = items.filter((p) => Boolean(p.featured));
    }
    return sendJson(res, 200, items);
  }

  if (rawPath === "/api/products" && method === "POST") {
    if (!requireAuth(req, res)) return;
    const body = await readJsonBody(req);
    if (!String(body.name ?? "").trim()) {
      return sendError(res, 400, "Product name is required.");
    }
    const items = readProducts();
    let newId = body.id ? slugify(body.id) : slugify(body.name);
    const existingIds = new Set(items.map((p) => p.id));
    if (existingIds.has(newId)) {
      newId = `${newId}-${crypto.randomBytes(2).toString("hex")}`;
    }
    const product = normalizeProduct(body, newId, items.length + 1);
    const saved = saveProducts([...items, product]);
    return sendJson(res, 201, { ok: true, product, total: saved.length });
  }

  const productMatch = rawPath.match(/^\/api\/products\/([^/]+)$/);
  if (productMatch) {
    const targetId = productMatch[1].trim();
    const items = readProducts();

    if (method === "GET") {
      const found = items.find((p) => p.id === targetId);
      if (!found) return sendError(res, 404, "Product not found.");
      return sendJson(res, 200, found);
    }

    if (method === "PUT") {
      if (!requireAuth(req, res)) return;
      const body = await readJsonBody(req);
      if (!String(body.name ?? "").trim()) {
        return sendError(res, 400, "Product name is required.");
      }
      const idx = items.findIndex((p) => p.id === targetId);
      if (idx < 0) return sendError(res, 404, "Product not found.");
      const updated = normalizeProduct(body, targetId, idx + 1);
      const next = items.map((item, i) => (i === idx ? updated : item));
      saveProducts(next);
      return sendJson(res, 200, { ok: true, product: updated });
    }

    if (method === "DELETE") {
      if (!requireAuth(req, res)) return;
      const remaining = items.filter((p) => p.id !== targetId);
      if (remaining.length === items.length) {
        return sendError(res, 404, "Product not found.");
      }
      saveProducts(remaining);
      return sendJson(res, 200, { ok: true, total: remaining.length });
    }
  }

  // Image Upload API (saves PNG/JPG/WEBP into assets/)
  if (rawPath === "/api/upload" && method === "POST") {
    if (!requireAuth(req, res)) return;
    const body = await readJsonBody(req);
    const origName = String(body.filename ?? "product-image");
    const dataUrl = String(body.dataUrl ?? "");
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
    if (!match) {
      return sendError(res, 400, "Only PNG, JPG, or WEBP image uploads are supported.");
    }
    const mimeExt = match[1].toLowerCase();
    const ext =
      mimeExt === "jpeg" || mimeExt === "jpg"
        ? ".jpg"
        : mimeExt === "webp"
        ? ".webp"
        : ".png";

    const imgBuffer = Buffer.from(match[2], "base64");
    if (imgBuffer.length > MAX_UPLOAD_BYTES) {
      return sendError(res, 400, "Image must be smaller than 6 MB.");
    }

    const baseName = slugify(path.parse(origName).name);
    const stamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
    const filename = `${baseName}-${stamp}${ext}`;
    fs.writeFileSync(path.join(ASSETS_DIR, filename), imgBuffer);

    return sendJson(res, 201, { ok: true, path: `assets/${filename}`, filename });
  }

  // Enquiries API
  if (rawPath === "/api/enquiries" && method === "POST") {
    const body = await readJsonBody(req);
    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    if (name.length < 2 || phone.length < 6) {
      return sendError(res, 400, "Name and phone are required.");
    }
    const entry = {
      id: crypto.randomBytes(5).toString("hex"),
      createdAt: formatTimestamp(new Date()),
      name,
      phone,
      product: String(body.product ?? "").trim(),
      shades: String(body.shades ?? "").trim(),
      message: String(body.message ?? "").trim()
    };
    const list = readEnquiries();
    saveEnquiries([entry, ...list]);
    return sendJson(res, 201, { ok: true, enquiry: entry });
  }

  if (rawPath === "/api/enquiries" && method === "GET") {
    if (!requireAuth(req, res)) return;
    return sendJson(res, 200, readEnquiries());
  }

  const enquiryMatch = rawPath.match(/^\/api\/enquiries\/([^/]+)$/);
  if (enquiryMatch && method === "DELETE") {
    if (!requireAuth(req, res)) return;
    const delId = enquiryMatch[1].trim();
    const remaining = readEnquiries().filter((item) => item.id !== delId);
    saveEnquiries(remaining);
    return sendJson(res, 200, { ok: true });
  }

  if (rawPath.startsWith("/api/")) {
    return sendError(res, 404, "API endpoint not found.");
  }

  // Static file serving
  if (method !== "GET" && method !== "HEAD") {
    return sendError(res, 405, "Method not allowed.");
  }

  const relPath = rawPath === "/" ? "index.html" : rawPath.replace(/^\/+/, "");
  if (relPath.includes("..") || relPath.includes("\\") || relPath.includes(":")) {
    return sendError(res, 403, "Forbidden.");
  }

  const lowerRel = relPath.toLowerCase();
  const ext = path.extname(lowerRel);
  if (BLOCKED_EXACT.has(lowerRel) || BLOCKED_EXTS.has(ext) || lowerRel.startsWith(".")) {
    return sendError(res, 403, "Access denied.");
  }

  const fullPath = path.resolve(ROOT_DIR, relPath);
  if (!fullPath.startsWith(path.resolve(ROOT_DIR) + path.sep)) {
    return sendError(res, 403, "Forbidden.");
  }

  let stat;
  try {
    stat = fs.statSync(fullPath);
  } catch {
    return sendError(res, 404, "File not found.");
  }

  if (!stat.isFile()) {
    return sendError(res, 404, "File not found.");
  }

  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const fileBuf = fs.readFileSync(fullPath);
  if (method === "HEAD") {
    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": fileBuf.length,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    });
    return res.end();
  }
  return sendResponse(res, 200, contentType, fileBuf);
}

/* --------------------------------------------------------------------------
   Server Bootstrap
   -------------------------------------------------------------------------- */
ensureAdminConfig();

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    const status = err && err.statusCode ? err.statusCode : 500;
    const message = err && err.message ? err.message : "Internal server error.";
    if (!res.headersSent) {
      sendError(res, status, message);
    } else {
      res.end();
    }
  });
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    const url = `http://localhost:${port}/admin.html`;
    console.log(`\nPort ${port} is already in use. If Chroma Paints backend is already running, opening:\n  ${url}\n`);
    openBrowser(url);
    process.exit(0);
  }
  console.error(`\nERROR: Could not start server on port ${port}: ${err.message}\n`);
  process.exit(1);
});

server.listen(port, "localhost", () => {
  const baseUrl = `http://localhost:${port}/`;
  console.log("");
  console.log("=====================================================");
  console.log("  CHROMA PAINTS NODE.JS BACKEND RUNNING");
  console.log("=====================================================");
  console.log(`  Website:     ${baseUrl}`);
  console.log(`  Admin Panel: ${baseUrl}admin.html`);
  console.log(`  API:         ${baseUrl}api/products`);
  console.log(`  Node:        ${process.version}`);
  console.log("  Default pwd: chroma123 (change in Admin > Settings)");
  console.log("  Press Ctrl+C to stop the server.");
  console.log("=====================================================");
  console.log("");
  openBrowser(`${baseUrl}admin.html`);
});

function shutdown() {
  console.log("\nShutting down Chroma Paints Node.js backend...");
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
