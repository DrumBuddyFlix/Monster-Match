/* ========== KAMPFREGELN ==========
   Was eine Figur darf, wann ein Treffer zählt, was er anrichtet und wie ein Kampf endet. */

const aktiv = () => state === 'fight' || state === 'finish';
const busy = (f) =>
  !(state === 'fight' || (state === 'finish' && f === sieger)) ||
  f.hit > 0 ||
  f.prall > 0 ||
  f.gas > 0 ||
  f.down > 0 ||
  f.dead;

/* ---------- Angriffe beginnen ---------- */

/* Außer Puste: Wer ohne Atempause auf die Tasten hämmert, wird langsam. Kombinationen und kurze Pausen helfen. */
function zaehleHiebe(f, m) {
  if (m.spezial || m.kombo || m.schub) {
    f.hiebe = 0;
    f.matt = false;
    return;
  }
  f.hiebe = time - f.hiebT < PUSTE.pause ? f.hiebe + 1 : 1;
  f.matt = f.hiebe > PUSTE.ab;
}

function attack(f, m) {
  zaehleHiebe(f, m);
  f.move = m;
  f.mt = 0;
  f.done = false;
  f.queue = null;
  f.mid = ++ids;
  f.gestoert = 0;
}

const merke = (f, k) => {
  f.merk = [k, time];
};

/* Eine Taste oder Kombination ausführen. Geht es gerade nicht, merkt sich das Spiel die Taste kurz. */
function act(f, k) {
  if (k === 'tag') return tausch(nrVon(f));
  f.merk = null;
  if (k === 'step' && kannSichBefreien(f)) return befreien(f);
  if (busy(f)) return merke(f, k);
  if (k !== 'special' && darfNachgehen(f)) f.move = null;
  if (k === 'punch' || k === 'kick') return hieb(f, k);
  if (k[0] === 'k') return trick(f, k);
  const tu = { special: spezialmove, up: sprung, step: ausweichen }[k];
  if (!tu) return;
  if (f.move) merke(f, k);
  else tu(f);
}

function hieb(f, k) {
  const m = k === 'kick' ? MOVE.kick : (f.alt ^= 1) ? MOVE.punchL : MOVE.punchR;
  if (!f.move) attack(f, m);
  else if (f.move.kombo) merke(f, k);
  else if (!f.move.spezial) f.queue = m;
}

const komboMove = (f, id) => {
  const k = KOMBOS.find((q) => q.id === id);
  return k && MOVE[k.move || f.wert.eigen?.move];
};
function trick(f, k) {
  const m = komboMove(f, k);
  const beschaeftigt = f.move && (f.move.spezial || f.move.kombo || m?.schub);
  if (!m || f.kCd > 0 || beschaeftigt || (m.schub && f.y > 0)) return merke(f, k);
  f.kCd = m.pause ?? KOMBOPAUSE;
  f.stepT = 0;
  attack(f, m);
  f.kNr = k;
  if (m.absprung) {
    f.vy = m.absprung;
    f.y = Math.max(f.y, 0.001);
    staub(f.pos, 6);
  } else if (f.y > 0) f.vy = Math.min(f.vy, -8);
  if (m.schutz) f.schutz = m.schutz;
  dojo.gemacht(f, k);
}

function spezialmove(f) {
  const { art } = f.wert;
  if (!art || f.meter < 100 || f.y) return;
  attack(f, MOVE[art]);
  dojo.gemacht(f, 'sp');
  SPEZIAL[art].start?.(f);
}

function sprung(f) {
  if (f.y) return;
  f.vy = 5.6;
  f.y = 0.001;
  staub(f.pos, 5);
}

function ausweichen(f) {
  if (f.stepCd > 0 || f.y) return;
  f.stepT = 0.32;
  f.stepCd = 0.7;
  f.stepDir *= -1;
  staub(f.pos, 4);
}

/* Befreiung: Wer getroffen wird und Ausweichen drückt, stößt den Angreifer weg */
const gefangen = (f) => f.gas > 0 || f.down > 0;
const kannSichBefreien = (f) => state === 'fight' && f.freiCd <= 0 && !f.dead && (gefangen(f) ? f.gehauen : f.hit > 0);
function befreien(f) {
  const foe = gegnerVon(f);
  if (gefangen(f)) losgelassen(f);
  Object.assign(f, { hit: 0, serie: 0, merk: null, freiCd: BEFREIUNG.pause, schutz: 0.45, stepCd: 0.5 });
  Object.assign(foe, { move: null, queue: null, merk: null, prall: BEFREIUNG.starr, push: BEFREIUNG.stoss });
  burst(V3(f.pos.x, 1.2, f.pos.z), richtungVon(f));
  ring(f.pos, 2.4, 0.4);
  if (!bot) ton.spiel('gut');
  dojo.gemacht(f, 'frei');
}

