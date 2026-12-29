# MA Animated Lyrics für Spicetify

Spicetify-Extension-Port von [klim-hh/ma-animated-lyrics](https://github.com/klim-hh/ma-animated-lyrics). Zeigt die Lyrics des laufenden Spotify-Songs im Vollbild, Wort für Wort animiert – mit eigenem Button in der Playbar **und** in der Topbar.

## Features

- **37 Animationsstile** (31 Einzel-Stile + **Kinetic UI** + **5× Dual-Screen-Stile**), dazu **Auto** (wechselt alle paar Zeilen zufällig ohne Wiederholung)
- **Dual-Screen-Modus (`2. Screen` / `D`):** Öffnet ein synchronisiertes Zweitbildschirm-Fenster (primär als echtes OS-Fenster via `sidekick-debug-window`, mit Document-PiP-Fallback) für zwei nebeneinanderstehende Monitore. Die obere Leiste lässt sich nativ auf den 2. Monitor ziehen (alternativ `Win+Shift+←/→`); Doppelklick auf die obere Leiste, `Win+↑` oder der **Vollbild**-Button (`F` / `F11`) maximieren/füllen das Fenster. Im nativen Fenster-Modus steht zusätzlich **Monitor ⇄** bereit; Fensterposition und -größe werden gespeichert. Unterstützt auch Ultra-Wide-Fenster über beide Bildschirme hinweg mit automatischer Kantenberechnung (`seamPx`).
  - `2× Ricochet`, `2× Horizon`, `2× Dialogue`, `2× Vortex`, `2× Studio`
- **Kinetic UI:** 2.5D-Kamera mit Federphysik (Perspektive, bis 90° Drehung, richtungsabhängiger SVG-Motion-Blur) und Lyrics in prozeduralen UI-Elementen (Karten, Suchleiste mit Cursor, Popup-Stapel, Vorschlagsliste, Chat-Bubbles). Abschnitte à 4–8 Zeilen, Template/Kamera deterministisch per Song-Hash; nur transform/opacity/clip-path, max. 4 Zeilen im DOM.
- **Animationen anpinnen:** Favoriten per Pin-Icon in der Stil-Leiste, Rechtsklick, Pin-Button oben oder Taste `P` anpinnen – angepinnte Stile erscheinen vorne und können im Modus **Angepinnt** exklusiv durchwechselt werden
- **Eigene Buttons** in der unteren Playbar (rechts) und in der oberen Navigationsleiste (mit aktivem Status)
- **Farbmodi:** Albumcover-Farben (`Cover`), Orange auf Schwarz (`Kleim`) oder hell (`Papier`)
- **Lyrics-Quellen:** Spotify-eigene synchronisierte Lyrics mit automatischem Fallback auf **LRCLIB** (`/api/get` + `/api/search`)
- **Enhanced-LRC-Unterstützung:** Nutzt echte Wort-Zeitstempel `<mm:ss.xx>`, falls vorhanden; ansonsten automatische Silbenverteilung
- **100 % offline-fähig / Single-File:** Alle 4 OFL-Schriften (`Outfit`, `Outfit Ext`, `Archivo`, `Bodoni Moda`) und alle Icons (Inline-SVGs) sind direkt in `dist/ma-animated-lyrics.js` eingebettet
- **Windows-Titelleisten-Schutz:** Lässt im Fenstermodus automatisch Platz für Minimieren / Maximieren / Schließen

## Bedienung & Shortcuts

| Aktion | Steuerung |
| --- | --- |
| Modus öffnen / schließen | Button **Animierte Lyrics** (Playbar oder Topbar) oder `Alt+Shift+L` |
| Schließen | `✕` oder `Escape` |
| Stil wechseln | Leiste unten oder `←` / `→` |
| Animation anpinnen / lösen | Pin-Icon am Stil-Button, Rechtsklick, Pin-Button oben oder `P` |
| Nur angepinnte Stile rotieren | Modus **Angepinnt (N)** in der unteren Leiste (erscheint sobald ≥ 1 Stil angepinnt ist) |
| Wiedergabe / Pause | Play/Pause-Button oben oder `Leertaste` |
| Text früher / später | `+` / `−` Buttons oder `+` / `-` Tasten (±0,1 s) |
| Vollbild | Vollbild-Button oben rechts |
| 2. Bildschirm öffnen / schließen | Button **2. Screen** oben rechts oder `D` (Doppelklick im Zweitfenster für Vollbild) |

## Installation

Voraussetzungen: [Spicetify](https://spicetify.app/) und (optional zum Neubauen) Node.js.

```powershell
.\install.ps1
```

Ohne automatischen Spotify-Neustart:

```powershell
.\install.ps1 -NoRestart
```

Nur neu bauen:

```powershell
node build.mjs
```

## Deinstallation

```powershell
.\uninstall.ps1
```

## Herkunft & Lizenzen

- Originalprojekt: [klim-hh/ma-animated-lyrics](https://github.com/klim-hh/ma-animated-lyrics)
- Idee und Stilnamen stammen ursprünglich von VoxelVerse (`voxelwall.app/verse`).
- Die eingebetteten Schriften **Outfit**, **Archivo** und **Bodoni Moda** stehen unter der SIL Open Font License (siehe `src/fonts/licenses/`).
