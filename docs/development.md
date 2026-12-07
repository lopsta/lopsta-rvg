# Entwicklung des UI-Prototyps

Start und Grenzen sind in ../README.md dokumentiert. Die zwei Ansichten teilen ausschließlich einen Feature-Context im Arbeitsspeicher. Lokale Formularentwürfe werden explizit übernommen oder verworfen. Redux ist für diesen begrenzten UI-Prototyp nicht erforderlich.

Das Preload wird vor Electron-Start gebündelt. Browser und Electron verwenden dieselben UI-Komponenten. Vorab generierte Schema-Prüfer und Auswahllabels werden aus dem installierten RVG-Paket abgeleitet; bei dessen Aktualisierung ist `npm run generate:contracts` auszuführen.
