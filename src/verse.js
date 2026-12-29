// Animated lyrics overlay for Spotify / Spicetify.
// Ported from klim-hh/ma-animated-lyrics.
import { STYLES } from "./verse-styles.js";
import { DUAL_STYLES } from "./dual-effects/index.js";
import { KINETIC_STYLES } from "./kinetic-ui/index.js";
import { computeSeamPx, DualCompanionWindow } from "./dual-screen.js";
import { applyMdiIcon } from "./mdi-icons.js";
import { player, songOf, getCoverPalette, getTrackLyrics, isPlaying, togglePlayback } from "./spotify-adapter.js";

const ALL_STYLES = [...STYLES, ...DUAL_STYLES, ...KINETIC_STYLES];

const KV_OUT = "cubic-bezier(.16,1,.3,1)";
const LEAD = 0.12; // animations start a touch early so they land on the word
const KEY = "kleim-verse";
const IS_WINDOWS = /Win/i.test(navigator.platform || navigator.userAgent || "");

function loadPrefs() {
  try {
    const raw = window.Spicetify?.LocalStorage?.get(KEY) || localStorage.getItem(KEY) || "{}";
    const parsed = JSON.parse(raw);
    const validIds = new Set(ALL_STYLES.map((s) => s.id));
    const pinned = [...new Set(Array.isArray(parsed.pinned) ? parsed.pinned : [])].filter((id) => validIds.has(id));
    const style = parsed.style === "pinned" && !pinned.length ? "auto" : (parsed.style || "auto");
    return { style: "auto", color: "cover", offset: 0, ...parsed, style, pinned };
  } catch {
    return { style: "auto", color: "cover", offset: 0, pinned: [] };
  }
}

const prefs = loadPrefs();
const save = () => {
  try {
    const val = JSON.stringify(prefs);
    if (window.Spicetify?.LocalStorage?.set) window.Spicetify.LocalStorage.set(KEY, val);
    else localStorage.setItem(KEY, val);
  } catch {}
};

const stateListeners = new Set();
export function onVerseStateChange(cb) {
  stateListeners.add(cb);
  return () => stateListeners.delete(cb);
}
function notifyState(open) {
  for (const cb of stateListeners) {
    try { cb(open); } catch {}
  }
}

/* ---------- lyrics ---------- */

const syllables = (w) => Math.max(1, (w.toLowerCase().match(/[aeiouyäöüàâéèêëïîôûùаеёиоуыэюя]+/g) || []).length);

function parseTimestamp(m1, m2) {
  return +m1 * 60 + parseFloat(m2.replace(":", "."));
}

export function parseLyrics(lrc, duration = 0) {
  const raw = [];
  for (const row of (lrc || "").split("\n")) {
    const m = row.match(/^\s*\[(\d+):(\d+(?:[.:]\d+)?)\]\s*(.*)$/);
    if (m) {
      const cleaned = m[3].replace(/[♪♫]/g, " ").replace(/\s+/g, " ").trim();
      raw.push({ t: parseTimestamp(m[1], m[2]), text: cleaned });
    }
  }
  raw.sort((a, b) => a.t - b.t);
  const rows = [];
  for (const r of raw) {
    const last = rows.at(-1);
    if (last && r.t - last.t < 0.15) last.text = `${last.text} ${r.text}`.trim();
    else rows.push(r);
  }
  const lines = [];
  const words = [];
  rows.forEach((r, i) => {
    if (!r.text) return;
    const end = rows[i + 1]?.t ?? Math.max(r.t + 5, Math.min(duration || 0, r.t + 8));

    // Support enhanced LRC inline word timestamps like: <00:12.34>Word <00:12.80>next
    let timed = [];
    const inlineMatches = [...r.text.matchAll(/<(\d+):(\d+(?:[.:]\d+)?)>\s*([^<]+)/g)];
    if (inlineMatches.length >= 2) {
      for (const im of inlineMatches) {
        const wt = parseTimestamp(im[1], im[2]);
        const chunk = im[3].replace(/\s+/g, " ").trim();
        if (!chunk) continue;
        const toks = chunk.split(" ");
        toks.forEach((tok, idx) => {
          timed.push({ text: tok, t: wt + idx * 0.08 });
        });
      }
    }

    const isTimed = timed.length > 0;
    if (!timed.length) {
      const plainText = r.text.replace(/<\d+:\d+(?:[.:]\d+)?>/g, " ").replace(/\s+/g, " ").trim();
      if (!plainText) return;
      const toks = plainText.split(" ");
      const w = toks.map((x) => syllables(x) + (/[,.!?;:]$/.test(x) ? 0.6 : 0) + 0.25);
      const sum = w.reduce((a, b) => a + b, 0);
      // LRC only times whole lines: spread the words by syllables, long lines get a pause at the end
      const sing = Math.min((end - r.t) * 0.9, sum * 0.3 + 0.22);
      let acc = 0;
      timed = toks.map((x, k) => {
        const t = r.t + (sing * acc) / sum;
        acc += w[k];
        return { text: x, t };
      });
    }

    // Long lines become two or three phrases, broken after a comma where possible.
    const toks = timed.map((x) => x.text);
    const parts = Math.ceil(toks.length / 7);
    let from = 0;
    const lineSingEnd = Math.min(end, timed[timed.length - 1].t + 2.5);
    for (let p = 1; p <= parts; p++) {
      let to = p === parts ? toks.length : Math.round((toks.length * p) / parts);
      if (p < parts) for (const o of [0, -1, 1, -2]) if (to + o - from > 1 && /[,.!?;:)]$/.test(toks[to + o - 1])) { to += o; break; }
      const set = timed.slice(from, to);
      if (!set.length) continue;
      const li = lines.length;
      const first = words.length;
      set.forEach((x, k) => words.push({ ...x, line: li, k, n: set.length, first, i: first + k }));
      lines.push({ t: set[0].t, end: timed[to]?.t ?? lineSingEnd, text: set.map((x) => x.text).join(" "), words: words.slice(first), timed: isTimed });
      from = to;
    }
  });
  words.forEach((x, i) => (x.dur = Math.max(0.12, Math.min(lines[x.line].end, words[i + 1]?.t ?? 1e9) - x.t)));
  return { lines, words };
}

