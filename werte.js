/* ========== SPIELWERTE: hier wird alles eingestellt ========== */
const LEBEN = 100; // Leben zu Beginn
const GEBLOCKT = 1; // Schaden eines geblockten Treffers, bei Kombinationen das Doppelte
const LADEN = { proSekunde: 3, treffer: 14, eingesteckt: 8 }; // füllt die Spezial-Leiste, voll bei 100

/* Zeiten in Sekunden */
const PRALL = 0.3; // so lange steckt ein geblockter Angreifer fest
const MERKEN = 0.18; // so lange merkt sich das Spiel eine zu frühe Taste
const AUFSTEHEN = 0.55; // so lange ist man nach dem Aufstehen geschützt
const SERIE = 3; // so viele schnelle Treffer hintereinander werfen um

/* Außer Puste: nach mehr als ab Hieben ohne pause Sekunden Atempause haut man nur noch mit tempo zu (0.5 = halb so schnell) */
const PUSTE = { ab: 5, pause: 0.75, tempo: 0.5 };
/* Befreiung: Ausweichen, während man getroffen wird. stoss = Rückstoß, starr = so lange ist der Angreifer offen */
const BEFREIUNG = { pause: 3.5, stoss: 2.2, starr: 0.95 };
/* Nachsetzen: Wer nach einem Spezialmove gefangen ist oder liegt, kann noch getroffen werden, höchstens so oft
   und mit diesem Anteil von Schaden und Aufladung. Nach dem ersten Treffer kann er sich mit Ausweichen befreien.
   ab = so viele Sekunden nach dem Auslösen darf der Angreifer seine Endpose abbrechen und losgehen */
const NACHSETZEN = { hoechstens: 3, anteil: 0.5, ab: 0.3 };
/* Stören: So viele Treffer brechen einen Spezialmove ab, der noch auflädt. leiste = so voll ist die Leiste danach noch */
const STOEREN = { treffer: 2, leiste: 50 };
/* Tag-Team: pause zwischen zwei Wechseln, erholung = Leben je Sekunde auf der Bank, höchstens so viel am Stück */
const TAGTEAM = { pause: 3, erholung: 1.5, hoechstens: 20 };

/* Die Figuren
   schlag, tritt, spezialSchaden = Leben, die der Treffer kostet
   haelt = Anteil davon, der bei dieser Figur ankommt (kleiner = zäher)
   tempo = Lauf- und Schlagtempo, reichweite und wucht (Rückstoß) als Faktor, lade = wie schnell sich die Leiste füllt
   art = Spezialmove aus spezial.js, eigen = eigene Kombination, skala = Balken in der Auswahl von 1 bis 10 */
