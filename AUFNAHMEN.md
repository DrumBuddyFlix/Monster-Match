# Noch zu tun: Sprüche aufnehmen

Im Spiel rufen sich die Kämpfer schon Sprüche zu. Im Moment sind das **Platzhalter**: Der Text steht in einer Sprechblase, dazu ist ein Gebrabbel zu hören. Die echten Stimmen nehmen wir noch auf.

## Diese Sprüche gibt es schon

| Anlass                             | Wer spricht    | Texte                                                     |
| ---------------------------------- | -------------- | --------------------------------------------------------- |
| Drei gute Treffer hintereinander   | der Angreifer  | Gute Kombi! / Eins, zwei, drei! / Das hat gesessen!       |
| Gleich danach                      | der Getroffene | Das kriegst du zurück! / Na warte! / Gleich bin ich dran! |
| Ein Spezialmove hat voll getroffen | der Angreifer  | Volltreffer! / Bäm!                                       |
| Spezialmove des anderen gestoppt   | der Angreifer  | Nix da! / Zu langsam! / Denkste!                          |
| Nur noch wenig Leben               | der Getroffene | Jetzt reicht’s aber! / Ich geb nicht auf!                 |

Texte lassen sich jederzeit ändern oder ergänzen, sie stehen in `sprueche.js`.

## So nehmen wir auf

- Handy genügt, zum Beispiel die App „Sprachmemos“. Ruhiger Raum, etwa eine Handbreit Abstand.
- Ein Spruch pro Aufnahme, höchstens zwei Sekunden, ohne lange Stille am Anfang.
- Format `m4a` oder `mp3`.

## So kommt eine Aufnahme ins Spiel

1. Datei in den Ordner `aufnahmen/` legen, zum Beispiel `kombi-1.m4a`.
2. In `sprueche.js` beim passenden Spruch `aufnahme: null` durch `aufnahme: 'kombi-1.m4a'` ersetzen.

## Vorher überlegen

Das Projekt auf GitHub ist öffentlich. Jede Aufnahme darin kann jeder anhören und herunterladen, auch Kinderstimmen. In den Aufnahmen deshalb keine Nachnamen oder Adressen nennen.

## Offen

- Bekommt jeder Kämpfer eine eigene Stimme, oder sprechen alle dieselben Aufnahmen? Im Moment gilt ein Spruch für alle.
