/* ==========================================================================
   Chroma Paints — Multi-Page Interactive Experience Script
   Works completely offline (no fetch / ES module / server requirements)
   ========================================================================== */

(function () {
  "use strict";

  const WA_NUMBER = "916390826000";
  const PHONE_DISPLAY = "6390826000";
  const ADDRESS_TEXT = "Huzurpur Road, Kaiserganj, Bahraich, Uttar Pradesh – 271903";

  const STORAGE_SHADES_KEY = "chroma_saved_shades_v1";
  const STORAGE_DRAFT_KEY = "chroma_enquiry_draft_v1";
  const STORAGE_PRODUCTS_KEY = "chroma_products_override_v1";
  const STORAGE_ENQUIRIES_KEY = "chroma_enquiries_local_v1";

  /* ------------------------------------------------------------------------
     Curated Illustrative Colour Collections
     (Clearly labeled on-page as illustrative preview palettes)
     ------------------------------------------------------------------------ */
  const PALETTES = {
    botanical: {
      label: "Botanical Greens",
      shades: [
        {
          id: "bot-sage",
          name: "Quiet Sage",
          code: "CP-101",
          hex: "#B9C7B0",
          arch: "#A2B399",
          side: "#9EB096",
          mood: "Calm mineral sage that softens daylight in living rooms and sunlit bedrooms.",
          trim: { name: "Warm Chalk", hex: "#F7F3EA" },
          accent: { name: "Kiln Clay", hex: "#C87A54" }
        },
        {
          id: "bot-eucalyptus",
          name: "Eucalyptus Mist",
          code: "CP-104",
          hex: "#9BB5A8",
          arch: "#7E9C8D",
          side: "#829E90",
          mood: "Cool botanical balance ideal for restful studies, lounges, and bright verandas.",
          trim: { name: "Ivory Linen", hex: "#FAF7F0" },
          accent: { name: "Brushed Brass", hex: "#B9955B" }
        },
        {
          id: "bot-olive",
          name: "Veranda Olive",
          code: "CP-108",
          hex: "#7D8B68",
          arch: "#647251",
          side: "#687654",
          mood: "Grounded heritage green that pairs naturally with teak wood and woven cane.",
          trim: { name: "Alabaster", hex: "#F5F0E6" },
          accent: { name: "Honey Ochre", hex: "#D2A25E" }
        },
        {
          id: "bot-forest",
          name: "Deep Canopy",
          code: "CP-112",
          hex: "#2F5445",
          arch: "#223F33",
          side: "#244337",
          mood: "Rich statement forest green crafted for dramatic feature walls and dining rooms.",
          trim: { name: "Soft Cream", hex: "#F4EFE4" },
          accent: { name: "Botanical Lime", hex: "#C8E36A" }
        }
      ]
    },
    earth: {
      label: "Warm Earth & Clay",
      shades: [
        {
          id: "earth-terracotta",
          name: "Sunlit Terracotta",
          code: "CP-202",
          hex: "#D78A68",
          arch: "#BF714F",
          side: "#C27554",
          mood: "Inviting earthen warmth that glows beautifully during late-afternoon sun.",
          trim: { name: "Rice Paper", hex: "#FAF6EE" },
          accent: { name: "Forest Ink", hex: "#1F4437" }
        },
        {
          id: "earth-sand",
          name: "Desert Sandstone",
          code: "CP-205",
          hex: "#DFC8AE",
          arch: "#CCB091",
          side: "#CFBA9F",
          mood: "Timeless warm beige inspired by carved sandstone and sunlit courtyards.",
          trim: { name: "Pure Plaster", hex: "#FCFBF7" },
          accent: { name: "Burnt Sienna", hex: "#A85D3F" }
        },
        {
          id: "earth-ochre",
          name: "Marigold Dust",
          code: "CP-209",
          hex: "#DEC18B",
          arch: "#C6A46D",
          side: "#C8AA74",
          mood: "Muted golden ochre bringing gentle optimism to foyers and creative corners.",
          trim: { name: "Cotton White", hex: "#FBF8F1" },
          accent: { name: "Deep Sage", hex: "#4D6D5E" }
        },
        {
          id: "earth-blush",
          name: "Rosewood Clay",
          code: "CP-214",
          hex: "#D8B3A6",
          arch: "#C3998B",
          side: "#C7A092",
          mood: "Soft plaster blush with refined architectural calm for modern bedrooms.",
          trim: { name: "Antique White", hex: "#F8F3EC" },
          accent: { name: "Olive Slate", hex: "#59695B" }
        }
      ]
    },
    neutrals: {
      label: "Timeless Neutrals",
      shades: [
        {
          id: "neu-alabaster",
          name: "Warm Alabaster",
          code: "CP-301",
          hex: "#EFEAE0",
          arch: "#DDD5C6",
          side: "#DFD7C8",
          mood: "Gallery-like off-white that amplifies natural light without feeling sterile.",
          trim: { name: "Crisp Chalk", hex: "#FFFEFA" },
          accent: { name: "Terracotta", hex: "#C8744B" }
        },
        {
          id: "neu-linen",
          name: "Raw Linen",
          code: "CP-304",
          hex: "#E1D9CB",
          arch: "#CCC2B1",
          side: "#CFC6B5",
          mood: "Effortless woven neutral suited for full-home palettes and airy exteriors.",
          trim: { name: "Soft Ivory", hex: "#FBF9F4" },
          accent: { name: "Canopy Green", hex: "#285041" }
        },
        {
          id: "neu-pebble",
          name: "River Pebble",
          code: "CP-308",
          hex: "#C8C5BC",
          arch: "#B1AEA4",
          side: "#B5B2A8",
          mood: "Balanced warm grey that harmonizes with stone floors and matte black fixtures.",
          trim: { name: "Alabaster Mist", hex: "#F7F6F1" },
          accent: { name: "Amber Oak", hex: "#B9804D" }
        },
        {
          id: "neu-charcoal",
          name: "Slate Moss",
          code: "CP-312",
          hex: "#59615B",
          arch: "#444B46",
          side: "#49504B",
          mood: "Sophisticated deep mineral neutral for libraries, trims, and modern facades.",
          trim: { name: "Parchment", hex: "#F5F1E8" },
          accent: { name: "Soft Lime", hex: "#C8E36A" }
        }
      ]
    },
    coastal: {
      label: "Coastal & Calm",
      shades: [
        {
          id: "coa-mist",
          name: "Morning Mist",
          code: "CP-401",
          hex: "#C9D7DC",
          arch: "#B0C2C9",
          side: "#B5C6CC",
          mood: "Airy blue-grey wash evoking cool early mornings and peaceful interiors.",
          trim: { name: "Sea Salt", hex: "#F9FAF8" },
          accent: { name: "Warm Teak", hex: "#A8744B" }
        },
        {
          id: "coa-harbour",
          name: "Quiet Harbour",
          code: "CP-405",
          hex: "#8AA8B3",
          arch: "#718F9B",
          side: "#74929E",
          mood: "Measured coastal blue that feels composed in both daylight and evening light.",
          trim: { name: "Warm Chalk", hex: "#F7F5EF" },
          accent: { name: "Muted Coral", hex: "#D18666" }
        },
        {
          id: "coa-teal",
          name: "Mineral Teal",
          code: "CP-409",
          hex: "#5C8487",
          arch: "#476C6F",
          side: "#4B7174",
          mood: "Rich water-toned accent for serene living spaces and statement alcoves.",
          trim: { name: "Ivory Cream", hex: "#FAF7F0" },
          accent: { name: "Sandstone", hex: "#D7B996" }
        },
        {
          id: "coa-indigo",
          name: "Evening Tide",
          code: "CP-413",
          hex: "#395261",
          arch: "#293E4B",
          side: "#2D424F",
          mood: "Tailored dusk blue crafted for cozy lounges, media walls, and elegant borders.",
          trim: { name: "Soft Linen", hex: "#F4F1EA" },
          accent: { name: "Pale Gold", hex: "#D5B77E" }
        }
      ]
    }
  };

  /* Live Product List (hydrated from backend /api/products, local Admin edits, or data/products-data.js) */
  function readLocalProductsOverride() {
    try {
      const raw = window.localStorage.getItem(STORAGE_PRODUCTS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  const localOverride = readLocalProductsOverride();
  let productList = localOverride
    ? localOverride.slice()
    : Array.isArray(window.CHROMA_PRODUCTS) && window.CHROMA_PRODUCTS.length
      ? window.CHROMA_PRODUCTS.slice()
      : [];
  let PRODUCTS = {};

  function indexProductsMap(list) {
    const map = {};
    list.forEach((p) => {
      if (p && p.id) map[p.id] = p;
    });
    PRODUCTS = map;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  indexProductsMap(productList);

  function buildProductCardHtml(p, idx) {
    const fitClass = p.imageFit === "contain" ? " contain" : "";
    const delayClass = idx % 3 === 1 ? " reveal-delay-1" : idx % 3 === 2 ? " reveal-delay-2" : "";
    const chips = Array.isArray(p.chips) ? p.chips : [];
    const priceRow =
      p.price || p.packSizes
        ? `<div class="product-price-row">
            ${p.price ? `<span class="product-price-tag">${escapeHtml(p.price)}</span>` : ""}
            ${p.packSizes ? `<span class="product-pack-tag">Packs: ${escapeHtml(p.packSizes)}</span>` : ""}
          </div>`
        : "";
    return `
      <article class="product-card reveal in-view${delayClass}" id="${escapeHtml(p.id)}" data-category="${escapeHtml(p.category || "emulsion")}">
        <div class="product-stage product-stage--photo">
          ${p.badge ? `<span class="product-badge">${escapeHtml(p.badge)}</span>` : ""}
          <img class="product-photo${fitClass}" src="${escapeHtml(p.image || "assets/easy-glow.png")}" alt="${escapeHtml(p.name)} — ${escapeHtml(p.subtitle || "")}" loading="lazy">
        </div>
        <div class="product-body">
          <span class="product-index">${escapeHtml(p.indexLabel || `${String(idx + 1).padStart(2, "0")} / ${p.category === "primer" ? "Preparation" : "Emulsion"}`)}</span>
          <h3>${escapeHtml(p.name)}</h3>
          <p>${escapeHtml(p.description)}</p>
          ${priceRow}
          ${chips.length ? `<div class="feature-chips">${chips.map((c) => `<span class="feature-chip">${escapeHtml(c)}</span>`).join("")}</div>` : ""}
          <div class="product-footer">
            <button type="button" class="link-arrow btn-quickview" data-product-id="${escapeHtml(p.id)}">Quick View ↗</button>
            <button type="button" class="btn btn-primary btn-sm btn-enquire-product" data-product-name="${escapeHtml(p.name)}">Enquire</button>
          </div>
        </div>
      </article>`;
  }

  function renderHeroSlidesFromData() {
    const track = $("#sliderTrack");
    if (!track) return;
    const slidesData = productList.filter((p) => p.showInSlider !== false);
    const activeSlides = slidesData.length ? slidesData : productList.slice(0, 3);
    if (!activeSlides.length) return;

    track.innerHTML = activeSlides
      .map((p, i) => {
        const theme = p.slideTheme === "warm" ? " slide--warm" : p.slideTheme === "sky" ? " slide--sky" : " slide--emerald";
        const isFirst = i === 0;
        const tag = p.slideTag || `${String(i + 1).padStart(2, "0")} / Featured`;
        const title = p.slideTitle || "Chroma";
        const accent = p.slideAccent || `${p.name.replace(/^Chroma\s+/i, "")}.`;
        const headingTag = isFirst ? "h1" : "h2";
        const btnClass = p.slideTheme === "emerald" || !p.slideTheme ? "btn-accent" : "btn-primary";
        const chips = (Array.isArray(p.chips) ? p.chips : []).slice(0, 4);
        const fitClass = p.imageFit === "contain" ? " contain" : "";
        const pill = p.slidePill || p.badge || p.subtitle || "";
        const capSmall = p.slideCaptionSmall || "Chroma Paints";
        const capTitle = p.slideCaptionTitle || p.name;
        const capSub = p.slideCaptionSub || p.price || p.subtitle || "";

        return `
          <div class="slide${theme}${isFirst ? " active" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${activeSlides.length}: ${escapeHtml(p.name)}"${isFirst ? "" : ' aria-hidden="true"'}>
            <div class="container slide-grid">
              <div>
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">
                  <span class="eyebrow">${escapeHtml(p.subtitle || p.badge || "Chroma Paints")}</span>
                  <span class="slide-index">${escapeHtml(tag)}</span>
                </div>
                <${headingTag} class="hero-title">${escapeHtml(title)}<br><em>${escapeHtml(accent)}</em></${headingTag}>
                <p class="hero-desc">${escapeHtml(p.description)}</p>
                ${chips.length ? `<div class="slide-feature-row">${chips.map((c) => `<span class="slide-chip">${escapeHtml(c)}</span>`).join("")}</div>` : ""}
                <div class="hero-cta-row">
                  <a class="btn ${btnClass} btn-lg" href="products.html#${escapeHtml(p.id)}">
                    View ${escapeHtml(p.name.replace(/^Chroma\s+/i, ""))}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
                  </a>
                  <a class="btn btn-secondary btn-lg" href="contact.html?product=${encodeURIComponent(p.name)}">
                    Enquire Now
                  </a>
                </div>
              </div>
              <div class="hero-visual">
                ${pill ? `<div class="hero-float-pill">${escapeHtml(pill)}</div>` : ""}
                <div class="slide-photo-frame${fitClass}">
                  <img src="${escapeHtml(p.image || "assets/easy-glow.png")}" alt="${escapeHtml(p.name)}">
                </div>
                <div class="slide-caption-card">
                  <small>${escapeHtml(capSmall)}</small>
                  <strong>${escapeHtml(capTitle)}</strong>
                  <span>${escapeHtml(capSub)}</span>
                </div>
              </div>
            </div>
          </div>`;
      })
      .join("");
  }

  function renderProductGrids() {
    const featuredEl = $("#featuredProductsGrid");
    if (featuredEl) {
      const featured = productList.filter((p) => p.featured !== false);
      featuredEl.innerHTML = featured.map((p, i) => buildProductCardHtml(p, i)).join("");
    }

    const catalogEl = $("#productsGrid");
    if (catalogEl) {
      catalogEl.innerHTML = productList.map((p, i) => buildProductCardHtml(p, i)).join("");
    }

    const filterBar = $("#productFilterBar");
    if (filterBar) {
      const total = productList.length;
      const emCount = productList.filter((p) => p.category === "emulsion").length;
      const prCount = productList.filter((p) => p.category === "primer").length;
      const allBtn = filterBar.querySelector('[data-filter="all"]');
      const emBtn = filterBar.querySelector('[data-filter="emulsion"]');
      const prBtn = filterBar.querySelector('[data-filter="primer"]');
      if (allBtn) allBtn.textContent = `All Products (${total})`;
      if (emBtn) emBtn.textContent = `Interior & Exterior Emulsion (${emCount})`;
      if (prBtn) prBtn.textContent = `Surface Preparation / Primer (${prCount})`;
    }

    const footerList = $("#footerProductsList");
    if (footerList && productList.length) {
      footerList.innerHTML = productList
        .map((p) => `<li><a href="products.html#${escapeHtml(p.id)}">${escapeHtml(p.name)}</a></li>`)
        .join("");
    }

    bindProductCardButtons();
  }

  function renderContactProductOptions() {
    const select = $("#fieldProduct");
    if (!select || !productList.length) return;
    const prev = select.value;
    select.innerHTML =
      `<option value="General Enquiry">General Enquiry / All Products</option>` +
      productList
        .map(
          (p) =>
            `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}${p.subtitle ? ` (${escapeHtml(p.subtitle)})` : ""}</option>`
        )
        .join("");
    if (prev) {
      for (const opt of select.options) {
        if (opt.value === prev) {
          select.value = prev;
          break;
        }
      }
    }
  }

  let sliderCleanup = null;
  async function loadLiveProductsFromBackend() {
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (!res.ok) return;
      const fresh = await res.json();
      if (!Array.isArray(fresh) || !fresh.length) return;
      productList = fresh;
      indexProductsMap(productList);
      renderHeroSlidesFromData();
      initHeroSlider();
      renderProductGrids();
      renderContactProductOptions();
      hydrateContactDraftAndUrl();
    } catch {
      // Backend unreachable; keep offline data/products-data.js snapshot
    }
  }

  /* Wall System Layers */
  const SYSTEM_LAYERS = {
    1: {
      tag: "Layer 01 / Foundation",
      title: "Start with Chroma White Primer",
      desc: "Clean, sealed walls are the quiet secret behind every lasting paint job. Chroma White Primer is a water thinnable interior cement primer built for better adhesion, long-lasting support, and low-VOC preparation."
    },
    2: {
      tag: "Layer 02 / Smooth Beauty",
      title: "Dress walls with Easy Glow",
      desc: "Chroma Easy Glow Interior & Exterior Emulsion brings high coverage, low odour comfort, washable care, and long-lasting richness across interior rooms and exterior walls."
    },
    3: {
      tag: "Layer 03 / Premium Shine",
      title: "Elevate with Premium Easy Lite",
      desc: "For an elevated finish with stain resistance and eco-friendly peace of mind, Chroma Premium Easy Lite delivers a smooth finish, long-lasting shine, and Low VOC protection."
    }
  };

  /* ------------------------------------------------------------------------
     Helpers & Safe Storage
     ------------------------------------------------------------------------ */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage restrictions in private mode / restricted file origins
    }
  }

  function removeKey(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function copyToClipboard(text, label) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`${label} copied`),
        () => fallbackCopy(text, label)
      );
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(`${label} copied`);
    } catch {
      showToast(`${label}: ${text}`);
    }
    ta.remove();
  }

  function openWhatsApp(message) {
    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  /* Restore persisted shade shortlist */
  function loadSavedShades() {
    const stored = readJSON(STORAGE_SHADES_KEY, null);
    if (Array.isArray(stored)) {
      const valid = stored.filter((s) => s && typeof s.id === "string" && typeof s.hex === "string");
      return valid.slice(0, 4);
    }
    return [PALETTES.botanical.shades[0]];
  }

  let activePaletteKey = "botanical";
  let activeShade = PALETTES.botanical.shades[0];
  let savedShades = loadSavedShades();
  let briefState = {
    scope: "interior",
    condition: "repaint",
    areas: ["Living Room"]
  };

  function persistSavedShades() {
    writeJSON(STORAGE_SHADES_KEY, savedShades);
  }

  function navigateToContactWithDraft(productName, message) {
    const form = $("#enquiryForm");
    if (form) {
      applyEnquiryDraft({ product: productName, message });
      $("#contact")?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => $("#fieldName")?.focus({ preventScroll: true }), 550);
      return;
    }
    writeJSON(STORAGE_DRAFT_KEY, { product: productName || "", message: message || "" });
    window.location.href = "contact.html#enquiry";
  }

  function applyEnquiryDraft(draft) {
    if (!draft) return;
    const productSelect = $("#fieldProduct");
    const msg = $("#fieldMessage");
    if (productSelect && draft.product) {
      for (const opt of productSelect.options) {
        if (opt.value === draft.product) {
          productSelect.value = draft.product;
          break;
        }
      }
    }
    if (msg && draft.message) {
      msg.value = draft.message;
    }
  }

  /* ------------------------------------------------------------------------
     Header Scroll State, Progress Bar & Scroll Reveal
     ------------------------------------------------------------------------ */
  const header = $("#siteHeader");
  const progressBar = $("#scrollProgress");

  function handleScroll() {
    const y = window.scrollY || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, (y / maxScroll) * 100)}%`;
    }
    if (header) {
      header.classList.toggle("scrolled", y > 24);
    }
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" }
    );
    $$(".reveal").forEach((el) => revealObserver.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("in-view"));
  }

  /* ------------------------------------------------------------------------
     Mobile Slide Drawer
     ------------------------------------------------------------------------ */
  const menuToggle = $("#menuToggle");
  const mobileDrawer = $("#mobileDrawer");
  const drawerBackdrop = $("#drawerBackdrop");
  const drawerClose = $("#drawerClose");

  function setDrawerOpen(open) {
    if (!mobileDrawer || !drawerBackdrop) return;
    mobileDrawer.classList.toggle("open", open);
    drawerBackdrop.classList.toggle("open", open);
    mobileDrawer.setAttribute("aria-hidden", String(!open));
    if (menuToggle) menuToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("no-scroll", open);
  }

  if (menuToggle) menuToggle.addEventListener("click", () => setDrawerOpen(true));
  if (drawerClose) drawerClose.addEventListener("click", () => setDrawerOpen(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", () => setDrawerOpen(false));
  $$("#mobileDrawer a").forEach((a) => a.addEventListener("click", () => setDrawerOpen(false)));

  /* ------------------------------------------------------------------------
     Home Hero Sliding Window (Carousel)
     ------------------------------------------------------------------------ */
  function initHeroSlider() {
    const slider = $("#heroSlider");
    if (!slider) return;

    const track = $("#sliderTrack");
    const slides = $$(".slide", slider);
    const prevBtn = $("#sliderPrev");
    const nextBtn = $("#sliderNext");
    const dotsWrap = $("#sliderDots");
    const counterEl = $("#sliderCounter");
    const pauseBtn = $("#sliderPauseBtn");
    const viewport = $("#sliderViewport");

    if (typeof sliderCleanup === "function") {
      sliderCleanup();
      sliderCleanup = null;
    }

    if (!track || slides.length === 0) return;

    const DURATION = 2000;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    slider.style.setProperty("--slide-duration", `${DURATION}ms`);

    let currentIndex = 0;
    let isPaused = prefersReduced;
    let isHoverPaused = false;
    let autoTimer = null;

    // Build indicator dots
    if (dotsWrap) {
      dotsWrap.innerHTML = slides
        .map(
          (_, i) => `
          <button type="button" class="slider-dot${i === 0 ? " active" : ""}" data-slide-to="${i}" aria-label="Go to slide ${i + 1}" aria-current="${i === 0 ? "true" : "false"}">
            <span class="slider-dot-fill"></span>
          </button>`
        )
        .join("");
    }
    const dots = $$(".slider-dot", slider);

    function updatePauseIcon() {
      if (!pauseBtn) return;
      pauseBtn.setAttribute("aria-pressed", String(isPaused));
      pauseBtn.setAttribute("aria-label", isPaused ? "Resume slideshow" : "Pause slideshow");
      pauseBtn.innerHTML = isPaused
        ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
    }

    function restartAutoTimer() {
      clearInterval(autoTimer);
      if (isPaused || isHoverPaused || slides.length <= 1) return;
      autoTimer = setInterval(() => {
        goToSlide(currentIndex + 1);
      }, DURATION);
    }

    function syncProgressAnimation() {
      dots.forEach((dot, idx) => {
        dot.classList.remove("animating");
        if (idx === currentIndex && !isPaused && !prefersReduced) {
          void dot.offsetWidth;
          dot.classList.add("animating");
        }
      });
    }

    function goToSlide(index) {
      const total = slides.length;
      currentIndex = ((index % total) + total) % total;
      track.style.transform = `translate3d(-${currentIndex * 100}%, 0, 0)`;

      slides.forEach((slide, i) => {
        const active = i === currentIndex;
        slide.classList.toggle("active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });

      dots.forEach((dot, i) => {
        const active = i === currentIndex;
        dot.classList.toggle("active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });

      if (counterEl) {
        const cur = String(currentIndex + 1).padStart(2, "0");
        const tot = String(total).padStart(2, "0");
        counterEl.textContent = `${cur} / ${tot}`;
      }

      syncProgressAnimation();
      restartAutoTimer();
    }

    const onPrev = () => goToSlide(currentIndex - 1);
    const onNext = () => goToSlide(currentIndex + 1);
    const onPause = () => {
      isPaused = !isPaused;
      slider.classList.toggle("is-paused", isPaused);
      updatePauseIcon();
      syncProgressAnimation();
      restartAutoTimer();
    };
    const onEnter = () => {
      isHoverPaused = true;
      slider.classList.add("is-paused");
      clearInterval(autoTimer);
    };
    const onLeave = () => {
      isHoverPaused = false;
      slider.classList.toggle("is-paused", isPaused);
      syncProgressAnimation();
      restartAutoTimer();
    };
    const onKey = (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToSlide(currentIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToSlide(currentIndex + 1);
      }
    };

    prevBtn?.addEventListener("click", onPrev);
    nextBtn?.addEventListener("click", onNext);
    pauseBtn?.addEventListener("click", onPause);
    slider.addEventListener("mouseenter", onEnter);
    slider.addEventListener("mouseleave", onLeave);
    slider.addEventListener("keydown", onKey);

    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = Number(dot.dataset.slideTo);
        if (!Number.isNaN(target)) goToSlide(target);
      });
    });

    let startX = 0;
    let startY = 0;
    let tracking = false;
    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
    };
    const onTouchEnd = (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0) goToSlide(currentIndex + 1);
        else goToSlide(currentIndex - 1);
      }
    };
    if (viewport) {
      viewport.addEventListener("touchstart", onTouchStart, { passive: true });
      viewport.addEventListener("touchend", onTouchEnd, { passive: true });
    }

    sliderCleanup = () => {
      clearInterval(autoTimer);
      prevBtn?.removeEventListener("click", onPrev);
      nextBtn?.removeEventListener("click", onNext);
      pauseBtn?.removeEventListener("click", onPause);
      slider.removeEventListener("mouseenter", onEnter);
      slider.removeEventListener("mouseleave", onLeave);
      slider.removeEventListener("keydown", onKey);
      if (viewport) {
        viewport.removeEventListener("touchstart", onTouchStart);
        viewport.removeEventListener("touchend", onTouchEnd);
      }
    };

    updatePauseIcon();
    slider.classList.toggle("is-paused", isPaused);
    goToSlide(0);
  }

  /* ------------------------------------------------------------------------
     Hero Interactive Swatch Switcher (Slide 1)
     ------------------------------------------------------------------------ */
  const heroBtns = $$(".hero-swatch-btn");
  function applyHeroShade(hex, arch, name, code) {
    const wall = $("#heroRoomWall");
    const archEl = $("#heroArchWall");
    const chip = $("#heroShadeSwatch");
    const nameEl = $("#heroShadeName");
    const codeEl = $("#heroShadeCode");
    const labelName = $("#heroSwatchLabelName");
    if (wall) wall.setAttribute("fill", hex);
    if (archEl) archEl.setAttribute("fill", arch);
    if (chip) chip.style.background = hex;
    if (nameEl) nameEl.textContent = name;
    if (codeEl) codeEl.textContent = `${code} • ${hex}`;
    if (labelName) labelName.textContent = name;
  }

  heroBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      heroBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      applyHeroShade(btn.dataset.hex, btn.dataset.arch, btn.dataset.name, btn.dataset.code);
    });
  });

  /* ------------------------------------------------------------------------
     Interactive Colour Atelier (Home Page)
     ------------------------------------------------------------------------ */
  const paletteTabsEl = $("#paletteTabs");
  const swatchGridEl = $("#swatchGrid");
  const studioStage = $("#studioStage");

  function renderPaletteTabs() {
    if (!paletteTabsEl) return;
    paletteTabsEl.innerHTML = Object.entries(PALETTES)
      .map(
        ([key, group]) =>
          `<button type="button" class="palette-tab ${key === activePaletteKey ? "active" : ""}" data-palette="${key}" role="tab" aria-selected="${key === activePaletteKey}">${group.label}</button>`
      )
      .join("");

    $$(".palette-tab", paletteTabsEl).forEach((btn) => {
      btn.addEventListener("click", () => {
        activePaletteKey = btn.dataset.palette;
        renderPaletteTabs();
        renderSwatchGrid();
      });
    });
  }

  function renderSwatchGrid() {
    if (!swatchGridEl) return;
    const shades = PALETTES[activePaletteKey].shades;
    swatchGridEl.innerHTML = shades
      .map((s) => {
        const isActive = activeShade.id === s.id;
        const isSaved = savedShades.some((item) => item.id === s.id);
        return `
          <button type="button" class="swatch-card ${isActive ? "active" : ""} ${isSaved ? "saved" : ""}" data-shade-id="${s.id}" aria-label="Preview ${s.name} ${s.code}">
            <div class="swatch-color-block" style="background:${s.hex}">
              <span class="swatch-saved-dot" aria-hidden="true">✓</span>
            </div>
            <div class="swatch-meta">
              <strong>${s.name}</strong>
              <span>${s.code} • ${s.hex}</span>
            </div>
          </button>`;
      })
      .join("");

    $$(".swatch-card", swatchGridEl).forEach((btn) => {
      btn.addEventListener("click", () => {
        const shade = shades.find((item) => item.id === btn.dataset.shadeId);
        if (shade) setActiveShade(shade);
      });
    });
  }

  function setActiveShade(shade) {
    activeShade = shade;

    const intMain = $("#intMainWall");
    const intSide = $("#intSideWall");
    const intArch = $("#intArchFill");
    const intTrim = $("#intTrimBase");
    const intAccent = $("#intAccentVase");
    if (intMain) intMain.setAttribute("fill", shade.hex);
    if (intSide) intSide.setAttribute("fill", shade.side);
    if (intArch) intArch.setAttribute("fill", shade.arch);
    if (intTrim) intTrim.setAttribute("fill", shade.trim.hex);
    if (intAccent) intAccent.setAttribute("fill", shade.accent.hex);

    const extMain = $("#extMainFacade");
    const extSide = $("#extSideFacade");
    const extBand = $("#extUpperBand");
    const extWall = $("#extBoundaryWall");
    const extTrim = $("#extTrim");
    if (extMain) extMain.setAttribute("fill", shade.hex);
    if (extSide) extSide.setAttribute("fill", shade.side);
    if (extBand) extBand.setAttribute("fill", shade.arch);
    if (extWall) extWall.setAttribute("fill", shade.trim.hex);
    if (extTrim) extTrim.setAttribute("fill", shade.trim.hex);

    const chip = $("#activeSwatchChip");
    const nameEl = $("#activeShadeName");
    const codeEl = $("#activeShadeCode");
    const hexEl = $("#activeShadeHex");
    const moodEl = $("#activeShadeMood");
    const trimChip = $("#pairTrimChip");
    const trimName = $("#pairTrimName");
    const accChip = $("#pairAccentChip");
    const accName = $("#pairAccentName");

    if (chip) chip.style.background = shade.hex;
    if (nameEl) nameEl.textContent = shade.name;
    if (codeEl) codeEl.textContent = shade.code;
    if (hexEl) hexEl.textContent = shade.hex;
    if (moodEl) moodEl.textContent = shade.mood;
    if (trimChip) trimChip.style.background = shade.trim.hex;
    if (trimName) trimName.textContent = shade.trim.name;
    if (accChip) accChip.style.background = shade.accent.hex;
    if (accName) accName.textContent = shade.accent.name;

    updateSaveButton();
    renderSwatchGrid();
  }

  function updateSaveButton() {
    const btn = $("#saveShadeBtn");
    if (!btn) return;
    const isSaved = savedShades.some((s) => s.id === activeShade.id);
    btn.textContent = isSaved ? "Saved in palette ✓" : "+ Save to palette";
    btn.classList.toggle("btn-accent", isSaved);
    btn.classList.toggle("btn-primary", !isSaved);
  }

  function toggleSaveActiveShade() {
    const idx = savedShades.findIndex((s) => s.id === activeShade.id);
    if (idx > -1) {
      savedShades.splice(idx, 1);
      showToast(`Removed ${activeShade.name}`);
    } else {
      if (savedShades.length >= 4) {
        showToast("You can shortlist up to 4 shades at once");
        return;
      }
      savedShades.push(activeShade);
      showToast(`Saved ${activeShade.name} to your palette`);
    }
    persistSavedShades();
    updateSaveButton();
    renderSwatchGrid();
    renderSavedPalette();
    updateProjectBrief();
    updateFormPaletteNote();
  }

  function renderSavedPalette() {
    const list = $("#savedPaletteList");
    const count = $("#savedCountBadge");
    if (!list) return;

    if (count) {
      count.textContent = `${savedShades.length} / 4 saved`;
    }

    if (savedShades.length === 0) {
      list.innerHTML = `<span class="saved-empty">Click “Save to palette” on any shade to attach it to your enquiry.</span>`;
      return;
    }

    list.innerHTML = savedShades
      .map(
        (s) => `
        <span class="saved-pill">
          <i style="background:${s.hex}"></i>
          <span>${s.name} (${s.code})</span>
          <button type="button" data-remove-shade="${s.id}" aria-label="Remove ${s.name}">×</button>
        </span>`
      )
      .join("");

    $$("[data-remove-shade]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        savedShades = savedShades.filter((s) => s.id !== btn.dataset.removeShade);
        persistSavedShades();
        updateSaveButton();
        renderSwatchGrid();
        renderSavedPalette();
        updateProjectBrief();
        updateFormPaletteNote();
      });
    });
  }

  $$(".scene-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".scene-tab").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      const target = btn.dataset.scene;
      $("#sceneInterior")?.classList.toggle("active", target === "interior");
      $("#sceneExterior")?.classList.toggle("active", target === "exterior");
    });
  });

  $$(".light-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".light-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (studioStage) studioStage.setAttribute("data-light", btn.dataset.light);
    });
  });

  $("#copyHexBtn")?.addEventListener("click", () => {
    copyToClipboard(`${activeShade.name} (${activeShade.code}) ${activeShade.hex}`, "Shade code");
  });

  $("#saveShadeBtn")?.addEventListener("click", toggleSaveActiveShade);

  $("#clearPaletteBtn")?.addEventListener("click", () => {
    savedShades = [];
    persistSavedShades();
    updateSaveButton();
    renderSwatchGrid();
    renderSavedPalette();
    updateProjectBrief();
    updateFormPaletteNote();
    showToast("Saved palette cleared");
  });

  $("#enquireWithPaletteBtn")?.addEventListener("click", () => {
    const shadeText = savedShades.length
      ? savedShades.map((s) => `${s.name} (${s.code} ${s.hex})`).join(", ")
      : `${activeShade.name} (${activeShade.code})`;
    navigateToContactWithDraft(
      "General Enquiry",
      `I would like to explore these Chroma Paints preview shades: ${shadeText}. Please share matching shade cards and product guidance.`
    );
  });

  /* ------------------------------------------------------------------------
     Product Filter & Quick View Modal (Real Packshots)
     ------------------------------------------------------------------------ */
  $$(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      $$(".product-card").forEach((card) => {
        const categories = (card.dataset.category || "").split(/\s+/);
        const match = filter === "all" || categories.includes(filter);
        card.classList.toggle("hidden", !match);
      });
    });
  });

  const modalOverlay = $("#productModal");
  const modalContent = $("#modalContent");
  const modalClose = $("#modalClose");

  function openProductModal(id) {
    const p = PRODUCTS[id];
    if (!p || !modalOverlay || !modalContent) return;

    const fitClass = p.imageFit === "contain" ? " contain" : "";
    const highlights = Array.isArray(p.highlights) ? p.highlights : [];
    const priceRow =
      p.price || p.packSizes
        ? `<div class="product-price-row" style="margin:0 0 16px">
            ${p.price ? `<span class="product-price-tag">${escapeHtml(p.price)}</span>` : ""}
            ${p.packSizes ? `<span class="product-pack-tag">Packs: ${escapeHtml(p.packSizes)}</span>` : ""}
          </div>`
        : "";

    modalContent.innerHTML = `
      <div class="modal-inner">
        <div class="modal-art modal-art--photo">
          <img class="modal-photo${fitClass}" src="${escapeHtml(p.image || "assets/easy-glow.png")}" alt="${escapeHtml(p.name)} — ${escapeHtml(p.subtitle || "")}">
        </div>
        <div class="modal-copy">
          <span class="product-index">${escapeHtml(p.indexLabel || p.category || "")}</span>
          <h3>${escapeHtml(p.name)}</h3>
          ${priceRow}
          <p>${escapeHtml(p.description)}</p>
          ${highlights.length ? `<ul class="modal-spec-list">${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>` : ""}
          ${p.note ? `<p class="modal-note">${escapeHtml(p.note)}</p>` : ""}
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-sm" id="modalEnquireBtn">Enquire about this product</button>
            <button type="button" class="btn btn-secondary btn-sm" id="modalWaBtn">WhatsApp now</button>
          </div>
        </div>
      </div>`;

    modalOverlay.classList.add("open");
    modalOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");

    $("#modalEnquireBtn")?.addEventListener("click", () => {
      closeModal();
      navigateToContactWithDraft(
        p.name,
        `I am interested in ${p.name} (${p.subtitle || ""}). Please share availability, pack sizes, and product details.`
      );
    });
    $("#modalWaBtn")?.addEventListener("click", () => {
      openWhatsApp(`Hello Chroma Paints, I would like details and availability for ${p.name} (${p.subtitle || ""}).`);
    });
  }

  function closeModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove("open");
    modalOverlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  }

  function bindProductCardButtons() {
    $$(".btn-quickview").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.dataset.productId));
    });
    $$(".btn-enquire-product").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.productName;
        navigateToContactWithDraft(
          name,
          `I am interested in ${name}. Please share availability and product details.`
        );
      });
    });
  }

  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modalOverlay) {
    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      setDrawerOpen(false);
    }
  });

  /* ------------------------------------------------------------------------
     3-Layer Interactive Wall System (About Page)
     ------------------------------------------------------------------------ */
  const sysSteps = $$(".system-step");
  const sysLayers = $$(".sys-layer");

  function setSystemLayer(num) {
    const info = SYSTEM_LAYERS[num];
    if (!info) return;
    sysSteps.forEach((step) => step.classList.toggle("active", step.dataset.layer === String(num)));
    sysLayers.forEach((layer) => {
      const active = layer.dataset.layer === String(num);
      layer.classList.toggle("active", active);
      layer.classList.toggle("dimmed", !active);
    });
    const tag = $("#systemCalloutTag");
    const title = $("#systemCalloutTitle");
    const desc = $("#systemCalloutDesc");
    if (tag) tag.textContent = info.tag;
    if (title) title.textContent = info.title;
    if (desc) desc.textContent = info.desc;
  }

  sysSteps.forEach((step) => {
    step.addEventListener("click", () => setSystemLayer(step.dataset.layer));
  });
  sysLayers.forEach((layer) => {
    layer.addEventListener("click", () => setSystemLayer(layer.dataset.layer));
  });

  /* ------------------------------------------------------------------------
     Smart Project Brief Builder (Products Page)
     ------------------------------------------------------------------------ */
  function updateProjectBrief() {
    const recEl = $("#briefProducts");
    const summaryEl = $("#briefSummaryText");
    const shadesEl = $("#briefShades");
    if (!recEl || !summaryEl || !shadesEl) return;

    const recs = [];
    recs.push({
      name: "Chroma White Primer",
      why:
        briefState.condition === "fresh"
          ? "Essential surface sealing & adhesion on new plaster walls"
          : "Better adhesion and long-lasting foundation for smooth topcoats",
      tag: "Base Coat"
    });

    if (briefState.condition === "stains" || briefState.scope === "both") {
      recs.push({
        name: "Chroma Premium Easy Lite",
        why: "Smooth finish, washable stain resistance & Low VOC eco-friendly formula",
        tag: "Premium"
      });
    }

    if (briefState.scope === "interior" || briefState.scope === "exterior" || briefState.scope === "both") {
      recs.push({
        name: "Chroma Easy Glow",
        why: "High coverage, weather resistant, washable & low odour for interiors and exteriors",
        tag: briefState.scope === "exterior" ? "All-Weather" : "Emulsion"
      });
    }

    const scopeLabel =
      briefState.scope === "both" ? "interior & exterior" : briefState.scope;
    const areaText = briefState.areas.length ? briefState.areas.join(", ") : "general walls";
    const condLabel =
      briefState.condition === "fresh"
        ? "fresh plaster surfaces"
        : briefState.condition === "stains"
        ? "high-traffic stain-prone walls"
        : "repainting existing walls";

    summaryEl.textContent = `Tailored starting point for ${scopeLabel} painting across ${areaText}, prepared for ${condLabel}.`;

    recEl.innerHTML = recs
      .map(
        (r) => `
        <div class="brief-rec-item">
          <div>
            <strong>${r.name}</strong>
            <span>${r.why}</span>
          </div>
          <span class="brief-tag">${r.tag}</span>
        </div>`
      )
      .join("");

    if (savedShades.length) {
      shadesEl.innerHTML = savedShades
        .map(
          (s) => `
          <span class="saved-pill">
            <i style="background:${s.hex}"></i>
            <span>${s.name}</span>
          </span>`
        )
        .join("");
    } else {
      shadesEl.innerHTML = `<span class="saved-empty">No shades shortlisted yet — explore the Colour Atelier on Home.</span>`;
    }
  }

  function buildBriefMessage() {
    const areas = briefState.areas.length ? briefState.areas.join(", ") : "Not specified";
    const scope =
      briefState.scope === "both"
        ? "Interior & Exterior"
        : briefState.scope === "interior"
        ? "Interior"
        : "Exterior";
    const condition =
      briefState.condition === "fresh"
        ? "New Plaster / Fresh Walls"
        : briefState.condition === "stains"
        ? "Stain-Prone / High-Traffic Walls"
        : "Repainting Existing Walls";
    const shades = savedShades.length
      ? savedShades.map((s) => `${s.name} (${s.code})`).join(", ")
      : "Open to recommendations";

    return [
      "Hello Chroma Paints,",
      "I would like guidance on a painting project:",
      `• Project Scope: ${scope}`,
      `• Surface Condition: ${condition}`,
      `• Areas: ${areas}`,
      `• Shortlisted Shades (preview): ${shades}`
    ].join("\n");
  }

  $$("[data-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("[data-scope]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      briefState.scope = btn.dataset.scope;
      updateProjectBrief();
    });
  });

  $$("[data-condition]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("[data-condition]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      briefState.condition = btn.dataset.condition;
      updateProjectBrief();
    });
  });

  $$("[data-area]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.area;
      const idx = briefState.areas.indexOf(val);
      if (idx > -1) {
        if (briefState.areas.length > 1) {
          briefState.areas.splice(idx, 1);
          btn.classList.remove("active");
        }
      } else {
        briefState.areas.push(val);
        btn.classList.add("active");
      }
      updateProjectBrief();
    });
  });

  $("#briefWhatsAppBtn")?.addEventListener("click", () => {
    openWhatsApp(buildBriefMessage());
  });

  $("#briefFillFormBtn")?.addEventListener("click", () => {
    navigateToContactWithDraft(
      "General Enquiry",
      buildBriefMessage().replace("Hello Chroma Paints,\n", "")
    );
  });

  /* ------------------------------------------------------------------------
     Contact Utilities & WhatsApp Enquiry Form (Contact Page)
     ------------------------------------------------------------------------ */
  function updateFormPaletteNote() {
    const box = $("#formPalettePreview");
    if (!box) return;
    if (savedShades.length === 0) {
      box.classList.remove("visible");
      box.innerHTML = "";
      return;
    }
    box.classList.add("visible");
    box.innerHTML = `
      <strong>Attached preview shades (${savedShades.length})</strong>
      <div class="saved-pills">
        ${savedShades
          .map(
            (s) =>
              `<span class="saved-pill" style="background:#fff;border-color:rgba(24,59,48,.16);color:#142c24"><i style="background:${s.hex};border-color:rgba(0,0,0,.1)"></i><span>${s.name} (${s.code})</span></span>`
          )
          .join("")}
      </div>`;
  }

  $("#copyPhoneBtn")?.addEventListener("click", () => copyToClipboard(PHONE_DISPLAY, "Phone number"));
  $("#copyAddressBtn")?.addEventListener("click", () => copyToClipboard(ADDRESS_TEXT, "Address"));

  function hydrateContactDraftAndUrl() {
    const draft = readJSON(STORAGE_DRAFT_KEY, null);
    if (draft) {
      applyEnquiryDraft(draft);
      removeKey(STORAGE_DRAFT_KEY);
    }

    try {
      const params = new URLSearchParams(window.location.search);
      const paramProduct = params.get("product");
      if (paramProduct) {
        applyEnquiryDraft({
          product: paramProduct,
          message:
            $("#fieldMessage")?.value.trim() ||
            `I am interested in ${paramProduct}. Please share availability and product details.`
        });
      }
    } catch {
      // Ignore URL parsing errors
    }
  }

  const enquiryForm = $("#enquiryForm");
  if (enquiryForm) {
    renderContactProductOptions();
    hydrateContactDraftAndUrl();

    enquiryForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("#fieldName").value.trim();
      const phone = $("#fieldPhone").value.trim();
      const product = $("#fieldProduct").value;
      const message = $("#fieldMessage").value.trim();
      const status = $("#formStatus");

      if (name.length < 2) {
        status.textContent = "Please enter your name.";
        status.classList.add("error");
        $("#fieldName").focus();
        return;
      }

      const digits = phone.replace(/\D/g, "");
      if (digits.length < 10) {
        status.textContent = "Please enter a valid 10-digit phone number.";
        status.classList.add("error");
        $("#fieldPhone").focus();
        return;
      }

      status.classList.remove("error");
      status.textContent = "Opening WhatsApp with your enquiry...";

      const shadeNames = savedShades.length
        ? savedShades.map((s) => `${s.name} (${s.code})`).join(", ")
        : "";
      const shadeLine = shadeNames ? `\nShortlisted Preview Shades: ${shadeNames}` : "";

      const localEnquiry = {
        id: "loc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
        createdAt: new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }),
        name,
        phone,
        product,
        shades: shadeNames,
        message: message || "Please contact me regarding your paint products."
      };

      const saveLocalEnquiry = () => {
        const existing = readJSON(STORAGE_ENQUIRIES_KEY, []);
        const next = [localEnquiry].concat(Array.isArray(existing) ? existing : []);
        writeJSON(STORAGE_ENQUIRIES_KEY, next);
      };

      // Save enquiry to backend when server is running, otherwise save locally for Admin Panel
      if (window.location.protocol === "http:" || window.location.protocol === "https:") {
        fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(localEnquiry)
        })
          .then((res) => {
            if (!res.ok) saveLocalEnquiry();
          })
          .catch(() => saveLocalEnquiry());
      } else {
        saveLocalEnquiry();
      }

      const fullMsg = [
        "Hello Chroma Paints,",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Product Interest: ${product}`,
        shadeLine ? shadeLine.trim() : null,
        `Enquiry: ${message || "Please contact me regarding your paint products."}`
      ]
        .filter(Boolean)
        .join("\n");

      openWhatsApp(fullMsg);
      showToast("WhatsApp enquiry prepared");
    });
  }

  /* ------------------------------------------------------------------------
     Initialize Everything Present on Current Page
     ------------------------------------------------------------------------ */
  const yearEl = $("#currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  renderHeroSlidesFromData();
  initHeroSlider();
  renderProductGrids();
  renderPaletteTabs();
  if (paletteTabsEl || swatchGridEl) {
    setActiveShade(activeShade);
  }
  renderSavedPalette();
  if (sysSteps.length || sysLayers.length) {
    setSystemLayer(1);
  }
  updateProjectBrief();
  updateFormPaletteNote();
  loadLiveProductsFromBackend();
})();
