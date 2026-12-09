# Conway Presentation · Version 3.3 (Vortrag am 09.12.2026)

Unabhängige Node.js-Anwendung für einen synchronisierten Live-Vortrag über Emergenz und Conway's Game of Life. **Ohne Datenbank und ohne externe Node-Pakete.** **Offizieller Stand: V3.3 auf `main`.** Die Vorversion V3.1 bleibt im Branch `archive/v3.1-schriftzug` erhalten. Die vom Nutzer getestete Online-Präsentation nutzt sechs Level. Die historische V3.0 mit Auge in Level 6 liegt gesichert im Branch [`archive/v3.0-auge`](https://github.com/KingChiller21/ConwayPresentation/tree/archive/v3.0-auge).

## Lokal starten

Node.js 20 oder neuer:

```bash
npm test
npm start
```

- Moderator: `http://localhost:8080/`
- Fester Zuschauerlink: `http://localhost:8080/live`
- Render-Live-Link (nach dem Deployment): `https://conwaypresentation.onrender.com/live`

Der eingebundene QR-Code zeigt bewusst auf die **Produktiv-URL auf Render** und nicht auf `localhost`. Bei Änderung des Hostnamens muss `public/qr-live.svg` mit der neuen URL neu generiert werden (z. B. mit Python `qrcode`).

## Ablauf

1. Der Moderator öffnet `/` und klickt **Präsentation als Moderator starten**. Der Moderator-Schlüssel wird nur im Browser gespeichert; die Teilnehmer erhalten ihn nicht.
2. Zuschauer öffnen `/live`, entweder über Link oder QR-Code. Das geht auch **vor** dem eigentlichen Vortrag. Sie warten dort automatisch auf die Simulation. Der Link bleibt bei erneuter Sitzung unverändert.
3. Die Geräte können unabhängig Hell-/Dunkelmodus, Zoom und Vollbild verwenden. Eine gut sichtbare Generationenzahl ist auch bei den Zuschauern eingeblendet.
4. Der Moderator schaltet zwischen sechs vorbereiteten Leveln. **Jeder Levelwechsel setzt die Welt auf ihren definierten Startzustand und Generation 0 zurück.**
5. Zum Platzieren: Simulation pausieren, Muster wählen, auf das Raster tippen. „Einzelzelle“ schaltet Zellen einzeln an/aus. Rechtsklick entfernt ein platziertes Muster. Kurzbefehle: Leertaste Start/Pause, `N` Einzelschritt, `1`–`5` Levelwechsel.
6. Regienotizen und konkrete Regeln sind nur in der Moderatoroberfläche sichtbar. Beim Finale wird der veränderte Geburtswert über den kompakten Zuschauerstream nicht übertragen.

## Level

| Nr. | Name | Größe | Vorbereitung | Regel | Gen./s | Zellalter |
|----:|------|-------|---------------|-------|-------:|-----------|
| 1 | Conway Rules | 7×7 | Leer, Musterbibliothek für Block/Bienenstock/Blinker/Beacon | B3/S23 | 2 | Nein |
| 2 | Gleiter & Knall | 50×50 | **Leeres Raster**; Gleiter und Knall manuell mit Musterbibliothek setzen | B3/S23 | **1** | Nein |
| 3 | Gleiterkanone | 100×100 | Gosper-Gleiterkanone links oben, schießt nach rechts unten | B3/S23 | **11** | Nein |
| 4 | Zufallswelt | 100×100 | Reproduzierbarer Zufallsseed; neue Welt per Würfel-Button | B3/S23 | **13** | Ja |
| 5 | Freies Muster | 150×150 | Dreizeiliger Schriftzug „Zum aufrichtigen Herzen“, 2.166 Zellen | B3/S23 | 4 | Nein |
| 6 | Das letzte Experiment | 100×100 | Eine einzelne Zelle in der Mitte | **B1/S23** | **5 (3–7)** | Ja |

Die Altersfarbe verläuft von Weiß über Gold bis Rot auf dunklem Hintergrund. Auf hellem Hintergrund ist die Startfarbe für die Ablesbarkeit dunkel. Das Alter (0–255) zählt aufeinanderfolgende lebendige Generationen; die Farben ändern nicht die Überlebensregeln.

## Verbindung und Ausfallsicherheit

