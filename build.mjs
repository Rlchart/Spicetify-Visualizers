import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, "src");
const distDir = path.join(__dirname, "dist");
const outFile = path.join(distDir, "ma-animated-lyrics.js");

function readUtf8(relPath) {
  return fs.readFileSync(path.join(srcDir, relPath), "utf8");
}

function stripModuleSyntax(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*$/gm, "")
    .replace(/^(\s*)export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, "$1");
}

function buildCss() {
  let css = readUtf8("verse.css");
  const fonts = [
    ["./fonts/outfit.woff2", "fonts/outfit.woff2"],
    ["./fonts/outfit-ext.woff2", "fonts/outfit-ext.woff2"],
    ["./fonts/archivo.woff2", "fonts/archivo.woff2"],
    ["./fonts/bodoni.woff2", "fonts/bodoni.woff2"],
  ];
  for (const [cssUrl, relFile] of fonts) {
    const buf = fs.readFileSync(path.join(srcDir, relFile));
    const dataUri = `data:font/woff2;base64,${buf.toString("base64")}`;
    css = css.replaceAll(`url('${cssUrl}')`, `url('${dataUri}')`);
    css = css.replaceAll(`url("${cssUrl}")`, `url('${dataUri}')`);
  }
  return css;
}

const css = buildCss();
const mdiIcons = stripModuleSyntax(readUtf8("mdi-icons.js"));
const verseStyles = stripModuleSyntax(readUtf8("verse-styles.js"));
const dualScreen = stripModuleSyntax(readUtf8("dual-screen.js"));
const dualRicochetSrc = stripModuleSyntax(readUtf8("dual-effects/ricochet.js"));
const dualHorizonSrc = stripModuleSyntax(readUtf8("dual-effects/horizon.js"));
const dualDialogueSrc = stripModuleSyntax(readUtf8("dual-effects/dialogue.js"));
const dualVortexSrc = stripModuleSyntax(readUtf8("dual-effects/vortex.js"));
const dualStudioSrc = stripModuleSyntax(readUtf8("dual-effects/studio.js"));
const dualEffectsIndex = stripModuleSyntax(readUtf8("dual-effects/index.js"));
const kCore = stripModuleSyntax(readUtf8("kinetic-ui/core.js"));
const kArch = stripModuleSyntax(readUtf8("kinetic-ui/archetypes.js"));
const kIndex = stripModuleSyntax(readUtf8("kinetic-ui/index.js"));
const spotifyAdapter = stripModuleSyntax(readUtf8("spotify-adapter.js"));
const verse = stripModuleSyntax(readUtf8("verse.js"));
const index = stripModuleSyntax(readUtf8("index.js"));

const bundle = `// NAME: MA Animated Lyrics
// AUTHOR: klim-hh (Spicetify Port)
// DESCRIPTION: Vollbild-Lyrics Wort fÃ¼r Wort animiert (37 Stile inkl. 5Ã— Dual-Screen + Kinetic UI + Auto, Cover-Farben, Spotify & LRCLIB)
// SOURCE: https://github.com/klim-hh/ma-animated-lyrics

/// <reference path="../globals.d.ts" />
(function MAAnimatedLyrics() {
  "use strict";

  const CSS_TEXT = ${JSON.stringify(css)};

  const { MDI_PATHS, svgForMdi, applyMdiIcon } = (() => {
${mdiIcons}
    return { MDI_PATHS, svgForMdi, applyMdiIcon };
  })();

  const { STYLES } = (() => {
${verseStyles}
    return { STYLES };
  })();

  const { computeSeamPx, DualCompanionWindow } = (() => {
${dualScreen}
    return { computeSeamPx, DualCompanionWindow };
  })();

  const dualRicochet = (() => {
${dualRicochetSrc}
    return dualRicochet;
  })();

  const dualHorizon = (() => {
${dualHorizonSrc}
    return dualHorizon;
  })();

  const dualDialogue = (() => {
${dualDialogueSrc}
    return dualDialogue;
  })();

  const dualVortex = (() => {
${dualVortexSrc}
    return dualVortex;
  })();

  const dualStudio = (() => {
${dualStudioSrc}
    return dualStudio;
  })();

  const { DUAL_STYLES } = (() => {
${dualEffectsIndex}
    return { DUAL_STYLES };
  })();

  const { KINETIC_STYLES } = (() => {
${kCore}
${kArch}
${kIndex}
    return { KINETIC_STYLES };
  })();

  const { waitForSpicetify, player, isPlaying, togglePlayback, songOf, getTrackLyrics, getCoverPalette } = (() => {
${spotifyAdapter}
    return { waitForSpicetify, player, isPlaying, togglePlayback, songOf, getTrackLyrics, getCoverPalette };
  })();

  const { parseLyrics, isVerseOpen, openVerse, closeVerse, toggleVerse, onVerseStateChange } = (() => {
${verse}
    return { parseLyrics, isVerseOpen, openVerse, closeVerse, toggleVerse, onVerseStateChange };
  })();

  const { initExtension } = (() => {
${index}
    return { initExtension };
  })();

  initExtension(CSS_TEXT).catch((err) => {
    console.error("[MA Animated Lyrics] Initialisierung fehlgeschlagen:", err);
  });
})();
`;

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outFile, bundle, "utf8");
const stats = fs.statSync(outFile);
console.log(`Built ${outFile} (${(stats.size / 1024).toFixed(1)} KB)`);
