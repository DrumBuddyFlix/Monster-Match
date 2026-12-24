/* ========== AUSWAHL ==========
   Die Drehscheibe im Menü: Figuren durchblättern, Karte mit Werten, Tag-Team zusammenstellen. */
const RADIUS = 2.9; // so weit stehen die Figuren von der Mitte der Drehscheibe entfernt
let dreh = 0; // Drehung der Scheibe
let eigen = 0; // Drehung der gewählten Figur um sich selbst
const bilder = []; // kleine Bilder der eigenen Figuren
const gegnerBilder = []; // und der Computergegner, für den Turnierplan

const teller = baueTeller();
function baueTeller() {
  const profil = [
    [0, 0.3],
    [3.35, 0.3],
    [3.42, 0.26],
    [3.42, 0.08],
    [3.6, 0],
    [3.6, -0.2],
  ].map((p) => new T.Vector2(...p));
  const reif = (radius, dicke, seiten, hoehe) =>
    new T.TorusGeometry(radius, dicke, seiten, 90).rotateX(PI / 2).translate(0, hoehe, 0);
  const scheibe = new T.Mesh(mitStoff(new T.LatheGeometry(profil, 72), NR.fels), STOFF);
  scheibe.receiveShadow = true;
  const gruppe = new T.Group();
  gruppe.scale.set(1.15, 1, 1.15);
  gruppe.add(
    scheibe,
    new T.Mesh(mitStoff(reif(3.44, 0.045, 8, 0.24), NR.gold), STOFF),
    new T.Mesh(mitStoff(reif(3.47, 0.02, 6, 0.14), NR.glut), STOFF),
  );
  gruppe.visible = false;
  scene.add(gruppe);
  return gruppe;
}

/* ---------- Wer steht auf der Scheibe? Im ersten Schritt die eigenen Kämpfer, im zweiten die Gegner ---------- */
const gegnerWahl = () => body.dataset.schritt === '2' && modus !== 'netz';
const kreis = () => (gegnerWahl() && modus === 'solo' ? foes : heroes);
const platz = () => {
  if (!gegnerWahl()) return hero;
  return modus === 'solo' ? level : hero2;
};
function waehle(i) {
  if (!gegnerWahl()) return choose(i, level);
  if (modus === 'solo') return choose(hero, mod(i, STUFEN.length));
  hero2 = mod(i, heroes.length);
  choose(hero, level);
}
function schritt(n) {
  body.dataset.schritt = n;
  if (n === 2) $('gegner').insertBefore($('team'), $('los'));
  else $('wohin').prepend($('team'));
}
/* Neue Gruppe auf der Scheibe: mit Schwung und Staub hereindrehen */
function auftritt() {
  eigen = 0;
  dreh = (platz() * 2 * PI) / kreis().length - (calm ? 0 : 2.4);
  if (!calm)
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628;
      staub(V3(Math.sin(a) * RADIUS, 0, Math.cos(a) * RADIUS), 3, 1.3);
    }
  choose(hero, level);
}

/* ---------- Ziehen: Bei jeder Figur rastet die Scheibe spürbar ein, die Auswahl wechselt schon beim Ziehen mit ---------- */
const ZUG = {
  proPixel: 0.009, // Drehung je Pixel
  raste: 3, // je höher, desto fester hält die Scheibe
  wischen: 22, // so viele Pixel ...
  wischZeit: 260, // ... in höchstens so vielen Millisekunden gelten als Wischen
};
let zug = null;
const eingerastet = (stelle) => {
  const n = Math.round(stelle);
  const rest = stelle - n;
  return n + Math.sign(rest) * 0.5 * Math.pow(2 * Math.abs(rest), ZUG.raste);
};
const raste = (n) => {
  if (n === zug.n) return;
  zug.n = n;
  waehle(n);
  ton.spiel('raste');
};
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'menu') return;
  const winkel = (2 * PI) / kreis().length;
  const n = Math.round(dreh / winkel);
  zug = { x: e.clientX, von: dreh, t: e.timeStamp, winkel, n, start: n };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!zug) return;
  const stelle = (zug.von - (e.clientX - zug.x) * ZUG.proPixel) / zug.winkel;
  dreh = eingerastet(stelle) * zug.winkel;
  raste(Math.round(stelle));
});
canvas.addEventListener('pointerup', (e) => {
  if (!zug) return;
  const weg = zug.x - e.clientX;
  const gewischt = Math.abs(weg) > ZUG.wischen && e.timeStamp - zug.t < ZUG.wischZeit;
  if (zug.n === zug.start && gewischt) raste(zug.start + Math.sign(weg));
  zug = null;
});
canvas.addEventListener('pointercancel', () => {
  zug = null;
});

