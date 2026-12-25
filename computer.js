/* ========== COMPUTERGEGNER ==========
   Erst Reflexe (blocken, ausweichen), dann in Abständen eine Entscheidung (laufen, angreifen, Tricks).
   L = Stufe aus werte.js, die Zahlen darin sind Wahrscheinlichkeiten. */
const NAHTRICKS = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6'];
const FERNTRICKS = ['sturm', 'flut', 'gebiss', 'ranken']; // eigene Kombinationen mit großer Reichweite
/* Spezialmoves, denen man nur mit gutem Zeitgefühl entkommt: ab dieser Sekunde weicht der Computer aus */
const AUSWEICHEN_AB = new Map([
  [MOVE.laserblick, 0.7],
  [MOVE.wasserstrahl, 0.7],
  [MOVE.monsterschuss, SCHUSS - 0.12],
  [MOVE.blitzdings, BLITZDINGS.blitz - 0.15],
]);
const chance = (p) => Math.random() < p;

/* Liefert die gewünschte Bewegung, Angriffe löst es selbst über act() aus */
function computerZug(f, foe, L, abstand, dt) {
  const sep = abstand - (f.rig.radius + foe.rig.radius - 2 * NORMALER_RADIUS);
  if (f.guard > 0) f.guard -= dt;
  achteAufHiebe(f, foe, L, sep);
  achteAufSpezialmoves(f, foe, L);
  if ((f.hit > 0 || f.gehauen) && foe.mid !== f.sawH) {
    f.sawH = foe.mid;
    if (chance(L.frei * 0.5)) act(f, 'step');
  }
  const partner = bank[nrVon(f)];
  if (partner && f.hp < 40 && partner.hp > f.hp + 15 && sep > 2 && chance(dt * 1.5)) act(f, 'tag');
  nachDemAufstehen(f, L);
  f.inp.block = f.guard > 0;
  if ((f.think -= dt) <= 0) entscheide(f, foe, L, sep);
  return f.inp;
}

/* Blocken. Wer immer dasselbe macht, wird durchschaut. */
function achteAufHiebe(f, foe, L, sep) {
  if (!foe.move || foe.mid === f.saw || foe.move.spezial) return;
  f.saw = foe.mid;
  // Folgt rechts auf links, zählt das als Wiederholung, umgekehrt nicht: Abwechselnde Schläge durchschaut er also nicht
  const wiederholt = foe.move === f.letzt || (foe.move === MOVE.punchR && f.letzt === MOVE.punchL);
  f.gleich = wiederholt ? (f.gleich || 0) + 1 : 0;
  f.letzt = foe.move;
  if (sep < 2.5 && chance(L.block + (f.gleich > 2 && L.duckt ? 0.15 : 0))) f.guard = 0.4 + Math.random() * 0.2;
}

function achteAufSpezialmoves(f, foe, L) {
  const wolke = wolken[nrVon(foe)];
  const salve = salven[nrVon(foe)];
  const ausweichenAb = AUSWEICHEN_AB.get(foe.move);
  if (wolke.on && wolke.by === foe && wolke.id !== f.sawC) {
    f.sawC = wolke.id;
    f.dodge = chance(L.weicht);
  }
  if (ausweichenAb && foe.mid !== f.sawL) {
    f.sawL = foe.mid;
    f.wegL = chance(L.weicht * 0.55);
  }
  if (f.wegL && foe.mt > ausweichenAb) {
    f.wegL = false;
    act(f, 'step');
  }
  if (salve.on && salve.by === foe && salve.id !== f.sawW) {
    f.sawW = salve.id;
    if (chance(L.weicht * 0.55)) act(f, 'step');
  }
  if (f.dodge && wolke.on && wolke.p.distanceTo(f.pos) < 2.1) {
    f.dodge = false;
    act(f, 'step');
  }
}

function nachDemAufstehen(f, L) {
  if (f.down > 0) f.lag = true;
  else if (f.lag) {
    f.lag = false;
    if (chance(L.block + 0.2)) {
      f.guard = 0.5;
      f.think = 0;
    }
  }
}

function entscheide(f, foe, L, sep) {
  const will = f.inp;
  f.think = L.denkt * (0.7 + Math.random() * 0.6);
  will.fwd = will.back = will.down = false;
  const lust = Math.random();

  if (f.konter) {
    f.konter = false;
    if (sep < 2.4 && foe.prall > 0 && chance(L.angriff + 0.15)) return kontern(f, L);
  }
  if (sep < 2.4 && !(foe.down > 0) && chance(L.duckt)) {
    will.down = f.unten = true;
    f.think = 0.24;
    return;
  }
  if (f.unten) {
    f.unten = false;
    if (foe.move && sep < 2.3) return act(f, 'kick');
  }
  // Hochgeschleuderten Gegner nachtreten
  if (foe.y > 0.3 && foe.hit > 0 && sep < 2.6 && chance(L.kombo)) return act(f, 'kick');
  const geschoss = wurf.von(foe);
  if (geschoss && geschoss !== f.sawG) {
    f.sawG = geschoss;
    if (chance(L.weicht * 0.6)) act(f, geschoss.art === 'flut' ? 'up' : 'step');
  }
  if ((nachsetzbar(foe) || laedtAuf(foe)) && !foe.flug && chance(L.angriff)) return bedraenge(f, L, sep);
  if (foe.down > 0 || foe.gas > 0 || foe.flug) {
    will.back = sep < 2;
    return;
  }

  if (spezialLohnt(f, sep) && lust < L.angriff) act(f, 'special');
  else if (spezialZuNah(f, sep) && chance(L.trick * 2)) act(f, 'k7');
  else if (chance(L.trick * (sep < 3 ? 1 : 0.4))) act(f, passenderTrick(f, foe, sep));
  else if (sep > 1.85) will.fwd = lust < 0.35 + L.angriff * 0.7;
  else if (lust < L.angriff) {
    act(f, chance(0.4) ? 'kick' : 'punch');
    if (chance(L.kombo)) act(f, chance(0.3) ? 'kick' : 'punch');
  } else if (lust < L.angriff + 0.1) act(f, foe.move && chance(L.trick * 2) ? 'k7' : 'step');
  else will.back = chance(0.5);
}

/* Der Gegner ist gefangen oder lädt gerade auf: hin und draufhauen */
function bedraenge(f, L, sep) {
  if (sep > 1.85) {
    f.inp.fwd = true;
    return;
  }
  act(f, chance(0.4) ? 'kick' : 'punch');
  if (chance(L.kombo)) act(f, 'punch');
}

function kontern(f, L) {
  act(f, chance(L.trick * 1.6) ? 'k2' : chance(0.5) ? 'kick' : 'punch');
  if (chance(L.kombo)) act(f, 'punch');
}

function spezialLohnt(f, sep) {
  const spezial = SPEZIAL[f.wert.art];
  return spezial && f.meter >= 100 && sep < spezial.weite && sep > (spezial.abstand || 0);
}

/* Leiste voll, aber ohne Abstand würde das Aufladen gestört: erst einmal weg hier */
const spezialZuNah = (f, sep) => f.meter >= 100 && sep <= (SPEZIAL[f.wert.art]?.abstand || 0);

function passenderTrick(f, foe, sep) {
  if (sep < 2.4) return foe.block ? 'k6' : NAHTRICKS[(Math.random() * NAHTRICKS.length) | 0];
  return sep < 4 && FERNTRICKS.includes(f.wert.eigen?.move) ? 'k3' : 'k2';
}
