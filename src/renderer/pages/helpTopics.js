export const helpTopics = [
  {
    id: "einstieg",
    title: "Die erste Abrechnung",
    intro:
      "Mit Lopsta RVG erfassen Sie Tätigkeiten und Auslagen eines Straf- oder Bußgeldmandats. Aus diesen Eingaben und dem zum Auftrag passenden Gebührenkatalog erstellt das Programm eine Gebührenberechnung.",
    sections: [
      [
        "1. Mandat anlegen",
        "Öffnen Sie im Dashboard „Abrechnung hinzufügen“. Geben Sie Mandant, Registernummer und Auftragsdatum ein, wählen Sie die Fallart und legen Sie die Abrechnungsdatei an. Verwenden Sie dafür die Desktop-App.",
      ],
      [
        "2. Eine Tätigkeit erfassen",
        "Für ein Strafmandat mit einem Ermittlungsverfahren wählen Sie in der Erfassung „Erstes Blatt hinzufügen“ und als Position „Verfahren“. Stellen Sie die Verfahrensstufe ein, tragen Sie den Leistungsbeginn ein und wählen Sie „Übernehmen“. Ein laufendes Verfahren darf ein offenes Ende haben.",
      ],
      [
        "3. Weitere Positionen ergänzen",
        "Gehört eine Grundgebühr zur Abrechnung, fügen Sie diese als eigene Position hinzu und wählen das eben angelegte Verfahren. Einen späteren Hauptverhandlungstag erfassen Sie ebenfalls als eigene Position mit Datum, Beginn und Ende.",
      ],
      [
        "4. Ergebnis prüfen und ausgeben",
        "Öffnen Sie „Gebührenberechnung“, prüfen Sie die ausgewählten Positionen und wechseln Sie zu „Dokument“. Mit „Speichern“ sichern Sie den Arbeitsstand. Über „Exportieren“ können Sie anschließend beispielsweise eine Word-Datei herunterladen.",
      ],
    ],
  },
  {
    id: "mandat",
    title: "Dashboard und Mandatsdaten",
    intro:
      "Das Dashboard ist der Einstieg für neue und gespeicherte Mandate. Über die Symbole in der linken Leiste erreichen Sie außerdem die Erfassung, die Gebührenberechnung und die Einstellungen.",
    sections: [
      [
        "Eine Abrechnung beginnen",
        "„Abrechnung hinzufügen“ im Dashboard und „Neu“ in der Kopfzeile öffnen denselben Dialog. Die Fallart steuert, welche Verfahrensstufen, Termine und Gebührenmerkmale später zur Auswahl stehen. Mit „Abrechnung anlegen“ wählen Sie Dateinamen und Speicherort.",
      ],
      [
        "Mandatsdaten berichtigen",
        "Über „Metadaten“ in der Kopfzeile bearbeiten Sie Mandant, Registernummer und „Auftrag am“ für die gesamte Abrechnung. Das Auftragsdatum bestimmt den Gebührenkatalog. Prüfen Sie nach einer Änderung die Gebührenberechnung erneut.",
      ],
      [
        "Umsatzsteuer festlegen",
        "Wählen Sie unter „Steuerbehandlung“ die für das Mandat passende Einstellung. Bei „Umsatzsteuerpflichtig“ geben Sie den Prozentsatz an, bei „Steuerfrei“ den Grund. Diese Angaben gelten gemeinsam für die abgerechneten Positionen.",
      ],
      [
        "Eine Datei weiterbearbeiten",
        "Unter „Zuletzt gespeichert“ stehen Registernummer, Titel, Dateipfad und Speicherzeit. Wählen Sie einen Eintrag oder öffnen Sie über „Datei öffnen“ und „Abrechnungsdatei auswählen“ eine Datei an einem anderen Speicherort.",
      ],
    ],
  },
  {
    id: "erfassung",
    title: "Positionen bearbeiten",
    intro:
      "In der Erfassung wählen Sie links eine Position und bearbeiten in der Mitte deren Formular. Auf breiten Fenstern sehen Sie rechts die Gebührenvorschau.",
    sections: [
      [
        "Position finden oder hinzufügen",
        "Über das Suchfeld grenzen Sie die Positionsliste ein. Wenn ein Eintrag fehlt, leeren Sie zuerst das Suchfeld. Mit „Position hinzufügen“ wählen Sie eine Positionsart und bestätigen mit „Position anlegen“. Die verfügbaren Eingabebereiche richten sich nach Fallart und Position.",
      ],
      [
        "Entwurf prüfen und übernehmen",
        "„Nicht übernommen“ kennzeichnet Änderungen am Formular. Mit „Übernehmen“ prüfen Sie die Eingaben und übertragen sie in die Abrechnung. Korrigieren Sie gemeldete Fehler und übernehmen Sie erneut. „Verwerfen“ stellt den zuletzt übernommenen Stand dieser Position wieder her.",
      ],
      [
        "Vorschau lesen",
        "Die Vorschau zeigt die berechneten Zeilen zur ausgewählten Position auf Basis des übernommenen Stands. In schmaleren Fenstern erreichen Sie sie über „Vorschau Positionen“. Für Summen und die Auswahl mehrerer Positionen öffnen Sie die Gebührenberechnung.",
      ],
      [
        "Position entfernen",
        "Wählen Sie die betreffende Position, verwenden Sie die Löschfunktion und prüfen Sie die Auswahl vor der Bestätigung. Wenn Sie eine Tätigkeit lediglich von dieser Berechnung ausnehmen möchten, schalten Sie in der Gebührenberechnung „Abrechnen“ aus.",
      ],
    ],
  },
  {
    id: "verfahren",
    title: "Verfahren und Grundgebühr",
    intro:
      "Das Verfahren beschreibt einen Verfahrensabschnitt. Die Grundgebühr bildet die einmalige Einarbeitung ab und wird einem vorhandenen Verfahren zugeordnet.",
    sections: [
      [
        "Stufe und Leistungszeit erfassen",
        "Wählen Sie im Verfahren die Verfahrensstufe und, soweit angeboten, die Gerichtsgruppe. Bei Datumsfeldern für das Verfahren genügt etwa „05.11.2026“. Ohne Uhrzeit verwendet das Programm für den Beginn 00:00 Uhr und für ein eingetragenes Ende 23:59 Uhr. Lassen Sie das Ende bei einem laufenden Verfahren frei.",
      ],
      [
        "Strafsache oder Bußgeldsache bearbeiten",
        "In Strafsachen erscheinen je nach Stufe weitere Angaben, etwa der Abschnitt einer Wiederaufnahme oder die Art der Vollstreckung. In Bußgeldsachen tragen Sie die maßgebliche Geldbuße und deren Grundlage ein, wenn das Formular diese Felder anbietet. Bei einer Rechtsbeschwerde entfällt das Geldbußenfeld.",
      ],
      [
        "Eine Stufe ändern",
        "Ein Stufenwechsel kann die Gerichtsgruppe, die Zuordnung zu anderen Positionen und besondere Gebührentatbestände ändern. Prüfen Sie die eingeblendeten Felder vor „Übernehmen“. Über „Verwerfen“ können Sie zur vorherigen Eingabe zurückkehren.",
      ],
      [
        "Grundgebühr zuordnen",
        "Legen Sie zuerst das Verfahren an. Wählen Sie dann „Grundgebühr“ und unter „Zugeordnetes Verfahren für Grundgebühr“ den passenden Eintrag. Die Grundgebühr übernimmt ihren Zeitraum aus dieser Zuordnung. Pro Abrechnung lässt sich eine Grundgebühr anlegen.",
      ],
      [
        "Zusätzliche Gebühren dokumentieren",
        "Bei Nr. 4141 wählen Sie die zum Sachverhalt passende Erledigungsalternative oder „Keine Gebühr“. Bei Nr. 5115 erfassen Sie Grund, Mitwirkung und die abgefragten Termindaten. Für eine Einziehung geben Sie den maßgeblichen Wert an. Prüfen Sie nach der Übernahme die abgeleiteten Positionen und Hinweise.",
      ],
    ],
  },
  {
    id: "termine",
    title: "Termine und Einzeltätigkeiten",
    intro:
      "Wählen Sie die Positionsart anhand der erfassten Tätigkeit. Davon hängen Zeitfelder, Zuordnungen und Kostenreiter ab.",
    sections: [
      [
        "Hauptverhandlungstag erfassen",
        "Wählen Sie „Hauptverhandlungstermin“. Tragen Sie den einzelnen Verhandlungstag sowie Beginn und Ende ein. Prüfen Sie Verfahrensstufe, Verteidigungsart und die angebotenen Angaben zu Gericht oder Geldbuße.",
      ],
      [
        "Unterbrechungen dokumentieren",
        "Bei strafrechtlichen Hauptverhandlungen mit Pflichtverteidigung können Sie Unterbrechungen erfassen. Tragen Sie jede Pause mit Beginn und Ende innerhalb des Termins ein. Die Zeiträume müssen eine positive Dauer haben und dürfen sich nicht überschneiden. Geben Sie auch an, wer die Unterbrechung zu verantworten hatte und ob Dauer oder Fortsetzung angeordnet waren.",
      ],
      [
        "Anderen Termin erfassen",
        "Wählen Sie „Termin außerhalb der Hauptverhandlung“ und die angebotene Terminart, etwa für eine richterliche Vernehmung. Tragen Sie Terminbeginn und Terminende mit Datum und Uhrzeit ein. Für einen Termin in der Strafvollstreckung wählen Sie das passende Verfahren ausdrücklich aus. Daraus übernimmt das Programm die Vollstreckungsart.",
      ],
      [
        "Einzeltätigkeit erfassen",
        "Wählen Sie „Einzeltätigkeit“ und anschließend im Gebührenformular die konkrete Tätigkeit. Ergänzen Sie Beschreibung und Leistungszeit. Bei der strafrechtlichen Tätigkeit mit Code 501 werden Anspruchsart und Gegenstandswert benötigt. Für die Beistandsleistung mit Code 104 steht zusätzlich zu den Auslagen der Reiter „Fahrtkosten“ zur Verfügung.",
      ],
    ],
  },
  {
    id: "ermessen",
    title: "Verteidigungsart und Ermessen",
    intro:
      "Die Verteidigungsart gehört zur jeweiligen Position. Sie bestimmt, welche Eingaben zur Gebührenhöhe angeboten werden.",
    sections: [
      [
        "Verteidigungsart einstellen",
        "Aktivieren Sie „Pflichtverteidigung“, wenn Sie die Position entsprechend erfassen möchten. Bei einer strafrechtlichen Position kann zusätzlich „Haft · mit Zuschlag“ angeboten werden. Prüfen Sie beide Merkmale für die konkrete Tätigkeit.",
      ],
      [
        "Kriterien einzeln bewerten",
        "Öffnen Sie bei Wahlverteidigung den Ermessensdialog. Im gewichteten Modus bewerten Sie Umfang, Schwierigkeit, Bedeutung, Einkommens- und Vermögensverhältnisse sowie besonderes Haftungsrisiko. Für jedes Kriterium stehen sieben Stufen zur Verfügung. Umfang zählt mit 40 Prozent, Schwierigkeit mit 30 Prozent, jedes weitere Kriterium mit 10 Prozent.",
      ],
      [
        "Gesamtwert selbst bestimmen",
        "Aktivieren Sie „Gesamtscore unabhängig einstellen“, um einen eigenen Gesamtwert in Schritten von 0,5 festzulegen. Bestätigen Sie die Einstellung im Dialog und übernehmen Sie anschließend das Positionsformular. Mit „Abbrechen“ verlassen Sie den Dialog mit der bisherigen Bewertung.",
      ],
    ],
  },
  {
    id: "auslagen",
    title: "Auslagen, Reisen und Metadaten",
    intro:
      "Erfassen Sie Kosten bei der Tätigkeit, zu der sie gehören. Verfahren und Einzeltätigkeiten haben einen Bereich für allgemeine Auslagen. Bei Terminen stehen Fahrtkosten und Tagegelder zur Verfügung.",
    sections: [
      [
        "Allgemeine Auslagen aufschlüsseln",
        "Wählen Sie in der Gebührenberechnung unter „Berechnungsumfang“ zwischen der Pauschale (Nr. 7002) und dem Einzelnachweis (Nr. 7001). Beim Einzelnachweis erscheint eine Sammelposition mit Beleganlage. Legen Sie einzelne Zeilen für Post und Telekommunikation, Papierkopien, elektronische Dokumente, Aktenversendung oder sonstige Kosten an. Bei Kopien unterscheiden Sie Schwarzweiß- und Farbseiten und geben den Verwendungszweck an. Bei elektronischen Dokumenten erfassen Sie den Arbeitsgang und die zugehörigen Dateien oder Datenträger.",
      ],
      [
        "Eine Reise erfassen",
        "Bei „Eigenes Fahrzeug“ tragen Sie Strecke beziehungsweise Reiseziel und Kilometer ein. Andere Verkehrsmittel, Parkkosten und weitere Geschäftsreiseauslagen wie Übernachtungen haben eigene Listen. Geben Sie dort Betrag und, soweit vorhanden, die Belegreferenz ein.",
      ],
      [
        "Abwesenheit oder Kostenanteil angeben",
        "Für Tagegelder erfassen Sie „Abwesenheit von“ und „Abwesenheit bis“. Bei einer Reise über Mitternacht verwenden Sie Datum und Uhrzeit für die eindeutige Zuordnung. Aktivieren Sie bei Bedarf „Geschäftsreise ins Ausland“. Soll nur ein Kostenanteil angesetzt werden, aktivieren Sie die anteilige Abrechnung und geben Betrag und Begründung ein. Der Anteil ersetzt für diesen Bereich die Einzelberechnung, solange der Schalter aktiv ist.",
      ],
      [
        "Stelle und Aktenzeichen hinterlegen",
        "Im Reiter „Metadaten“ einer Position erfassen Sie Art und Name der Stelle, Aktenzeichen und Rubrum. So können Sie beispielsweise das konkrete Gericht dokumentieren, auch wenn dessen Name für die Gebührenauswahl keine Rolle spielt. Das gemeinsame Mandat bearbeiten Sie über „Metadaten“ in der Kopfzeile.",
      ],
    ],
  },
  {
    id: "berechnung",
    title: "Gebührenberechnung prüfen",
    intro:
      "Links legen Sie den Berechnungsumfang fest. In der Mitte sehen Sie das Ergebnis. Rechts können Sie die Liste filtern und die Darstellung der Summe einstellen.",
    sections: [
      [
        "Umfang auswählen",
        "Aktivieren Sie „Abrechnen“ für jede einzubeziehende Position. Die übrigen Tätigkeiten bleiben in der Abrechnung gespeichert. Mit dem Stiftsymbol springen Sie direkt zu den Eingaben eines Eintrags.",
      ],
      [
        "Gezielt filtern",
        "Über „Filter einblenden“ erreichen Sie Gebührenart und Zeitraum. Der Filter grenzt die sichtbare Liste ein. „Alle auswählen“ und „Alle abwählen“ wirken auch auf ausgeblendete Einträge. Wenn Sie nur bestimmte Termine abrechnen wollen, wählen Sie zunächst alle ab, filtern nach Terminart und aktivieren die gewünschten Termine einzeln.",
      ],
      [
        "Positionen und Dokument vergleichen",
        "„Positionen“ zeigt die berechneten Gebühren und Auslagen. Unter „Dokument“ prüfen Sie die Ausgabe im Seitenlayout. Mit „Gesamtsumme anzeigen“ ergänzen Sie ein Blatt für die Gesamtrechnung. Prüfen Sie Netto-, Steuer- und Bruttobeträge sowie die angezeigten Diagnosemeldungen.",
      ],
      [
        "Umsatzsteuer prüfen",
        "„ohne Umsatzsteuer“ ändert die Steuerbehandlung der gesamten Abrechnung. Prüfen Sie nach dem Umschalten unter „Metadaten“ den Steuersatz oder den Grund der Befreiung, bevor Sie speichern oder exportieren.",
      ],
    ],
  },
  {
    id: "dateien",
    title: "Speichern, Import und Export",
    intro:
      "Wählen Sie das Dateiformat danach, ob Sie die Arbeit fortsetzen, Eingaben austauschen oder das berechnete Dokument weitergeben möchten.",
    sections: [
      [
        "Arbeitsstand sichern",
        "Übernehmen Sie zuerst das offene Positionsformular. Klicken Sie anschließend auf „Speichern“ oder drücken Sie Strg+S. Die bearbeitbare Abrechnungsdatei enthält Mandatsdaten, Eingaben, Steuerbehandlung und Berechnungsumfang. Der Dateipfad steht in der Fußzeile. Beim Wechsel zu einer anderen Datei können Sie ungespeicherte Änderungen verwerfen. Brechen Sie den Wechsel ab, wenn Sie vorher sichern möchten.",
      ],
      [
        "Vorhandene Logeinträge importieren",
        "Wählen Sie unter „Öffnen“ die Aktion „JSON-Logeinträge auswählen“. Sie können mehrere Dateien mit jeweils höchstens 5 MB auswählen. Daraus entsteht eine eigene Abrechnung. Prüfen Sie nach dem Import die Mandatsdaten und die Steuerbehandlung. Fragt die App bei älteren Angaben nach Nr. 4141, wählen Sie die zutreffende Alternative und übernehmen Sie die Auswahl.",
      ],
      [
        "Dokument herunterladen",
        "Prüfen Sie den Berechnungsumfang und öffnen Sie „Exportieren“. Für ein lesbares Dokument wählen Sie HTML oder DOCX, stellen die Spaltenfolge ein und wählen „Datei herunterladen“. Beide Formate verwenden das A4-Layout und die eingestellte Dokumentschrift. Eine direkte PDF-Ausgabe ist in dieser Version nicht verfügbar.",
      ],
      [
        "Berechnungsdaten und Eingaben unterscheiden",
        "JSON und XML unter „Berechnungsdaten“ enthalten das Ergebnis für die ausgewählten Positionen. „JSON · alle bearbeitbaren Logeinträge“ enthält dagegen die Eingaben sämtlicher Positionen, einschließlich der von der Berechnung ausgenommenen. Verwenden Sie diesen Logexport für den Austausch über den Logimport.",
      ],
    ],
  },
  {
    id: "einstellungen",
    title: "Einstellungen und häufige Fragen",
    intro:
      "Über das Zahnrad in der linken Leiste verwalten Sie Gebührenkataloge und die Schrift für die Dokumentausgabe. Im Reiter „Lizenz“ finden Sie die Lizenzinformationen.",
    sections: [
      [
        "Welcher Katalog wird verwendet?",
        "Das Programm sucht anhand von „Auftrag am“ den passenden aktiven Gebührenkatalog. Unter „RVG Gebühren“ können Sie eine Katalogdatei im RVG-JSON-Format importieren und Kataloge über „Aktiv“ ein- oder ausschalten. Eine Änderung kann auch bereits angelegte Abrechnungen betreffen. Findet die App keinen passenden Katalog, prüfen Sie das Auftragsdatum und die aktiven Kataloge.",
      ],
      [
        "Wie ändere ich die Dokumentschrift?",
        "Öffnen Sie „Darstellung“, wählen Sie Schriftart und Standardschriftgröße in Punkt und speichern Sie die Einstellung. Kontrollieren Sie das Ergebnis in der Dokumentansicht. Die Schrift wird auch für HTML und Word verwendet.",
      ],
      [
        "Warum lässt sich eine Aktion nicht ausführen?",
        "Zeigt das Formular „Nicht übernommen“, schließen Sie die Bearbeitung mit „Übernehmen“ oder „Verwerfen“ ab. Fehlt eine Position im Ergebnis, prüfen Sie „Abrechnen“ im Berechnungsumfang und die Diagnosemeldungen. Für einen Dokumentexport muss mindestens eine abrechenbare Position im Ergebnis vorliegen.",
      ],
      [
        "Welche Funktionen benötigen die Desktop-App?",
        "In der Browser-Vorschau können Sie die Oberfläche und die Beispielabrechnung erkunden. Für das Anlegen und Öffnen von Abrechnungsdateien, das dauerhafte Speichern, den Katalogimport und die Auswahl installierter Systemschriften verwenden Sie die Electron-App.",
      ],
    ],
  },
];
