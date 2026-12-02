# kev-adhdlab

Experimentier-Kopien von Kevin Schaberls Portfolio: `/adhdLab` ist ein Umbau der lauten Startseite (adhdActivated), `/tryout` ein Scroll-Versuch in Tusche. Beide Seiten sind nirgends verlinkt und stehen auf `noindex`.

Live: https://kev-adhdlab-saos.vercel.app

| Route | Was |
|---|---|
| `/` | leitet auf `/adhdLab` weiter |
| `/adhdLab` | der Raum mit Schädel und Sägeblatt, Menü zu Über mich, Projekten, Kontakt |
| `/adhdLab/about`, `/adhdLab/projects`, `/adhdLab/projects/<id>`, `/adhdLab/contact` | Unterseiten als eigene Pfade (Deep-Links) |
| `/adhdLab/privacy`, `/adhdLab/imprint` | Datenschutz und Impressum als Overlay |
| `/tryout` | „wer ich bin“ als Scroll-Erlebnis, Fotos als Tuschezeichnung |
| `/api/contributions`, `/api/hours` | GitHub-Daten für die Projekt- und Kontaktseite |

## Die Idee

Die Vorlage ist adhdActivated, laut Kevins eigener Beschreibung „dieselben Inhalte als Raum: Ein Sägeblatt trifft einen Schädel, und das Blut macht die Wege zu Über mich, Projekten und Kontakt erst sichtbar“, die „laute Variante, bei der man etwas anfassen kann“. Dieses Repo ist der Ort, an dem diese Seite umgebaut wird, ohne die Live-Fassung anzufassen (Commit `4d3dff6`: „/adhdLab und /lessLab als Experimentier-Kopien der Startseite“; Kopfkommentar von `aggressive-intro.ts`: „LAB COPY of pages/adhdActivated … for experimenting“).

Was im Lab neu ist (Kopfkommentare von `show.ts` und `demos.ts`):

- **Projektseite als Show**: Belegzahlen (GitHub-Contributions, Commit-Uhrzeiten), die drei großen Projekte in einem gepinnten Karussell, dann alles nach Ebenen.
- **Spielwiese** („Playground. It all really runs.“): der Wireframe-Renderer, die Java-Spiele aus dem Bootcamp im Browser, FaceDots und Frost Grind auf einer Bühne mit Tabs.
- **Case Study** je Projekt im Overlay, mit Screenshots.
- **Kontakt** 1:1 wie auf lessAdhd: Buchstaben fallen ein und zerspringen per Klick in Physik.

`/tryout` ist ein eigener Versuch (Kopf von `pages/labs/tryout/main.ts`): „who I am as a scroll experience, drawn in ink“. Jede Szene ist ein Foto, das sich beim Scrollen als Tuschezeichnung selbst zeichnet; Rauch flutet den Bildschirm zwischen zwei Szenen und verdeckt den Schnitt. Die Commits zeigen den Weg: erst Szenenwechsel, dann Poster-Look, vier Paletten zum Vergleichen (`?look=sumi|blut|welle|gift`), dann „3D raus, Fotos als Tuschezeichnung“, zuletzt Zimmer und Balkon als nachgebaute Räume statt echter Fotos.

## Die Technik dahinter

**Stack**: Vite + TypeScript, kein Frontend-Framework. three.js für die WebGL-Szenen, GSAP für Zeitleisten, Lenis für weiches Scrollen, MediaPipe (WASM) für FaceDots, CheerpJ für die Java-Programme.

**Mehrseiten-Build ohne Router** (`vite.config.ts`): Eine Tabelle `PAGES` (URL-Name → Ordner) speist die Rollup-Einträge. Das Plugin `page-urls` verschiebt `dist/pages/<ordner>/index.html` nach `dist/<name>.html`, damit die URLs nicht vom Ordnerlayout abhängen. Das Plugin `site-routes` bildet die Weiterleitung und das Rewrite aus `vercel.json` (`/adhdLab/:path*` → `/adhdLab`) für `npm run dev` und `npm run preview` nach.

**Pfad-Routing in der Seite** (`pages/labs/adhdLab/aggressive-intro.ts`, `syncRoute()`): Vercel liefert für jeden Unterpfad dieselbe Seite; die Seite liest `location.pathname`, öffnet die passende Unterseite oder das Projekt-Overlay und schreibt beim Klicken per `history` zurück. `popstate` macht Zurück/Vor möglich.

**Szenen**:
- `wire-kit.ts`: Wireframe-Bausteine im Look des Schädels (Füllung in Hintergrundfarbe, Linien obendrauf), folgen dem Theme-Wechsel.
- `tool-scene.ts`: der Hammer zerschlägt die Tastatur auf der Über-mich-Seite.
- `room-light.ts`: Licht und Spiegelboden des Raums, „painted light, not computed“: Verläufe aus der Geometrie des Raums, kein Renderer.
- `loud.ts`: Bildschirmwackeln, Blitze, Funken; Vollbild-Blitze haben einen Mindestabstand (`FLASH_GAP`).
- Ohne WebGL bleibt der Hammer weg, die Seite öffnet trotzdem.

**Tusche-Shader** (`pages/labs/tryout/stage.ts`): ein Shader für Papier, Foto und Rauch. Kanten werden per Sobel zu Linien, dunkle Flächen werden schraffiert, der Rauch ist domain-warped Noise in harten Stufen. `rooms.ts` rendert Zimmer und Balkon einmal aus weißen Formen und gibt das Bild in dieselbe Tusche-Pipeline.

**Schwere Teile erst bei Bedarf**: Die Java-Konsole (`demo-java.ts`), CheerpJ, der Renderer und FaceDots sind eigene Chunks und laden erst beim Start der Demo. CheerpJ und das MediaPipe-Modell laden zusätzlich erst nach Einwilligung (`src/core/consent.ts`).

