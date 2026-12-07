# UI-Gestaltung

Verbindliche Grundlage ist das Lopsta Renderer Manifest v002. MUI-Komponenten, zentrale Theme-Tokens, Lopsta Rot, die 50-px-Navigationsleiste und kontrollierte Workbench-Panels bestimmen die Oberfläche. Icons werden ausschließlich als lokale Wrapper aus dem Cosmos-Katalog eingebunden.

Die HTML-Gebührenvorschau ist ein technisch erforderlicher, über MUI Box erzeugter Iframe ohne Skriptberechtigung. Sie zeigt unverändert den HTML-Export des RVG-Pakets. Auch der versteckte Dateiauswahleingang wird über MUI Box erzeugt.

DateTime-Felder sind im Prototyp Textfelder mit sichtbarer Formatangabe und Paketvalidierung; native date/time-Inputs werden nicht verwendet. Ein interaktiver Kalender würde über MUI X ergänzt.
