// Spotify / Spicetify adapter for playback state, synced lyrics, and cover color palette.

const lyricsCache = new Map();
const paletteCache = new Map();

export function waitForSpicetify() {
  return new Promise((resolve) => {
    const check = () => {
      if (
        window.Spicetify?.Player?.origin &&
        window.Spicetify?.CosmosAsync &&
        window.Spicetify?.Playbar?.Button &&
        window.Spicetify?.Topbar?.Button &&
        window.Spicetify?.LocalStorage
      ) {
        resolve(window.Spicetify);
      } else {
        setTimeout(check, 250);
      }
    };
    check();
  });
}

function normalizeImageUrl(url) {
  if (!url) return "";
  if (url.startsWith("spotify:image:")) {
    return `https://i.scdn.co/image/${url.slice("spotify:image:".length)}`;
  }
  return url;
}

function formatLrcTimestamp(ms) {
  const safe = Math.max(0, Number(ms) || 0);
  const mins = Math.floor(safe / 60000);
  const secs = Math.floor((safe % 60000) / 1000);
  const centis = Math.floor((safe % 1000) / 10);
  return `[${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(centis).padStart(2, "0")}]`;
}

function hexToRgb(hex) {
  if (typeof hex !== "string") return null;
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function cleanTrackTitle(title) {
  return (title || "")
    .replace(/\s*[\[(](?:feat(?:uring)?|ft|with|prod|remaster(?:ed)?|radio edit|bonus track|deluxe|version|live)[^)\]]*[\])]/gi, "")
    .replace(/\s+[-–—]\s+(?:feat(?:uring)?|ft|with|remaster(?:ed)?|radio edit|bonus track|single|live|acoustic|\d{4}\s+remaster).*$/i, "")
    .trim() || (title || "");
}