/* Alles, womit ein Spezialmove jemanden festhält, in Ruhe */
const UNGEFANGEN = {
  gas: 0,
  down: 0,
  offen: 0,
  gehauen: false,
  fessel: false,
  starr: false,
  kreisel: false,
  geblitzt: false,
};
const losgelassen = (f) => Object.assign(f, UNGEFANGEN);

/* ---------- Nachsetzen: Wen ein Spezialmove erwischt hat, der kann danach noch gehauen werden ---------- */
const nachsetzbar = (f) => f.offen > 0 && gefangen(f) && !f.dead;
const treffbar = (f) => frei(f) || nachsetzbar(f);
const darfNachgehen = (f) =>
  !!f.move?.spezial && f.done && f.mt > f.move.at + NACHSETZEN.ab && nachsetzbar(gegnerVon(f));

function nachgesetzt(t, by, art, m, wert) {
  const schaden = Math.max(1, Math.round(schadenVon(wert, t.wert, art, m) * NACHSETZEN.anteil));
  t.hp = Math.max(0, t.hp - schaden);
  t.offen--;
  t.gehauen = true;
  t.push = Math.max(t.push, 0.8);
  t.cur.tx -= 0.35; // zuckt kurz
  t.cur.hx -= 0.3;
  ladeAuf(by, LADEN.treffer * NACHSETZEN.anteil * by.wert.lade);
  stop = calm ? 0 : 0.05;
  ruettle(0.09);
  burst(V3(t.pos.x, t.down > 0 ? 0.5 : 1.2, t.pos.z), richtungVon(by));
  dojo.treffer(t, by, schaden);
  if (!t.hp) besiegt(t, by, false);
}

/* ---------- Stören: Solange ein Spezialmove auflädt, brechen ihn genug Treffer ab ---------- */
const amAufladen = (move, mt) => !!move?.spezial && mt < move.at;
const laedtAuf = (f) => amAufladen(f.move, f.mt);
/* Für Ton und Sprüche, auch auf dem Gerät, das nur nachstellt: move und mt vom vorigen Bild, schaden seitdem */
const istGestoert = (f, move, mt, schaden) => schaden > 0 && !f.move && amAufladen(move, mt + 0.05);

function stoere(f) {
  Object.assign(f, { move: null, queue: null, flug: null, meter: STOEREN.leiste });
  ring(f.pos, 1.8, 0.35);
}

/* ---------- Treffer ----------
   t = wer getroffen wird, by = wer trifft, art = 'schlag', 'tritt' oder 'spezial', m = Kombination, falls es eine war.
   wert = Werte dessen, der angegriffen hat. Bei Geschossen kann das nach einem Wechsel der Partner von by sein. */
function trefferAuf(t, by, art, m, wert = by.wert) {
  if (t === sieger) return;
  if (nachsetzbar(t)) return nachgesetzt(t, by, art, m, wert);
  const spezial = art === 'spezial';
  const geblockt = !spezial && t.block && !m?.durchBlock;
  if (laedtAuf(t) && (spezial || ++t.gestoert >= STOEREN.treffer)) stoere(t);
  const zaeh = !spezial && !!t.move?.spezial; // sonst läuft ein Spezialmove trotz Treffer weiter
  const sitzt = !geblockt && !zaeh;
  const schaden = geblockt ? GEBLOCKT * (m ? 2 : 1) : schadenVon(wert, t.wert, art, m);

  t.hp = Math.max(0, t.hp - schaden);
  ladeAuf(by, spezial || geblockt ? 0 : LADEN.treffer * by.wert.lade);
  ladeAuf(t, (geblockt ? 2 : LADEN.eingesteckt) * (t.wert.lade || 0));

  if (geblockt) {
    by.prall = PRALL;
    Object.assign(t, { guard: 0, think: 0, konter: true });
  } else if (!spezial && !m) {
    t.serie = time - t.serieT < 0.62 ? t.serie + 1 : 1;
    t.serieT = time;
  }
  if (sitzt) {
    t.move = t.queue = null;
    stop = calm ? 0 : 0.06;
    ruettle(art === 'tritt' ? 0.13 : 0.08);
  }

  if (spezial) {
    t.y = 0;
    t.fessel = t.starr = t.kreisel = t.geblitzt = false;
    t.offen = NACHSETZEN.hoechstens;
    SPEZIAL[wert.art].treffer(t, by);
  } else {
    stosse(t, wert.wucht, art, m, geblockt);
    if (sitzt) {
      if (m) komboTreffer(t, m);
      else t.hit = 0.26;
    }
    const wo = V3(t.pos.x, art === 'tritt' ? 1.15 : 1.4, t.pos.z).addScaledVector(achse, -0.4 * richtungVon(by));
    burst(wo, richtungVon(by));
    // Der dritte schnelle Treffer wirft um, ein Treffer in der Luft auch
    if (sitzt && !m && (t.serie >= SERIE || t.y > 0.3)) {
      Object.assign(t, { serie: 0, down: 0.8, push: 6, y: 0.01, vy: 2.4 });
      by.push = 2.5;
    }
  }

  dojo.treffer(t, by, schaden);
  if (!t.hp) besiegt(t, by, spezial);
}

