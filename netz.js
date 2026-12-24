/* ========== NETZ ==========
   Zwei Geräte finden sich und spielen gegeneinander. Eines rechnet den Kampf (rolle „host“, Spieler 1), das andere schickt nur
   seine Tasten und zeigt das Ergebnis (rolle „gast“, Spieler 2). Was genau übertragen wird, steht in netzstand.js.

   Jedes Gerät hält im gemeinsamen Raum einen kurzen Eintrag über sich bereit:
   netz = 1 macht mit             h = gewählte Figur        g = Tag-Team an
   mit  = mit wem                 p = Partner im Tag-Team   i = gehaltene Tasten
   wo   = „menu“ oder „kampf“     b = bereit (0 = nein)     t = wie oft jede Taste getippt wurde
   s    = Stand des Kampfes, nur vom Host
   o    = gewählte Arena, gekämpft wird in der des Hosts */
const netz = (() => {
  const TIPPTASTEN = ['punch', 'kick', 'special', 'up', 'step', 'k1', 'k2', 'k3', 'tag', 'k4', 'k5', 'k6', 'k7', 'k8'];
  const SENDEPAUSE = 33; // Millisekunden zwischen zwei Ständen
  const niemalsGetippt = () => TIPPTASTEN.map(() => 0);

  const n = {
    rolle: '', // '' | host | gast
    bereit: 0,
    gesehen: false, // der andere war in diesem Kampf schon dabei
    h1: 0, // Figur von Spieler 1
    tag: false, // dieser Kampf ist ein Tag-Team-Kampf
    tagDort: false, // der andere hat Tag-Team eingeschaltet
    par: [1, 2], // Partner beider Spieler
    inp: {}, // gehaltene Tasten des Gasts
    fx: [], // letzte Effekte für den Gast
    fn: 0, // laufende Nummer dazu
  };
  let raum = null;
  let partner = null;
  let runde = 0;
  let getippt = niemalsGetippt();
  let getipptDort = null; // so weit sind die Tasten des Gasts schon ausgeführt
  let stand = null; // letzter Stand vom Host
  let standZeit = 0;
  let gesendet = 0;
  let zuletzt = ''; // zuletzt verschickter Eintrag, gleiche werden nicht wiederholt
  let fehler = '';

  const ichId = () => raum?.peers().find((p) => p.sameTab)?.peer;
  const machtMit = (p) => p && p.kind === 'viewer' && p.presence.netz === 1;
  const istFigur = (i) => Number.isInteger(i) && i >= 0 && i < KAEMPFER.length;

  /* ---------- Eintrag im Raum ---------- */
  function gehalten() {
    const q = ich ? down2 : down;
    return (q.left ? 1 : 0) | (q.right ? 2 : 0) | (q.down ? 4 : 0) | (q.block ? 8 : 0);
  }
  // Der Gast steht andersherum: Seine Taste nach links führt zum Gegner hin
  const leseGehalten = (i) => ({ fwd: !!(i & 1), back: !!(i & 2), down: !!(i & 4), block: !!(i & 8) });

  function sag() {
    if (!raum) return;
    const eintrag = {
      netz: 1,
      h: hero,
      b: n.bereit,
      mit: partner?.peer || null,
      wo: state === 'menu' ? 'menu' : 'kampf',
      g: tag ? 1 : 0,
      o: ORTSNAMEN.indexOf(arenaWahl),
      p: paar(hero, mitWem[0]),
      i: gehalten(),
      t: getippt,
    };
    const text = JSON.stringify(eintrag);
    if (text === zuletzt) return;
    zuletzt = text;
    raum.presence(n.rolle === 'host' ? eintrag : { ...eintrag, s: null }).catch(() => {});
  }

  /* ---------- Den anderen finden ---------- */
  /* Beim bisherigen bleiben, solange er da ist, sonst den ersten nehmen, der noch frei ist */
  function waehlePartner(peers, me) {
    const passt = (p) => machtMit(p) && (!p.presence.mit || p.presence.mit === me);
    const bisher = partner && peers.find((p) => p.peer === partner.peer);
    if (passt(bisher)) return bisher;
    if (partner && state !== 'menu') {
      partner = null;
      menu();
      fehler = 'Der andere Spieler ist weg.';
    }
    const freie = peers.filter((p) => p.peer !== me && passt(p));
    return freie.sort((a, b) => (a.peer < b.peer ? -1 : 1))[0] || null;
  }

  /* Im Raum hat sich etwas geändert */
  function schau(peers) {
    if (!raum || modus !== 'netz') return;
    const me = ichId();
    if (!me) return;
    partner = waehlePartner(peers, me);
    const dort = partner?.presence;
    n.tagDort = dort?.g === 1;
    if (state === 'menu') teamBild();
    if (dort && state === 'menu' && dort.wo === 'menu') fehler = '';
    if (dort?.mit === me) {
      pruefeRueckkehr(dort);
      if (me < partner.peer) alsHost(dort);
      else if (Array.isArray(dort.s?.f)) alsGast(dort);
    }
    n.zeig();
    sag();
  }
  function pruefeRueckkehr(dort) {
    if (state === 'menu') return;
    if (dort.wo === 'kampf') n.gesehen = true;
    else if (n.gesehen) {
      menu();
      fehler = 'Der andere Spieler ist zurück in der Auswahl.';
    }
  }

  /* ---------- Host: Kampf starten und die Tasten des Gasts ausführen ---------- */
  const kannBeginnen = () => n.bereit && (state === 'menu' || state === 'over');
  function beginne(werte) {
    Object.assign(n, { bereit: 0, gesehen: false }, werte);
    fight();
  }

  function alsHost(dort) {
    if (kannBeginnen() && dort.b) {
      runde++;
      ich = 0;
      hero2 = istFigur(dort.h) ? dort.h : 0;
      getipptDort = Array.isArray(dort.t) ? niemalsGetippt().map((_, i) => dort.t[i] | 0) : niemalsGetippt();
      beginne({
        rolle: 'host',
        h1: hero,
        tag: tag || dort.g === 1,
        par: [paar(hero, mitWem[0]), paar(hero2, istFigur(dort.p) ? dort.p : 0)],
        fx: [],
        inp: {},
      });
    }
    if (n.rolle !== 'host') return;
    n.inp = leseGehalten(dort.i | 0);
    if (!Array.isArray(dort.t)) return;
    TIPPTASTEN.forEach((taste, i) => {
      const anzahl = dort.t[i] | 0;
      if (anzahl > getipptDort[i]) act(p2, taste);
      getipptDort[i] = anzahl;
    });
  }

  /* ---------- Gast: mitgehen, wenn der Host eine neue Runde beginnt ---------- */
  function alsGast(dort) {
    const s = dort.s;
    if (kannBeginnen() && s.r !== runde && Number.isFinite(s.r) && s.r > 0) {
      runde = s.r;
      ich = 1;
      hero2 = hero;
      const h1 = istFigur(dort.h) ? dort.h : 0;
      const teams = leseTeams(Array.isArray(s.g) && s.g.every(Number.isInteger) ? s.g : TEAMS_LEER);
      effekteAb(s.x);
      ortWechsel(ORTSNAMEN[dort.o] || arenaWahl);
      beginne({
        rolle: 'gast',
        h1,
        tag: teams.an,
        par: [h1, hero].map((figur, i) => paar(figur, mod(teams.partner[i], KAEMPFER.length))),
      });
    }
    if (n.rolle === 'gast' && s.r === runde) {
      stand = s;
      standZeit = performance.now();
    }
  }

  function ansage() {
    if (performance.now() - standZeit > 2000) return 'Verbindung stockt …';
    if (state === 'intro') return clock < 0.9 ? 'Bereit?' : 'Kampf!';
    if (state === 'finish') return 'Finish!';
    return bank[0] && (p1.dead || p2.dead) ? 'Wechsel!' : '';
  }

  /* ---------- Verbindung ---------- */
  async function holeRaum() {
    const zuLange = new Promise((fertig) => setTimeout(() => fertig(null), 12000));
    try {
      return window.claude?.use ? await Promise.race([window.claude.use('room'), zuLange]) : null;
    } catch {
      return null;
    }
  }
  function getrennt() {
    fehler = 'Die Verbindung wurde beendet. Bitte die Seite neu laden.';
    raum = null;
    partner = null;
    if (modus === 'netz' && state !== 'menu') menu();
    n.zeig();
  }

  function hinweis() {
    if (!raum) return fehler || 'Verbindung wird aufgebaut …';
    if (!partner)
      return (
        fehler ||
        'Öffne diese Seite auf dem zweiten Gerät und tippe dort auch auf „Zwei Geräte“. Ihr findet euch automatisch.'
      );
    const dort = partner.presence;
    const figur = (KAEMPFER[dort.h | 0] || KAEMPFER[0]).name;
    const team = n.tagDort ? ' (Tag-Team)' : '';
    const bereit = dort.b ? ' und ist bereit.' : '.';
    const wo = ORTE[(ichId() < partner.peer ? '' : ORTSNAMEN[dort.o]) || arenaWahl].name;
    return `${fehler ? fehler + ' ' : ''}Verbunden. Dein Gegenüber wählt ${figur}${team}${bereit} Gekämpft wird hier: ${wo}.`;
  }

  return Object.assign(n, {
    /* Etwas an der eigenen Auswahl ist anders: Man muss sich neu bereit melden, und der andere erfährt es */
    neuGewaehlt() {
      if (modus !== 'netz') return;
      n.bereit = 0;
      n.zeig();
      n.takt();
    },
    async an() {
      $('netzText').textContent = 'Verbindung wird aufgebaut …';
      if (!raum) {
        const gefunden = await holeRaum();
        if (modus !== 'netz') return;
        if (!gefunden) {
          fehler =
            'Hier ist keine Live-Verbindung möglich. Öffne die Seite auf beiden Geräten in claude.ai und melde dich an.';
          n.zeig();
          return;
        }
        raum = gefunden;
        raum.onPeers(({ peers }) => schau(peers), getrennt);
      }
      zuletzt = '';
      sag();
      schau(raum.peers());
    },
    aus() {
      if (raum) {
        raum.presence({ netz: 0, s: null, mit: null, b: 0 }).catch(() => {});
        zuletzt = '';
      }
      partner = null;
      fehler = '';
    },
    /* „Bereit“ oder „Revanche“ an- und ausschalten. Die Zahl ist jedes Mal eine andere */
    klar() {
      n.bereit = n.bereit ? 0 : (Date.now() % 1e6) + 1;
      if (state === 'over') $('again').textContent = n.bereit ? 'Warte auf Revanche …' : 'Revanche';
      sag();
      if (raum) schau(raum.peers());
    },
    tippen(taste) {
      const i = TIPPTASTEN.indexOf(taste);
      if (i < 0) return;
      getippt = getippt.map((anzahl, j) => (i === j ? anzahl + 1 : anzahl));
      sag();
    },
    /* Knopf und Hinweis in der Auswahl */
    zeig() {
      if (state !== 'menu' || modus !== 'netz') return;
      $('go').disabled = !partner || !alleDa();
      $('go').textContent = n.bereit ? 'Warte auf Mitspieler …' : 'Bereit';
      $('netzText').textContent = hinweis();
    },
    /* Jedes Bild: Tasten und Auswahl melden */
    takt() {
      if (modus === 'netz' && raum) sag();
    },
    /* Host: den Stand verschicken */
    senden() {
      const jetzt = performance.now();
      if (jetzt - gesendet < SENDEPAUSE || !raum) return;
      gesendet = jetzt;
      raum.presence({ s: packeStand(runde) }).catch(() => {});
    },
    /* Gast: einen Zeitschritt lang dem Stand des Hosts folgen */
    folgen(dt) {
      if (stand && stand.r === runde) folgeStand(stand, dt);
      wurf.schritt(dt, false);
      bankLauf(dt);
      const kino = p1.flug || p2.flug; // beim Steinschlag dreht sich die Kampfrichtung nicht mit
      if (!(kino && kino.st >= 1 && kino.st < 3)) messe();
      drehe(dt);
      for (const f of SPIELER()) stelleDar(f, dt);
      hud();
      if (state !== 'over' && state !== 'menu') say(ansage());
    },
  });
})();
