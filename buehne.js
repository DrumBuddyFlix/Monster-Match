/* ========== BÜHNE ==========
   Die beiden Feiern im Turnier: Aufstellung aller Monster, Treppchen, Medaille, Pokal und Konfetti.
   Wann was zu sehen ist, steuert turnier.js. */
const buehne = (() => {
  /* Die Stufen des Treppchens in der Reihenfolge der Plätze 1, 2 und 3 */
  const TREPPCHEN = [
    { x: 0, hoehe: 0.9 },
    { x: -2, hoehe: 0.55 },
    { x: 2, hoehe: 0.3 },
  ];
  const STUFENBREITE = 1.94;
  const KLATSCHEN = 13; // je höher, desto schneller klatschen alle
  const WELLE = { runde: 5, abstand: 0.22, dauer: 0.8 }; // La Ola bei der Eröffnung, alles in Sekunden

  /* ---------- Treppchen ---------- */
  const ZIFFERN = [
    [
      [-0.12, 0.3],
      [0, 0.42],
      [0, 0],
    ],
    [
      [-0.14, 0.32],
      [0, 0.43],
      [0.13, 0.3],
      [-0.15, 0],
      [0.16, 0],
    ],
    [
      [-0.14, 0.4],
      [0.1, 0.36],
      [-0.02, 0.23],
      [0.14, 0.1],
      [-0.14, 0.02],
    ],
  ];
  /* Ein goldener Strang durch die angegebenen Punkte */
  const strang = (punkte, dicke, stoff) =>
    new T.Mesh(mitStoff(new T.TubeGeometry(new T.CatmullRomCurve3(punkte), 40, dicke, 8), stoff), STOFF);

  const treppchen = new T.Group();
  TREPPCHEN.forEach(({ x, hoehe }, i) => {
    const stein = new T.Mesh(mitStoff(new T.BoxGeometry(STUFENBREITE, hoehe, 1.7), NR.basalt), STOFF);
    const rand = new T.Mesh(mitStoff(new T.BoxGeometry(STUFENBREITE + 0.06, 0.07, 1.76), NR.gold), STOFF);
    const ziffer = strang(
      ZIFFERN[i].map(([a, b]) => V3(a, b)),
      0.035,
      NR.gold,
    );
    stein.position.set(x, hoehe / 2, 0);
    rand.position.set(x, hoehe - 0.034, 0);
    ziffer.position.set(x, hoehe / 2 - 0.17 * (hoehe < 0.5 ? 0.5 : 1), 0.87);
    ziffer.scale.setScalar(hoehe < 0.5 ? 0.45 : 0.85);
    for (const teil of [stein, rand]) teil.castShadow = teil.receiveShadow = true;
    treppchen.add(stein, rand, ziffer);
  });
  treppchen.visible = false;
  scene.add(treppchen);

  /* ---------- Pokal und Medaille ---------- */
  const pokal = new T.Group();
  {
    const umriss = [
      [0, 0],
      [0.13, 0],
      [0.13, 0.05],
      [0.035, 0.1],
      [0.035, 0.2],
      [0.12, 0.27],
      [0.19, 0.42],
      [0.2, 0.56],
      [0.17, 0.56],
      [0.1, 0.32],
      [0, 0.28],
    ].map((p) => new T.Vector2(...p));
    pokal.add(new T.Mesh(mitStoff(new T.LatheGeometry(umriss, 28), NR.koenigsgold), STOFF));
    for (const s of [-1, 1])
      pokal.add(
        strang([V3(s * 0.18, 0.5), V3(s * 0.31, 0.49), V3(s * 0.28, 0.36), V3(s * 0.14, 0.31)], 0.018, NR.koenigsgold),
      );
    for (const teil of pokal.children) teil.castShadow = true;
    // Der Arm ist hochgestreckt, in der Hand steht der Pokal deshalb auf dem Kopf
    pokal.rotation.x = PI;
    pokal.position.set(0, -0.08, 0.04);
  }

  const muenze = new T.Group();
  {
    const scheibe = new T.CylinderGeometry(0.12, 0.12, 0.035, 32).rotateX(PI / 2);
    const eins = strang(
      ZIFFERN[0].map(([a, b]) => V3(a * 0.3, (b - 0.21) * 0.3, 0.02)),
      0.012,
      NR.basalt,
    );
    muenze.add(new T.Mesh(mitStoff(scheibe, NR.koenigsgold), STOFF), eins);
  }
  let band = null; // wird jedem Sieger passend um den Hals gelegt

  /* Wie weit steht die Figur an den Stellen [x, y] nach vorn? Alles gemessen vom Brustgelenk aus */
  function vorderseite(f, stellen) {
    const tiefe = stellen.map(() => 0);
    const punkt = V3();
    const zurBrust = f.J.torso.matrixWorld.clone().invert();
    for (const teil of Object.values(f.m))
      // Jeder dritte Punkt reicht, sie liegen dicht beieinander
      for (let i = 0; i < teil.geometry.attributes.position.count; i += 3) {
        teil.getVertexPosition(i, punkt).applyMatrix4(teil.matrixWorld).applyMatrix4(zurBrust);
        stellen.forEach(([x, y], n) => {
          if (Math.abs(punkt.x - x) < 0.06 && Math.abs(punkt.y - y) < 0.06) tiefe[n] = Math.max(tiefe[n], punkt.z);
        });
      }
    return tiefe;
  }
  function haengeMedailleUm(f) {
    f.root.updateMatrixWorld(true);
    const oben = f.rig.sh[1] - f.rig.torso + 0.04;
    const unten = oben - 0.42;
    const stellen = [1, 0.75, 0.5, 0.25, 0, -0.25, -0.5, -0.75, -1].map((s) => [
      s * 0.2,
      unten + (oben - unten) * Math.abs(s),
    ]);
    const punkte = vorderseite(f, stellen).map((z, i) => V3(...stellen[i], z + 0.015));
    band = strang(punkte, 0.022, NR.rotleder);
    muenze.position.copy(punkte[4]);
    muenze.position.y -= 0.1;
    muenze.position.z += 0.06;
    f.J.torso.add(band, muenze);
  }
  function nimmMedailleAb() {
    if (!band) return;
    band.geometry.dispose();
    band.removeFromParent();
    muenze.removeFromParent();
    pokal.removeFromParent();
    band = null;
  }

  /* ---------- Konfetti, bewegt sich ganz auf der Grafikkarte ---------- */
  const konfettiZeit = { value: 0 };
  const konfetti = (() => {
    const ANZAHL = 320;
    const form = new T.InstancedBufferGeometry();
    const blatt = new T.PlaneGeometry(0.09, 0.06);
    form.index = blatt.index;
    form.attributes.position = blatt.attributes.position;
    form.instanceCount = ANZAHL;
    const zufall = Float32Array.from({ length: ANZAHL * 4 }, () => Math.random());
    form.setAttribute('zufall', new T.InstancedBufferAttribute(zufall, 4));
    const netz = new T.Mesh(
      form,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { zeit: konfettiZeit },
        vertexShader: /* glsl */ `
          attribute vec4 zufall;
          uniform float zeit;
          varying vec3 farbe;
          void main() {
            float alter = zeit * (0.13 + zufall.w * 0.09) - zufall.z * 0.9;
            float fall = fract(max(alter, 0.0));
            float a = zeit * (3.0 + zufall.x * 5.0) + zufall.y * 40.0;
            float b = zeit * (2.0 + zufall.y * 4.0) + zufall.x * 40.0;
            vec3 p = position;
            p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz;
            p.xz = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xz;
            p += vec3(
              (zufall.x - 0.5) * 11.0 + sin(zeit * 1.7 + zufall.z * 30.0) * 0.3,
              6.5 * (1.0 - fall),
              (zufall.y - 0.5) * 8.0 + 0.6
            );
            vec3 regenbogen = 0.5 + 0.5 * cos(6.283 * (floor(zufall.w * 6.0) / 6.0 + vec3(0.0, 0.33, 0.67)));
            farbe = regenbogen * regenbogen * (0.5 + 0.9 * abs(cos(a)));
            gl_Position = alter < 0.0 ? vec4(0.0, 0.0, 9.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 farbe;
          void main() {
            gl_FragColor = vec4(farbe, 1.0);
          }
        `,
      }),
    );
    netz.frustumCulled = false;
    netz.visible = false;
    scene.add(netz);
    return netz;
  })();

  /* ---------- Aufstellung ----------
     Je Figur: f, Ort x, y, z und haltung(i) = Körperhaltung für dieses Bild */
  let aufstellung = [];

  /* Oma mit dem Stock und King Koralle mit dem Dreizack haben rechts schon etwas in der Hand */
  const linkshaendig = ({ rig }) => !!(rig.griff || rig.dreizack);
  const klatscht = (i) => (Math.sin(time * KLATSCHEN + i * 1.7) > 0 ? POSE.klatschAuf : POSE.klatschZu);
  const laOla = (i) => (mod(time - i * WELLE.abstand, WELLE.runde) < WELLE.dauer ? POSE.win : POSE.show);

  /* Alle anderen in zwei Reihen im Halbkreis dahinter, die hintere steht auf Lücke */
  function halbkreis(figuren, haltung, mitte) {
    const vorn = Math.ceil((figuren.length + 1) / 2);
    const enger = cam.aspect < 1 ? 0.62 : 1; // hochkant ist weniger Platz
    return figuren.map((f, i) => {
      const hinten = i >= vorn;
      const n = hinten ? i - vorn : i;
      const anzahl = hinten ? figuren.length - vorn : vorn;
      const a = ((n + 0.5) / anzahl - 0.5) * (hinten ? 1.9 : 2.5);
      const r = hinten ? 6.4 : 4.4;
      return { f, x: Math.sin(a) * r * enger, y: 0, z: mitte - Math.cos(a) * r, haltung };
    });
  }
  const ohne = (...schon) => [...heroes, ...foes].filter((f) => f && !schon.includes(f));

  function eroeffnung(held) {
    aufstellung = [{ f: held, x: 0, y: 0, z: 1.2, haltung: laOla }, ...halbkreis(ohne(held), laOla, 2.6)];
    verteileSchatten(1);
  }

  function siegerehrung(held) {
    const plaetze = [held, foes[2], foes[1]];
    const haltungen = [() => (linkshaendig(held) ? POSE.pokalLinks : POSE.pokal), klatscht, klatscht];
    aufstellung = [
      ...plaetze.map((f, i) => ({ f, x: TREPPCHEN[i].x, y: TREPPCHEN[i].hoehe, z: 0, haltung: haltungen[i] })),
      ...halbkreis(ohne(...plaetze), klatscht, 1.6),
    ];
    verteileSchatten(plaetze.length);
    treppchen.visible = true;
    konfetti.visible = !calm;
    konfettiZeit.value = 0;
    // Erst die Haltung einnehmen, dann passt die Medaille
    for (let i = 0; i < 12; i++) schritt(0.05);
    haengeMedailleUm(held);
    held.J[linkshaendig(held) ? 'hL' : 'hR'].add(pokal);
  }

  /* Nur wer vorn steht, wirft einen Schatten, das spart Rechenzeit */
  function verteileSchatten(anzahl) {
    aufstellung.forEach(({ f }, i) => schatten(f, i < anzahl));
  }

  function schritt(dt) {
    konfettiZeit.value += dt;
    aufstellung.forEach(({ f, x, y, z, haltung }, i) => {
      f.pos.set(x, 0, z);
      f.y = y;
      f.root.rotation.y = -x * 0.09; // leicht zur Mitte gedreht
      animate(f, dt, time + i, { pose: haltung(i), offen: true, sockel: true });
    });
  }

  function weg() {
    aufstellung = [];
    treppchen.visible = konfetti.visible = false;
    nimmMedailleAb();
  }

  return { eroeffnung, siegerehrung, schritt, weg };
})();
