# Monster Match

Ein 3D-Arcade-Kampfspiel für den Browser. Neun Kämpfer, drei Computergegner, Turnier mit Siegerehrung, Tag-Team, Training im Dojo, drei Arenen und Kämpfe zu zweit.

## Starten

Es gibt keinen Bauschritt. Im Projektordner einen kleinen Webserver starten, zum Beispiel `python3 -m http.server`, und die angezeigte Adresse öffnen. `index.html` einfach doppelt anzuklicken reicht nicht, weil der Browser dann die Modelle nicht laden darf.

Auf zwei Geräten spielt man mit einem vierstelligen Code: Einer eröffnet, der andere gibt ihn ein. Zum Finden dient der öffentliche Treffpunkt von PeerJS, dazu ein Adressdienst von Google. Beide sehen dabei die Internetadresse des Geräts, sonst nichts. Der Kampf läuft danach direkt von Gerät zu Gerät. In Claude finden sich beide ohne Code.

## Aufbau

- `werte.js`: alle Figuren, Gegner und Kombinationen mit ihren Zahlen
- `modelle/`: fertige 3D-Modelle, erzeugt mit `node werkstatt/figuren.mjs`
- `orte.js`: die Arenen (Knochental, Käfig, Zen-Garten) und der Wechsel dazwischen
- `leitung.js`: die Verbindung zwischen zwei Geräten
- `sprueche.js`: was die Kämpfer rufen. Was dafür noch aufzunehmen ist, steht in `AUFNAHMEN.md`
- `index.html`: lädt die Skripte in der richtigen Reihenfolge. Jede Datei beginnt mit einer kurzen Erklärung
- `fremd/`: three.js, PeerJS und die Schriften Barlow Condensed und Grenze Gotisch, jeweils mit Lizenz. Beim Spielen wird nichts von fremden Servern geladen, nur „Zwei Geräte“ braucht das Internet
