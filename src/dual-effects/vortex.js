// 2x Vortex: Binary Gravitational Lensing & Figure-8 Lemniscate (∞) Orbital Typography.
// Exported factory signature: export const dualVortex = (S) => ({ step(i) { ... } });

const OUT = "cubic-bezier(.16,1,.3,1)";
const rnd = (n) => {
  let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const SVG_NS = "http://www.w3.org/2000/svg";

const parseRGB = (str, fallback = [255, 179, 87]) => {
  if (!str) return fallback;
  const s = str.trim();
  if (s[0] === "#") {
    const h = s.slice(1);
    if (h.length === 3) {
      return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)];
    }
    if (h.length >= 6) {
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
  }
  const m = s.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (m) return [+m[1], +m[2], +m[3]];
  return fallback;
};

const rgbA = (rgb, a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(a, 0, 1).toFixed(3)})`;

// Choose editorial serif (KV Bodoni) vs geometric sans (KV Outfit) contrast pairing
const pickTypeface = (w) => {
  const clean = w.text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  const isLast = w.k === w.n - 1 && w.n > 1;
  const isLong = clean.length >= 6;
  const isShort = clean.length <= 3;
  // Emphasize longer or closing words in high-contrast KV Bodoni serif; punchy words in KV Outfit
  if (isLast || (isLong && w.i % 3 !== 0) || (!isShort && w.i % 2 === 1)) {
    return {
      family: "KV Bodoni",
      wt: isLast ? 800 : 700,
      italic: w.i % 3 === 1 && clean.length >= 4,
      track: "-0.025em",
      sizeBoost: 1.08,
    };
  }
  return {
    family: "KV Outfit",
    wt: 800,
    italic: false,
    track: "-0.03em",
    sizeBoost: 0.98,
  };
};

// Map Bernoulli Lemniscate parameter t to stage coordinates crossing through (seamX, 0)
const sampleLemniscate = (t, seamX, lx, rx, radialScale, yScale, wobbleAmp, wobblePhase) => {
  const sinT = Math.sin(t);
  const cosT = Math.cos(t);
  const denom = 1 + sinT * sinT;
  const xNorm = cosT / denom; // [-1, 1], crosses 0 at t = PI/2, 3PI/2
  const yNorm = (sinT * cosT) / denom; // [-0.5, 0.5]

  const leftSpan = Math.max(2.5, (seamX - lx) * 1.62);
  const rightSpan = Math.max(2.5, (rx - seamX) * 1.62);
  const spanX = xNorm < 0 ? leftSpan : rightSpan;

  // Roche-lobe breathing harmonic so streamlines curve gracefully around each attractor
  const lobeWobble = 1 + Math.sin(t * 2 + wobblePhase) * wobbleAmp;
  const x = seamX + xNorm * spanX * radialScale * lobeWobble;
  const y = yNorm * yScale * radialScale * (1 + Math.cos(t * 3 - wobblePhase) * wobbleAmp * 0.65);
  return { x, y };
};

export const dualVortex = (S) => {
  const doc = S.doc;
  const makeSvg = (tag, attrs = {}, parent = null) => {
    const el = doc.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (parent) parent.appendChild(el);
    return el;
  };

  // --- Palette cache (refreshed periodically & on each word kick) ---
  let colA = [255, 107, 26];
  let colB = [255, 179, 87];
  let colC = [141, 147, 179];
  const refreshColors = () => {
    colA = parseRGB(S.css("--a"), colA);
    colB = parseRGB(S.css("--b"), colB);
    colC = parseRGB(S.css("--c"), colC);
  };
  refreshColors();

  // --- Dual-screen geometry ---
  const getGeom = () => {
    const seamX = S.seamX ?? 0;
    const lx = S.lx ?? -S.vw * 0.25;
    const rx = S.rx ?? S.vw * 0.25;
    const lw = S.lw ?? S.vw * 0.43;
    const rw = S.rw ?? S.vw * 0.43;
    return { seamX, lx, rx, lw, rw };
  };

  // --- Background SVG layer: Astrolabe Reticles & Constellation Paths ---
  const svg = makeSvg("svg", {
    width: S.W,
    height: S.H,
    viewBox: `${-S.vw / 2} ${-S.vh / 2} ${S.vw} ${S.vh}`,
    style: "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;",
  }, S.root);
  let lastVw = S.vw;
  let lastVh = S.vh;

  // Build one rotating multi-ring astrolabe reticle centered at (0,0) in stage units
  const buildAstrolabe = (idSuffix) => {
    const g = makeSvg("g", { class: `kv-vx-astro-${idSuffix}` }, svg);

    // Outer degree ring with ticks
    const outer = makeSvg("g", {}, g);
    makeSvg("circle", {
      r: 3.15, fill: "none", stroke: "var(--c)", "stroke-width": 0.018,
      "stroke-dasharray": "0.18 0.14 0.72 0.14", opacity: 0.48,
    }, outer);
    for (let k = 0; k < 36; k++) {
      const ang = (k / 36) * Math.PI * 2;
      const major = k % 9 === 0;
      const mid = k % 3 === 0;
      const r1 = major ? 2.86 : mid ? 2.98 : 3.06;
      const r2 = 3.15;
      makeSvg("line", {
        x1: Math.cos(ang) * r1, y1: Math.sin(ang) * r1,
        x2: Math.cos(ang) * r2, y2: Math.sin(ang) * r2,
        stroke: major ? "var(--b)" : "var(--c)",
        "stroke-width": major ? 0.028 : 0.014,
        opacity: major ? 0.85 : 0.4,
      }, outer);
    }

    // Middle eccentric elliptical chronometer ring
    const middle = makeSvg("g", {}, g);
    makeSvg("ellipse", {
      rx: 2.55, ry: 2.02, fill: "none", stroke: "var(--b)", "stroke-width": 0.022,
      "stroke-dasharray": "0.42 0.12 0.08 0.12", opacity: 0.62,
    }, middle);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      makeSvg("circle", {
        cx: Math.cos(a) * 2.55, cy: Math.sin(a) * 2.02, r: 0.055,
        fill: "var(--b)", opacity: 0.9,
      }, middle);
    }

    // Inner counter-rotating reticle arcs
    const inner = makeSvg("g", {}, g);
    makeSvg("circle", {
      r: 1.72, fill: "none", stroke: "var(--a)", "stroke-width": 0.02,
      "stroke-dasharray": "0.95 0.55 0.35 0.55", opacity: 0.72,
    }, inner);
    makeSvg("circle", {
      r: 1.28, fill: "none", stroke: "var(--c)", "stroke-width": 0.012,
      "stroke-dasharray": "0.06 0.12", opacity: 0.45,
    }, inner);

    // Subtle hairline crosshairs
    const cross = makeSvg("g", { stroke: "var(--c)", "stroke-width": 0.011, opacity: 0.34 }, g);
    makeSvg("line", { x1: -3.55, y1: 0, x2: -2.0, y2: 0 }, cross);
    makeSvg("line", { x1: 2.0, y1: 0, x2: 3.55, y2: 0 }, cross);
    makeSvg("line", { x1: 0, y1: -3.55, x2: 0, y2: -2.0 }, cross);
    makeSvg("line", { x1: 0, y1: 2.0, x2: 0, y2: 3.55 }, cross);

    return { g, outer, middle, inner, cross };
  };

  const astroLeft = buildAstrolabe("l");
  const astroRight = buildAstrolabe("r");

  // Orbital guide & constellation SVG group on top of subtle rings
  const constGroup = makeSvg("g", { class: "kv-vx-const" }, svg);
  const constRing = makeSvg("ellipse", {
    rx: 2.4, ry: 1.85, fill: "none", stroke: "var(--b)",
    "stroke-width": 0.016, "stroke-dasharray": "0.14 0.18", opacity: 0.35,
  }, constGroup);
  const constPath = makeSvg("path", {
    fill: "none", stroke: "var(--b)", "stroke-width": 0.022,
    "stroke-dasharray": "0.12 0.14", "stroke-linecap": "round",
    opacity: 0.68,
  }, constGroup);
  const constNodesGroup = makeSvg("g", {}, constGroup);
  const constNodePool = [];
  const getConstNode = (idx) => {
    if (!constNodePool[idx]) {
      constNodePool[idx] = makeSvg("circle", {
        r: 0.055, fill: "var(--a)", stroke: "var(--b)", "stroke-width": 0.02, opacity: 0,
      }, constNodesGroup);
    }
    return constNodePool[idx];
  };

  // --- Layer for words ---
  const wordLayer = S.el("div", "", S.root);
  wordLayer.style.cssText = "position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none;";

  // --- 85 Deterministic Lemniscate Particles ---
  const PARTICLE_COUNT = 85;
  const particles = Array.from({ length: PARTICLE_COUNT }, (_, idx) => {
    const r0 = rnd(idx * 17 + 3);
    const r1 = rnd(idx * 31 + 11);
    const r2 = rnd(idx * 47 + 23);
    const r3 = rnd(idx * 59 + 37);
    const r4 = rnd(idx * 71 + 53);
    const band = idx % 3;
    return {
      idx,
      t0: r0 * Math.PI * 2,
      speed: (0.28 + r1 * 0.42) * (band === 2 ? -1 : 1), // counter-streaming Roche shells
      radial: 0.46 + Math.pow(r2, 0.85) * 0.72,
      yStretch: 3.1 + r3 * 3.2,
      wobbleAmp: 0.04 + r4 * 0.09,
      wobblePhase: r1 * Math.PI * 2,
      size: 0.9 + r3 * 1.9,
      hueSlot: band, // 0: --a, 1: --b, 2: --c
      alpha: 0.25 + r2 * 0.55,
      phaseAcc: 0,
    };
  });

  // --- Simulation & State ---
  let activeLineId = -1;
  let primarySide = 0; // 0 = left (lx), 1 = right (rx)
  let kickBornSec = -1e9;
  let focalEl = null;
  let focalWordIdx = -1;

  // Shockwave pulses triggered per word
  const pulses = []; // { x, y, bornSec, life, maxR, rgb }

  // Companion orbital constellation words
  let orbitalWords = []; // { el, idx, k, total, fromX, fromY, arcSign, launchSec, launchDur, leaving }

  const removeOrbital = (item, immediate = false) => {
    item.leaving = true;
    if (immediate) {
      item.el.remove();
      return;
    }
    const curTf = item.el.style.transform || "translate(-50%,-50%) scale(1)";
    const curOp = Number(item.el.style.opacity || 0.9);
    item.el.style.transition = "none";
    S.leave(
      item.el,
      [
        { opacity: curOp, transform: curTf },
        { opacity: 0, transform: `${curTf} scale(0.45)` },
      ],
      320
    );
  };

  // Compute target constellation position around companion well (cx, 0)
  const getOrbitalSlot = (slotIdx, totalCount, nowSec, cx, cw) => {
    const count = Math.max(1, totalCount);
    const orbitRx = clamp(cw * 0.34, 1.85, 3.1);
    const orbitRy = clamp(S.vh * 0.26, 1.5, 2.35);
    const baseSpin = nowSec * 0.22 * (primarySide === 0 ? 1 : -1);
    const angle = baseSpin + (slotIdx / count) * Math.PI * 2 - Math.PI / 2;

    // Gentle 3D tilt for depth
    const x = cx + Math.cos(angle) * orbitRx;
    const y = Math.sin(angle) * orbitRy;
    const depth = Math.sin(angle); // [-1 back, +1 front]
    const z = depth * 1.15;
    const scale = 0.78 + (depth + 1) * 0.15;
    const opacity = 0.52 + (depth + 1) * 0.24;
    return { x, y, z, scale, opacity, angle, orbitRx, orbitRy };
  };

  // Launch a word element from primary well to companion well across S.seamX
  const launchToCompanion = (w, fromX, fromY, nowSec, instant) => {
    const { cw } = primarySide === 0
      ? { cw: getGeom().rw }
      : { cw: getGeom().lw };
    const tf = pickTypeface(w);
    const e = S.word(w, {
      size: clamp(0.86 * tf.sizeBoost, 0.58, 0.98),
      wt: tf.family === "KV Bodoni" ? 700 : 700,
      family: tf.family,
      max: cw * 0.52,
    });
    e.style.letterSpacing = tf.track;
    if (tf.italic) e.style.fontStyle = "italic";
    e.style.color = w.k % 2 === 0 ? "var(--fg)" : "var(--b)";
    e.style.textShadow = `0 0 ${S.u * 0.18}px ${rgbA(colB, 0.35)}`;
    e.style.zIndex = "2";
    wordLayer.appendChild(e);

    const arcSign = (w.k % 2 === 0 ? -1 : 1) * (0.7 + rnd(w.i * 13 + 7) * 0.5);
    orbitalWords.push({
      el: e,
      idx: w.i,
      k: w.k,
      fromX,
      fromY,
      arcSign,
      launchSec: instant ? nowSec - 10 : nowSec,
      launchDur: 0.56,
      leaving: false,
    });
  };

  // Build focal hero word with per-letter radial bloom from deep Z
  const showFocalWord = (w, px, pw, instant) => {
    if (focalEl) {
      const old = focalEl;
      focalEl = null;
      if (instant) {
        old.remove();
      } else {
        const curTf = old.style.transform || `translate(-50%,-50%) translate3d(${px * S.u}px,0,0)`;
        old.style.transition = "none";
        S.leave(
          old,
          [
            { opacity: 1, transform: curTf },
            { opacity: 0, transform: `translate(-50%,-50%) translate3d(${px * S.u}px,0,${-1.8 * S.u}px) scale(0.76)` },
          ],
          240
        );
      }
    }

    const tf = pickTypeface(w);
    const e = S.word(w, {
      size: 2.35 * tf.sizeBoost,
      wt: tf.wt,
      family: tf.family,
      letters: true,
      max: pw * 0.88,
    });
    e.style.letterSpacing = tf.track;
    if (tf.italic) e.style.fontStyle = "italic";
    e.style.color = w.k === w.n - 1 && w.n > 1 ? "var(--b)" : "var(--a)";
    e.style.zIndex = "4";
    e.style.textShadow = `0 0 ${S.u * 0.28}px ${rgbA(w.k === w.n - 1 ? colB : colA, 0.55)}, 0 0 ${S.u * 0.65}px ${rgbA(colB, 0.25)}`;
    e.style.transformStyle = "preserve-3d";
    wordLayer.appendChild(e);

    S.pose(e, { x: px, y: 0, z: 0, s: 1, o: 1 }, 0);

    // Per-letter radial bloom entrance from deep z
    const ls = e.t.ls || [];
    const mid = (ls.length - 1) / 2;
    const ms = clamp(w.dur * 900, 360, 620);

    ls.forEach((l, li) => {
      l.style.transformStyle = "preserve-3d";
      const q = mid === 0 ? 0 : (li - mid) / Math.max(1, mid); // [-1, 1]
      const scatterX = q * 0.28;
      const scatterY = (rnd(w.i * 29 + li * 7) - 0.5) * 0.26;
      const depthZ = -2.1 - Math.abs(q) * 0.9;
      const delay = Math.abs(q) * 75;

      if (instant) {
        l.style.transform = "none";
        l.style.opacity = "1";
        return;
      }

      S.anim(
        l,
        [
          {
            opacity: 0,
            transform: `translate3d(${scatterX}em,${scatterY}em,${depthZ}em) scale(0.32) rotateY(${q * 28}deg)`,
          },
          {
            opacity: 1,
            transform: `translate3d(${q * 0.03}em,0,0.18em) scale(1.06) rotateY(${q * -4}deg)`,
            offset: 0.62,
          },
          {
            opacity: 1,
            transform: "translate3d(0,0,0) scale(1) rotateY(0deg)",
          },
        ],
        { duration: ms, delay, easing: OUT, fill: "both" }
      );
    });

    focalEl = e;
    focalWordIdx = w.i;
  };

  // --- Shared Canvas2D + SVG Constellation Loop (phase-locked via nowSec) ---
  S.canvas((ctx, _dt, W, H, nowSec) => {
    const u = S.u;
    if (S.vw !== lastVw || S.vh !== lastVh) {
      lastVw = S.vw;
      lastVh = S.vh;
      svg.setAttribute("width", String(W));
      svg.setAttribute("height", String(H));
      svg.setAttribute("viewBox", `${-S.vw / 2} ${-S.vh / 2} ${S.vw} ${S.vh}`);
    }
    const { seamX, lx, rx, lw, rw } = getGeom();
    const toPxX = (ux) => W * 0.5 + ux * u;
    const toPxY = (uy) => H * 0.5 + uy * u;

    // Pure deterministic kick & boost (zero integral drift)
    const kickAge = kickBornSec > -1e8 ? Math.max(0, nowSec - kickBornSec) : 99;
    const kick = kickBornSec > -1e8 ? Math.exp(-kickAge * 2.8) : 0;
    const boost = kickBornSec > -1e8 ? 0.45 * (1 - Math.exp(-kickAge * 2.5)) : 0;

    // --- 1) Subtle gravitational lensing halos around both attractors ---
    const drawWellGlow = (cx, isPrimary) => {
      const gx = toPxX(cx);
      const gy = toPxY(0);
      const baseR = (isPrimary ? 4.4 : 3.6) * u * (1 + (isPrimary ? kick * 0.14 : kick * 0.06));
      const grad = ctx.createRadialGradient(gx, gy, baseR * 0.04, gx, gy, baseR);
      const coreRgb = isPrimary ? colA : colB;
      grad.addColorStop(0, rgbA(coreRgb, isPrimary ? 0.17 + kick * 0.12 : 0.08 + kick * 0.05));
      grad.addColorStop(0.32, rgbA(colB, isPrimary ? 0.08 + kick * 0.06 : 0.04));
      grad.addColorStop(0.68, rgbA(colC, isPrimary ? 0.028 : 0.016));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, baseR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle photon-sphere gravitational lensing ring
      const ringR = (isPrimary ? 2.45 : 2.1) * u * (1 + Math.sin(nowSec * 0.9 + (isPrimary ? 0 : Math.PI)) * 0.025 + kick * 0.04);
      ctx.strokeStyle = rgbA(coreRgb, isPrimary ? 0.22 + kick * 0.24 : 0.11 + kick * 0.08);
      ctx.lineWidth = Math.max(1, u * 0.016);
      ctx.beginPath();
      ctx.arc(gx, gy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Secondary warped Einstein arc
      ctx.strokeStyle = rgbA(colC, isPrimary ? 0.15 + kick * 0.12 : 0.08);
      ctx.lineWidth = Math.max(1, u * 0.012);
      ctx.beginPath();
      ctx.arc(gx, gy, ringR * 1.24, nowSec * 0.18, nowSec * 0.18 + Math.PI * 0.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, ringR * 1.24, nowSec * 0.18 + Math.PI, nowSec * 0.18 + Math.PI * 1.65);
      ctx.stroke();
    };

    drawWellGlow(lx, primarySide === 0);
    drawWellGlow(rx, primarySide === 1);

    // Subtle Lagrange L1 energy nexus at (seamX, 0) where the figure-8 crosses
    const sx = toPxX(seamX);
    const sy = toPxY(0);
    const l1R = (0.75 + kick * 0.55) * u;
    const l1Grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, l1R);
    l1Grad.addColorStop(0, rgbA(colB, 0.24 + kick * 0.28));
    l1Grad.addColorStop(0.45, rgbA(colA, 0.09 + kick * 0.08));
    l1Grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = l1Grad;
    ctx.beginPath();
    ctx.arc(sx, sy, l1R, 0, Math.PI * 2);
    ctx.fill();

    // --- 2) Expanding shockwave lensing rings on word trigger ---
    for (let pIdx = pulses.length - 1; pIdx >= 0; pIdx--) {
      const p = pulses[pIdx];
      const age = nowSec - p.bornSec;
      if (age >= p.life) {
        pulses.splice(pIdx, 1);
        continue;
      }
      const prog = easeOutQuint(clamp(age / p.life, 0, 1));
      const rPx = p.maxR * u * (0.18 + prog * 0.82);
      const alpha = (1 - prog) * 0.42;
      ctx.strokeStyle = rgbA(p.rgb, alpha);
      ctx.lineWidth = Math.max(1, (1 - prog * 0.7) * u * 0.036);
      ctx.beginPath();
      ctx.arc(toPxX(p.x), toPxY(p.y), rPx, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- 3) 85 Lemniscate (∞) relativistic flow particles (solid strokes, no per-particle gradient) ---
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    const wobbleTime = nowSec * 0.55;
    for (let idx = 0; idx < PARTICLE_COUNT; idx++) {
      const pt = particles[idx];
      const tCur = pt.t0 + (nowSec + boost) * pt.speed;
      // Trail delta scales up with kick for relativistic streak feel
      const trailDt = (0.045 + kick * 0.115) * (pt.speed > 0 ? 1 : -1);
      const tPrev = tCur - trailDt;

      const p1 = sampleLemniscate(tCur, seamX, lx, rx, pt.radial, pt.yStretch, pt.wobbleAmp, pt.wobblePhase + wobbleTime);
      const p0 = sampleLemniscate(tPrev, seamX, lx, rx, pt.radial, pt.yStretch, pt.wobbleAmp, pt.wobblePhase + wobbleTime);

      const x1 = toPxX(p1.x);
      const y1 = toPxY(p1.y);
      const x0 = toPxX(p0.x);
      const y0 = toPxY(p0.y);

      const baseCol = pt.hueSlot === 0 ? colA : pt.hueSlot === 1 ? colB : colC;
      const a = clamp(pt.alpha * (0.68 + kick * 0.58), 0.08, 0.88);

      // Relativistic velocity streak (solid stroke for GPU speed)
      ctx.strokeStyle = rgbA(baseCol, a * 0.72);
      ctx.lineWidth = Math.max(0.9, pt.size * (u / 105) * (1 + kick * 0.6));
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Bright head spark
      ctx.fillStyle = rgbA(pt.hueSlot === 2 ? colB : baseCol, clamp(a * 1.18, 0, 1));
      ctx.beginPath();
      ctx.arc(x1, y1, Math.max(1.0, pt.size * 0.72 * (u / 110) * (1 + kick * 0.38)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // --- 4) Update SVG Astrolabes (dual-screen primary vs companion roles) ---
    const updateAstro = (astro, cx, isPrimary) => {
      const spin = nowSec * 14 + boost * 24;
      const s = isPrimary ? 1.0 + kick * 0.07 : 0.78;
      const op = isPrimary ? 0.88 : 0.34;
      astro.g.setAttribute("transform", `translate(${cx.toFixed(3)},0) scale(${s.toFixed(3)})`);
      astro.g.setAttribute("opacity", op.toFixed(3));
      astro.outer.setAttribute("transform", `rotate(${(spin * 0.55).toFixed(2)})`);
      astro.middle.setAttribute("transform", `rotate(${(-spin * 0.85).toFixed(2)})`);
      astro.inner.setAttribute("transform", `rotate(${(spin * 1.45).toFixed(2)})`);
    };
    updateAstro(astroLeft, lx, primarySide === 0);
    updateAstro(astroRight, rx, primarySide === 1);

    // --- 5) Update Companion Orbital Constellation & glowing SVG path ---
    const compX = primarySide === 0 ? rx : lx;
    const compW = primarySide === 0 ? rw : lw;
    const total = orbitalWords.length;

    const ringRx = clamp(compW * 0.34, 1.85, 3.1);
    const ringRy = clamp(S.vh * 0.26, 1.5, 2.35);
    constRing.setAttribute("cx", compX.toFixed(3));
    constRing.setAttribute("cy", "0");
    constRing.setAttribute("rx", ringRx.toFixed(3));
    constRing.setAttribute("ry", ringRy.toFixed(3));
    constRing.setAttribute("opacity", total > 0 ? "0.42" : "0.14");

    let pathD = "";
    for (let oi = 0; oi < total; oi++) {
      const item = orbitalWords[oi];
      const slot = getOrbitalSlot(oi, total, nowSec, compX, compW);
      const tRaw = clamp((nowSec - item.launchSec) / item.launchDur, 0, 1);
      const t = easeInOutCubic(tRaw);

      let curX = slot.x;
      let curY = slot.y;
      let curZ = slot.z;
      let curS = slot.scale;
      let curRy = 0;
      let curO = slot.opacity;

      if (tRaw < 1) {
        // Quadratic 3D orbital arc soaring across S.seamX
        const ctrlX = seamX;
        const ctrlY = item.arcSign * clamp(S.vh * 0.28, 1.8, 2.8);
        const ctrlZ = 2.4;
        const omt = 1 - t;
        curX = omt * omt * item.fromX + 2 * omt * t * ctrlX + t * t * slot.x;
        curY = omt * omt * item.fromY + 2 * omt * t * ctrlY + t * t * slot.y;
        curZ = omt * omt * 0.6 + 2 * omt * t * ctrlZ + t * t * slot.z;
        curS = lerp(1.22, slot.scale, t);
        curRy = Math.sin(t * Math.PI) * (primarySide === 0 ? -36 : 36);
        curO = lerp(0.95, slot.opacity, t);
      }

      item.el.style.transition = "none";
      item.el.style.transform = `translate(-50%,-50%) translate3d(${(curX * u).toFixed(1)}px,${(curY * u).toFixed(1)}px,${(curZ * u).toFixed(1)}px) rotateY(${curRy.toFixed(1)}deg) scale(${curS.toFixed(3)})`;
      item.el.style.opacity = curO.toFixed(3);
      item.el.style.zIndex = curZ >= 0 ? "3" : "1";

      // Update SVG constellation node & path segment
      const node = getConstNode(oi);
      node.setAttribute("cx", curX.toFixed(3));
      node.setAttribute("cy", curY.toFixed(3));
      node.setAttribute("opacity", (tRaw < 1 ? 0.85 : clamp(curO + 0.15, 0.3, 0.95)).toFixed(3));

      if (oi === 0) {
        pathD += `M ${curX.toFixed(3)} ${curY.toFixed(3)}`;
      } else {
        pathD += ` L ${curX.toFixed(3)} ${curY.toFixed(3)}`;
      }
    }

    // Close constellation loop gently when >= 3 words are orbiting
    if (total >= 3) pathD += " Z";
    constPath.setAttribute("d", pathD);

    // Hide unused pooled constellation nodes
    for (let ni = total; ni < constNodePool.length; ni++) {
      constNodePool[ni].setAttribute("opacity", "0");
    }
  });

  // --- Step handler called per lyric word ---
  return {
    step(i) {
      const w = S.words[i];
      if (!w) return;
      refreshColors();

      const instant = Boolean(S.jump);
      const { seamX, lx, rx, lw, rw } = getGeom();
      const nowSec = S.now ?? 0;

      const lineChanged = w.line !== activeLineId;
      if (lineChanged) {
        // Retire old constellation words
        for (const item of orbitalWords) {
          removeOrbital(item, instant);
        }
        orbitalWords = [];

        activeLineId = w.line;
        primarySide = activeLineId % 2 === 0 ? 0 : 1;
      }

      const px = primarySide === 0 ? lx : rx;
      const pw = primarySide === 0 ? lw : rw;

      // Relativistic kick & gravitational lensing shockwaves
      kickBornSec = nowSec;
      if (!instant) {
        pulses.push({
          x: px, y: 0, bornSec: nowSec, life: 0.72,
          maxR: 3.8, rgb: w.k === w.n - 1 && w.n > 1 ? colB : colA,
        });
        // Subtle sympathetic pulse at the Lagrange crossing point
        pulses.push({
          x: seamX, y: 0, bornSec: nowSec, life: 0.54,
          maxR: 1.9, rgb: colC,
        });
        if (pulses.length > 10) pulses.splice(0, pulses.length - 10);
      }

      // On instant jump, rebuild all previously sung words of the line straight into the constellation
      if (instant) {
        for (const item of orbitalWords) removeOrbital(item, true);
        orbitalWords = [];
        for (let j = w.first; j < i; j++) {
          const prev = S.words[j];
          if (prev) launchToCompanion(prev, px, 0, nowSec, true);
        }
      } else if (!lineChanged && focalWordIdx >= w.first && focalWordIdx < i) {
        // Launch previous focal word across S.seamX along curved 3D orbital arc
        const prev = S.words[focalWordIdx];
        if (prev) launchToCompanion(prev, px, 0, nowSec, false);
      }

      // Render blazing focal word inside Primary Well astrolabe
      showFocalWord(w, px, pw, instant);
    },
  };
};
