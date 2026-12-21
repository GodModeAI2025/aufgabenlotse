# Aufgabenlotse · 1.0.0

## Start

ZIP vollständig entpacken und **index.html** per Doppelklick im Browser öffnen. Die HTML-Datei enthält die Anwendung, das Icon und alle Grafiken. Sie funktioniert allein ohne Build, Login, CDN und Netz. Die beigelegte sw.js dient nur der Offline-Kopie unter einem eigenen lokalen HTTP-Testursprung mit explizitem Pfad /index.html.

Der persönliche Bereich startet leer. „Beispiele ansehen“ wechselt zu fiktiven Daten. „Beenden“ kehrt zu den eigenen Aufgaben zurück. Das Kreispfeil-Symbol im Beispielbereich setzt ausschließlich die Beispiele zurück.

## In zwei Minuten zur ersten Serie

1. Schreibe **Leuchtfeuer prüfen jeden zweiten Dienstag um 10 Uhr #Reise @Crew P1 45 min** und drücke die Eingabetaste. Prüfe Titel, Datum, Uhrzeit und Rhythmus. Korrigiere die Vorschläge bei Bedarf. Der Originaltext steht im Formular.
2. Trage unter Projekt „Hafen“ und unter Abschnitt „Vorbereitung“ ein. Füge eine Teilaufgabe hinzu und wähle „Hinzufügen“. Unter „Hafen“ sind die Aufgaben nach Abschnitt gruppiert. Personen oder Teams sind frei eingegebene Bezeichnungen, es gibt keine Konten oder Benachrichtigungen.
3. Der Kreis links erledigt die Aufgabe. Die Meldung nennt den nächsten Termin. „Rückgängig“ stellt den vorigen Stand wieder her. Später lässt sich im Serienverlauf die letzte Erledigung einschließlich nachträglicher Änderungen widerrufen.
4. Über „Projekt teilen“ einen Ausschnitt als JSON herunterladen. In einem zweiten Browserprofil über „Daten & Austausch“ einlesen, Vorschau prüfen, bearbeiten und erneut teilen. Die zurückgegebene Datei im ersten Profil einlesen. Bei parallelen Bearbeitungen pro Aufgabe die lokale oder eingegangene Fassung wählen. Dateien selbst übertragen.
5. Regelmäßig in „Daten & Austausch“ eine Sicherung herunterladen. Die Sicherung lässt sich im leeren Profil nach Vorschau wiederherstellen. Automatische Sicherungen enthalten je nach Speicherplatz bis zu drei vorherige Stände.

## Planen und finden

- Ohne Datum gilt in der Tages-, Wochen- oder Monatsansicht der gewählte Tag. In den übrigen Ansichten entstehen Aufgaben ohne Datum. Relative Angaben zählen ab heute. Eine erkannte Uhrzeit ohne Datum meint heute. „Nächsten Montag“ meint den nächsten Montag ab morgen. „Montag“ kann heute einschließen.
- Beispiele für die regelbasierte Erkennung sind „morgen“, „übermorgen“, „in 3 Tagen“, „19.01.2027“, „19. Januar 2027“, „2027-01-19“, „jeden Mittwoch“, „alle zwei Wochen“, „werktags“ (Mo–Fr), „monatlich“, „am Monatsende“, „jährlich“, „um 9 Uhr“, „14:30“, „P2“, „#Garten“ und „@Team“. Nicht erkannte Teile bleiben als Titeltext stehen. Eine Zeile ergibt eine Aufgabe. Bei mehreren Daten oder mehrdeutigen Angaben vor dem Speichern korrigieren.
- P1 steht für die höchste Priorität. Tage vor heute sind überfällig. Die Zeitachse sortiert nach Uhrzeit und dann Priorität. Im Wochenplan lassen sich Aufgaben ohne Datum und Aufgaben der Woche über „Planen“ verschieben. Die Suche durchsucht auch Notizen und Teilaufgaben. Filter lassen sich mit der Suche kombinieren.
- Im Verlauf stehende Erledigungen werden unter „Erledigt“ angezeigt. Eine Serie hat jeweils genau einen offenen Termin. Der erste reguläre Termin nach heute und nach der Fälligkeit folgt bei Erledigung. Übersprungene Fälligkeiten werden nicht als erledigt verbucht. Monats- und Jahrestermine behalten ihren Kalendertag, falls nötig mit dem letzten verfügbaren Tag. Lokale Uhrzeiten bleiben bei der Zeitumstellung erhalten. Nicht existierende oder doppelte Wandzeiten werden im Formular für die Gerätezone angezeigt. Keine Wecker oder Systembenachrichtigungen.
- Bei einzelnen Ausnahmen bleibt der Rhythmus bestehen. „Diesen und folgende Termine“ übernimmt die angezeigten Werte als Vorlage. Änderungen am Rhythmus oder Datum erzeugen dann einen neuen Anker. Nach Erledigung starten die Teilaufgaben offen.
- N fokussiert die Eingabe, / die Suche und Escape schließt Dialoge. Am schmalen Bildschirm öffnet die Schaltfläche links oben die Navigation. Unter „Hilfe & Darstellung“ stehen Hell, Dunkel, System und erhöhter Kontrast zur Wahl.

