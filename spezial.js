/* ========== SPEZIALMOVES ==========
   Alles, was einen Spezialmove im Kampf ausmacht, steht hier beieinander:
   weite   = aus dieser Entfernung setzt ihn der Computer ein, abstand = näher darf er dabei nicht dran sein.
             Je länger der Move auflädt, desto mehr Abstand braucht man, sonst wird er gestört
   schritt = läuft in jedem Zeitschritt, k = {nah: Entfernung, dir: Blickrichtung entlang der achse, dt}
   treffer = was mit dem Getroffenen passiert, start = einmal beim Auslösen (nur wenn nötig)
   Haltungen und Zeiten stehen in figuren.js, Schaden in werte.js, Leuchten und Strahlen in laser.js, strahl.js und wurzel.js. */

/* Darf diese Figur gerade getroffen werden? */
const frei = (f) =>
  !(f.stepT > 0 || f.schutz > 0 || f.down > 0 || f.gas > 0 || f.dead) && !(f.flug && f.flug.st >= 1 && f.flug.st < 3);

const umwerfen = (t, liegt, stoss, hoch) =>
  Object.assign(t, { down: liegt, push: stoss, vy: hoch, y: 0.01, flug: null });
const wuchtTreffer = (t, by, zeitlupe) => {
  burst(V3(t.pos.x, by.wert.art === 'stockschlag' ? 1.3 : 1.2, t.pos.z), 1.6 * richtungVon(by));
  if (calm) return;
  lupe = zeitlupe;
  shake = 0.4;
};

const SPEZIAL = {
  socke: {
    weite: 3.6,
    abstand: 1.6,
    schritt(f, foe, { dir }) {
      if (f.done || f.mt < f.move.at) return;
      f.done = true;
      f.meter = 0;
      const wolke = wolken[nrVon(f)];
      Object.assign(wolke, { on: true, id: ++ids, l: 1.15, by: f, wert: f.wert, stick: null });
      wolke.p.copy(f.pos).addScaledVector(achse, dir * 0.9);
      wolke.p.y = 0.95;
      wolke.v.copy(achse).multiplyScalar(dir * 4.2);
    },
    treffer(t) {
      t.gas = 0.75;
    },
  },

  laserblick: {
    weite: 4.6,
    abstand: 1.6,
    schritt(f, foe, { nah }) {
      if (f.done || f.mt < f.move.at) return;
      f.done = true;
      f.meter = 0;
      if (aktiv() && nah < 5.6 && foe.y < 1 && !foe.duck && frei(foe)) trefferAuf(foe, f, 'spezial');
    },
    treffer(t) {
      t.gas = 1.75;
      t.starr = true;
      t.flug = null;
    },
  },

  wasserstrahl: {
    weite: 4.6,
    abstand: 1.6,
    schritt(f, foe, { nah }) {
      const { at } = f.move;
      if (f.mt < at) return;
      f.meter = 0;
      if (f.done || (f.mt - at) * 17 < nah - 2.3) return; // der Strahl braucht Zeit bis zum Gegner
      f.done = true;
      if (aktiv() && nah < 5.4 && foe.y < 1 && frei(foe)) trefferAuf(foe, f, 'spezial');
    },
    treffer(t) {
      umwerfen(t, 2.1, 8, 3.4);
      t.nass = 7;
      if (bot) return;
      melde('P', t.pos, nrVon(t) + 1);
      strahl.lache(t.pos, t);
    },
  },

  wurzelkanone: {
    weite: 4.6,
    schritt(f, foe, { dir, dt }) {
      if (f.done) return;
      if (f.mt < f.move.at) {
        if (!bot && Math.random() < dt * 50)
          puff({
            p: rankenspitze(f, (ids += 1)),
            vx: streu(),
            vy: 0.6,
            vz: streu(),
            l: 0.35,
            s: 0.1,
            w: 0.12,
            c: SAFT,
            add: 1,
          });
        return;
      }
      f.done = true;
      f.meter = 0;
      const x = achse.x * dir;
      const z = achse.z * dir;
      const salve = salven[nrVon(f)];
      Object.assign(salve, { on: true, l: 0.62, by: f, wert: f.wert, id: ++ids, s: f.pos.clone() });
      salve.p.copy(f.pos).addScaledVector(achse, dir * 0.5);
      salve.v.set(x * 10, 0, z * 10);
      if (!bot) abschuss(f, x, z);
    },
    treffer(t) {
      t.gas = 1.05;
      t.fessel = true;
      t.flug = null;
    },
  },

  stockschlag: {
    weite: 2.7,
    abstand: 1.6,
    schritt(f, foe, { nah, dir, dt }) {
      const { at } = f.move;
      if (f.mt >= at) f.meter = 0;
      if (f.mt > 0.55 && f.mt < 0.85 && nah > 1.7) f.pos.addScaledVector(achse, dir * 3.6 * dt);
      if (f.done || f.mt < at) return;
      if (f.mt > 1.0) f.done = true;
      else if (aktiv() && nah < 2.75 && foe.y < 0.9 && !foe.duck && frei(foe)) {
        f.done = true;
        trefferAuf(foe, f, 'spezial');
      }
    },
    treffer(t, by) {
      t.gas = 1.2;
      t.kreisel = true;
      t.flug = null;
      t.push = 5;
      wuchtTreffer(t, by, 0.25);
    },
  },

  rammen: {
    weite: 4.8,
    schritt(f, foe, { nah, dir, dt }) {
      const { at } = f.move;
      if (f.mt >= at) f.meter = 0;
      if (f.done || f.mt <= at || f.mt >= 1.25) return;
      if (nah > 1.1) f.pos.addScaledVector(achse, dir * 11 * dt);
      if (aktiv() && nah < 1.45 && foe.y < 1 && frei(foe)) {
        f.done = true;
        trefferAuf(foe, f, 'spezial');
      }
    },
    treffer(t, by) {
      umwerfen(t, 1.8, 8, 6);
      wuchtTreffer(t, by, 0.2);
    },
  },

  // Fliegt als Geschoss, den Rest erledigt wurf.js
  geschenkbombe: {
    weite: 4.8,
    treffer(t) {
      umwerfen(t, 1.9, 7, 5);
    },
  },

  // Brille, Stab und rotes Licht stehen in agent.js. Dagegen hilft nur, im richtigen Moment auszuweichen
  blitzdings: {
    weite: 5.4,
    abstand: 2.5,
    schritt(f, foe, { nah }) {
      if (f.done || f.mt < f.move.at) return;
      f.done = true;
      f.meter = 0;
      if (aktiv() && nah < 5.6 && foe.y < 1.6 && frei(foe)) trefferAuf(foe, f, 'spezial');
    },
    treffer(t) {
      t.gas = 1;
      t.geblitzt = true;
      t.flug = null;
      t.push = 0;
    },
  },

  // Der Weg des Balls steht in fussball.js, der Flug in wurf.js
  monsterschuss: {
    weite: 6,
    abstand: 2.8,
    treffer(t, by) {
      umwerfen(t, 1.9, 9, 5);
      wuchtTreffer(t, by, 0.25);
    },
  },

  steinschlag: {
    weite: 3.6,
    start(f) {
      f.meter = 0;
      f.flug = { p: f.pos.clone(), s: f.pos.clone(), z: null, kipp: 0, schlag: 1, st: 0 };
    },
    schritt: steinschlag,
    treffer(t) {
      t.down = 1.7;
      t.push = 9;
      t.flug = null;
    },
  },
};

