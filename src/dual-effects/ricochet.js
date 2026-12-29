// 2× Ricochet — High-energy arcade kinetic physics & cross-bezel plasma ping-pong.
// Designed for dual-monitor setups: alternating words ricochet across S.seamX.
const OUT = "cubic-bezier(.16,1,.3,1)";
const BACK = "cubic-bezier(.34,1.56,.64,1)";

// Deterministic integer hash so both companion windows stay 100% phase-locked.
const rnd = (n) => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const extrudeShadow = (S, size, colorB, colorC, dx, dy) => {
  const step = size * S.u * 0.015;
  const parts = [];
  for (let i = 1; i <= 7; i++) {
    const col = i <= 3 ? colorB : colorC;
    parts.push(`${(dx * step * i).toFixed(2)}px ${(dy * step * i).toFixed(2)}px 0 ${col}`);
  }
  parts.push(`0 0 ${(size * S.u * 0.22).toFixed(1)}px rgba(255,255,255,0.22)`);
  return parts.join(",");
};

export const dualRicochet = (S) => {
  const root = S.root;

  // Dedicated layer stack for clean z-ordering (canvas < echo < reticle < hero).
  const canvasLayer = S.el("div", "", root);
  canvasLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:1;";

  const echoLayer = S.el("div", "", root);
  echoLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:2;perspective:1100px;";

  const reticleLayer = S.el("div", "", root);
  reticleLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:3;";

  const heroLayer = S.el("div", "", root);
  heroLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:4;";

  // Compute safe impact coordinates strictly inside Left (S.lx) or Right (S.rx) monitor.
  const targetOf = (idx) => {
    const side = idx % 2 === 0 ? -1 : 1; // -1 = Left, +1 = Right
    const cx = side < 0 ? S.lx : S.rx;
    const rawW = side < 0 ? S.lw : S.rw;
    const safeW = Math.max(2.5, rawW * 0.88);
    const jx = (rnd(idx * 17 + 3) - 0.5) * safeW * 0.14;
    const jy = (rnd(idx * 31 + 7) - 0.5) * S.vh * 0.22 - 0.18;
    return { side, x: cx + jx, y: jy, safeW, cx };
  };

  const toPxX = (x) => S.W * 0.5 + x * S.u;
  const toPxY = (y) => S.H * 0.5 + y * S.u;

  // Live Canvas2D state (driven deterministically from word index + timestamps).
  let activeIdx = -1;
  let lineId = -1;
  let impactTime = -10;
  let kick = 0;
  let portalKick = 0;
  let shot = null; // { fromNx, fromNy, ctrlNx, ctrlNy, toNx, toNy, crossNx, crossNy, seed }
  let sparks = []; // 32 deterministic directional sparks
  let rings = [];  // Expanding shockwave rings
  let nextPreview = null; // { nx, ny, side }

  // Persistent DOM references
  let heroEl = null;
  let badgeEl = null;
  const echoNodes = new Map(); // wordIdx -> element
  let reticleEl = null;
  let reticleTextEl = null;

  const spawnSparks = (x, y, dirX, dirY, seed, colA, colB, colC) => {
    const out = [];
    const baseAngle = Math.atan2(dirY, dirX);
    const palette = [colA, colB, colC, "#ffffff"];
    for (let k = 0; k < 32; k++) {
      const r1 = rnd(seed * 97 + k * 13 + 1);
      const r2 = rnd(seed * 97 + k * 13 + 2);
      const r3 = rnd(seed * 97 + k * 13 + 3);
      const r4 = rnd(seed * 97 + k * 13 + 4);
      // 70% spray forward along ricochet bounce, 30% radial scatter
      const spread = r4 < 0.7 ? (r1 - 0.5) * 1.45 : (r1 - 0.5) * Math.PI * 2;
      const ang = r4 < 0.7 ? baseAngle + spread : spread;
      const spd = (260 + r2 * 760) * (S.u / 100);
      out.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.36 + r3 * 0.52,
        age: 0,
        len: 10 + r2 * 22,
        size: 1.6 + r3 * 2.8,
        color: palette[k % palette.length],
      });
    }
    return out;
  };

  // Helper to evaluate point on quadratic Bézier.
  const qBez = (p0, p1, p2, t) => {
    const mt = 1 - t;
    return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2;
  };

  // Find parameter t where the normalized shot crosses seamNx.
  const findSeamCrossing = (s, seamNx) => {
    let bestT = 0.5;
    let bestDist = Infinity;
    for (let step = 0; step <= 24; step++) {
      const t = step / 24;
      const nx = qBez(s.fromNx, s.ctrlNx, s.toNx, t);
      const d = Math.abs(nx - seamNx);
      if (d < bestDist) {
        bestDist = d;
        bestT = t;
      }
    }
    return {
      t: bestT,
      nx: seamNx,
      ny: qBez(s.fromNy, s.ctrlNy, s.toNy, bestT),
    };
  };

  // Attach full-viewport Canvas2D layer.
  const cnv = S.canvas((ctx, dt, w, h, nowSecRaw) => {
    const nowSec = nowSecRaw ?? S.now ?? 0;
    const colA = S.css("--a") || "#ff6b1a";
    const colB = S.css("--b") || "#ffb357";
    const colC = S.css("--c") || "#8d93b3";
    const seam = S.seamPx;

    // Decay impact energies smoothly.
    kick = Math.max(0, kick - dt * 2.2);
    portalKick = Math.max(0, portalKick - dt * 1.9);

    ctx.save();

    // 1. Subtle arcade dual-monitor perspective floor/grid ambiance + center seam guide.
    const gridAlpha = 0.055 + kick * 0.04;
    ctx.strokeStyle = colC;
    ctx.globalAlpha = gridAlpha;
    ctx.lineWidth = 1;
    const gridStep = Math.max(44, S.u * 0.9);
    const drift = (nowSec * 18) % gridStep;
    ctx.beginPath();
    for (let gx = drift; gx < w; gx += gridStep) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
    }
    for (let gy = (nowSec * 12) % gridStep; gy < h; gy += gridStep) {
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();

    // Luminous seam rail indicating the bezel boundary.
    const seamGrad = ctx.createLinearGradient(seam - 26, 0, seam + 26, 0);
    seamGrad.addColorStop(0, "transparent");
    seamGrad.addColorStop(0.5, colB);
    seamGrad.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.14 + portalKick * 0.45;
    ctx.fillStyle = seamGrad;
    ctx.fillRect(seam - 26, 0, 52, h);

    ctx.globalAlpha = 0.28 + portalKick * 0.65;
    ctx.strokeStyle = portalKick > 0.2 ? "#ffffff" : colB;
    ctx.lineWidth = 1.5 + portalKick * 2.5;
    ctx.beginPath();
    ctx.moveTo(seam, 0);
    ctx.lineTo(seam, h);
    ctx.stroke();

    // 2. Active ballistic laser / energy arc shooting across S.seamX (normalized coords).
    if (shot) {
      const age = nowSec - impactTime;
      const trailFade = clamp(1 - age / 0.85, 0, 1);
      if (trailFade > 0.01) {
        const travelDur = 0.16;
        const headT = clamp(age / travelDur, 0, 1);
        const tailT = clamp((age - 0.14) / 0.72, 0, 0.92);
        const sx0 = shot.fromNx * w, sy0 = shot.fromNy * h;
        const cx0 = shot.ctrlNx * w, cy0 = shot.ctrlNy * h;
        const tx0 = shot.toNx * w, ty0 = shot.toNy * h;

        const drawSeg = (tStart, tEnd, stroke, width, alpha) => {
          if (tEnd <= tStart) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = width;
          ctx.lineCap = "round";
          ctx.beginPath();
          const steps = 22;
          for (let s = 0; s <= steps; s++) {
            const tt = tStart + ((tEnd - tStart) * s) / steps;
            const px = qBez(sx0, cx0, tx0, tt);
            const py = qBez(sy0, cy0, ty0, tt);
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        };

        // 2-pass layered additive plasma trail (outer aura + hot core)
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawSeg(tailT, headT, colB, 10 * (S.u / 100) + 4, trailFade * 0.58);
        drawSeg(Math.max(tailT, headT - 0.28), headT, "#ffffff", 3.2 * (S.u / 100) + 1.2, trailFade);

        // Luminous plasma head orb while flying
        if (headT < 1) {
          const hx = qBez(sx0, cx0, tx0, headT);
          const hy = qBez(sy0, cy0, ty0, headT);
          const orbR = Math.max(14, S.u * 0.28);
          const orb = ctx.createRadialGradient(hx, hy, 1, hx, hy, orbR);
          orb.addColorStop(0, "#ffffff");
          orb.addColorStop(0.32, colA);
          orb.addColorStop(0.68, colB);
          orb.addColorStop(1, "transparent");
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = orb;
          ctx.beginPath();
          ctx.arc(hx, hy, orbR, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3. Seam Portal Flash as projectile crosses S.seamX
        const crossX = shot.cross.nx * w;
        const crossY = shot.cross.ny * h;
        if (portalKick > 0.02) {
          const pr = (1 - portalKick) * S.u * 1.15 + S.u * 0.24;
          const pAlpha = portalKick * portalKick;
          // Vertical portal diamond flare
          ctx.globalAlpha = pAlpha * 0.9;
          const pg = ctx.createRadialGradient(crossX, crossY, 2, crossX, crossY, pr * 1.25);
          pg.addColorStop(0, "#ffffff");
          pg.addColorStop(0.3, colA);
          pg.addColorStop(0.65, colB);
          pg.addColorStop(1, "transparent");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.ellipse(crossX, crossY, pr * 0.55, pr * 1.45, 0, 0, Math.PI * 2);
          ctx.fill();

          // Portal ring gate
          ctx.globalAlpha = pAlpha * 0.85;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2 + portalKick * 3;
          ctx.beginPath();
          ctx.ellipse(crossX, crossY, pr * 0.28, pr * 0.95, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Outer ripple gate
          ctx.strokeStyle = colB;
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = pAlpha * 0.55;
          ctx.beginPath();
          ctx.ellipse(crossX, crossY, pr * 0.6, pr * 1.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 4. Expanding concentric shockwave rings on impact
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let idx = rings.length - 1; idx >= 0; idx--) {
      const rg = rings[idx];
      rg.age += dt;
      if (rg.age >= rg.life) {
        rings.splice(idx, 1);
        continue;
      }
      const p = rg.age / rg.life;
      const ease = 1 - Math.pow(1 - p, 3);
      const r = rg.r0 + ease * rg.rMax;
      const alpha = (1 - p) * rg.alpha;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1, (1 - p) * rg.lw);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. 32 deterministic directional impact sparks with velocity tails
    for (let idx = sparks.length - 1; idx >= 0; idx--) {
      const sp = sparks[idx];
      sp.age += dt;
      if (sp.age >= sp.life) {
        sparks.splice(idx, 1);
        continue;
      }
      const p = sp.age / sp.life;
      sp.vx *= Math.pow(0.18, dt);
      sp.vy = sp.vy * Math.pow(0.22, dt) + 280 * (S.u / 100) * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      const alpha = (1 - p) * (1 - p * 0.4);
      const mag = Math.hypot(sp.vx, sp.vy) || 1;
      const tail = Math.min(sp.len * (1 - p * 0.5), mag * 0.045);

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = sp.size * (1 - p * 0.4);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - (sp.vx / mag) * tail, sp.y - (sp.vy / mag) * tail);
      ctx.stroke();
    }
    ctx.restore();

    // 6. Subtle ambient laser lock line from active word toward the next target reticle.
    if (nextPreview) {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 9.5);
      ctx.save();
      ctx.strokeStyle = colB;
      ctx.globalAlpha = 0.18 + pulse * 0.22;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -nowSec * 52;
      ctx.beginPath();
      const curX = shot ? shot.toNx * w : w * 0.5;
      const curY = shot ? shot.toNy * h : h * 0.5;
      ctx.moveTo(curX, curY);
      ctx.lineTo(nextPreview.nx * w, nextPreview.ny * h);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  });
  canvasLayer.append(cnv);

  // Build or reuse the locked-on targeting reticle on the opposite monitor.
  const ensureReticle = () => {
    if (reticleEl) return reticleEl;
    reticleEl = S.el("div", "kv-w", reticleLayer);
    reticleEl.style.cssText =
      "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.12em;" +
      "padding:0.22em 0.42em;border:1px solid rgba(255,255,255,0.16);background:rgba(10,12,20,0.42);" +
      "letter-spacing:0.08em;text-transform:uppercase;";

    // 4 crisp corner brackets
    const corners = [
      "top:-2px;left:-2px;border-top:2px solid var(--b);border-left:2px solid var(--b);",
      "top:-2px;right:-2px;border-top:2px solid var(--b);border-right:2px solid var(--b);",
      "bottom:-2px;left:-2px;border-bottom:2px solid var(--b);border-left:2px solid var(--b);",
      "bottom:-2px;right:-2px;border-bottom:2px solid var(--b);border-right:2px solid var(--b);",
    ];
    for (const cStyle of corners) {
      const br = S.el("i", "", reticleEl);
      br.style.cssText = `position:absolute;width:10px;height:10px;${cStyle}`;
    }

    const tag = S.el("span", "", reticleEl, "LOCK // NEXT");
    tag.style.cssText =
      "font-family:'KV Archivo',sans-serif;font-size:0.19em;font-weight:700;letter-spacing:0.22em;" +
      "color:var(--b);opacity:0.9;line-height:1;";

    reticleTextEl = S.el("span", "", reticleEl);
    reticleTextEl.style.cssText =
      "font-family:'KV Archivo',sans-serif;font-weight:800;font-stretch:92%;color:var(--fg);opacity:0.85;line-height:1.05;";

    return reticleEl;
  };

  const clearEchoes = () => {
    for (const [, el] of echoNodes) {
      const tf = el.style.transform || "translate(-50%,-50%)";
      el.style.transition = "none";
      S.leave(el, [{ opacity: parseFloat(el.style.opacity) || 0.5, transform: tf }, { opacity: 0, transform: tf }], 220);
    }
    echoNodes.clear();
  };

  return {
    step(i) {
      const W = S.words;
      const w = W[i];
      if (!w) return;

      const cur = targetOf(i);
      const prev = i > 0 ? targetOf(i - 1) : { side: -cur.side, x: cur.side < 0 ? S.rx : S.lx, y: cur.y };
      const colA = S.css("--a") || "#ff6b1a";
      const colB = S.css("--b") || "#ffb357";
      const colC = S.css("--c") || "#8d93b3";

      const isNewLine = w.line !== lineId;
      if (isNewLine) {
        lineId = w.line;
        clearEchoes();
      }
      activeIdx = i;

      // Shot geometry normalized to [0..1] fractions of w/h for cross-resolution alignment.
      const fromX = toPxX(prev.x);
      const fromY = toPxY(prev.y);
      const toX = toPxX(cur.x);
      const toY = toPxY(cur.y);
      const fromNx = fromX / Math.max(1, S.W);
      const fromNy = fromY / Math.max(1, S.H);
      const toNx = toX / Math.max(1, S.W);
      const toNy = toY / Math.max(1, S.H);
      const arcLift = (rnd(i * 43 + 5) < 0.5 ? -1 : 1) * (0.12 + rnd(i * 19 + 9) * 0.14);
      const ctrlNx = (fromNx + toNx) * 0.5 + (rnd(i * 23 + 2) - 0.5) * 0.08;
      const ctrlNy = clamp((fromNy + toNy) * 0.5 + arcLift, 0.1, 0.9);
      const seamNx = S.seamPx / Math.max(1, S.W);
      const sObj = { fromNx, fromNy, ctrlNx, ctrlNy, toNx, toNy, seed: i + 1 };
      sObj.cross = findSeamCrossing(sObj, seamNx);
      shot = sObj;

      // Direction vector arriving into impact word
      const inDx = (toNx - ctrlNx) * S.W;
      const inDy = (toNy - ctrlNy) * S.H;
      const inLen = Math.hypot(inDx, inDy) || 1;
      const nx = inDx / inLen;
      const ny = inDy / inLen;

      // Canvas impact bursts
      impactTime = S.now ?? 0;
      kick = 1;
      portalKick = 1;
      rings = [
        { x: toX, y: toY, age: 0, life: 0.42, r0: S.u * 0.15, rMax: S.u * 2.1, lw: 6, alpha: 0.95, color: "#ffffff" },
        { x: toX, y: toY, age: -0.05, life: 0.55, r0: S.u * 0.2, rMax: S.u * 3.1, lw: 4.5, alpha: 0.78, color: colA },
        { x: toX, y: toY, age: -0.1, life: 0.72, r0: S.u * 0.25, rMax: S.u * 4.2, lw: 2.5, alpha: 0.52, color: colB },
      ];
      sparks = S.jump ? [] : spawnSparks(toX, toY, nx, ny, i + 1, colA, colB, colC);

      // Retire previous hero word cleanly with locked transform in both keyframes.
      if (heroEl) {
        const old = heroEl;
        const tf = old.style.transform || "translate(-50%,-50%)";
        old.style.transition = "none";
        S.leave(
          old,
          [
            { opacity: 0.92, transform: tf },
            { opacity: 0, transform: `${tf} scale(0.94)` },
          ],
          180
        );
        heroEl = null;
      }
      if (badgeEl) {
        const oldB = badgeEl;
        const tfB = oldB.style.transform || "translate(-50%,-50%)";
        oldB.style.transition = "none";
        S.leave(oldB, [{ opacity: 0.8, transform: tfB }, { opacity: 0, transform: tfB }], 150);
        badgeEl = null;
      }

      // Build new Impact Monitor Hero word ("KV Archivo" variable font-stretch).
      const e = S.word(w, {
        size: 2.45,
        wt: 900,
        up: true,
        icon: true,
        family: "KV Archivo",
        stretch: "106%",
        max: cur.safeW,
      });
      e.style.color = "var(--a)";
      e.style.letterSpacing = "0.01em";
      e.style.fontStretch = "106%";
      e.style.textShadow = extrudeShadow(S, e.size, colB, colC, nx * 1.15, ny * 0.9 + 0.55);
      heroLayer.append(e);
      heroEl = e;

      const recoilDeg = clamp(nx * 5.2 + (rnd(i * 11 + 4) - 0.5) * 3.5, -8, 8);
      const skewDeg = clamp(-nx * 10, -12, 12);
      const speedScale = clamp(Math.hypot(toX - fromX, toY - fromY) / (S.W * 0.5), 0.75, 1.35);

      S.enter(
        e,
        {
          x: cur.x - nx * 0.65 * speedScale,
          y: cur.y - ny * 0.35 * speedScale,
          s: 0.68,
          r: recoilDeg * 2.1,
          k: skewDeg,
          o: 0,
        },
        {
          x: cur.x,
          y: cur.y,
          s: 1,
          r: recoilDeg * 0.35,
          k: 0,
          o: 1,
        },
        Math.min(460, Math.max(220, w.dur * 800)),
        BACK
      );

      // Variable font-stretch snap: 62% -> 124% -> 106% with spring overshoot.
      S.anim(
        e.t,
        [
          { fontStretch: "62%", transform: "scale(0.86, 1.18)" },
          { fontStretch: "124%", transform: "scale(1.08, 0.94)", offset: 0.42 },
          { fontStretch: "106%", transform: "scale(1, 1)" },
        ],
        { duration: Math.min(520, Math.max(260, w.dur * 900)), easing: BACK }
      );

      // Crisp arcade combo readout tucked cleanly below the hero word on the impact monitor.
      const comboNum = String(w.k + 1).padStart(2, "0");
      const comboTot = String(w.n).padStart(2, "0");
      badgeEl = S.el("div", "kv-w", heroLayer, `HIT ×${comboNum}/${comboTot}`);
      badgeEl.style.cssText =
        `font-family:"KV Archivo",sans-serif;font-weight:800;font-size:${S.u * 0.24}px;` +
        "letter-spacing:0.24em;color:var(--b);opacity:0.8;text-transform:uppercase;";
      S.enter(
        badgeEl,
        { x: cur.x, y: cur.y + e.size * 0.62 + 0.38, o: 0, s: 0.85 },
        { x: cur.x, y: cur.y + e.size * 0.62 + 0.28, o: 0.82, s: 1 },
        260,
        OUT
      );

      // Opposite monitor: receding 3D perspective echo stack of recent phrase words.
      const oppSide = -cur.side;
      const oppX = oppSide < 0 ? S.lx : S.rx;
      const oppW = Math.max(2.4, (oppSide < 0 ? S.lw : S.rw) * 0.8);
      const rotY = oppSide < 0 ? 18 : -18; // Angled inward toward S.seamX
      const maxEcho = 4;
      const keepEcho = new Set();

      for (let j = Math.max(w.first, i - maxEcho); j < i; j++) {
        const ew = W[j];
        if (!ew) continue;
        keepEcho.add(j);
        const depth = i - j; // 1 = most recent, 4 = farthest
        let node = echoNodes.get(j);
        const fresh = !node;
        if (fresh) {
          node = S.el("div", "kv-w", echoLayer, ew.text.toUpperCase());
          const fs = S.fs(ew.text.toUpperCase(), 1.65, {
            wt: 900,
            family: "KV Archivo",
            stretch: "96%",
            max: oppW,
          });
          node.style.cssText =
            `font-family:"KV Archivo",sans-serif;font-weight:900;font-stretch:96%;font-size:${fs * S.u}px;` +
            `color:transparent;-webkit-text-stroke:${Math.max(1.2, S.u * 0.028).toFixed(1)}px var(--c);` +
            "letter-spacing:0.03em;transform-style:preserve-3d;";
          echoNodes.set(j, node);
        }
        const ey = -1.65 + (depth - 1) * 0.92;
        const es = Math.max(0.42, 0.92 - (depth - 1) * 0.14);
        const eo = Math.max(0.14, 0.62 - (depth - 1) * 0.15);
        const ez = -(depth - 1) * 0.55;
        const poseObj = { x: oppX, y: ey, z: ez, ry: rotY, s: es, o: eo };
        if (fresh) {
          S.enter(node, { ...poseObj, x: cur.x, s: 1.05, o: 0.15 }, poseObj, 360, OUT);
        } else {
          S.pose(node, poseObj, 340, OUT);
        }
        node.style.webkitTextStrokeColor = depth === 1 ? colB : colC;
      }

      for (const [j, node] of echoNodes) {
        if (keepEcho.has(j)) continue;
        echoNodes.delete(j);
        const tfE = node.style.transform || "translate(-50%,-50%)";
        node.style.transition = "none";
        S.leave(node, [{ opacity: parseFloat(node.style.opacity) || 0.2, transform: tfE }, { opacity: 0, transform: tfE }], 200);
      }

      // Opposite monitor: locked-on targeting reticle previewing the next incoming word.
      const nextW = W[i + 1];
      if (nextW) {
        const nxt = targetOf(i + 1);
        // Keep preview strictly on the opposite monitor from current hero word.
        const rx = nxt.side === cur.side ? oppX : nxt.x;
        const ry = clamp(nxt.y, S.vh * 0.08, S.vh * 0.29);
        const ret = ensureReticle();
        const prevText = nextW.text.toUpperCase();
        const pSize = S.fs(prevText, 0.88, { wt: 800, family: "KV Archivo", stretch: "92%", max: oppW * 0.78 });
        reticleTextEl.textContent = prevText;
        reticleTextEl.style.fontSize = `${pSize * S.u}px`;

        const rxTarget = { x: rx, y: ry, s: 1, o: 0.94 };
        if (ret.style.opacity === "" || ret.style.opacity === "0") {
          S.enter(ret, { x: rx, y: ry + 0.3, s: 0.82, o: 0 }, rxTarget, 280, BACK);
        } else {
          S.pose(ret, rxTarget, 280, OUT);
        }
        nextPreview = {
          nx: toPxX(rx) / Math.max(1, S.W),
          ny: toPxY(ry) / Math.max(1, S.H),
          side: oppSide,
        };
      } else {
        nextPreview = null;
        if (reticleEl) S.pose(reticleEl, { ...reticleEl._p, o: 0, s: 0.8 }, 220, OUT);
      }
    },
  };
};