- **Feste Zuschaueradresse:** `/live`, unabhängig von zufälligen Sitzungscodes. Die Zuschauer-SSE-Verbindung meldet automatisch den aktuellen Zustand, auch wenn Zuschauer bereits vor dem Moderator verbunden sind.
- **Live-Verbindungsprüfung:** Der Server sendet im Abstand von 15 Sekunden ein SSE-Heartbeat. Wenn WLAN/Hotspot kurz ausfällt, verbindet sich `EventSource` automatisch erneut. Bei einem Neustart des Servers bleiben die Zuschauerseiten unter `/live` und warten auf die nächste Präsentation; ein geöffnetes Moderatorgerät versucht, eine verlorene Sitzung neu aufzubauen.
- **Wichtig für Render Free:** Der kostenlose Dienst *kann* bei Inaktivität einschlafen oder unabhängig neu gestartet werden; SSE und Heartbeats erhöhen die Chance, dass bei offenen Geräten eine Verbindung bestehen bleibt, sind aber keine absolute Garantie. Ein Neustart setzt die RAM-Simulation zurück; die Zuschaueradresse bleibt stabil. Vor Ort unbedingt mit allen Geräten testen.
- **Einzelgerät-Fallback:** **`Conway-Offline-V3.2.html`** kann lokal im Browser ohne Server geöffnet werden. Es enthält die fünf Level und das Alterungsmodell, synchronisiert aber keine Tablets. `Conway-Offline-V0.1.html` bleibt zusätzlich erhalten.
- Der Server erlaubt 24 direkte Sitzungsstreams plus bis zu 32 feste Zuschauerstreams. Die Live-SSE-Verbindung überträgt pro Zelle nur ein Byte für Zustand/Alter als Base64, um bei 100×100 und höheren Geschwindigkeiten das Datenvolumen zu reduzieren. Es können trotzdem Bandbreite und CPU zum Engpass werden.
- Optional für zusätzlich geschützten Präsentationsstart: `PRESENTATION_ADMIN_KEY` als Umgebungsvariable auf Render setzen. Beim Start wird der Schlüssel vom Moderator abgefragt. Ohne diese Variable kann vor dem ersten Start nach einem Server-Neustart jede Person mit Zugang zur Startseite Moderator werden. Ein laufender Live-Raum ist gegen eine zweite unberechtigte Übernahme geschützt.

## Vorbereitungen für den Vortragstag

1. Offizielle V3.1 auf `main` verwenden und die Geräte vor dem Vortrag erneut testen.
2. Für die Live-Adresse eine HTTPS-Render-Instanz starten und QR-Code mit dem Xiaomi 13T scannen.
3. Zuschaueransicht **vorher** auf zwei Tablets öffnen; beide sollten in den Wartezustand gelangen und nach Moderatorstart automatisch Generation 0 anzeigen.
4. Moderator startet Level 6, setzt eine Generation fort (1 → 8 Zellen), variiert Geschwindigkeit, schaltet eine Sitzung neu; Zuschauer bleiben unter `/live`.
5. Den Hell-/Dunkelmodus auf beiden Tablets unabhängig testen.
6. WLAN/Hotspot- und Energiespareinstellungen der Geräte prüfen. Offline-V3.2 als Notfallvariante speichern.

## Deployment auf Render

Wie bei V0.1: Node-Webservice, Build `npm install --ignore-scripts`, Start `npm start`, Health Check `/health`. Der produktive Dienst verwendet den `main`-Branch; V3.2 ist dafür vorgesehen. Weitere Änderungen werden zunächst auf separaten Entwicklungsbranches getestet. Änderungen am Quellcode deshalb weiterhin zuerst in separaten Entwicklungsbranches testen.

## Tests

```bash
npm test
```

Tests decken die alten V0.1-Funktionen, die fünf ursprünglichen Level sowie das sechste Motivlevel, das Original-Knall-Muster, Gleiterkanone, Zellalter, B1/S23 und acht Live-Zuschauer mit Sitzungstausch ab. Ein visueller Endgerätetest bleibt notwendig.

## Versionierung

| Version | Kennzeichen | Status |
|---|---|---|
| **V3.0** | Level 6 als geometrisches Auge im Dreieck (150×150). | Historische Fassung, archiviert unter `archive/v3.0-auge` (Commit `6268289`). |
| **V3.1** | Level 6 als dreizeiliger Schriftzug **„Zum aufrichtigen Herzen“**, anschließend ausgedünnt auf **2.166 lebende Zellen**; ursprüngliche Fassung enthielt 3.614 Zellen. | Archiviert unter `archive/v3.1-schriftzug`. |
| **V3.2** | Leeres Level 2 (1 Gen./s), Level 3 mit 11 und Level 4 mit 13 Gen./s, Schriftzug als Level 5 und B1/S23-Einzelzelle als Level 6. | Archiviert unter `archive/v3.2-vortrag`. |
| **V3.3** | Live-Zuschauerzähler ausschließlich in der Moderatoroberfläche; aktualisiert bei Verbindung und Trennung über ein separates SSE-Ereignis. | **Aktuelle Vortragsfassung**. |

Die Zellregeln, Zuschauer-Synchronisation, schneller Hell-/Dunkelmodus, Generationenzähler und fester Zuschauerlink `/live` bleiben unverändert.

Die Offline-Sicherung **`Conway-Offline-V3.2.html`** bleibt für alle Simulationslevel unverändert nutzbar; der Live-Zuschauerzähler benötigt den Online-Server. Die älteren Dateien `Conway-Offline-V3.1.html` und `Conway-Offline-V0.3.html` bleiben aus Kompatibilitätsgründen im Repository. Ältere V0.1-/V0.2-Sicherungen bleiben erhalten.

## V3.3 – Live-Zuschauerzähler

Im Moderator-Kopfbereich erscheint **ZUSCHAUER AKTUELL**. Gezählt werden gleichzeitig verbundene `/live`-Streams (Browser-Tabs, nicht eindeutige Menschen). Bei Verbindungsaufbau und Verbindungsende aktualisiert der Server die Zahl über ein schlankes, gesondertes `audience`-SSE-Ereignis. Zuschauer erhalten die Anzeige nicht. Wenn keine Serversitzung besteht oder im Offline-Modus, wird kein Zähler eingeblendet. Das bestehende 32-Zuschauer-Limit, der QR-Code und die Simulation bleiben unverändert.
