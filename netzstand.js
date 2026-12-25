/* ========== NETZSTAND ==========
   Wie ein Kampf bei zwei Geräten übertragen wird: packeStand() macht beim rechnenden Gerät aus dem Kampf eine kurze Nachricht,
   folgeStand() stellt sie auf dem anderen Gerät weich nach. Es wird immer der ganze Stand geschickt, deshalb schadet
   eine verlorene Nachricht nicht. Um Platz zu sparen, sind es Listen ohne Namen: Reihenfolge beim Packen und beim
   Lesen muss gleich sein, darum stehen beide jeweils direkt untereinander. */
const rundeAuf3 = (v) => Math.round(v * 1000) / 1000;
// Vom anderen Gerät kommende Werte nie größer übernehmen, als sie sein dürfen
const begrenzt = (wert, hoechstens) => Math.min(hoechstens, Math.abs(wert || 0));
const spielerNr = (nr) => (nr === 1 ? p1 : p2); // Gegenstück zu nrVon(f) + 1
const alleZahlen = (liste) => Array.isArray(liste) && liste.every(Number.isFinite);

function packeStand(runde) {
  return {
    r: runde,
    z: state,
    c: rundeAuf3(clock),
    x: netz.fx.slice(),
    q: siege,
    g: packeTeams(),
    w: wolken.map(packeWolke),
    f: SPIELER().map(packeFigur),
  };
}

function folgeStand(stand, dt) {
  folgeAblauf(stand);
  if (Array.isArray(stand.g)) folgeTeams(stand.g);
  folgeSiegen(stand.q);
  SPIELER().forEach((f, i) => folgeFigur(f, stand.f[i], dt));
  if (Array.isArray(stand.x)) stand.x.forEach(zeigeEffekt);
  wolken.forEach((wolke, i) => folgeWolke(wolke, stand.w?.[i], i, dt));
}

/* ---------- Ablauf und Siegpunkte ---------- */
function folgeAblauf({ z: neu, c, f }) {
  if (neu === state || !['intro', 'fight', 'finish', 'over'].includes(neu)) return;
  if (neu === 'fight') say('');
  if (neu === 'finish') {
    body.className = 'kampf finish';
    const lebenLinks = f[0][3];
    sieger = lebenLinks > 0 ? p1 : p2;
    gegnerVon(sieger).wankt = true;
  }
  if (neu === 'over') {
    sieger = null;
    p1.wankt = p2.wankt = false;
    release();
    body.className = 'over';
    say('K.o.!');
  }
  state = neu;
  clock = +c || 0;
}

function folgeSiegen(neu) {
  if (!Array.isArray(neu) || !neu.every(Number.isInteger)) return;
  if (neu[0] === siege[0] && neu[1] === siege[1]) return;
  siege = neu.slice(0, 2);
  punkte();
}

/* ---------- Tag-Team ---------- */
const packeTeams = () => [
  netz.tag ? 1 : 0,
  ...netz.par,
  ...partnerKaempft,
  ...bank.map((f) => (f ? Math.ceil(f.hp) : 0)),
];
const TEAMS_LEER = [0, 1, 2, 0, 0, 0, 0];
function leseTeams(liste) {
  const [an, partner1, partner2, tausch1, tausch2, leben1, leben2] = liste;
  return { an: !!an, partner: [partner1, partner2], tausch: [tausch1, tausch2], leben: [leben1, leben2] };
}
function folgeTeams(liste) {
  if (liste.length !== TEAMS_LEER.length || !alleZahlen(liste)) return;
  const teams = leseTeams(liste);
  for (const s of [0, 1]) {
    if (!bank[s]) continue;
    if (teams.tausch[s] !== partnerKaempft[s]) tausch(s, true);
    bank[s].hp = clamp(teams.leben[s], 0, LEBEN);
  }
}

/* ---------- Figuren ---------- */
const LAGE = { frei: 0, benommen: 1, gefesselt: 2, erstarrt: 3, kreiselt: 4, geblitzt: 5 };
function lageVon(f) {
  if (f.geblitzt && gefangen(f)) return LAGE.geblitzt; // auch noch im Liegen, damit er steif bleibt
  if (!(f.gas > 0)) return LAGE.frei;
  if (f.kreisel) return LAGE.kreiselt;
  if (f.starr) return LAGE.erstarrt;
  return f.fessel ? LAGE.gefesselt : LAGE.benommen;
}
const packeFigur = (f) => [
  rundeAuf3(f.pos.x),
  rundeAuf3(f.pos.z),
  rundeAuf3(f.y),
  f.hp,
  Math.floor(f.meter),
  ALLE_MOVES.indexOf(f.move),
  rundeAuf3(f.mt),
  f.mid || 0,
  f.hit > 0 ? 1 : 0,
  lageVon(f),
  f.down > 0 ? 1 : 0,
  f.dead ? 1 : 0,
  f.block ? 1 : 0,
  f.duck ? 1 : 0,
  f.walk,
  packeFlug(f.flug),
  f.nass > 0 ? rundeAuf3(f.nass) : 0,
];
const istFigurenliste = (liste) => Array.isArray(liste) && liste.length >= 16 && alleZahlen(liste.slice(0, 15));
/* Ohne zwei vollständige Figuren ist ein Stand unbrauchbar */
const istStand = (s) => Array.isArray(s?.f) && s.f.length === 2 && s.f.every(istFigurenliste);
function folgeFigur(f, liste, dt) {
  const [x, z, y, hp, meter, move, mt, angriffNr, hit, lage, down, dead, block, duck, walk, flug, nass] = liste;
  f.pos.x += (x - f.pos.x) * annaeherung(20, dt);
  f.pos.z += (z - f.pos.z) * annaeherung(20, dt);
  f.y += (y - f.y) * annaeherung(28, dt);
  if (y === 0 && f.y < 0.02) f.y = 0;
  if (hp < f.hp) ruettle(0.08);
  f.hp = clamp(hp, 0, LEBEN);
  folgeBewegung(f, ALLE_MOVES[move] || null, mt, angriffNr);
  Object.assign(f, {
    meter,
    hit,
    gas: lage,
    fessel: lage === LAGE.gefesselt,
    starr: lage === LAGE.erstarrt,
    kreisel: lage === LAGE.kreiselt,
    geblitzt: lage === LAGE.geblitzt,
    down,
    dead: !!dead,
    block: !!block,
    duck: !!duck,
    walk,
  });
  if (Number.isFinite(nass) && Math.abs(nass - f.nass) > 0.4) f.nass = Math.min(9, nass);
  folgeFlug(f, flug, dt);
}
/* Die Bewegung läuft hier selbst weiter und wird nur neu gesetzt, wenn sie eine andere ist oder zu weit abweicht */
function folgeBewegung(f, move, mt, angriffNr) {
  const schonFertig = f.move === null && mt <= f.mt; // hier war sie etwas früher zu Ende
  if (f.angriffDort !== angriffNr || (f.move !== move && !schonFertig)) {
    f.move = move;
    f.mt = mt;
    f.angriffDort = angriffNr;
  } else if (move && Math.abs(f.mt - mt) > 0.12) f.mt = mt;
}

