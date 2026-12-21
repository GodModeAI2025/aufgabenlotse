# Prüfung von Aufgabenlotse 1.0.0

Geprüft am 21. Dezember 2026 unter macOS. Auslieferungsstand der entpackten App, SHA-256 der index.html `3f722126fdf733fa8999e2f761153d3e607833abb8b8fcce8f2487f3cc2e5e5c`. Das lokale ZIP Aufgabenlotse-1.0.0.zip hat die Prüfsumme `aaa9e9357d5ff7f3020f4c39da8ee729012365eb3f6046b7bd433cdccdedfd37`. Archivtest und Bytevergleich umfassen index.html, sw.js und README.md.

## Was die Tests nachweisen

Die Prüfungen laufen einzeln mit synthetischen Daten in isolierten Playwright-Profilen. `tests/pruefung.cjs` startet einen eigenen HTTP-Server auf einem vom Betriebssystem vergebenen Port der Loopback-Adresse. Geprüft werden Chromium 160.0.8195.19 und WebKit 26.6 jeweils direkt aus der Datei und über diesen Server. `tests/zusatz.cjs` verwendet für den Offline-Neustart je Engine ein eigenes persistentes Testprofil. Beide Skripte verwenden die Zeitzone Europe/Berlin.

| Ziel | Test und beobachtete Wirkung |
| --- | --- |
| Termin ohne Informationsverlust anlegen | `addSeries` gibt „Leuchtfeuer prüfen jeden zweiten Dienstag um 10 Uhr #Reise @Crew P1 45 min“ ein. Die Vorschau zeigt zwei Wochen, das Formular übernimmt den Titel, 10 Uhr und Crew. Projekt, Abschnitt, mehrzeilige Notiz und abgehakte Teilaufgabe werden gespeichert. |
| Wiederholung korrekt fortsetzen | Erster Termin am 22.12.2026, Folgetermin am 05.01.2027, offene Teilaufgabe, Eintrag im Verlauf. Rückgängig stellt die gesamte Aufgabe wieder her. Einmalige Änderung weicht beim Folgetermin der Vorlage. Widerruf aus dem Verlauf und Änderung der Serie geprüft. |
| Grenzfälle | `edges` prüft im Browser 31. Januar → 28. Februar → 31. März, 29. Februar im Schaltjahr, Monatsende, verspätete Zweiwochenserie und Freitag → Montag. Die lokale Zeit 02:30 am 28.03. und 31.10.2027 wird als Besonderheit erkannt. Ungültige Datums- und Zeitfragmente bleiben erhalten. |
| Planung | `visual` und `extras` prüfen Wochenplanung mit verschobener Aufgabe, Monatswechsel, Auswahl eines Tags, Suche in Notizen, Zuständigkeitsfilter, Überfälliges, Dublettenwarnung, Projekt anlegen, umbenennen und auflösen. Beispieldaten zurückgesetzt und leerer eigener Bereich bestätigt. |
| Daten weitergeben | Echte Browserdownloads eingelesen. Beim gemeinsamen Format alle zehn Feldnamen, Reihenfolge, ID, Datum und erneute Einlesbarkeit geprüft. Das Minimalobjekt mit ID und Titel wurde akzeptiert. ICS enthält zwei VEVENTs und die nächste Fälligkeit um 10 Uhr, alle Zeilen maximal 75 UTF-8-Bytes. Getrennte vollständige Sicherung im frischen Profil wiederhergestellt und mit Originalobjekt verglichen. |
| Aufgaben verteilen und Stände abgleichen | Zwei getrennte Browserkontexte tauschen Projektdateien aus. B übernimmt die Serie aus A, erledigt und sendet per Export zurück. A übernimmt den neuen Stand. Danach ändern beide den Titel. Die Vorschau blockiert ohne Entscheidung, die Wahl der Dateiversion übernimmt den Titel aus B. Derselbe Rücklauf wird als identisch erkannt. |
| Inkonsistente Eingaben stoppen | Doppelte IDs, falsches Datum, Priorität 0, Dauer als String, numerischer Status, defekte Sicherung und ungültiges JSON ändern den gespeicherten Stand nicht. Ein HTML-Fragment im Titel erzeugt kein Bildelement. |
| Lokaler Zustand | Automatische Sicherung ausgewählt und eingespielt. `twoTabs` prüft Änderungen in beide Richtungen mit echten Exporten, ohne Neuladen und mit offenem Formular oder ungespeicherter Schnelleingabe. Veraltetes Formular bleibt offen. |
| Offline und Wiederanlauf | Schließen des Tabs ohne beforeunload, neuer Offline-Tab mit gespeicherten Daten und Entwurf. Separat beide Browserprozesse mit eigenem persistentem Profil im Offline-Modus neu gestartet und gespeicherte Frist und Schnelleingabe verglichen. Bei HTTP kommt die Offline-Kopie aus dem lokalen Service Worker. |
| Weitere Bedienpfade | `zusatz.cjs` prüft N, / und Escape, einmalige Aufgabe erledigen und wieder öffnen, Termin im Wochenplan anlegen, Teilaufgaben entfernen, leere und vollständige Exportauswahl, UTC über Mitternacht, gefaltete ICS-Zeile, ganztägigen Einzeltermin und Ausschluss einer importierten Serie. |
| Darstellung | Aufnahmen bei 1340 × 960, 320 × 700, 390 × 844 und 760 × 340, je mit Tagesliste und Dialog. Automatische Prüfung auf horizontale Überbreite. Hell, Dunkel und Kontrast umgeschaltet. Manuelle Sichtung ausgewählter Aufnahmen. Korrigiert wurden ein Umbruch im Prüfen-Knopf, überlange Platzhalter und doppelte Wochenpfeile im Querformat. |
| Diktat | **Testdouble** für die Spracherkennung. Kein Start vor Zustimmung, danach ein Start, synthetisches Ergebnis, Stopp, Korrektur des Transkripts und Übernahme in die Vorschau. Zweite Simulation mit fehlender Spracherkennung und gesperrtem Speicher. Text bleibt verwendbar und der Wechsel in den Beispielbereich erhält die temporären Aufgaben. |

