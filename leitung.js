/* ========== LEITUNG ==========
   Direkte Verbindung zwischen zwei Geräten, wenn das Spiel außerhalb von Claude läuft. Das eine eröffnet und bekommt einen
   vierstelligen Code, das andere gibt ihn ein. Zum Finden dient ein öffentlicher Treffpunkt (PeerJS), danach
   reden die Geräte ohne Umweg miteinander (WebRTC).

   Beide Wege liefern einen Raum, der sich genauso bedienen lässt wie der Raum von Claude:
   peers()            wer da ist, mit dem Eintrag von jedem
   presence(teil)     den eigenen Eintrag ändern, null löscht ein Feld
   onPeers(f, ende)   f bei jeder Neuigkeit, ende sobald die Verbindung endgültig weg ist
   Scheitert es, wird ein Fehler geworfen, dessen Text man anzeigen kann. */
const leitung = (() => {
  const VORSATZ = 'monster-match-kampf-'; // unterscheidet unsere Codes am Treffpunkt von fremden
  const EINSTELLUNG = { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } }; // verrät einem Gerät seine Adresse
  const LEBENSZEICHEN = 500; // Millisekunden, so oft wird der Eintrag auf jeden Fall wiederholt
  const VERSTUMMT = 5000; // so lange Stille heißt: Der andere ist weg
  const GEDULD = 15000; // so lange darf das Verbinden dauern
  const STAU = 20000; // Bytes, die noch unterwegs sein dürfen, bevor ein Stand ausgelassen wird
  const VERSUCHE = 5; // so viele Codes werden probiert, falls einer vergeben ist

  const MELDUNG = {
    'peer-unavailable': 'Diesen Code gibt es gerade nicht.',
    'browser-incompatible': 'Dieser Browser kann sich leider nicht verbinden.',
    langsam: 'Die Geräte erreichen sich nicht. Am besten beide ins selbe WLAN.',
    besetzt: 'In diesem Spiel sind schon zwei.',
  };
  const problem = (art) => new Error(MELDUNG[art] || 'Der Treffpunkt ist nicht erreichbar. Ist das Internet an?');

  let peer = null; // Anschluss am Treffpunkt
  let aufraeumen = () => {};
  let versuch = 0; // zählt bei jedem Trennen weiter

  let geladen = null;
  function lade() {
    geladen ??= new Promise((fertig, schade) => {
      const skript = document.createElement('script');
      skript.src = 'fremd/peerjs.min.js';
      skript.onload = fertig;
      skript.onerror = () => {
        geladen = null;
        schade(problem());
      };
      document.head.append(skript);
    });
    return geladen;
  }

  function trenne() {
    versuch++;
    aufraeumen();
    aufraeumen = () => {};
    peer?.destroy();
    peer = null;
  }

  /* Sich am Treffpunkt unter einem Namen anmelden */
  function anmelden(name) {
    return new Promise((fertig, schade) => {
      const neu = new window.Peer(name, EINSTELLUNG);
      const wecker = setTimeout(() => aus('zu langsam'), GEDULD);
      function aus(art) {
        clearTimeout(wecker);
        neu.destroy();
        schade(Object.assign(problem(art), { art }));
      }
      neu.once('open', () => {
        clearTimeout(wecker);
        neu.off('error', beiFehler);
        neu.on('error', () => {}); // ab jetzt entscheidet, ob die Geräte sich noch hören
        fertig(neu);
      });
      const beiFehler = (e) => aus(e.type);
      neu.on('error', beiFehler);
    });
  }

  /* Der Raum für zwei und die Griffe, mit denen nur diese Datei ihn bedient.
     Wer eröffnet, heißt „a“ und rechnet den Kampf, der andere heißt „b“ */
  function baueRaum(ich, dort) {
    const eintrag = {};
    let andere = null; // Eintrag des anderen
    let kanal = null;
    let nummer = 0;
    let gehoert = 0; // Nummer der neuesten Nachricht des anderen
    let zuletzt = 0; // wann er zuletzt zu hören war
    let neuigkeit = () => {};
    let ende = () => {};

    const peers = () => {
      const alle = [{ peer: ich, sameTab: true, kind: 'viewer', presence: eintrag }];
      if (andere) alle.push({ peer: dort, sameTab: false, kind: 'viewer', presence: andere });
      return alle;
    };
    function sende() {
      if (!kanal?.open || kanal.dataChannel.bufferedAmount > STAU) return;
      kanal.send({ nr: ++nummer, eintrag });
    }
    function verloren() {
      const war = kanal;
      kanal = andere = null;
      war?.close();
      neuigkeit({ peers: peers() });
      if (ich === 'b') ende();
    }
    function empfange(nachricht) {
      zuletzt = performance.now();
      // Nachrichten können sich überholen, dann zählt nur die neueste
      if (!(nachricht?.nr > gehoert) || typeof nachricht.eintrag !== 'object' || !nachricht.eintrag) return;
      gehoert = nachricht.nr;
      andere = nachricht.eintrag;
      neuigkeit({ peers: peers() });
    }
    const puls = setInterval(() => {
      if (!kanal) return;
      if (performance.now() - zuletzt > VERSTUMMT) verloren();
      else sende();
    }, LEBENSZEICHEN);

    const raum = {
      peers,
      async presence(teil) {
        Object.assign(eintrag, teil);
        for (const feld in teil) if (teil[feld] === null) delete eintrag[feld];
        sende();
      },
      onPeers(f, beiEnde) {
        neuigkeit = f;
        ende = beiEnde;
      },
    };
    return {
      raum,
      frei: () => !kanal,
      verbinde(neu, erste) {
        kanal = neu;
        gehoert = 0;
        zuletzt = performance.now();
        neu.on('data', (nachricht) => neu === kanal && empfange(nachricht));
        neu.on('close', () => neu === kanal && verloren());
        empfange(erste);
        sende();
      },
      schluss() {
        clearInterval(puls);
        kanal?.close();
        kanal = null;
      },
    };
  }

  /* Anmelden und den Anschluss übernehmen, falls inzwischen niemand getrennt hat */
  async function schliesseAn(name) {
    const meiner = versuch;
    await lade();
    const neu = await anmelden(name);
    if (meiner !== versuch) {
      neu.destroy();
      throw problem('abgebrochen');
    }
    peer = neu;
    return neu;
  }

  /* Neues Spiel: liefert { code, raum }. Der Code gilt, bis getrennt wird, der andere kann also auch wiederkommen */
  async function eroeffne() {
    trenne();
    for (let i = 1; ; i++) {
      const code = String(1000 + Math.floor(Math.random() * 9000));
      try {
        return { code, raum: warteAnschluss(await schliesseAn(VORSATZ + code)) };
      } catch (e) {
        if (e.art !== 'unavailable-id' || i === VERSUCHE) throw e;
      }
    }
  }
  function warteAnschluss(anschluss) {
    const zuZweit = baueRaum('a', 'b');
    aufraeumen = zuZweit.schluss;
    anschluss.on('connection', (kanal) =>
      kanal.on('open', () => {
        if (zuZweit.frei()) return zuZweit.verbinde(kanal);
        kanal.send({ besetzt: true });
        setTimeout(() => kanal.close(), 500); // erst muss die Nachricht ankommen
      }),
    );
    // Zum Treffpunkt zurückkehren, falls das Netz kurz weg war
    anschluss.on('disconnected', () => setTimeout(() => anschluss.destroyed || anschluss.reconnect(), 1000));
    return zuZweit.raum;
  }

  /* Zu einem Code dazukommen: liefert { raum } */
  async function trittBei(code) {
    trenne();
    const anschluss = await schliesseAn(VORSATZ + 'gast-' + Math.random().toString(36).slice(2));
    const kanal = anschluss.connect(VORSATZ + code, { serialization: 'json' });
    let wecker;
    try {
      // Erst wenn wirklich etwas ankommt, steht die Verbindung
      const erste = await new Promise((fertig, schade) => {
        wecker = setTimeout(() => schade(problem('langsam')), GEDULD);
        anschluss.on('error', (e) => schade(problem(e.type)));
        kanal.on('error', () => schade(problem('langsam')));
        kanal.once('data', fertig);
      });
      if (erste?.besetzt) throw problem('besetzt');
      const zuZweit = baueRaum('b', 'a');
      aufraeumen = zuZweit.schluss;
      zuZweit.verbinde(kanal, erste);
      return { raum: zuZweit.raum };
    } catch (e) {
      if (peer === anschluss) trenne();
      throw e;
    } finally {
      clearTimeout(wecker);
    }
  }

  return { eroeffne, trittBei, trenne };
})();