/* ---------- small helpers handed to the styles ---------- */

const ICONS = [
  [/^(star|stars|stern|sterne|sternen)$/, "star"], [/^(love|heart|hearts|liebe|liebst|lieb|herz|herzen)$/, "heart"],
  [/^(rain|raining|regen)$/, "weather-pouring"], [/^(sun|sunshine|sonne|sommer|summer)$/, "white-balance-sunny"],
  [/^(moon|night|tonight|mond|nacht|nights|nächte)$/, "moon-waning-crescent"], [/^(fire|burn|burning|feuer|brennt|brennen|flame|flames)$/, "fire"],
  [/^(music|song|songs|musik|lied|lieder|sing|singing|singen|melody)$/, "music"], [/^(eye|eyes|auge|augen|see|sehen|look)$/, "eye"],
  [/^(city|town|street|streets|stadt|straße|straßen)$/, "city"], [/^(home|house|haus|zuhause|heim)$/, "home"],
  [/^(dance|dancing|tanzen|tanz|tanzt|party|disco)$/, "dance-ballroom"], [/^(money|geld|cash|gold)$/, "cash"],
  [/^(car|drive|driving|auto|fahren)$/, "car-sports"], [/^(phone|call|telefon|ruf)$/, "phone"],
  [/^(sky|cloud|clouds|himmel|wolken|wolke)$/, "cloud"], [/^(water|sea|ocean|river|wasser|meer|see|wave|waves)$/, "waves"],
  [/^(world|earth|welt|erde)$/, "earth"], [/^(time|clock|zeit|uhr)$/, "clock-outline"],
  [/^(light|lights|licht|lichter|electric|power)$/, "flash"], [/^(fly|flying|fliegen|flieg|wings|flügel)$/, "bird"],
  [/^(king|queen|könig|königin|crown)$/, "crown"], [/^(flower|flowers|rose|roses|blume|blumen|rosen)$/, "flower"],
  [/^(snow|cold|winter|schnee|kalt|ice|eis)$/, "snowflake"], [/^(cry|tears|crying|tränen|weinen)$/, "water"],
  [/^(run|running|laufen|lauf|renn)$/, "run-fast"], [/^(drink|wine|wein|beer|bier|champagne)$/, "glass-wine"],
  [/^(angel|engel|heaven)$/, "cloud"], [/^(baby|kiss|kissing|kuss|küss)$/, "heart"],
];
const bare = (t) => t.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

const ruler = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
function measure(text, wt = 800, family = "KV Outfit", stretch = "normal") {
  if (!ruler) return Math.max(0.2, (text || "").length * 0.55);
  ruler.font = `${wt} 100px "${family}", sans-serif`;
  if ("fontStretch" in ruler) ruler.fontStretch = stretch;
  return Math.max(0.2, ruler.measureText(text).width / 100);
}