function besiegt(t, by, spezial) {
  if (state === 'fight' && bank[nrVon(t)]?.hp > 0) raus(t);
  else if (spezial || state === 'finish') finish(by, t);
  else schluss(by, t);
}

const ladeAuf = (f, menge) => {
  f.meter = Math.min(100, f.meter + menge);
};

function schadenVon(von, auf, art, m) {
  const grund =
    art === 'spezial' ? von.spezialSchaden * auf.haelt.spezial : von[art] * (m ? m.faktor : 1) * auf.haelt.normal;
  const wirkung = WIRKUNG[von.klasse]?.[auf.klasse] || 1;
  return Math.max(1, Math.round(grund * wirkung));
}

const STOSS = { schlag: { frei: 2.6, geblockt: 1.2 }, tritt: { frei: 5, geblockt: 2 } };
function stosse(t, wucht, art, m, geblockt) {
  const stoss = m ? m.stoss * (geblockt ? 0.45 : 1) : STOSS[art][geblockt ? 'geblockt' : 'frei'];
  t.push = stoss * wucht;
}

function komboTreffer(t, m) {
  t.serie = 0;
  if (m.um) Object.assign(t, { hit: 0.26, down: m.um, y: 0.01, vy: m.hoch || 3.2, flug: null });
  else {
    t.hit = m.jonglage || m.taumel || 0.4;
    if (m.hoch) {
      t.y = Math.max(t.y, 0.01);
      t.vy = m.hoch;
    }
  }
  ruettle(0.22);
}

/* ---------- Ein Kämpfer, ein Zeitschritt ----------
   will = gewünschte Bewegung {fwd, back, down, block}, dir = +1 für p1, -1 für p2, sep = Abstand der beiden */
const ABLAUFEND = ['hit', 'down', 'stepCd', 'kCd', 'prall', 'freiCd'];
const RAND = 7.3; // weiter weichen die Kämpfer nicht auseinander
const NORMALER_RADIUS = 0.72; // breitere Figuren reichen und treffen entsprechend weiter

function kaempferSchritt(f, foe, will, dir, sep, dt) {
  atme(f, dt);
  zeitenAblaufen(f, dt);
  const k = { nah: sep - (foe.rig.radius - NORMALER_RADIUS), sep, dir, dt };
  if (f.move === MOVE.steinschlag) return steinschlag(f, foe, k);
  f.flug = null;
  if (will.fwd && darfNachgehen(f)) f.move = null;
  haltung(f, will);
  if (f.gas <= 0) f.fessel = f.starr = f.kreisel = false;
  if (!gefangen(f)) losgelassen(f);
  if (state === 'fight') ladeAuf(f, LADEN.proSekunde * f.wert.lade * dt);
  laufen(f, will, k);
  fallen(f, dt);
  if (f.push > 0.05) {
    f.pos.addScaledVector(achse, -dir * f.push * dt);
    f.push *= Math.exp(-7 * dt);
  }
  if (f.move) angriffSchritt(f, foe, k);
}

function atme(f, dt) {
  if (f.move && !f.move.spezial) f.hiebT = time;
  else if (f.matt && time - f.hiebT > PUSTE.pause) f.matt = false;
  if (f.matt && !bot && Math.random() < dt * 16) schwitze(f);
}

function zeitenAblaufen(f, dt) {
  for (const zeit of ABLAUFEND) if (f[zeit] > 0) f[zeit] -= dt;
  if (f.gas > 0 && (f.gas -= dt) <= 0) f.down = 1.2;
  if (f.down > 0) f.schutz = AUFSTEHEN;
  else if (f.schutz > 0) f.schutz -= dt;
}

function haltung(f, will) {
  const bereit = !busy(f) && !f.y && !f.move;
  f.block = bereit && !!will.block;
  f.duck = (bereit && !!will.down && !f.block) || !!f.move?.geduckt;
}

function laufen(f, will, { sep, dir, dt }) {
  const { tempo } = f.wert;
  const richtung = (will.fwd ? 1 : 0) - (will.back ? 1 : 0);
  f.walk = 0;
  if (richtung && !busy(f) && !f.move && !f.block && !f.duck && !(richtung < 0 && sep > RAND)) {
    f.pos.addScaledVector(achse, dir * richtung * (richtung > 0 ? 3.1 : 2.5) * tempo * dt);
    f.walk = richtung;
  }
  if (f.stepT > 0) {
    f.stepT -= dt;
    const seitwaerts = f.stepDir * 5.2 * (0.5 + 0.5 * tempo) * dt;
    f.pos.x -= achse.z * seitwaerts;
    f.pos.z += achse.x * seitwaerts;
    f.walk = 1;
  }
}

