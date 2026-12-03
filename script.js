document.documentElement.classList.add("js");

const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-button]");
const menu = document.querySelector("[data-menu]");
const progress = document.querySelector("[data-progress]");
const mapEnableButton = document.querySelector("[data-map-enable]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const updateScrollState = () => {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = window.scrollY / max;

  header?.classList.toggle("is-scrolled", window.scrollY > 18);
  progress?.style.setProperty("transform", `scaleX(${ratio})`);

  if (!reducedMotion) {
    document.querySelectorAll("[data-parallax]").forEach((element) => {
      const rect = element.parentElement.getBoundingClientRect();
      const offset = (rect.top - window.innerHeight * 0.5) * -0.045;
      element.style.setProperty("--parallax", `${offset.toFixed(2)}px`);
    });
  }
};

updateScrollState();
window.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", updateScrollState);

menuButton?.addEventListener("click", () => {
  const isOpen = menu?.classList.toggle("is-open") ?? false;
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

menu?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menu.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

mapEnableButton?.addEventListener("click", () => {
  mapEnableButton.closest(".map-wrap")?.classList.add("is-map-active");
});

const trackAnalyticsEvent = (eventName, params = {}) => {
  window.GPCTrack?.(eventName, { placement: params.event_label || '', whatsapp_action: params.whatsapp_action || '', page_path: location.pathname });
};

document.querySelectorAll("[data-ga-event]").forEach((element) => {
  element.addEventListener("click", () => {
    const eventPayload = {
      event_label: element.dataset.gaLabel || element.textContent.trim(),
      link_url: element.href || "",
      link_text: element.textContent.trim().replace(/\s+/g, " "),
    };

    trackAnalyticsEvent(element.dataset.gaEvent, eventPayload);

    if (element.href?.includes("wa.me/") && element.dataset.gaEvent !== "click_whatsapp") {
      trackAnalyticsEvent("click_whatsapp", {
        ...eventPayload,
        whatsapp_action: element.dataset.gaEvent,
      });
    }
  });
});

const storyData = [
  {
    id: "torneos",
    media: "story-media-torneos",
    category: "Torneos",
    title: "Torneos en el club",
    description: "Te pasamos fechas y categor\u00edas por WhatsApp.",
    points: ["Consult\u00e1 en qu\u00e9 categor\u00eda te pod\u00e9s anotar"],
  },
  {
    id: "clases",
    media: "story-media-clases",
    category: "Clases",
    title: "Clases para tu nivel",
    description: "Profesores especializados para todos los niveles.",
    points: ["Contanos tu nivel", "Te pasamos los horarios"],
  },
  {
    id: "after",
    media: "story-media-after",
    category: "After p\u00e1del",
    title: "Despu\u00e9s del partido, asado",
    description: "Tercer tiempo de lunes a viernes. Reserv\u00e1s con un d\u00eda de anticipaci\u00f3n.",
    points: ["Vac\u00edo y matambre", "Costilla y vac\u00edo", "Costilla y entra\u00f1a", "Con entrada, bebida y postre"],
  },
  {
    id: "comunidad",
    media: "story-media-comunidad",
    category: "Comunidad",
    title: "La gente que hace el club",
    description: "Jugadores que entrenan ac\u00e1 y despu\u00e9s se quedan en el bar.",
    points: ["M\u00e1s de 3.500 jugadores"],
  },
  {
    id: "eventos",
    media: "story-media-eventos",
    category: "Eventos",
    title: "Tu cumple o el de la empresa",
    description: "Hasta 120 personas en la terraza con parrillero.",
    points: ["Sin m\u00ednimo de personas", "Pod\u00e9s sumar canchas"],
  },
  {
    id: "club",
    media: "story-media-club",
    category: "El club",
    title: "Cuatro canchas indoor",
    description: "Y un bar de 500 m\u00b2 en dos plantas.",
    points: ["Estacionamiento cubierto gratis"],
  },
];

const storiesViewer = document.querySelector("[data-stories-viewer]");
const storiesMedia = document.querySelector("[data-stories-media]");
const storiesCategory = document.querySelector("[data-stories-category]");
const storiesTitle = document.querySelector("[data-stories-title]");
const storiesDescription = document.querySelector("[data-stories-description]");
const storiesPoints = document.querySelector("[data-stories-points]");
const storiesThumbs = document.querySelector("[data-stories-thumbs]");
const storiesClose = document.querySelector("[data-stories-close]");
const storiesPrev = document.querySelector("[data-stories-prev]");
const storiesNext = document.querySelector("[data-stories-next]");
let activeStoryIndex = 0;
let storyTouchStart = 0;
let storyTouchStartY = 0;
let storyPointerStart = 0;
let activeStoryTrigger = null;

const handleStorySwipe = (delta) => {
  if (Math.abs(delta) < 48) return;
  renderStory(activeStoryIndex + (delta < 0 ? 1 : -1));
};

const renderStory = (index) => {
  if (!storiesViewer || !storiesMedia) return;
  activeStoryIndex = (index + storyData.length) % storyData.length;
  const story = storyData[activeStoryIndex];

  storiesViewer.classList.add("is-changing");
  window.setTimeout(() => storiesViewer.classList.remove("is-changing"), 160);

  storiesMedia.className = `stories-media ${story.media}`;
  if (storiesCategory) storiesCategory.textContent = story.category;
  if (storiesTitle) storiesTitle.textContent = story.title;
  if (storiesDescription) storiesDescription.textContent = story.description;
  if (storiesPoints) {
    storiesPoints.innerHTML = "";
    story.points.forEach((point) => {
      const item = document.createElement("li");
      item.textContent = point;
      storiesPoints.appendChild(item);
    });
  }

  let serviceLink = document.querySelector("[data-story-service]");
  const destinations = { eventos: "/eventos/", after: "/bar/", clases: "/padel/", torneos: "/padel/" };
  if (!serviceLink && storiesDescription) {
    serviceLink = document.createElement("a");
    serviceLink.dataset.storyService = "";
    serviceLink.className = "commercial-inline";
    storiesDescription.parentElement.appendChild(serviceLink);
  }
  if (serviceLink) {
    serviceLink.hidden = !destinations[story.id];
    serviceLink.href = destinations[story.id] || "#";
    serviceLink.textContent = "Conocé la propuesta y consultá →";
  }

  storiesThumbs?.querySelectorAll("button").forEach((button, thumbIndex) => {
    button.classList.toggle("is-active", thumbIndex === activeStoryIndex);
    button.setAttribute("aria-current", thumbIndex === activeStoryIndex ? "true" : "false");
  });
};

if (storiesViewer && storiesThumbs) {
  storyData.forEach((story, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `Ver ${story.category}`);
    button.addEventListener("click", () => renderStory(index));
    storiesThumbs.appendChild(button);
  });

  document.querySelectorAll("[data-story-open]").forEach((button) => {
    button.addEventListener("click", () => {
      activeStoryTrigger = button;
      const index = storyData.findIndex((story) => story.id === button.getAttribute("data-story-open"));
      renderStory(index >= 0 ? index : 0);
      storiesViewer.classList.add("is-open");
      storiesViewer.setAttribute("aria-hidden", "false");
      document.body.classList.add("stories-open");
      storiesClose?.focus();
    });
  });

  const closeStories = () => {
    storiesViewer.classList.remove("is-open");
    storiesViewer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("stories-open");
    activeStoryTrigger?.focus();
  };

  storiesClose?.addEventListener("click", closeStories);
  storiesViewer.addEventListener("click", (event) => {
    if (event.target === storiesViewer) closeStories();
  });
  storiesPrev?.addEventListener("click", () => renderStory(activeStoryIndex - 1));
  storiesNext?.addEventListener("click", () => renderStory(activeStoryIndex + 1));
  storiesViewer.addEventListener("touchstart", (event) => {
    storyTouchStart = event.changedTouches[0]?.clientX ?? 0;
    storyTouchStartY = event.changedTouches[0]?.clientY ?? 0;
  }, { passive: true });
  storiesViewer.addEventListener("touchend", (event) => {
    const delta = (event.changedTouches[0]?.clientX ?? 0) - storyTouchStart;
    const vertical = (event.changedTouches[0]?.clientY ?? 0) - storyTouchStartY;
    if (Math.abs(delta) > Math.abs(vertical) * 1.25) handleStorySwipe(delta);
  }, { passive: true });
  storiesViewer.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") storyPointerStart = event.clientX;
  });
  storiesViewer.addEventListener("pointerup", (event) => {
    if (event.pointerType === "mouse") handleStorySwipe(event.clientX - storyPointerStart);
  });

  window.addEventListener("keydown", (event) => {
    if (!storiesViewer.classList.contains("is-open")) return;
    if (event.key === "Escape") closeStories();
    if (event.key === "ArrowLeft") renderStory(activeStoryIndex - 1);
    if (event.key === "ArrowRight") renderStory(activeStoryIndex + 1);
  });
}

