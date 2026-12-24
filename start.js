/* ========== START ==========
   Knöpfe verbinden, Modelle laden, Bildschleife starten. */

/* ---------- Knöpfe ---------- */
function tonBild(an) {
  $('ton').setAttribute('aria-pressed', an);
  $('ton').setAttribute('aria-label', an ? 'Ton ausschalten' : 'Ton einschalten');
}
function setzeModus(neu) {
  modus = body.dataset.modus = neu;
  netz.bereit = 0;
  if (modus === 'netz') netz.an();
  else netz.aus();
  auftritt();
}
function zurGegnerwahl() {
  fehlendeBilder();
  schritt(2);
  auftritt();
  $('go').focus({ preventScroll: true });
}
function zurKaempferwahl() {
  schritt(1);
  if (modus === 'netz') {
    netz.bereit = 0;
    netz.zeig();
  }
  auftritt();
}
function verbindeKnoepfe() {
  const KLICK = {
    prev: () => waehle(platz() - 1),
    next: () => waehle(platz() + 1),
    weiter: zurGegnerwahl,
    zurueck: zurKaempferwahl,
    tagAn: teamSchalten,
    partner: naechsterPartner,
    ortWahl: naechsteArena,
    go: () => (modus === 'netz' ? netz.klar() : fight()),
    turnierAn: turnier.beginne,
    antreten: turnier.kaempfe,
    treffAuf: netz.eroeffne,
    treffAb: netz.abbrechen,
    dojo: training,
    gegenwehr: dojo.umschalten,
    listeAn: dojo.listeUmschalten,
    uebungZurueck: () => dojo.blaettern(-1),
    uebungWeiter: () => dojo.blaettern(1),
    again: weiterspielen,
    nochmal: fight,
    back: menu,
    menuBtn: menu,
    ton: () => tonBild(ton.schalter()),
  };
  for (const [id, tu] of Object.entries(KLICK)) $(id).onclick = () => tu();
  document.querySelectorAll('[data-modus]').forEach((b) => (b.onclick = () => setzeModus(b.dataset.modus)));
  $('treffZu').onsubmit = (e) => {
    e.preventDefault();
    $('treffEingabe').blur(); // Bildschirmtastatur wegklappen
    netz.trittBei($('treffEingabe').value.trim());
  };
  $('menu').addEventListener('click', (e) => e.target.closest('button') && ton.spiel('klick'));
  tonBild(ton.an);
  verbindeVollbild($('voll'));
}

/* Vollbild, wo das Gerät es erlaubt */
function verbindeVollbild(knopf) {
  const D = document;
  const imVollbild = () => D.fullscreenElement || D.webkitFullscreenElement;
  knopf.hidden = !(D.fullscreenEnabled || D.webkitFullscreenEnabled);
  knopf.onclick = async () => {
    const seite = D.documentElement;
    try {
      if (imVollbild()) await (D.exitFullscreen || D.webkitExitFullscreen).call(D);
      else await (seite.requestFullscreen || seite.webkitRequestFullscreen).call(seite);
    } catch {
      knopf.hidden = true;
    }
  };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange'])
    D.addEventListener(n, () => body.toggleAttribute('data-voll', !!imVollbild()));
}

/* ---------- Start ----------
   Alles wird hinter dem Ladebildschirm geladen und einmal gezeichnet. Danach muss im Spiel nichts mehr nachkommen. */
const warte = (ms) => new Promise((fertig) => setTimeout(fertig, ms));
const ladeNochmal = (id) => lade(id).catch(() => warte(1500).then(() => lade(id)));

function baueKulisse(modell) {
  const schaedel = new T.Mesh(modell.teile.main, STOFF);
  schaedel.position.set(4.2, -1.6, -23);
  schaedel.rotation.y = -0.12;
  schaedel.scale.setScalar(1.12);
  arena.add(schaedel, new T.Mesh(modell.teile.rippen, STOFF));
}
function baueHeld(modell, i) {
  mods[i] = modell;
  heroes[i] = fighter(modell, KAEMPFER[i], 1);
}