/* Der Flug beim Steinschlag, siehe spezial.js */
const packeFlug = (q) =>
  q
    ? [
        rundeAuf3(q.p.x),
        rundeAuf3(q.p.y),
        rundeAuf3(q.p.z),
        q.st,
        rundeAuf3(q.kipp),
        q.schlag,
        rundeAuf3(q.s.x),
        rundeAuf3(q.s.z),
      ]
    : 0;
function folgeFlug(f, liste, dt) {
  if (!alleZahlen(liste)) {
    f.flug = null;
    return;
  }
  const [x, y, z, abschnitt, kipp, schlag, startX, startZ] = liste;
  const flug = f.flug || (f.flug = { p: V3(x, y, z), s: V3(startX, 0, startZ) });
  flug.z = flug.z || V3();
  if (abschnitt >= 1.5) flug.z.set(x, 0, z);
  const springt = abschnitt !== flug.st && abschnitt > 1; // neuer Abschnitt beginnt woanders am Himmel
  const k = springt ? 1 : annaeherung(26, dt);
  flug.p.x += (x - flug.p.x) * k;
  flug.p.y += (y - flug.p.y) * k;
  flug.p.z += (z - flug.p.z) * k;
  Object.assign(flug, { st: abschnitt, kipp, schlag });
  if (abschnitt === 2) schweif(flug);
}

/* ---------- Stinkewolken ---------- */
const packeWolke = (w) =>
  w.on
    ? [
        rundeAuf3(w.p.x),
        rundeAuf3(w.p.y),
        rundeAuf3(w.p.z),
        rundeAuf3(w.l),
        w.stick ? 1 : 0,
        rundeAuf3(w.v.x),
        rundeAuf3(w.v.z),
      ]
    : 0;
function folgeWolke(wolke, liste, i, dt) {
  const neu = !wolke.on;
  wolke.on = alleZahlen(liste);
  if (!wolke.on) return;
  const [x, y, z, , klebt, vx, vz] = liste;
  wolke.v.set(vx, 0, vz);
  wolke.stick = klebt ? SPIELER()[1 - i] : null;
  if (neu) wolke.p.set(x, y, z);
  else wolke.p.lerp(V3(x, y, z), annaeherung(20, dt));
  gestank(wolke);
}

/* ---------- Effekte ----------
   Gemeldet werden sie mit melde() dort, wo sie entstehen: [laufende Nummer, Art, x, y, z, ...Werte] */
const EFFEKTE = {
  s: (p, anzahl, k) => staub(p, begrenzt(anzahl, 40), begrenzt(k, 4)),
  b: (p, wucht) => burst(p, wucht),
  f: (p, anzahl, kraft, groesse) => brocken(p, begrenzt(anzahl, 40), begrenzt(kraft, 9), begrenzt(groesse, 0.4)),
  r: (p, radius, dauer) => ring(p, begrenzt(radius, 9), begrenzt(dauer, 2) || 0.5),
  E: (p) => krater(p),
  W: (p, x, z, nr) => {
    const f = spielerNr(nr);
    salven[nrVon(f)].s = f.pos.clone();
    abschuss(f, x, z);
  },
  K: (p, nr) => fang(p, spielerNr(nr)),
  P: (p, nr) => strahl.lache(p, spielerNr(nr)),
  T: (p, anzahl, kraft) => strahl.spritz(p, begrenzt(anzahl, 40), begrenzt(kraft, 6)),
  G: (p, x, z, nr, art) => wurf.los(spielerNr(nr), ARTEN[begrenzt(art, ARTEN.length - 1) | 0], V3(x, 0, z)),
  H: (p, nr) => wurf.treffer(spielerNr(nr)),
};
let letzterEffekt = 0; // Nummer des letzten gezeigten, damit keiner doppelt kommt
const effekteAb = (liste) => (letzterEffekt = Array.isArray(liste) ? liste[liste.length - 1]?.[0] || 0 : 0);
function zeigeEffekt(eintrag) {
  if (!Array.isArray(eintrag)) return;
  const [nr, art, x, y, z, ...werte] = eintrag;
  if (!(nr > letzterEffekt) || !alleZahlen(eintrag.slice(2))) return;
  letzterEffekt = nr;
  EFFEKTE[art]?.(V3(x, y, z), ...werte);
}
