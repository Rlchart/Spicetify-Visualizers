// 2× Studio — Teenage Engineering / Dieter Rams Hardware Telemetry Deck (Left)
// + Multi-Layer Kinetic Performance Stage (Right) with Cross-Seam Signal Pulse Wave.
export const dualStudio = (S) => {
  const OUT = "cubic-bezier(.16,1,.3,1)";
  const BACK = "cubic-bezier(.34,1.56,.64,1)";

  // Deterministic Math.imul integer hash so Left & Right companion windows stay 100% phase-locked.
  const rnd = (n) => {
    let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const syllables = (txt) => Math.max(1, ((txt || "").toLowerCase().match(/[aeiouyäöüàâéèêëïîôûùаеёиоуыэюя]+/g) || []).length);
  const fmtTime = (sec) => {
    const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    const whole = Math.floor(rem);
    const tenth = Math.floor((rem - whole) * 10);
    return `${String(m).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${tenth}`;
  };
  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");

  // Layout geometry computed once from S
  const leftW = S.seamPx;
  const rightX0 = S.seamPx;
  const rightW = Math.max(1, S.W - S.seamPx);
  const H = S.H;
  const pad = Math.max(18, Math.round(S.u * 0.42));
  const deckInnerW = Math.max(200, leftW - pad * 2);

  // Left Monitor vertical zones (no overlap):
  //   Header:      0.03 .. 0.09 H
  //   Disc + Tel:  0.11 .. 0.50 H
  //   Spectrum:    0.54 .. 0.69 H
  //   Prompter:    0.73 .. 0.94 H
  const topZoneY0 = H * 0.11;
  const topZoneY1 = H * 0.50;
  const topZoneH = Math.max(120, topZoneY1 - topZoneY0);
  const discR = Math.max(42, Math.min(deckInnerW * 0.20, topZoneH * 0.42));
  const discCX = pad + discR + Math.max(12, S.u * 0.2);
  const discCY = topZoneY0 + topZoneH * 0.5;

  // 28-bar harmonic spectrum bounds (Left Monitor: H * 0.54 .. H * 0.69)
  const BAR_COUNT = 28;
  const specX0 = pad + Math.round(S.u * 0.08);
  const specX1 = leftW - pad - Math.round(S.u * 0.08);
  const specW = Math.max(160, specX1 - specX0);
  const specTop = H * 0.54;
  const specBottom = H * 0.69;
  const specH = Math.max(36, specBottom - specTop);

  // Right Stage hero anchor (strictly centered at S.rx within S.rw)
  const stageCX = S.W * 0.5 + S.rx * S.u;
  const stageCY = H * 0.5;

  // Lazy cover image for vinyl center label
  let coverImg = null;
  let coverReady = false;
  let coverSrc = "";
  const ensureCover = () => {
    const src = S.song?.cover || "";
    if (src === coverSrc) return;
    coverSrc = src;
    coverReady = false;
    if (!src) { coverImg = null; return; }
    const ImgCtor = S.doc.defaultView?.Image || Image;
    const img = new ImgCtor();
    img.crossOrigin = "anonymous";
    img.onload = () => { coverReady = true; };
    img.onerror = () => { coverReady = false; };
    img.src = src;
    coverImg = img;
  };
  ensureCover();

  // Live animation state (updated in step(i) and driven by shared S.now / nowSec)
  let kickStartSec = -10;
  let currentWordT = S.words[0]?.t ?? 0;
  let lastRoTimeStr = "";
  let targetProgress = 0;
  let smoothProgress = 0;
  let curSyllables = 1;
  let curCadence = 120;
  let barLevels = new Float32Array(BAR_COUNT);
  let barPeaks = new Float32Array(BAR_COUNT);
  let barTargets = new Float32Array(BAR_COUNT);

  // Signal pulses shooting from Left Deck visualizer across S.seamPx into Right Stage
  const pulses = [];
  const spawnPulse = (wordIdx, dur, syl, bornSec) => {
    const amp = clamp(0.45 + syl * 0.18 + (0.6 / Math.max(0.2, dur)) * 0.15, 0.45, 1.15);
    const speed = clamp(0.95 + (0.45 / Math.max(0.18, dur)) * 0.35, 0.85, 1.65);
    pulses.push({
      bornSec,
      amp,
      speed,
      freq: 2.2 + rnd(wordIdx * 17 + 3) * 2.8,
      phase: rnd(wordIdx * 29 + 5) * Math.PI * 2,
      colorAlt: wordIdx % 2 === 1,
    });
    if (pulses.length > 6) pulses.shift();
  };

  // ─── HARDWARE DECK FRAME (LEFT MONITOR DOM) ───────────────────────────
  const deckFrame = S.el("div", "", S.root);
  deckFrame.style.cssText = [
    `position:absolute;top:0;left:0;width:${leftW}px;height:${H}px;overflow:hidden;z-index:1;pointer-events:none;`,
    "background:linear-gradient(160deg, color-mix(in srgb, var(--bg) 96%, #fff 4%) 0%, color-mix(in srgb, var(--bg) 90%, #000 10%) 100%);",
    `border-right:1px solid color-mix(in srgb, var(--c) 32%, transparent);`,
  ].join("");

  // Subtle hardware grid dots
  const deckDots = S.el("div", "", deckFrame);
  deckDots.style.cssText = [
    "position:absolute;inset:0;opacity:0.12;",
    `background-image:radial-gradient(var(--c) 1px, transparent 1px);`,
    `background-size:${Math.max(22, Math.round(S.u * 0.36))}px ${Math.max(22, Math.round(S.u * 0.36))}px;`,
  ].join("");

  // Corner anodized screw dots
  for (const pos of [
    `top:${Math.round(pad * 0.5)}px;left:${Math.round(pad * 0.5)}px;`,
    `top:${Math.round(pad * 0.5)}px;right:${Math.round(pad * 0.5)}px;`,
    `bottom:${Math.round(pad * 0.5)}px;left:${Math.round(pad * 0.5)}px;`,
    `bottom:${Math.round(pad * 0.5)}px;right:${Math.round(pad * 0.5)}px;`,
  ]) {
    const screw = S.el("i", "", deckFrame);
    screw.style.cssText = `position:absolute;width:8px;height:8px;border-radius:50%;border:1px solid color-mix(in srgb, var(--c) 48%, transparent);background:color-mix(in srgb, var(--bg) 75%, #000);${pos}`;
  }

  // Top Deck Header Bar
  const deckTop = S.el("div", "", deckFrame);
  deckTop.style.cssText = `position:absolute;top:${pad * 0.85}px;left:${pad}px;right:${pad}px;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:${Math.max(10, S.u * 0.14)}px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:color-mix(in srgb, var(--c) 82%, transparent);font-variant-numeric:tabular-nums;border-bottom:1px solid color-mix(in srgb, var(--c) 24%, transparent);padding-bottom:${Math.max(6, S.u * 0.12)}px;`;

  const brand = S.el("div", "", deckTop);
  brand.style.cssText = "display:flex;align-items:center;gap:8px;color:var(--fg);";
  const led = S.el("i", "", brand);
  led.style.cssText = "width:8px;height:8px;border-radius:50%;background:var(--b);box-shadow:0 0 10px var(--b);display:inline-block;";
  S.el("span", "", brand, "KV-02 // STUDIO DECK");

  const trackLabel = S.el("div", "", deckTop, `${(S.song?.title || "TRACK").slice(0, 24)} · ${(S.song?.artist || "").slice(0, 18)}`);
  trackLabel.style.cssText = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0.72;";

  // Right-side Telemetry Readout Block next to Vinyl Disc (strictly inside H * 0.11 .. H * 0.50)
  const telBox = S.el("div", "", deckFrame);
  const telLeft = Math.round(discCX + discR + Math.max(20, S.u * 0.36));
  telBox.style.cssText = [
    `position:absolute;left:${telLeft}px;right:${pad}px;top:${Math.round(topZoneY0)}px;height:${Math.round(topZoneH)}px;`,
    "display:flex;flex-direction:column;justify-content:center;gap:0.09em;font-variant-numeric:tabular-nums;",
  ].join("");

  const mkReadout = (label, value, accent = false) => {
    const row = S.el("div", "", telBox);
    row.style.cssText = `border:1px solid color-mix(in srgb, ${accent ? "var(--b)" : "var(--c)"} 30%, transparent);background:color-mix(in srgb, ${accent ? "var(--b)" : "var(--bg)"} ${accent ? "10%" : "60%"}, transparent);padding:${Math.max(4, S.u * 0.055)}px ${Math.max(8, S.u * 0.11)}px;`;
    const l = S.el("div", "", row, label);
    l.style.cssText = `font-size:${Math.max(9, S.u * 0.095)}px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:${accent ? "var(--b)" : "color-mix(in srgb, var(--c) 76%, transparent)"};margin-bottom:1px;`;
    const v = S.el("div", "", row, value);
    v.style.cssText = `font-family:"KV Archivo",sans-serif;font-size:${Math.max(13, S.u * 0.2)}px;font-weight:800;line-height:1.08;color:${accent ? "var(--b)" : "var(--fg)"};letter-spacing:0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;
    return v;
  };

  const roTime = mkReadout("TIMECODE", `00:00.0 / ${fmtTime(S.song?.duration || 0)}`, true);
  const roCadence = mkReadout("CADENCE", "— WPM · 1 SYL");
  const roIndex = mkReadout("WORD / LINE", `W 000/${pad2(S.words.length)} · L 01/${pad2(S.lines.length)}`);
  const roDur = mkReadout("GATE DUR", "0.40s · SYNC OK");

  // 3-Line Studio Teleprompter (Bottom of Left Monitor: H * 0.73 .. H * 0.94)
  const promptBox = S.el("div", "", deckFrame);
  promptBox.style.cssText = [
    `position:absolute;left:${pad}px;right:${pad}px;top:${Math.round(H * 0.73)}px;height:${Math.round(H * 0.21)}px;`,
    "display:flex;flex-direction:column;justify-content:center;gap:0.14em;overflow:hidden;",
    `border-top:1px solid color-mix(in srgb, var(--c) 28%, transparent);padding-top:${Math.max(6, S.u * 0.09)}px;`,
  ].join("");

  const pPrev = S.el("div", "", promptBox);
  pPrev.style.cssText = `font-size:${Math.max(12, S.u * 0.2)}px;font-weight:600;color:color-mix(in srgb, var(--c) 52%, transparent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;

  const pCur = S.el("div", "", promptBox);
  pCur.style.cssText = `font-size:${Math.max(15, S.u * 0.285)}px;font-weight:800;color:var(--fg);display:flex;flex-wrap:wrap;gap:0.12em 0.26em;align-items:center;line-height:1.25;`;

  const pNext = S.el("div", "", promptBox);
  pNext.style.cssText = `font-size:${Math.max(12, S.u * 0.2)}px;font-weight:600;color:color-mix(in srgb, var(--c) 44%, transparent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`;

  // ─── RIGHT MONITOR STAGE CHROME ───────────────────────────────────────
  const stageChrome = S.el("div", "", S.root);
  stageChrome.style.cssText = `position:absolute;top:0;left:${rightX0}px;width:${rightW}px;height:${H}px;overflow:hidden;z-index:1;pointer-events:none;`;

  const stageHead = S.el("div", "", stageChrome);
  stageHead.style.cssText = `position:absolute;top:${pad * 0.85}px;left:${pad}px;right:${pad}px;display:flex;justify-content:space-between;align-items:center;font-size:${Math.max(10, S.u * 0.14)}px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:color-mix(in srgb, var(--c) 68%, transparent);`;
  S.el("span", "", stageHead, "OUT // KINETIC STAGE");
  const stageBadge = S.el("span", "", stageHead, "CH-02 · BUS ACTIVE");
  stageBadge.style.cssText = "color:var(--b);font-variant-numeric:tabular-nums;";

  // Subtle corner framing brackets on Right Stage
  const bracketStyle = `position:absolute;width:${S.u * 0.32}px;height:${S.u * 0.32}px;opacity:0.35;border-color:var(--c);border-style:solid;`;
  S.el("i", "", stageChrome).style.cssText = `${bracketStyle}bottom:${pad * 0.85}px;left:${pad}px;border-width:0 0 2px 2px;`;
  S.el("i", "", stageChrome).style.cssText = `${bracketStyle}bottom:${pad * 0.85}px;right:${pad}px;border-width:0 2px 2px 0;`;

  // ─── CANVAS2D: VINYL DISC + 28-BAR SPECTRUM + CROSS-SEAM SIGNAL WAVE ──
  const canvas = S.canvas((ctx, dt, w, h, nowSec) => {
    const cA = S.css("--a") || "#ff6b1a";
    const cB = S.css("--b") || "#ffb357";
    const cC = S.css("--c") || "#8d93b3";
    const cBg = S.css("--bg") || "#0a0b10";
    const cFg = S.css("--fg") || "#f3f1ec";

    const kick = Math.max(0, 1 - Math.max(0, nowSec - kickStartSec) * 2.8);
    smoothProgress += (targetProgress - smoothProgress) * Math.min(1, dt * 4.5);

    // Live 0.1s timecode readout (DOM write only when string changes)
    const timeStr = `${fmtTime(S.pos ?? currentWordT)} / ${fmtTime(S.song?.duration || 0)}`;
    if (timeStr !== lastRoTimeStr) {
      lastRoTimeStr = timeStr;
      roTime.textContent = timeStr;
    }

    // 1. Pulsing concentric beat rings behind vinyl disc
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const phase = ((nowSec * 0.65 + r * 0.33) % 1);
      const rad = discR * (1.02 + phase * 0.42) + kick * 12;
      ctx.beginPath();
      ctx.arc(discCX, discCY, rad, 0, Math.PI * 2);
      ctx.strokeStyle = r === 0 ? cB : cC;
      ctx.globalAlpha = (1 - phase) * (0.14 + kick * 0.26);
      ctx.lineWidth = r === 0 ? 1.8 + kick * 1.5 : 1;
      ctx.stroke();
    }

    // 2. Platter outer strobe bezel
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(discCX, discCY, discR + 6, 0, Math.PI * 2);
    ctx.strokeStyle = cC;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Strobe dots around platter rim
    const strobeCount = 36;
    const strobeRot = nowSec * 1.1;
    for (let s = 0; s < strobeCount; s++) {
      const ang = strobeRot + (s / strobeCount) * Math.PI * 2;
      const sx = discCX + Math.cos(ang) * (discR + 12);
      const sy = discCY + Math.sin(ang) * (discR + 12);
      ctx.fillStyle = s % 6 === 0 ? cB : cC;
      ctx.globalAlpha = s % 6 === 0 ? 0.55 + kick * 0.4 : 0.2;
      ctx.fillRect(sx - 1.2, sy - 1.2, 2.4, 2.4);
    }

    // 3. Spinning vinyl disc body
    const spinAngle = nowSec * (1.35 + kick * 0.2);
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(discCX, discCY, discR, 0, Math.PI * 2);
    ctx.fillStyle = "#111216";
    ctx.fill();

    // Concentric grooves
    ctx.strokeStyle = "rgba(255,255,255,0.065)";
    ctx.lineWidth = 1;
    for (let gr = discR * 0.46; gr < discR * 0.96; gr += Math.max(4, discR * 0.045)) {
      ctx.beginPath();
      ctx.arc(discCX, discCY, gr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Rotating anisotropic vinyl sheen wedges
    ctx.save();
    ctx.translate(discCX, discCY);
    ctx.rotate(spinAngle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, discR * 0.97, -0.35, 0.35);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.075)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, discR * 0.97, Math.PI - 0.35, Math.PI + 0.35);
    ctx.closePath();
    ctx.fill();

    // Center label (song cover or Rams geometric fallback)
    const labelR = discR * 0.39;
    ctx.beginPath();
    ctx.arc(0, 0, labelR, 0, Math.PI * 2);
    ctx.save();
    ctx.clip();
    if (coverImg && coverReady) {
      ctx.drawImage(coverImg, -labelR, -labelR, labelR * 2, labelR * 2);
    } else {
      ctx.fillStyle = cA;
      ctx.fillRect(-labelR, -labelR, labelR * 2, labelR * 2);
      ctx.fillStyle = cB;
      ctx.fillRect(-labelR, 0, labelR * 2, labelR * 0.38);
      ctx.fillStyle = cBg;
      ctx.beginPath();
      ctx.arc(0, 0, labelR * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, labelR, 0, Math.PI * 2);
    ctx.strokeStyle = cB;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spindle hole
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, discR * 0.055), 0, Math.PI * 2);
    ctx.fillStyle = cBg;
    ctx.fill();
    ctx.strokeStyle = cFg;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // 4. Tonearm / laser read-head tracking song progress
    const pivotX = discCX + discR * 1.18;
    const pivotY = discCY - discR * 0.86;
    const armLen = discR * 1.32;
    // Sweep angle from outer groove (0) to inner groove (1)
    const armAng = 2.12 + smoothProgress * 0.34;
    const tipX = pivotX + Math.cos(armAng) * armLen;
    const tipY = pivotY + Math.sin(armAng) * armLen;

    ctx.strokeStyle = cFg;
    ctx.globalAlpha = 0.82;
    ctx.lineWidth = Math.max(2.5, S.u * 0.036);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Laser stylus glow
    ctx.beginPath();
    ctx.arc(tipX, tipY, 3.5 + kick * 3, 0, Math.PI * 2);
    ctx.fillStyle = cB;
    ctx.globalAlpha = 0.9;
    ctx.fill();

    // Tonearm gimbal pivot housing
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, Math.max(9, discR * 0.11), 0, Math.PI * 2);
    ctx.fillStyle = cBg;
    ctx.fill();
    ctx.strokeStyle = cC;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 4, 0, Math.PI * 2);
    ctx.fillStyle = cB;
    ctx.fill();
    ctx.restore();

    // 5. 28-bar harmonic spectrum / cadence visualizer
    const slotW = specW / BAR_COUNT;
    const barW = Math.max(3, slotW * 0.68);
    ctx.save();
    // Reference dB guide lines
    ctx.strokeStyle = cC;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66, 1.0]) {
      const gy = specBottom - specH * frac;
      ctx.beginPath();
      ctx.moveTo(specX0, gy);
      ctx.lineTo(specX1, gy);
      ctx.stroke();
    }

    for (let b = 0; b < BAR_COUNT; b++) {
      const wave = 0.5 + 0.5 * Math.sin(nowSec * (4.5 + b * 0.23) + b * 0.45);
      const centerWeight = 1 - Math.abs((b / (BAR_COUNT - 1)) * 2 - 1) * 0.42;
      const idle = (0.14 + wave * 0.18) * centerWeight;
      const active = (barTargets[b] + kick * (0.35 + rnd(b * 31 + 7) * 0.45)) * centerWeight;
      const desired = clamp(Math.max(idle, active), 0.08, 1);
      barLevels[b] += (desired - barLevels[b]) * Math.min(1, dt * (desired > barLevels[b] ? 16 : 6.5));
      if (barLevels[b] >= barPeaks[b]) barPeaks[b] = barLevels[b];
      else barPeaks[b] = Math.max(0.08, barPeaks[b] - dt * 0.42);

      const bh = barLevels[b] * specH;
      const bx = specX0 + b * slotW + (slotW - barW) * 0.5;
      const by = specBottom - bh;

      ctx.globalAlpha = 0.88;
      ctx.fillStyle = barLevels[b] > 0.72 ? cB : b % 3 === 0 ? cA : cC;
      ctx.fillRect(bx, by, barW, bh);

      // Peak-hold cap
      const py = specBottom - barPeaks[b] * specH - 3;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = cB;
      ctx.fillRect(bx, py, barW, 2.5);
    }
    ctx.restore();

    // 6. Live Cross-Seam Signal-Pulse Wave (Left Visualizer -> S.seamPx -> Right Stage)
    // Seam-normalized mapping guarantees f = 0.5 crosses S.seamPx identically on both monitors.
    const busStartX = specX1 + 6;
    const busY = specBottom - specH * 0.46;
    const targetX = stageCX;
    const targetY = stageCY;
    const fToX = (f) => (f <= 0.5
      ? busStartX + (S.seamPx - busStartX) * (f * 2)
      : S.seamPx + (targetX - S.seamPx) * ((f - 0.5) * 2));
    const fToBaseY = (f) => busY + (targetY - busY) * (f * f * (3 - 2 * f));

    ctx.save();
    // Baseline ambient carrier wave
    ctx.beginPath();
    const steps = 64;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const x = fToX(f);
      const amp = (2.5 + kick * 8) * Math.sin(f * Math.PI);
      const y = fToBaseY(f) + Math.sin(nowSec * 9 - f * 14) * amp;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = cC;
    ctx.globalAlpha = 0.24 + kick * 0.22;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Active pulse packets shooting deterministically from bornSec across S.seamPx
    for (let pIdx = pulses.length - 1; pIdx >= 0; pIdx--) {
      const p = pulses[pIdx];
      const pt = Math.max(0, nowSec - p.bornSec) * p.speed;
      if (pt > 1.25) {
        pulses.splice(pIdx, 1);
        continue;
      }

      const head = clamp(pt, 0, 1);
      const tail = clamp(pt - 0.32, 0, 1);
      const pColor = p.colorAlt ? cA : cB;

      ctx.beginPath();
      const segs = 36;
      for (let s = 0; s <= segs; s++) {
        const f = tail + (head - tail) * (s / segs);
        const x = fToX(f);
        const env = Math.sin((s / segs) * Math.PI) * p.amp;
        const y = fToBaseY(f) + Math.sin(f * Math.PI * 2 * p.freq + p.phase + nowSec * 12) * env * Math.min(34, S.u * 0.38);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = pColor;
      ctx.globalAlpha = clamp((1.25 - pt) * 1.1, 0, 0.92);
      ctx.lineWidth = 2.8 + p.amp * 1.6;
      ctx.lineCap = "round";
      ctx.stroke();

      // Bright traveling packet head
      const hx = fToX(head);
      const hy = fToBaseY(head);
      ctx.beginPath();
      ctx.arc(hx, hy, 4.5 + p.amp * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = pColor;
      ctx.globalAlpha = clamp((1.2 - pt) * 1.2, 0, 1);
      ctx.fill();

      // Flash vertical seam sync bar when pulse crosses normalized seam (f = 0.5)
      if (Math.abs(head - 0.5) < 0.08) {
        const prox = 1 - Math.abs(head - 0.5) / 0.08;
        ctx.strokeStyle = pColor;
        ctx.globalAlpha = prox * 0.65;
        ctx.lineWidth = 2 + prox * 3;
        ctx.beginPath();
        ctx.moveTo(S.seamPx, hy - 55 - prox * 55);
        ctx.lineTo(S.seamPx, hy + 55 + prox * 55);
        ctx.stroke();
      }
    }
    ctx.restore();
  });
  canvas.style.zIndex = "2";

  // ─── RIGHT STAGE KINETIC TYPOGRAPHY STATE ─────────────────────────────
  let curLineId = -1;
  let stackLayer = null;
  let stackItems = [];
  let heroEl = null;

  const updatePrompter = (lineId, activeK) => {
    const prev = S.lines[lineId - 1];
    const cur = S.lines[lineId];
    const next = S.lines[lineId + 1];
    pPrev.textContent = prev ? prev.text : "· · ·";
    pNext.textContent = next ? next.text : "· · ·";

    pCur.textContent = "";
    if (!cur) return;
    cur.words.forEach((lw, k) => {
      const span = S.el("span", "", pCur, lw.text);
      if (k === activeK) {
        span.style.cssText = `background:var(--b);color:var(--on);padding:0.06em 0.28em;font-weight:900;border-radius:2px;transform:translateY(-1px);`;
      } else if (k < activeK) {
        span.style.cssText = "color:var(--fg);opacity:0.76;";
      } else {
        span.style.cssText = "color:color-mix(in srgb, var(--c) 62%, transparent);";
      }
    });
  };

  const clearRightLine = () => {
    if (stackLayer) {
      const old = stackLayer;
      S.leave(old, [{ opacity: 1 }, { opacity: 0 }], 240);
    }
    stackLayer = S.el("div", "", S.root);
    stackLayer.style.cssText = "position:absolute;inset:0;z-index:3;pointer-events:none;perspective:1200px;";
    stackItems = [];
    heroEl = null;
  };

  return {
    step(i) {
      const w = S.words[i];
      if (!w) return;
      ensureCover();

      const totalW = Math.max(1, S.words.length);
      const totalL = Math.max(1, S.lines.length);
      targetProgress = totalW > 1 ? w.i / (totalW - 1) : 1;
      if (S.jump) smoothProgress = targetProgress;

      const nowClock = S.now ?? 0;
      currentWordT = w.t;
      curSyllables = syllables(w.text);
      const wpm = clamp(Math.round(60 / Math.max(0.16, w.dur)), 40, 320);
      curCadence = wpm;
      kickStartSec = nowClock;

      // Update spectrum bar targets deterministically from word energy & syllable density
      for (let b = 0; b < BAR_COUNT; b++) {
        const energy = clamp(0.28 + (curSyllables * 0.15) + (0.45 / Math.max(0.2, w.dur)) * 0.25, 0.3, 0.96);
        barTargets[b] = clamp(energy * (0.45 + rnd(w.i * 41 + b * 17) * 0.72), 0.18, 0.98);
      }

      // Update hardware deck telemetry readouts
      const timeStr = `${fmtTime(S.pos ?? currentWordT)} / ${fmtTime(S.song?.duration || 0)}`;
      lastRoTimeStr = timeStr;
      roTime.textContent = timeStr;
      roCadence.textContent = `${curCadence} WPM · ${curSyllables} SYL`;
      roIndex.textContent = `W ${String(w.i + 1).padStart(3, "0")}/${String(totalW).padStart(3, "0")} · L ${pad2(w.line + 1)}/${pad2(totalL)}`;
      roDur.textContent = `${w.dur.toFixed(2)}s · ${S.jump ? "SEEK" : "LOCK"}`;
      stageBadge.textContent = `CH-02 · ${pad2(w.k + 1)}/${pad2(w.n)}`;

      // Update LED pulse blink
      S.anim(
        led,
        [{ transform: "scale(1.65)", opacity: 1 }, { transform: "scale(1)", opacity: 0.75 }],
        { duration: 260, easing: OUT }
      );

      // Update 3-line teleprompter
      updatePrompter(w.line, w.k);

      // Spawn cross-seam signal pulse wave anchored to shared S.now clock
      spawnPulse(w.i, w.dur, curSyllables, nowClock);

      // ─── RIGHT MONITOR: 3D PARALLAX STACK + EXPLOSIVE HERO WORD ──────
      if (w.line !== curLineId || !stackLayer) {
        curLineId = w.line;
        clearRightLine();
      }

      // Push previous hero word into receding 3D parallax phrase stack
      if (heroEl) {
        const prev = heroEl;
        stackItems.push(prev);
        // Reposition receding stack items around S.rx (strictly inside S.rw)
        const nextStack = [];
        const count = stackItems.length;
        stackItems.forEach((item, idx) => {
          const depth = count - idx; // 1 = most recent
          if (depth > 4) {
            S.pose(item, { x: S.rx, y: -2.9, z: -3.2, s: 0.35, o: 0, b: 0.12 }, 260, OUT);
            S.later(() => item.remove(), 300);
            return;
          }
          nextStack.push(item);
          const sideSign = (idx % 2 === 0 ? -1 : 1);
          const ox = S.rx + sideSign * Math.min(S.rw * 0.24, 0.55 + depth * 0.38);
          const oy = -0.95 - (depth - 1) * 0.72;
          const oz = -depth * 0.65;
          const rotY = sideSign * -12;
          item.style.color = "transparent";
          item.style.webkitTextStroke = `${Math.max(1, S.u * 0.016)}px color-mix(in srgb, var(--c) ${Math.max(22, 72 - depth * 14)}%, transparent)`;
          item.style.textShadow = "none";
          if (item.band) item.band.style.opacity = "0";
          S.pose(item, { x: ox, y: oy, z: oz, s: Math.max(0.32, 0.62 - depth * 0.08), r: sideSign * (depth * 1.6), ry: rotY, o: Math.max(0.18, 0.72 - depth * 0.14) }, 380, OUT);
        });
        stackItems = nextStack;
      }

      // Build explosive new hero word anchored at S.rx (within S.rw)
      const isAccent = w.k === w.n - 1 && w.n > 1 || w.text.length >= 7;
      const useArchivo = w.i % 2 === 0;
      const e = S.word(w, {
        size: w.text.length > 8 ? 2.05 : 2.55,
        wt: 900,
        up: isAccent,
        icon: true,
        letters: true,
        max: S.rw * 0.88,
        family: useArchivo ? "KV Archivo" : "KV Outfit",
        stretch: useArchivo ? (w.text.length > 7 ? "76%" : "118%") : undefined,
      });
      e.style.zIndex = "5";
      e.style.color = isAccent ? "var(--on)" : "var(--a)";
      e.style.webkitTextStroke = "0px transparent";

      // Angled accent tape band behind emphasis words
      if (isAccent) {
        const band = S.el("i", "kv-band", e.t);
        band.style.cssText = "inset:-0.08em -0.24em -0.06em;transform:rotate(-2deg);transform-origin:0% 50%;transition:opacity 220ms ease;";
        e.band = band;
        S.anim(
          band,
          [
            { transform: "rotate(-2deg) scaleX(0.1)" },
            { transform: "rotate(-2deg) scaleX(1.06)", offset: 0.55 },
            { transform: "rotate(-2deg) scaleX(1)" },
          ],
          { duration: 420, easing: BACK }
        );
      }

      stackLayer.append(e);
      const durMs = Math.max(220, Math.min(520, w.dur * 880));
      const heroY = 0.42 + (rnd(w.i * 19 + 11) - 0.5) * 0.28;
      const heroRot = (rnd(w.i * 23 + 7) - 0.5) * 5;
      S.enter(
        e,
        { x: S.rx - 0.85, y: heroY + 0.16, z: 0.6, s: 0.82, r: heroRot * 1.8, o: 0 },
        { x: S.rx, y: heroY, z: 0, s: 1, r: heroRot, o: 1 },
        durMs,
        BACK
      );

      // Per-letter spring choreography
      const ls = e.t.ls || [];
      ls.forEach((ltr, li) => {
        const tilt = (rnd(w.i * 37 + li * 13) - 0.5) * 26;
        const drop = (li % 2 === 0 ? -1 : 1) * S.u * 0.42;
        S.anim(
          ltr,
          [
            { opacity: 0, transform: `translate3d(0, ${drop}px, 0) scale(0.55) rotate(${tilt}deg)` },
            { opacity: 1, transform: `translate3d(0, ${-drop * 0.12}px, 0) scale(1.1) rotate(${-tilt * 0.18}deg)`, offset: 0.58 },
            { opacity: 1, transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)" },
          ],
          { duration: Math.min(460, durMs + 60), delay: S.jump ? 0 : Math.min(180, li * 26), easing: BACK }
        );
      });

      heroEl = e;
    },
  };
};
