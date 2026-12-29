// Spicetify extension entry point: injects CSS and adds Playbar + Topbar toggle buttons.
import { waitForSpicetify } from "./spotify-adapter.js";
import { toggleVerse, isVerseOpen, onVerseStateChange } from "./verse.js";

const STYLE_ID = "kleim-verse-css";
const BUTTON_LABEL = "Animierte Lyrics (Alt+Shift+L)";
const BUTTON_SVG_16 = `<svg role="img" height="16" width="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h12v2H3zM3 10h12v2H3zM3 15h7v2H3zM17 4h4v3h-2v10h-1a3 3 0 1 1-1-2.2z"/></svg>`;

function injectStyles(cssText) {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = cssText;
  document.head.appendChild(style);
}

function keepPlaybarButtonAttached(playbarBtn) {
  const ensure = () => {
    const rightBar = document.querySelector(".main-nowPlayingBar-right > div");
    if (rightBar && !playbarBtn.element.isConnected) {
      rightBar.prepend(playbarBtn.element);
    }
  };
  const root = document.querySelector(".Root__now-playing-bar") || document.body;
  const observer = new MutationObserver(ensure);
  observer.observe(root, { childList: true, subtree: true });
  setInterval(ensure, 2000);
}

export async function initExtension(cssText) {
  const Spicetify = await waitForSpicetify();
  injectStyles(cssText);

  const playbarBtn = new Spicetify.Playbar.Button(
    BUTTON_LABEL,
    BUTTON_SVG_16,
    toggleVerse,
    false,
    isVerseOpen(),
    true,
  );
  keepPlaybarButtonAttached(playbarBtn);

  const topbarBtn = new Spicetify.Topbar.Button(
    BUTTON_LABEL,
    BUTTON_SVG_16,
    toggleVerse,
  );

  onVerseStateChange((open) => {
    playbarBtn.active = open;
    topbarBtn.element.classList.toggle("kv-topbar-active", open);
  });

  window.addEventListener("keydown", (e) => {
    if (!e.altKey || !e.shiftKey || e.key.toLowerCase() !== "l") return;
    const tag = e.target?.tagName || "";
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || e.target?.isContentEditable) return;
    e.preventDefault();
    toggleVerse();
  });
}