**Geteilte Module** (`src/`): Projektdaten und Karten (`src/projects/`), Kontakt-Physik (`src/contact/contact-physics.ts`), Schädel (`src/contact/skull/`), Sprachen de/en/ru/ja (`src/i18n/`, ru/ja KI-übersetzt und so gekennzeichnet), Engineering-Overlay (`src/engineering/`), Viewport-Höhen-Probe (`src/core/viewport.ts`), Rechtstexte (`src/legal/`). `packages/face-dots/` ist ein lokales Paket.

**api/**: zwei Vercel-Funktionen ohne Token.
- `api/contributions.ts` liest den Contribution-Kalender aus dem öffentlichen GitHub-Profil-HTML (`api/_contributions.ts`).
- `api/hours.ts` liest Commits pro Stunde aus dem SVG-Diagramm der Profil-README (`api/_hours.ts`).
- Beide antworten mit `s-maxage=3600, stale-while-revalidate=86400`. Ändert GitHub das Markup, kommt `null` und die Seite blendet den Block aus. Der Browser spricht nur mit der eigenen Domain. `npm run dev` bedient beide Pfade über das Vite-Plugin `dev-api-contributions` mit demselben Code.

## Pros / Cons

Zahlen aus `npm run build` (Vite 8) am 2026-12-02.

**Pros**

- Wenig Abhängigkeiten: fünf Laufzeit-Pakete, kein Framework, kein State-Management.
- Beim ersten Aufruf lädt `/adhdLab` nur den Seiten-Chunk (386 kB, gzip 144 kB) und three.js (520 kB, gzip 132 kB). Java, CheerpJ, MediaPipe (WASM 11,8 MB) und die Renderer-Modelle kommen erst bei Bedarf.
- Fremddienste erst nach Einwilligung, mit Widerruf in der Datenschutzseite.
- Routing ohne Router-Bibliothek, mit Dev/Preview-Parität zur Vercel-Konfiguration.
- Die API braucht keine Secrets, wird vom CDN gecacht und fällt bei geändertem Markup still auf „Block ausblenden“ zurück.
- WebGL-Ausfall bricht die Seite nicht.

**Cons**

- Lab heißt Kopie: `demo-renderer.ts` und `contact-less.ts` sind bewusst kopiert statt importiert. Änderungen müssen von Hand zurück ins Original.
- Viel Handarbeit: `aggressive-intro.ts` hat rund 1 200 Zeilen und baut DOM, Routing und Szenen selbst.
- `FORCE_MOTION = true` in `wire-kit.ts` ignoriert `prefers-reduced-motion`, während `/tryout` und `loud.ts` es respektieren.
- Keine Tests, kein Smoke-Check der Routen, keine CSP und keine Security-Header in `vercel.json`. Das Inline-Script im Head von `pages/labs/adhdLab/index.html` müsste für eine strenge CSP erst in ein Modul.
- `api/_contributions.ts` und `api/_hours.ts` rufen `fetch` ohne Timeout auf. Bei Fehlern antwortet die Vercel-Route mit Text, die Dev-Middleware mit JSON `null`.
- Bekannte Lücken: `/tryout` erwartet `/tryout/hund.jpg` und `/tryout/sohn.jpg`, die fehlen (die Szenen bleiben leer). Einige Links (`/links`, `/adhdActivated`, `/lessLab`, `/ct-look`) zeigen auf Seiten, die seit der Aufteilung in anderen Repos liegen.
- Groß: `dist/` ist rund 43 MB, vor allem durch die MediaPipe-WASM-Datei und Medien in `public/`.

## Lokal starten

```sh
npm install
npm run dev      # Vite-Dev-Server, / leitet auf /adhdLab
npm run build    # tsc (nur Typprüfung) + vite build
npm run preview  # den Build unter dist/ ausliefern
```

`/api/contributions` und `/api/hours` laufen im Dev-Server über die Middleware in `vite.config.ts`. Unter `npm run preview` gibt es sie nicht (dort liefert nur Vercel sie), die Seite blendet die Blöcke dann aus.

## Herkunft

Am 2026-12-02 aus dem Monorepo kev.dev herausgelöst, mit erhaltener Git-History: https://github.com/Saos-EBB/kev.dev (archiviert). Die alte Adresse kev-dev-gamma.vercel.app leitet auf die neuen Einzel-Deploys weiter.

| Repo | Live |
|---|---|
| [kev-me](https://github.com/Saos-EBB/kev-me) | https://kev-me.vercel.app |
| [kev-less](https://github.com/Saos-EBB/kev-less) | https://kev-less.vercel.app |
| [kev-active](https://github.com/Saos-EBB/kev-active) | https://kev-active.vercel.app |
| [kev-ct](https://github.com/Saos-EBB/kev-ct) | https://kev-ct.vercel.app |
| [kev-legacy](https://github.com/Saos-EBB/kev-legacy) | https://kev-legacy-saos.vercel.app |
| [kev-adhdlab](https://github.com/Saos-EBB/kev-adhdlab) (dieses) | https://kev-adhdlab-saos.vercel.app |
| [YourBrand](https://github.com/Saos-EBB/YourBrand) (Ordner `concept-page`) | https://yourbrand-concept.vercel.app |

## Lizenz

Alle Rechte vorbehalten, siehe [`LICENSE`](LICENSE): Lesen und lokal ausführen zur Beurteilung ist erlaubt, alles Weitere nur mit schriftlicher Erlaubnis. Fremde Bestandteile (Bibliotheken, Schriften, Modelle) stehen unter ihren eigenen Lizenzen, siehe [`NOTICE.md`](NOTICE.md).
