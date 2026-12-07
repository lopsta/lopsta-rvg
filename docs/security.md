# Sicherheitsgrenzen

Electron verwendet contextIsolation, deaktivierte Node-Integration und aktivierte Sandbox. Das Preload ist eine einzelne gebündelte Datei. Navigation, Popups und Berechtigungen bleiben eingeschränkt.

Importierte Logeinträge werden gegen die Paketschemas geprüft, bevor sie den Arbeitsstand ersetzen. Logeinzeldateien sind auf 5 MB, ein Bestand auf 1.000 Einträge begrenzt. Desktop-Dateien und Einstellungen sind auf 10 MB begrenzt. Abrechnungsdateiversionen, doppelte Grundgebühren und unbekannte Auswahl-IDs werden geprüft. Katalogimporte durchlaufen vollständige generierte Paketschemas und die öffentliche Registry-Validierung. Generierte Validatoren vermeiden dynamische Codekompilierung im Renderer.

Native Dateioperationen erfolgen ausschließlich im Hauptprozess über zentral autorisierte IPC-Endpunkte. Speicherpfade werden durch Dateidialoge bestimmt und im Hauptprozess gehalten. Der Renderer hat keine freie Lese-/Schreib-API. JSON wird in eine eindeutige temporäre Datei im Zielverzeichnis geschrieben und erst danach umbenannt; ein Fehler beim Schreiben erhält die vorige Datei. Unbekannte Dateiversionen werden abgelehnt. Daten sind lokal unverschlüsselt; eine automatische Sicherung oder Migration wird nicht behauptet.

Die Schriftliste stammt aus einem festen, versteckt gestarteten PowerShell-Aufruf der Windows-Schriftensammlung. Es werden keine Rendererwerte in Befehle eingesetzt. Dokumentvorschauen rendern Paketdaten als React-Text; HTML-Dateien stammen aus dem öffentlichen Paketexporter. Es wird kein Export-HTML nachträglich umgeschrieben.

Native Schließvorgänge fragen bei ungespeicherten Änderungen nach, bevor diese verworfen werden. Testläufe verwenden ein separates temporäres Electron-Profil.
