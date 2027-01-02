# Chandelier: Funktionen

[← README](../../../README.de.md) · [Englische Fassung](../../features.md)

- **Schnell.** Ein langlebiger Brückenprozess und eine Hilfs-Runtime, die einmal in Illustrator geladen wird; jeder
  Aufruf sendet nur einen Befehl und seine Argumente. `batch` führt bis zu 1 000 Schritte in einem Durchlauf aus.
- **Kurzer Ablauf.** Dokument anlegen, ein Stapel für Farbfelder und Formate, einer für den Inhalt, eine Prüfung
  (`preview {reference, preflight: true}`), ein Abschluss (`documents save {export: [...]}`) — etwa acht
  Illustrator-Aufrufe pro Seite.
- **Volle Kraft, wenn Werkzeuge nicht reichen.** `run_script` führt ExtendScript mit einer Hilfsbibliothek aus
  (`AIA.text`, `AIA.swatch`, `AIA.at(artboard, …)` …), wiederholbare `.jsx`-Builder mit Argumenten und fertige Rezepte
  (Kalendermonat, Etikettenbogen, Visitenkarte, Styleguide, Farbmuster, scanbare EAN-13- / QR-Codes).
- **Prüft die eigene Arbeit.** `preview` liefert ein Bild einer Zeichenfläche, von Objekten oder eines Bereichs. Mit
  einem Referenzbild meldet es, wie weit der Inhalt verschoben oder skaliert ist, und listet jeden Unterschied (verschoben
  und um wie viel, fehlend, zusätzlich oder geändert) mit den betroffenen Objekten. Es sieht sich Bilder und PDFs auch
  selbst an (Größe, Zoom mit Koordinatenraster, Farbproben), sodass Agenten keine Python-Bildbibliotheken installieren
  müssen. In Clients mit MCP Apps erscheint die Vorschau auch neben dem Chat, mit Preflight- und Export-Knöpfen.
