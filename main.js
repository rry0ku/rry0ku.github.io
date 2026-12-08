// ---------- Scroll progress bar ----------
const progressBar = document.getElementById("scrollProgress");
function updateProgress() {
  const h = document.documentElement;
  const scrollable = h.scrollHeight - h.clientHeight;
  const pct = scrollable > 0 ? (h.scrollTop / scrollable) * 100 : 0;
  progressBar.style.width = pct + "%";
}
document.addEventListener("scroll", updateProgress, { passive: true });
updateProgress();

// ---------- Local live clock (IST) ----------
const localClock = document.getElementById("localClock");
function updateLocalClock() {
  if (!localClock) return;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).formatToParts(new Date()).map((x) => [x.type, x.value])
  );
  localClock.textContent = `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}
updateLocalClock();
setInterval(updateLocalClock, 1000);

// ---------- Theme toggle (auto OS detection + manual override) ----------
const themeToggle = document.getElementById("themeToggle");
const systemLightQuery = window.matchMedia("(prefers-color-scheme: light)");

function getSavedTheme() {
  try { return localStorage.getItem("theme"); } catch { return null; }
}

function getSystemTheme() {
  return systemLightQuery.matches ? "light" : "dark";
}

function applyTheme(theme, persist = false) {
  document.documentElement.setAttribute("data-theme", theme);
  if (themeToggle) {
    themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
  if (persist) {
    try { localStorage.setItem("theme", theme); } catch {}
  }
}

applyTheme(getSavedTheme() || getSystemTheme(), false);

themeToggle?.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark", true);
});

const handleSystemThemeChange = (e) => {
  if (!getSavedTheme()) {
    applyTheme(e.matches ? "light" : "dark", false);
  }
};
if (systemLightQuery.addEventListener) {
  systemLightQuery.addEventListener("change", handleSystemThemeChange);
} else if (systemLightQuery.addListener) {
  systemLightQuery.addListener(handleSystemThemeChange);
}

// ---------- Mobile navigation menu ----------
const menuToggle = document.getElementById("menuToggle");
const mobileNav = document.getElementById("mobileNav");

function setMenuOpen(open) {
  if (!menuToggle || !mobileNav) return;
  menuToggle.setAttribute("aria-expanded", String(open));
  mobileNav.hidden = !open;
}

menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  setMenuOpen(!isOpen);
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenuOpen(false));
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

document.addEventListener("click", (e) => {
  if (
    menuToggle?.getAttribute("aria-expanded") === "true" &&
    !menuToggle.contains(e.target) &&
    !mobileNav?.contains(e.target)
  ) {
    setMenuOpen(false);
  }
});

// ---------- Active nav section highlight (Scroll Spy) ----------
const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"], .mobile-nav a[href^="#"]'));
const spySections = ["about", "skills", "projects", "background"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if (spySections.length && typeof IntersectionObserver !== "undefined") {
  const spyObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const activeHref = `#${entry.target.id}`;
      navAnchors.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === activeHref);
      });
    });
  }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });
  spySections.forEach((sec) => spyObserver.observe(sec));
}

// ---------- Scroll reveal ----------
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ---------- Toast notification ----------
const toastEl = document.getElementById("toast");
let toastTimer = null;
function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
}

// ---------- Copy to clipboard (Email & Discord) ----------
document.querySelectorAll(".contact-copy").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const value = btn.getAttribute("data-copy");
    const kind = btn.getAttribute("data-copy-label") || "Discord";
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      const label = btn.querySelector(".copy-label");
      if (label) {
        const original = label.textContent;
        label.textContent = kind === "Email" ? "Copied" : `Copied: ${value}`;
        setTimeout(() => { label.textContent = original; }, 2000);
      }
      showToast(`Copied ${kind}: ${value}`);
    } catch {
      showToast(`${kind}: ${value}`);
    }
  });
});