## WebMCP

Im Chromium-HTTP-Lauf mit `--enable-experimental-web-platform-features` wurde das Werkzeug durch die echte Schnittstelle `document.modelContext` registriert. Vor dem Klick auf „Hilfe & Darstellung → WebMCP freigeben“ war es in `getTools()` nicht vorhanden. Nach Freigabe wurde das dort gelieferte Werkzeugobjekt für `aufgabenlotse_termin_pruefen` mit `executeTool(tool, {text: "Probe jährlich am 19.01.2027 um 10 Uhr"})` ausgeführt. Die Antwort war der JSON-Text

```json
{"due":"2027-01-19","time":"10:00","repeat":"Jedes Jahr","next":"2028-01-19"}
```

Die Aufgabenliste blieb leer. Nach dem Widerruf war das Werkzeug aus der Liste entfernt. Kein Testdouble und kein KI-Agent bei diesem Aufruf. Im regulären Chromium-Dateilauf und beiden WebKit-Läufen stand diese API nicht zur Verfügung. Technischer Bezug sind die [API-Änderungen von Chrome](https://developer.chrome.com/docs/ai/webmcp/updates?hl=en).

## Grenzen

- Browserfenster mit definierten Viewports, keine physischen Mobilgeräte, kein Screenreader-Audit und keine allgemeine Barrierefreiheitszusage. Datumsfelder können im nativen Format des Browserprofils erscheinen.
- Keine Übertragung von Ton, keine echte Mikrofonaufnahme und keine Prüfung eines Diktatanbieters. Kein Zugriff auf produktive Konten, Netzkalender oder fremde App-Daten.
- Der gemeinsame JSON-Vertrag wurde mit den erzeugten Dateien und synthetischen Testdaten geprüft. Die anderen Anwendungen wurden nicht geöffnet oder verändert. Der Rücklauf ist ein lokaler Dateirundlauf zwischen getrennten Browserprofilen.
- Das erzwungene Schließen eines Tabs prüft den Wiederanlauf. Betriebssystemabsturz, Stromverlust, alle Quoten- und Parallelitätsfolgen, jede Sprachvariante und alle exotischen ICS-Eigenschaften sind dadurch nicht abgedeckt.

## Wiederholen

Die App selbst benötigt keine Installation. Für die automatisierten Prüfungen wurden Node 24, das lokal verfügbare Playwright 1.63.0 und die oben genannten Browser verwendet. Mit einem vorhandenen Playwright und zugehörigen Browsern im eigenen Projektordner ausführen.

```sh
mkdir -p .work
export TMPDIR="$PWD/.work"
node tests/pruefung.cjs
node tests/zusatz.cjs
```

Mit APP_DIR kann ein entpackter Ordner gewählt werden. CHROMIUM und WEBKIT können auf eigene ausführbare Browserdateien zeigen. Die Tests legen isolierte Daten und Screenshots unter .work an. Ein optionaler Parameter wie `chromium-http` begrenzt das erste Skript auf eine Kombination.

Die HTML-Datei erlaubt über die Content Security Policy nur den eingebetteten Scriptblock mit passender SHA-256-Prüfsumme. Nach Codeänderungen den Hash des exakten Inhalts zwischen den Script-Tags inklusive Zeilenumbrüchen neu berechnen und in der Richtlinie aktualisieren. Die Tests erkennen einen blockierten Start.
