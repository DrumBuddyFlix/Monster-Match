/* ========== SPIEL ==========
   Vom Menü in den Kampf und zurück, der Zeitschritt und die Bildschleife. */

/* ---------- Menü, Kampf und Training ---------- */
function raeumeAuf() {
  keinWurf();
  wurzel.weg();
  buehne.weg();
  strahl.weg();
  sieger = null;
  KRATER.value.z = 0;
  $('end').hidden = true;
  snap = true;
}

/* Alle Figuren und Effekte zurücksetzen, bevor eine Szene ohne Kampf beginnt */
function allesRuhig() {
  release();
  bankLeeren();
  for (const f of gaeste) if (f) f.flug = null;
  for (const f of [...heroes, ...foes]) if (f) reset(f);
  raeumeAuf();
  laser.weg();
  hudAn = false;
}

function menu() {
  turnier.schluss();
  allesRuhig();
  siege = [0, 0];
  schritt(1);
  state = 'menu';
  ich = 0;
  Object.assign(netz, { rolle: '', bereit: 0, gesehen: false });
  if (ort === 'dojo') verlasseDojo();
  ortWechsel(arenaWahl); // davor war es vielleicht das Dojo oder die Arena des anderen Geräts
  body.className = 'menu';
  body.dataset.modus = modus;
  say('');
  teller.visible = true;
  dreh = (hero * 2 * PI) / heroes.length;
  eigen = 0;
  choose(hero, level);
}

function fight() {
  if (!kannStarten()) return;
  release();
  for (const k of Object.keys(shown)) delete shown[k];
  state = 'intro';
  clock = 0;
  body.className = 'kampf';
  body.dataset.modus = modus;
  p1 = heroes[modus === 'netz' ? netz.h1 : hero];
  p2 = zweiter();
  for (const f of SPIELER()) {
    reset(f);
    f.cur = { ...POSE.guard };
  }
  achse.set(1, 0, 0);
  bankNeu();
  punkte();
  raeumeAuf();
  hudAn = true;
  hud3.neu();
  sprueche.neu();
  teller.visible = false;
  choose(hero, level);
  hud();
}

let vorDojo = null; // Modus und Stufe, zu denen es nach dem Training zurückgeht
function training() {
  if (!foes[0] || !heroes[hero]) return;
  const vorher = { modus, level };
  if (modus === 'netz') netz.aus();
  modus = 'solo';
  level = 0;
  ortWechsel('dojo');
  fight();
  vorDojo = vorher;
  dojo.an();
}
function verlasseDojo() {
  if (vorDojo) ({ modus, level } = vorDojo);
  vorDojo = null;
}

const naechsterGegner = () => (modus === 'solo' && p1.win && level < STUFEN.length - 1 ? level + 1 : null);
function endbildschirm() {
  const naechster = turnier.laeuft ? null : naechsterGegner();
  if (turnier.laeuft) $('again').textContent = turnier.knopfText();
  else if (naechster) $('again').textContent = 'Weiter gegen ' + STUFEN[naechster].name;
  else $('again').textContent = modus === 'solo' ? 'Nochmal kämpfen' : 'Revanche';
  $('nochmal').hidden = !naechster;
  $('end').hidden = false;
}
function weiterspielen() {
  if (modus === 'netz') return netz.klar();
  if (turnier.laeuft) return turnier.weiter();
  const naechster = naechsterGegner();
  if (naechster) choose(hero, naechster);
  fight();
}

/* ---------- Ein Zeitschritt ---------- */
function step(dt) {
  time += dt;
  clock += dt;
  UHR.value = time;
  if (state === 'laden') return;
  if (state === 'menu') return drehscheibe(dt);
  if (state === 'feier') return turnier.schritt(dt);
  if (state === 'intro') {
    say(clock < 0.9 ? 'Bereit?' : 'Kampf!');
    if (clock > 1.5) {
      state = 'fight';
      say('');
    }
  }
  if (state === 'finish' && netz.rolle !== 'gast' && finishVorbei()) finish(sieger, gegnerVon(sieger));
  if (state === 'over') {
    if (clock > 1.1 && !p1.win && !p2.win) jubel(p1.dead ? p2 : p1);
    if (clock > 2 && $('end').hidden) endbildschirm();
  }
  if (netz.rolle === 'gast') return netz.folgen(dt);

  bankLauf(dt);
  bewegeKaempfer(dt);
  drehe(dt);
  for (const f of SPIELER()) {
    stelleDar(f, dt);
    holeNach(f);
  }
  wolken.forEach((wolke) => wolke.on && wolkenSchritt(wolke, dt));
  wurf.schritt(dt, true);
  if (ort === 'dojo') dojo.schritt(dt);
  salven.forEach((salve) => salve.on && salvenSchritt(salve, dt));
  hud();
  if (netz.rolle === 'host') netz.senden();
}

/* Der Finish-Move ist gezeigt oder die Zeit dafür abgelaufen */
function finishVorbei() {
  const unterwegs = sieger.move || wolken.some((q) => q.on) || salven.some((q) => q.on) || wurf.von(sieger);
  return !unterwegs && clock > (modus === 'solo' && sieger === p2 ? 0 : 5);
}
function jubel(w) {
  if (w.flug) return;
  w.win = true;
  w.move = null;
  say(w.wert.name + ' gewinnt!');
}

/* ---------- Bildschleife ---------- */
let letztesBild = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const vergangen = (now - letztesBild) / 1000;
  const dt = Math.min(0.05, vergangen);
  letztesBild = now;
  if (!pause) {
    if (stop > 0) stop -= dt;
    else {
      const spielzeit = lupe > 0 ? dt * 0.28 : dt;
      if (lupe > 0) lupe -= dt;
      const anzahl = spielzeit > 0.025 ? 2 : 1; // auf langsamen Geräten zwei kleine Schritte statt eines großen
      for (let i = 0; i < anzahl; i++) step(spielzeit / anzahl);
    }
    effekte(dt * (lupe > 0 ? 0.45 : 1));
    camera(dt);
    sprueche.setze();
  }
  netz.takt();
  dojo.bild();
  bild();
  if (!pause && state !== 'feier') guete.takt(vergangen * 1000);
}
