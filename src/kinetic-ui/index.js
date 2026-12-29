// Kinetic UI – Shared-window GUI archetypes + spatial 3D print cards, filmed by a spring 2.5D camera.
// Style registry entry: { id: "kinetic-ui", make: kineticUi }.

const K_BOX_POP = "cubic-bezier(0.22, 1, 0.36, 1)";

const K_BOX_ENTER_KF = [
  { transform: "translate3d(0, 14px, 0) scale(.965)" },
  { transform: "translate3d(0, 0, 0) scale(1)" },
];

const K_ROW_ENTER_KF = [
  { transform: "translate3d(0, 16px, 0) scale(.98)", opacity: 0 },
  { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
];

const K_CHAR_ANIMS = {
  drop: {
    kf: [
      { opacity: 0, transform: "translate3d(0, -1.25em, 0) scale(.78, 1.38)" },
      { opacity: 1, transform: "translate3d(0, 0.08em, 0) scale(1.08, .92)", offset: 0.64 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1)" },
    ],
    dur: 300,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
  zoomIn: {
    kf: [
      { opacity: 0, transform: "translate3d(0, 0, 0) rotate(-4deg) scale(1.42)" },
      { opacity: 1, transform: "translate3d(0, 0, 0) rotate(1deg) scale(.96)", offset: 0.68 },
      { opacity: 1, transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)" },
    ],
    dur: 290,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  rise: {
    kf: [
      { opacity: 0, transform: "translate3d(0, 1.15em, 0) scale(.84, 1.28)" },
      { opacity: 1, transform: "translate3d(0, -0.06em, 0) scale(1.05, .95)", offset: 0.66 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1)" },
    ],
    dur: 290,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  flip: {
    kf: [
      { opacity: 0, transform: "translate3d(0, 0.42em, 0) scale(.9, .22) skewX(11deg)" },
      { opacity: 1, transform: "translate3d(0, -0.04em, 0) scale(1.03, 1.04) skewX(-2deg)", offset: 0.7 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1) skewX(0deg)" },
    ],
    dur: 300,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  swing: {
    kf: [
      { opacity: 0, transform: "translate3d(0.62em, 0, 0) scale(.32, .92) skewY(-8deg)" },
      { opacity: 1, transform: "translate3d(-0.04em, 0, 0) scale(1.05, 1.01) skewY(1.5deg)", offset: 0.7 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1) skewY(0deg)" },
    ],
    dur: 300,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
  skewSlide: {
    kf: [
      { opacity: 0, transform: "translate3d(1.15em, 0, 0) skewX(-22deg) scale(1.18, .86)" },
      { opacity: 1, transform: "translate3d(-0.05em, 0, 0) skewX(7deg) scale(.97, 1.03)", offset: 0.68 },
      { opacity: 1, transform: "translate3d(0, 0, 0) skewX(0deg) scale(1, 1)" },
    ],
    dur: 290,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  spiral: {
    kf: [
      { opacity: 0, transform: "translate3d(-0.42em, -0.78em, 0) rotateZ(-42deg) scale(1.38)" },
      { opacity: 1, transform: "translate3d(0.03em, 0.04em, 0) rotateZ(5deg) scale(.96)", offset: 0.72 },
      { opacity: 1, transform: "translate3d(0, 0, 0) rotateZ(0deg) scale(1)" },
    ],
    dur: 330,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
  pop: {
    kf: [
      { opacity: 0, transform: "translate3d(0, 0.18em, 0) scale(.45, .45)" },
      { opacity: 1, transform: "translate3d(0, -0.04em, 0) scale(1.14, .92)", offset: 0.6 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1)" },
    ],
    dur: 280,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
  glide: {
    kf: [
      { opacity: 0, transform: "translate3d(-1.05em, -0.48em, 0) rotateZ(12deg) scale(1.28, .84)" },
      { opacity: 1, transform: "translate3d(0.04em, 0.03em, 0) rotateZ(-2.5deg) scale(.97, 1.03)", offset: 0.7 },
      { opacity: 1, transform: "translate3d(0, 0, 0) rotateZ(0deg) scale(1, 1)" },
    ],
    dur: 300,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  curtain: {
    kf: [
      { opacity: 0, transform: "translate3d(0, 0.42em, 0) scale(1, .22)" },
      { opacity: 1, transform: "translate3d(0, -0.03em, 0) scale(1, 1.03)", offset: 0.72 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1)" },
    ],
    dur: 280,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  slit: {
    kf: [
      { opacity: 0, transform: "scale(.22, .92)" },
      { opacity: 1, transform: "scale(1.04, .98)", offset: 0.72 },
      { opacity: 1, transform: "scale(1, 1)" },
    ],
    dur: 270,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  anvil: {
    kf: [
      { opacity: 0, transform: "translate3d(0, -0.72em, 0) scale(1.36, .55)" },
      { opacity: 1, transform: "translate3d(0, 0.04em, 0) scale(.94, 1.09)", offset: 0.64 },
      { opacity: 1, transform: "translate3d(0, 0, 0) scale(1, 1)" },
    ],
    dur: 300,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
  whipLeft: {
    kf: [
      { opacity: 0, transform: "translate3d(-1.2em, 0, 0) skewX(22deg) scale(1.18, .86)" },
      { opacity: 1, transform: "translate3d(0.05em, 0, 0) skewX(-7deg) scale(.97, 1.03)", offset: 0.68 },
      { opacity: 1, transform: "translate3d(0, 0, 0) skewX(0deg) scale(1, 1)" },
    ],
    dur: 290,
    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  hinge: {
    kf: [
      { opacity: 0, transform: "translate3d(0, -0.5em, 0) rotate(12deg) scale(.88, .35)" },
      { opacity: 1, transform: "translate3d(0, 0.03em, 0) rotate(-2deg) scale(1.03, 1.03)", offset: 0.68 },
      { opacity: 1, transform: "translate3d(0, 0, 0) rotate(0deg) scale(1, 1)" },
    ],
    dur: 300,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
  },
};

function kFmtTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/** Walks offsetParent to get exact local coordinates inside a shared section window (zero getBoundingClientRect). */
function kOffsetIn(el, root) {
  let x = 0;
  let y = 0;
  let cur = el;
  let guard = 0;
  while (cur && cur !== root && guard++ < 16) {
    x += cur.offsetLeft || 0;
    y += cur.offsetTop || 0;
    cur = cur.offsetParent;
  }
  return { x, y };
}

export const kineticUi = (S) => {
  kEnsureStyles(S.doc);
  S.app.host?.classList.add("kv-k-host");
  S.root.classList.add("kv-k-root");

  const songId = String(S.song?.id || S.song?.uri || S.song?.title || "x");
  const lines = S.lines;
  const { sections, lineSection, repeatCount } = kBuildSections(lines, songId);
  const u = K_UNIT;
  const K_WIN_ANCHOR_Y = 220;

  const vp = S.el("div", "kv-k-vp", S.root);
  const world = S.el("div", "kv-k-world", vp);
  world.style.transformOrigin = "0 0";
  world.style.transformStyle = "preserve-3d";
  world.style.transition = "none";
  const stride = S.app.companion && !S.style?.dual ? 2 : 1;

  /** @type {Map<number, any>} */
  const nodes = new Map();
  /** @type {Map<number, any>} */
  const secFrames = new Map();
  /** @type {number[]} */
  let buildQueue = [];
  let buildCooldown = 0;
  let curLine = -1;
  let curSec = -1;
  let basePose = null;
  let lastSongT = -1;
  let lastPanX = 0;
  let secMoveUntil = 0;
  let flowPhase = 0;
  let curEnergy = 0.35;
  const cam = new KCamera();
  let worldAnim = null;
  let animStartMs = 0;
  let animMaxSec = 0;
  let lastW = S.W;
  let lastH = S.H;
  let dead = false;

  const calcLineEnergy = (L) => {
    const ln = lines[L];
    if (!ln) return 0.35;
    const wc = Math.max(1, ln.words?.length || 1);
    const dur = Math.max(0.45, (ln.end || ln.t + 1.8) - ln.t);
    const wps = wc / dur;
    const countScore = Math.min(1, Math.max(0, (wc - 3) / 9));
    const paceScore = Math.min(1, Math.max(0, (wps - 1.8) / 3.6));
    let e = countScore * 0.45 + paceScore * 0.55 + (repeatCount[L] > 1 ? 0.16 : 0);
    const nextLn = lines[L + 1];
    if (nextLn && lineSection[L + 1] === lineSection[L]) {
      const nwc = Math.max(1, nextLn.words?.length || 1);
      const ndur = Math.max(0.45, (nextLn.end || nextLn.t + 1.8) - nextLn.t);
      const nextPace = Math.min(1, Math.max(0, nwc / ndur - 1.8) / 3.6);
      e = e * 0.8 + nextPace * 0.2;
    }
    return Math.min(1, Math.max(0.12, e));
  };

  const getArch = (sec) => K_ARCHETYPES[sec.archetype] || K_ARCHETYPES.google;
  const getCamKey = (sec, hard, secChanged) => {
    if (!secChanged) return "line";
    const tr = sec.transition || "glide";
    if (hard && tr === "snapCut") return "punch";
    return K_CAM_TRANSITIONS[tr] ? tr : "glide";
  };

  const ensureSectionFrame = (sIdx) => {
    if (secFrames.has(sIdx)) return secFrames.get(sIdx);
    const sec = sections[sIdx];
    const arch = getArch(sec);
    if (arch.mode !== "window") return null;

    const frame = arch.buildWindow(S, sec, lines);
    frame.sec = sec;
    frame.arch = arch;
    frame.entered = false;
    frame.fadingOut = false;
    frame.win.style.position = "relative";
    if (frame.list) frame.list.style.position = "relative";
    if (sIdx !== curSec && curSec >= 0) {
      frame.el.classList.add("kv-k-sec-wait");
    }
    frame.P = {
      x: Math.round(sec.origin.x * u),
      y: Math.round(sec.origin.y * u),
      z: Math.round(sec.origin.z * u),
    };
    frame.rot = {
      rx: sec.rot.rx,
      ry: sec.rot.ry,
      rz: sec.rot.rz,
    };
    frame.el.style.transform = `translate3d(${frame.P.x}px,${frame.P.y}px,${frame.P.z}px) rotateY(${frame.rot.ry}deg) rotateX(${frame.rot.rx}deg) rotateZ(${frame.rot.rz}deg) translate(-50%, -${K_WIN_ANCHOR_Y}px)`;
    world.append(frame.el);
    secFrames.set(sIdx, frame);
    return frame;
  };

  /** Single batched DOM read per visible line; cached so reveal() never triggers reflows. */
  const measure = (rec) => {
    const elW = rec.el.offsetWidth || rec.box.offsetWidth || 1;
    const elH = rec.el.offsetHeight || rec.box.offsetHeight || 1;
    const boxW = rec.box.offsetWidth || elW;
    const boxH = rec.box.offsetHeight || elH;
    const boxLeft = rec.box.offsetLeft || 0;
    const boxTop = rec.box.offsetTop || 0;
    const rowW = rec.textRow.offsetWidth || 1;
    const rowH = rec.textRow.offsetHeight || 1;
    const scrollW = rec.textRow.scrollWidth || 0;
    const scrollH = rec.textRow.scrollHeight || 0;
    const padX = rec.px * 0.14;
    const padY = rec.px * 0.08;
    const wordRects = rec.words.map((wEl) => {
      if (!wEl || wEl.slap) return { selTf: "", normX: 0 };
      const wl = wEl.offsetLeft;
      const wt = wEl.offsetTop;
      const ww = wEl.offsetWidth;
      const wh = wEl.offsetHeight;
      const x = Math.max(0, wl - padX);
      const y = Math.max(0, wt - padY);
      const w = Math.max(2, ww + padX * 2);
      const h = Math.max(2, wh + padY * 2);
      return {
        selTf: `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${(w / 100).toFixed(4)},${(h / 100).toFixed(4)})`,
        normX: (wl + ww * 0.5) / rowW - 0.5,
      };
    });
    rec.metrics = {
      elW,
      elH,
      boxW,
      boxH,
      boxLeft,
      boxTop,
      rowW,
      rowH,
      scrollW,
      scrollH,
      wordRects,
      W: S.W,
      H: S.H,
    };
  };

  const placeSpatial = (rec, L) => {
    const sec = sections[lineSection[L]];
    const j = L - sec.from;
    const arch = getArch(sec);
    const ctx = rec.ctx;
    const loc = { ...arch.local(j, ctx) };

    const prevRec = L > sec.from ? nodes.get(L - stride) : null;
    if (prevRec && !prevRec.inWindow && prevRec.sec === sec && !prevRec.empty && !rec.empty && prevRec.metrics && rec.metrics) {
      const prevH = prevRec.metrics.boxH;
      const curH = rec.metrics.boxH;
      const minYUnits = prevRec.loc.y + ((prevH + curH) * 0.52) / u + 0.24;
      if (loc.y < minYUnits) loc.y = minYUnits;
    }

    const pl = kRotate3(
      { x: loc.x * u, y: loc.y * u, z: loc.z * u },
      sec.rot.rx,
      sec.rot.ry,
      sec.rot.rz,
    );
    rec.P = {
      x: Math.round(sec.origin.x * u + pl.x),
      y: Math.round(sec.origin.y * u + pl.y),
      z: Math.round(sec.origin.z * u + pl.z),
    };
    rec.rot = {
      rx: sec.rot.rx + (loc.rx || 0),
      ry: sec.rot.ry + (loc.ry || 0),
      rz: sec.rot.rz + (loc.rz || 0),
    };
    rec.sec = sec;
    rec.loc = loc;
    rec.el.style.transform = `translate3d(${rec.P.x}px,${rec.P.y}px,${rec.P.z}px) rotateY(${rec.rot.ry}deg) rotateX(${rec.rot.rx}deg) rotateZ(${rec.rot.rz}deg) translate(-50%,-50%)`;
  };

  const build = (L) => {
    if (nodes.has(L)) return nodes.get(L);
    const sIdx = lineSection[L];
    const sec = sections[sIdx];
    const arch = getArch(sec);
    const line = lines[L];
    const ctx = {
      songId,
      lineIdx: L,
      section: sec,
      repeatCount: repeatCount[L],
      nextText: L + 1 <= sec.to ? lines[L + 1].text : null,
      side: 0,
      timecode: kFmtTime(line.t),
    };

    const rec = arch.build(S, line, ctx);
    rec.ctx = ctx;
    rec.sec = sec;
    rec.L = L;
    rec.revealed = -1;
    rec.hot = -1;
    rec.entered = false;
    rec.px = rec.fontPx || 18;
    rec.sched = null;
    rec.metrics = null;
    rec.inWindow = arch.mode === "window";
    rec.el.classList.add("kv-k-next");
    rec.el.style.pointerEvents = "none";

    if (rec.inWindow) {
      const frame = ensureSectionFrame(sIdx);
      rec.secFrame = frame;
      frame.list.append(rec.el);
      if (rec.replyEl) frame.list.append(rec.replyEl);
      if (L > curLine && curLine >= 0 && !rec.empty && sec.archetype !== "chatgpt") {
        rec.el.style.cssText = "position:absolute;left:0;right:0;visibility:hidden;pointer-events:none;";
        measure(rec);
        rec.el.style.cssText = "display:none;visibility:hidden;opacity:0;pointer-events:none;";
      } else {
        rec.el.style.display = "none";
        rec.el.style.visibility = "hidden";
        rec.el.style.opacity = "0";
      }
    } else {
      rec.fadingOut = false;
      rec.el.classList.add("kv-k-sp-wait");
      world.append(rec.el);
      measure(rec);
      placeSpatial(rec, L);
    }

    nodes.set(L, rec);
    return rec;
  };

  const fadeOutSectionFrame = (secKey, camMs = 920) => {
    const frame = secFrames.get(secKey);
    if (!frame) return;
    if (S.jump) {
      secFrames.delete(secKey);
      for (let x = frame.sec.from; x <= frame.sec.to; x++) nodes.delete(x);
      frame.el.remove();
      return;
    }
    if (frame.fadingOut) return;
    frame.fadingOut = true;
    const outMs = Math.round(camMs * 0.64);
    frame.el.style.setProperty("--k-fade-out", `${outMs}ms`);
    frame.el.classList.remove("kv-k-sec-wait");
    frame.el.classList.add("kv-k-sec-out");
    S.later(() => {
      if (dead || !frame.fadingOut || curSec === secKey) return;
      secFrames.delete(secKey);
      for (let x = frame.sec.from; x <= frame.sec.to; x++) nodes.delete(x);
      frame.el.remove();
    }, outMs + 90);
  };

  const fadeOutSpatialNode = (x, rec, camMs = 720) => {
    if (S.jump) {
      nodes.delete(x);
      rec.el.remove();
      return;
    }
    if (rec.fadingOut) return;
    rec.fadingOut = true;
    const outMs = Math.round(camMs * 0.62);
    rec.el.style.setProperty("--k-fade-out", `${outMs}ms`);
    rec.el.classList.remove("kv-k-sp-wait", "kv-k-sp-active");
    rec.el.classList.add("kv-k-sp-out");
    S.later(() => {
      if (dead || !rec.fadingOut || curLine === x) return;
      nodes.delete(x);
      rec.el.remove();
    }, outMs + 90);
  };

  const ensureWindow = (L, camMs = 920) => {
    const sIdx = lineSection[L];
    const sec = sections[sIdx];
    const arch = getArch(sec);
    const want = new Set();

    if (arch.mode === "window") {
      const maxPast = arch.maxPast || 6;
      const start = Math.max(sec.from, L - maxPast * stride);
      const end = Math.min(sec.to, L + 2 * stride);
      for (let x = start; x <= end; x += stride) want.add(x);
      if (!want.has(L)) want.add(L);
    } else {
      for (const d of [0, stride, 2 * stride]) {
        const x = L + d;
        if (x >= 0 && x < lines.length) want.add(x);
      }
    }
    if (sIdx + 1 < sections.length) want.add(sections[sIdx + 1].from);

    for (const [x, rec] of [...nodes]) {
      if (want.has(x)) continue;
      if (rec.inWindow) {
        if (lineSection[x] === sIdx) continue;
        if (secFrames.has(lineSection[x])) continue;
        nodes.delete(x);
        rec.el.remove();
        if (rec.replyEl) rec.replyEl.remove();
      } else {
        fadeOutSpatialNode(x, rec, camMs);
      }
    }

    const curFrame = secFrames.get(sIdx);
    if (curFrame) {
      curFrame.fadingOut = false;
      curFrame.el.style.setProperty("--k-fade-in", `${Math.round(camMs * 0.68)}ms`);
      const wasWaiting = curFrame.el.classList.contains("kv-k-sec-wait");
      if (wasWaiting && !S.jump) void curFrame.el.offsetWidth;
      curFrame.el.classList.remove("kv-k-sec-wait", "kv-k-sec-out");
    }

    for (const [secKey] of [...secFrames]) {
      if (secKey === sIdx || secKey === sIdx + 1) continue;
      fadeOutSectionFrame(secKey, camMs);
    }

    const ordered = [...want].sort((a, b) => a - b);
    const defer = [];
    for (const x of ordered) {
      if (nodes.has(x)) continue;
      if (x <= L) {
        const r = build(x);
        if (x < L) flush(r);
      } else {
        defer.push(x);
      }
    }

    const queued = new Set();
    buildQueue = buildQueue.filter((x) => {
      if (want.has(x) && !nodes.has(x)) {
        queued.add(x);
        return true;
      }
      return false;
    });
    for (const x of defer) {
      if (!queued.has(x)) {
        buildQueue.push(x);
        queued.add(x);
      }
    }
    buildCooldown = S.jump ? 0 : 2;
  };

  const syncCamNow = () => {
    if (worldAnim && animStartMs > 0) {
      cam.advance(Math.min(animMaxSec, (performance.now() - animStartMs) / 1000));
    }
  };

  const setWorldPose = (pose, mode, instant, energy = curEnergy, imp = null) => {
    if (instant) {
      if (worldAnim) {
        worldAnim.cancel();
        worldAnim = null;
      }
      animStartMs = 0;
      animMaxSec = 0;
      cam.snap(pose);
      world.style.transform = kPoseTransform(S.W, S.H, cam.pose(0, 0));
      return;
    }
    syncCamNow();
    cam.setTarget(pose, mode, energy);
    if (imp) cam.impulse(imp);
    const isSec = mode !== "flow";
    const baked = cam.bake(S.W, S.H, {
      minSec: isSec ? 1.8 : 1.5,
      maxSec: isSec ? 2.6 : 2.2,
      fps: 20,
      driftAmt: 0.45 + energy * 0.55,
      pushZoomRate: 0.018 + energy * 0.028,
    });
    const prevAnim = worldAnim;
    worldAnim = world.animate(baked.keyframes, {
      duration: baked.durationMs,
      easing: "linear",
      fill: "forwards",
    });
    if (prevAnim) prevAnim.cancel();
    animStartMs = performance.now();
    animMaxSec = baked.durationMs / 1000;
  };

  const animateChars = (wEl, animType, instant) => {
    if (!wEl) return;
    if (wEl.slap) {
      wEl.style.visibility = "visible";
      wEl.style.opacity = "1";
      const rot = wEl.slapRot || -4;
      if (!instant && !S.jump) {
        wEl._anim = true;
        S.anim(
          wEl,
          [
            { opacity: 0, transform: `translate3d(0, -0.4em, 0) rotate(${rot * 1.45}deg) scale(1.48)` },
            { opacity: 1, transform: `translate3d(0, 0.03em, 0) rotate(${rot * 0.9}deg) scale(.97)`, offset: 0.64 },
            { opacity: 1, transform: `translate3d(0, 0, 0) rotate(${rot}deg) scale(1)` },
          ],
          { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
        );
      }
      return;
    }

    if (wEl.g) {
      if (instant || S.jump) {
        if (wEl._anim) wEl.g.getAnimations?.().forEach((a) => a.cancel());
        wEl.g.style.opacity = "1";
        wEl.g.style.transform = "";
      } else {
        const preset = K_CHAR_ANIMS[animType] || K_CHAR_ANIMS.rise;
        wEl._anim = true;
        wEl.g.style.opacity = "1";
        S.anim(wEl.g, preset.kf, {
          duration: preset.dur,
          easing: preset.easing,
          fill: "backwards",
        });
      }
    }
  };

  const resetLine = (rec) => {
    rec.revealed = -1;
    rec.hot = -1;
    rec.sel.style.opacity = "0";
    for (const wEl of rec.words) {
      if (!wEl) continue;
      wEl.classList.remove("on", "kv-k-hot");
      if (wEl.slap) {
        if (wEl._anim) wEl.getAnimations?.().forEach((a) => a.cancel());
        wEl.style.opacity = "0";
        wEl.style.visibility = "hidden";
      } else if (wEl.chars) {
        for (let i = 0; i < wEl.chars.length; i++) {
          const ch = wEl.chars[i];
          if (wEl._anim) ch.getAnimations?.().forEach((a) => a.cancel());
          ch.style.opacity = "0";
          ch.style.transform = "";
        }
      } else if (wEl.g) {
        if (wEl._anim) wEl.g.getAnimations?.().forEach((a) => a.cancel());
        wEl.g.style.opacity = "0";
        wEl.g.style.transform = "";
      }
      wEl._anim = false;
    }
  };

  const focus = (L, hard, secChanged = false, camKey = "glide") => {
    const rec = nodes.get(L);
    if (!rec) return;

    const sec = rec.sec;
    const arch = getArch(sec);
    const camMs = K_CAM_DUR[camKey] || K_CAM_DUR.glide;
    const lineInSec = L - sec.from;
    const isRepeatLine = repeatCount[L] > 1;
    curEnergy = secChanged ? calcLineEnergy(L) : curEnergy * 0.35 + calcLineEnergy(L) * 0.65;
    flowPhase += secChanged ? 1.15 : (0.85 + curEnergy * 0.9);
    const tr = sec.transition || "glide";
    const trZoom = tr === "diveZoom" ? 0.07 : tr === "pullBack" ? -0.06 : 0;
    const zoomMul = 0.96 + trZoom + Math.min(0.18, lineInSec * 0.038) + (isRepeatLine ? 0.07 : 0);
    let pose;

    if (rec.inWindow && rec.secFrame) {
      const frame = rec.secFrame;
      frame.fadingOut = false;
      frame.el.style.setProperty("--k-fade-in", `${Math.round(camMs * 0.68)}ms`);
      const wasWaiting = frame.el.classList.contains("kv-k-sec-wait");
      if (wasWaiting && !S.jump) void frame.el.offsetWidth;
      frame.el.classList.remove("kv-k-sec-wait", "kv-k-sec-out");
      arch.syncWindow(frame, L, nodes, lines, S);

      if (!frame.entered) {
        frame.entered = true;
        if (!S.jump) {
          S.anim(frame.win, K_BOX_ENTER_KF, {
            duration: 460,
            easing: K_BOX_POP,
            fill: "backwards",
          });
        }
      }

      if (!rec.entered && !rec.empty) {
        rec.entered = true;
        if (!S.jump) {
          S.anim(rec.box, K_ROW_ENTER_KF, {
            duration: 360,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "backwards",
          });
        }
      }

      if (!rec.metrics || rec.metrics.W !== S.W || rec.metrics.H !== S.H || rec.metrics.boxW <= 1) {
        measure(rec);
      }

      frame.winW = frame.winW || frame.win.offsetWidth || 960;
      const winW = frame.winW;
      const rowPos = kOffsetIn(rec.box, frame.win);
      const rowCx = rowPos.x + (rec.metrics.boxW || 0) * 0.5;
      const rowCy = rowPos.y + (rec.metrics.boxH || 0) * 0.5;

      const dx = (rowCx - winW * 0.5) * 0.56 + (arch.xBias || 0) * winW * 0.16;
      const dy = (rowCy - K_WIN_ANCHOR_Y) * (sec.archetype === "chatgpt" ? 0.65 : 0.82);
      const off = kRotate3({ x: dx, y: dy, z: 0 }, frame.rot.rx, frame.rot.ry, frame.rot.rz);
      const P = { x: frame.P.x + off.x, y: frame.P.y + off.y, z: frame.P.z + off.z };

      const archRxBias = sec.archetype === "chatgpt" ? 3.0 : 0;
      const archRyBias = sec.archetype === "vscode" ? -3.5 : 0;
      const waveX = Math.cos(flowPhase * 0.72) * (2.0 + curEnergy * 5.2) - (dy / 460) * 3.4 + archRxBias * 0.6;
      const waveY = Math.sin(flowPhase * 0.85) * (2.8 + curEnergy * 7.2) + archRyBias * 0.6;
      const waveZ = Math.sin(flowPhase) * (1.8 + curEnergy * 5.6);

      const visH = 460;
      const rawScale = Math.min((S.W * 0.88) / winW, (S.H * 0.84) / visH);
      const s = Math.max(0.45, Math.min(1.46, rawScale * zoomMul));

      pose = {
        x: P.x,
        y: P.y,
        z: P.z,
        rx: frame.rot.rx + waveX,
        ry: frame.rot.ry + waveY,
        rz: frame.rot.rz + waveZ,
        s,
      };
    } else {
      for (const [x, r] of nodes) {
        if (r.inWindow) continue;
        if (x === L) {
          r.fadingOut = false;
          r.el.style.setProperty("--k-fade-in", `${Math.round(camMs * 0.66)}ms`);
          const wasWaiting = r.el.classList.contains("kv-k-sp-wait");
          if (wasWaiting && !S.jump) void r.el.offsetWidth;
          r.el.classList.remove("kv-k-sp-wait", "kv-k-sp-out", "kv-k-next", "kv-k-past");
          r.el.classList.add("kv-k-active", "kv-k-sp-active");
        } else if (x > L && !r.fadingOut) {
          r.el.classList.remove("kv-k-active", "kv-k-sp-active", "kv-k-sp-out", "kv-k-past");
          r.el.classList.add("kv-k-next", "kv-k-sp-wait");
        }
      }

      if (!rec.metrics || rec.metrics.W !== S.W || rec.metrics.H !== S.H || rec.metrics.boxW <= 1) {
        measure(rec);
        placeSpatial(rec, L);
      }

      if (!rec.entered && !rec.empty) {
        rec.entered = true;
        if (!S.jump) {
          S.anim(rec.box, K_BOX_ENTER_KF, {
            duration: 460,
            easing: K_BOX_POP,
            fill: "backwards",
          });
        }
      }

      const m = rec.metrics;
      const localDx = m.boxLeft + m.boxW * 0.5 - 0.5 * m.elW;
      const localDy = m.boxTop + m.boxH * 0.5 - 0.5 * m.elH;
      const off = kRotate3({ x: localDx, y: localDy, z: 0 }, rec.rot.rx, rec.rot.ry, rec.rot.rz);
      const P = { x: rec.P.x + off.x, y: rec.P.y + off.y, z: rec.P.z + off.z };

      const rawW = Math.max(m.boxW, m.scrollW);
      const rawH = Math.max(m.boxH, m.scrollH);
      const bw = Math.max(rawW, 530);
      const bh = Math.max(rawH, 200);

      const waveX = Math.cos(flowPhase * 0.72) * (2.0 + curEnergy * 5.2);
      const waveY = Math.sin(flowPhase * 0.85) * (2.8 + curEnergy * 7.2);
      const waveZ = Math.sin(flowPhase) * (1.8 + curEnergy * 5.6);
      const rawScale = Math.min((S.W * 0.80) / bw, (S.H * 0.66) / bh);
      const s = Math.max(0.5, Math.min(1.52, rawScale * zoomMul));

      pose = {
        x: P.x,
        y: P.y,
        z: P.z,
        rx: rec.rot.rx + waveX,
        ry: rec.rot.ry + waveY,
        rz: rec.rot.rz + waveZ,
        s,
      };
    }

    basePose = pose;
    lastPanX = -9;

    if (S.jump || curLine < 0) {
      secMoveUntil = 0;
      setWorldPose(pose, "glide", true);
    } else if (secChanged) {
      secMoveUntil = performance.now() + camMs * 0.45;
      setWorldPose(pose, camKey, false, curEnergy);
    } else {
      secMoveUntil = 0;
      setWorldPose(pose, "flow", false, curEnergy, {
        ry: Math.sin(flowPhase) * (2.5 + curEnergy * 6),
        rz: Math.cos(flowPhase) * (1.5 + curEnergy * 4),
      });
    }
  };

  const reveal = (rec, k, instant = false) => {
    if (rec.empty || k < 0 || k >= rec.words.length) return;
    if (k <= rec.revealed) return;
    const animType = rec.sec.letterAnim || "rise";
    for (let m = rec.revealed + 1; m <= k; m++) {
      const we = rec.words[m];
      if (!we) continue;
      we.classList.add("on");
      const wObj = lines[rec.L].words[m];
      const skipStagger = instant || S.jump || m < k;
      animateChars(we, animType, skipStagger, wObj?.dur);
    }
    rec.revealed = k;

    const wEl = rec.words[k];
    if (!wEl) return;
    if (rec.hot >= 0 && rec.hot !== k && rec.words[rec.hot]) {
      rec.words[rec.hot].classList.remove("kv-k-hot");
    }
    wEl.classList.add("kv-k-hot");
    rec.hot = k;

    const wr = rec.metrics?.wordRects?.[k];
    if (wr && wr.selTf) {
      rec.sel.style.transform = wr.selTf;
      rec.sel.style.opacity = "0.28";
    }

    if (!instant && !S.jump && basePose && wr && !wEl.slap && rec.L === curLine && k > 0 && performance.now() >= secMoveUntil) {
      flowPhase += 0.34 + curEnergy * 0.5;
      const rot = rec.inWindow && rec.secFrame ? rec.secFrame.rot : rec.rot;
      const pan = kRotate3(
        {
          x: wr.normX * Math.min(96, rec.metrics.rowW * (0.11 + curEnergy * 0.09)),
          y: Math.sin(flowPhase * 1.1) * (6 + curEnergy * 20),
          z: 0,
        },
        rot.rx,
        rot.ry,
        rot.rz,
      );
      const u = k / Math.max(1, rec.words.length - 1);
      const zoomWave = 1 + u * (0.05 + curEnergy * 0.1) + Math.sin(flowPhase * 1.35) * (0.012 + curEnergy * 0.036);
      const w = lines[rec.L].words[k];
      let imp = null;
      if (wEl.held) {
        imp = { s: 0.08, ry: -wr.normX * 4, rz: Math.sin(flowPhase) * 3 };
      } else if (curEnergy > 0.35 || (w && kIsEmphasis(w, songId))) {
        imp = {
          ry: -wr.normX * (4 + curEnergy * 7),
          rz: Math.sin(flowPhase) * (2.5 + curEnergy * 5),
          s: 0.03 + curEnergy * 0.05,
        };
      }
      setWorldPose(
        {
          x: basePose.x + pan.x,
          y: basePose.y + pan.y,
          z: basePose.z + pan.z,
          rx: basePose.rx + Math.cos(flowPhase * 0.72) * (1.4 + curEnergy * 4.8),
          ry: basePose.ry - wr.normX * (4.0 + curEnergy * 7.8) + Math.sin(flowPhase * 0.85) * curEnergy * 4.2,
          rz: basePose.rz + Math.sin(flowPhase) * (1.8 + curEnergy * 6.2) + wr.normX * (1.0 + curEnergy * 2.0),
          s: Math.min(1.58, basePose.s * zoomWave),
        },
        "flow",
        false,
        curEnergy,
        imp,
      );
    }

    const w = lines[rec.L].words[k];
    if (!instant && !S.jump && wEl.held) {
      const holdMs = Math.min(1300, Math.max(360, (w?.dur || wEl.heldDur || 0.72) * 780));
      wEl._anim = true;
      S.anim(
        wEl.g,
        [
          { transform: "scale(1, 1)" },
          { transform: "scale(1.09, 1.05)", offset: 0.38 },
          { transform: "scale(1.04, 1.02)", offset: 0.78 },
          { transform: "scale(1, 1)" },
        ],
        { duration: holdMs, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
      );
    } else if (!instant && !S.jump && !wEl.paren && !wEl.slap && w && kIsEmphasis(w, songId)) {
      const kickDir = kRand(songId, "kick", w.i) < 0.5 ? -1 : 1;
      wEl._anim = true;
      S.anim(
        wEl.g,
        [
          { transform: "scale(1,1) rotate(0deg)" },
          { transform: `scale(1.1,.92) rotate(${kickDir * 2.4}deg)`, offset: 0.36 },
          { transform: `scale(.97,1.04) rotate(${-kickDir * 0.8}deg)`, offset: 0.72 },
          { transform: "scale(1,1) rotate(0deg)" },
        ],
        { duration: 310, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
      );
    }
  };

  const flush = (rec) => {
    if (!rec || rec.empty) return;
    reveal(rec, rec.words.length - 1, true);
    if (rec.hot >= 0 && rec.words[rec.hot]) rec.words[rec.hot].classList.remove("kv-k-hot");
    rec.sel.style.opacity = "0";
    rec.hot = -1;
  };

  const unFrame = S.onFrame(() => {
    if (dead) return;
    const songT = S.app.songT ?? 0;
    const playing = Math.abs(songT - lastSongT) > 1e-5;
    lastSongT = songT;

    if (S.W !== lastW || S.H !== lastH) {
      lastW = S.W;
      lastH = S.H;
      if (basePose) {
        setWorldPose(basePose, "glide", true);
      }
    }

    if (!playing && !buildQueue.length) return;

    if (playing && curLine >= 0) {
      const rec = nodes.get(curLine);
      if (rec && rec.sched && rec.revealed < rec.words.length - 1) {
        let k = rec.revealed;
        while (k + 1 < rec.words.length && rec.sched[k + 1] <= songT) k++;
        if (k > rec.revealed) reveal(rec, k);
      }
    }

    if (buildQueue.length) {
      if (buildCooldown > 0) {
        buildCooldown--;
      } else {
        const nextL = buildQueue.shift();
        if (nextL !== undefined && !nodes.has(nextL)) {
          build(nextL);
        }
        if (!buildQueue.length && curSec >= 0 && curSec + 1 < sections.length) {
          const nextSec = sections[curSec + 1];
          const nextArch = getArch(nextSec);
          if (nextArch.mode === "window" && !secFrames.has(curSec + 1)) {
            const pf = ensureSectionFrame(curSec + 1);
            if (pf) pf.el.classList.add("kv-k-sec-wait");
          }
        }
      }
    }
  });

  return {
    step(i) {
      if (dead || !lines.length) return;
      const w = S.words[i];
      if (!w) return;
      const L = w.line;
      if (L !== curLine) {
        const prev = nodes.get(curLine);
        const prevSec = curSec;
        const first = curLine < 0;
        curLine = L;
        curSec = lineSection[L];
        const secChanged = !first && curSec !== prevSec;
        const hard = secChanged && sections[curSec].hard;
        const camKey = getCamKey(sections[curSec], hard, secChanged);
        const camMs = K_CAM_DUR[camKey];
        ensureWindow(L, camMs);
        if (prev && !first) flush(prev);
        focus(L, hard, secChanged, camKey);
        const rec = nodes.get(L);
        if (rec && !lines[L].timed) rec.sched = kCharSchedule(lines[L]);
      }
      const rec = nodes.get(L);
      if (!rec) return;
      if (rec.sched) {
        if (S.jump) {
          const t = S.app.songT;
          let k = 0;
          while (k + 1 < rec.words.length && rec.sched[k + 1] <= t) k++;
          if (k < rec.revealed) resetLine(rec);
          reveal(rec, k, true);
        } else if (rec.revealed < 0) {
          reveal(rec, 0);
        }
      } else {
        if (S.jump && w.k < rec.revealed) resetLine(rec);
        reveal(rec, w.k, S.jump);
      }
    },
    destroy() {
      dead = true;
      unFrame();
      if (worldAnim) {
        worldAnim.cancel();
        worldAnim = null;
      }
      S.app.host?.classList.remove("kv-k-host");
      S.root.classList.remove("kv-k-root");
      buildQueue = [];
      nodes.clear();
      secFrames.clear();
      vp.remove();
    },
  };
};

export const KINETIC_STYLES = [{ id: "kinetic-ui", name: "Kinetic UI", make: kineticUi }];
