/* ========== SPRÜCHE ==========
   Was die Kämpfer sich zurufen: Sprechblase über dem Kopf und dazu eine Aufnahme.
   Beobachtet nur, was passiert, und verändert nie den Kampf. Bei zwei Geräten beobachtet jedes für sich.

   PLATZHALTER: Solange aufnahme null ist, ist nur ein Gebrabbel zu hören. Ist die Aufnahme da, kommt die Datei in den
   Ordner aufnahmen/ und ihr Name hierher, zum Beispiel aufnahme: 'kombi-1.m4a'. Mehr dazu steht in AUFNAHMEN.md. */
const SPRUECHE = {
  // Drei gute Treffer hintereinander, sagt der Angreifer
  kombi: [
    { text: 'Gute Kombi!', aufnahme: null },
    { text: 'Eins, zwei, drei!', aufnahme: null },
    { text: 'Das hat gesessen!', aufnahme: null },
  ],
  // Gleich danach antwortet der Getroffene
  antwort: [
    { text: 'Das kriegst du zurück!', aufnahme: null },
    { text: 'Na warte!', aufnahme: null },
    { text: 'Gleich bin ich dran!', aufnahme: null },
  ],
  // Ein Spezialmove hat voll getroffen
  volltreffer: [
    { text: 'Volltreffer!', aufnahme: null },
    { text: 'Bäm!', aufnahme: null },
  ],
  // Der Spezialmove des anderen wurde beim Aufladen unterbrochen
  gestoert: [
    { text: 'Nix da!', aufnahme: null },
    { text: 'Zu langsam!', aufnahme: null },
    { text: 'Denkste!', aufnahme: null },
  ],
  // Nur noch wenig Leben übrig
  knapp: [
    { text: 'Jetzt reicht’s aber!', aufnahme: null },
    { text: 'Ich geb nicht auf!', aufnahme: null },
  ],
};

const sprueche = (() => {
  const SERIE_AB = 3; // so viele Treffer hintereinander sind eine gute Kombi
  const LUECKE = 1.7; // Sekunden, die dazwischen höchstens vergehen
  const GUTER_TREFFER = 3; // weniger Schaden heißt: geblockt
  const VOLLTREFFER = 18;
  const KNAPP = 20;
  const DAUER = 1.7; // Sekunden, die eine Blase stehen bleibt
  const PAUSE = 6; // Sekunden Ruhe, bevor wieder jemand etwas sagt

  const leer = () => ({ f: null, hp: 0, serie: 0, zuletzt: -9, knapp: false, move: null, mt: 0 });
  let stand = [leer(), leer()];
  let naechster = {}; // je Anlass, welcher Spruch als nächstes dran ist
  let antwort = null; // { wer, in }
  let ruhe = 0;
  const blasen = [0, 1].map((i) => ({ feld: $('spruch' + i), rest: 0, breite: 0 }));
  const kopf = V3();
  const bildmass = new T.Vector2();

  function sagt(wer, anlass) {
    const auswahl = SPRUECHE[anlass];
    const i = naechster[anlass] || 0;
    naechster[anlass] = (i + 1) % auswahl.length;
    const { text, aufnahme } = auswahl[i];
    blasen[wer].feld.textContent = text;
    blasen[wer].rest = DAUER;
    ruhe = PAUSE;
    if (aufnahme) ton.aufnahme(aufnahme);
    else ton.spiel('gebrabbel');
  }

  function getroffen(i, schaden) {
    const [opfer, angreifer] = [stand[i], stand[1 - i]];
    angreifer.serie = time - angreifer.zuletzt < LUECKE ? angreifer.serie + 1 : 1;
    angreifer.zuletzt = time;
    opfer.serie = 0;
    const ko = opfer.hp <= 0;
    if (ko || schaden >= VOLLTREFFER || angreifer.serie === SERIE_AB) ORTE[ort].juble?.();
    if (ko || ruhe > 0) return;
    if (schaden >= VOLLTREFFER) return sagt(1 - i, 'volltreffer');
    if (angreifer.serie >= SERIE_AB) {
      angreifer.serie = 0;
      sagt(1 - i, 'kombi');
      antwort = { wer: i, in: DAUER };
    } else if (opfer.hp <= KNAPP && !opfer.knapp) {
      opfer.knapp = true;
      sagt(i, 'knapp');
    }
  }

  function beobachte() {
    SPIELER().forEach((f, i) => {
      const s = stand[i];
      if (s.f !== f) Object.assign(s, leer(), { f, hp: f.hp }); // neuer Kampf oder Partner eingewechselt
      const schaden = s.hp - f.hp;
      s.hp = f.hp;
      if (istGestoert(f, s.move, s.mt, schaden)) sagt(1 - i, 'gestoert'); // kommt immer, auch gleich nach einem anderen Spruch
      s.move = f.move;
      s.mt = f.mt;
      if (schaden >= GUTER_TREFFER || (schaden > 0 && f.hp <= 0)) getroffen(i, schaden);
    });
  }

  function neu() {
    stand = [leer(), leer()];
    naechster = {};
    antwort = null;
    ruhe = 0;
    for (const blase of blasen) blase.rest = 0;
  }

  /* Die Blase über den Kopf setzen, aber nie aus dem Bild */
  function setzeUeber(blase, f) {
    const { x: breite, y: hoehe } = R.getSize(bildmass);
    kopf.copy(f.root.position);
    kopf.y += f.rig.head + 0.85;
    kopf.project(cam);
    const rand = blase.breite / 2 + 8;
    const x = clamp((kopf.x * 0.5 + 0.5) * breite, rand, breite - rand);
    // Nicht über Lebensbalken und Namen, die sind auf flachen Bildschirmen kleiner
    const y = Math.max((0.5 - kopf.y * 0.5) * hoehe, hoehe < 480 ? 106 : 150);
    blase.feld.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }

  return {
    neu,
    lauf(dt) {
      if (ort !== 'dojo' && (state === 'fight' || state === 'finish')) beobachte();
      const an = state === 'fight' && ort !== 'dojo';
      if (an) {
        ruhe -= dt;
        if (antwort && (antwort.in -= dt) <= 0) {
          sagt(antwort.wer, 'antwort');
          antwort = null;
        }
      }
      blasen.forEach((blase, i) => {
        blase.rest = an ? blase.rest - dt : 0;
        const da = blase.rest > 0 && !nahAuf;
        put('spruch' + i, da, () => {
          blase.feld.hidden = !da;
          blase.breite = blase.feld.offsetWidth; // nur einmal messen, das ist teuer
        });
      });
    },
    /* Nach der Kamera aufrufen, sonst zittern die Blasen */
    setze() {
      blasen.forEach((blase, i) => blase.rest > 0 && setzeUeber(blase, SPIELER()[i]));
    },
  };
})();