const KAEMPFER = [
  {
    id: 'papi',
    eigen: { name: 'Bauchrempler', move: 'bauch' },
    name: 'Power Papi',
    klasse: 'Menschenmonster',
    spezial: 'Stinkesocke',
    art: 'socke',
    text: 'Lässig, frech und mit gefährlichem Fußgeruch. Der Ausgeglichene: ordentlich schnell, ordentlich zäh.',
    schlag: 5,
    tritt: 8,
    spezialSchaden: 20,
    haelt: { normal: 0.92, spezial: 1 },
    tempo: 1.3,
    reichweite: 1,
    wucht: 1,
    lade: 1.3,
    skala: { Tempo: 7, Schlagkraft: 5, Zähigkeit: 6, Reichweite: 5, Spezialmove: 6, Aufladen: 8 },
  },
  {
    id: 'mami',
    eigen: { name: 'Haarpeitsche', move: 'haar' },
    name: 'Mega Mami',
    klasse: 'Menschenmonster',
    spezial: 'Laserblick',
    art: 'laserblick',
    text: 'Charmant, stilsicher und flott unterwegs. Aber wehe, die Augenbrauen ziehen sich zum V zusammen: Dann kommt der Todesblick.',
    schlag: 5,
    tritt: 8,
    spezialSchaden: 20,
    haelt: { normal: 1, spezial: 0.95 },
    tempo: 1.4,
    reichweite: 1.08,
    wucht: 1,
    lade: 1.5,
    skala: { Tempo: 8, Schlagkraft: 5, Zähigkeit: 5, Reichweite: 6, Spezialmove: 6, Aufladen: 9 },
  },
  {
    id: 'bira',
    eigen: { name: 'Flügelsturm', move: 'sturm' },
    name: 'Bira',
    klasse: 'Steinmonster',
    spezial: 'Steinschlag',
    art: 'steinschlag',
    text: 'Koloss aus Granit und Metall mit Diamanten im Rücken. Langsam, aber kaum kleinzukriegen.',
    schlag: 8,
    tritt: 12,
    spezialSchaden: 30,
    haelt: { normal: 0.7, spezial: 0.8 },
    tempo: 0.6,
    reichweite: 1,
    wucht: 1.5,
    lade: 0.8,
    schwebt: 0.16,
    skala: { Tempo: 4, Schlagkraft: 8, Zähigkeit: 9, Reichweite: 6, Spezialmove: 10, Aufladen: 5 },
  },
  {
    id: 'pflanze',
    eigen: { name: 'Rankenpeitsche', move: 'ranken' },
    name: 'Mr. Big Plant',
    klasse: 'Pflanzenmonster',
    spezial: 'Wurzelkanone',
    art: 'wurzelkanone',
    text: 'Uralte Ranken, goldener Kopf, leerer Blick. Der Schnellste von allen, aber Treffer tun ihm richtig weh.',
    schlag: 5,
    tritt: 8,
    spezialSchaden: 25,
    haelt: { normal: 1.24, spezial: 1.15 },
    tempo: 1.65,
    reichweite: 1.1,
    wucht: 1,
    lade: 1.5,
    skala: { Tempo: 10, Schlagkraft: 6, Zähigkeit: 3, Reichweite: 8, Spezialmove: 8, Aufladen: 9 },
  },
  {
    id: 'koralle',
    eigen: { name: 'Flutwelle', move: 'flut' },
    name: 'King Koralle',
    klasse: 'Wassermonster',
    spezial: 'Wasserstrahl',
    art: 'wasserstrahl',
    text: 'Herrscher der Tiefsee, ganz aus Wasser. Reitet flink auf seiner Welle und spült jeden in die nächste Pfütze.',
    schlag: 5,
    tritt: 8,
    spezialSchaden: 22,
    haelt: { normal: 1.08, spezial: 1.05 },
    tempo: 1.5,
    reichweite: 1.12,
    wucht: 1,
    lade: 1.3,
    skala: { Tempo: 9, Schlagkraft: 5, Zähigkeit: 5, Reichweite: 7, Spezialmove: 7, Aufladen: 8 },
  },
  {
    id: 'oma',
    eigen: { name: 'Gebisswurf', move: 'gebiss' },
    name: 'Olle Oma',
    klasse: 'Menschenmonster',
    spezial: 'Stockschlag',
    art: 'stockschlag',
    text: 'Buckel, Brille, Gehstock. Langsam und zerbrechlich, aber wehe, sie holt aus: Dann drehst du dich im Kreis.',
    schlag: 9,
    tritt: 14,
    spezialSchaden: 36,
    haelt: { normal: 1.25, spezial: 1.15 },
    tempo: 0.86,
    reichweite: 1.12,
    wucht: 1.2,
    lade: 1.2,
    skala: { Tempo: 3, Schlagkraft: 10, Zähigkeit: 2, Reichweite: 7, Spezialmove: 10, Aufladen: 7 },
  },
  {
    id: 'santa',
    eigen: { name: 'Sackschleuder', move: 'sack' },
    name: 'Wilder Weihnachtsmann',
    klasse: 'Menschenmonster',
    spezial: 'Geschenkbombe',
    art: 'geschenkbombe',
    text: 'Roter Mantel, weißer Bart, voller Sack. Träge und robust. Seine Geschenke machen Krach, und zwar gewaltig.',
    schlag: 7,
    tritt: 11,
    spezialSchaden: 28,
    haelt: { normal: 0.76, spezial: 0.85 },
    tempo: 0.74,
    reichweite: 1.05,
    wucht: 1.3,
    lade: 0.8,
    skala: { Tempo: 4, Schlagkraft: 7, Zähigkeit: 8, Reichweite: 6, Spezialmove: 8, Aufladen: 5 },
  },
  {
    id: 'jona',
    eigen: { name: 'Stollenstampfer', move: 'stampfer' },
    name: 'Fußballmonster Jona',
    klasse: 'Menschenmonster',
    spezial: 'Monsterschuss',
    art: 'monsterschuss',
    text: 'Riesenschuhe, Trainingsmütze und der Ball ist immer dabei. Erst wird jongliert, dann knallt es: Wer den Schuss kommen sieht, sollte schnell weg sein.',
    schlag: 6,
    tritt: 12,
    spezialSchaden: 30,
    haelt: { normal: 0.78, spezial: 0.9 },
    tempo: 0.85,
    reichweite: 1.1,
    wucht: 1.3,
    lade: 1,
    skala: { Tempo: 5, Schlagkraft: 7, Zähigkeit: 8, Reichweite: 7, Spezialmove: 9, Aufladen: 6 },
  },
  {
    id: 'agent',
    eigen: { name: 'Handkante', move: 'handkante' },
    name: 'Agent XY',
    klasse: 'Menschenmonster',
    spezial: 'Blitzdings',
    art: 'blitzdings',
    text: 'Schwarzer Anzug, weißes Hemd, sturer Blick. Verzieht keine Miene. Setzt er die Sonnenbrille auf, solltest du ganz schnell verschwinden.',
    schlag: 5,
    tritt: 8,
    spezialSchaden: 26,
    haelt: { normal: 0.88, spezial: 1 },
    tempo: 1.4,
    reichweite: 1.08,
    wucht: 1,
    lade: 1.4,
    skala: { Tempo: 8, Schlagkraft: 5, Zähigkeit: 6, Reichweite: 6, Spezialmove: 7, Aufladen: 8 },
  },
];
/* Kombinationen: erst die zwei Richtungen nacheinander, dann die Taste. Ohne Taste reicht die Richtung zweimal schnell.
   Gilt für jede Figur, k3 ist bei jeder eine andere. tipp steht im Dojo. */
