/* ========== WIRKUNG ==========
   Staub, Funken, Krater und Leuchten. Verändert nie den Ausgang eines Kampfes.
   Bei zwei Geräten schickt melde() jeden Effekt an das andere Gerät. */
const STAUB = [0.1, 0.08, 0.065];
const GIFT = [0.11, 0.21, 0.018];
const FUNKE = [4, 1.5, 0.3];
const SAFT = [0.25, 1.5, 0.55];
const streu = () => Math.random() - 0.5;

const rundeAuf2 = (v) => Math.round(v * 100) / 100;
const melde = (art, p, ...werte) => {
  if (netz.rolle !== 'host') return;
  netz.fx.push([++netz.fn, art, rundeAuf2(p.x), rundeAuf2(p.y), rundeAuf2(p.z), ...werte.map(rundeAuf2)]);
  if (netz.fx.length > 10) netz.fx.shift();
};
/* Teile eines schon gemeldeten Effekts nicht noch einmal einzeln melden */
function lautlos(tu) {
  const rolle = netz.rolle;
  netz.rolle = rolle === 'host' ? 'still' : rolle;
  tu();
  netz.rolle = rolle;
}

function staub(p, n, k = 1) {
  melde('s', p, n, k);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * KREIS;
    puff({
      p: V3(p.x + Math.cos(a) * 0.2 * k, 0.1, p.z + Math.sin(a) * 0.2 * k),
      vx: Math.cos(a) * 1.2 * k,
      vz: Math.sin(a) * 1.2 * k,
      vy: 0.3 + Math.random() * 0.5 * k,
      l: 0.7 + Math.random() * 0.6 * k,
      s: 0.25 * k,
      w: 0.8 * k,
      c: STAUB,
      a: 0.55,
      d: 2,
    });
  }
}

/* Funken bei einem Treffer, s = Richtung und Stärke */
function burst(p, s) {
  melde('b', p, s);
  for (let i = 0; i < 16; i++)
    puff({
      p,
      vx: streu() * 7 + achse.x * s * 2,
      vy: streu() * 6 + 1,
      vz: streu() * 7 + achse.z * s * 2,
      l: 0.22 + Math.random() * 0.3,
      s: 0.1,
      c: FUNKE,
      add: 1,
      g: 7,
      d: 1,
    });
  puff({ p, l: 0.16, s: 0.35, w: 1.1, c: [3, 1.6, 0.7], add: 1 });
}

const splitter = (p, n, k, s) => {
  melde('f', p, n, k, s);
  brocken(p, n, k, s);
};

/* Druckwelle am Boden */
const druckwelle = { rest: 0, dauer: 1, radius: 1 };
function ring(p, radius, dauer) {
  melde('r', p, radius, dauer);
  welle.visible = true;
  welle.position.set(p.x, 0.06, p.z);
  Object.assign(druckwelle, { rest: dauer, dauer, radius });
}
function druckwelleLauf(dt) {
  if (!(druckwelle.rest > 0)) return;
  druckwelle.rest -= dt;
  const a = 1 - Math.max(0, druckwelle.rest) / druckwelle.dauer;
  welle.scale.setScalar(0.3 + druckwelle.radius * (1 - Math.pow(1 - a, 3)));
  welle.material.uniforms.a.value = (1 - a) * 1.6;
  welle.visible = druckwelle.rest > 0;
}

function leuchte(farbe, x, y, z, staerke) {
  einschlag.color.setHex(farbe);
  einschlag.position.set(x, y, z);
  einschlag.intensity = staerke;
}

/* Bira schlägt aus dem Himmel ein */
function krater(p) {
  melde('E', p);
  lautlos(() => {
    KRATER.value.set(p.x, p.z, 1, 0.1);
    staub(p, 40, 3.2);
    brocken(p, 32, 7.5, 0.16);
    ring(p, 7, 0.9);
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * KREIS;
      const s = 3 + Math.random() * 9;
      puff({
        p: V3(p.x, 0.3, p.z),
        vx: Math.cos(a) * s,
        vz: Math.sin(a) * s,
        vy: 2 + Math.random() * 9,
        l: 0.5 + Math.random() * 0.9,
        s: 0.1,
        c: FUNKE,
        add: 1,
        g: 11,
        d: 0.6,
      });
    }
    puff({ p: V3(p.x, 0.8, p.z), l: 0.26, s: 1.4, w: 4, c: [2.4, 1.1, 0.4], add: 1 });
    leuchte(0xffa24a, p.x, 1, p.z, 130);
    if (calm) return;
    shake = 0.75;
    blitz = 0.25;
    lupe = 0.35;
  });
}

