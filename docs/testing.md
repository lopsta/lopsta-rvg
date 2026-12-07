# Prüfungen für v0-0-4

Die Tests prüfen die Anwendung gegen das installierte `@lopsta/rvg@0.1.6`. Die Testkonfiguration begrenzt die parallele Ausführung auf zwei Prozesse; Testumfang und Zeitlimits bleiben unverändert.

- Fachliche Abnahme: feste Sollbeträge für Grundgebühr, Verfahrenseintrag, Termin und Verfahrenskomplex in Straf- und OWi-Sachen; Prüfung innerhalb jedes Tabellenabschnitts statt globaler Textsuche.
- Darstellung 0.1.6: gemeinsame Kostenarten, genau eine Zwischensumme je Kostenart, ein Komplexabschluss, Ausblenden von Kostenarten mit Nullsumme, Verfahren ohne Reisezeilen, vollständige kompakte Komplexvorschau, Teilviews und unveränderte A4-Paketvorschau mit Standardspaltenbreiten.
- Paketgrenzen: Eingabeschema 0-1-6 und Billing 0-1-6, gültige Neuanlage für Straf-/OWi-Sachen, Ablehnung alter Daten, unveränderte Rohdaten und unveränderte JSON-/XML-Exporte und konsistente Dokument-/HTML-Darstellung.
- Vertrag 0.1.6: Grundgebühr mit abgeleitetem Zeitraum, Teilabrechnung ohne Gebühr des ausgeschlossenen Verfahrens, gewichtete und unabhängige Scores, Fahrtkosten nach Kostenart, Parkkosten und Anteilsbetrag, elektronische Dateien/Datenträger mit Papiermindestbetrag, Steuerbefreiung und Steuerkonfiguration im Dateiformat.
- Vertragsgrenzen: strukturierte Mandanten, erforderliche Workspace- und Einstellungsfelder sowie eindeutige Kostenkategorien.
- Nr. 4141: stufenabhängige Alternativen und Entfernen der Gebühr. Nr. 5115: ausdrückliche Mitwirkung und Datumsangaben, bedingte Pflichtfelder, Erhalt vorhandener Tatsachen beim Bearbeiten.
- Formulare: transaktionale Änderungen und Abbruch, Umschalten der Score-Modi ohne unzulässige Mischfelder, Datenträgererfassung, Kostenvalidierung und eigene Tabellen je Verfahrens- und Terminkomplex. Komplexvorschauen zeigen ausschließlich den ausgewählten vollständigen Komplex.
- Desktop und Sicherheit: echte temporäre JSON-Dateien, Schreibfehler ohne Datenverlust, Dateidialogabbruch, Wiederöffnen, Katalogimport, gespeicherte Einstellungen, IPC-Berechtigungen, BrowserWindow-Hardening und gebündeltes Preload.
- Electron-Smoke: produktiv gebautes Dashboard, Registerkarte Erfassung mit tatsächlich gerenderter Verfahrenseintragsvorschau und exakt Gebühren/Auslagen, zwei Zwischensummen und einem Netto-/USt.-/Brutto-Abschluss, Wechsel zur Gebührenberechnung mit sichtbaren Summen, A4-Dokumentvorschau, Runtime-/Settings-IPC und tatsächlich installierte Windows-Schriften. Der Test verwendet ein isoliertes temporäres Profil.

## Ausführen

Vom Prototypordner:

```powershell
npm run test
npm run lint
npm run format:check
npm run test:e2e
npm run cosmos:full
```

Unter Windows kann eine eingeschränkte Prozess-Sandbox den Electron-GPU-/Rendererstart verhindern. Der native Smoke-Test benötigt dann eine Ausführung außerhalb dieser Sandbox. Der Build meldet weiterhin einen Renderer-Chunk über 500 kB; dies ist eine Größenwarnung und kein Buildfehler.

Prüfberichte werden für den jeweiligen Quellstand neu erzeugt. Der Paket-Release und die App-Integration legen ihre Nachweise im Paketordner unter `artifacts/` ab.

## DOCX-Export

`DocxExport.test.jsx` prüft den echten OOXML-Container, ausgewählte Komplexe, bearbeitbare Tabellen, Seitenumbrüche, Tabellenköpfe, Schrift, Spaltenfolge, Sonderzeichen und die Summen mit und ohne Umsatzsteuer. `ExportDialog.test.jsx` prüft den Download mit DOCX-Dateiname und MIME-Typ sowie asynchrone Fehler im Dialog.

Zur visuellen Abnahme können die DOCX-Tests mit `DOCX_QA_DIR` ausgeführt werden. Sie schreiben je eine Beispieldatei mit und ohne Umsatzsteuer. Die OOXML-Prüfungen zählen die Komplex- und Übersichtsseiten getrennt und prüfen, dass die optionale Gesamtrechnung einen eigenen Seitenbeginn erhält.

## Unabhängige Komplexsummen und optionale Gesamtrechnung

Komponententests prüfen die separate rechte Filterspalte, Ein-/Ausblenden mit erhaltenen Filterwerten, „Gesamtsumme anzeigen“, die zunächst fehlende Gesamtrechnung und unveränderte Komplexsummen beim Umschalten. HTML und DOCX werden mit und ohne Umsatzsteuer und Gesamtrechnung, bei einem oder mehreren Komplexen sowie leerer Auswahl geprüft. Der Electron-Smoke aktiviert den Schalter in der echten Oberfläche und kontrolliert das separate Gesamtrechnungsblatt außerhalb aller Komplexe. Rundungs- und Auswahlunabhängigkeit der Komplexsummen werden im nativen Paket geprüft.
