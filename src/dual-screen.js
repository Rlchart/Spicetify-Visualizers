// Dual-screen geometry helper and 2nd-monitor companion window manager.
import { applyMdiIcon } from "./mdi-icons.js";

const BOUNDS_KEY = "kleim-verse-companion-bounds";

function loadCompanionBounds() {
  try {
    const raw = localStorage.getItem(BOUNDS_KEY);
    if (!raw) return null;
    const b = JSON.parse(raw);
    if (
      b &&
      Number.isFinite(b.x) &&
      Number.isFinite(b.y) &&
      Number.isFinite(b.w) &&
      Number.isFinite(b.h) &&
      b.w >= 320 &&
      b.h >= 200
    ) {
      return b;
    }
  } catch {}
  return null;
}

function saveCompanionBounds(win) {
  if (!win || win.closed) return;
  try {
    const b = {
      x: Math.round(win.screenX),
      y: Math.round(win.screenY),
      w: Math.max(320, Math.round(win.outerWidth || win.innerWidth || 1280)),
      h: Math.max(200, Math.round(win.outerHeight || win.innerHeight || 720)),
    };
    localStorage.setItem(BOUNDS_KEY, JSON.stringify(b));
  } catch {}
}

export function computeSeamPx(win, stageW, isCompanionSplit = false) {
  if (isCompanionSplit) return stageW * 0.5;
  const sx = win?.screenX ?? 0;
  const iw = win?.innerWidth ?? stageW;
  const sw = win?.screen?.width ?? 0;
  if (sx < -100 && sx + iw > 100) {
    return Math.max(stageW * 0.2, Math.min(stageW * 0.8, -sx));
  }
  if (sw && iw > sw + 200 && sx >= -50) {
    return Math.max(stageW * 0.2, Math.min(stageW * 0.8, sw - sx));
  }
  return stageW * 0.5;
}

export class DualCompanionWindow {
  constructor({ onClose, onResize } = {}) {
    this.onClose = onClose || null;
    this.onResize = onResize || null;
    this.win = null;
    this.host = null;
    this.stage = null;
    this.glow = null;
    this.rest = null;
    this.nav = null;
    this.hint = null;
    this.fullIcon = null;
    this.hintTimer = null;
    this.idleTimer = null;
    this._isPiP = false;
    this._pseudoFull = false;
    this._savedBounds = null;
    this._closed = false;
  }