/* Feuerschweif beim Sturzflug */
function schweif(flug) {
  for (let i = 0; i < 3; i++)
    puff({
      p: V3(flug.p.x + streu() * 0.5, flug.p.y + 1 + streu() * 0.6, flug.p.z + streu() * 0.5),
      vx: streu(),
      vy: 1,
      vz: streu(),
      l: 0.35 + Math.random() * 0.3,
      s: 0.35,
      w: 0.5,
      c: i ? [3.2, 0.8, 0.12] : STAUB,
      add: i ? 1 : 0,
      a: 0.8,
    });
}

/* Spitze einer Ranke, i wechselt zwischen links und rechts */
const rankenspitze = (f, i) => f.J[i % 2 ? 'vL' : 'vR'].localToWorld(V3((i % 2 ? 1 : -1) * streu() * 0.3, 0.55, 0));

/* Wurzelkanone feuert in Richtung x, z */
function abschuss(f, x, z) {
  melde('W', f.pos, x, z, nrVon(f) + 1);
  wurzel.schuss(f, x, z);
  for (let i = 0; i < 14; i++)
    puff({
      p: rankenspitze(f, i),
      vx: x * (2 + Math.random() * 5) + streu() * 2,
      vy: streu() * 2,
      vz: z * (2 + Math.random() * 5) + streu() * 2,
      l: 0.25 + Math.random() * 0.4,
      s: 0.12,
      w: 0.25,
      c: i % 3 ? SAFT : [0.06, 0.14, 0.03],
      add: i % 3 ? 1 : 0,
    });
  leuchte(0x7dffb0, f.pos.x + x, 2, f.pos.z + z, 34);
  ruettle(0.3);
}

/* Die Wurzeln packen zu */
function fang(p, by) {
  melde('K', p, nrVon(by) + 1);
  const { s } = salven[nrVon(by)];
  lautlos(() => {
    wurzel.stopp(by, Math.min(6, Math.hypot(p.x - s.x, p.z - s.z) - 0.4));
    wurzel.fang(by, p);
    brocken(p, 14, 4.5, 0.11);
    staub(p, 18, 1.8);
    ring(p, 2.6, 0.5);
    for (let i = 0; i < 16; i++)
      puff({
        p: V3(p.x, 1.2, p.z),
        vx: streu() * 7,
        vy: streu() * 5 + 1,
        vz: streu() * 7,
        l: 0.35 + Math.random() * 0.4,
        s: 0.13,
        c: i % 2 ? SAFT : [0.07, 0.2, 0.03],
        add: i % 2,
        g: 6,
        d: 1,
      });
    leuchte(0x7dffb0, p.x, 1.4, p.z, 30);
    ruettle(0.28);
  });
}

function gestank(wolke) {
  for (let i = 0; i < 2; i++)
    puff({
      p: V3(wolke.p.x + streu() * 0.7, wolke.p.y + streu() * 0.7, wolke.p.z + streu() * 0.7),
      vx: wolke.stick ? streu() : wolke.v.x * 0.35,
      vy: 0.25 + Math.random() * 0.4,
      vz: wolke.stick ? streu() : wolke.v.z * 0.35,
      l: 0.6 + Math.random() * 0.7,
      s: 0.45,
      w: 0.8,
      c: GIFT.map((v) => v * (0.6 + Math.random() * 0.8)),
      a: 0.75,
      d: 1,
      dr: 2,
    });
}

/* Schweißtropfen, wenn eine Figur außer Puste ist */
const schwitze = (f) =>
  puff({
    p: V3(f.pos.x + streu() * 0.5, f.rig.head + 0.25, f.pos.z + streu() * 0.5),
    vx: streu() * 2.5,
    vy: 1.6,
    vz: streu() * 2.5,
    l: 0.45,
    s: 0.055,
    c: TROPFEN,
    a: 0.95,
    g: 8,
  });

/* Ein Bild lang alle Effekte weiterführen, auch in der Zeitlupe */
function effekte(dt) {
  if (imKampf()) for (const f of SPIELER()) if (f) trickFunken(f);
  for (const teil of [wurzel, laser, strahl, wurf, agent, ton]) teil.lauf(dt);
  if (hudAn) hud3.lauf(dt);
  sprueche.lauf(dt);
  ORTE[ort]?.lauf?.(dt);
  partikel(dt);
  brockenLauf(dt);
  druckwelleLauf(dt);
  const glut = KRATER.value; // z = wie stark der Krater noch glüht, w = wie weit er offen ist
  if (glut.z > 0) {
    glut.w = Math.min(1, glut.w + dt * 7);
    glut.z = Math.max(0, glut.z - dt * 0.11);
  }
  einschlag.intensity *= Math.exp(-5 * dt);
  blitz *= Math.exp(-7 * dt);
  mEnde.uniforms.blitz.value = kuppel.material.uniforms.blitz.value = blitz;
}
