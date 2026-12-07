# Datenmodell und Ablage

## Abrechnungsdatei

Eine `.rvg.json`-Datei ist UTF-8-JSON mit `format: "lopsta-rvg-workspace"` und `version: 1`. Sie enthält:

| Feld                | Bedeutung                                                             |
| ------------------- | --------------------------------------------------------------------- |
| `id`                | Stabile UUID der Abrechnung                                           |
| `title`, `caseType` | Anzeigename und Fallart (101/102)                                     |
| `meta`              | Gemeinsame Mandatsmetadaten im RVG-Metadatenvertrag                   |
| `tax`               | Explizite Steuerkonfiguration oder `null`, solange noch nicht gewählt |
| `entries`           | Originale RVG-Logeinträge, höchstens 1.000                            |
| `excludedIds`       | IDs der für diese Abrechnung ausgeschlossenen Komplexe                |

Die Abrechnungsart für Post und Telekommunikation steht in `postTelekommunikation`. Neue Abrechnungen beginnen mit `pauschale`. Bei älteren Dateien ohne dieses Feld und beim Import reiner Logeinträge gilt `einzelnachweis`.

Die Datei speichert weder berechnete Gebühren noch Steuer-/Gesamtsummen. Der vollständige native Pfad gehört nur zum aktuellen App-Zustand und zur Liste zuletzt gespeicherter Dateien. Ein Import darf keine beliebige Schreibadresse festlegen.

Gemeinsame Felder sind `reg-nr`, `mandant` und `auftrag-am`. `mandant` ist ein Objekt mit erforderlichem `name` und optionalen strukturierten Namens- und Anschriftsfeldern. Änderungen im Metadatendialog werden auf alle Komplexe übertragen; `stelle`, `aktenzeichen` und `rubrum` bleiben lokal am jeweiligen Komplex. Unveränderte zusätzliche Paketfelder bleiben beim Bearbeiten erhalten. Der Dateileser verwirft unbekannte Dateiversionen. Beim Öffnen werden Logeinträge der Version 0-1-3 im Speicher umgestellt. Reine Paket-Logarrays haben einen getrennten Importdialog mit derselben Umstellung.

Das Metadatenformular beschränkt sich auf Mandant, Registernummer, Auftragsdatum und dieselbe Steuerbehandlung wie beim Anlegen einer Abrechnung (Umsatzsteuerpflicht mit Satz oder Steuerbefreiung mit Grund). Metadaten und Steuerkonfiguration werden gemeinsam validiert und übernommen; Abbrechen verwirft beide Entwürfe. Zusätzliche Namens- und Anschriftsfelder bleiben im Datenmodell erhalten, werden im Formular jedoch nicht angeboten oder neu befüllt. Bereits gespeicherte Werte bleiben unverändert erhalten.

## App-Einstellungen

`app.getPath("userData")/appsettings.json` enthält Version 1, importierte deklarative RVG-Kataloge, die IDs ausgesonderter Kataloge, Identifikation/Gültigkeitsbeginn gelöschter Kataloge sowie Schriftfamilie und Schriftgröße. Mitgelieferte Kataloge werden unverändert aus `@lopsta/rvg` geladen. Ein gelöschter oder ausgesonderter für das Auftragsdatum benötigter Katalog wird nicht still durch einen älteren ersetzt.

`recent-workspaces.json` speichert höchstens 30 zuletzt gespeicherte Dateien mit Pfad, Mandant, Registernummer und UTC-Zeitstempel. Wiederöffnen liest die tatsächliche Datei erneut; es wird kein alter Dokumentinhalt aus dieser Liste rekonstruiert. Die Windows-Schriftliste wird zur Laufzeit gelesen und nicht als Ersatz für die Systeminstallation gespeichert.

## Integrität

Desktop-JSON-Dateien sind auf 10 MB begrenzt. Jede Datei wird über einen offenen Handle gelesen und auf Größe/JSON-Struktur geprüft. Paketdaten werden mit generierten Paket-JSON-Schemas validiert, Kataloge zusätzlich mit der öffentlichen Registry. Die App validiert Hüllformat, Auswahlreferenzen und die Beschränkung auf eine Grundgebühr.

Schreibvorgänge legen eine eindeutige temporäre Datei im selben Zielverzeichnis an und ersetzen die alte Datei erst durch anschließendes Umbenennen. Schreibfehler lassen den alten Stand bestehen. Speicherrückmeldungen setzen den Änderungsstatus nur zurück, wenn während des Speichervorgangs keine neuere Bearbeitung erfolgt ist. Es gibt keine behauptete automatische Datensicherung; der Benutzer kann seine Abrechnungsdateien regulär sichern. Bei Kataloglöschung bleibt eine kleine Metadatenreferenz zur Erkennung fehlender Rechtsstände erhalten, jedoch kein Gebührenkatalog.

Zeitangaben in RVG-Eingaben bleiben lokale Minutenwerte entsprechend dem Paketvertrag. Die Zuletzt-gespeichert-Liste verwendet UTC-ISO-Zeitstempel. Optionale Eigenschaften werden ausgelassen; leere Listen und der ausdrückliche Anteilsbetrag null Euro behalten ihre Bedeutung.

## Vertrag 0.1.6

Logeinträge müssen `META.schema-version: "0-1-6"` tragen. Für Dateien aus 0-1-3 werden die beiden Richtungen in Kostenarten zusammengeführt. Das Pflichtfeld `tax` enthält eine Steuerkonfiguration oder ausdrücklich `null`; `null` verhindert die Berechnung bis zur Auswahl. Fehlende Pflichtfelder werden abgelehnt. Eine neue Abrechnung zeigt die Vorbelegung 19 % im Dialog; sie ist änderbar. Unvollständige Steuerbefreiungsgründe und ungültige Sätze werden nicht gespeichert.