class Scene {
  constructor(app, style, stageOverride = null) {
    this.app = app;
    this.style = style;
    this.stageEl = stageOverride || app.stage;
    this.doc = this.stageEl.ownerDocument;
    const isCompanionSplit = Boolean(app.companion && style?.dual);
    this.viewSide = isCompanionSplit ? (stageOverride ? "right" : "left") : "full";
    this.now = app.clockSec || 0;
    this.pos = app.songPos || 0;
    this.words = app.words;
    this.lines = app.lines;
    this.song = app.song;
    this.jump = true;
    this.canvasTasks = [];
    this.frameTasks = [];
    this.root = this.el("div", "kv-root", this.stageEl);
    this.resize();
    this.timers = new Set();
    this.api = style.make(this);
  }
  resize() {
    this.W = this.stageEl.clientWidth;
    this.H = this.stageEl.clientHeight;
    this.u = Math.max(this.H / 9 < this.W / 16 ? this.H / 9 : this.W / 16, Math.min(this.W / 9, this.H / 12));
    this.vw = this.W / this.u;
    this.vh = this.H / this.u;
    this.mw = this.vw * 0.88;
    const isCompanionSplit = Boolean(this.app.companion && this.style?.dual);
    this.dual = isCompanionSplit || this.W / Math.max(1, this.H) >= 2.15;
    this.seamPx = computeSeamPx(window, this.W, isCompanionSplit);
    this.seamX = (this.seamPx - this.W / 2) / this.u;
    this.lx = (this.seamPx * 0.5 - this.W / 2) / this.u;
    this.rx = ((this.seamPx + this.W) * 0.5 - this.W / 2) / this.u;
    this.lw = (this.seamPx / this.u) * 0.86;
    this.rw = ((this.W - this.seamPx) / this.u) * 0.86;
    this.root.style.fontSize = `${this.u}px`; // 1em = 1 unit at root level
  }
  step(i, jump) {
    this.jump = jump;
    this.root.classList.toggle("kv-jump", jump);
    this.api.step(i);
    if (jump) {
      this.root.offsetWidth;
      this.root.classList.remove("kv-jump");
    }
  }
  onFrame(fn) {
    this.frameTasks.push(fn);
    return () => {
      const k = this.frameTasks.indexOf(fn);
      if (k >= 0) this.frameTasks.splice(k, 1);
    };
  }
  close() {
    this.frameTasks.length = 0;
    try { this.api?.destroy?.(); } catch (e) { console.error("[MA Animated Lyrics]", e); }
    this.root.classList.add("kv-gone");
    this.canvasTasks.length = 0;
    setTimeout(() => {
      this.timers.forEach(clearTimeout);
      this.root.remove();
    }, 380);
  }
  el(tag, cls, parent, text) {
    const e = this.doc.createElement(tag);
    if (cls) {
      e.className = cls;
      if (cls.includes("mdi-")) applyMdiIcon(e, cls);
    }
    if (text != null) e.textContent = text;
    parent?.append(e);
    return e;
  }
  later(fn, ms) {
    if (this.jump) return void fn();
    const id = setTimeout(() => (this.timers.delete(id), fn()), ms);
    this.timers.add(id);
  }
  // font size in units so that the text stays inside `max` units
  fs(text, size, { wt = 800, family, stretch, max = this.mw } = {}) {
    return Math.min(size, max / measure(text, wt, family, stretch));
  }
  // absolutely placed word; e.t is the inner element that carries the text
  word(w, { size = 2.4, wt = 800, up = false, icon = false, letters = false, max = this.mw, family, stretch } = {}) {
    const text = up ? w.text.toUpperCase() : w.text;
    const ic = icon && this.icon(w);
    const e = this.el("div", "kv-w");
    e.size = this.fs(text, size, { wt, family, stretch, max: ic ? max * 0.72 : max });
    e.style.fontSize = `${e.size * this.u}px`;
    e.style.fontWeight = wt;
    if (family) e.style.fontFamily = `"${family}", sans-serif`;
    if (stretch) e.style.fontStretch = stretch;
    e.t = this.el("span", "kv-t", e, letters ? null : text);
    e.wide = measure(text, wt, family, stretch) * e.size;
    if (letters) this.split(e.t, text);
    if (ic) e.t[w.i % 2 ? "append" : "prepend"](ic);
    return e;
  }
  split(parent, text) {
    parent.ls = [...text].map((c) => this.el("span", "kv-l", parent, c));
    return parent.ls;
  }
  icon(w) {
    const hit = ICONS.find(([re]) => re.test(bare(w.text)));
    if (!hit) return null;
    return this.el("i", `kv-ico mdi mdi-${hit[1]}`);
  }
  pose(e, p, ms = 450, ease = KV_OUT, delay = 0) {
    const q = { x: 0, y: 0, z: 0, r: 0, rx: 0, ry: 0, k: 0, s: 1, sx: 1, sy: 1, o: 1, b: 0, ...p };
    e._p = p;
    const u = this.u;
    e.style.transition = !ms || this.jump ? "none" : `transform ${ms}ms ${ease} ${delay}ms, opacity ${ms * 0.5}ms ease ${delay}ms, filter ${ms}ms ease ${delay}ms, color ${ms}ms ease ${delay}ms`;
    e.style.transform = `translate(-50%,-50%) translate3d(${q.x * u}px,${q.y * u}px,${q.z * u}px) rotate(${q.r}deg) rotateX(${q.rx}deg) rotateY(${q.ry}deg) skewX(${q.k}deg) scale(${q.s * q.sx},${q.s * q.sy})`;
    e.style.opacity = q.o;
    e.style.filter = q.b ? `blur(${q.b * u}px)` : "none";
    if (p.c) e.style.color = `var(${p.c})`;
  }
  enter(e, from, to, ms, ease, delay) {
    this.pose(e, { ...to, ...from }, 0);
    e.offsetWidth;
    this.pose(e, to, ms, ease, delay);
  }
  anim(e, frames, opts) {
    const a = e.animate(frames, { duration: 450, easing: KV_OUT, fill: "both", ...(typeof opts === "number" ? { duration: opts } : opts) });
    if (this.jump && a.effect.getComputedTiming().iterations !== Infinity) a.finish();
    return a;
  }
  // scale and move a free-size layer so that `focus` sits in the middle of the stage
  camera(cam, focus, { max = 1, fw = 0.86, fh = 0.8, r = 0, ms = 700, ease = KV_OUT, dx = 0, dy = 0 } = {}) {
    const boxes = [].concat(focus);
    let l = 1e9, t = 1e9, rr = -1e9, b = -1e9;
    for (const n of boxes) {
      let x = 0, y = 0, m = n;
      while (m && m !== cam) { x += m.offsetLeft; y += m.offsetTop; m = m.offsetParent; }
      l = Math.min(l, x); t = Math.min(t, y);
      rr = Math.max(rr, x + n.offsetWidth); b = Math.max(b, y + n.offsetHeight);
    }
    const s = Math.min(max, (this.W * fw) / (rr - l), (this.H * fh) / (b - t));
    cam.style.transition = this.jump ? "none" : `transform ${ms}ms ${ease}, opacity 350ms ease, filter ${ms}ms ease`;
    cam.style.transform = `translate(${this.W / 2 + dx * this.u}px,${this.H / 2 + dy * this.u}px) rotate(${r}deg) scale(${s}) translate(${-(l + rr) / 2}px,${-(t + b) / 2}px)`;
  }
  leave(e, frames = [{ opacity: 1 }, { opacity: 0, filter: `blur(${this.u * 0.15}px)` }], ms = 320) {
    this.anim(e, frames, { duration: ms, easing: "ease-in", fill: "forwards" });
    this.later(() => e.remove(), ms + 20);
  }
  // particle layer: draw(ctx, dt, w, h, tSec) runs via the master rAF loop, viewport-clipped per monitor
  canvas(draw) {
    const c = this.el("canvas", "", this.root);
    const viewX = this.viewSide === "right" ? Math.round(this.W / 2) : 0;
    const viewW = this.viewSide === "full" ? this.W : Math.ceil(this.W / 2);
    const dpr = this.W >= 2200 ? 1 : Math.min(1.25, devicePixelRatio || 1);
    c.style.left = `${viewX}px`;
    c.style.width = `${viewW}px`;
    c.style.height = `${this.H}px`;
    c.width = Math.max(1, Math.round(viewW * dpr));
    c.height = Math.max(1, Math.round(this.H * dpr));
    const ctx = c.getContext("2d");
    this.canvasTasks.push({ draw, ctx, viewX, viewW, dpr });
    return c;
  }
  tickCanvases(dt, nowSec) {
    this.now = nowSec;
    for (const fn of this.frameTasks.slice()) fn(dt, nowSec);
    for (const task of this.canvasTasks) {
      const { draw, ctx, viewX, viewW, dpr } = task;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, this.H);
      ctx.translate(-viewX, 0);
      draw(ctx, dt, this.W, this.H, nowSec);
      ctx.restore();
    }
  }
  css(name) {
    return getComputedStyle(this.app.host).getPropertyValue(name).trim();
  }
}

