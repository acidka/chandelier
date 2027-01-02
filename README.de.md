<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/hero-dark.svg">
    <img alt="Chandelier — light up Illustrator for AI agents" src="docs/assets/brand/hero-light.svg" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-0F1B2D"></a>
  <a href="https://www.npmjs.com/package/chandelier-mcp"><img alt="npm" src="https://img.shields.io/npm/v/chandelier-mcp?color=0F1B2D"></a>
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0F1B2D">
  <img alt="Adobe Illustrator 2025+" src="https://img.shields.io/badge/Illustrator-2025%2B-0F1B2D">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-0F1B2D">
  <a href="https://glama.ai/mcp/servers/acidka/chandelier"><img alt="Chandelier MCP server on Glama" src="https://glama.ai/mcp/servers/acidka/chandelier/badges/score.svg"></a>
  <a href="https://mcpservers.org/servers/acidka/chandelier"><img alt="Listed on mcpservers.org" src="https://mcpservers.org/badge.svg"></a>
  <a href="https://ko-fi.com/acidka"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <b>Deutsch</b> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>Schnellstart</b></a> ·
  <a href="#features"><b>Funktionen</b></a> ·
  <a href="#what-you-can-ask"><b>Was du fragen kannst</b></a> ·
  <a href="#chandelier-panel"><b>Chandelier-Panel</b></a> ·
  <a href="#how-it-works"><b>So funktioniert es</b></a> ·
  <a href="#status"><b>Status</b></a>
</p>

> Übersetzung der englischen [README](README.md); bei Abweichungen gilt die englische Fassung. Die Projektdokumentation
> ist auf Englisch.