/* ---------- Stinkewolke und Wurzelschuss im Flug ---------- */
function wolkenSchritt(wolke, dt) {
  const t = gegnerVon(wolke.by);
  wolke.l -= dt;
  if (wolke.stick && !gefangen(t)) wolke.l = Math.min(wolke.l, 0.2); // hat sich befreit
  if (wolke.stick) wolke.p.set(t.pos.x, 1.8 - t.fall * 1.1, t.pos.z);
  else {
    wolke.p.addScaledVector(wolke.v, dt);
    const nah = Math.hypot(wolke.p.x - t.pos.x, wolke.p.z - t.pos.z) < t.rig.radius - 0.1;
    if (aktiv() && frei(t) && t.y < 0.9 && nah) {
      wolke.stick = t;
      wolke.l = 1.9;
      trefferAuf(t, wolke.by, 'spezial', null, wolke.wert);
    }
  }
  if (!bot) gestank(wolke);
  if (wolke.l <= 0) wolke.on = false;
}

function salvenSchritt(salve, dt) {
  const t = gegnerVon(salve.by);
  salve.l -= dt;
  salve.p.addScaledVector(salve.v, dt);
  const nah = Math.hypot(salve.p.x - t.pos.x, salve.p.z - t.pos.z) < t.rig.radius - 0.05;
  if (aktiv() && frei(t) && t.y < 1 && nah) {
    salve.on = false;
    if (!bot) fang(t.pos, salve.by);
    trefferAuf(t, salve.by, 'spezial', null, salve.wert);
  } else if (salve.l <= 0) salve.on = false;
}

/* ---------- Steinschlag: hoch in den Himmel und mit den Fäusten voraus zurück ----------
   f.flug: p = wo Bira gerade ist, s = Startpunkt, z = Zielpunkt, kipp = Neigung nach vorn, schlag = Flügeltempo,
   st = Abschnitt (0 Anlauf, 1 Aufstieg, 1.5 über den Wolken, 2 Sturz, 3 eingeschlagen) */