const lazyBackgroundTargets = document.querySelectorAll(
  ".story-chapter, .bar-story, .events-tournaments, .story-card, .scene-final"
);

if ("IntersectionObserver" in window) {
  const backgroundObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-bg-loaded");
        backgroundObserver.unobserve(entry.target);
      });
    },
    { rootMargin: "700px 0px" }
  );

  lazyBackgroundTargets.forEach((element) => backgroundObserver.observe(element));
} else {
  lazyBackgroundTargets.forEach((element) => element.classList.add("is-bg-loaded"));
}

const counterTargets = document.querySelectorAll("[data-counter]");
const countersByAnchor = new Map();
const counterFrames = new WeakMap();
const counterFormatter = new Intl.NumberFormat("es-AR");

counterTargets.forEach((element) => {
  const anchor = element.closest(".story-stat") || element;
  if (!countersByAnchor.has(anchor)) countersByAnchor.set(anchor, []);
  countersByAnchor.get(anchor).push(element);
});

const setCounterValue = (element, value) => {
  element.textContent = counterFormatter.format(Math.round(value));
};

const animateCounter = (element, restart = false) => {
  if (element.dataset.counted === "true" && !restart) return;
  element.dataset.counted = "true";
  const previousFrame = counterFrames.get(element);
  if (previousFrame !== undefined) cancelAnimationFrame(previousFrame);
  counterFrames.delete(element);

  const target = Number(element.dataset.target || 0);
  if (!Number.isFinite(target) || reducedMotion || target <= 0) {
    setCounterValue(element, Number.isFinite(target) ? target : 0);
    return;
  }

  setCounterValue(element, 0);
  const duration = 1350;
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.max(0, Math.min(1, (now - start) / duration));
    const eased = 1 - Math.pow(1 - progress, 3);
    setCounterValue(element, target * eased);
    if (progress < 1) counterFrames.set(element, requestAnimationFrame(tick));
    else counterFrames.delete(element);
  };
  counterFrames.set(element, requestAnimationFrame(tick));
};

countersByAnchor.forEach((elements, anchor) => {
  anchor.addEventListener("mouseenter", () => {
    elements.forEach((element) => animateCounter(element, true));
  });
});

if ("IntersectionObserver" in window) {
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countersByAnchor.get(entry.target)?.forEach((element) => animateCounter(element));
        counterObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.15 }
  );
  countersByAnchor.forEach((_, anchor) => counterObserver.observe(anchor));
} else {
  counterTargets.forEach((element) => animateCounter(element));
}

const revealTargets = document.querySelectorAll(
  ".scene-inner > *, .gpc-marquee, .story-intro, .story-chapter-inner, .gallery-head, .story-card, .bar-content > *, .events-grid > *, .sponsors-head, .sponsor-marquee, .location-grid > *, .contact-grid > *"
);

revealTargets.forEach((element, index) => {
  element.classList.add("reveal");
  element.style.setProperty("--delay", `${Math.min(index * 55, 330)}ms`);
});

if (reducedMotion) {
  revealTargets.forEach((element) => element.classList.add("is-visible"));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );

  revealTargets.forEach((element) => observer.observe(element));
}