**Chandelier** ist ein [MCP](https://modelcontextprotocol.io)-Server, der KI-Agenten (Claude Code, Claude Desktop, Cursor, Codex…) Hände
und Augen in **Adobe Illustrator** gibt. Sie erstellen druckfertige Dokumente, bearbeiten sie, sehen sich das Ergebnis an,
bessern nach und exportieren. Dank einer dauerhaften Verbindung kostet ein Aufruf **~5 ms statt ~330 ms**, und eine ganze
Seite ist **ein Aufruf**.

<p align="center">
  <img alt="Demo: Claude baut mit Chandelier in Illustrator einen 12-seitigen Wandkalender 2027, prüft ihn, korrigiert die Titelfarben und exportiert ein PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* heißt auf Ukrainisch *люстра* (Kronleuchter), und «люстра» nennen ukrainische Designer Illustrator.

<a id="features"></a>
## Funktionen

<table>
  <tr>
    <td width="50%"><b>⚡ Schnell</b><br>~5 ms pro Aufruf, bis zu 1 000 Schritte in einem <code>batch</code></td>
    <td width="50%"><b>👀 Prüft die eigene Arbeit</b><br>Rendert die Seite, vergleicht sie mit deiner Vorlage und listet jeden Unterschied</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ Druckfertig</b><br>CMYK, echter Anschnitt, Volltonfarben, Überfüllung, PDF/X-4 und ein gründlicher <code>preflight</code></td>
    <td width="50%"><b>📐 34 Drucksachen</b><br>Visitenkarten, Broschüren, Falzungen, Banner, gestanzte Aufkleber: in einem Aufruf richtig angelegt</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 Vom Bild zum Vektor</b><br><code>scene</code> macht aus einem Bild saubere, bearbeitbare Formen mit globalen Farbfeldern</td>
    <td width="50%"><b>🏭 Serienproduktion</b><br>Eine Datei pro CSV-Zeile, dieselbe Änderung im ganzen Ordner, Farben nach Markenpalette</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 Volle Skriptmöglichkeiten</b><br>ExtendScript mit Hilfsbibliothek und fertigen Rezepten, wenn Werkzeuge nicht reichen</td>
    <td width="50%"><b>🛟 Sicher gebaut</b><br>Fasst keine Dokumente an, die es nicht ändern soll; räumt nach fehlgeschlagenen Aufrufen auf</td>
  </tr>
</table>

**[Alle Funktionen →](docs/i18n/de/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>Gleiche Aufgaben, frische Claude-Agenten, 2026-11-22. <a href="docs/i18n/de/features.md#why">Die Zahlen</a> · <a href="docs/research/benchmarks.md">alle Läufe und Einschränkungen</a></sub></p>

<a id="quick-start"></a>
## Schnellstart

**Voraussetzungen:** macOS oder Windows 11, laufendes Adobe Illustrator 2025 oder neuer; Node.js 22.15 oder neuer für alles außer Claude Desktop.

**Claude Code — Plugin (empfohlen):** der MCP-Server, ein Illustrator-Skill und die Befehle `/ai-preview` und
`/ai-preflight`.

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop:** `chandelier-<version>.mcpb` von den [Releases](https://github.com/acidka/chandelier/releases)
herunterladen und öffnen (oder **Settings → Extensions → Install extension**). Es bringt seine Abhängigkeiten mit und
läuft auf dem eingebauten Node von Claude Desktop.

**Cursor und VS Code — mit einem Klick:** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**Jeder MCP-Client — nur der Server:**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

Unter Windows `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]` verwenden: Windows hat nur `npx.cmd`.
Plugin und Claude-Desktop-Paket erledigen das selbst.

**Prüfen, ob es läuft** (Illustrator geöffnet): `npx -y chandelier-mcp try` legt in wenigen Sekunden eine kleine
Testkarte in einem neuen Dokument an und lässt es offen (`--launch` startet Illustrator vorher).

**[Einrichtungsanleitung](docs/setup.md)** (Englisch): Berechtigungen, Windows, Codex und andere Agenten, der Illustrator-Skill, kleinere Werkzeugliste, Logs, Fehlersuche, Build aus dem Quellcode.

<a id="what-you-can-ask"></a>
## Was du fragen kannst

> Baue das Plakat aus `poster.png` als bearbeitbares CMYK-A3-Dokument mit 3 mm Anschnitt nach, mit globalen Farbfeldern
> und Absatzformaten, und exportiere ein PDF/X-4.

> Mach einen Wandkalender 2027: 12 Seiten A4 quer, Woche ab Montag, ISO-Kalenderwochen, Wochenenden rot.

> Prüfe das offene Dokument für den Druck, behebe alle Fehler und sag mir, was du geändert hast.

> Erstelle für jede Zeile von `attendees.csv` eine Urkunde und exportiere pro Person ein PDF mit ihrem Namen.

<a id="chandelier-panel"></a>
## Chandelier-Panel

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="Das Chandelier-Panel in Illustrator, drei Tabs: der Chat mit dem Agenten, frühere Unterhaltungen und der Verbindungsstatus" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

Chatte mit dem Agenten, ohne Illustrator zu verlassen. Wähle etwas aus, schreib «mach das rot», und er ändert genau das. Hänge Screenshots an, führe pro Dokument eine eigene Unterhaltung und arbeite mit Claude Code, Codex oder deinem eigenen Agenten, in neun Sprachen. macOS, und Windows mit Illustrator x64.

**[Installation und alle Funktionen →](docs/i18n/de/panel.md)**

<a id="tools"></a>
## Werkzeuge

**36 Werkzeuge** (37 mit dem Panel), von `create_text` bis `preflight`; jedes Werkzeug, das ein Dokument ändert, kann auch ein Schritt in `batch` sein.

[Die Liste nach Gruppen](docs/i18n/de/features.md#tools) · [API reference mit Beispielen](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## So funktioniert es

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

Jeder Werkzeugaufruf wird zu einem Apple Event (macOS) oder COM-Aufruf (Windows), der einen Runtime-Befehl ausführt;
die Runtime lädt sich nach einem Neustart von Illustrator selbst neu. Im Panel-Modus laufen dieselben Befehle über das
Panel (~1,6 ms pro Aufruf), und das Panel schickt dem Server, was du auswählst und schreibst. Architektur und
Entscheidungen: [plan](docs/plan.md).

<a id="status"></a>
## Status

**0.13.1** (2027-01-02) für macOS und Windows: npm, MCP Registry, Plugins für Claude Code und Cursor, Claude-Desktop-Paket.

[Neuigkeiten](CHANGELOG.md) · [Roadmap](docs/roadmap.md) · [Alle Dokumente](docs/README.md) · [Mitmachen](CONTRIBUTING.md) (Englisch)

<a id="support"></a>
## Unterstützen

Chandelier ist kostenlos und quelloffen, entstanden in der Freizeit. Wenn es dir in Illustrator Zeit spart, kannst du
mir auf Ko-fi einen Kaffee spendieren:

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

Danke an [ChiayenGu](https://github.com/ChiayenGu) für das neue Panel-Design, Unterhaltungen, Bildanhänge und die Codex-Brücke ([#1](https://github.com/acidka/chandelier/pull/1), [#4](https://github.com/acidka/chandelier/pull/4)) und an [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) für Praxisberichte aus einer Produktionspipeline ([#2](https://github.com/acidka/chandelier/issues/2), [#3](https://github.com/acidka/chandelier/issues/3), [#5](https://github.com/acidka/chandelier/issues/5)).

<a id="licence"></a>
## Lizenz

Code: [MIT](LICENSE). Logo und Titelbilder fallen nicht unter die MIT-Lizenz: siehe [brand](docs/brand.md#licence).
Adobe und Illustrator sind Marken von Adobe Inc.; dieses Projekt ist weder mit Adobe verbunden noch von Adobe unterstützt.