## Datenaustausch

**Arbeitsschritte** für Taktplan und Zeitbilanz haben folgendes Format.

```json
{"format":"arbeitsschritte/1","tasks":[{"id":"stabile-ID","title":"Probe","notes":"","due":"2027-01-19","priority":2,"durationMinutes":30,"assignee":"","project":"","done":false}]}
```

Nur id und title sind Pflicht. Für neue Aufgaben gelten als Vorgaben leere Texte und Fälligkeit, P4, 30 Minuten und offen. Die Dauer ist eine ganze Zahl von 1 bis 1440, priority 1 bis 4, due ein lokales YYYY-MM-DD oder leer. Bestehende IDs behalten fehlende optionale Felder. Bei Serien steht die stabile ID für die jeweils aktuelle Fälligkeit. Ein erledigter Rücklauf auf eine lokale Serie löst erst nach Übernahme die Fortschreibung aus. Keine Uhrzeit, Wiederholungsregel, Labels, Schritte oder Historie in diesem Format. Die Anwendung greift nie auf Datenbanken anderer Werkzeuge zu.

**Projektdateien** (aufgabenlotse-projekt/1) enthalten die ausgewählten vollständigen Aufgaben einschließlich Notizen, Vorlage, früherer Termine und ggf. früherer Projektzugehörigkeit. Beim Export und bei der Übernahme speichert das Gerät pro ID den letzten Austauschstand. Es gibt keinen Server und keine Echtzeitsynchronisation. Rückläufe anhand der Vorschau prüfen, besonders bei mehreren Empfängern mit unterschiedlichen Dateiständen. Fehlende Aufgaben lösen keine Löschung aus. Konflikte werden für ganze Aufgaben entschieden. Der Versand erfolgt außerhalb der App. Identische IDs in einer Datei sind unzulässig. Gleicher Titel und Termin unter neuer ID wird als mögliches Duplikat markiert.

**Sicherung** (aufgabenlotse-sicherung/1) ersetzt nach Bestätigung den gewählten Bereich inklusive Projekte, Aufgaben, Verlauf, Vergleichsstände und Kalender. Entwürfe, Darstellung, Freigaben und automatische Vorgängerversionen gehören nicht in die Sicherung.

**ICS** übernimmt Starttag, Uhrzeit, UID und Titel einzelner VEVENT-Einträge. Ortszeit, Gerätezeitzone und UTC werden unterstützt, fremde Zeitzonen, Serien und stornierte Termine ausgelassen. Bei mehrtägigen Ereignissen erscheint der Starttag. Bestehende IDs werden übersprungen. Exportiert werden aktuelle datierte Aufgaben sowie erledigte Serientermine als einzelne Ereignisse in lokaler Zeit, ohne endlose Projektion. Es gibt kein Kalenderkonto.