- **Vom Bild zum Vektor.** `scene` liest ein Bild (oder einen Teil davon), findet Farben und Flächen, passt jede
  gemeinsame Kante einmal an und baut gestapelte, bearbeitbare Formen mit globalen Farbfeldern in einem Rückgängig-Schritt;
  Bearbeitungen (zusammenführen, umfärben, entfernen, Text, Verläufe) und ein `refine`-Durchgang, der das Ergebnis mit dem
  Bild vergleicht. Auf
  [PerfectVectors öffentlichem Benchmark](../../research/benchmarks.md#2k-scene-on-perfectvectors-tracer-benchmark--2026-11-28)
  (8 Bilder, 2026-12-31): 7 399 Ankerpunkte und 99,17 % Übereinstimmung in 0.12, von 98,81 % in 0.8 und 19 118 und 96,82 % in 0.6
  (PerfectVector: 7 751, 99,13 %). Gedacht für organische Illustrationen; Layouts und Schrift werden weiter nach Maß gebaut.
- **Druckfertig.** CMYK-Dokumente mit echtem Anschnitt, globale Prozess- und Volltonfarbfelder, Absatz- und
  Zeichenformate, PDF/X-4-Export mit exaktem Endformat- und Anschnittrahmen und Output-Intents (FOGRA39, GRACoL…),
  automatische Überfüllung (Illustrators Trap) und überdruckendes Schwarz, Farbkonvertierung. `preflight` prüft, was zählt (RGB in CMYK, fehlende Schriften, Übersatz, Haarlinien,
  niedrig aufgelöste Bilder, überdruckendes Weiß, aussparendes Schwarz, fehlende Überfüllungen, Gesamtfarbauftrag, Stanzkonturen und Veredelungsformen, kleine negative Schrift, Sicherheitsabstand und Falze, nicht druckbare Tonwerte…), und kann Markenregeln prüfen.
- **Drucksachen richtig angelegt.** Vorgaben für 34 Produkte — Visitenkarten, Postkarten, Flyer, Briefbogen,
  Broschüren, Wickel- und Einbruchfalzflyer, Plakate, Roll-ups, Banner, Kalender, Aufkleber, Aufkleberbögen,
  Rollenetiketten, Türhänger, Tischaufsteller, Umschläge für Klebebindung: Endformat, Anschnitt, Sicherheitsabstand, ppi, Falze, Seitenzahl — und ein Aufruf, der alles anlegt:
  benannte Zeichenflächen, nicht druckende Hilfslinien (Sicherheitsabstand, Falze, Bund, Wire-O-Zone, Ösen,
  verdeckter Fuß) und eine `CutContour`-Stanzlinie, auf Wunsch als Kontur um das Motiv.
- **Serienproduktion.** `data_merge` füllt eine Vorlage aus CSV oder JSON (`{{name}}` in jedem Text, getauschte Fotos,
  Farben, optionale Teile): eine Zeichenfläche pro Zeile, Nutzenbögen oder ein PDF/PNG pro Zeile. `batch {files}` wendet
  dieselben Schritte auf einen Ordner an. `swatches {recolor}` richtet jede Farbe an der Markenpalette aus, auch aus einer
  `.ase`-Bibliothek. Ohne Agent: `npx chandelier-mcp run job.json` führt einen gespeicherten Job aus einem Skript
  oder CI aus, mit Exit-Codes.
- **Effekte und mehr.** Live bearbeitbare Effekte (Schlagschatten, Schein, abgerundete Ecken, Weichzeichnen, Verkrümmen…),
  Verläufe ins Transparente per Deckkraftmaske, Symbole, Bildnachzeichner. Arabischer, hebräischer und indischer Text wird von selbst richtig gesetzt.
- **Layout und Übergabe.** Tabulatoren mit Füllzeichen, Text, der über mehrere Rahmen läuft, Bilder neu verknüpfen und
  `documents {action: "package"}`: ein Ordner für die Druckerei mit Datei, Verknüpfungen und Bericht. Mehrere Agenten
  können gleichzeitig arbeiten, jeder in seinem eigenen Dokument (`doc` bei jedem Aufruf).
- **Sicher gebaut.** Startet Illustrator nie ungefragt, fasst keine Dokumente an, die es nicht erstellt hat oder ändern
  soll, räumt auf, was ein fehlgeschlagener Aufruf erzeugt hat, wiederholt vorübergehende Illustrator-Fehler und erklärt
  Abstürze und Zeitüberschreitungen in klaren Worten.
- **An deiner Seite** *(seit 0.5; seit 0.9 nicht mehr experimentell)*. Das [Chandelier-Panel](panel.md) bringt einen Chat
  in Illustrator: etwas auswählen, «mach das rot» schreiben, und der Agent ändert genau das.
- **Agentenfreundlich.** Kompakte Antworten, Konventionen einmal in den Server-Anweisungen, Fehler, die sagen, was als
  Nächstes zu tun ist, und zehn fertige Prompts (Slash-Befehle in Clients, die sie zeigen): Design nachbauen, Druckprodukte,
  Kalender, Etiketten, Barcodes, Serienbriefe, Preflight, Überfüllung, Export. Fehler tragen einen festen `code`, ob schon etwas lief
  (ob eine Wiederholung sicher ist) und den nächsten Aufruf; lesende Werkzeuge sind markiert, damit ein Client sie ohne
  Nachfrage erlauben kann. Für Pipelines: eine Aufruf-ID für jedes Skript und jeden Batch (`status {call}` nach einem
  Timeout), `key` für genau einen Lauf, `batch {expect_doc}` prüft vorher das Dokument.

<a id="what-you-can-ask"></a>
## Was du fragen kannst

> Baue das Plakat aus `poster.png` als bearbeitbares CMYK-A3-Dokument mit 3 mm Anschnitt nach, mit globalen Farbfeldern
> und Absatzformaten, und exportiere ein PDF/X-4.

> Lege eine 16-seitige A5-Broschüre und einen runden gestanzten Aufkleber mit unserem Logo druckfertig an.

> Mach einen Wandkalender 2027: 12 Seiten A4 quer, Woche ab Montag, ISO-Kalenderwochen, Wochenenden rot.

> Prüfe das offene Dokument für den Druck, behebe alle Fehler und sag mir, was du geändert hast.

> Ändere die Markenfarbe überall auf `cmyk(100, 60, 0, 10)` und exportiere PNG-Vorschauen aller Zeichenflächen.

> Erstelle für jede Zeile von `attendees.csv` eine Urkunde und exportiere pro Person ein PDF mit ihrem Namen.

> Öffne jede `.ai` in `~/jobs/spring`, richte alle Farben an den Farbfeldern aus `brand.ase` aus und speichere Kopien in `~/jobs/out`.

<a id="tools"></a>
## Werkzeuge

36 Werkzeuge (37 mit dem Panel: `events`); jedes Werkzeug, das ein Dokument ändert, kann auch ein Schritt in `batch` sein.

| Gruppe | Werkzeuge |
|-------|-------|
| Sitzung und Dokumente | `status` · `configure` · `documents` · `document_info` · `history` |
| Untersuchen | `find_items` · `get_items` · `get_tree` · `selection` · `fonts` |
| Erstellen | `create_text` · `create_shape` · `create_path` · `place` · `scene` (Bild → Vektorformen) |
| Bearbeiten | `edit_text` · `modify_items` · `transform_items` · `duplicate_items` · `arrange_items` · `align_items` · `path_ops` · `delete_items` |
| Struktur, Farbe, Effekte | `layers` · `artboards` · `swatches` · `styles` · `effects` |
| Bauen | `batch` (auch über viele Dateien) · `run_script` · `data_merge` · `menu_command` · `symbols` |
| Ansehen, prüfen, ausgeben | `preview` · `preflight` · `export` |
| Nur im Panel-Modus | `events` — was du im [Panel](panel.md) auswählst und schreibst; Antworten im Panel |

Koordinaten in allen Werkzeugen: `[x, y, w, h]` ab der linken oberen Ecke der Zeichenfläche, y nach unten, in den
Einheiten der Sitzung (pt, mm, in oder px). Vollständiger Katalog: [plan § 6](../../plan.md#6-tool-catalogue); Parameter, Antworten und Anfrage-/Antwort-Beispiele jedes Werkzeugs: [API reference](../../api/README.md); wie
Agenten sie nutzen sollen: [agent guide](../../agent-guide.md).

<a id="why"></a>
## Warum

Illustrator von einem Agenten aus zu steuern hieß bisher wählen: ExtendScript-Dateien schreiben (schnell, aber blind
und mühsam) oder einen MCP-Server Werkzeug für Werkzeug aufrufen (bequem, aber Hunderte langsamer Aufrufe). Chandelier
ist beides: typisierte Werkzeuge, Stapel und volle Skriptmöglichkeiten über eine schnelle Verbindung, dazu die
Druckfunktionen, die echte Aufträge brauchen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="../../assets/readme/speed-light.svg" width="100%">
</picture>

Gemessen mit frischen Claude-Agenten bei denselben Aufgaben (2026-11-22, Illustrator 29.1, Apple M1):

| Aufgabe | ExtendScript-Dateien | [ie3 MCP](https://github.com/ie3jp/illustrator-mcp-server) | **Chandelier** |
|-----|-------------------:|-----------------------:|---------------:|
| **Design aus einem Bild nachbauen** — Zeit | 2,5 min | 5,0 min | **1,2 min** |
| Aufrufe · Eingabe-Tokens | 16 · 0,81 M | 103 · 3,21 M | **11 · 0,42 M** |
| **12-seitiger Kalender aus einem Screenshot** — Zeit | 2,7 min | 21,4 min | **2,0 min** |
| Aufrufe · Eingabe-Tokens | 17 · 0,94 M | 365 · 13,3 M | **17 · 0,78 M** |
| **Aufwand pro Aufruf** | ~150 ms | ~330 ms | **~5 ms** |

Alle Chandelier-Dateien erreichten 9–10 von 10 Punkten in den Qualitäts-Checklisten, mit globalen Farbfeldern,
Absatzformaten und echtem Anschnitt. Methoden, alle Läufe und Einschränkungen: [Benchmarks](../../research/benchmarks.md).
