import { CONFIG } from "./config.js";
import { initAnimations } from "./animations.js";

/**
 * Create a <picture> element from a config image manifest entry.
 */
function createPictureElement(imgData, { eager = false, className = "" } = {}) {
  const picture = document.createElement("picture");
  if (className) picture.className = className;

  if (imgData.mobileSrc) {
    const mobileSource = document.createElement("source");
    mobileSource.media = "(max-width: 767px)";
    mobileSource.srcset = imgData.mobileSrc;
    picture.appendChild(mobileSource);
  }

  if (imgData.avif) {
    const avifSource = document.createElement("source");
    avifSource.type = "image/avif";
    avifSource.srcset = imgData.avif;
    picture.appendChild(avifSource);
  }

  if (imgData.webp) {
    const webpSource = document.createElement("source");
    webpSource.type = "image/webp";
    webpSource.srcset = imgData.webp;
    picture.appendChild(webpSource);
  }

  const img = document.createElement("img");
  img.src = imgData.src;
  img.alt = imgData.alt || "";
  img.width = imgData.width || 1200;
  img.height = imgData.height || 900;
  img.decoding = "async";

  if (eager) {
    img.setAttribute("fetchpriority", "high");
  } else {
    img.loading = "lazy";
  }

  picture.appendChild(img);
  return picture;
}

/**
 * Hydrate single-source-of-truth restaurant text & link bindings.
 */