## Speicher und Datenschutz

Browserdaten liegen unverschlüsselt im Namensraum aufgabenlotse/1/ des jeweiligen Profils. Browser und Dateiort bestimmen die Verfügbarkeit. Lokale HTML-Dateien können je nach Browser isoliert sein. Vor Umzug oder Löschen von Browserdaten sichern. Bei ausgeschaltetem Speicher vor dem Schließen exportieren. Nur vertrauenswürdige eigene Browserprofile und Testursprünge verwenden. Änderungen werden sofort mit Revisionsvergleich und, wenn verfügbar, Web Locks gespeichert. Ohne Tabsperre nur einen Tab bearbeiten. Andere Tabs übernehmen Änderungen über Speicherereignisse, beim Fokussieren und durch Abgleich. Bei veraltetem Formular die Eingaben kopieren, neu öffnen und vergleichen.

Gespeicherte Aufgaben und die zuletzt geschriebene Schnelleingabe je Bereich lassen sich nach Tababbruch wiederfinden. Unbestätigte Bearbeitungsformulare und Diktattranskripte bleiben flüchtig. Bei gleichzeitigen Entwürfen zählt die zuletzt geschriebene Textzeile. Speicherquote des Browsers beachten. Dateien bis 5 MB, höchstens 4000 Aufgaben, 1000 Verlaufseinträge je Aufgabe, 3000 Kalendertermine, 1000 Projekte. Der verfügbare lokale Speicher kann früher erschöpft sein. Bei vollem Speicher wird eine nicht speicherbare Änderung abgewiesen.

**Sprache** startet erst nach „Zustimmen und starten“. Der Browser kann Ton an seinen Anbieter übertragen und zusätzlich nach Mikrofonzugriff fragen. Nur nicht vertrauliche Inhalte verwenden. Stoppen, Transkript bearbeiten, Text übernehmen und erkannte Felder vor der Speicherung prüfen. Ohne unterstützten Dienst die Tastatur nutzen.

**WebMCP** ist standardmäßig aus. Unterstützte Browser zeigen unter „Hilfe & Darstellung“ eine Freigabe. Das Werkzeug aufgabenlotse_termin_pruefen verarbeitet nur die übergebene deutsche Terminangabe und liefert Datum, Uhrzeit, Rhythmus und ggf. einen Folgetermin. Es liest oder schreibt keine Aufgaben. Widerruf in der Hilfe, beim Bereichswechsel oder Neuladen. Kein eingebauter Agent, kein API-Schlüssel. Der GitHub-Link ist die vorgesehene private Projektadresse und erfordert Zugriff.

## Quellen und Lizenzen

Die Funktionsauswahl folgt [Wispr Flow, Eintrag 1](https://wisprflow.ai/notetaker/best-productivity-apps-for-entrepreneurs). Zum Vergleich dient die [Todoist-Hilfe zu wiederkehrenden Daten](https://www.todoist.com/de/help/todoist/features/introduction-to-recurring-dates-YUYVJJAV). Die konkreten Kalenderregeln oben gelten für Aufgabenlotse.

Technische Grundlagen sind [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545.html), [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API), [Chrome WebMCP](https://developer.chrome.com/docs/ai/webmcp/updates?hl=en) und der [Chrome-Leitfaden zu Agentenwerkzeugen](https://github.com/GoogleChrome/modern-web-guidance-src/blob/main/guides/webmcp/agentic-javascript-tools/guide.md). Gestaltung nach den [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/).

Eigenständige Texte, eingebettete SVG-Zeichnungen und Quellcode, Systemschriften des Browsers. Keine Laufzeitbibliotheken und keine eingebundenen fremden Medien. Es wird keine öffentliche Nutzungslizenz eingeräumt. Playwright und Prettier dienten nur der lokalen Entwicklung und sind in der Ausgabe nicht enthalten.