  async open() {
    const saved = loadCompanionBounds();
    const mainCenter = (window.screenX || 0) + (window.outerWidth || window.innerWidth || 0) / 2;
    const openX = saved?.x ?? (mainCenter >= 0 ? -1600 : 160);
    const openY = saved?.y ?? 80;
    const openW = saved?.w || 1280;
    const openH = saved?.h || 720;

    // Step A: Try real native OS window first synchronously BEFORE any await!
    // Spotify.dll whitelists sidekick-debug-window / debug-window (NO popup=yes).
    const features = `left=${openX},top=${openY},width=${openW},height=${openH}`;
    let win = null;
    let isPiP = false;
    for (const target of ["sidekick-debug-window", "debug-window", "kv-dual-screen"]) {
      try {
        const candidate = window.open("about:blank", target, features);
        if (candidate && !candidate.closed) {
          try {
            if (candidate.document?.body) {
              win = candidate;
              isPiP = false;
              break;
            }
          } catch {}
        }
      } catch {}
    }

    // Step B: Fallback to Document Picture-in-Picture only if window.open returned null.
    if (!win && window.documentPictureInPicture?.requestWindow) {
      try {
        win = await window.documentPictureInPicture.requestWindow({
          width: openW,
          height: openH,
          preferInitialWindowPlacement: true,
        });
        if (win) isPiP = true;
      } catch (err) {
        console.warn("[MA Animated Lyrics] Document PiP fehlgeschlagen:", err);
      }
    }

    if (!win || !win.document) return false;

    this.win = win;
    this._isPiP = isPiP;
    this._pseudoFull = false;
    this._closed = false;

    const doc = win.document;
    doc.title = "MA Animated Lyrics · 2. Bildschirm";
    doc.documentElement.style.cssText = "margin:0;padding:0;overflow:hidden;background:#0a0b10;width:100%;height:100%;";
    doc.body.style.cssText = "margin:0;padding:0;overflow:hidden;background:#0a0b10;width:100%;height:100%;";

    const srcStyle = document.getElementById("kleim-verse-css");
    if (srcStyle && !doc.getElementById("kleim-verse-css")) {
      const style = doc.createElement("style");
      style.id = "kleim-verse-css";
      style.textContent = srcStyle.textContent;
      doc.head.appendChild(style);
    }

    const titleText = isPiP
      ? "2. Bildschirm · Hier auf 2. Monitor ziehen · Doppelklick oben = Maximieren"
      : "2. Bildschirm · Bereit";
    const swapBtnHtml = isPiP
      ? ""
      : `<button class="kv-btn" data-ca="swapmon" title="Auf anderen Monitor verschieben"><i class="mdi mdi-swap-horizontal"></i><span>Monitor ⇄</span></button>`;

    const host = doc.createElement("div");
    host.id = "kleim-verse";
    host.className = isPiP ? "kv-dual-companion kv-is-pip" : "kv-dual-companion";
    host.innerHTML =
      `<div class="kv-glow"></div>` +
      `<div class="kv-shade"></div>` +
      `<div class="kv-stage"></div>` +
      `<div class="kv-rest"></div>` +
      `<div class="kv-ui kv-top kv-comp-nav">` +
        `<div class="kv-comp-title">${titleText}</div>` +
        `<div class="kv-tools">` +
          swapBtnHtml +
          `<button class="kv-btn" data-ca="full" title="Vollbild (F / F11 / Doppelklick)"><i class="mdi mdi-fullscreen"></i><span>Vollbild</span></button>` +
          `<button class="kv-btn kv-x" data-ca="close" title="2. Bildschirm schließen" aria-label="2. Bildschirm schließen"><i class="mdi mdi-close"></i></button>` +
        `</div>` +
      `</div>` +
      `<div class="kv-comp-resize" title="Größe ändern" aria-hidden="true"></div>` +
      `<div class="kv-dual-hint">${isPiP ? "2. Bildschirm · Obere Leiste ziehen zum Verschieben · Doppelklick oben = Maximieren" : "2. Bildschirm · Auf zweiten Monitor ziehen · Doppelklick für Vollbild"}</div>`;
    doc.body.replaceChildren(host);

    // Step C: Focus window right after setting up doc.body.
    try { win.focus?.(); } catch {}

    this.host = host;
    this.glow = host.querySelector(".kv-glow");
    this.stage = host.querySelector(".kv-stage");
    this.rest = host.querySelector(".kv-rest");
    this.nav = host.querySelector(".kv-comp-nav");
    this.hint = host.querySelector(".kv-dual-hint");
    const resizeGrip = host.querySelector(".kv-comp-resize");

    const swapIcon = host.querySelector("[data-ca=swapmon] i");
    this.fullIcon = host.querySelector("[data-ca=full] i");
    const closeIcon = host.querySelector("[data-ca=close] i");
    if (swapIcon) applyMdiIcon(swapIcon, "swap-horizontal");
    applyMdiIcon(this.fullIcon, "fullscreen");
    applyMdiIcon(closeIcon, "close");

    this.hintTimer = setTimeout(() => {
      this.hint?.classList.add("kv-hide");
    }, 4500);

    // Passive wake handlers (never preventDefault)
    this._wake = () => {
      if (!this.host || this._closed) return;
      this.host.classList.remove("kv-idle");
      clearTimeout(this.idleTimer);
      this.idleTimer = setTimeout(() => this.host?.classList.add("kv-idle"), 3200);
    };
    this._wake();

    this._onNavClick = (e) => {
      const btn = e.target.closest("button[data-ca]");
      if (!btn) return;
      const action = btn.dataset.ca;
      if (action === "swapmon") this.moveToOtherMonitor();
      else if (action === "full") this.toggleFullscreen();
      else if (action === "close") this.close();
    };

    // Bottom-right resize grip
    let resizeState = null;
    this._onResizeDown = (e) => {
      if (e.button !== 0 || this._isFullscreen()) return;
      resizeState = { id: e.pointerId };
      try { resizeGrip?.setPointerCapture?.(e.pointerId); } catch {}
      host.classList.add("kv-dragging");
      e.stopPropagation();
    };
    this._onResizeMove = (e) => {
      if (!resizeState || e.pointerId !== resizeState.id) return;
      try {
        const w = Math.max(480, Math.round(e.screenX - win.screenX));
        const h = Math.max(270, Math.round(e.screenY - win.screenY));
        win.resizeTo?.(w, h);
      } catch {}
    };
    this._onResizeUp = (e) => {
      if (!resizeState || e.pointerId !== resizeState.id) return;
      try { resizeGrip?.releasePointerCapture?.(e.pointerId); } catch {}
      resizeState = null;
      host.classList.remove("kv-dragging");
      saveCompanionBounds(win);
    };

    // Attach dblclick ONLY on .kv-stage so double-clicking .kv-comp-nav triggers native OS maximize!
    this._onStageDblClick = (e) => {
      if (e.target.closest("button, .kv-comp-resize, .kv-comp-nav")) return;
      this.toggleFullscreen();
    };
    this._onKeyDown = (e) => {
      this._wake();
      if (e.key === "F11" || (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey)) {
        e.preventDefault();
        this.toggleFullscreen();
      } else if (e.key === "Escape" && this._isFullscreen()) {
        e.preventDefault();
        this.toggleFullscreen();
      }
    };
    this._onFullscreenChange = () => {
      this._updateFullIcon();
    };
    this._onResize = () => {
      if (this._closed) return;
      this.onResize?.();
    };
    this._onPageHide = () => {
      this._handleClose();
    };

    host.addEventListener("click", this._onNavClick);
    host.addEventListener("mousemove", this._wake, { passive: true });
    host.addEventListener("mousedown", this._wake, { passive: true });
    this.stage?.addEventListener("dblclick", this._onStageDblClick);
    if (resizeGrip) {
      resizeGrip.addEventListener("pointerdown", this._onResizeDown);
      resizeGrip.addEventListener("pointermove", this._onResizeMove);
      resizeGrip.addEventListener("pointerup", this._onResizeUp);
      resizeGrip.addEventListener("pointercancel", this._onResizeUp);
    }
    win.addEventListener("keydown", this._onKeyDown);
    win.addEventListener("focus", this._wake, { passive: true });
    doc.addEventListener("fullscreenchange", this._onFullscreenChange);
    win.addEventListener("resize", this._onResize);
    win.addEventListener("pagehide", this._onPageHide);
    win.addEventListener("unload", this._onPageHide);

    this._resizeGrip = resizeGrip;
    return true;
  }

