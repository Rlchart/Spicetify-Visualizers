// 2× Dialogue — Swiss International / Bauhaus Architectural Diptych with Dynamic Polarity Swap.
// Self-contained dual-screen effect: Macro Poster <-> Blueprint Matrix swap sides every line.
export const dualDialogue = (S) => {
  const OUT = "cubic-bezier(.16,1,.3,1)";
  const BACK = "cubic-bezier(.34,1.56,.64,1)";
  const INOUT = "cubic-bezier(.65,0,.35,1)";
  const SVG_NS = "http://www.w3.org/2000/svg";

  // Deterministic Math.imul integer hash so Left & Right companion windows stay 100% phase-locked.
  const rnd = (n) => {
    let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");

  const mkSvg = (tag, attrs, parent) => {
    const el = S.doc.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
    }
    parent?.append(el);
    return el;
  };

  const unitToPxX = (ux) => S.W * 0.5 + ux * S.u;
  const unitToPxY = (uy) => S.H * 0.5 + uy * S.u;

  const gridShape = (n) => {
    if (n <= 1) return { cols: 1, rows: 1 };
    if (n === 2) return { cols: 2, rows: 1 };
    if (n <= 4) return { cols: 2, rows: 2 };
    if (n <= 6) return { cols: 3, rows: 2 };
    if (n <= 9) return { cols: 3, rows: 3 };
    const cols = Math.min(4, Math.ceil(Math.sqrt(n * 1.45)));
    return { cols, rows: Math.ceil(n / cols) };
  };

  let curLine = -1;
  let layer = null;
  let macroSide = "left"; // alternates every lyric line
  let macroHero = null;
  let macroCounter = null;
  let macroRuleH = null;
  let macroRuleV = null;
  let macroNumeral = null;
  let macroIndex = null;
  let macroFlood = false;
  let macroWordAnchor = { x: 0, y: 0 };
  let cells = [];
  let svg = null;
  let leaderPath = null;
  let leaderGlow = null;
  let seamDot = null;
  let originRect = null;
  let targetRing = null;

  // Ambient seam pulse canvas (very crisp architectural tick marks & traveling cursor dot)
  let pulseStartSec = -10;
  let pulseDir = 1;
  const bgCanvas = S.canvas((ctx, dt, w, h, nowSec) => {
    const pulse = Math.max(0, 1 - Math.max(0, nowSec - pulseStartSec) * 2.2);
    const sx = S.seamPx;
    const cMain = S.css("--b") || "#ffb357";
    const cSub = S.css("--c") || "#8d93b3";

    // Subtle vertical bezel registration seam line
    ctx.save();
    ctx.globalAlpha = 0.22 + pulse * 0.45;
    ctx.strokeStyle = pulse > 0.1 ? cMain : cSub;
    ctx.lineWidth = 1 + pulse * 2;
    ctx.setLineDash([8, 10]);
    ctx.lineDashOffset = -nowSec * (18 + pulse * 90) * pulseDir;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, h);
    ctx.stroke();

    // Seam registration ticks every 10% height
    ctx.setLineDash([]);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    for (let t = 1; t < 10; t++) {
      const ty = (h * t) / 10;
      const len = 6 + (t === 5 ? 10 : 0) + pulse * 10;
      ctx.beginPath();
      ctx.moveTo(sx - len, ty);
      ctx.lineTo(sx + len, ty);
      ctx.stroke();
    }

    // Traveling seam-crossing beacon flash
    if (pulse > 0.02) {
      const g = ctx.createRadialGradient(sx, macroWordAnchor.y || h * 0.5, 2, sx, macroWordAnchor.y || h * 0.5, 90 + (1 - pulse) * 140);
      g.addColorStop(0, cMain);
      g.addColorStop(1, "transparent");
      ctx.globalAlpha = pulse * 0.38;
      ctx.fillStyle = g;
      ctx.fillRect(sx - 230, (macroWordAnchor.y || h * 0.5) - 230, 460, 460);
    }
    ctx.restore();
  });
  bgCanvas.style.zIndex = "3";

  const makeCrosshair = (parent, css) => {
    const ch = S.el("span", "", parent, "+");
    ch.style.cssText = `position:absolute;font-family:"KV Outfit",monospace;font-size:0.28em;font-weight:500;line-height:1;opacity:0.55;pointer-events:none;${css}`;
    return ch;
  };

  const buildLine = (lineId, lineObj) => {
    if (layer) {
      const old = layer;
      S.leave(old, [{ opacity: 1, transform: "translate3d(0,0,0)" }, { opacity: 0, transform: `translate3d(0,${-S.u * 0.25}px,0)` }], 260);
    }
    if (svg) {
      const oldSvg = svg;
      S.leave(oldSvg, [{ opacity: 1 }, { opacity: 0 }], 220);
    }

    curLine = lineId;
    macroSide = lineId % 2 === 0 ? "left" : "right";
    macroFlood = lineId % 2 === 1;
    const isMacroLeft = macroSide === "left";
    pulseDir = isMacroLeft ? -1 : 1;

    const seamPx = S.seamPx;
    const leftW = seamPx;
    const rightW = Math.max(1, S.W - seamPx);
    const macroPxX = isMacroLeft ? 0 : seamPx;
    const macroPxW = isMacroLeft ? leftW : rightW;
    const gridPxX = isMacroLeft ? seamPx : 0;
    const gridPxW = isMacroLeft ? rightW : leftW;
    const macroCenterX = isMacroLeft ? S.lx : S.rx;
    const macroSafeW = isMacroLeft ? S.lw : S.rw;

    layer = S.el("div", "", S.root);
    layer.style.cssText = "position:absolute;inset:0;z-index:2;pointer-events:none;";

    // ─── MACRO POSTER MONITOR ─────────────────────────────────────────────
    const poster = S.el("div", "", layer);
    const pInk = macroFlood ? "var(--on)" : "var(--fg)";
    const pAccent = macroFlood ? "var(--on)" : "var(--b)";
    const pMuted = macroFlood ? "color-mix(in srgb, var(--on) 48%, transparent)" : "color-mix(in srgb, var(--c) 72%, transparent)";
    poster.style.cssText = [
      `position:absolute;top:0;height:${S.H}px;left:${macroPxX}px;width:${macroPxW}px;overflow:hidden;`,
      macroFlood
        ? `background:linear-gradient(135deg, var(--b) 0%, color-mix(in srgb, var(--b) 88%, var(--a)) 100%);color:${pInk};`
        : `background:color-mix(in srgb, var(--bg) 90%, transparent);color:${pInk};`,
    ].join("");

    // Poster seam-side structural color bar
    const edgeBar = S.el("div", "", poster);
    edgeBar.style.cssText = `position:absolute;top:0;bottom:0;width:${Math.max(4, S.u * 0.08)}px;${isMacroLeft ? "right:0" : "left:0"};background:${macroFlood ? "var(--on)" : "var(--b)"};opacity:${macroFlood ? 0.25 : 0.92};`;

    // Asymmetric secondary Bauhaus color block
    const block = S.el("div", "", poster);
    const blockH = 0.24 + rnd(lineId * 17 + 3) * 0.14;
    const blockAtBottom = lineId % 3 !== 0;
    block.style.cssText = [
      `position:absolute;${blockAtBottom ? "bottom:0" : "top:0"};`,
      `${isMacroLeft ? "left:0" : "right:0"};`,
      `width:${36 + Math.round(rnd(lineId * 29 + 5) * 24)}%;`,
      `height:${Math.round(blockH * 100)}%;`,
      macroFlood
        ? `background:color-mix(in srgb, var(--on) 12%, transparent);`
        : `background:color-mix(in srgb, var(--b) 16%, transparent);border-${blockAtBottom ? "top" : "bottom"}:1px solid color-mix(in srgb, var(--b) 45%, transparent);`,
    ].join("");

    // Subtle hairline grid inside poster
    const posterGrid = S.el("div", "", poster);
    posterGrid.style.cssText = [
      "position:absolute;inset:0;pointer-events:none;opacity:0.22;",
      `background-image:linear-gradient(to right, ${macroFlood ? "var(--on)" : "var(--c)"} 1px, transparent 1px), linear-gradient(to bottom, ${macroFlood ? "var(--on)" : "var(--c)"} 1px, transparent 1px);`,
      `background-size:${Math.max(48, Math.round(S.u * 1.1))}px ${Math.max(48, Math.round(S.u * 1.1))}px;`,
    ].join("");

    // Corner registration crosshairs
    makeCrosshair(poster, `top:${S.u * 0.28}px;left:${S.u * 0.34}px;color:${pInk};`);
    makeCrosshair(poster, `top:${S.u * 0.28}px;right:${S.u * 0.34}px;color:${pInk};`);
    makeCrosshair(poster, `bottom:${S.u * 0.28}px;left:${S.u * 0.34}px;color:${pInk};`);
    makeCrosshair(poster, `bottom:${S.u * 0.28}px;right:${S.u * 0.34}px;color:${pInk};`);

    // Top Swiss metadata header
    const metaTop = S.el("div", "", poster);
    metaTop.style.cssText = `position:absolute;top:${S.u * 0.34}px;left:${S.u * 0.65}px;right:${S.u * 0.65}px;display:flex;justify-content:space-between;align-items:center;font-size:${S.u * 0.145}px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${pMuted};font-variant-numeric:tabular-nums;`;
    S.el("span", "", metaTop, `DIALOGUE // ${isMacroLeft ? "L→R" : "R→L"}`);
    const titleShort = S.song?.title ? S.song.title.slice(0, 26) : "LIVE";
    S.el("span", "", metaTop, `${titleShort} · L${pad2(lineId + 1)}`);

    // Oversized architectural line numeral
    macroNumeral = S.el("div", "", poster, pad2(lineId + 1));
    macroNumeral.style.cssText = [
      `position:absolute;${isMacroLeft ? "left" : "right"}:${S.u * 0.28}px;`,
      `${blockAtBottom ? "bottom" : "top"}:${S.u * 0.18}px;`,
      `font-family:"KV Archivo",sans-serif;font-weight:900;font-stretch:125%;`,
      `font-size:${Math.min(macroPxW * 0.38, S.H * 0.38)}px;line-height:0.82;letter-spacing:-0.05em;`,
      `font-variant-numeric:tabular-nums;pointer-events:none;`,
      `color:transparent;-webkit-text-stroke:${Math.max(1.5, S.u * 0.022)}px ${macroFlood ? "color-mix(in srgb, var(--on) 26%, transparent)" : "color-mix(in srgb, var(--c) 24%, transparent)"};`,
    ].join("");

    // Bottom Swiss word-index pill
    const metaBot = S.el("div", "", poster);
    metaBot.style.cssText = `position:absolute;bottom:${S.u * 0.38}px;left:${S.u * 0.65}px;right:${S.u * 0.65}px;display:flex;justify-content:space-between;align-items:center;font-size:${S.u * 0.145}px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${pMuted};font-variant-numeric:tabular-nums;`;
    S.el("span", "", metaBot, macroFlood ? "POLARITY · INVERTED" : "POLARITY · STANDARD");
    macroCounter = S.el("span", "", metaBot, `01 / ${pad2(lineObj.words.length)}`);
    macroCounter.style.cssText = `color:${pAccent};padding:${S.u * 0.04}px ${S.u * 0.12}px;border:1px solid color-mix(in srgb, ${macroFlood ? "var(--on)" : "var(--b)"} 50%, transparent);`;

    // Kinetic Bauhaus rule lines (animated on every word)
    macroRuleH = S.el("div", "", poster);
    macroRuleH.style.cssText = `position:absolute;left:0;right:0;height:${Math.max(2, S.u * 0.032)}px;top:50%;background:${pAccent};opacity:0.85;transform-origin:${isMacroLeft ? "100% 50%" : "0% 50%"};`;

    macroRuleV = S.el("div", "", poster);
    macroRuleV.style.cssText = `position:absolute;top:0;bottom:0;width:${Math.max(1.5, S.u * 0.02)}px;left:${isMacroLeft ? "78%" : "22%"};background:${pAccent};opacity:0.45;transform-origin:50% 0%;`;

    // Hero word container anchored relative to S.root at macroCenterX
    macroIndex = { poster, centerX: macroCenterX, safeW: macroSafeW, pxX: macroPxX, pxW: macroPxW, pInk, pAccent };
    macroHero = null;

    // Enter poster smoothly via clipPath (never S.enter which applies translate(-50%,-50%))
    S.anim(
      poster,
      [
        { opacity: 0, clipPath: isMacroLeft ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)" },
        { opacity: 1, clipPath: "inset(0 0 0 0)" },
      ],
      { duration: 480, easing: OUT }
    );

    // ─── ARCHITECTURAL BLUEPRINT MATRIX MONITOR ──────────────────────────
    const matrix = S.el("div", "", layer);
    const padX = Math.max(S.u * 0.55, gridPxW * 0.075);
    const padTop = Math.max(S.u * 0.9, S.H * 0.14);
    const padBot = Math.max(S.u * 0.85, S.H * 0.14);
    matrix.style.cssText = [
      `position:absolute;top:0;height:${S.H}px;left:${gridPxX}px;width:${gridPxW}px;overflow:hidden;`,
      `background:color-mix(in srgb, var(--bg) 94%, var(--c) 6%);color:var(--fg);`,
    ].join("");

    // Blueprint dot/grid background
    const bpBg = S.el("div", "", matrix);
    bpBg.style.cssText = [
      "position:absolute;inset:0;pointer-events:none;opacity:0.18;",
      `background-image:linear-gradient(to right, var(--c) 1px, transparent 1px), linear-gradient(to bottom, var(--c) 1px, transparent 1px);`,
      `background-size:${Math.max(36, Math.round(S.u * 0.72))}px ${Math.max(36, Math.round(S.u * 0.72))}px;`,
    ].join("");

    // Corner crosshairs
    makeCrosshair(matrix, `top:${S.u * 0.28}px;left:${S.u * 0.34}px;color:var(--c);`);
    makeCrosshair(matrix, `top:${S.u * 0.28}px;right:${S.u * 0.34}px;color:var(--c);`);
    makeCrosshair(matrix, `bottom:${S.u * 0.28}px;left:${S.u * 0.34}px;color:var(--c);`);
    makeCrosshair(matrix, `bottom:${S.u * 0.28}px;right:${S.u * 0.34}px;color:var(--c);`);

    // Matrix header
    const mHead = S.el("div", "", matrix);
    mHead.style.cssText = `position:absolute;top:${S.u * 0.34}px;left:${padX}px;right:${padX}px;display:flex;justify-content:space-between;align-items:center;font-size:${S.u * 0.145}px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:color-mix(in srgb, var(--c) 82%, transparent);font-variant-numeric:tabular-nums;`;
    S.el("span", "", mHead, "BLUEPRINT MATRIX");
    S.el("span", "", mHead, `${pad2(lineObj.words.length)} CELLS · ${isMacroLeft ? "EAST" : "WEST"}`);

    // Modular Swiss grid of word cells
    const { cols, rows } = gridShape(lineObj.words.length);
    const gridW = gridPxW - padX * 2;
    const gridH = S.H - padTop - padBot;
    const gap = Math.max(8, Math.round(S.u * 0.12));
    const cellW = (gridW - gap * (cols - 1)) / cols;
    const cellH = (gridH - gap * (rows - 1)) / rows;

    const gridBox = S.el("div", "", matrix);
    gridBox.style.cssText = [
      `position:absolute;left:${padX}px;top:${padTop}px;width:${gridW}px;height:${gridH}px;`,
      `display:grid;grid-template-columns:repeat(${cols}, 1fr);grid-template-rows:repeat(${rows}, 1fr);gap:${gap}px;`,
    ].join("");

    cells = lineObj.words.map((lw, k) => {
      const col = k % cols;
      const row = Math.floor(k / cols);
      const cell = S.el("div", "", gridBox);
      cell.style.cssText = [
        "position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;padding:0.18em 0.24em;",
        "border:1px solid color-mix(in srgb, var(--c) 40%, transparent);",
        "background:transparent;",
        `transition:${S.jump ? "none" : `background-color 280ms ${OUT}, border-color 260ms ${OUT}, transform 320ms ${BACK}`};`,
      ].join("");

      const idxLabel = S.el("span", "", cell, pad2(k + 1));
      idxLabel.style.cssText = `position:absolute;top:${Math.max(6, S.u * 0.08)}px;left:${Math.max(8, S.u * 0.1)}px;font-size:${Math.max(10, S.u * 0.12)}px;font-weight:700;letter-spacing:0.14em;font-variant-numeric:tabular-nums;color:color-mix(in srgb, var(--c) 65%, transparent);`;

      const tick = S.el("span", "", cell, "+");
      tick.style.cssText = `position:absolute;bottom:${Math.max(4, S.u * 0.05)}px;right:${Math.max(7, S.u * 0.09)}px;font-size:${Math.max(10, S.u * 0.12)}px;opacity:0.35;color:var(--c);`;

      const textUpper = lw.text.toUpperCase();
      const maxUnitsW = (cellW / S.u) * 0.78;
      const maxUnitsH = (cellH / S.u) * 0.42;
      const fSizeUnits = Math.min(maxUnitsH, S.fs(textUpper, 0.72, { wt: 800, family: "KV Archivo", stretch: "100%", max: maxUnitsW }));

      const label = S.el("div", "", cell, textUpper);
      label.style.cssText = [
        `font-family:"KV Archivo",sans-serif;font-weight:800;font-stretch:98%;line-height:1;letter-spacing:-0.02em;text-align:center;white-space:nowrap;`,
        `font-size:${Math.max(13, fSizeUnits * S.u)}px;`,
        "color:transparent;-webkit-text-stroke:1px color-mix(in srgb, var(--fg) 58%, transparent);",
        `transition:${S.jump ? "none" : `color 240ms ${OUT}, -webkit-text-stroke 240ms ${OUT}, transform 280ms ${BACK}`};`,
      ].join("");

      const cx = gridPxX + padX + col * (cellW + gap) + cellW * 0.5;
      const cy = padTop + row * (cellH + gap) + cellH * 0.5;
      const seamEdgeX = isMacroLeft ? gridPxX + padX + col * (cellW + gap) : gridPxX + padX + col * (cellW + gap) + cellW;

      // Subtle staggered entrance for blueprint cells
      S.anim(
        cell,
        [
          { opacity: 0, transform: `translate3d(${(isMacroLeft ? 1 : -1) * 18}px, 0, 0) scale(0.96)` },
          { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
        ],
        { duration: 360, delay: S.jump ? 0 : k * 28, easing: OUT }
      );

      return { el: cell, label, idxLabel, tick, cx, cy, seamEdgeX, w: cellW, h: cellH };
    });

    // Next line anticipation footer
    const nextLine = S.lines[lineId + 1];
    const mFoot = S.el("div", "", matrix);
    mFoot.style.cssText = `position:absolute;bottom:${S.u * 0.34}px;left:${padX}px;right:${padX}px;display:flex;justify-content:space-between;align-items:center;gap:1em;font-size:${S.u * 0.14}px;color:color-mix(in srgb, var(--c) 72%, transparent);`;
    const nextTxt = nextLine ? `NEXT // ${nextLine.text}` : "END OF LYRICS";
    const nextEl = S.el("span", "", mFoot, nextTxt);
    nextEl.style.cssText = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0.08em;text-transform:uppercase;";
    const totalWords = S.words.length || 1;
    const pct = Math.round(((lineObj.words[0]?.i || 0) / totalWords) * 100);
    S.el("span", "", mFoot, `${pad2(pct)}%`).style.cssText = "flex:none;font-variant-numeric:tabular-nums;font-weight:700;";

    S.anim(
      matrix,
      [
        { opacity: 0, transform: `translate3d(${(isMacroLeft ? 1 : -1) * S.u * 0.3}px, 0, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" },
      ],
      { duration: 420, easing: OUT }
    );

    // ─── CROSS-SEAM SVG LEADER-LINE OVERLAY ───────────────────────────────
    svg = mkSvg(
      "svg",
      {
        viewBox: `0 0 ${S.W} ${S.H}`,
        width: S.W,
        height: S.H,
        style: "position:absolute;inset:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:visible;",
      },
      S.root
    );

    leaderGlow = mkSvg(
      "path",
      {
        fill: "none",
        stroke: "var(--b)",
        "stroke-width": Math.max(4, S.u * 0.08),
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: "0.24",
        pathLength: "1",
      },
      svg
    );

    leaderPath = mkSvg(
      "path",
      {
        fill: "none",
        stroke: "var(--b)",
        "stroke-width": Math.max(2, S.u * 0.028),
        "stroke-linecap": "square",
        "stroke-linejoin": "round",
        pathLength: "1",
      },
      svg
    );

    originRect = mkSvg(
      "rect",
      {
        width: Math.max(8, S.u * 0.12),
        height: Math.max(8, S.u * 0.12),
        fill: "var(--b)",
        stroke: "var(--on)",
        "stroke-width": "1.5",
      },
      svg
    );

    seamDot = mkSvg(
      "circle",
      {
        r: Math.max(5, S.u * 0.07),
        fill: "var(--bg)",
        stroke: "var(--b)",
        "stroke-width": Math.max(2, S.u * 0.03),
      },
      svg
    );

    targetRing = mkSvg(
      "circle",
      {
        r: Math.max(7, S.u * 0.11),
        fill: "none",
        stroke: macroFlood ? "var(--on)" : "var(--b)",
        "stroke-width": Math.max(1.8, S.u * 0.025),
      },
      svg
    );
  };

  const updateLeader = (cell, targetX, targetY, durMs) => {
    if (!leaderPath || !cell) return;
    const isMacroLeft = macroSide === "left";
    const x1 = cell.seamEdgeX;
    const y1 = cell.cy;
    const sx = S.seamPx;
    const x2 = targetX;
    const y2 = targetY;

    // Architectural cubic bezier + crisp orthogonal seam-pass
    const dx1 = (sx - x1) * 0.55;
    const dx2 = (x2 - sx) * 0.55;
    const seamY = y1 + (y2 - y1) * 0.5;
    const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx1).toFixed(1)} ${y1.toFixed(1)}, ${(sx - dx1 * 0.2).toFixed(1)} ${seamY.toFixed(1)}, ${sx.toFixed(1)} ${seamY.toFixed(1)} C ${(sx + dx2 * 0.2).toFixed(1)} ${seamY.toFixed(1)}, ${(x2 - dx2).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

    leaderPath.setAttribute("d", d);
    leaderGlow.setAttribute("d", d);
    const rs = parseFloat(originRect.getAttribute("width")) || 8;
    originRect.setAttribute("x", (x1 - rs * 0.5).toFixed(1));
    originRect.setAttribute("y", (y1 - rs * 0.5).toFixed(1));
    seamDot.setAttribute("cx", sx.toFixed(1));
    seamDot.setAttribute("cy", seamY.toFixed(1));
    targetRing.setAttribute("cx", x2.toFixed(1));
    targetRing.setAttribute("cy", y2.toFixed(1));

    const drawMs = S.jump ? 0 : Math.max(240, Math.min(480, durMs * 0.7));
    for (const p of [leaderPath, leaderGlow]) {
      p.style.strokeDasharray = "1";
      S.anim(
        p,
        [
          { strokeDashoffset: 1, opacity: p === leaderGlow ? 0 : 0.4 },
          { strokeDashoffset: 0, opacity: p === leaderGlow ? 0.28 : 1 },
        ],
        { duration: drawMs, easing: OUT }
      );
    }
    S.anim(
      seamDot,
      [
        { transform: "scale(0.4)", opacity: 0 },
        { transform: "scale(1.35)", opacity: 1, offset: 0.55 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: drawMs + 120, easing: BACK }
    );
    S.anim(
      targetRing,
      [
        { transform: `translate(0px,0px) scale(${isMacroLeft ? 1.9 : 1.9})`, opacity: 0 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: drawMs + 90, easing: OUT }
    );
    seamDot.style.transformOrigin = `${sx.toFixed(1)}px ${seamY.toFixed(1)}px`;
    targetRing.style.transformOrigin = `${x2.toFixed(1)}px ${y2.toFixed(1)}px`;
  };

  return {
    step(i) {
      const w = S.words[i];
      if (!w) return;
      const lineObj = S.lines[w.line];
      if (!lineObj) return;

      const freshLine = w.line !== curLine || !layer;
      if (freshLine) {
        buildLine(w.line, lineObj);
      }

      const isMacroLeft = macroSide === "left";
      const durMs = Math.max(200, Math.min(620, w.dur * 850));

      // Update Blueprint Matrix cell states
      cells.forEach((cell, k) => {
        if (k < w.k) {
          // Already sung: filled solidly
          cell.el.style.backgroundColor = "color-mix(in srgb, var(--fg) 16%, transparent)";
          cell.el.style.borderColor = "color-mix(in srgb, var(--fg) 42%, transparent)";
          cell.el.style.transform = "scale(1)";
          cell.label.style.color = "var(--fg)";
          cell.label.style.webkitTextStroke = "0px transparent";
          cell.label.style.transform = "scale(0.96)";
          cell.idxLabel.style.color = "color-mix(in srgb, var(--fg) 58%, transparent)";
        } else if (k === w.k) {
          // Active cell: high-contrast --b / --on highlight
          cell.el.style.backgroundColor = "var(--b)";
          cell.el.style.borderColor = "var(--b)";
          cell.el.style.transform = "scale(1.03)";
          cell.label.style.color = "var(--on)";
          cell.label.style.webkitTextStroke = "0px transparent";
          cell.label.style.transform = "scale(1.06)";
          cell.idxLabel.style.color = "color-mix(in srgb, var(--on) 72%, transparent)";
        } else {
          // Future cell: crisp typographic outline
          cell.el.style.backgroundColor = "transparent";
          cell.el.style.borderColor = "color-mix(in srgb, var(--c) 40%, transparent)";
          cell.el.style.transform = "scale(1)";
          cell.label.style.color = "transparent";
          cell.label.style.webkitTextStroke = "1px color-mix(in srgb, var(--fg) 52%, transparent)";
          cell.label.style.transform = "scale(1)";
          cell.idxLabel.style.color = "color-mix(in srgb, var(--c) 60%, transparent)";
        }
      });

      // Update Macro Poster counter & architectural numeral
      if (macroCounter) {
        macroCounter.textContent = `${pad2(w.k + 1)} / ${pad2(w.n)}`;
      }
      if (macroNumeral && !freshLine) {
        S.anim(
          macroNumeral,
          [
            { opacity: 0.4, transform: "translate3d(0, 6px, 0)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)" },
          ],
          { duration: 280, easing: OUT }
        );
      }

      // Kinetic Bauhaus rules slam across poster
      const ruleY = 30 + Math.round(rnd(w.i * 13 + 7) * 40);
      const ruleX = isMacroLeft ? 20 + Math.round(rnd(w.i * 19 + 3) * 62) : 18 + Math.round(rnd(w.i * 19 + 3) * 62);
      if (macroRuleH) {
        macroRuleH.style.top = `${ruleY}%`;
        S.anim(
          macroRuleH,
          [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
          { duration: Math.min(420, durMs), easing: OUT }
        );
      }
      if (macroRuleV) {
        macroRuleV.style.left = `${ruleX}%`;
        S.anim(
          macroRuleV,
          [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
          { duration: Math.min(460, durMs + 60), easing: INOUT }
        );
      }

      // Exit previous hero word on Macro Poster (explicit transform in both keyframes, no transition fight)
      if (macroHero) {
        const prev = macroHero;
        prev.style.transition = "none";
        const fromT = prev.style.transform || `translate(-50%,-50%) translate3d(${macroIndex.centerX * S.u}px,0px,0) scale(1)`;
        const exitDir = isMacroLeft ? -1 : 1;
        S.leave(
          prev,
          [
            { opacity: 1, transform: fromT },
            { opacity: 0, transform: `translate(-50%,-50%) translate3d(${(macroIndex.centerX + exitDir * 0.9) * S.u}px,${-0.25 * S.u}px,0) scale(0.92)` },
          ],
          Math.min(260, Math.max(150, durMs * 0.48))
        );
      }

      // Build new massive KV Archivo hero word anchored strictly inside macroSafeW
      const isLong = w.text.length >= 8;
      const isEnd = w.k === w.n - 1 && w.n > 1;
      const stretchVal = isLong ? "72%" : isEnd ? "120%" : w.i % 2 === 0 ? "112%" : "82%";
      const e = S.word(w, {
        size: isLong ? 2.15 : 2.65,
        wt: 900,
        up: true,
        icon: true,
        max: macroIndex.safeW * 0.88,
        family: "KV Archivo",
        stretch: stretchVal,
      });
      e.style.zIndex = "4";
      e.style.color = macroFlood ? "var(--on)" : isEnd ? "var(--b)" : "var(--a)";
      e.style.letterSpacing = isLong ? "-0.04em" : "-0.025em";
      e.style.textShadow = macroFlood
        ? `0 ${S.u * 0.04}px 0 color-mix(in srgb, var(--on) 14%, transparent)`
        : `${S.u * 0.05}px ${S.u * 0.05}px 0 color-mix(in srgb, var(--bg) 90%, transparent)`;

      const jitterY = (rnd(w.i * 23 + 11) - 0.5) * 0.48;
      const targetUX = macroIndex.centerX;
      const targetUY = jitterY;
      layer.append(e);

      const enterFromX = targetUX + (isMacroLeft ? 1.35 : -1.35);
      S.enter(
        e,
        { x: enterFromX, y: targetUY + 0.12, sx: 0.86, sy: 1.18, o: 0, k: isMacroLeft ? -6 : 6 },
        { x: targetUX, y: targetUY, sx: 1, sy: 1, o: 1, k: 0 },
        Math.min(440, durMs),
        BACK
      );

      // Subtle font-stretch snap on KV Archivo
      S.anim(
        e.t,
        [
          { fontStretch: isLong ? "62%" : "125%" },
          { fontStretch: stretchVal },
        ],
        { duration: Math.min(460, durMs + 80), easing: BACK }
      );

      macroHero = e;

      // Cross-seam SVG leader-line from active Blueprint cell -> Macro Poster hero word
      const halfWordPx = Math.min(macroIndex.pxW * 0.4, (e.wide || 1.2) * S.u * 0.52);
      const targetEdgePxX = isMacroLeft
        ? Math.min(S.seamPx - S.u * 0.28, unitToPxX(targetUX) + halfWordPx + S.u * 0.16)
        : Math.max(S.seamPx + S.u * 0.28, unitToPxX(targetUX) - halfWordPx - S.u * 0.16);
      const targetEdgePxY = unitToPxY(targetUY);
      macroWordAnchor = { x: targetEdgePxX, y: targetEdgePxY };

      updateLeader(cells[w.k], targetEdgePxX, targetEdgePxY, durMs);

      // Trigger seam canvas pulse using shared scene clock
      pulseStartSec = S.now ?? 0;
    },
  };
};