/* noetig = ohne das geht es nicht los. Fehlt eine andere Figur, spielt man ohne sie weiter */
async function ladeAlles() {
  const liste = [
    { id: 'kulisse', noetig: true, baue: baueKulisse },
    { id: 'affe', noetig: true, baue: (modell) => hud3.bau(modell) },
    ...KAEMPFER.map(({ id }, i) => ({ id, noetig: i === 0, baue: (modell) => baueHeld(modell, i) })),
    ...STUFEN.map((stufe, i) => ({ id: stufe.id, baue: (modell) => (foes[i] = fighter(modell, stufe, -1)) })),
  ];
  const offen = [...liste];
  let fertig = 0;
  const lader = async () => {
    while (offen.length) {
      const { id, noetig, baue } = offen.shift();
      try {
        baue(await ladeNochmal(id));
      } catch (e) {
        if (noetig) throw e;
        console.error('Figur fehlt: ' + id, e);
      }
      $('lb').style.transform = `scaleX(${++fertig / liste.length})`;
      await warte(0); // den Ladebalken malen lassen
    }
  };
  await Promise.all([lader(), lader(), lader()]);
}

/* Auch das zeichnen, was gerade nicht im Blick liegt. Sonst käme es erst mitten im Kampf auf die Grafikkarte */
function zeichneGanz(gruppe) {
  const sparsam = [];
  gruppe.traverse((teil) => {
    if (!teil.frustumCulled) return;
    teil.frustumCulled = false;
    sparsam.push(teil);
  });
  bild();
  for (const teil of sparsam) teil.frustumCulled = true;
}

/* Alles einmal zeichnen, damit die Grafikkarte es schon kennt. Nebenbei entstehen die kleinen Bilder */
async function zeichneVor() {
  for (const i of heroes.keys()) {
    bildchen(i);
    await warte(0);
  }
  for (const i of foes.keys()) {
    bildchen(i, foes, gegnerBilder);
    await warte(0);
  }
  if (!zwischenbilder) return; // Seite ist noch nicht zu sehen
  hudAn = true;
  bild(); // mit Lebensbalken und Äffchen
  hudAn = false;
  for (const name of ORTSNAMEN) {
    ortWechsel(name);
    zeichneGanz(ORTE[name].gruppe);
    await warte(0);
  }
  ortWechsel(arenaWahl);
  R.setRenderTarget(zwischenbilder.raum);
  R.compile(scene, cam); // was gerade unsichtbar ist: Rauch, Brocken, Strahlen
}

/* Die Fläche hat eine andere Größe, zum Beispiel weil das Gerät gedreht wurde */
let letzteFlaeche = '';
function passeGroesseAn() {
  const { breite, hoehe } = flaeche();
  const neu = `${breite} x ${hoehe}`;
  if (!breite || !hoehe || neu === letzteFlaeche) return;
  letzteFlaeche = neu;
  cam.aspect = breite / hoehe; // schon jetzt, damit die Kamera richtig steht, wenn bild() die Größe umstellt
  snap = true;
  guete.neu();
  merkeGroesseVeraltet();
  if (window.bereit) bild(); // sofort, sonst wäre das alte Bild kurz verzerrt zu sehen
}

async function los() {
  stimmung('arena');
  passeGroesseAn();
  heroes = Array(KAEMPFER.length).fill(null);
  mods.length = KAEMPFER.length;
  await ladeAlles();
  bild();
  await zeichneVor();
  p1 = heroes[0];
  verbindeKnoepfe();
  menu();
  step(0.016);
  camera(1);
  bild();
  new ResizeObserver(passeGroesseAn).observe(canvas);
  $('load').remove();
  requestAnimationFrame((t) => {
    letztesBild = t;
    frame(t);
  });
  window.bereit = true;
}

function meldeFehler(e) {
  console.error(e);
  const meldung = $('load')?.querySelector('p');
  if (meldung) meldung.textContent = 'Das Spiel konnte nicht geladen werden. Bitte die Seite neu laden.';
}

// dateiFehlt setzt index.html, dort steht dann auch schon die Meldung
if (!window.dateiFehlt) los().catch(meldeFehler);
