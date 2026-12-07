# IPC im Prototyp

Alle Anfragen laufen über die kanonische `lopsta:ipc`-Bridge. Trusted-Renderer-Prüfung, Rollen-/Typfreigabe, Envelope- und Endpoint-Schemavalidierung gelten auch für die Dateioperationen.

| Route             | Typ     | Aufgabe                                                                     |
| ----------------- | ------- | --------------------------------------------------------------------------- |
| app.runtimeInfo   | QUERY   | Runtime-Metadaten                                                           |
| app.loadSettings  | QUERY   | Validierte App-Einstellungen, zuletzt gespeicherte Dateien, Systemschriften |
| app.saveSettings  | COMMAND | Darstellung und Katalogverwaltung speichern                                 |
| app.saveWorkspace | COMMAND | Abrechnung prüfen und über gewählten Speicherort speichern                  |
| app.openWorkspace | COMMAND | Native Dateiauswahl oder bekannter zuletzt gespeicherter Pfad               |
| app.importCatalog | COMMAND | Native Dateiauswahl, Paketschema-/Registry-Prüfung, AppData-Ablage          |
| app.quit          | COMMAND | Electron beenden; bei ungespeicherten Eingaben normaler Verwerfenschutz     |

Nur `main-window` darf die registrierten Operationen ausführen. Save-Payloads enthalten keine Pfadangabe. Öffnen über einen mitgegebenen Pfad ist nur für zuvor gespeicherte, im Hauptprozess bekannte Dateien zulässig. Jede neue Datei wird durch einen nativen Dateidialog ausgewählt. Dienste geben Abbruch und Datei-/Validierungsfehler kontrolliert zurück. Hauptprozessdienste rufen keine Renderer-Dateien auf.
