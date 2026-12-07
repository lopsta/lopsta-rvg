# Lopsta RVG · Prototyp v0-0-4

Electron- und Browseroberfläche für `@lopsta/rvg@0.1.6`. Das Paket liefert Graph, Gebührenberechnung, Summen und Exporte. Die Anwendung enthält keine eigenen Gebühren- oder Steuerformeln.

## Installation und Start

Im Prototypordner mit Node.js 24 ab 24.15.0 oder Node.js 26:

```powershell
npm ci
npm start
```

Das Lockfile und das geprüfte RVG-Paketarchiv liegen im Prototypordner. Mit `npm run make` entsteht der Windows-x64-Installer im Ordner `release`.

Entwicklungsmodus mit Live-Aktualisierung: `npm run dev`. Browser-Vorschau: `npm run dev:browser` auf http://127.0.0.1:5175. Dateiablage, AppData-Einstellungen, Systemschriften und Beenden benötigen Electron.

## Darstellung

Die Bildschirmtabelle zeichnet direkt `komplexe[].groups[]` aus dem Presentation Model `0-1-6`: Positionen je Kostenart, genau eine `group.subtotal` und ein Abschluss aus `complex.summary.rows` mit Netto, Umsatzsteuer und Brutto. Quellkontexte in `complex.sections` erzeugen keine weiteren Tabellen oder Summen. Kostenarten mit einer Zwischensumme von null erscheinen im Paketmodell 0-1-6 nicht in der Tabelle.

Die Komplexvorschau zeigt den vollständigen Komplex des aktiven Eintrags. Verfahren und zugeordnete Grundgebühr erscheinen gemeinsam, Termine behalten ihre eigenen Komplexe. Die Auswahl verändert keine bereits berechneten Summen. Ausgeschlossene Einträge werden vor der Paketberechnung ausgewählt und erscheinen nicht in der Vorschau. Die Filter stehen in einer eigenen rechten, ein- und ausblendbaren Spalte. Die Auswahl der abzurechnenden Einträge bleibt links. Filterwerte bleiben beim Ausblenden erhalten. „Gesamtsumme anzeigen“ ist zunächst ausgeschaltet und ergänzt auf Wunsch eine Gesamtrechnung, auch bei nur einem Komplex. Diese Ansichtsoption gilt gemeinsam für Positionen, Dokumentvorschau und HTML-/DOCX-Export; beim Öffnen einer anderen Abrechnung wird sie zurückgesetzt.

Druckvorschau und HTML-Download verwenden die Paketdarstellung mit Spaltenbreiten 60/8/15/17 statt gleich breiter Spalten. Die lokale Distribution 0.1.6 ist in package.json und im Lockfile fest gebunden.

## Eingabevertrag 0-1-6 und Berechnungsvertrag 0-1-6

- Neue Datensätze und Demo verwenden `META.schema-version: "0-1-6"`. Generierte Validatoren und Codelisten stammen aus dieser Paketversion.
- Grundgebühr: ausschließlich Gebührenmerkmale und eine verpflichtende Verfahrenszuordnung unter „Gebühren“, ohne eigene Metadaten oder Leistungszeit. Das Paket übernimmt den Zeitraum des zugeordneten Verfahrens. Zuerst muss ein Verfahren angelegt werden; dieses kann nicht gelöscht werden, solange die Grundgebühr davon abhängt.
- Ermessen: unabhängig gewählter Gesamtscore oder fünf gewichtete Kriterien. Die App speichert nur die Felder des gewählten Modus; das Paket berechnet den gewichteten Gesamtscore.
- Fahrtkosten werden nach Kfz, anderen Verkehrsmitteln, Parkkosten und weiteren Geschäftsreiseauslagen erfasst. Ein expliziter Anteilsbetrag ersetzt die Einzelkosten. Beim Öffnen und Importieren von Daten aus 0-1-3 werden beide Richtungen zusammengeführt und Parkkosten übernommen.
- Elektronische Überlassungen: einzelne Arbeitsgänge für Dateien oder Datenträger, einschließlich Datenträgerart, Anzahl und Dateien je Datenträger; optional Papierdigitalisierung mit Einverständnis und Seitenzahlen.
- Steuerbehandlung: bei neuen Abrechnungen sichtbar vorbelegt mit 19 %, unter „Gebührenberechnung“ änderbar. Steuerbefreiung verlangt einen Grund. Importierte Logeinträge enthalten keine Steuerentscheidung; diese muss anschließend ausdrücklich gewählt werden.
- Vorschau: eine Tabelle je Abrechnungskomplex mit Kostenart-Zwischensummen und einem Netto-/USt.-/Brutto-Abschluss. Die kompakte Vorschau zeigt ausschließlich den vollständigen ausgewählten Komplex.
- Dokumentansicht: A4-Paketdarstellung in einem isolierten Frame. Ohne Umsatzsteuer wird ausschließlich die Gesamtsumme mit dem Nettobetrag und Abstand davor angezeigt. HTML-, DOCX-, JSON- und XML-Export verwenden dieselbe Auswahl und Steuerkonfiguration. Die optionale Gesamtrechnung beginnt in HTML und DOCX auf einem eigenen Blatt außerhalb sämtlicher Komplexe. JSON und XML enthalten stets die vollständigen berechneten Summen; die Ansichtsoption verändert keine Berechnungsdaten.
- Word-Export: Im Exportdialog „DOCX · Gebührenberechnung“ auswählen. Der Download enthält bearbeitbare A4-Tabellen, einen Seitenbeginn je Komplex und wiederholte Tabellenköpfe bei Seitenumbrüchen. Spaltenfolge, Schrift und Schriftgröße werden übernommen. Der Export läuft lokal in Browser und Electron; Word wird nur zum Öffnen der Datei benötigt. PDF ist weiterhin nicht verfügbar.

## Dateiformat

Abrechnungsdateien verwenden das App-Hüllformat Version 1. `tax` ist ausdrücklich enthalten: als Steuerkonfiguration oder `null` bis zur Auswahl. `excludedIds` enthält die ausgeschlossenen Eintrags-IDs. Mandanten verwenden die strukturierte Form `{ name: "…" }` mit optionalen Zusatzfeldern. Berechnete Beträge gehören ausschließlich zum Paketergebnis.

Eingaben und Graph verwenden `0-1-6`; Billing und Darstellung verwenden `0-1-6`. Das Paket berechnet Netto, Umsatzsteuer und Brutto unabhängig je Komplex und summiert diese Ergebnisse für die Gesamtrechnung. Es verteilt keine globalen Rundungsreste auf einzelne Komplexe. Für Nr. 4141 VV RVG genügt die Auswahl der zur Verfahrensstufe passenden Alternative. Der Bearbeiter prüft die Voraussetzungen. Beim Öffnen älterer Strafabrechnungen mit Erledigungsangaben zeigt die App die bisherigen Angaben zur Prüfung und übernimmt die Auswahl in eine neue Datei. In Bußgeldsachen fragt die App für Nr. 5115 weiterhin Mitwirkung und Termindaten ab.

## Prüfung

```powershell
npm run generate:contracts
npm run test
npm run lint
npm run format:check
npm run build
npm run test:e2e
npm run cosmos:full
```

Der Electron-Smoke verwendet ein isoliertes temporäres Profil. Details: [Datenmodell](docs/data-model.md), [Formularregeln](docs/formularregeln.md), [Tests](docs/testing.md).