/* ---------- colours ---------- */

const PALETTES = {
  kleim: { a: "#ff6b1a", b: "#ffb357", c: "#8d93b3", bg: "#0a0b10", fg: "#f3f1ec", on: "#1a0c04" },
  papier: { a: "#f23a08", b: "#ffb066", c: "#a77d18", bg: "#fdfaf5", fg: "#2a211c", on: "#a81f00" },
};
const COLOR_NAMES = { cover: "Cover", kleim: "Kleim", papier: "Papier" };

function hueOf([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 14) return null;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}
function fromCover(p) {
  if (!p) return PALETTES.kleim;
  const hs = [p.primary, p.accent, p.on_dark, p.background_dark].filter(Boolean).map(hueOf).filter((h) => h != null);
  if (!hs.length) return { a: "#ffffff", b: "#c9ccd6", c: "#8e93a3", bg: "#0b0c10", fg: "#f3f1ec", on: "#14151b" };
  const h = hs[0];
  let h2 = hs.find((x) => Math.abs(((x - h + 540) % 360) - 180) > 28);
  if (h2 == null) h2 = (h + 42) % 360;
  return { a: `hsl(${h} 96% 68%)`, b: `hsl(${h2} 92% 78%)`, c: `hsl(${(h2 + 18) % 360} 34% 62%)`, bg: `hsl(${h} 38% 6%)`, fg: "#f6f3ee", on: `hsl(${h} 70% 13%)` };
}

/* ---------- app ---------- */