const HIMMEL = 27; // Höhe über den Wolken
const STURZ = 13; // so weit sinkt Bira, bevor der Sturz beginnt
const gipfel = V3();

function steinschlag(f, foe, { dir, dt }) {
  const flug = f.flug;
  if (flug) {
    if (f.mt < 0.62) anlauf(f, flug, dt);
    else if (f.mt < 1.95) aufstieg(f, flug);
    else if (f.mt < 2.92) ueberDenWolken(f, flug, foe, dir);
    else if (f.mt < 3.3) sturz(f, flug, foe, dir);
    else einschlagen(f, flug, foe);
  }
  f.y = f.flug ? Math.max(0, f.flug.p.y) : 0;
}

function anlauf(f, flug, dt) {
  flug.schlag = 1;
  if (Math.random() < dt * 40) {
    const a = Math.random() * KREIS;
    puff({
      p: V3(flug.s.x + Math.cos(a) * 1.6, 0.1, flug.s.z + Math.sin(a) * 1.6),
      vx: -Math.cos(a) * 2,
      vz: -Math.sin(a) * 2,
      vy: 0.8,
      l: 0.6,
      s: 0.2,
      w: 0.4,
      c: STAUB,
      a: 0.6,
    });
  }
  ruettle(0.03 + f.mt * 0.06);
}

function aufstieg(f, flug) {
  if (flug.st < 1) {
    flug.st = 1;
    staub(flug.s, 26, 2.2);
    splitter(flug.s, 14, 5, 0.16);
    ring(flug.s, 3.2, 0.6);
    if (!calm) shake = 0.35;
  }
  gipfel.copy(flug.s).addScaledVector(GESTIRN, 36);
  const a = Math.pow(clamp((f.mt - 0.62) / 1.33, 0, 1), 1.5);
  flug.p.lerpVectors(flug.s, gipfel, a);
  flug.p.y = flug.s.y + 1.6 * weich(0.62, 0.9, f.mt) + (gipfel.y + 1.5) * Math.pow(a, 0.8);
  flug.kipp = 0;
  flug.schlag = f.mt < 1.35 ? 4 : 1.8;
  if (f.mt < 1.4) puff({ p: flug.p, vy: -2, vx: streu(), vz: streu(), l: 0.7, s: 0.4, w: 0.9, c: STAUB, a: 0.5 });
}

const zielVor = (foe, dir) => foe.pos.clone().addScaledVector(achse, -dir * 0.55);

function ueberDenWolken(f, flug, foe, dir) {
  if (flug.st < 1.5) {
    flug.st = 1.5;
    flug.z = zielVor(foe, dir);
  }
  const a = clamp((f.mt - 2.52) / 0.4, 0, 1);
  flug.p.set(flug.z.x, HIMMEL - a * a * STURZ + Math.sin((f.mt - 1.95) * 2.6) * 0.5 * (1 - a), flug.z.z);
  flug.kipp = 2.0 * weich(2.3, 2.7, f.mt);
  flug.schlag = f.mt < 2.4 ? 2.4 : 1;
  if (f.mt > 2.55) schweif(flug);
}

function sturz(f, flug, foe, dir) {
  if (flug.st < 2) {
    flug.st = 2;
    flug.z = zielVor(foe, dir);
    const computer = bot || (modus === 'solo' && foe === p2);
    if (computer && !busy(foe) && Math.random() < STUFEN[level].weicht * 0.45) f.fluchtet = true;
  }
  if (f.fluchtet && f.mt > 3.0) {
    f.fluchtet = false;
    foe.stepCd = 0;
    act(foe, 'step');
    foe.stepT = 0.42;
  }
  const a = (f.mt - 2.92) / 0.38;
  flug.p.set(flug.z.x, (HIMMEL - STURZ) * (1 - a), flug.z.z);
  flug.kipp = 2.0 * (1 - weich(3.2, 3.3, f.mt));
  schweif(flug);
}

function einschlagen(f, flug, foe) {
  if (flug.st < 3) {
    const p = flug.z;
    flug.st = 3;
    f.pos.copy(p);
    flug.p.copy(p);
    flug.kipp = 0;
    krater(p);
    const erwischt = foe.y < 1.2 && !(foe.stepT > 0) && Math.hypot(foe.pos.x - p.x, foe.pos.z - p.z) < 1.35;
    if (aktiv() && erwischt) trefferAuf(foe, f, 'spezial');
  }
  f.pos.y = 0;
  if (f.mt > 3.78) f.flug = null;
}
