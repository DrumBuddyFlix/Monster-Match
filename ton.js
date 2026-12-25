/* Alle Geräusche entstehen live im Browser, Tondateien gibt es nur für aufgenommene Sprüche (sprueche.js).
   Der Ton beobachtet nur, was die Figuren tun, deshalb klingt es auf beiden Geräten gleich. */
const ton = (() => {
  let C = null,
    aus = null,
    raus,
    rausch,
    an = true,
    wind = null,
    takt = 0,
    schlag = 0,
    ziel = '',
    alt = [{}, {}],
    zuletzt = {};
  try {
    an = localStorage.getItem('mm-ton') !== '0';
  } catch {}
  function start() {
    if (!C) {
      const K = window.AudioContext || window.webkitAudioContext;
      if (!K) return;
      try {
        C = new K();
      } catch {
        return;
      }
      aus = C.createGain();
      aus.gain.value = an ? 0.8 : 0;
      const k = C.createDynamicsCompressor();
      k.threshold.value = -16;
      k.ratio.value = 5;
      aus.connect(k);
      k.connect(C.destination);
      const n = C.sampleRate * 2,
        b = (rausch = C.createBuffer(1, n, C.sampleRate)),
        q = b.getChannelData(0);
      for (let i = 0; i < n; i++) q[i] = Math.random() * 2 - 1;
      // Nachhall aus abklingendem Rauschen
      const h = C.createBuffer(2, (C.sampleRate * 1.6) | 0, C.sampleRate);
      for (let c = 0; c < 2; c++) {
        const w = h.getChannelData(c);
        for (let i = 0; i < w.length; i++) w[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / w.length, 3.2);
      }
      const v = C.createConvolver();
      v.buffer = h;
      raus = C.createGain();
      raus.gain.value = 0.28;
      raus.connect(v);
      v.connect(aus);
    }
    if (C.state !== 'running') C.resume().catch(() => {});
  }
  for (const e of ['pointerup', 'touchend', 'keydown', 'click'])
    addEventListener(e, start, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    if (C) document.hidden ? C.suspend().catch(() => {}) : C.resume().catch(() => {});
  });
  const huelle = (t, v, a, d, hall) => {
    const g = C.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(aus);
    if (hall) g.connect(raus);
    return g;
  };
  // Rauschstoß mit wanderndem Filter und Ton mit wandernder Höhe: daraus besteht alles
  const zisch = (t, v, d, f0, f1, o = {}) => {
    const s = C.createBufferSource(),
      f = C.createBiquadFilter();
    s.buffer = rausch;
    s.loop = true;
    f.type = o.typ || 'bandpass';
    f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    s.connect(f);
    f.connect(huelle(t, v, o.a || 0.005, d, o.hall));
    s.start(t, Math.random());
    s.stop(t + d + (o.a || 0) + 0.1);
  };
  const summ = (t, v, d, f0, f1, o = {}) => {
    const s = C.createOscillator();
    s.type = o.typ || 'sine';
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(f1, t + d);
    s.connect(huelle(t, v, o.a || 0.004, d, o.hall));
    s.start(t);
    s.stop(t + d + (o.a || 0) + 0.1);
  };
  const trommel = (t, v, f = 62) => {
      summ(t, v, 0.55, f * 1.7, f * 0.8, { hall: 1 });
      zisch(t, v * 0.25, 0.07, 900, 250, { typ: 'lowpass' });
    },
    gong = (t, v) =>
      [1, 1.51, 2.02, 2.76, 3.42].forEach((k, i) =>
        summ(t, v / (i + 1.2), 2.6 / (1 + i * 0.4), 112 * k, 110 * k, { hall: 1, a: 0.01 }),
      ),
    zupf = (t, v, f) => {
      summ(t, v, 1.3, f * 1.01, f, { typ: 'triangle', hall: 1 });
      summ(t, v * 0.4, 0.35, f * 2.01, f * 2, { hall: 1 });
    };
  const K = {
    fanfare: (t) =>
      [
        [0, 392],
        [0.18, 523.3],
        [0.36, 659.3],
        [0.54, 784],
        [0.9, 659.3],
        [1.08, 784],
        [1.08, 1046.5],
      ].forEach(([wann, hoehe]) =>
        summ(t + wann, 0.16, wann > 1 ? 1.3 : 0.24, hoehe, hoehe, { typ: 'sawtooth', hall: 1, a: 0.02 }),
      ),
    applaus: (t) => {
      for (let i = 0; i < 70; i++) {
        const hoehe = 900 + Math.random() * 1300;
        zisch(t + Math.random() * 2.2, 0.03 + Math.random() * 0.06, 0.03, hoehe, hoehe * 0.7, { q: 2 });
      }
    },
    // Platzhalter, bis es echte Aufnahmen gibt
    gebrabbel: (t) => {
      for (let i = 0; i < 6; i++) {
        const hoehe = 190 + Math.random() * 150;
        summ(t + i * 0.1, 0.09, 0.08, hoehe, hoehe * (0.8 + Math.random() * 0.5), { typ: 'triangle', a: 0.02 });
      }
    },
    vogel: (t) => {
      const hoehe = 2300 + Math.random() * 1500;
      for (let i = 0; i < 2 + Math.random() * 3; i++)
        summ(t + i * 0.12, 0.018, 0.07, hoehe, hoehe * (0.8 + Math.random() * 0.5), { a: 0.015, hall: 1 });
    },
    raunen: (t) => zisch(t, 0.3, 1.1, 700, 1200, { q: 0.7, a: 0.25, hall: 1 }),
    wusch: (t) => zisch(t, 0.2, 0.16, 500, 2100, { q: 1.4, a: 0.03 }),
    tritt: (t) => zisch(t, 0.26, 0.22, 300, 1300, { q: 1.2, a: 0.04 }),
    wirbel: (t) => {
      for (let i = 0; i < 3; i++) zisch(t + i * 0.13, 0.24, 0.16, 380, 1700, { q: 1.6, a: 0.04 });
    },
    treffer: (t) => {
      summ(t, 0.7, 0.16, 170, 48);
      zisch(t, 0.42, 0.09, 1900, 420, { typ: 'lowpass' });
    },
    hart: (t) => {
      summ(t, 0.95, 0.3, 130, 34, { hall: 1 });
      zisch(t, 0.55, 0.18, 2600, 240, { typ: 'lowpass', hall: 1 });
    },
    block: (t) => {
      summ(t, 0.25, 0.07, 520, 300, { typ: 'square' });
      zisch(t, 0.3, 0.05, 2600, 1500);
    },
    sprung: (t) => summ(t, 0.1, 0.15, 190, 340),
    boden: (t) => {
      summ(t, 0.4, 0.14, 95, 45);
      zisch(t, 0.14, 0.12, 700, 200, { typ: 'lowpass' });
    },
    schritt: (t) => zisch(t, 0.13, 0.13, 900, 1900, { a: 0.02 }),
    laden: (t) => {
      summ(t, 0.16, 0.5, 140, 760, { typ: 'sawtooth', a: 0.05 });
      zisch(t, 0.1, 0.5, 500, 3200, { q: 4, a: 0.1 });
    },
    faust: (t) => {
      summ(t, 0.5, 0.25, 520, 70, { typ: 'square' });
      zisch(t, 0.35, 0.25, 3200, 500);
    },
    socke: (t) => {
      for (let i = 0; i < 5; i++) summ(t + 0.5 + i * 0.09, 0.2, 0.1, 150 - i * 12, 80, { typ: 'sawtooth' });
      zisch(t + 0.85, 0.22, 0.9, 420, 160, { q: 2, a: 0.1 });
    },
    laser: (t) => {
      summ(t + 0.05, 0.1, 0.7, 200, 1400, { typ: 'sawtooth', a: 0.3 });
      for (let i = 0; i < 9; i++) summ(t + 0.8 + i * 0.065, 0.2, 0.07, 1900 - i * 70, 420, { typ: 'sawtooth' });
    },
    stein: (t) => {
      zisch(t, 0.3, 0.7, 90, 320, { typ: 'lowpass', a: 0.2 });
      zisch(t + 0.62, 0.5, 1.1, 260, 1800, { a: 0.05, hall: 1 });
      zisch(t + 2.6, 0.45, 0.7, 2600, 300, { a: 0.3, hall: 1 });
    },
    wurzel: (t) => {
      for (let i = 0; i < 7; i++) summ(t + i * 0.075, 0.13, 0.07, 95 + Math.random() * 90, 60, { typ: 'sawtooth' });
      zisch(t + 0.76, 0.55, 0.35, 1500, 160, { hall: 1 });
      summ(t + 0.76, 0.6, 0.3, 140, 40);
    },
    wasser: (t) => {
      zisch(t, 0.42, 0.8, 700, 2400, { q: 0.7, a: 0.08, hall: 1 });
      for (let i = 0; i < 6; i++) summ(t + 0.1 + Math.random() * 0.6, 0.07, 0.09, 500 + Math.random() * 700, 1500);
    },
    strahl: (t) => {
      for (let i = 0; i < 7; i++) summ(t + i * 0.09, 0.06, 0.1, 300 + i * 70, 700 + i * 90);
      zisch(t + 0.76, 0.55, 0.85, 900, 2800, { q: 0.6, a: 0.04, hall: 1 });
    },
    stock: (t) => {
      zisch(t + 0.55, 0.55, 0.4, 260, 1900, { q: 1.1, a: 0.1, hall: 1 });
    },
    kreisel: (t) => {
      for (let i = 0; i < 6; i++) zisch(t + i * (0.1 + i * 0.022), 0.22, 0.14, 500, 1500, { q: 2, a: 0.04 });
      for (let i = 0; i < 4; i++) summ(t + 0.2 + i * 0.17, 0.07, 0.14, 1500 + (i % 2) * 400, 1450 + (i % 2) * 400);
    },
    kramen: (t) => {
      for (let i = 0; i < 4; i++) zisch(t + i * 0.11, 0.14, 0.08, 2500, 4200, { q: 2 });
      for (let i = 0; i < 5; i++)
        summ(t + 0.35 + i * 0.08, 0.07, 0.25, [1568, 1760, 2093, 2349, 2637][i], [1568, 1760, 2093, 2349, 2637][i]);
    },
    knall: (t) => {
      summ(t, 1, 0.55, 150, 26, { hall: 1 });
      zisch(t, 0.9, 0.6, 4200, 130, { typ: 'lowpass', hall: 1 });
      for (let i = 0; i < 8; i++) summ(t + 0.12 + i * 0.05, 0.05, 0.3, 1200 + Math.random() * 1900, 1000);
    },
    klapper: (t) => {
      for (let i = 0; i < 7; i++) {
        zisch(t + 0.36 + i * 0.075, 0.26, 0.025, 3400, 2600, { q: 3 });
      }
    },
    sturm: (t) => zisch(t + 0.42, 0.6, 0.55, 220, 1200, { q: 0.8, a: 0.12, hall: 1 }),
    bauch: (t) => {
      summ(t + 0.24, 0.45, 0.35, 90, 190, { typ: 'triangle' });
      zisch(t + 0.2, 0.2, 0.3, 400, 900, { a: 0.08 });
    },
    // Agent XY: Brille und Stab herausholen, dann das Ping
    zuecken: (t) => {
      zisch(t + 0.1, 0.12, 0.16, 1400, 2600, { q: 1.5, a: 0.04 });
      summ(t + 0.74, 0.1, 0.04, 2100, 1700, { typ: 'triangle' });
      zisch(t + 0.88, 0.12, 0.14, 1600, 3200, { q: 1.5, a: 0.04 });
    },
    ping: (t) => {
      summ(t, 0.34, 1.5, 2349, 2340, { hall: 1 });
      summ(t, 0.14, 0.9, 4698, 4680, { hall: 1 });
      zisch(t, 0.35, 0.5, 5200, 700, { a: 0.005, hall: 1 });
    },
    gestoert: (t) => {
      summ(t, 0.22, 0.32, 620, 90, { typ: 'square' });
      zisch(t, 0.2, 0.2, 1800, 300);
    },
    ballkontakt: (t) => {
      summ(t, 0.3, 0.09, 210, 90);
      zisch(t, 0.12, 0.04, 1500, 600, { typ: 'lowpass' });
    },
    schuss: (t) => {
      summ(t, 0.95, 0.24, 190, 45, { hall: 1 });
      zisch(t, 0.5, 0.35, 2400, 300, { a: 0.01, hall: 1 });
    },
    raste: (t) => {
      summ(t, 0.2, 0.035, 1150, 820, { typ: 'triangle' });
      summ(t + 0.02, 0.16, 0.05, 210, 130, { typ: 'triangle' });
    },
    klick: (t) => summ(t, 0.14, 0.05, 760, 520, { typ: 'triangle' }),
    gut: (t) => {
      zupf(t, 0.16, 784);
      zupf(t + 0.07, 0.16, 1175);
    },
    gong: (t) => gong(t, 0.42),
    ko: (t) => {
      gong(t, 0.5);
      trommel(t, 0.9, 48);
      trommel(t + 0.28, 0.8, 48);
    },
    sieg: (t) => [392, 523, 659, 784].forEach((f, i) => zupf(t + i * 0.13, 0.22, f)),
    finish: (t) => {
      for (let i = 0; i < 6; i++) trommel(t + i * 0.12, 0.35 + i * 0.08, 70);
    },
  };
  const ZU = () =>
    new Map([
      [MOVE.punchL, 'wusch'],
      [MOVE.punchR, 'wusch'],
      [MOVE.kick, 'tritt'],
      [MOVE.socke, 'socke'],
      [MOVE.laserblick, 'laser'],
      [MOVE.steinschlag, 'stein'],
      [MOVE.wurzelkanone, 'wurzel'],
      [MOVE.wasserstrahl, 'strahl'],
      [MOVE.stockschlag, 'stock'],
      [MOVE.geschenkbombe, 'kramen'],
      [MOVE.wirbel, 'wirbel'],
      [MOVE.haar, 'wirbel'],
      [MOVE.sack, 'wirbel'],
      [MOVE.faust, 'laden'],
      [MOVE.gebiss, 'klapper'],
      [MOVE.sturm, 'sturm'],
      [MOVE.bauch, 'bauch'],
      [MOVE.ranken, 'tritt'],
      [MOVE.flut, 'wusch'],
      ...Object.values(MOVE)
        .filter((m) => m.klang)
        .map((m) => [m, m.klang]),
    ]);
  let zu = null;
  const spiel = (n) => {
    if (!C || C.state !== 'running' || !an || bot || document.hidden) return;
    const t = C.currentTime;
    if (t - (zuletzt[n] ?? -9) < 0.045) return;
    zuletzt[n] = t;
    K[n](t + 0.002);
  };
  /* Hintergrund je Ort: wind = Rauschen (im Käfig klingt es wie eine Menschenmenge), zupfen = Saiteninstrument,
     trommeln = im Kampf, knistern = Feuer, voegel = Gezwitscher */
  const KLANGWELT = {
    arena: { wind: { laut: 0.075, tief: 270 }, trommeln: true, knistern: true },
    kaefig: { wind: { laut: 0.13, tief: 620 }, trommeln: true },
    garten: { wind: { laut: 0.02, tief: 500 }, trommeln: true, zupfen: true, voegel: true },
    dojo: { wind: { laut: 0.018, tief: 700 }, zupfen: true },
  };
  function wetter() {
    if (!wind) {
      const s = C.createBufferSource(),
        f = C.createBiquadFilter(),
        g = C.createGain();
      s.buffer = rausch;
      s.loop = true;
      f.type = 'bandpass';
      f.frequency.value = 260;
      f.Q.value = 0.8;
      g.gain.value = 0;
      s.connect(f);
      f.connect(g);
      g.connect(aus);
      s.start();
      wind = { f, g };
    }
    const t = C.currentTime,
      { laut, tief } = KLANGWELT[ort].wind;
    wind.g.gain.setTargetAtTime(laut * (1 + 0.6 * Math.sin(t * 0.37) + 0.33 * Math.sin(t * 0.91)), t, 0.6);
    wind.f.frequency.setTargetAtTime(tief * (1 + 0.4 * Math.sin(t * 0.29)), t, 0.8);
  }
  const MUSTER = [1, 0, 0, 0.45, 0, 0.6, 0, 0, 0.9, 0, 0.35, 0, 0.6, 0, 0.45, 0.45],
    TOENE = [293.7, 311.1, 392, 440, 466.2, 587.3, 622.3];
  function musik() {
    const t = C.currentTime,
      { zupfen, trommeln, knistern, voegel } = KLANGWELT[ort],
      kampf = state === 'fight' || state === 'finish' || state === 'intro';
    if (takt < t) takt = t + 0.05;
    while (takt < t + 0.25) {
      const s = schlag++;
      if (zupfen) {
        if (s % 4 === 0 && Math.random() < 0.62)
          zupf(takt, 0.085, TOENE[(Math.random() * TOENE.length) | 0] * (Math.random() < 0.3 ? 0.5 : 1));
        if (s % 32 === 0) summ(takt, 0.12, 0.1, 900, 420, { typ: 'triangle', hall: 1 });
      }
      if (trommeln && kampf) {
        const v = MUSTER[s % 16];
        if (v) trommel(takt, v * (state === 'finish' ? 0.34 : 0.22), s % 16 === 8 ? 54 : 66);
        if (s % 64 === 0) gong(takt, 0.05);
      } else if (trommeln && !zupfen && s % 32 === 0) trommel(takt, 0.16, 50);
      if (knistern && Math.random() < 0.5)
        zisch(takt + Math.random() * 0.1, 0.018 + Math.random() * 0.03, 0.02, 2600, 1500);
      if (voegel && Math.random() < 0.07) K.vogel(takt);
      takt += zupfen ? 0.21 : kampf ? 0.155 : 0.19;
    }
  }
  /* Eine Datei aus dem Ordner aufnahmen/ abspielen. Beim ersten Mal wird sie geladen */
  const aufnahmen = {};
  async function aufnahme(datei) {
    if (!C || C.state !== 'running' || !an || bot) return;
    aufnahmen[datei] ??= fetch('aufnahmen/' + datei)
      .then((antwort) => (antwort.ok ? antwort.arrayBuffer() : Promise.reject(new Error(antwort.status))))
      .then((daten) => C.decodeAudioData(daten));
    try {
      const quelle = C.createBufferSource();
      quelle.buffer = await aufnahmen[datei];
      quelle.connect(aus);
      quelle.start();
    } catch (e) {
      delete aufnahmen[datei];
      console.error('Aufnahme fehlt: ' + datei, e);
    }
  }
  return {
    spiel,
    aufnahme,
    get an() {
      return an;
    },
    schalter() {
      an = !an;
      start();
      if (aus) aus.gain.setTargetAtTime(an ? 0.8 : 0, C.currentTime, 0.05);
      try {
        localStorage.setItem('mm-ton', an ? '1' : '0');
      } catch {}
      return an;
    },
    lauf() {
      if (!C || C.state !== 'running' || !an || bot) return;
      zu = zu || ZU();
      wetter();
      musik();
      if (state !== ziel) {
        if (state === 'intro') spiel('gong');
        if (state === 'finish') spiel('finish');
        if (state === 'over') spiel('ko');
        ziel = state;
        if (state === 'intro' || state === 'menu') alt = [{}, {}];
      }
      if (!imKampf()) return;
      [p1, p2].forEach((f, i) => {
        const a = alt[i];
        if (!f) return;
        const m = f.move;
        if (a.f !== f) {
          a.f = f;
          a.hp = f.hp;
          a.win = f.win;
        }
        if (m && (m !== a.m || (f.mid !== a.id && f.mt < 0.12))) {
          const n = zu.get(m);
          if (n) spiel(n);
        }
        if (m === MOVE.monsterschuss && BALLKONTAKTE.some((wann) => a.mt < wann && f.mt >= wann)) spiel('ballkontakt');
        if (m === MOVE.blitzdings && a.mt < m.at && f.mt >= m.at) spiel('ping');
        if (m === MOVE.faust && a.mt < 0.52 && f.mt >= 0.52) spiel('faust');
        if (a.hp !== undefined && f.hp < a.hp) {
          const w = a.hp - f.hp;
          if (istGestoert(f, a.m, a.mt, w)) spiel('gestoert');
          spiel(f.block && w < 3 ? 'block' : w >= 12 ? 'hart' : 'treffer');
          if (ort === 'kaefig' && w >= 8) spiel('raunen');
        }
        if (f.kreisel && !a.k) spiel('kreisel');
        if (f.starr && !a.s) spiel('laser');
        if (!a.y && f.y > 0 && !(f.down > 0) && !f.flug) spiel('sprung');
        if (a.y > 0.1 && !f.y) spiel(f.down > 0 ? 'hart' : 'boden');
        if (f.stepT > 0 && !a.st) spiel('schritt');
        if (f.win && !a.win) spiel('sieg');
        a.m = m;
        a.id = f.mid;
        a.mt = f.mt;
        a.hp = f.hp;
        a.k = f.kreisel;
        a.s = f.starr;
        a.y = f.y;
        a.st = f.stepT > 0;
        a.win = f.win;
      });
    },
  };
})();