function normalizeText(s) {
  return (s || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function player() {
  const S = window.Spicetify;
  if (!S?.Player) return null;
  const item = S.Player.data?.item || S.Player.origin?._state?.item;
  if (!item) return null;
  if (item.type === "ad" || item.uri?.startsWith("spotify:ad:")) return null;
  const st = S.Player.origin?._state;
  const posMs = st
    ? (st.positionAsOfTimestamp || 0) +
      (st.isPaused || st.isBuffering ? 0 : Math.max(0, Date.now() - (st.timestamp || Date.now())) * (st.speed ?? 1))
    : (S.Player.getProgress() || 0);
  const pos = Math.max(0, posMs / 1000);
  const playing = Boolean(S.Player.isPlaying());
  return { item, playing, pos };
}

export function isPlaying() {
  try {
    return Boolean(window.Spicetify?.Player?.isPlaying());
  } catch {
    return false;
  }
}

export function togglePlayback() {
  try {
    window.Spicetify?.Player?.togglePlay();
  } catch (err) {
    console.error("[MA Animated Lyrics] Wiedergabe konnte nicht umgeschaltet werden", err);
  }
}

export function songOf(item) {
  const meta = item?.metadata || {};
  const artistNames = Object.keys(meta)
    .filter((k) => /^artist_name(?::\d+)?$/.test(k))
    .sort()
    .map((k) => meta[k])
    .filter(Boolean);
  const uniqueArtists = [...new Set(artistNames)];
  const rawImage = meta.image_xlarge_url || meta.image_large_url || meta.image_url || "";
  const durationMs = Number(meta.duration) || window.Spicetify?.Player?.getDuration?.() || 0;
  return {
    id: item?.uri || `${meta.title || ""}-${meta.artist_name || ""}`,
    uri: item?.uri || "",
    title: meta.title || item?.name || "",
    artist: uniqueArtists.join(", ") || meta.artist_name || "",
    primaryArtist: meta.artist_name || uniqueArtists[0] || "",
    album: meta.album_title || "",
    duration: durationMs / 1000,
    cover: normalizeImageUrl(rawImage),
  };
}

async function fetchSpotifyLyrics(song) {
  if (!song.uri?.startsWith("spotify:track:")) return { plain: "", lrc: "" };
  const id = song.uri.split(":")[2];
  if (!id) return { plain: "", lrc: "" };
  const url = `https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false&market=from_token`;
  const body = await window.Spicetify.CosmosAsync.get(url);
  const data = body?.lyrics;
  if (!data || !Array.isArray(data.lines) || !data.lines.length) {
    return { plain: "", lrc: "" };
  }
  const plain = data.lines.map((l) => l.words || "").join("\n").trim();
  if (data.syncType === "LINE_SYNCED" || data.syncType === "SYLLABLE_SYNCED") {
    const out = [];
    for (let i = 0; i < data.lines.length; i++) {
      const l = data.lines[i];
      const next = data.lines[i + 1];
      const ts = formatLrcTimestamp(l.startTimeMs);
      const words = typeof l.words === "string" ? l.words.trim() : "";
      let formatted = words;

      if (
        data.syncType === "SYLLABLE_SYNCED" &&
        Array.isArray(l.syllables) &&
        l.syllables.length &&
        typeof l.words === "string"
      ) {
        let cursor = 0;
        let built = "";
        let ok = true;
        for (const syl of l.syllables) {
          const n = Number(syl?.numChars);
          const sMs = Number(syl?.startTimeMs);
          if (!Number.isFinite(n) || n < 0 || !Number.isFinite(sMs) || cursor + n > l.words.length) {
            ok = false;
            break;
          }
          const chunk = l.words.slice(cursor, cursor + n);
          cursor += n;
          built += `<${formatLrcTimestamp(sMs).slice(1, -1)}>${chunk}`;
        }
        if (ok && cursor === l.words.length) {
          formatted = built.trim();
        }
      }

      out.push(`${ts} ${formatted}`);

      const startMs = Number(l.startTimeMs);
      const endMs = Number(l.endTimeMs);
      if (Number.isFinite(endMs) && Number.isFinite(startMs) && endMs > startMs) {
        const nextStartMs = next ? Number(next.startTimeMs) : Infinity;
        if (!Number.isFinite(nextStartMs) || nextStartMs - endMs > 400) {
          out.push(`${formatLrcTimestamp(endMs)} `);
        }
      }
    }
    return { plain, lrc: out.join("\n") };
  }
  return { plain, lrc: "" };
}

async function fetchLrclibLyrics(song) {
  const headers = {
    "x-user-agent": `ma-animated-lyrics-spicetify (${window.Spicetify?.Config?.version || "unknown"})`,
  };
  const dur = Math.round(song.duration || 0);
  const queryTitle = song.title || "";
  const queryArtist = song.primaryArtist || song.artist || "";
  if (!queryTitle || !queryArtist) return { plain: "", lrc: "", ok: true };

  // 1) Exact /get lookup
  try {
    const params = new URLSearchParams({
      track_name: queryTitle,
      artist_name: queryArtist,
    });
    if (song.album) params.set("album_name", song.album);
    if (dur > 0) params.set("duration", String(dur));
    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, { headers });
    if (res.ok) {
      const data = await res.json();
      if (data?.instrumental) return { plain: "♪ Instrumental ♪", lrc: "", ok: true };
      if (data?.syncedLyrics) {
        return { plain: data.plainLyrics || "", lrc: data.syncedLyrics, ok: true };
      }
      if (data?.plainLyrics) {
        return { plain: data.plainLyrics, lrc: "", ok: true };
      }
    }
  } catch {
    // Fall through to /search
  }

  // 2) Fuzzy /search fallback with cleaned title
  try {
    const cleanTitle = cleanTrackTitle(queryTitle);
    const params = new URLSearchParams({
      track_name: cleanTitle,
      artist_name: queryArtist,
    });
    const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`, { headers });
    if (!res.ok) return { plain: "", lrc: "", ok: res.status === 404 };
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return { plain: "", lrc: "", ok: true };

    const normTitle = normalizeText(cleanTitle);
    const normArtist = normalizeText(queryArtist);
    const matches = list.filter((c) => {
      if (!c || (c.instrumental && !c.syncedLyrics)) return false;
      const dDiff = dur > 0 && typeof c.duration === "number" ? Math.abs(c.duration - dur) : 0;
      if (dur > 0 && dDiff > 5) return false;
      const cTitle = normalizeText(cleanTrackTitle(c.trackName || c.name || ""));
      const cArtist = normalizeText(c.artistName || "");
      return cTitle === normTitle && (cArtist.includes(normArtist) || normArtist.includes(cArtist));
    });

    matches.sort((a, b) => {
      const syncDiff = Number(Boolean(b.syncedLyrics)) - Number(Boolean(a.syncedLyrics));
      if (syncDiff !== 0) return syncDiff;
      const da = dur > 0 ? Math.abs((a.duration || 0) - dur) : 0;
      const db = dur > 0 ? Math.abs((b.duration || 0) - dur) : 0;
      return da - db;
    });

    const best = matches[0];
    if (best) {
      return { plain: best.plainLyrics || "", lrc: best.syncedLyrics || "", ok: true };
    }
    return { plain: "", lrc: "", ok: true };
  } catch {
    return { plain: "", lrc: "", ok: false };
  }
}

export async function getTrackLyrics(song) {
  if (!song?.id) return ["", ""];
  if (lyricsCache.has(song.id)) return lyricsCache.get(song.id);

  let spotifyPlain = "";
  let spotifyFailed = false;
  try {
    const sp = await fetchSpotifyLyrics(song);
    if (sp.lrc) {
      const result = [sp.plain, sp.lrc];
      lyricsCache.set(song.id, result);
      return result;
    }
    if (sp.plain) spotifyPlain = sp.plain;
  } catch {
    spotifyFailed = true;
  }

  const lrcRes = await fetchLrclibLyrics(song);
  if (lrcRes.lrc) {
    const result = [lrcRes.plain || spotifyPlain, lrcRes.lrc];
    lyricsCache.set(song.id, result);
    return result;
  }

  const finalPlain = spotifyPlain || lrcRes.plain || "";
  const result = [finalPlain, ""];
  if (!spotifyFailed && lrcRes.ok) {
    lyricsCache.set(song.id, result);
  }
  return result;
}

function sampleImagePalette(coverUrl) {
  return new Promise((resolve) => {
    if (!coverUrl) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        const candidates = [];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 200) continue;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
          const lum = (mx + mn) / 2;
          if (d >= 20 && lum > 25 && lum < 235) {
            candidates.push({ rgb: [r, g, b], score: d * (1 - Math.abs(lum - 130) / 140) });
          }
        }
        if (!candidates.length) return resolve(null);
        candidates.sort((a, b) => b.score - a.score);
        const primary = candidates[0].rgb;
        const accent = candidates.find((c) => {
          const dist = Math.abs(c.rgb[0] - primary[0]) + Math.abs(c.rgb[1] - primary[1]) + Math.abs(c.rgb[2] - primary[2]);
          return dist > 100;
        })?.rgb || primary;
        resolve({ primary, accent, on_dark: primary, background_dark: accent });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = coverUrl;
  });
}

export async function getCoverPalette(song) {
  if (!song?.id) return null;
  if (paletteCache.has(song.id)) return paletteCache.get(song.id);

  // Tier 1: Spicetify.colorExtractor
  if (song.uri && typeof window.Spicetify?.colorExtractor === "function") {
    try {
      const presets = await window.Spicetify.colorExtractor(song.uri);
      if (presets) {
        const primary = hexToRgb(presets.VIBRANT || presets.LIGHT_VIBRANT || presets.VIBRANT_NON_ALARMING || presets.PROMINENT);
        const accent = hexToRgb(presets.LIGHT_VIBRANT || presets.VIBRANT_NON_ALARMING || presets.DARK_VIBRANT || presets.PROMINENT);
        const onDark = hexToRgb(presets.LIGHT_VIBRANT || presets.VIBRANT);
        const bgDark = hexToRgb(presets.DARK_VIBRANT || presets.DARK_MUTED);
        if (primary) {
          const pal = { primary, accent: accent || primary, on_dark: onDark || primary, background_dark: bgDark || accent || primary };
          paletteCache.set(song.id, pal);
          return pal;
        }
      }
    } catch {
      // Try next tier
    }
  }

  // Tier 2: GraphQL extracted color
  const gqlDef = window.Spicetify?.GraphQL?.Definitions?.fetchExtractedColorForTrackEntity;
  if (song.uri?.startsWith("spotify:track:") && gqlDef && window.Spicetify?.GraphQL?.Request) {
    try {
      const res = await window.Spicetify.GraphQL.Request(gqlDef, { uri: song.uri });
      const hex = res?.data?.trackUnion?.albumOfTrack?.coverArt?.extractedColors?.colorDark?.hex;
      const rgb = hexToRgb(hex);
      if (rgb) {
        const pal = { primary: rgb, accent: rgb, on_dark: rgb, background_dark: rgb };
        paletteCache.set(song.id, pal);
        return pal;
      }
    } catch {
      // Try next tier
    }
  }

  // Tier 3: Offscreen canvas sampling
  const sampled = await sampleImagePalette(song.cover);
  if (sampled) {
    paletteCache.set(song.id, sampled);
    return sampled;
  }

  return null;
}
