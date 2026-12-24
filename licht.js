/* ========== LICHT ==========
   Zwei Stimmungen (Arena und Dojo), Feuerschein und das Aufleuchten bei Treffern. */
const LICHT = {
  haupt: new T.DirectionalLight(), // wirft die Schatten
  rand: new T.DirectionalLight(), // warmer Saum von hinten
  kalt: new T.DirectionalLight(), // kühler Saum von der Seite
  himmel: new T.HemisphereLight(0xffffff, 0x3a2620), // zweite Farbe = Widerschein vom Boden
};
LICHT.haupt.castShadow = true;
Object.assign(LICHT.haupt.shadow, { bias: -0.0004, normalBias: 0.025, radius: 3 });
LICHT.haupt.shadow.mapSize.set(1536, 1536);
Object.assign(LICHT.haupt.shadow.camera, { left: -5, right: 5, top: 5.5, bottom: -4, near: 1, far: 30 });
for (const licht of [LICHT.haupt, LICHT.rand, LICHT.kalt]) scene.add(licht, licht.target);
scene.add(LICHT.himmel);

const FEUER = [0, 1].map(() => new T.PointLight(0xff7a2a, 0, 16, 2));
const einschlag = new T.PointLight(0xffa24a, 0, 20, 2); // leuchtet bei Treffern kurz auf
scene.add(...FEUER, einschlag);
scene.fog = new T.FogExp2(0, 0);

/* Je Licht [Farbe, Stärke], nebel = [rot, grün, blau], hell = Belichtung des fertigen Bildes */
const STIMMUNG = {
  arena: {
    haupt: [0xf3e6d6, 2.7],
    rand: [0xffc98f, 3.4],
    kalt: [0x5fb0cc, 2.2],
    himmel: [0x56707c, 0.6],
    nebel: [0.03, 0.03, 0.031],
    nebelDichte: 0.024,
    hell: 1.12,
  },
  dojo: {
    haupt: [0xfff0dc, 2.5],
    rand: [0xffc890, 2.0],
    kalt: [0xe8dcd0, 1.2],
    himmel: [0xfff0e0, 1.1],
    nebel: [0.05, 0.032, 0.02],
    nebelDichte: 0.012,
    hell: 1,
  },
};
function stimmung(name) {
  const s = STIMMUNG[name];
  for (const [art, licht] of Object.entries(LICHT)) {
    licht.color.setHex(s[art][0]);
    licht.intensity = s[art][1];
  }
  scene.fog.color.setRGB(...s.nebel);
  scene.fog.density = s.nebelDichte;
  mEnde.uniforms.hell.value = s.hell;
}

/* Das Licht folgt der Kamera, damit die Kämpfer immer gleich gut aussehen.
   mitte = Punkt, auf den die Kamera schaut, blick = ihre Richtung in der Ebene */
function licht(mitte, blick) {
  const setze = (ziel, vor, seite, hoch) =>
    ziel.position.set(mitte.x + blick.x * vor - blick.z * seite, hoch, mitte.z + blick.z * vor + blick.x * seite);
  setze(LICHT.haupt, -6, -5.5, 8.5);
  setze(LICHT.rand, 9, 4, 6.5);
  setze(LICHT.kalt, 5, -9, 3);
  for (const l of [LICHT.haupt, LICHT.rand, LICHT.kalt]) l.target.position.copy(mitte);
  FEUER.forEach((l, i) => {
    setze(l, 2.5, i ? 5.2 : -5.2, 2.1);
    const flackern = 9 * Math.sin(UHR.value * 11 + i * 2) + 7 * Math.sin(UHR.value * 23.7 + i);
    l.intensity = 46 + (calm ? 0 : flackern);
  });
}