function fallen(f, dt) {
  if (!(f.y > 0)) return;
  f.vy -= 17 * dt;
  f.y = Math.max(0, f.y + f.vy * dt);
  if (f.y) return;
  if (f.nass > 0 && f.down > 0) {
    melde('T', f.pos, 34, 4);
    if (!bot) strahl.spritz(V3(f.pos.x, 0.15, f.pos.z), 34, 4);
    ruettle(0.3);
  } else if (f.wert.schwebt) {
    staub(f.pos, 12, 1.5);
    ruettle(0.1);
  } else staub(f.pos, 6);
}

function angriffSchritt(f, foe, k) {
  const m = f.move;
  if (m.wurf) wurfSchritt(f, foe, m);
  else if (m.spezial) SPEZIAL[f.wert.art].schritt(f, foe, k);
  else if (m.schub) schubSchritt(f, m, k);
  else if (m.kombo) komboSchritt(f, foe, m, k);
  else hiebSchritt(f, foe, m, k);
}

function wurfSchritt(f, foe, m) {
  if (f.done || f.mt < m.at) return;
  f.done = true;
  if (m.spezial) f.meter = 0;
  wurf.los(f, m.wurf, foe.pos);
}

function schubSchritt(f, m, { nah, sep, dir, dt }) {
  const [von, bis, tempo] = m.schub;
  const platz = tempo < 0 ? sep < RAND : nah > 1.5;
  if (f.mt >= von && f.mt < bis && platz) f.pos.addScaledVector(achse, dir * tempo * dt);
}

function komboSchritt(f, foe, m, { nah, dir, dt }) {
  if (m.sprint) {
    const [von, bis, tempo] = m.sprint;
    if (f.mt >= von && f.mt < bis && nah > 1.5) f.pos.addScaledVector(achse, dir * tempo * dt);
  }
  if (f.done || f.mt < m.ab || f.mt >= m.bis) return;
  const weite = m.reach * (m.reach > 2.9 ? 1 : f.wert.reichweite) + (f.rig.radius - NORMALER_RADIUS);
  if (nah < weite && foe.y < (m.tief ? 0.25 : 1.3) && treffbar(foe) && !(foe.duck && !m.auchUnten)) {
    f.done = true;
    trefferAuf(foe, f, m.kombo, m);
  }
}

function hiebSchritt(f, foe, m, { nah, dir, dt }) {
  if (f.mt < 0.14) f.pos.addScaledVector(achse, dir * dt * 2.2);
  if (f.done || f.mt < m.at) return;
  f.done = true;
  const art = TREFFERART.get(m);
  const weite = m.reach * f.wert.reichweite + (f.rig.radius - NORMALER_RADIUS);
  const hoehe = Math.abs(f.y - foe.y) < (art === 'tritt' ? 1.25 : 0.55);
  if (nah < weite && hoehe && treffbar(foe) && !(foe.duck && art === 'schlag')) trefferAuf(foe, f, art);
}

/* ---------- Ende eines Kampfes ---------- */

/* Letzter Treffer sitzt: Der Verlierer taumelt, der Gewinner darf seinen Spezialmove gratis zeigen */
function schluss(w, l) {
  if (bot || !w.wert.art) return finish(w, l);
  state = 'finish';
  clock = 0;
  sieger = w;
  keinWurf();
  w.meter = 100;
  w.queue = null;
  losgelassen(l); // auch wer schon liegt, steht für den Finish-Move noch einmal auf
  Object.assign(l, { wankt: true, move: null, queue: null, hit: 0, schutz: 0, walk: 0, block: false, duck: false });
  body.className = 'kampf finish';
  say('Finish!');
  lupe = calm ? 0 : 0.4;
  if (modus === 'solo' && w === p2) {
    l.schutz = 0;
    attack(w, MOVE[w.wert.art]);
    if (w.wert.art === 'steinschlag') finish(w, l);
  }
}

function finish(w, l) {
  state = 'over';
  clock = 0;
  sieger = null;
  if (!bot) siege[nrVon(w)]++;
  punkte();
  Object.assign(l, { dead: true, wankt: false, move: null, flug: null, hit: 0, down: 0, walk: 0 });
  if (!l.starr && !l.fessel && !l.geblitzt) l.gas = 0;
  if (!w.flug && !w.move?.klingtAus) w.move = null;
  Object.assign(w, { queue: null, walk: 0, block: false, duck: false });
  release();
  body.className = 'over';
  say('K.o.!');
  lupe = calm ? 0 : 0.7;
}
