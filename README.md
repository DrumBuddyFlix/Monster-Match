# Monster Match

Ein 3D-Arcade-Kampfspiel für den Browser. Acht Monster, drei Computergegner, Turnier mit Siegerehrung, Tag-Team, Training im Dojo, drei Arenen und Kämpfe zu zweit.

## Starten

Es gibt keinen Bauschritt. Im Projektordner einen kleinen Webserver starten, zum Beispiel `python3 -m http.server`, und die angezeigte Adresse öffnen. `index.html` einfach doppelt anzuklicken reicht nicht, weil der Browser dann die Modelle nicht laden darf.

Das Spielen auf zwei Geräten funktioniert nur in Claude, alles andere überall.

## Aufbau

- `werte.js`: alle Figuren, Gegner und Kombinationen mit ihren Zahlen
- `modelle/`: fertige 3D-Modelle, erzeugt mit `node werkstatt/figuren.mjs`
- `orte.js`: die Arenen (Knochental, Käfig, Zen-Garten) und der Wechsel dazwischen
- `sprueche.js`: was die Kämpfer rufen. Was dafür noch aufzunehmen ist, steht in `AUFNAHMEN.md`
- `index.html`: lädt die Skripte in der richtigen Reihenfolge. Jede Datei beginnt mit einer kurzen Erklärung
- `fremd/`: three.js und die Schriften Barlow Condensed und Grenze Gotisch, jeweils mit Lizenz. Beim Spielen wird nichts von fremden Servern geladen
