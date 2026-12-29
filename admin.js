/* ==========================================================================
   Chroma Paints — Admin Panel Controller (Dual Mode)
   - Backend Mode: talks to Node.js server.js REST API (/api/*) when running
   - Direct/Local Mode: works immediately via file:// or static hosting with
     password protection (salted SHA-256) and localStorage sync across pages.
   ========================================================================== */

(function () {
  "use strict";

  const TOKEN_KEY = "chroma_admin_token";
  const LOCAL_SESSION_KEY = "chroma_admin_local_session_v1";
  const LOCAL_AUTH_KEY = "chroma_admin_auth_v1";
  const STORAGE_PRODUCTS_KEY = "chroma_products_override_v1";
  const STORAGE_ENQUIRIES_KEY = "chroma_enquiries_local_v1";
  const DEFAULT_PASSWORD = "chroma123";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let mode = "local"; // "backend" | "local"
  let token = "";
  try { token = sessionStorage.getItem(TOKEN_KEY) || ""; } catch {}
  let products = [];

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    window.localStorage.setItem(key, JSON.stringify(value));
  }

  function removeStorage(key) {
    try { window.localStorage.removeItem(key); } catch {}
  }

  function slugify(text) {
    const s = String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return s || "product-" + Math.random().toString(36).slice(2, 8);
  }

  function sortProducts(list) {
    return list.slice().sort((a, b) => {
      const oa = /^\d+$/.test(String(a.order ?? "")) ? Number(a.order) : 999;
      const ob = /^\d+$/.test(String(b.order ?? "")) ? Number(b.order) : 999;
      if (oa !== ob) return oa - ob;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  function normalizeProduct(input, forcedId, defaultOrder) {
    const id = forcedId || (input.id ? slugify(input.id) : slugify(input.name));
    const order = /^\d+$/.test(String(input.order ?? "")) ? Number(input.order) : defaultOrder;
    const category = String(input.category || "").trim().toLowerCase() === "primer" ? "primer" : "emulsion";
    const imageFit = String(input.imageFit || "").trim().toLowerCase() === "contain" ? "contain" : "cover";
    const themeRaw = String(input.slideTheme || "").trim().toLowerCase();
    const slideTheme = ["emerald", "warm", "sky"].includes(themeRaw) ? themeRaw : "emerald";
    return {
      id,
      order,
      indexLabel: String(input.indexLabel || "").trim(),
      name: String(input.name || "").trim(),
      subtitle: String(input.subtitle || "").trim(),
      category,
      badge: String(input.badge || "").trim(),
      price: String(input.price || "").trim(),
      packSizes: String(input.packSizes || "").trim(),
      image: String(input.image || "").trim(),
      imageFit,
      description: String(input.description || "").trim(),
      chips: Array.isArray(input.chips) ? input.chips.map((x) => String(x).trim()).filter(Boolean) : [],
      highlights: Array.isArray(input.highlights) ? input.highlights.map((x) => String(x).trim()).filter(Boolean) : [],
      note: String(input.note || "").trim(),
      featured: Boolean(input.featured),
      showInSlider: Boolean(input.showInSlider),
      slideTheme,
      slideTag: String(input.slideTag || "").trim(),
      slideTitle: String(input.slideTitle || "").trim(),
      slideAccent: String(input.slideAccent || "").trim(),
      slidePill: String(input.slidePill || "").trim(),
      slideCaptionSmall: String(input.slideCaptionSmall || "").trim(),
      slideCaptionTitle: String(input.slideCaptionTitle || "").trim(),
      slideCaptionSub: String(input.slideCaptionSub || "").trim()
    };
  }

  /* ------------------------------------------------------------------------
     Pure-JS SHA-256 (works on file://, http://, and https:// without deps)
     ------------------------------------------------------------------------ */
  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str);
    }
    const enc = unescape(encodeURIComponent(str));
    const out = new Uint8Array(enc.length);
    for (let i = 0; i < enc.length; i++) out[i] = enc.charCodeAt(i);
    return out;
  }

  function sha256Hex(str) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    const H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const bytes = utf8Bytes(str);
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    const W = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }

      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    return H.map((v) => v.toString(16).padStart(8, "0")).join("");
  }

  function randomSalt() {
    const arr = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function ensureLocalAuth() {
    let cfg = readStorage(LOCAL_AUTH_KEY, null);
    if (!cfg || !cfg.salt || !cfg.passwordHash) {
      const salt = randomSalt();
      cfg = {
        salt,
        passwordHash: sha256Hex(salt + ":" + DEFAULT_PASSWORD),
        updatedAt: new Date().toISOString()
      };
      try { writeStorage(LOCAL_AUTH_KEY, cfg); } catch {}
    }
    return cfg;
  }

  function verifyLocalPassword(plain) {
    if (!plain) return false;
    const cfg = ensureLocalAuth();
    return sha256Hex(cfg.salt + ":" + plain) === cfg.passwordHash;
  }

  function saveLocalPassword(newPlain) {
    const salt = randomSalt();
    writeStorage(LOCAL_AUTH_KEY, {
      salt,
      passwordHash: sha256Hex(salt + ":" + newPlain),
      updatedAt: new Date().toISOString()
    });
  }

  /* ------------------------------------------------------------------------
     Backend REST API Client
     ------------------------------------------------------------------------ */
  async function api(url, options = {}) {
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(url, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch {}
    if (!res.ok) {
      if (res.status === 401 && url !== "/api/auth/login") {
        setSignedIn(false);
      }
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  async function detectMode() {
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
      return "local";
    }
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 1200) : null;
      const res = await fetch("/api/health", { cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) return "backend";
      }
    } catch {}
    return "local";
  }

  function applyModeUI() {
    const pill = $("#adminStatusPill");
    const note = $("#localModeNote");
    const productsSub = $("#productsSubtext");
    const settingsSub = $("#settingsSubtext");
    const exportBtn = $("#exportDataBtn");
    const resetBtn = $("#resetLocalBtn");

    if (mode === "backend") {
      if (pill) pill.textContent = "Backend Connected";
      if (note) note.classList.remove("show");
      if (productsSub) {
        productsSub.innerHTML = 'Changes save to <code>data/products.json</code> and instantly update Home slider, Featured grid, Products page, and Contact dropdown.';
      }
      if (settingsSub) {
        settingsSub.textContent = "Update your Admin Panel password (stored securely in data/admin.json as a salted SHA-256 hash).";
      }
      if (exportBtn) exportBtn.style.display = "none";
      if (resetBtn) resetBtn.style.display = "none";
    } else {
      if (pill) pill.textContent = "Direct Mode (Active)";
      if (note) note.classList.add("show");
      if (productsSub) {
        productsSub.innerHTML = 'Changes save immediately in this browser (updates Home, Products, Footer &amp; Contact). Click <strong>Export products-data.js</strong> to permanently update the file inside <code>data/</code>.';
      }
      if (settingsSub) {
        settingsSub.textContent = "Update your Admin Panel password for Direct Mode (stored in this browser as a salted SHA-256 hash).";
      }
      if (exportBtn) exportBtn.style.display = "inline-flex";
      if (resetBtn) resetBtn.style.display = "inline-flex";
    }
  }

  function setSignedIn(yes) {
    $("#loginView").style.display = yes ? "none" : "grid";
    $("#adminShell").classList.toggle("active", yes);
    if (!yes) {
      token = "";
      try {
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(LOCAL_SESSION_KEY);
      } catch {}
    }
  }

  /* ------------------------------------------------------------------------
     Boot & Auth Handlers
     ------------------------------------------------------------------------ */
  async function boot() {
    mode = await detectMode();
    applyModeUI();

    if (mode === "backend") {
      if (token) {
        try {
          await api("/api/auth/check");
          setSignedIn(true);
          await Promise.all([loadProducts(), loadEnquiries()]);
          return;
        } catch {
          setSignedIn(false);
        }
      }
    } else {
      ensureLocalAuth();
      let active = false;
      try { active = sessionStorage.getItem(LOCAL_SESSION_KEY) === "1"; } catch {}
      if (active) {
        setSignedIn(true);
        await Promise.all([loadProducts(), loadEnquiries()]);
      }
    }
  }

  // Login
  $("#loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = $("#loginError");
    errBox.classList.remove("show");
    const pwd = $("#adminPassword").value;

    if (mode === "backend") {
      try {
        const data = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ password: pwd })
        });
        token = data.token;
        try { sessionStorage.setItem(TOKEN_KEY, token); } catch {}
        $("#adminPassword").value = "";
        setSignedIn(true);
        await Promise.all([loadProducts(), loadEnquiries()]);
        showToast("Welcome to Chroma Admin");
      } catch (err) {
        errBox.textContent = err.message || "Could not sign in.";
        errBox.classList.add("show");
      }
    } else {
      if (!verifyLocalPassword(pwd)) {
        errBox.textContent = "Invalid admin password.";
        errBox.classList.add("show");
        return;
      }
      try { sessionStorage.setItem(LOCAL_SESSION_KEY, "1"); } catch {}
      $("#adminPassword").value = "";
      setSignedIn(true);
      await Promise.all([loadProducts(), loadEnquiries()]);
      showToast("Welcome to Chroma Admin");
    }
  });

  // Logout
  $("#logoutBtn")?.addEventListener("click", async () => {
    if (mode === "backend") {
      try { await api("/api/auth/logout", { method: "POST" }); } catch {}
    }
    setSignedIn(false);
    showToast("Logged out");
  });

  // Tabs
  $$(".admin-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".admin-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.tab;
      $$(".admin-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
      if (target === "enquiries") loadEnquiries();
    });
  });

  /* ------------------------------------------------------------------------
     Products CRUD
     ------------------------------------------------------------------------ */
  function readLocalProducts() {
    const saved = readStorage(STORAGE_PRODUCTS_KEY, null);
    if (Array.isArray(saved)) return sortProducts(saved);
    const seed = Array.isArray(window.CHROMA_PRODUCTS) ? window.CHROMA_PRODUCTS : [];
    return sortProducts(seed.map((p) => Object.assign({}, p)));
  }

  function saveLocalProducts(list) {
    const sorted = sortProducts(list);
    writeStorage(STORAGE_PRODUCTS_KEY, sorted);
    return sorted;
  }

  async function loadProducts() {
    if (mode === "backend") {
      products = await api("/api/products");
    } else {
      products = readLocalProducts();
    }
    renderProducts();
  }

  function renderProducts() {
    const grid = $("#adminProductGrid");
    if (!grid) return;
    if (!products.length) {
      grid.innerHTML = `<p style="color:var(--ink-500)">No products yet. Click “+ Add New Product” to create one.</p>`;
      return;
    }
    grid.innerHTML = products
      .map((p) => {
        const fitClass = p.imageFit === "contain" ? " contain" : "";
        const priceLine = [p.price, p.packSizes ? `Packs: ${p.packSizes}` : ""].filter(Boolean).join(" • ");
        return `
        <article class="admin-card">
          <div class="admin-card-img">
            <img class="${fitClass}" src="${escapeHtml(p.image || "assets/easy-glow.png")}" alt="${escapeHtml(p.name)}">
            <div class="admin-card-flags">
              ${p.showInSlider ? `<span class="admin-flag lime">Slider</span>` : ""}
              ${p.featured ? `<span class="admin-flag">Featured</span>` : ""}
            </div>
          </div>
          <div class="admin-card-body">
            <div class="admin-card-meta">${escapeHtml(p.indexLabel || p.category)}</div>
            <h3>${escapeHtml(p.name)}</h3>
            ${priceLine ? `<div class="admin-card-price">${escapeHtml(priceLine)}</div>` : ""}
            <p class="admin-card-desc">${escapeHtml(p.description)}</p>
            <div class="admin-card-actions">
              <button type="button" class="btn btn-primary btn-sm" data-edit-id="${escapeHtml(p.id)}">Edit Details</button>
              <button type="button" class="btn btn-danger btn-sm" data-del-id="${escapeHtml(p.id)}">Delete</button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    $$("[data-edit-id]", grid).forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = products.find((x) => x.id === btn.dataset.editId);
        if (found) openEditor(found);
      });
    });

    $$("[data-del-id]", grid).forEach((btn) => {
      btn.addEventListener("click", async () => {
        const found = products.find((x) => x.id === btn.dataset.delId);
        if (!found) return;
        if (!confirm(`Delete "${found.name}"? This updates the website immediately.`)) return;
        try {
          if (mode === "backend") {
            await api(`/api/products/${encodeURIComponent(found.id)}`, { method: "DELETE" });
          } else {
            const remaining = products.filter((x) => x.id !== found.id);
            saveLocalProducts(remaining);
          }
          showToast(`Deleted ${found.name}`);
          await loadProducts();
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  // Export products-data.js (Direct Mode)
  $("#exportDataBtn")?.addEventListener("click", () => {
    const json = JSON.stringify(products, null, 4);
    const content = `// Exported from Chroma Paints Admin Panel\nwindow.CHROMA_PRODUCTS = ${json};\n`;
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products-data.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Downloaded products-data.js — place in data/");
  });

  // Reset Local Changes (Direct Mode)
  $("#resetLocalBtn")?.addEventListener("click", async () => {
    if (!confirm("Reset local browser edits back to the original products-data.js catalog?")) return;
    removeStorage(STORAGE_PRODUCTS_KEY);
    await loadProducts();
    showToast("Reset to default products");
  });

  /* ------------------------------------------------------------------------
     Editor Modal
     ------------------------------------------------------------------------ */
  const overlay = $("#editorOverlay");

  function openEditor(p) {
    const isNew = !p;
    $("#editorTitle").textContent = isNew ? "Add New Product" : `Edit ${p.name}`;
    $("#editorStatus").textContent = "";
    $("#editorStatus").classList.remove("error");
    $("#uploadStatus").textContent = "";

    $("#prodId").value = isNew ? "" : p.id;
    $("#prodName").value = isNew ? "" : p.name || "";
    $("#prodSubtitle").value = isNew ? "Interior & Exterior Emulsion" : p.subtitle || "";
    $("#prodCategory").value = isNew ? "emulsion" : p.category || "emulsion";
    $("#prodBadge").value = isNew ? "" : p.badge || "";
    $("#prodPrice").value = isNew ? "" : p.price || "";
    $("#prodPackSizes").value = isNew ? "" : p.packSizes || "";
    $("#prodIndexLabel").value = isNew ? "" : p.indexLabel || "";
    $("#prodOrder").value = isNew ? String(products.length + 1) : String(p.order || 1);
    $("#prodImage").value = isNew ? "assets/easy-glow.png" : p.image || "assets/easy-glow.png";
    $("#prodImageFit").value = isNew ? "cover" : p.imageFit || "cover";
    $("#prodDesc").value = isNew ? "" : p.description || "";
    $("#prodChips").value = isNew ? "" : (Array.isArray(p.chips) ? p.chips.join("\n") : "");
    $("#prodHighlights").value = isNew ? "" : (Array.isArray(p.highlights) ? p.highlights.join("\n") : "");
    $("#prodNote").value = isNew
      ? "Contact Chroma Paints on 6390826000 for available pack sizes, shade cards, and application guidance."
      : p.note || "";
    $("#prodFeatured").checked = isNew ? true : Boolean(p.featured);
    $("#prodShowInSlider").checked = isNew ? false : Boolean(p.showInSlider);
    $("#slideTheme").value = isNew ? "emerald" : p.slideTheme || "emerald";
    $("#slideTag").value = isNew ? "" : p.slideTag || "";
    $("#slideTitle").value = isNew ? "Chroma" : p.slideTitle || "";
    $("#slideAccent").value = isNew ? "" : p.slideAccent || "";
    $("#slidePill").value = isNew ? "" : p.slidePill || "";
    $("#slideCaptionSmall").value = isNew ? "Chroma Paints" : p.slideCaptionSmall || "";
    $("#slideCaptionTitle").value = isNew ? "" : p.slideCaptionTitle || "";
    $("#slideCaptionSub").value = isNew ? "" : p.slideCaptionSub || "";

    syncImgPreview();
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  }

  function closeEditor() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  }

  function syncImgPreview() {
    const img = $("#imgPreview");
    img.src = $("#prodImage").value.trim() || "assets/easy-glow.png";
    img.classList.toggle("contain", $("#prodImageFit").value === "contain");
  }

  $("#addProductBtn")?.addEventListener("click", () => openEditor(null));
  $("#editorClose")?.addEventListener("click", closeEditor);
  $("#editorCancelBtn")?.addEventListener("click", closeEditor);
  overlay?.addEventListener("click", (e) => {
    if (e.target === overlay) closeEditor();
  });
  $("#prodImage")?.addEventListener("input", syncImgPreview);
  $("#prodImageFit")?.addEventListener("change", syncImgPreview);

  // Compress image to keep localStorage fast & small in Direct Mode
  function compressImageDataUrl(dataUrl, mimeType, maxWidth = 1000) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (img.width <= maxWidth && dataUrl.length < 350000) {
          resolve(dataUrl);
          return;
        }
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outType = mimeType === "image/png" ? "image/png" : "image/jpeg";
        try {
          resolve(canvas.toDataURL(outType, 0.84));
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  // Image Upload
  $("#imgFileInput")?.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const statusEl = $("#uploadStatus");
    statusEl.textContent = mode === "backend" ? "Uploading..." : "Processing...";
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (mode === "backend") {
          const res = await api("/api/upload", {
            method: "POST",
            body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
          });
          $("#prodImage").value = res.path;
          syncImgPreview();
          statusEl.textContent = `Saved: ${res.filename}`;
          showToast("Image uploaded to assets/");
        } else {
          const optimized = await compressImageDataUrl(String(reader.result || ""), file.type);
          $("#prodImage").value = optimized;
          syncImgPreview();
          statusEl.textContent = `Ready: ${file.name}`;
          showToast("Image attached (saved on Save Changes)");
        }
      } catch (err) {
        statusEl.textContent = err.message;
      }
    };
    reader.readAsDataURL(file);
  });

  // Save Product (Create or Update)
  $("#productForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $("#editorStatus");
    status.classList.remove("error");
    status.textContent = "Saving...";

    const id = $("#prodId").value.trim();
    const payload = {
      name: $("#prodName").value.trim(),
      subtitle: $("#prodSubtitle").value.trim(),
      category: $("#prodCategory").value,
      badge: $("#prodBadge").value.trim(),
      price: $("#prodPrice").value.trim(),
      packSizes: $("#prodPackSizes").value.trim(),
      indexLabel: $("#prodIndexLabel").value.trim(),
      order: Number($("#prodOrder").value) || 1,
      image: $("#prodImage").value.trim(),
      imageFit: $("#prodImageFit").value,
      description: $("#prodDesc").value.trim(),
      chips: $("#prodChips").value.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean),
      highlights: $("#prodHighlights").value.split(/\n+/).map((s) => s.trim()).filter(Boolean),
      note: $("#prodNote").value.trim(),
      featured: $("#prodFeatured").checked,
      showInSlider: $("#prodShowInSlider").checked,
      slideTheme: $("#slideTheme").value,
      slideTag: $("#slideTag").value.trim(),
      slideTitle: $("#slideTitle").value.trim(),
      slideAccent: $("#slideAccent").value.trim(),
      slidePill: $("#slidePill").value.trim(),
      slideCaptionSmall: $("#slideCaptionSmall").value.trim(),
      slideCaptionTitle: $("#slideCaptionTitle").value.trim(),
      slideCaptionSub: $("#slideCaptionSub").value.trim()
    };

    try {
      if (mode === "backend") {
        if (id) {
          await api(`/api/products/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          });
          showToast("Product updated live!");
        } else {
          await api("/api/products", {
            method: "POST",
            body: JSON.stringify(payload)
          });
          showToast("New product added live!");
        }
      } else {
        if (!payload.name) throw new Error("Product name is required.");
        if (id) {
          const idx = products.findIndex((p) => p.id === id);
          if (idx < 0) throw new Error("Product not found.");
          const updated = normalizeProduct(payload, id, idx + 1);
          const next = products.map((p, i) => (i === idx ? updated : p));
          saveLocalProducts(next);
          showToast("Product updated!");
        } else {
          let newId = slugify(payload.name);
          const existingIds = new Set(products.map((p) => p.id));
          if (existingIds.has(newId)) {
            newId += "-" + Math.random().toString(36).slice(2, 6);
          }
          const created = normalizeProduct(payload, newId, products.length + 1);
          saveLocalProducts(products.concat([created]));
          showToast("New product added!");
        }
      }
      closeEditor();
      await loadProducts();
    } catch (err) {
      status.classList.add("error");
      status.textContent =
        err && err.name === "QuotaExceededError"
          ? "Browser storage is full. Use a smaller image or click Export products-data.js."
          : err.message;
    }
  });

  /* ------------------------------------------------------------------------
     Enquiries
     ------------------------------------------------------------------------ */
  async function loadEnquiries() {
    try {
      const list = mode === "backend" ? await api("/api/enquiries") : readStorage(STORAGE_ENQUIRIES_KEY, []);
      const safeList = Array.isArray(list) ? list : [];
      const countEl = $("#enqCount");
      if (countEl) countEl.textContent = safeList.length ? `(${safeList.length})` : "";
      const wrap = $("#enquiryList");
      if (!wrap) return;
      if (!safeList.length) {
        wrap.innerHTML = `<div class="settings-card"><p style="margin:0;color:var(--ink-500)">No enquiries saved yet. Submissions from the Contact page will appear here.</p></div>`;
        return;
      }
      wrap.innerHTML = safeList
        .map(
          (item) => `
          <div class="enquiry-item">
            <div>
              <h4>${escapeHtml(item.name)} — ${escapeHtml(item.phone)}</h4>
              <div class="enquiry-meta">${escapeHtml(item.createdAt)} • ${escapeHtml(item.product || "General Enquiry")}${item.shades ? ` • Shades: ${escapeHtml(item.shades)}` : ""}</div>
              <p class="enquiry-msg">${escapeHtml(item.message)}</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-primary btn-sm" href="https://wa.me/91${encodeURIComponent((item.phone || "").replace(/\D/g, "").slice(-10))}" target="_blank" rel="noopener">WhatsApp</a>
              <button type="button" class="btn btn-danger btn-sm" data-del-enq="${escapeHtml(item.id)}">Delete</button>
            </div>
          </div>`
        )
        .join("");

      $$("[data-del-enq]", wrap).forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            if (mode === "backend") {
              await api(`/api/enquiries/${encodeURIComponent(btn.dataset.delEnq)}`, { method: "DELETE" });
            } else {
              const remaining = safeList.filter((x) => x.id !== btn.dataset.delEnq);
              writeStorage(STORAGE_ENQUIRIES_KEY, remaining);
            }
            showToast("Enquiry removed");
            loadEnquiries();
          } catch (err) {
            showToast(err.message);
          }
        });
      });
    } catch {}
  }

  $("#refreshEnquiriesBtn")?.addEventListener("click", loadEnquiries);

  /* ------------------------------------------------------------------------
     Change Password
     ------------------------------------------------------------------------ */
  $("#passwordForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = $("#pwdStatus");
    status.classList.remove("error");
    status.textContent = "Updating...";
    const currentPassword = $("#curPwd").value;
    const newPassword = $("#newPwd").value;

    try {
      if (mode === "backend") {
        await api("/api/auth/password", {
          method: "POST",
          body: JSON.stringify({ currentPassword, newPassword })
        });
      } else {
        if (!verifyLocalPassword(currentPassword)) {
          throw new Error("Current password is incorrect.");
        }
        if (newPassword.length < 4) {
          throw new Error("New password must be at least 4 characters.");
        }
        saveLocalPassword(newPassword);
      }
      $("#curPwd").value = "";
      $("#newPwd").value = "";
      status.textContent = "Password updated successfully!";
      showToast("Admin password updated");
    } catch (err) {
      status.classList.add("error");
      status.textContent = err.message;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("open")) closeEditor();
  });

  boot();
})();
