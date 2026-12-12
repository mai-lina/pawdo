<div align="center">

<img src="assets/icon.png" width="96" alt="Pawdo Icon">

# Pawdo

**Pawdo (paw + todo) ist eine winzige Wochen-Todo-Liste, die unten rechts über der Windows-Taskleiste wohnt – mit einer Siamkatze, die mitfühlt.**

<img src="docs/pawdo-demo.gif" width="380" alt="Pawdo in Aktion">

▶ [Produktvideo in voller Qualität (MP4, 31 s)](docs/pawdo-video.mp4)

</div>

---

## Idee

Keine Projekte, keine Labels, kein Kalender. Ein runder Knopf in der Ecke, ein Klick, und du siehst **deine Woche von heute bis Sonntag**. Was du nicht geschafft hast, wandert einfach mit auf den nächsten Tag.

## Funktionen

| | |
|---|---|
| <img src="docs/screenshots/01-zu.png" width="300"> | **Immer da, nie im Weg**<br>Eingefahren ist die App nur ein kleiner runder Knopf über der Taskleiste. Die Zahl zeigt, wie viele Todos heute noch offen sind. Startet mit Windows.<br><br>**Verschiebbar:** Knopf mit gedrückter Maustaste an eine beliebige Stelle ziehen, die Liste klappt dann genau dort aus. Auch das offene Fenster lässt sich an der Kopfzeile („Meine Woche“) verschieben. Zurück in die Ecke geht's über das Tray-Menü („Position zurücksetzen“). |
| <img src="docs/screenshots/02-woche.png" width="300"> | **Deine Woche auf einen Blick**<br>Heute bis Sonntag, vergangene Tage verschwinden. Bei „Heute“ steht der Fortschritt (z. B. `1/5`). Unerledigtes wird automatisch auf den nächsten Tag mitgenommen und zeigt, seit wann es wartet („seit Mo“). Das Wochenende hat einen eigenen, etwas wärmeren Farbton. |
| <img src="docs/screenshots/03-neu.png" width="300"> | **Todo hinzufügen**<br>Auf das `+` beim Tag, tippen, mit Enter oder dem kleinen Haken speichern. Mit **„jede Woche“** kommt das Todo jede Woche am selben Wochentag wieder. |
| <img src="docs/screenshots/04-abhaken.png" width="300"> | **Abhaken**<br>Kästchen rechts antippen: kleiner Bläschen-Plopp, der Text wird durchgestrichen und rutscht nach unten. Wieder abhaken geht auch (mit eigenem Ton). |
| <img src="docs/screenshots/05-countdown.png" width="300"> | **Löschen mit Bedenkzeit**<br>Auf das × tippen startet einen 3-Sekunden-Countdown. Ein Klick darauf bricht ab, also nie wieder aus Versehen gelöscht. |
| <img src="docs/screenshots/06-zerbroeseln.png" width="300"> | **… und dann zerbröselt es**<br>Nach dem Countdown zerfällt die Schrift von links nach rechts in feine Krümel, die davonwehen. Dazu ein leises „Wusch“. |
| <img src="docs/screenshots/07-streicheln.png" width="300"> | **Katze streicheln**<br>Über der Katze wird der Pfoten-Mauszeiger zur Streichelpfote. Ein Klick, und sie miaut und bekommt ein Herz. |
| <img src="docs/screenshots/08-naechste-woche.png" width="300"> | **Wochen blättern**<br>Mit ‹ › in andere Wochen springen. Ein Klick auf den Titel bringt dich zurück zur aktuellen Woche. Leere Tage sagen einfach „nichts :)“. |
| <img src="docs/screenshots/09-bearbeiten.png" width="300"> | **Bearbeiten**<br>Doppelklick auf ein Todo, Text ändern, Enter. |
| <img src="docs/screenshots/10-verschieben.png" width="300"> | **Verschieben und sortieren**<br>Todos per Drag & Drop auf einen anderen Tag ziehen oder innerhalb des Tages umsortieren. |
| <img src="docs/screenshots/11-alles-erledigt.png" width="300"> | **Die Katze hat Stimmungen**<br>Sie winkt beim Öffnen, denkt beim Tippen nach und schläft ein, wenn für heute alles erledigt ist. |

**Außerdem:** eigene Pfoten-Mauszeiger, zerknittertes Papier als Hintergrund, die Schrift *Mali*, eine Katze, die sich oben links am Rand festhält, Klick daneben fährt die Liste automatisch ein. Über das Tray-Symbol lassen sich Autostart und Töne ein- und ausschalten.

## Installieren

1. `dist/Pawdo-Setup-<version>.exe` ausführen (oder selbst bauen, siehe unten).
2. Die Katze sitzt unten rechts. Fertig.

Die Daten bleiben lokal auf dem Rechner (`%APPDATA%\todo-katze`), es gibt keinen Account und keine Cloud.

## Entwickeln

```powershell
npm install
npm start        # App starten
npm run dist     # Windows-Installer nach dist/ bauen
```

**Aufbau**

```
main.js          Fenster, Position über der Taskleiste, Tray, Autostart
preload.js       kleine Brücke zwischen Fenster und App (window.katze)
src/             index.html, styles.css, app.js (die ganze Todo-Logik)
assets/          Katzenbilder, Papier, Mauszeiger, Schrift, Töne
scripts/         Python-Helfer für Freisteller, Mauszeiger, hängende Katze
scripts/promo/   nimmt Screenshots und Produktvideo automatisch auf
```

Screenshots und Video neu erzeugen (ffmpeg und Python mit Pillow nötig):

```powershell
npx electron scripts/promo/rec.js "<Projektordner>" "<Arbeitsordner>" "<Pfad zu ffmpeg.exe>"
py scripts/promo/compose.py "<Projektordner>" docs/screenshots
```

Danach mit ffmpeg `raw.mkv`, `backdrop.png` und die `cap*.png` zum Video zusammensetzen.

## Quellen

- Schrift: [Mali](https://fonts.google.com/specimen/Mali) (SIL Open Font License, siehe `assets/fonts/OFL-Mali.txt`)
- Töne: Das Miau stammt von Pixabay und ist aus Lizenzgründen nur im fertigen Installer enthalten, nicht im Repo. Wer selbst baut, legt eine eigene Datei als `assets/sounds/meow-pixabay.ogg` ab (ohne Datei bleibt die Katze einfach still). Abhak- und Lösch-Töne werden live im Programm erzeugt.
- Katzenbilder, Icon und Mauszeiger: eigene Gestaltung, nicht Teil der MIT-Lizenz (siehe `LICENSE`). Die Originalvorlagen in voller Größe liegen nicht im Repo, die Helfer in `scripts/` brauchen sie nur zum Neuerzeugen der Zuschnitte.

## Lizenz

Code unter MIT, Bilder und Gestaltung alle Rechte vorbehalten. Details in [`LICENSE`](LICENSE).