class Verse {
  constructor() {
    const h = (this.host = document.createElement("div"));
    h.id = "kleim-verse";
    h.setAttribute("role", "dialog");
    h.setAttribute("aria-label", "Animierte Lyrics");
    h.innerHTML = `<div class="kv-glow"></div><div class="kv-shade"></div><div class="kv-stage"></div><div class="kv-rest"></div>
      <div class="kv-ui kv-top"><div class="kv-song"></div><div class="kv-tools">
        <button class="kv-btn" data-a="play" title="Wiedergabe / Pause (Leertaste)" aria-label="Wiedergabe oder Pause"><i class="mdi mdi-pause"></i></button>
        <button class="kv-btn" data-a="pin" title="Aktuelle Animation anpinnen (P)" aria-label="Aktuelle Animation anpinnen" aria-pressed="false"><i class="mdi mdi-pin-outline"></i></button>
        <button class="kv-btn" data-a="color" title="Farben wechseln"></button>
        <div class="kv-off" title="Text früher oder später zeigen (+ / −)"><button class="kv-btn" data-a="less" aria-label="Text später">−</button><output></output><button class="kv-btn" data-a="more" aria-label="Text früher">+</button></div>
        <button class="kv-btn" data-a="dualwin" title="2. Bildschirm-Fenster öffnen / schließen (D)" aria-pressed="false"><i class="mdi mdi-monitor-multiple"></i><span>2. Screen</span></button>
        <button class="kv-btn" data-a="full" title="Vollbild" aria-label="Vollbild"><i class="mdi mdi-fullscreen"></i></button>
        <button class="kv-btn kv-x" data-a="close" title="Schließen (Esc)" aria-label="Lyrics schließen"><i class="mdi mdi-close"></i></button></div></div>
      <div class="kv-ui kv-bot"><div class="kv-styles" role="group" aria-label="Animationsstil"></div></div>`;
    const $ = (s) => h.querySelector(s);
    this.stage = $(".kv-stage");
    this.rest = $(".kv-rest");
    this.glow = $(".kv-glow");
    this.songBox = $(".kv-song");
    this.out = $("output");
    this.playBtn = $("[data-a=play]");
    this.pinBtn = $("[data-a=pin]");
    this.dualWinBtn = $("[data-a=dualwin]");
    this.fullBtn = $("[data-a=full]");
    this.colorBtn = $("[data-a=color]");
    this.styleBar = $(".kv-styles");
    this.playIcon = this.playBtn.querySelector("i");
    this.pinIcon = this.pinBtn.querySelector("i");
    this.fullIcon = this.fullBtn.querySelector("i");
    applyMdiIcon(this.playIcon, "pause");
    applyMdiIcon(this.pinIcon, "pin-outline");
    applyMdiIcon(this.dualWinBtn.querySelector("i"), "monitor-multiple");
    applyMdiIcon(this.fullIcon, "fullscreen");
    applyMdiIcon($("[data-a=close] i"), "close");
    this.lastPlaying = null;
    this.companion = null;
    this.mirrorScene = null;
    this.currentCssVars = null;
    this.clockSec = 0;
    this.songPos = 0;
    this.songT = 0;

    this.renderStyleBar();
    this.styleBar.addEventListener("contextmenu", (e) => {
      const b = e.target.closest("button[data-style]");
      const id = b?.dataset.style;
      if (!id || id === "auto" || id === "pinned") return;
      e.preventDefault();
      this.togglePin(id);
    });
    this.lines = [];
    this.words = [];
    this.song = null;
    this.lastItemUri = "";
    this.cur = -1;
    this.bag = [];
    h.addEventListener("click", (e) => this.click(e));
    for (const t of ["pointermove", "pointerdown"]) h.addEventListener(t, () => this.wake());
    this.onKey = (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const orderedIds = this.getOrderedStyleIds();
      const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (e.key === "Escape") this.close();
      else if (go) this.setStyle(orderedIds[(orderedIds.indexOf(prefs.style) + go + orderedIds.length) % orderedIds.length]);
      else if (e.key === " ") togglePlayback();
      else if (e.key === "+" || e.key === "=") this.shiftOffset(0.1);
      else if (e.key === "-" || e.key === "_") this.shiftOffset(-0.1);
      else if (e.key.toLowerCase() === "p" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.style?.id) this.togglePin(this.style.id);
      } else if (e.key.toLowerCase() === "d" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        this.toggleCompanion();
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    this.onResize = () => {
      this.updateWindowChrome();
      clearTimeout(this.rt);
      this.rt = setTimeout(() => this.rebuild(), 180);
    };
    this.onFullscreen = () => this.updateWindowChrome();
  }

  updateWindowChrome() {
    const isFull = document.fullscreenElement === this.host || Boolean(document.fullscreenElement);
    this.host.classList.toggle("kv-win-controls", IS_WINDOWS && !isFull);
    applyMdiIcon(this.fullIcon, isFull ? "fullscreen-exit" : "fullscreen");
  }

  shiftOffset(delta) {
    prefs.offset = Math.round((prefs.offset + delta) * 10) / 10;
    save();
    this.label();
  }

  syncPlayIcon() {
    const playing = isPlaying();
    if (playing !== this.lastPlaying) {
      this.lastPlaying = playing;
      applyMdiIcon(this.playIcon, playing ? "pause" : "play");
    }
  }

  async open() {
    document.body.append(this.host);
    addEventListener("keydown", this.onKey, true);
    addEventListener("resize", this.onResize);
    document.addEventListener("fullscreenchange", this.onFullscreen);
    this.updateWindowChrome();
    this.label();
    this.paint(null);
    this.syncPlayIcon();
    this.wake();
    this.message("Lyrics werden geladen …");
    notifyState(true);
    try { this.lock = await navigator.wakeLock?.request("screen"); } catch {}
    await Promise.all(["800 40px 'KV Outfit'", "300 40px 'KV Outfit'", "800 40px 'KV Archivo'", "700 40px 'KV Bodoni'"].map((f) => document.fonts.load(f).catch(() => {})));
    if (!this.host.isConnected) return;
    let lastNow = performance.now();
    const loop = (now) => {
      if (!this.host.isConnected) return;
      const curNow = typeof now === "number" ? now : performance.now();
      const dt = Math.min(0.05, Math.max(0, (curNow - lastNow) / 1000));
      lastNow = curNow;
      this.clockSec = curNow / 1000;
      try {
        this.syncPlayIcon();
        this.frame();
        if (this.scene) {
          this.scene.now = this.clockSec;
          this.scene.pos = this.songPos;
          this.scene.tickCanvases(dt, this.clockSec);
        }
        if (this.mirrorScene) {
          this.mirrorScene.now = this.clockSec;
          this.mirrorScene.pos = this.songPos;
          this.mirrorScene.tickCanvases(dt, this.clockSec);
        }
      } catch (err) {
        console.error("[MA Animated Lyrics]", err);
      }
      this.raf = requestAnimationFrame(loop);
    };
    loop(lastNow);
  }

  close() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.idle);
    clearTimeout(this.rt);
    removeEventListener("keydown", this.onKey, true);
    removeEventListener("resize", this.onResize);
    document.removeEventListener("fullscreenchange", this.onFullscreen);
    if (document.fullscreenElement === this.host) document.exitFullscreen?.();
    this.lock?.release?.();
    this.scene?.close();
    this.mirrorScene?.close();
    this.mirrorScene = null;
    this.companion?.close();
    this.companion = null;
    this.stage.classList.remove("kv-stage-left");
    this.host.remove();
    current = null;
    notifyState(false);
  }

  syncStageLayout() {
    const split = Boolean(this.companion && this.style?.dual);
    this.stage.classList.toggle("kv-stage-left", split);
    this.companion?.stage?.classList.toggle("kv-stage-right", split);
  }

  async toggleCompanion() {
    if (this.companion) {
      if (this.companion.win && !this.companion.win.closed) {
        this.companion.close();
        return;
      }
      this.companion = null;
    }
    const comp = new DualCompanionWindow({
      onClose: () => {
        if (this.companion !== comp) return;
        this.companion = null;
        this.mirrorScene?.close();
        this.mirrorScene = null;
        this.syncStageLayout();
        this.dualWinBtn?.setAttribute("aria-pressed", "false");
        if (this.host.isConnected) this.rebuild();
      },
      onResize: () => {
        clearTimeout(this.rt);
        this.rt = setTimeout(() => this.rebuild(), 180);
      },
    });
    const ok = await comp.open();
    if (!ok) return;
    if (!this.host.isConnected) {
      comp.close();
      return;
    }
    this.companion = comp;
    this.syncStageLayout();
    this.dualWinBtn?.setAttribute("aria-pressed", "true");
    comp.syncTheme(this.currentCssVars, prefs.color === "papier", prefs.color === "kleim");
    comp.syncCover(this.song?.cover || "");
    comp.syncRest(this.rest, this.rest.classList.contains("on"));
    this.rebuild();
  }

  wake() {
    this.host.classList.remove("kv-idle");
    clearTimeout(this.idle);
    this.idle = setTimeout(() => this.host.classList.add("kv-idle"), 3200);
  }

  getOrderedStyleIds() {
    const pinnedSet = new Set(prefs.pinned);
    return [
      "auto",
      ...(prefs.pinned.length ? ["pinned"] : []),
      ...prefs.pinned,
      ...ALL_STYLES.map((s) => s.id).filter((id) => !pinnedSet.has(id)),
    ];
  }

  renderStyleBar() {
    const prevScroll = this.styleBar.scrollLeft;
    const pinnedSet = new Set(prefs.pinned);
    const byId = new Map(ALL_STYLES.map((s) => [s.id, s]));
    const pinnedStyles = prefs.pinned.map((id) => byId.get(id)).filter(Boolean);
    const unpinnedStyles = ALL_STYLES.filter((s) => !pinnedSet.has(s.id));

    const makeModeBtn = (id, text, iconName) => {
      const b = document.createElement("button");
      b.className = "kv-btn";
      b.dataset.style = id;
      if (iconName) {
        const ic = document.createElement("i");
        ic.className = `mdi mdi-${iconName}`;
        applyMdiIcon(ic, iconName);
        b.append(ic);
      }
      b.append(document.createTextNode(text));
      return b;
    };

    const makeStyleBtn = (s, isPinned) => {
      const b = document.createElement("button");
      b.className = `kv-btn${isPinned ? " is-pinned" : ""}${s.dual ? " is-dual" : ""}`;
      b.dataset.style = s.id;
      b.append(document.createTextNode(s.name));
      const pin = document.createElement("span");
      pin.className = "kv-pin";
      pin.dataset.pin = s.id;
      pin.title = isPinned ? "Pin lösen" : "Animation anpinnen";
      pin.setAttribute("aria-label", `${s.name} ${isPinned ? "lösen" : "anpinnen"}`);
      const ic = document.createElement("i");
      const iconName = isPinned ? "pin" : "pin-outline";
      ic.className = `mdi mdi-${iconName}`;
      applyMdiIcon(ic, iconName);
      pin.append(ic);
      b.append(pin);
      return b;
    };

    const frag = document.createDocumentFragment();
    frag.append(makeModeBtn("auto", "Auto"));
    if (pinnedStyles.length) {
      frag.append(makeModeBtn("pinned", `Angepinnt (${pinnedStyles.length})`, "pin"));
    }
    for (const s of pinnedStyles) frag.append(makeStyleBtn(s, true));
    if (pinnedStyles.length && unpinnedStyles.length) {
      const sep = document.createElement("span");
      sep.className = "kv-sep";
      sep.setAttribute("aria-hidden", "true");
      frag.append(sep);
    }
    for (const s of unpinnedStyles) frag.append(makeStyleBtn(s, false));

    this.styleBar.replaceChildren(frag);
    this.styleBar.scrollLeft = prevScroll;
    this.updatePinUi();
  }

  updatePinUi() {
    const activeId = this.style?.id;
    const activeName = this.style?.name || "";
    const isActivePinned = Boolean(activeId && prefs.pinned.includes(activeId));
    const isRotating = prefs.style === "auto" || prefs.style === "pinned";

    this.pinBtn.disabled = !activeId;
    this.pinBtn.setAttribute("aria-pressed", String(isActivePinned));
    this.pinBtn.title = activeId
      ? `${isActivePinned ? "Pin lösen" : "Aktuelle Animation anpinnen"}: ${activeName} (P)`
      : "Aktuelle Animation anpinnen (P)";
    this.pinBtn.setAttribute("aria-label", this.pinBtn.title);
    applyMdiIcon(this.pinIcon, isActivePinned ? "pin" : "pin-outline");

    for (const b of this.styleBar.children) {
      if (!b.dataset?.style) continue;
      b.classList.toggle("kv-running", isRotating && b.dataset.style === activeId);
    }
  }

  togglePin(id) {
    if (!id || !ALL_STYLES.some((s) => s.id === id)) return;
    const idx = prefs.pinned.indexOf(id);
    if (idx >= 0) prefs.pinned.splice(idx, 1);
    else prefs.pinned.push(id);
    this.bag = [];

    let needRebuild = false;
    if (prefs.style === "pinned") {
      if (!prefs.pinned.length) {
        prefs.style = "auto";
        this.pick(true);
        needRebuild = true;
      } else if (!prefs.pinned.includes(this.style?.id)) {
        this.pick(true);
        needRebuild = true;
      }
    }

    save();
    this.renderStyleBar();
    this.label(false);
    if (needRebuild) this.rebuild();
  }

  click(e) {
    const pin = e.target.closest("[data-pin]");
    if (pin) {
      e.stopPropagation();
      return this.togglePin(pin.dataset.pin);
    }
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.style) return this.setStyle(b.dataset.style);
    const a = b.dataset.a;
    if (a === "close") return this.close();
    if (a === "play") {
      togglePlayback();
      return this.syncPlayIcon();
    }
    if (a === "pin") {
      if (this.style?.id) this.togglePin(this.style.id);
      return;
    }
    if (a === "dualwin") return this.toggleCompanion();
    if (a === "full") document.fullscreenElement ? document.exitFullscreen?.() : this.host.requestFullscreen?.();
    else if (a === "color") {
      const all = Object.keys(COLOR_NAMES);
      prefs.color = all[(all.indexOf(prefs.color) + 1) % all.length];
      this.paint(this.palette);
      this.rebuild();
    } else if (a === "less" || a === "more") {
      return this.shiftOffset(a === "more" ? 0.1 : -0.1);
    }
    save();
    this.label();
  }

  setStyle(id) {
    if (id === "pinned" && !prefs.pinned.length) return;
    prefs.style = id;
    this.bag = [];
    save();
    this.pick(true);
    this.label(true);
    this.rebuild();
  }

  label(scroll = true) {
    this.colorBtn.textContent = `Farben: ${COLOR_NAMES[prefs.color]}`;
    this.out.textContent = `${prefs.offset > 0 ? "+" : ""}${prefs.offset.toFixed(1).replace(".", ",")} s`;
    for (const b of this.styleBar.children) {
      if (!b.dataset?.style) continue;
      const on = b.dataset.style === prefs.style;
      b.setAttribute("aria-pressed", String(on));
      if (on && scroll) this.styleBar.scrollTo({ left: b.offsetLeft - (this.styleBar.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
    }
    this.updatePinUi();
  }

  paint(palette) {
    this.palette = palette;
    const p = prefs.color === "cover" ? fromCover(palette) : PALETTES[prefs.color] || PALETTES.kleim;
    this.currentCssVars = p;
    for (const [k, v] of Object.entries(p)) this.host.style.setProperty(`--${k}`, v);
    this.host.classList.toggle("kv-paper", prefs.color === "papier");
    this.host.classList.toggle("kv-kleim", prefs.color === "kleim");
    this.companion?.syncTheme(p, prefs.color === "papier", prefs.color === "kleim");
  }

  message(text) {
    this.scene?.close();
    this.scene = null;
    this.mirrorScene?.close();
    this.mirrorScene = null;
    this.restKey = "";
    this.rest.replaceChildren(Object.assign(document.createElement("p"), { textContent: text }));
    this.rest.classList.add("on");
    this.companion?.syncRest(this.rest, true);
  }

  async load(song) {
    this.song = song;
    this.lines = [];
    this.words = [];
    this.cur = -1;
    this.restKey = "";
    this.state = "loading";
    this.scene?.close();
    this.scene = null;
    this.mirrorScene?.close();
    this.mirrorScene = null;
    this.host.querySelector(".kv-plain")?.remove();
    this.glow.style.backgroundImage = song.cover ? `url("${song.cover}")` : "none";
    this.glow.classList.toggle("on", !!song.cover);
    this.companion?.syncCover(song.cover || "");
    this.songBox.replaceChildren();
    if (song.cover) this.songBox.append(Object.assign(new Image(), { src: song.cover, alt: "" }));
    const box = document.createElement("div");
    box.append(Object.assign(document.createElement("b"), { textContent: song.title }), Object.assign(document.createElement("span"), { textContent: song.artist }));
    this.songBox.append(box);
    const [palette, lyrics] = await Promise.all([
      getCoverPalette(song).catch(() => null),
      getTrackLyrics(song).catch((err) => (console.error("[MA Animated Lyrics]", err), ["", ""])),
    ]);
    if (this.song !== song) return; // skipped to another song meanwhile
    this.paint(palette);
    const [plain, lrc] = lyrics || [];
    Object.assign(this, parseLyrics(lrc, song.duration));
    this.state = this.words.length ? "synced" : plain ? "plain" : "none";
    if (this.state === "plain") {
      const p = document.createElement("div");
      p.className = "kv-plain";
      p.textContent = plain;
      this.stage.after(p);
    }
    this.pick(true);
    this.syncStageLayout();
  }

  // Auto / Angepinnt take turns: a new style every few lines, none twice until all had a turn
  pick(force) {
    if (prefs.style === "pinned" && !prefs.pinned.length) {
      prefs.style = "auto";
      save();
      this.renderStyleBar();
    }
    if (prefs.style !== "auto" && prefs.style !== "pinned") {
      this.style = ALL_STYLES.find((s) => s.id === prefs.style) || ALL_STYLES[0];
      this.updatePinUi();
      return;
    }
    if (!force && this.style && this.cur >= 0 && this.words[this.cur].line < this.until) return;
    const pool = prefs.style === "pinned"
      ? ALL_STYLES.filter((s) => prefs.pinned.includes(s.id))
      : ALL_STYLES;
    if (pool.length === 1) {
      this.style = pool[0];
      this.until = (this.words[this.cur]?.line ?? 0) + 999;
      this.updatePinUi();
      return;
    }
    const poolIds = new Set(pool.map((s) => s.id));
    this.bag = this.bag.filter((s) => poolIds.has(s.id));
    if (!this.bag.length) {
      this.bag = pool.slice().sort(() => Math.random() - 0.5);
      if (this.style && this.bag.length > 1 && this.bag.at(-1).id === this.style.id) {
        [this.bag[0], this.bag[this.bag.length - 1]] = [this.bag[this.bag.length - 1], this.bag[0]];
      }
    }
    this.style = this.bag.pop();
    this.until = (this.words[this.cur]?.line ?? 0) + 4 + Math.floor(Math.random() * 3);
    this.updatePinUi();
  }

  rebuild() {
    this.scene?.close();
    this.scene = null;
    this.mirrorScene?.close();
    this.mirrorScene = null;
    this.syncStageLayout();
    if (this.cur >= 0) this.show(this.cur, true);
  }

  stepScene(target, stageOverride, i, w, jump) {
    let sc = this[target];
    if (!sc) {
      sc = this[target] = new Scene(this, this.style, stageOverride);
      sc.now = this.clockSec;
      sc.pos = this.songPos;
      // replay the running line so that stacked styles look the same as when heard from its start
      for (let j = w.first; j < i; j++) sc.step(j, true);
      sc.step(i, jump && w.k > 0);
    } else {
      sc.now = this.clockSec;
      sc.pos = this.songPos;
      sc.step(i, jump);
    }
  }

  show(i, jump) {
    const w = this.words[i];
    if ((prefs.style === "auto" || prefs.style === "pinned") && w.k === 0 && w.line >= this.until) {
      this.pick(true);
      this.scene?.close();
      this.scene = null;
      this.mirrorScene?.close();
      this.mirrorScene = null;
      this.syncStageLayout();
    }
    if (this.companion && !this.style?.dual) {
      if (w.line % 2 === 1) {
        this.stepScene("mirrorScene", this.companion.stage, i, w, jump);
      } else {
        this.stepScene("scene", null, i, w, jump);
      }
      return;
    }
    this.stepScene("scene", null, i, w, jump);
    if (this.companion) {
      this.stepScene("mirrorScene", this.companion.stage, i, w, jump);
    }
  }

  frame() {
    const p = player();
    if (!p) {
      if (this.state !== "idle") {
        this.state = "idle";
        this.song = null;
        this.lastItemUri = "";
        this.message("Gerade läuft nichts. Starte einen Song, dann erscheinen hier die Lyrics.");
      }
      return;
    }
    this.songPos = p.pos;
    const itemUri = p.item?.uri || "";
    if (!this.song || itemUri !== this.lastItemUri) {
      this.lastItemUri = itemUri;
      const song = songOf(p.item);
      if (song.id !== this.song?.id) this.load(song);
    }
    if (this.state !== "synced") return this.showRest(p.pos, null);

    const t = p.pos + prefs.offset + LEAD;
    this.songT = t;
    let i = this.cur;
    const ws = this.words;
    if (i >= ws.length || (i >= 0 && ws[i].t > t) || (ws[i + 4] && ws[i + 4].t <= t)) {
      // seek: find the word directly
      let lo = -1, hi = ws.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; ws[m].t <= t ? (lo = m) : (hi = m - 1); }
      this.cur = lo;
      this.scene?.close();
      this.scene = null;
      this.mirrorScene?.close();
      this.mirrorScene = null;
      if (lo >= 0 && t < this.lines[ws[lo].line].end + 1.2) this.show(lo, true);
    } else {
      while (ws[i + 1] && ws[i + 1].t <= t) { this.cur = ++i; this.show(i, false); }
    }
    this.showRest(t, ws[this.cur] || null);
  }

  showRest(t, w) {
    let key = "";
    let next = null;
    if (this.state !== "synced") key = this.state;
    else {
      const line = w && this.lines[w.line];
      next = this.lines[w ? w.line + 1 : 0];
      if (!w) key = "intro";
      else if (t > line.end + 0.6 && (!next || next.t - line.end > 4) && (!next || next.t - t > 0.5)) key = next ? "break" : "end";
    }
    if (key !== this.restKey) {
      this.restKey = key;
      const isOn = !!key && key !== "plain";
      this.rest.classList.toggle("on", isOn);
      if (key) {
        this.scene?.close();
        this.scene = null;
        this.mirrorScene?.close();
        this.mirrorScene = null;
        const add = (tag, text) => this.rest.append(Object.assign(document.createElement(tag), { textContent: text }));
        this.rest.replaceChildren();
        if (key !== "break" && this.song) {
          if (this.song.cover) this.rest.append(Object.assign(new Image(), { src: this.song.cover, alt: "" }));
          add("b", this.song.title);
          add("span", this.song.artist);
        }
        if (key === "loading") add("p", "Lyrics werden geladen …");
        if (key === "none") add("p", "Für diesen Song gibt es keine Lyrics.");
        if (next) {
          const d = document.createElement("div");
          d.className = "kv-dots";
          d.innerHTML = "<i></i><i></i><i></i><i></i>";
          this.rest.append(d);
          this.restFrom = t;
        }
      }
      this.companion?.syncRest(this.rest, isOn);
    }
    if (key && next) {
      const left = next.t - t;
      const n = 4 - Math.floor((left / Math.max(1, next.t - this.restFrom)) * 4.99);
      this.rest.querySelectorAll(".kv-dots i").forEach((d, k) => d.classList.toggle("on", k < n));
      this.companion?.syncRestDots(n);
    }
  }
}

let current = null;
export function isVerseOpen() {
  return Boolean(current);
}
export function openVerse() {
  if (current) return;
  current = new Verse();
  current.open();
}
export function closeVerse() {
  current?.close();
}
export function toggleVerse() {
  if (current) closeVerse();
  else openVerse();
}