  _isFullscreen() {
    return Boolean(this._pseudoFull || this.win?.document?.fullscreenElement);
  }

  _updateFullIcon() {
    if (this.fullIcon) {
      applyMdiIcon(this.fullIcon, this._isFullscreen() ? "fullscreen-exit" : "fullscreen");
    }
  }

  _showHint(text, ms = 5000) {
    if (!this.hint || this._closed) return;
    this.hint.textContent = text;
    this.hint.classList.remove("kv-hide");
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => {
      this.hint?.classList.add("kv-hide");
    }, ms);
  }

  moveToOtherMonitor() {
    const win = this.win;
    if (!win || win.closed) return;
    try {
      const mainCenter = window.screenX + (window.outerWidth || window.innerWidth || 0) / 2;
      if (mainCenter >= 0) {
        win.moveTo?.(-1600, 60);
        if (win.screenX >= -50) {
          win.moveTo?.((window.screen?.width || 1920) + 80, 60);
        }
      } else {
        win.moveTo?.(120, 60);
      }
      saveCompanionBounds(win);
    } catch {}
  }

  // Strictly synchronous so transient user activation is never burned before resizeTo!
  toggleFullscreen() {
    const win = this.win;
    const doc = win?.document;
    if (!win || !doc || win.closed) return;

    if (!this._isPiP) {
      try {
        if (doc.fullscreenElement) doc.exitFullscreen?.();
        else doc.documentElement.requestFullscreen?.();
      } catch {}
      this._updateFullIcon();
      return;
    }

    // Document PiP: NEVER call requestFullscreen()!
    if (this._pseudoFull) {
      const b = this._savedBounds;
      this._savedBounds = null;
      this._pseudoFull = false;
      this.host?.classList.remove("kv-is-full");
      if (b) {
        try { win.resizeTo?.(b.w, b.h); } catch {}
        try { win.moveTo?.(b.x, b.y); } catch {}
      }
    } else {
      this._savedBounds = {
        x: win.screenX,
        y: win.screenY,
        w: win.outerWidth || win.innerWidth || 1280,
        h: win.outerHeight || win.innerHeight || 720,
      };
      const sW = win.screen?.availWidth || win.screen?.width || 1920;
      const sH = win.screen?.availHeight || win.screen?.height || 1080;
      const sLeft = typeof win.screen?.availLeft === "number" ? win.screen.availLeft : win.screenX;
      const sTop = typeof win.screen?.availTop === "number" ? win.screen.availTop : 0;
      try { win.resizeTo?.(win.screen?.width || sW, win.screen?.height || sH); } catch {}
      try { win.moveTo?.(sLeft, sTop); } catch {}
      this._pseudoFull = true;
      this.host?.classList.add("kv-is-full");
      if ((win.outerWidth || 0) < sW * 0.9) {
        this._showHint("Tipp: Doppelklick auf die obere Leiste oder an den oberen Bildschirmrand ziehen für 100% Monitorgröße", 6000);
      }
    }
    this._updateFullIcon();
  }

  syncTheme(cssVarsObj, isPaper, isKleim) {
    if (!this.host || this._closed) return;
    if (cssVarsObj) {
      for (const [k, v] of Object.entries(cssVarsObj)) {
        this.host.style.setProperty(`--${k}`, v);
      }
    }
    this.host.classList.toggle("kv-paper", Boolean(isPaper));
    this.host.classList.toggle("kv-kleim", Boolean(isKleim));
  }

  syncCover(coverUrl) {
    if (!this.glow || this._closed) return;
    this.glow.style.backgroundImage = coverUrl ? `url("${coverUrl}")` : "none";
    this.glow.classList.toggle("on", Boolean(coverUrl));
  }

  syncRest(sourceRestEl, isOn) {
    if (!this.rest || this._closed) return;
    if (sourceRestEl) {
      this.rest.innerHTML = sourceRestEl.innerHTML;
    }
    this.rest.classList.toggle("on", Boolean(isOn));
  }

  syncRestDots(n) {
    if (!this.rest || this._closed) return;
    const dots = this.rest.querySelectorAll(".kv-dots i");
    dots.forEach((d, k) => d.classList.toggle("on", k < n));
  }

  _handleClose() {
    if (this._closed) return;
    this._closed = true;
    clearTimeout(this.hintTimer);
    clearTimeout(this.idleTimer);
    if (this.host) {
      this.host.removeEventListener("click", this._onNavClick);
      this.host.removeEventListener("mousemove", this._wake);
      this.host.removeEventListener("mousedown", this._wake);
    }
    this.stage?.removeEventListener("dblclick", this._onStageDblClick);
    if (this._resizeGrip) {
      this._resizeGrip.removeEventListener("pointerdown", this._onResizeDown);
      this._resizeGrip.removeEventListener("pointermove", this._onResizeMove);
      this._resizeGrip.removeEventListener("pointerup", this._onResizeUp);
      this._resizeGrip.removeEventListener("pointercancel", this._onResizeUp);
    }
    if (this.win) {
      try {
        this.win.removeEventListener("keydown", this._onKeyDown);
        this.win.removeEventListener("focus", this._wake);
        this.win.document?.removeEventListener("fullscreenchange", this._onFullscreenChange);
        this.win.removeEventListener("resize", this._onResize);
        this.win.removeEventListener("pagehide", this._onPageHide);
        this.win.removeEventListener("unload", this._onPageHide);
      } catch {}
    }
    this.onClose?.();
  }

  close() {
    if (this._closed) return;
    const win = this.win;
    if (!this._pseudoFull) saveCompanionBounds(win);
    this._handleClose();
    if (win && !win.closed) {
      try { win.close(); } catch {}
    }
  }
}
