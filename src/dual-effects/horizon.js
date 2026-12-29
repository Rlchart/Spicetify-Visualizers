// 2× Horizon — Anamorphic 32:9 widescreen synthwave/cinema horizon across both monitors.
// Diptych choreography swaps Lead/Editorial <-> Climax monitors on alternating lines.
const OUT = "cubic-bezier(.16,1,.3,1)";
const INOUT = "cubic-bezier(.65,0,.35,1)";

// Deterministic integer hash so both companion windows stay 100% phase-locked.
const rnd = (n) => {
  let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const dualHorizon = (S) => {
  const root = S.root;

  // Z-ordered layers
  const bgLayer = S.el("div", "", root);
  bgLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:1;";

  const frameLayer = S.el("div", "", root);
  frameLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:2;";

  const leadLayer = S.el("div", "", root);
  leadLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:3;";

  const heroLayer = S.el("div", "", root);
  heroLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:4;";

  // Subtle anamorphic cinema letterbox bars spanning top & bottom across both monitors.
  const barTop = S.el("div", "", frameLayer);
  barTop.style.cssText =
    "position:absolute;left:0;right:0;top:0;height:5.5%;background:linear-gradient(180deg,rgba(4,5,10,0.9),rgba(4,5,10,0.55) 85%,transparent);" +
    "border-bottom:1px solid rgba(255,255,255,0.08);";
  const barBot = S.el("div", "", frameLayer);
  barBot.style.cssText =
    "position:absolute;left:0;right:0;bottom:0;height:6%;background:linear-gradient(0deg,rgba(4,5,10,0.92),rgba(4,5,10,0.55) 85%,transparent);" +
    "border-top:1px solid rgba(255,255,255,0.08);";

  // Pre-seeded deterministic starfield (phase-locked across windows).
  const stars = Array.from({ length: 92 }, (_, k) => ({
    nx: rnd(k * 19 + 7),
    ny: rnd(k * 29 + 3) * 0.5,
    r: 0.7 + rnd(k * 41 + 11) * 1.9,
    phase: rnd(k * 53 + 17) * Math.PI * 2,
    speed: 1.2 + rnd(k * 67 + 23) * 2.4,
  }));

  // Horizon geometry & travelling wave impulse state (normalized to [0..1] fractions of w).
  let lineId = -1;
  let leadSide = -1; // -1: Left = Lead, Right = Climax; +1: flipped
  let sunCurrentNx = (S.W * 0.5 + S.rx * S.u) / Math.max(1, S.W);
  let sunTargetNx = sunCurrentNx;
  const waves = []; // { xNorm, t0, amp, speedNorm, freq }

  const sideMetrics = (side) => {
    const cx = side < 0 ? S.lx : S.rx;
    const rawW = side < 0 ? S.lw : S.rw;
    return { cx, safeW: Math.max(2.6, rawW * 0.88) };
  };

  // Full-width Canvas2D: cosmic sky, split-disc sun, and travelling 3D wave-grid horizon.
  const cnv = S.canvas((ctx, dt, w, h, nowSecRaw) => {
    const nowSec = nowSecRaw ?? S.now ?? 0;
    const colA = S.css("--a") || "#ff6b1a";
    const colB = S.css("--b") || "#ffb357";
    const colC = S.css("--c") || "#8d93b3";
    const colBg = S.css("--bg") || "#0a0b10";

    const horizonY = h * 0.55;
    // Smoothly glide normalized sun between monitors on line polarity flip.
    sunCurrentNx += (sunTargetNx - sunCurrentNx) * Math.min(1, dt * 3.8);
    const sunX = sunCurrentNx * w;
    const sunR = clamp(Math.min(w * 0.13, h * 0.28), 72, 260);
    const sunY = horizonY - sunR * 0.22 + Math.sin(nowSec * 0.7) * 5;

    ctx.save();

    // 1. Cosmic sky gradient spanning 32:9 seamlessly
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, colBg);
    sky.addColorStop(0.58, "rgba(18, 16, 32, 0.92)");
    sky.addColorStop(0.86, colC);
    sky.addColorStop(1, colA);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 2);

    // 2. Atmospheric wide solar glow spanning across S.seamX
    const corona = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, w * 0.62);
    corona.addColorStop(0, colB);
    corona.addColorStop(0.18, colA);
    corona.addColorStop(0.45, "rgba(160, 80, 120, 0.18)");
    corona.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = corona;
    ctx.fillRect(0, 0, w, horizonY + h * 0.25);

    // 3. Deterministic twinkling stars across upper sky
    for (let k = 0; k < stars.length; k++) {
      const st = stars[k];
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(nowSec * st.speed + st.phase));
      ctx.globalAlpha = tw * (1 - st.ny * 1.45) * 0.85;
      ctx.fillStyle = k % 5 === 0 ? colB : "#ffffff";
      ctx.beginPath();
      ctx.arc(st.nx * w, st.ny * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Radiant split-disc sun positioned off-center on the Climax monitor
    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();

    const discGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    discGrad.addColorStop(0, "#fff7df");
    discGrad.addColorStop(0.28, colB);
    discGrad.addColorStop(0.72, colA);
    discGrad.addColorStop(1, "#3b0d2c");
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = discGrad;
    ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

    // Classic synthwave horizontal scan-band cutouts slicing thicker near the bottom
    ctx.globalCompositeOperation = "destination-out";
    for (let s = 0; s < 7; s++) {
      const frac = 0.38 + s * 0.088;
      const bandY = sunY - sunR + sunR * 2 * frac;
      const bandH = 2.5 + s * (sunR * 0.022);
      ctx.fillStyle = "rgba(0,0,0,1)";
      ctx.fillRect(sunX - sunR - 2, bandY, sunR * 2 + 4, bandH);
    }
    ctx.restore();

    // Soft horizon ground plane gradient
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, "rgba(28, 12, 34, 0.96)");
    floorGrad.addColorStop(0.32, "rgba(10, 10, 20, 0.98)");
    floorGrad.addColorStop(1, colBg);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Prune expired travelling wave crests
    for (let k = waves.length - 1; k >= 0; k--) {
      if (nowSec - waves[k].t0 > 4.2) waves.splice(k, 1);
    }

    // Heightfield function: continuous swell + syllable impulses travelling across S.seamX
    const sampleHeight = (px, depthZ) => {
      const nx = px / w;
      let val =
        Math.sin(nx * 6.5 + nowSec * 1.15) * 4.5 +
        Math.sin(nx * 14.0 - nowSec * 1.7 + depthZ * 4.2) * 2.5;
      let crestEnergy = 0;
      for (let k = 0; k < waves.length; k++) {
        const wv = waves[k];
        const age = nowSec - wv.t0;
        const distNorm = Math.abs(nx - wv.xNorm);
        const radiusNorm = age * wv.speedNorm;
        const deltaNorm = distNorm - radiusNorm;
        const env = Math.exp(-(deltaNorm * deltaNorm) / 0.0085) * Math.exp(-age * 0.72);
        const osc = Math.cos(deltaNorm * wv.freq - depthZ * 2.5);
        val += osc * env * wv.amp;
        crestEnergy = Math.max(crestEnergy, env);
      }
      // Scale displacement cleanly by perspective depth (stronger near camera)
      return { dy: val * (0.18 + depthZ * 0.95), energy: crestEnergy };
    };

    // 5. Continuous 3D perspective wave-grid horizon spanning both monitors
    const floorH = h - horizonY;
    const rows = 11;
    const cols = 20;
    const scroll = (nowSec * 0.34) % 1;
    const vpX = sunX * 0.65 + w * 0.35 * 0.5; // slight parallax toward sun

    // Horizontal latitude rows with travelling heightfield crests
    for (let r = 0; r <= rows; r++) {
      const lin = (r + scroll) / (rows + 1);
      const depthZ = Math.pow(lin, 2.15); // perspective compression near horizon
      const baseY = horizonY + depthZ * floorH;
      const rowAlpha = 0.14 + depthZ * 0.56;

      ctx.beginPath();
      let maxEnergy = 0;
      const segs = 40;
      for (let s = 0; s <= segs; s++) {
        const px = (s / segs) * w;
        const hgt = sampleHeight(px, depthZ);
        if (hgt.energy > maxEnergy) maxEnergy = hgt.energy;
        const py = baseY - hgt.dy;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = maxEnergy > 0.25 ? colB : colA;
      ctx.lineWidth = 1 + depthZ * 1.45 + maxEnergy * 1.5;
      ctx.globalAlpha = clamp(rowAlpha + maxEnergy * 0.4, 0, 0.92);
      ctx.stroke();
    }

    // Perspective longitude lines fanning out across the full 32:9 floor
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = colC;
    for (let c = 0; c <= cols; c++) {
      const t = c / cols;
      const botX = -w * 0.25 + t * w * 1.5;
      const topX = vpX + (botX - vpX) * 0.12;
      ctx.beginPath();
      const steps = 8;
      for (let s = 0; s <= steps; s++) {
        const z = Math.pow(s / steps, 2.0);
        const px = topX + (botX - topX) * z;
        const baseY = horizonY + z * floorH;
        const hgt = sampleHeight(px, z);
        const py = baseY - hgt.dy;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.globalAlpha = 0.2 + (1 - Math.abs(t - 0.5) * 2) * 0.2;
      ctx.stroke();
    }

    // 6. Luminous horizon flare beam stretching cleanly across S.seamX
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const flare = ctx.createLinearGradient(0, horizonY - 2, 0, horizonY + 2);
    flare.addColorStop(0, "transparent");
    flare.addColorStop(0.5, "#fff8e8");
    flare.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = flare;
    ctx.fillRect(0, horizonY - 2, w, 4);

    // Wide soft lens flare centered on the sun
    const lens = ctx.createRadialGradient(sunX, horizonY, 4, sunX, horizonY, w * 0.48);
    lens.addColorStop(0, "#ffffff");
    lens.addColorStop(0.22, colB);
    lens.addColorStop(0.55, colA);
    lens.addColorStop(1, "transparent");
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = lens;
    ctx.fillRect(0, horizonY - 22, w, 44);
    ctx.restore();

    ctx.restore();
  });
  bgLayer.append(cnv);

  // Persistent Lead/Editorial Card (swaps side smoothly on alternating lines).
  const leadCard = S.el("div", "kv-w", leadLayer);
  leadCard.style.cssText =
    "display:flex;flex-direction:column;align-items:flex-start;gap:0.24em;" +
    "padding:0.42em 0.5em;background:rgba(10,12,22,0.56);" +
    "border:1px solid rgba(255,255,255,0.14);border-left:3px solid var(--a);" +
    "box-shadow:0 20px 60px rgba(0,0,0,0.42);text-align:left;white-space:normal;";

  const metaRow = S.el("div", "", leadCard);
  metaRow.style.cssText = "display:flex;align-items:center;gap:0.28em;width:100%;";

  const coverWrap = S.el("div", "", metaRow);
  coverWrap.style.cssText =
    "position:relative;width:1.15em;height:1.15em;flex:none;overflow:hidden;" +
    "border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.06);";

  if (S.song?.cover) {
    const img = S.el("img", "", coverWrap);
    img.src = S.song.cover;
    img.alt = "";
    img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
  } else {
    const mono = S.el("div", "", coverWrap, (S.song?.title || "♪").slice(0, 1).toUpperCase());
    mono.style.cssText =
      "width:100%;height:100%;display:flex;align-items:center;justify-content:center;" +
      "font-family:'KV Bodoni',serif;font-weight:700;font-size:0.55em;color:var(--b);";
  }

  const metaText = S.el("div", "", metaRow);
  metaText.style.cssText = "display:flex;flex-direction:column;min-width:0;gap:0.05em;flex:1;";

  const titleEl = S.el("span", "", metaText, S.song?.title || "Now Playing");
  titleEl.style.cssText =
    "font-family:'KV Outfit',sans-serif;font-weight:700;font-size:0.28em;color:var(--fg);" +
    "letter-spacing:0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:14ch;";

  const artistEl = S.el("span", "", metaText, S.song?.artist || "Dual Horizon");
  artistEl.style.cssText =
    "font-family:'KV Outfit',sans-serif;font-weight:500;font-size:0.2em;color:var(--c);" +
    "letter-spacing:0.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:18ch;";

  // Live phrase progress bar + numeric index
  const progRow = S.el("div", "", leadCard);
  progRow.style.cssText = "display:flex;align-items:center;gap:0.2em;width:100%;";

  const progTrack = S.el("div", "", progRow);
  progTrack.style.cssText =
    "position:relative;flex:1;height:3px;background:rgba(255,255,255,0.16);overflow:hidden;";

  const progFill = S.el("div", "", progTrack);
  progFill.style.cssText =
    "position:absolute;left:0;top:0;bottom:0;width:0%;background:linear-gradient(90deg,var(--b),var(--a));" +
    "transition:width 260ms cubic-bezier(.16,1,.3,1);";

  const progCount = S.el("span", "", progRow, "01 / 01");
  progCount.style.cssText =
    "font-family:'KV Archivo',sans-serif;font-weight:700;font-size:0.17em;color:var(--b);" +
    "letter-spacing:0.16em;font-variant-numeric:tabular-nums;";

  // KV Bodoni editorial serif lead-in context words
  const contextEl = S.el("div", "", leadCard);
  contextEl.style.cssText =
    "font-family:'KV Bodoni',serif;font-weight:600;line-height:1.18;letter-spacing:-0.01em;" +
    "color:var(--fg);opacity:0.94;word-wrap:break-word;overflow-wrap:break-word;";

  let heroEl = null;
  let reflEl = null;

  return {
    step(i) {
      const W = S.words;
      const w = W[i];
      if (!w) return;

      const isNewLine = w.line !== lineId;
      if (isNewLine) {
        lineId = w.line;
        // Swap polarity Left <-> Right on alternating lines
        leadSide = lineId % 2 === 0 ? -1 : 1;
      }

      const heroSide = -leadSide;
      const leadM = sideMetrics(leadSide);
      const heroM = sideMetrics(heroSide);

      // Move sun gently toward Climax monitor center (normalized)
      sunTargetNx = (S.W * 0.5 + heroM.cx * S.u) / Math.max(1, S.W);
      if (S.jump) sunCurrentNx = sunTargetNx;

      // Launch a travelling wave crest across S.seamX from the active Climax monitor (cap at 3)
      const nowSec = S.now ?? 0;
      waves.push({
        xNorm: sunTargetNx,
        t0: nowSec,
        amp: clamp(18 + w.dur * 16, 16, 36) * (S.u / 100),
        speedNorm: 0.48,
        freq: 42,
      });
      while (waves.length > 3) waves.shift();

      // Update Lead/Editorial monitor card
      const cardMaxW = Math.min(leadM.safeW * 0.88, 6.2);
      leadCard.style.width = `${cardMaxW * S.u}px`;
      leadCard.style.borderLeft = leadSide < 0 ? "3px solid var(--a)" : "1px solid rgba(255,255,255,0.14)";
      leadCard.style.borderRight = leadSide > 0 ? "3px solid var(--a)" : "1px solid rgba(255,255,255,0.14)";

      const pct = Math.round(((w.k + 1) / Math.max(1, w.n)) * 100);
      progFill.style.width = `${pct}%`;
      progCount.textContent = `${String(w.k + 1).padStart(2, "0")} / ${String(w.n).padStart(2, "0")}`;

      const phraseLead = W.slice(w.first, i + 1).map((x) => x.text).join(" ");
      const bodoniSize = clamp(S.fs(phraseLead, 0.72, { wt: 600, family: "KV Bodoni", max: cardMaxW * 1.65 }), 0.42, 0.78);
      contextEl.style.fontSize = `${bodoniSize * S.u}px`;
      contextEl.textContent = "";
      for (let j = w.first; j <= i; j++) {
        const tok = W[j];
        if (!tok) continue;
        const sp = S.el("span", "", contextEl, (j > w.first ? " " : "") + tok.text);
        const isCurrent = j === i;
        sp.style.cssText = isCurrent
          ? "color:var(--b);font-style:italic;opacity:1;"
          : "color:var(--fg);opacity:0.76;";
        if (isCurrent && !S.jump) {
          S.anim(sp, [{ opacity: 0.2 }, { opacity: 1 }], { duration: 240, easing: OUT });
        }
      }

      const leadTarget = { x: leadM.cx, y: -0.22, o: 1, s: 1 };
      if (isNewLine) {
        S.enter(
          leadCard,
          { x: leadM.cx + leadSide * 0.6, y: 0.12, o: 0, s: 0.96 },
          leadTarget,
          520,
          INOUT
        );
      } else {
        S.pose(leadCard, leadTarget, 380, OUT);
      }

      // Retire previous hero word and its water reflection with explicit transform in both keyframes
      if (heroEl) {
        const old = heroEl;
        const tf = old.style.transform || "translate(-50%,-50%)";
        old.style.transition = "none";
        S.leave(old, [{ opacity: 1, transform: tf }, { opacity: 0, transform: `${tf} translateY(-0.3em)` }], 220);
        heroEl = null;
      }
      if (reflEl) {
        const oldR = reflEl;
        const tfR = oldR.style.transform || "translate(-50%,-50%)";
        oldR.style.transition = "none";
        S.leave(oldR, [{ opacity: 0.56, transform: tfR }, { opacity: 0, transform: tfR }], 220);
        reflEl = null;
      }

      // Climax monitor: hero sung word soaring above the horizon line (y ≈ -0.68)
      const useArchivo = w.k % 2 === 1;
      const fam = useArchivo ? "KV Archivo" : "KV Outfit";
      const stretch = useArchivo ? "112%" : undefined;
      const heroY = -0.62;

      const e = S.word(w, {
        size: 2.35,
        wt: 900,
        up: true,
        icon: true,
        family: fam,
        stretch,
        max: heroM.safeW,
      });
      e.style.color = "var(--fg)";
      e.style.letterSpacing = "0.02em";
      e.style.textShadow =
        `0 0 ${(e.size * S.u * 0.18).toFixed(1)}px var(--a),` +
        `0 ${(e.size * S.u * 0.04).toFixed(1)}px ${(e.size * S.u * 0.35).toFixed(1)}px rgba(0,0,0,0.55)`;
      heroLayer.append(e);
      heroEl = e;

      S.enter(
        e,
        { x: heroM.cx, y: heroY + 0.55, s: 0.88, o: 0, b: 0.1 },
        { x: heroM.cx, y: heroY, s: 1, o: 1, b: 0 },
        Math.min(480, Math.max(240, w.dur * 850)),
        OUT
      );

      // Shimmering inverted water-reflection twin rippling beneath the horizon line
      const refl = S.el("div", "kv-w", heroLayer, w.text.toUpperCase());
      const reflSize = e.size;
      const skew = ((rnd(i * 13 + 7) - 0.5) * 14).toFixed(1);
      refl.style.cssText =
        `font-family:"${fam}",sans-serif;font-weight:900;font-size:${reflSize * S.u}px;` +
        (stretch ? `font-stretch:${stretch};` : "") +
        "letter-spacing:0.02em;color:var(--b);pointer-events:none;" +
        "mask-image:linear-gradient(to bottom,rgba(0,0,0,0.68) 0%,rgba(0,0,0,0.22) 60%,transparent 100%);" +
        "-webkit-mask-image:linear-gradient(to bottom,rgba(0,0,0,0.68) 0%,rgba(0,0,0,0.22) 60%,transparent 100%);" +
        `filter:blur(${Math.max(1.2, S.u * 0.028).toFixed(1)}px);`;
      reflEl = refl;

      const reflY = 1.48;
      S.enter(
        refl,
        { x: heroM.cx, y: reflY - 0.3, sx: 1, sy: -0.52, k: +skew, o: 0 },
        { x: heroM.cx, y: reflY, sx: 1.02, sy: -0.62, k: +skew * 0.6, o: 0.56 },
        Math.min(500, Math.max(250, w.dur * 880)),
        OUT
      );

      // Gentle opacity shimmer on the water reflection (no animated blur for GPU perf)
      S.anim(
        refl,
        [
          { opacity: 0.48 },
          { opacity: 0.62, offset: 0.5 },
          { opacity: 0.48 },
        ],
        { duration: 950, iterations: Infinity, easing: INOUT }
      );
    },
  };
};