function hydrateFacts() {
  const { restaurant } = CONFIG;

  document.querySelectorAll("[data-bind]").forEach((el) => {
    const key = el.getAttribute("data-bind");
    if (key && restaurant[key] !== undefined) {
      el.textContent = String(restaurant[key]);
    }
  });

  document.querySelectorAll("[data-bind-href]").forEach((el) => {
    const key = el.getAttribute("data-bind-href");
    if (key && restaurant[key]) {
      el.setAttribute("href", restaurant[key]);
    }
  });

  const menuHref =
    restaurant.menuPdfUrl && restaurant.menuPdfUrl.trim() !== ""
      ? restaurant.menuPdfUrl
      : `${restaurant.whatsappHref}?text=${encodeURIComponent(
          "Hi, could you share the menu?"
        )}`;

  document.querySelectorAll("[data-full-menu-link]").forEach((el) => {
    el.setAttribute("href", menuHref);
  });

  document.querySelectorAll("[data-slot]").forEach((figure) => {
    const slotKey = figure.getAttribute("data-slot");
    const slotData = CONFIG.images[slotKey];
    if (!slotData) return;
    const oldPicture = figure.querySelector("picture");
    const newPicture = createPictureElement(slotData);
    if (oldPicture) {
      oldPicture.replaceWith(newPicture);
    }
  });

  const yearEl = document.querySelector("[data-current-year]");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

/**
 * 03 Signature Menu + Accessible Category Filter
 */
function initMenu() {
  const filterWrap = document.querySelector("[data-menu-filters]");
  const grid = document.querySelector("[data-menu-grid]");
  if (!filterWrap || !grid) return;

  let activeCategory = CONFIG.menu.categories[0] || "All";

  function renderFilters() {
    filterWrap.textContent = "";
    CONFIG.menu.categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "menu-filter__btn";
      btn.textContent = cat;
      btn.setAttribute("aria-pressed", String(cat === activeCategory));
      btn.addEventListener("click", () => {
        if (activeCategory === cat) return;
        activeCategory = cat;
        renderFilters();
        renderItems();
      });
      filterWrap.appendChild(btn);
    });
  }

  function renderItems() {
    grid.textContent = "";
    const filtered =
      activeCategory === "All"
        ? CONFIG.menu.items
        : CONFIG.menu.items.filter((item) =>
            item.categories.includes(activeCategory)
          );

    filtered.forEach((item) => {
      const card = document.createElement("article");
      card.className = "menu-card";

      const frame = document.createElement("figure");
      frame.className = "media-frame menu-card__media";
      frame.appendChild(createPictureElement(item.image));

      const body = document.createElement("div");
      body.className = "menu-card__body";

      const header = document.createElement("div");
      header.className = "menu-card__header";

      const title = document.createElement("h3");
      title.className = "menu-card__title";
      title.textContent = item.name;
      header.appendChild(title);

      if (item.popular) {
        const tag = document.createElement("span");
        tag.className = "menu-card__tag";
        tag.textContent = "Popular";
        header.appendChild(tag);
      }

      const desc = document.createElement("p");
      desc.className = "menu-card__desc";
      desc.textContent = item.description;

      body.appendChild(header);
      body.appendChild(desc);

      if (item.price && String(item.price).trim() !== "") {
        const price = document.createElement("p");
        price.className = "menu-card__price";
        price.textContent = item.price;
        body.appendChild(price);
      }

      card.appendChild(frame);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  renderFilters();
  renderItems();
}

/**
 * 04 Dark Circular-Plate Experience Showcase
 */
function initExperience() {
  const tabsWrap = document.querySelector("[data-experience-tabs]");
  const titleEl = document.querySelector("[data-exp-title]");
  const descEl = document.querySelector("[data-exp-desc]");
  const plateImg = document.querySelector("[data-exp-plate-img]");
  if (!tabsWrap || !titleEl || !descEl || !plateImg) return;

  let activeIdx = 0;

  function render() {
    tabsWrap.textContent = "";
    CONFIG.experiences.forEach((exp, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = "experience__tab";
      btn.textContent = exp.title;
      btn.setAttribute("aria-selected", String(idx === activeIdx));
      btn.addEventListener("click", () => {
        if (activeIdx === idx) return;
        activeIdx = idx;
        render();
      });
      tabsWrap.appendChild(btn);
    });

    const active = CONFIG.experiences[activeIdx];
    if (active) {
      titleEl.textContent = active.title;
      descEl.textContent = active.description;
      plateImg.src = active.image.src;
      plateImg.alt = active.image.alt;
      plateImg.width = active.image.width;
      plateImg.height = active.image.height;
    }
  }

  render();
}

/**
 * 06 Gallery & Accessible Native <dialog> Lightbox
 */
function initGallery() {
  const grid = document.querySelector("[data-gallery-grid]");
  const dialog = document.querySelector("[data-lightbox]");
  if (!grid || !dialog) return;

  const imgEl = dialog.querySelector("[data-lightbox-img]");
  const captionEl = dialog.querySelector("[data-lightbox-caption]");
  const counterEl = dialog.querySelector("[data-lightbox-counter]");
  const closeBtn = dialog.querySelector("[data-lightbox-close]");
  const prevBtn = dialog.querySelector("[data-lightbox-prev]");
  const nextBtn = dialog.querySelector("[data-lightbox-next]");
  const stageEl = dialog.querySelector("[data-lightbox-stage]");

  let currentIndex = 0;
  let lastTrigger = null;

  function preloadNeighbor(index) {
    const total = CONFIG.gallery.length;
    const nextItem = CONFIG.gallery[(index + 1) % total];
    const prevItem = CONFIG.gallery[(index - 1 + total) % total];
    [nextItem, prevItem].forEach((entry) => {
      if (entry?.image?.src) {
        const pre = new Image();
        pre.src = entry.image.src;
      }
    });
  }

  function showSlide(index) {
    const total = CONFIG.gallery.length;
    currentIndex = (index + total) % total;
    const item = CONFIG.gallery[currentIndex];
    if (!item) return;

    imgEl.src = item.image.src;
    imgEl.alt = item.image.alt;
    imgEl.width = item.image.width;
    imgEl.height = item.image.height;
    captionEl.textContent = item.caption;
    counterEl.textContent = `${currentIndex + 1} / ${total}`;
    preloadNeighbor(currentIndex);
  }

  function openLightbox(index, triggerEl) {
    lastTrigger = triggerEl;
    showSlide(index);
    document.body.classList.add("is-scroll-locked");
    dialog.showModal();
    closeBtn.focus();
  }

  function closeLightbox() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener("close", () => {
    document.body.classList.remove("is-scroll-locked");
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeLightbox();
  });

  closeBtn.addEventListener("click", closeLightbox);
  prevBtn.addEventListener("click", () => showSlide(currentIndex - 1));
  nextBtn.addEventListener("click", () => showSlide(currentIndex + 1));

  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showSlide(currentIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      showSlide(currentIndex + 1);
    }
  });

  let touchStartX = 0;
  stageEl.addEventListener(
    "touchstart",
    (e) => {
      touchStartX = e.changedTouches[0].clientX;
    },
    { passive: true }
  );
  stageEl.addEventListener(
    "touchend",
    (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        showSlide(dx > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    },
    { passive: true }
  );

  grid.textContent = "";
  CONFIG.gallery.forEach((item, idx) => {
    const figure = document.createElement("figure");
    figure.className = "gallery-item";
    figure.setAttribute("data-reveal", "");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-item__btn";
    btn.setAttribute("aria-label", `Open image: ${item.caption}`);
    btn.addEventListener("click", () => openLightbox(idx, btn));

    const frame = document.createElement("div");
    frame.className = "media-frame gallery-item__media";
    frame.appendChild(createPictureElement(item.image));

    const cap = document.createElement("figcaption");
    cap.className = "gallery-item__caption";

    const catSpan = document.createElement("span");
    catSpan.textContent = item.category;
    const textSpan = document.createElement("span");
    textSpan.textContent = "View";
    cap.appendChild(catSpan);
    cap.appendChild(textSpan);

    btn.appendChild(frame);
    figure.appendChild(btn);
    figure.appendChild(cap);
    grid.appendChild(figure);
  });
}

/**
 * 07 Reviews (only supplied excerpts)
 */
function initReviews() {
  const list = document.querySelector("[data-reviews-list]");
  if (!list) return;
  list.textContent = "";

  CONFIG.reviews.forEach((quoteText) => {
    const block = document.createElement("blockquote");
    block.className = "review-quote";

    const p = document.createElement("p");
    p.className = "review-quote__text";
    p.textContent = `“${quoteText}”`;

    const footer = document.createElement("footer");
    footer.className = "review-quote__source";
    footer.textContent = "Google Review Excerpt";

    block.appendChild(p);
    block.appendChild(footer);
    list.appendChild(block);
  });
}

/**
 * Lazy-load Google Maps iframe when Reviews & Map section nears viewport
 */
function initLazyMap() {
  const iframe = document.querySelector("[data-map-iframe]");
  const container = document.querySelector("[data-map-container]");
  if (!iframe || !container) return;

  const loadMap = () => {
    if (!iframe.src) {
      iframe.src = CONFIG.restaurant.mapsEmbedUrl;
    }
  };

  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadMap();
          obs.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    obs.observe(container);
  } else {
    loadMap();
  }
}