// ---------- Auto-updating GitHub stats (cached 6h) ----------
(async function hydrateGitHubStats() {
  const CACHE_KEY = "rry0ku_gh_stats_v1";
  const CACHE_TTL = 6 * 60 * 60 * 1000;
  const reposEl = document.getElementById("statRepos");
  const starsEl = document.getElementById("statStars");
  const velunaStarsEl = document.getElementById("velunaStars");
  if (!reposEl && !starsEl && !velunaStarsEl) return;

  function renderStats(data) {
    if (!data) return;
    if (reposEl && data.repos > 0) reposEl.textContent = `${data.repos}+`;
    if (starsEl && data.stars > 0) starsEl.textContent = `${data.stars}+`;
    if (velunaStarsEl && data.velunaStars > 0) velunaStarsEl.textContent = `${data.velunaStars}+`;
  }

  try {
    const cachedRaw = localStorage.getItem(CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached && Date.now() - cached.ts < CACHE_TTL) {
        renderStats(cached);
        return;
      }
    }
  } catch {}

  if (typeof fetch !== "function") return;

  try {
    const [userRes, userReposRes, orgReposRes] = await Promise.all([
      fetch("https://api.github.com/users/rry0ku"),
      fetch("https://api.github.com/users/rry0ku/repos?per_page=100"),
      fetch("https://api.github.com/orgs/velunahq/repos?per_page=100")
    ]);
    if (!userRes.ok || !userReposRes.ok || !orgReposRes.ok) return;
    const [user, userRepos, orgRepos] = await Promise.all([
      userRes.json(),
      userReposRes.json(),
      orgReposRes.json()
    ]);

    const userStars = Array.isArray(userRepos)
      ? userRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0)
      : 0;
    const orgStars = Array.isArray(orgRepos)
      ? orgRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0)
      : 0;
    const velunaRepo = Array.isArray(orgRepos) ? orgRepos.find((r) => r.name === "veluna") : null;

    const payload = {
      ts: Date.now(),
      repos: (user.public_repos || 0) + (Array.isArray(orgRepos) ? orgRepos.length : 0),
      stars: userStars + orgStars,
      velunaStars: velunaRepo?.stargazers_count || 0
    };
    renderStats(payload);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(payload)); } catch {}
  } catch {
    // Keep fast static defaults when offline or rate-limited
  }
})();

// ---------- Contact form (Web3Forms / Formspree with mailto fallback) ----------
const WEB3FORMS_ACCESS_KEY = "ac207ccb-3583-4b95-ac71-416df7152191";
const FORMSPREE_ENDPOINT = "";
const CONTACT_EMAIL = "ishmeet.cybersec@gmail.com";

const contactForm = document.getElementById("contactForm");
const messageField = contactForm?.querySelector('textarea[name="message"]');
if (messageField) {
  const autoSize = () => {
    messageField.style.height = "auto";
    messageField.style.height = Math.min(messageField.scrollHeight, 240) + "px";
  };
  messageField.addEventListener("input", autoSize);
  contactForm.addEventListener("reset", () => {
    requestAnimationFrame(() => { messageField.style.height = ""; });
  });
}

contactForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const form = e.target;
  if (form.botcheck?.checked) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  const statusEl = document.getElementById("formStatus");

  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const topic = form.project_type.value;
  const message = form.message.value.trim();

  if (!WEB3FORMS_ACCESS_KEY && !FORMSPREE_ENDPOINT) {
    const subject = encodeURIComponent(`[Portfolio] ${topic} — from ${name}`);
    const body = encodeURIComponent(`From: ${name} (${email})\nTopic: ${topic}\n\n${message}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    statusEl.textContent = "Opening your mail client to send the message...";
    statusEl.className = "form-status success show";
    setTimeout(() => { statusEl.className = "form-status success"; }, 5000);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending...";
  statusEl.textContent = "";
  statusEl.className = "form-status";

  try {
    let response;
    if (WEB3FORMS_ACCESS_KEY) {
      response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          from_name: "rry0ku Portfolio",
          subject: `[Portfolio] ${topic} — from ${name}`,
          replyto: email,
          name,
          email,
          topic,
          message
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Form submission failed");
      }
    } else {
      response = await fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, topic, message })
      });
      if (!response.ok) {
        throw new Error("Form submission failed");
      }
    }

    statusEl.textContent = "Message sent successfully.";
    statusEl.className = "form-status success show";
    form.reset();
    showToast("Message sent");
    setTimeout(() => { statusEl.className = "form-status success"; }, 6000);
  } catch {
    statusEl.textContent = `Could not send automatically. Email ${CONTACT_EMAIL} directly.`;
    statusEl.className = "form-status error show";
    setTimeout(() => { statusEl.className = "form-status error"; }, 6000);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
});

// ---------- Back to top ----------
document.getElementById("backToTop")?.addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------- Interactive Hero Canvas (力 Forcefield · Multi-Hop NET) ----------
(function initHeroCanvas() {
  const canvas = document.getElementById("heroCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const statusEl = document.getElementById("widgetStatus");
  const modeBtns = document.querySelectorAll(".mode-btn");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;

  const HEX = "0123456789ABCDEF";
  const CORE = "#+%@";
  const PORTS = [22, 53, 80, 443, 8080, 9001];

  let mode = "glyph";
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let isVisible = true;

  // Pointer state
  const pointer = { x: -999, y: -999, active: false, down: false };

  // Mode 1: 力 Hex Forcefield state
  let cellW = 14;
  let cellH = 16;
  let glyphFont = 12;
  let cols = 0;
  let rows = 0;
  let mask = [];
  let heat = [];
  let dispX = [];
  let dispY = [];
  let velX = [];
  let velY = [];
  let glyphChar = [];
  let waves = [];
  let scanY = -40;

  // Mode 2: Multi-Hop Network Mesh state
  let nodes = [];
  let packets = [];
  let pings = [];
  let pinnedNodeIdx = -1;
  let pinnedUntil = 0;

  function getPalette() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    return isLight
      ? {
          bg: "#ffffff",
          dot: "rgba(18,18,18,0.18)",
          accent: "#3f5700",
          accentSoft: "rgba(63,87,0,0.38)",
          bright: "#121212",
          dim: "rgba(18,18,18,0.45)",
          line: "rgba(18,18,18,0.15)",
          activeLine: "rgba(63,87,0,0.72)",
          hud: "rgba(18,18,18,0.32)"
        }
      : {
          bg: "#101010",
          dot: "rgba(242,242,242,0.14)",
          accent: "#c6f135",
          accentSoft: "rgba(198,241,53,0.22)",
          bright: "#ffffff",
          dim: "rgba(242,242,242,0.52)",
          line: "rgba(242,242,242,0.11)",
          activeLine: "rgba(198,241,53,0.58)",
          hud: "rgba(242,242,242,0.22)"
        };
  }

  function defaultStatus() {
    if (isTouch) {
      return mode === "glyph" ? "TAP / DRAG TO PULSE" : "TAP NODES TO ROUTE";
    }
    return mode === "glyph" ? "HOVER TO WARP · CLICK TO PULSE" : "HOVER NODES · CLICK TO ROUTE";
  }

  function buildGlyphMask() {
    cols = Math.max(12, Math.floor(width / cellW));
    rows = Math.max(10, Math.floor(height / cellH));
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d");

    const s = Math.min(cols * 0.62, rows * 0.78);
    const ox = (cols - s) / 2;
    const oy = (rows - s) / 2;
    const sx = (v) => ox + (v / 64) * s;
    const sy = (v) => oy + (v / 64) * s;

    octx.strokeStyle = "#ffffff";
    octx.lineWidth = Math.max(1.8, s * 0.125);
    octx.lineCap = "square";
    octx.lineJoin = "miter";

    octx.beginPath();
    octx.moveTo(sx(14), sy(25));
    octx.lineTo(sx(50), sy(25));
    octx.lineTo(sx(46.5), sy(48));
    octx.quadraticCurveTo(sx(45.5), sy(53), sx(40), sy(53));
    octx.lineTo(sx(34), sy(51));
    octx.stroke();

    octx.beginPath();
    octx.moveTo(sx(33), sy(11));
    octx.quadraticCurveTo(sx(31), sy(36), sx(14), sy(53));
    octx.stroke();

    const img = octx.getImageData(0, 0, cols, rows).data;
    const total = cols * rows;
    mask = new Uint8Array(total);
    heat = new Float32Array(total);
    dispX = new Float32Array(total);
    dispY = new Float32Array(total);
    velX = new Float32Array(total);
    velY = new Float32Array(total);
    glyphChar = new Array(total);
    for (let i = 0; i < total; i++) {
      mask[i] = img[i * 4 + 3] > 60 ? 1 : 0;
      glyphChar[i] = mask[i] ? CORE[i % CORE.length] : "·";
    }
  }

  function initNodes() {
    const count = width < 420 ? 16 : 24;
    nodes = Array.from({ length: count }, (_, idx) => ({
      x: 20 + Math.random() * Math.max(40, width - 40),
      y: 20 + Math.random() * Math.max(40, height - 40),
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      ip: `10.0.0.${idx + 1}:${PORTS[idx % PORTS.length]}`,
      glow: 0
    }));
    packets = [];
    pings = [];
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (Math.round(rect.width) === Math.round(width) && Math.round(rect.height) === Math.round(height)) return;
    width = rect.width;
    height = rect.height;
    const compact = width < 420;
    cellW = compact ? 11 : 14;
    cellH = compact ? 13 : 16;
    glyphFont = compact ? 10 : 12;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildGlyphMask();
    initNodes();
  }

  function dispatchFromNode(srcIdx, ttl, excludeIdx = -1) {
    const src = nodes[srcIdx];
    if (!src) return;
    src.glow = 1;
    pings.push({ x: src.x, y: src.y, r: 4, maxR: 26, alpha: 0.9 });
    if (ttl <= 0) return;

    const neighbors = nodes
      .map((n, idx) => ({ idx, d: Math.hypot(n.x - src.x, n.y - src.y) }))
      .filter((o) => o.idx !== srcIdx && o.idx !== excludeIdx && o.d < 145)
      .sort((a, b) => a.d - b.d)
      .slice(0, ttl === 3 ? 4 : 2);

    neighbors.forEach((o) => {
      if (packets.length < 48) {
        packets.push({
          from: srcIdx,
          to: o.idx,
          t: 0,
          speed: 0.032 + Math.random() * 0.018,
          ttl: ttl - 1
        });
      }
    });
  }

  function triggerAction(x, y) {
    if (mode === "glyph") {
      waves.push({ x, y, r: 0, maxR: Math.hypot(width, height) * 0.85 });
    } else if (nodes.length > 1) {
      let nearest = 0;
      let bestDist = Infinity;
      nodes.forEach((n, idx) => {
        const d = Math.hypot(n.x - x, n.y - y);
        if (d < bestDist) { bestDist = d; nearest = idx; }
      });
      pinnedNodeIdx = nearest;
      pinnedUntil = performance.now() + 1600;
      dispatchFromNode(nearest, 3);
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.down = true;
    pointer.active = true;
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    triggerAction(pointer.x, pointer.y);
    if (statusEl && e.pointerType === "touch") {
      statusEl.textContent = mode === "glyph" ? "PULSE SENT" : `ROUTING ${nodes[pinnedNodeIdx]?.ip || ""}`;
    }
  });

  // Multi-touch wave burst on phones/tablets
  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length <= 1) return;
    const rect = canvas.getBoundingClientRect();
    for (let i = 1; i < e.touches.length; i++) {
      const t = e.touches[i];
      triggerAction(t.clientX - rect.left, t.clientY - rect.top);
    }
  }, { passive: true });

  const endPointer = (e) => {
    pointer.down = false;
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      pointer.active = false;
      if (statusEl) {
        setTimeout(() => {
          if (!pointer.active) statusEl.textContent = defaultStatus();
        }, 900);
      }
    }
  };
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", endPointer);

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;

    if (statusEl) {
      if (mode === "glyph") {
        const gx = String(Math.max(0, Math.floor(pointer.x / cellW))).padStart(2, "0");
        const gy = String(Math.max(0, Math.floor(pointer.y / cellH))).padStart(2, "0");
        statusEl.textContent = isTouch
          ? `CELL ${gx}:${gy} · TAP TO PULSE`
          : `CELL ${gx}:${gy} · CLICK TO PULSE`;
      } else {
        statusEl.textContent = isTouch
          ? `PKTS ${String(packets.length).padStart(2, "0")} · TAP TO ROUTE`
          : `PKTS ${String(packets.length).padStart(2, "0")} · CLICK TO ROUTE`;
      }
    }
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.active = false;
    if (statusEl) statusEl.textContent = defaultStatus();
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.getAttribute("data-mode") || "glyph";
      modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (statusEl) statusEl.textContent = defaultStatus();
      triggerAction(width / 2, height / 2);
    });
  });

  function drawHudCorners(pal) {
    const m = 10;
    const len = 8;
    ctx.strokeStyle = pal.hud;
    ctx.lineWidth = 1;
    ctx.beginPath();
    // top-left
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    // top-right
    ctx.moveTo(width - m - len, m); ctx.lineTo(width - m, m); ctx.lineTo(width - m, m + len);
    // bottom-left
    ctx.moveTo(m, height - m - len); ctx.lineTo(m, height - m); ctx.lineTo(m + len, height - m);
    // bottom-right
    ctx.moveTo(width - m - len, height - m); ctx.lineTo(width - m, height - m); ctx.lineTo(width - m, height - m - len);
    ctx.stroke();
  }

  function drawCrosshair(pal) {
    if (!pointer.active) return;
    ctx.strokeStyle = pal.accentSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pointer.x - 10, pointer.y); ctx.lineTo(pointer.x - 3, pointer.y);
    ctx.moveTo(pointer.x + 3, pointer.y); ctx.lineTo(pointer.x + 10, pointer.y);
    ctx.moveTo(pointer.x, pointer.y - 10); ctx.lineTo(pointer.x, pointer.y - 3);
    ctx.moveTo(pointer.x, pointer.y + 3); ctx.lineTo(pointer.x, pointer.y + 10);
    ctx.stroke();
  }

  function drawGlyphFrame(tick) {
    const pal = getPalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const offsetX = (width - cols * cellW) / 2;
    const offsetY = (height - rows * cellH) / 2;

    // Gentle periodic optical scanline
    if (!reducedMotion) {
      scanY += 1.45;
      if (scanY > height + 180) scanY = -40;
      if (pointer.down && tick % 14 === 0) {
        waves.push({ x: pointer.x, y: pointer.y, r: 0, maxR: Math.hypot(width, height) * 0.7 });
      }
    }

    waves = waves.filter((w) => {
      w.r += 8.5;
      return w.r < w.maxR;
    });

    ctx.font = `600 ${glyphFont}px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const bx = offsetX + c * cellW + cellW / 2;
        const by = offsetY + r * cellH + cellH / 2;
        const isCore = mask[i] === 1;

        // Subtle scanline trigger across 力
        if (isCore && !reducedMotion && Math.abs(by - scanY) < 12) {
          heat[i] = Math.max(heat[i], 0.55);
        }

        // Pointer magnetic repulsion + heat
        if (pointer.active) {
          const dx = bx - pointer.x;
          const dy = by - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 76) {
            const strength = 1 - dist / 76;
            heat[i] = Math.max(heat[i], strength);
            if (!reducedMotion && dist > 1) {
              velX[i] += (dx / dist) * strength * 1.4;
              velY[i] += (dy / dist) * strength * 1.4;
            }
          }
        }

        // Expanding click shockwaves with physical ripple
        for (let w = 0; w < waves.length; w++) {
          const dx = bx - waves[w].x;
          const dy = by - waves[w].y;
          const dist = Math.hypot(dx, dy);
          const band = Math.abs(dist - waves[w].r);
          if (band < 20) {
            const s = 1 - band / 20;
            heat[i] = Math.max(heat[i], s);
            if (!reducedMotion && dist > 1) {
              velX[i] += (dx / dist) * s * 2.1;
              velY[i] += (dy / dist) * s * 2.1;
            }
          }
        }

        // Spring return physics
        velX[i] = (velX[i] - dispX[i] * 0.16) * 0.78;
        velY[i] = (velY[i] - dispY[i] * 0.16) * 0.78;
        dispX[i] += velX[i];
        dispY[i] += velY[i];

        const cx = bx + dispX[i];
        const cy = by + dispY[i];
        const h = heat[i];

        if (h > 0.05) {
          if (tick % 3 === 0) glyphChar[i] = HEX[(Math.random() * 16) | 0];
          ctx.fillStyle = h > 0.68 ? pal.bright : pal.accent;
          ctx.fillText(glyphChar[i], cx, cy);
          heat[i] *= 0.90;
        } else if (isCore) {
          if (!reducedMotion && Math.random() < 0.01) {
            glyphChar[i] = HEX[(Math.random() * 16) | 0];
          }
          ctx.fillStyle = pal.accent;
          ctx.fillText(glyphChar[i], cx, cy);
        } else {
          ctx.fillStyle = pal.dot;
          ctx.fillText("·", cx, cy);
        }
      }
    }

    drawHudCorners(pal);
    drawCrosshair(pal);
  }

  function drawNetFrame(tick) {
    const pal = getPalette();
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    const linkDist = width < 420 ? 94 : 118;

    // Quiet ambient packet so the mesh feels alive
    if (!reducedMotion && tick % 95 === 0 && nodes.length > 2) {
      dispatchFromNode((Math.random() * nodes.length) | 0, 2);
    }

    let hoveredIdx = -1;
    let hoveredDist = 34;

    nodes.forEach((n, idx) => {
      n.glow *= 0.92;
      if (pointer.active) {
        const dx = pointer.x - n.x;
        const dy = pointer.y - n.y;
        const d = Math.hypot(dx, dy);
        if (d < hoveredDist) { hoveredDist = d; hoveredIdx = idx; }
        if (!reducedMotion && d > 22 && d < 125) {
          n.vx += (dx / d) * 0.016;
          n.vy += (dy / d) * 0.016;
        }
      }
      if (!reducedMotion) {
        n.vx *= 0.99;
        n.vy *= 0.99;
        const speed = Math.hypot(n.vx, n.vy);
        if (speed > 0.85) { n.vx = (n.vx / speed) * 0.85; n.vy = (n.vy / speed) * 0.85; }
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 16 || n.x > width - 16) n.vx *= -1;
        if (n.y < 16 || n.y > height - 16) n.vy *= -1;
        n.x = Math.max(16, Math.min(width - 16, n.x));
        n.y = Math.max(16, Math.min(height - 16, n.y));
      }
    });

    // Links
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < linkDist) {
          const hot = i === hoveredIdx || j === hoveredIdx;
          ctx.strokeStyle = hot ? pal.activeLine : pal.line;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
      if (pointer.active) {
        const dp = Math.hypot(nodes[i].x - pointer.x, nodes[i].y - pointer.y);
        if (dp < 120) {
          ctx.strokeStyle = pal.activeLine;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
    }

    // Expanding square ping rings
    pings = pings.filter((pg) => {
      pg.r += 1.4;
      pg.alpha *= 0.91;
      if (pg.r >= pg.maxR || pg.alpha < 0.04) return false;
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = pg.alpha;
      ctx.strokeRect(pg.x - pg.r, pg.y - pg.r, pg.r * 2, pg.r * 2);
      ctx.globalAlpha = 1;
      return true;
    });

    // Multi-hop routed packets with glowing segment trail
    const arrived = [];
    packets = packets.filter((p) => {
      p.t += p.speed;
      if (p.t >= 1) {
        arrived.push(p);
        return false;
      }
      const a = nodes[p.from];
      const b = nodes[p.to];
      const px = a.x + (b.x - a.x) * p.t;
      const py = a.y + (b.y - a.y) * p.t;
      const tailT = Math.max(0, p.t - 0.18);
      const tx = a.x + (b.x - a.x) * tailT;
      const ty = a.y + (b.y - a.y) * tailT;

      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.lineWidth = 1;

      ctx.fillStyle = pal.bright;
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
      return true;
    });
    arrived.forEach((p) => dispatchFromNode(p.to, p.ttl, p.from));

    // Brutalist square nodes
    nodes.forEach((n, idx) => {
      const near = idx === hoveredIdx || n.glow > 0.25 || (pointer.active && Math.hypot(n.x - pointer.x, n.y - pointer.y) < 110);
      const sz = idx === hoveredIdx ? 7 : 5;
      ctx.fillStyle = near ? pal.accent : pal.bright;
      ctx.fillRect(n.x - sz / 2, n.y - sz / 2, sz, sz);
    });

    // Live ephemeral IP:PORT tag on hovered or tapped node
    const activeNodeIdx = hoveredIdx !== -1
      ? hoveredIdx
      : (pinnedNodeIdx !== -1 && performance.now() < pinnedUntil ? pinnedNodeIdx : -1);
    if (activeNodeIdx !== -1 && nodes[activeNodeIdx]) {
      const hn = nodes[activeNodeIdx];
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      const lx = Math.max(12, Math.min(width - 96, hn.x + 8));
      const ly = Math.max(18, hn.y - 6);
      ctx.fillStyle = pal.accent;
      ctx.fillText(hn.ip, lx, ly);
    }

    drawHudCorners(pal);
  }

  let tick = 0;
  function loop() {
    if (isVisible) {
      tick++;
      if (mode === "glyph") drawGlyphFrame(tick);
      else drawNetFrame(tick);
    }
    requestAnimationFrame(loop);
  }

  if (statusEl) statusEl.textContent = defaultStatus();
  resize();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }
  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.01 }).observe(canvas);
  }
  loop();
})();