const KOMBOS = [
  { id: 'k1', folge: ['fwd', 'up'], taste: 'kick', name: 'Wirbelkick', move: 'wirbel', tipp: 'Wirft den Gegner um.' },
  {
    id: 'k2',
    folge: ['down', 'back'],
    taste: 'punch',
    name: 'Energiefaust',
    move: 'faust',
    tipp: 'Lädt kurz auf und trifft hart.',
  },
  { id: 'k3', folge: ['back', 'up'], taste: 'punch', tipp: 'Kann nur diese Figur.' },
  {
    id: 'k4',
    folge: ['down', 'up'],
    taste: 'punch',
    name: 'Aufwärtshaken',
    move: 'haken',
    tipp: 'Schleudert den Gegner hoch. Tritt gleich hinterher!',
  },
  {
    id: 'k5',
    folge: ['down', 'fwd'],
    taste: 'kick',
    name: 'Beinfeger',
    move: 'feger',
    tipp: 'Taucht unter Schlägen durch. Drüberspringen hilft dagegen.',
  },
  {
    id: 'k6',
    folge: ['fwd', 'fwd'],
    taste: 'punch',
    name: 'Schleuderwurf',
    move: 'schleuder',
    tipp: 'Geht durch den Block. Ducken oder Springen hilft dagegen.',
  },
  {
    id: 'k7',
    folge: ['back', 'back'],
    name: 'Rückwärtssalto',
    move: 'salto',
    tipp: 'Bringt dich raus, wenn es eng wird.',
  },
  { id: 'k8', folge: ['fwd', 'fwd'], name: 'Sprint', move: 'spurt', tipp: 'Schnell an den Gegner ran.' },
];
const DOPPELT = 0.3; // Sekunden, in denen dieselbe Richtung zweimal kommen muss
const KOMBOPAUSE = 1.15; // Sekunden bis zur nächsten Kombination

// Welche Gruppe gegen welche besonders gut oder schlecht wirkt (Faktor auf den Schaden). Was hier fehlt, ist 1.
const WIRKUNG = { Wassermonster: { Steinmonster: 1.4, Pflanzenmonster: 0.7 } };

/* Die Computergegner. denkt = Sekunden zwischen zwei Entscheidungen, alles andere sind Wahrscheinlichkeiten von 0 bis 1:
   angriff, block, duckt, weicht (Spezialmoves aus), kombo (Schlag auf Schlag), trick (Kombinationen), frei (Befreiung) */
const GEGNER = {
  schlag: 5,
  tritt: 8,
  spezialSchaden: 0,
  haelt: { normal: 1, spezial: 1 },
  reichweite: 1,
  wucht: 1,
  lade: 0,
};
const STUFEN = [
  {
    ...GEGNER,
    id: 'sparring',
    name: 'Sparringspartner',
    klasse: 'Für Einsteiger',
    text: 'Ein Sack voll Stroh auf zwei Beinen. Hält still, haut selten zurück. Perfekt zum Üben.',
    skala: { Tempo: 4, Reaktion: 2, Angriffslust: 4, Deckung: 1, Ausweichen: 1, Kombos: 0 },
    denkt: 0.8,
    angriff: 0.35,
    block: 0.08,
    duckt: 0,
    weicht: 0.1,
    kombo: 0,
    tempo: 0.7,
    trick: 0,
    frei: 0,
  },
  {
    ...GEGNER,
    id: 'rummel',
    name: 'Rummelboxer',
    klasse: 'Haut gern drauf',
    text: 'Zylinder auf, Fäuste hoch. Geht gern nach vorn und deckt sich schon ganz ordentlich.',
    skala: { Tempo: 5, Reaktion: 7, Angriffslust: 7, Deckung: 4, Ausweichen: 4, Kombos: 4 },
    denkt: 0.36,
    angriff: 0.66,
    block: 0.5,
    duckt: 0.1,
    weicht: 0.4,
    kombo: 0.35,
    tempo: 0.88,
    trick: 0.1,
    frei: 0.2,
  },
  {
    ...GEGNER,
    id: 'pro',
    name: 'Pro',
    klasse: 'Nur für Profis',
    text: 'Goldene Hörner, eiskalte Nerven. Weicht fast allem aus, nutzt jeden Fehler und nimmt dich auf die Hörner.',
    skala: { Tempo: 6, Reaktion: 9, Angriffslust: 8, Deckung: 5, Ausweichen: 8, Spezialmove: 7 },
    denkt: 0.22,
    angriff: 0.74,
    block: 0.76,
    duckt: 0.3,
    weicht: 0.75,
    kombo: 0.5,
    tempo: 1.12,
    trick: 0.22,
    frei: 0.5,
    spezial: 'Hörnerstoß',
    art: 'rammen',
    spezialSchaden: 22,
    lade: 1,
  },
];