/* Die Scheibe in jedem Zeitschritt bewegen */
function drehscheibe(dt) {
  const figuren = kreis();
  const winkel = (2 * PI) / figuren.length;
  const gewaehlt = platz();
  if (!zug) dreh = angle(dreh, gewaehlt * winkel, 1 - Math.exp(-9 * dt));
  if (!calm && !zug) eigen += dt * 0.5;
  teller.rotation.y = -dreh;
  figuren.forEach((f, i) => {
    if (!f) return;
    const a = i * winkel - dreh;
    f.pos.set(Math.sin(a) * RADIUS, 0, Math.cos(a) * RADIUS);
    f.y = 0.3;
    f.root.rotation.y = a + (i === gewaehlt ? Math.sin(eigen) * 0.75 : 0);
    const vorn = Math.cos(a) > 0.2;
    if (f.wirft !== vorn) schatten(f, vorn); // nur die vorderen werfen Schatten, das spart Rechenzeit
    animate(f, dt, time, { pose: POSE.show, offen: true });
  });
}

/* ---------- Auswählen und anzeigen ---------- */
const duText = (i) => (modus === 'netz' && ich === i ? ' (du)' : '');

function choose(h, l) {
  h = mod(h, heroes.length);
  const neu = h !== hero;
  hero = h;
  level = l;
  if (state === 'menu' || modus !== 'netz') p1 = heroes[h] || p1;
  if (state !== 'menu') p2 = zweiter() || p2;
  $('weiter').disabled = !heroes[h];
  $('dojo').disabled = !heroes[h] || !foes[0];
  $('n1').textContent = p1.wert.name + duText(0);
  $('n2').textContent = (modus === 'solo' ? STUFEN[l].name : KAEMPFER[hero2].name) + duText(1);
  schild();
  if (state === 'menu' && modus === 'netz') {
    if (neu) netz.bereit = 0;
    netz.zeig();
  }
  document.querySelectorAll('[data-modus]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modus === modus));
  teamBild();
  if (!gegnerWahl()) karte(KAEMPFER[h], 'Wähle deinen Kämpfer');
  else if (modus === 'solo') karte(STUFEN[l], 'Wähle deinen Gegner');
  else karte(KAEMPFER[hero2], 'Spieler 2, wähle deinen Kämpfer');
  $('ichName').textContent = KAEMPFER[h].name;
  if (bilder[h]) {
    $('ichBild').src = bilder[h];
    $('ichBild').hidden = false;
  }
  zeigeFiguren();
}

const namensGroesse = (name) => {
  if (name.length > 18) return 'xxl';
  if (name.length > 12) return 'xl';
  return name.length > 10 ? 'l' : '';
};

/* Name, Beschreibung und Wertebalken einer Figur aus werte.js */
function karte(z, frage) {
  $('hFrage').textContent = frage;
  $('hName').textContent = z.name.replace('partner', '\u00adpartner');
  $('hName').className = namensGroesse(z.name);
  $('hKlasse').textContent = z.klasse;
  $('hText').textContent = z.text;
  const felder = $('hWerte').children;
  Object.entries(z.skala).forEach(([name, wert], i) => {
    felder[i * 2].textContent = name === 'Spezialmove' ? z.spezial : name;
    const balken = felder[i * 2 + 1];
    balken.firstChild.style.transform = `scaleX(${wert / 10})`;
    balken.setAttribute('aria-label', wert + ' von 10');
  });
  $('hZahl').textContent = inWorten(z);
}

function inWorten(z) {
  const { normal } = z.haelt;
  const saetze = [
    z.spezial
      ? `Schlag ${z.schlag}, Tritt ${z.tritt}, ${z.spezial} ${z.spezialSchaden} Schaden.`
      : `Schlag ${z.schlag}, Tritt ${z.tritt} Schaden, kein Spezialmove.`,
    normal === 1
      ? 'Steckt Treffer normal ein.'
      : `Treffer kosten ${Math.round(Math.abs(normal - 1) * 100)} % ${normal < 1 ? 'weniger' : 'mehr'} Leben.`,
  ];
  if (z.eigen) saetze.push(`Eigene Kombination: ${z.eigen.name}.`);
  const gegen = Object.entries(WIRKUNG[z.klasse] || {});
  if (WIRKUNG[z.klasse])
    saetze.push(gegen.map(([wer, f]) => (f > 1 ? 'Stark' : 'Schwach') + ' gegen ' + wer).join(', ') + '.');
  return saetze.join(' ');
}

function zeigeFiguren() {
  const sichtbar = (f, seite) => {
    if (state === 'menu') return kreis().includes(f);
    return state === 'feier' ? !gaeste.includes(f) : f === seite || bank.includes(f);
  };
  for (const f of heroes) if (f) f.root.visible = sichtbar(f, p1);
  for (const f of [...foes, ...gaeste]) if (f) f.root.visible = sichtbar(f, p2);
}

/* Sind alle Figuren für den gewählten Kampf schon geladen? */
function kannStarten() {
  if (modus === 'netz') return alleDa();
  const gegner = modus === 'solo' ? foes[level] : mods[hero2];
  if (!heroes[hero] || !gegner) return false;
  if (!imTag()) return true;
  return !!mods[partnerNr(0)] && (modus === 'solo' || !!mods[partnerNr(1)]);
}

/* ---------- Tag-Team: ein- und ausschalten, Partner durchblättern ---------- */
const teamNr = () => (gegnerWahl() && modus === 'lokal' ? 1 : 0); // für wen gerade ein Partner gewählt wird
const teamFigur = () => (teamNr() ? hero2 : hero);
function teamBild() {
  const an = tag || (modus === 'netz' && netz.tagDort);
  $('tagAn').setAttribute('aria-pressed', an);
  $('tagAn').textContent = an ? 'Tag-Team an' : 'Tag-Team aus';
  $('partner').hidden = !an || (body.dataset.schritt === '2' && modus === 'solo');
  $('partner').lastChild.textContent = KAEMPFER[paar(teamFigur(), mitWem[teamNr()])].name;
  $('turnierAn').hidden = modus !== 'solo';
  if (modus === 'netz') return; // dort beschriftet netz.zeig() den Knopf
  $('go').disabled = !kannStarten();
  $('go').textContent = 'Kampf starten';
  $('turnierAn').disabled = !turnier.kannBeginnen();
}
function teamSchalten() {
  tag = !tag;
  if (modus === 'netz') {
    netz.bereit = 0;
    netz.zeig();
    netz.takt();
  }
  teamBild();
}
function naechsterPartner() {
  const i = teamNr();
  const figur = teamFigur();
  mitWem[i] = paar(figur, paar(figur, mitWem[i]) + 1);
  teamBild();
  if (modus === 'netz') netz.takt();
}

/* ---------- Kleine Bilder der Figuren für die Gegnerauswahl ----------
   Sie entstehen beim Laden. Ging das nicht, weil das Gerät die Grafik gerade weggenommen hatte, holt fehlendeBilder() es nach. */
const BILDCHEN = 200; // Kantenlänge
function fehlendeBilder() {
  bildchen(hero);
  for (const i of foes.keys()) bildchen(i, foes, gegnerBilder);
}
function bildchen(i, figuren = heroes, ablage = bilder) {
  if (ablage[i] || !figuren[i]) return;
  const punkte = zeichneAllein(figuren[i]);
  if (!R.getContext().isContextLost()) ablage[i] = alsBildadresse(punkte, BILDCHEN);
}

/* Eine Figur allein von vorn zeichnen. Danach steht alles wieder wie vorher */
function zeichneAllein(f) {
  const alle = [...heroes, ...foes, ...gaeste].filter(Boolean);
  const vorher = { sichtbar: alle.map((h) => h.root.visible), teller: teller.visible, cam: cam.clone() };
  alle.forEach((h) => (h.root.visible = false));
  teller.visible = false;
  f.root.visible = true;
  reset(f);
  f.pos.set(0, 0, 0);
  f.root.rotation.y = 0.35;
  for (let i = 0; i < 14; i++) animate(f, 0.05, 0, { still: true });
  f.root.updateMatrixWorld(true);

  cam.aspect = 1;
  cam.fov = 30;
  cam.updateProjectionMatrix();
  const y = f.rig.head + 0.22;
  cam.position.set(0.2, y + 0.05, 3.3);
  cam.lookAt(0, y - 0.08, 0);
  licht(V3(), V3(0, 0, -1));
  const punkte = zeichneKlein(BILDCHEN);

  cam.copy(vorher.cam);
  reset(f);
  alle.forEach((h, i) => (h.root.visible = vorher.sichtbar[i]));
  teller.visible = vorher.teller;
  if (state === 'menu') snap = true;
  return punkte;
}