/**
 * Sticky Navigation + Mobile Full-Screen Drawer + Floating Bar
 */
function initNavigation() {
  const header = document.querySelector("[data-site-header]");
  const hero = document.querySelector("#home");
  const footer = document.querySelector(".site-footer");
  const floatingBar = document.querySelector("[data-floating-bar]");
  const burger = document.querySelector("[data-nav-toggle]");
  const drawer = document.querySelector("[data-mobile-drawer]");

  if (header && hero && "IntersectionObserver" in window) {
    const headerObs = new IntersectionObserver(
      ([entry]) => {
        header.classList.toggle("is-scrolled", !entry.isIntersecting);
      },
      { threshold: 0.08, rootMargin: "-76px 0px 0px 0px" }
    );
    headerObs.observe(hero);
  } else if (header) {
    window.addEventListener(
      "scroll",
      () => header.classList.toggle("is-scrolled", window.scrollY > 40),
      { passive: true }
    );
  }

  if (floatingBar && hero && footer && "IntersectionObserver" in window) {
    let pastHero = false;
    let atFooter = false;
    const syncBar = () => {
      floatingBar.classList.toggle("is-visible", pastHero && !atFooter);
    };
    const heroObs = new IntersectionObserver(
      ([entry]) => {
        pastHero = !entry.isIntersecting;
        syncBar();
      },
      { threshold: 0.05 }
    );
    const footerObs = new IntersectionObserver(
      ([entry]) => {
        atFooter = entry.isIntersecting;
        syncBar();
      },
      { threshold: 0.05 }
    );
    heroObs.observe(hero);
    footerObs.observe(footer);
  }

  if (burger && drawer) {
    const closeDrawer = () => {
      if (drawer.open) drawer.close();
    };

    burger.addEventListener("click", () => {
      burger.setAttribute("aria-expanded", "true");
      document.body.classList.add("is-scroll-locked");
      drawer.showModal();
    });

    drawer.addEventListener("close", () => {
      burger.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-scroll-locked");
      burger.focus();
    });

    drawer.querySelectorAll("[data-drawer-close], [data-drawer-link]").forEach((el) => {
      el.addEventListener("click", closeDrawer);
    });
  }
}

/**
 * Lazy-load booking module on first interaction or when #reserve nears viewport.
 */
function initBookingLazyLoader() {
  const inlineMount = document.querySelector('[data-booking-mount="inline"]');
  const dialogMount = document.querySelector('[data-booking-mount="dialog"]');
  const dialog = document.querySelector("[data-booking-dialog]");
  const closeBtn = document.querySelector("[data-booking-close]");
  const triggers = document.querySelectorAll("[data-open-booking]");

  let bookingPromise = null;
  let lastTrigger = null;

  function loadBookingModule() {
    if (!bookingPromise) {
      bookingPromise = import("./booking.js").then((mod) => {
        mod.initBooking({
          inlineMount,
          dialogMount,
          dialog,
        });
        return mod;
      });
    }
    return bookingPromise;
  }

  if (dialog && closeBtn) {
    const closeDialog = () => {
      if (dialog.open) dialog.close();
    };

    closeBtn.addEventListener("click", closeDialog);
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) closeDialog();
    });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("is-scroll-locked");
      if (lastTrigger && typeof lastTrigger.focus === "function") {
        lastTrigger.focus();
      }
    });
  }

  triggers.forEach((btn) => {
    btn.addEventListener("pointerenter", loadBookingModule, { once: true });
    btn.addEventListener("focus", loadBookingModule, { once: true });
    btn.addEventListener("click", async () => {
      lastTrigger = btn;
      const mod = await loadBookingModule();
      if (dialog) {
        document.body.classList.add("is-scroll-locked");
        dialog.showModal();
        mod.focusDialogStart();
      }
    });
  });

  if (inlineMount && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadBookingModule();
          obs.disconnect();
        }
      },
      { rootMargin: "320px" }
    );
    obs.observe(inlineMount);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  hydrateFacts();
  initNavigation();
  initMenu();
  initExperience();
  initGallery();
  initReviews();
  initLazyMap();
  initBookingLazyLoader();
  initAnimations();
});
