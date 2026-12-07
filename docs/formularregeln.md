# Formularregeln des Prototyps 0.0.4

Grundlage ist der Vertrag von `@lopsta/rvg@0.1.6`: JSON-Schemas, Codelisten, Mappingtabellen, `src/billing/index.js`, `src/billing/owi.js` und Paketdokumentation. Externe Referenzen: [§ 14 RVG](https://www.gesetze-im-internet.de/rvg/__14.html) und [Vergütungsverzeichnis, Teile 4, 5 und 7](https://www.gesetze-im-internet.de/rvg/anlage_1.html). Die Auswahlregeln unten beschreiben die Umsetzung in dieser Oberfläche; sie sind kein eigenständiger vollständiger RVG-Rechner.

## Formularmatrix

| Komplexart             | Gebührenmerkmale                                                                                                                          | Zusätzliche Tabs                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Grundgebühr Straf      | Verfahrenszuordnung, Haft, Pflichtverteidigung, Wahlanwaltsermessen                                                                       | —                                  |
| Grundgebühr OWi        | Verfahrenszuordnung, Pflichtverteidigung, Wahlanwaltsermessen                                                                             | —                                  |
| Verfahren Straf        | Stufe; Gericht nur erster Rechtszug/Wiederaufnahme; Haft, Verteidigungsart; stufenspezifische Details                                     | Auslagen, Metadaten                |
| Verfahren OWi          | Stufe, Verteidigungsart; Geldbuße/Grundlage nur für geldbußenabhängige Stufen; zusätzliche Tatbestände                                    | Auslagen, Metadaten                |
| Hauptverhandlung Straf | erster Rechtszug/Berufung/Revision; Gericht nur erster Rechtszug; Zeiten, Verteidigungsart, Haft; Unterbrechungen bei Pflichtverteidigung | Fahrtkosten, Tagegelder, Metadaten |
| Sonstiger Termin Straf | Stufe, 4102-Terminart; Wiederaufnahme/Vollstreckung mit eigenen Gebührenregeln                                                            | Fahrtkosten, Tagegelder, Metadaten |
| Hauptverhandlung OWi   | erster Rechtszug/Rechtsbeschwerde/Wiederaufnahme; ggf. Geldbuße                                                                           | Fahrtkosten, Tagegelder, Metadaten |
| Sonstiger Termin OWi   | Verwaltungsverfahren: Gericht/Polizei/Behörde; erster Rechtszug/Wiederaufnahme: gerichtlicher Termin                                      | Fahrtkosten, Tagegelder, Metadaten |
| Einzeltätigkeit        | eigene Tätigkeitscodeliste, Beschreibung, Verteidigungsart; bei Straf-Code 501 Anspruchsart und Gegenstandswert                           | Auslagen, Metadaten                |

Grundgebühren und Einzeltätigkeiten benötigen keine eigene Stufen- oder Gerichtszuordnung. Neue Einträge enthalten diese Felder daher nicht. Vorhandene importierte Kontextangaben bleiben für einen verlustfreien Import erhalten. Die Liste bezeichnet die Grundgebühr als einmalige Einarbeitung.

## Stufen und besondere Fälle

- Straf-Berufung: Landgericht ohne Gebührenunterscheidung nach Spruchkörper; keine Gerichtsgruppenauswahl.
- Straf-Revision: OLG/BGH ohne Gebührenunterscheidung; tatsächliche Gerichtsbezeichnung in Metadaten.
- Wiederaufnahme Straf: die Gerichtsgruppe des ersten Rechtszugs ist für die Ableitung erforderlich. Verfahren zusätzlich mit Abschnitt der Wiederaufnahme (4136–4139), Termin mit eigener Regel (4140).
- Strafvollstreckung: Verfahren mit Art der Vollstreckung; Termin mit ausdrücklich zugeordnetem passenden Verfahren. Die Vollstreckungsart stammt ausschließlich aus dem zugeordneten Verfahren.
- Zusätzliche Verfahrensgebühren: Nr. 4141 mit einer Auswahl aus den stufenabhängigen Alternativen des Pakets oder „Keine Gebühr“. Bei Nr. 5115 werden Grund, Mitwirkung und Termindaten ausdrücklich erfasst. Einziehung mit Wert; Strafverfahren zusätzlich Adhäsion, Privatklageeinigung und StrRehaG. Nur passende Erledigungsgründe werden angeboten. Die abschließende Berechnung/Diagnose erfolgt im Paket.
- OWi: Geldbußenbetrag und Bemessungsgrundlage in Verwaltungsverfahren, erstem Rechtszug und Wiederaufnahme; außerhalb der Verwaltungsbehörde nur zuletzt festgesetzte Geldbuße. Rechtsbeschwerde ohne Geldbußenfeld. Vollstreckung/Gnade als Verfahren nach der Paketzuordnung zu 5200.
- Hauptverhandlung und sonstiger Termin werden beim Anlegen getrennt gewählt. Eine Hauptverhandlung bietet keine Auswahl „richterliche Vernehmung“ oder „Haftprüfung“. OWi kennt keine Haft- oder Längenzuschläge des Teils 4.
- Unterbrechungen: positive Dauer, innerhalb des Termins, keine Überschneidung; Verantwortlichkeit des Anwalts und Anordnung konkreter Dauer/Fortsetzung werden gespeichert.
- Beim Stufenwechsel werden Kontextbezug und Erledigung zurückgesetzt, nicht mehr passende Gerichts-/Geldbußen-/Spezialfelder entfernt und verbleibende stufenabhängige Optionen angepasst. Die Änderung bleibt bis „Übernehmen“ verwerfbar.

## Ermessen

Fünf Unterscores: Umfang, Schwierigkeit, Bedeutung, Einkommens- und Vermögensverhältnisse, besonderes Haftungsrisiko. Die fünf Kriterienslider verwenden die sieben originalen Paket-Presets (0, 30, 40, 50, 62,5, 80, 100). Nur der unabhängige Gesamtscore bleibt frei in Schritten von 0,5 einstellbar. Fehlende Unterscores starten im Dialog bei 50 als Vorschlag; Abbrechen verändert die gespeicherten Daten nicht.

`@lopsta/rvg@0.1.6` verlangt einen expliziten Modus. `unabhaengig` speichert ausschließlich `score-total`; `gewichtet` speichert die fünf Kriterien ohne Gesamtwert. Das Paket berechnet die Gewichtung mit 40/30/10/10/10 Prozent. Bei Pflichtverteidigung wird der Dialog nicht angeboten; vorhandene gültige Angaben bleiben für einen späteren Wechsel erhalten.

## Kosten und Metadaten

- Kfz, andere Verkehrsmittel, Parkkosten und weitere Geschäftsreiseauslagen werden jeweils in einer eigenen Liste erfasst. Ein Anteilsbetrag (auch null Euro) ersetzt die Einzelberechnung. Beim Ausschalten stehen die gespeicherten Positionen wieder zur Verfügung.
- Unter „Gebührenberechnung → Berechnungsumfang“ gilt die Wahl der Postauslagen für eine Angelegenheit. Nr. 7001 fasst die erfassten Belege zu einer Position mit Anlage zusammen. Bei Nr. 7002 berechnet das Paket die Pauschale.
- Allgemeine Auslagen: Post/Telekommunikation, Papierkopien einschließlich Einverständnis für Alternative 004, elektronische Arbeitsgänge für Dateien oder echte Datenträger einschließlich optionaler Papierdigitalisierung, Aktenversendung, sonstige Kosten.
- Stelle, Stellenart, Aktenzeichen und Rubrum stehen ausschließlich im Metadatentab. Terminzeiten bleiben wegen ihrer Berechnungsrelevanz im Gebührenformular. Die Grundgebühr hat keinen Metadatentab und keine eigene Leistungszeit. Ihre verpflichtende Verfahrenszuordnung (`CORE.context-ref`) steht im Gebührenformular; das Paket leitet den Zeitraum daraus ab. Gemeinsame Mandatsdaten bleiben im Paketdatensatz erhalten. Ältere importierte Angaben bleiben bis zur Bearbeitung erhalten; beim Übernehmen der Grundgebühr entfallen eigene Kontextmetadaten und Leistungszeit.
- Vorschauen werden aus der vollständigen Berechnung gefiltert. Die separate Anzeige eines Termins verändert dadurch weder dessen Verfahrensbezug noch die Gruppierung nach 4102.
- Besteht der dargestellte Komplex ausschließlich aus Einzeltätigkeiten, lautet seine Überschrift „Einzeltätigkeit“ bzw. „Einzeltätigkeiten“, unabhängig von einem vorhandenen Verfahrenskontext. Auch die Einzelüberschrift erhält keinen Stufenzusatz. Dies gilt einheitlich für Vorschau, Gesamtrechnungsübersicht, HTML und Word; `scripts/patch-rvg-single-activity-headings.js` korrigiert dazu die gemeinsame Paketdarstellung bei Installation und Vertragsgenerierung.

## Geltungsbereich

- Bei der strafrechtlichen Einzeltätigkeit „Beistandsleistung bei Vernehmung, Hauptverhandlung, Anhörung oder Augenschein“ (Code 104) erscheint neben „Auslagen“ ein eigener Reiter „Fahrtkosten“ mit dem vollständigen Erfassungsformular. Vorhandene Fahrtkosten bleiben auch nach einem Tätigkeitswechsel bearbeitbar. Tagegelder werden hier nicht angeboten.
- `scripts/patch-rvg-single-activity-travel.js` erweitert lokal den Vertrag von `@lopsta/rvg@0.1.6`: Das Straf-Einzeltätigkeitsschema übernimmt das vorhandene Fahrtkostenschema; die Ergebniskategorien für Einzeltätigkeiten enthalten zusätzlich Fahrtkosten. Berechnung, Summen und Exporte verwenden weiterhin die Paketfunktionen, ohne zusätzliche Terminsgebühr. Der versionierte Patch läuft bei Installation und Vertragsgenerierung; bei Paketupdates muss er geprüft werden. Dateien mit diesen Fahrtkosten benötigen auch beim Import diese Erweiterung.
- Die automatische Anrechnung bei Wechsel der Verteidigungsart/Beauftragung und alle seltenen Sonderkonstellationen sind nicht vollständig in der Oberfläche umgesetzt. Nicht dargestellte importierte Felder bleiben erhalten.
- Bereits andernorts abgerechnete Grundgebühren/Tatidentität, tatsächliche Entstehungsvoraussetzungen und passender Rechtsstand müssen fachlich feststehen. Die Oberfläche ist keine vollständige Prüfung aller RVG-Tatbestände.
- Kategorien-, Netto-, Umsatzsteuer- und Bruttosummen stammen aus der öffentlichen Paketberechnung. Die Steuerkonfiguration gilt für die gesamte Auswahl und wird in der Abrechnungsdatei gespeichert.

- Nur Verfahrensgebühren (Typ `002`) dürfen ein offenes Leistungsende haben. Das leere Feld wird als fehlendes `CORE.leistungszeit.ende` gespeichert. Für den Graphen gilt der nächste strikt spätere Verfahrensbeginn derselben Fallart, andernfalls das heutige lokale Datum (23:59). Erfasste Enddaten bleiben unverändert; die Abrechnung zeigt die Leistungszeit nur bei vollständig erfasstem Zeitraum.
