# Aufbau des Prototyps v0-0-4

Zentral geroutete Ansichten: Dashboard, Erfassung, Gebührenberechnung/Dokument, Einstellungen. Der BillingContext hält den aktuellen Arbeitsstand, Auswahl, Dateipfad und Einstellungen; Formularentwürfe bleiben lokal und verwerfbar.

Öffentliche Funktionen von `@lopsta/rvg` erzeugen Graph, Katalogauswahl, Gebührenpositionen, Präsentationsmodell und Exporte. Das Paket liefert die vollständige Darstellungshierarchie `komplexe[].groups[]` mit Kostenart-Zwischensummen und `complex.summary.rows`; die App zeichnet diese Gruppen und den einmaligen Abschluss direkt, ohne eine eigene Kategorienliste oder fachliche Neugruppierung. Jeder Termin ist ein eigener Terminkomplex mit eigener Tabelle und beginnt in der A4-Vorschau auf einer neuen Seite. Verfahrensbezüge verbinden keine Druckseiten. Jeder Komplex erhält im Billing seine eigenen `summen` (Netto/USt./Brutto), ausschließlich aus seinen Positionen. Die Rechnungssummen addieren diese Komplexsummen; eine globale Steuerverteilung auf Komplexe gibt es nicht. `invoiceSummary` liefert den separaten Abschluss für die Gesamtrechnung. Die App führt keine eigene RVG-Berechnung ein. Vorschauen übernehmen ausschließlich die ausgewählte Paketberechnung und erhalten deren Gruppierungen/Verfahrensbezüge. Aktueller Funktionsumfang und Grenzen: [README](../README.md).

Die Electron-Hauptprozessschicht besitzt Dateisystemzugriff und native Dialoge. `src/shared/workspace.js`, `entries.js`, `validation.js` und `settings.js` definieren gemeinsame App-Validierung bzw. verwenden generierte Paketvalidatoren. Desktop-Funktionen sind über registrierte, validierte IPC-Endpunkte erreichbar. Dateipfade werden im Hauptprozess nach Dateidialogen gehalten; der Renderer kann keine beliebigen Schreibpfade vorgeben.

Abrechnungen sind UTF-8-JSON-Dokumente mit `format: lopsta-rvg-workspace`, `version: 1`, stabiler UUID, Titel/Fallart, gemeinsamen Metadaten, RVG-Logeinträgen, `tax` und `excludedIds`. Reine Logarrays im Vertrag 0-1-6 werden über einen gesonderten Import übernommen. Unbekannte Abrechnungsdateiversionen werden abgewiesen, nicht stillschweigend migriert. App-Einstellungen und zuletzt gespeicherte Dateien werden getrennt im Electron-userData-Verzeichnis gespeichert. Gelöschte Kataloge hinterlassen nur Identifikation und Gültigkeitsbeginn, um eine stille Ersatzberechnung zu verhindern.

## Entwicklungsserver

Vite lädt das lokal entwickelte ESM-Paket `@lopsta/rvg` direkt; es ist von `optimizeDeps` ausgeschlossen. Die App bindet die geprüfte lokale Distribution 0.1.6 ein. `optimizeDeps.force` erneuert beim Start die Modul-URLs. Nach einer Paketinstallation muss ein bereits laufender Entwicklungsserver neu gestartet werden, damit er ausschließlich die installierten Module verwendet.

## DOCX-Ausgabe

Der bedarfsweise geladene Exporter `model/docx.js` übernimmt ausschließlich das intern erzeugte Dokument-HTML aus `billingHtml`. Er überträgt dessen Metadaten, Positionen und bereits berechnete Summen in native OOXML-Absätze und Tabellen über `docx@9.6.1`. Die Datei enthält keine HTML-AltChunks und benötigt zur Erzeugung weder Office noch einen externen Dienst. Der Exportdialog wartet auf die Binärdatei und zeigt Fehler an, bevor ein Download gestartet wird.

## Filter und Gesamtrechnung

`CalculationWorkspace` trennt links die Eintragsauswahl, mittig die Vorschau und rechts die ein-/ausblendbaren Filter. Die Filter ändern nicht die Abrechnungsauswahl. Der BillingContext hält `showGrandTotal` als Ansichtsoption, standardmäßig `false` und beim Öffnen einer Abrechnung zurückgesetzt. Dokumentvorschau und Exportdialog geben diese Option unmittelbar an das Paket weiter.

`@lopsta/rvg` erzeugt mit `showGrandTotal: true` eine eigene `section.invoice-summary` nach allen Komplexen. Sie enthält Fallmetadaten, eine Übersicht der Komplexsummen und den Rechnungsabschluss. Die Bildschirmdarstellung behält auch in schmalen Vorschaufenstern ihre A4-Breite und scrollt horizontal, statt Betragsspalten zusammenzudrücken. Der Seitenbeginn liegt vor der Gesamtrechnung; kein Komplex enthält abrechnungsweite Summen. Bei leerer Auswahl entsteht keine Gesamtrechnungsseite. Steuerfreie Zusammenfassungen kommen ebenfalls direkt aus dem Paket. Die App verändert weder Summenzeilen noch HTML nachträglich. Der DOCX-Exporter bildet diese native Dokumentstruktur inklusive Seitenwechsel ab.
