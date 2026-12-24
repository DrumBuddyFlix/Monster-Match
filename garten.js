/* ========== GARTEN ==========
   Sonniger Zen-Garten: geharkter Kies, große Bonsai-Bäume, Torii, Teich mit Brücke, Zuschauer und Schmetterlinge. */
const garten = (() => {
  const gruppe = new T.Group();
  gruppe.visible = false;
  scene.add(gruppe);
  const sperren = [];

  /* Eine Form hinstellen. Sie verschwindet, wenn sie vor der Kamera steht */
  function stelleHin(form, x, z, { groesse = 1, drehung = 0 } = {}) {
    const koerper = new T.Mesh(form, STOFF);
    koerper.position.set(x, 0, z);
    koerper.scale.setScalar(groesse);
    koerper.rotation.y = drehung;
    gruppe.add(koerper);
    sperren.push({ stelle: koerper.position, zeige: (an) => (koerper.visible = an) });
    return koerper;
  }
  const RUND = 22; // Seiten der gedrehten Gewänder
  const kugel = (x, y, z, a, b = a, c = a) => new T.SphereGeometry(1, 18, 12).scale(a, b, c).translate(x, y, z);
  const kiesel = (x, y, z, a, b, c) => new T.SphereGeometry(1, 10, 7).scale(a, b, c).translate(x, y, z);
  const saeule = (x, y, z, oben, unten, hoehe, ecken = 14) =>
    new T.CylinderGeometry(oben, unten, hoehe, ecken).translate(x, y, z);
  /* Rohr entlang der Punkte, das von dick nach duenn läuft */
  function ast(punkte, dick, duenn) {
    const bahn = new T.CatmullRomCurve3(punkte.map((p) => V3(...p)));
    const [laengs, rund] = [18, 9];
    const form = new T.TubeGeometry(bahn, laengs, 1, rund);
    const ecken = form.attributes.position;
    const mitte = V3();
    const punkt = V3();
    for (let i = 0; i <= laengs; i++) {
      bahn.getPointAt(i / laengs, mitte);
      const dicke = dick + (duenn - dick) * Math.pow(i / laengs, 0.7);
      for (let j = 0; j <= rund; j++) {
        const n = i * (rund + 1) + j;
        punkt.fromBufferAttribute(ecken, n).sub(mitte);
        punkt.multiplyScalar(dicke * (1 + 0.16 * Math.sin(j * 2.8 + i * 0.5))).add(mitte);
        ecken.setXYZ(n, punkt.x, punkt.y, punkt.z);
      }
    }
    form.computeVertexNormals();
    return form;
  }

  /* ---------- Boden ---------- */
  {
    const wiese = new T.PlaneGeometry(130, 130, 50, 50).rotateX(-PI / 2);
    const ecken = wiese.attributes.position;
    for (let i = 0; i < ecken.count; i++) {
      const x = ecken.getX(i);
      const z = ecken.getZ(i);
      const huegel = weich(15, 45, Math.hypot(x, z)) * (2.2 + 1.6 * Math.sin(x * 0.16) * Math.cos(z * 0.13));
      ecken.setY(i, -0.06 + huegel);
    }
    wiese.computeVertexNormals();
    const kies = new T.CircleGeometry(8.6, 64).rotateX(-PI / 2);
    for (const form of [mitStoff(wiese, NR.gras), mitStoff(kies, NR.kies)]) {
      const teil = new T.Mesh(form, STOFF);
      teil.receiveShadow = true;
      gruppe.add(teil);
    }
    // Runde Steine als Rand, dazu der Teich
    const rand = Array.from({ length: 58 }, (_, i) => {
      const w = (i / 58) * 2 * PI;
      const dick = 0.3 + 0.1 * Math.sin(i * 7.3);
      return [kiesel(Math.cos(w) * 8.75, 0.02, Math.sin(w) * 8.75, 0.44, dick * 0.75, dick), NR.gartenstein];
    });
    const teich = new T.CircleGeometry(1, 40)
      .rotateX(-PI / 2)
      .scale(4.6, 1, 2.6)
      .translate(8.5, 0.02, -13.2);
    const ufer = Array.from({ length: 26 }, (_, i) => {
      const w = (i / 26) * 2 * PI;
      const g = 0.4 + 0.14 * Math.sin(i * 4.7);
      return [kiesel(8.5 + Math.cos(w) * 4.7, 0.05, -13.2 + Math.sin(w) * 2.7, g * 1.2, g * 0.7, g), NR.gartenstein];
    });
    const seerosen = [
      [6.9, -12.6],
      [7.6, -12.1],
      [10.4, -13.9],
      [9.9, -12.4],
    ].flatMap(([x, z], i) => [
      [saeule(x, 0.05, z, 0.34, 0.34, 0.02), NR.nadeln],
      ...(i % 2 ? [] : [[kugel(x, 0.14, z, 0.13, 0.09, 0.13), NR.bluete]]),
    ]);
    gruppe.add(new T.Mesh(buendel([...rand, ...ufer, ...seerosen, [teich, NR.teich]]), STOFF));
  }

  /* ---------- Große Bonsai-Bäume ----------
     Ein krummer Stamm, Äste und flache Polster darauf. Je Laubsorte gibt es eine Form, die
     gedreht und verschieden groß mehrmals dasteht */
  const STAMM = [
    [0, -0.2, 0],
    [0.25, 0.7, 0.05],
    [-0.45, 1.6, 0.1],
    [0.2, 2.6, -0.05],
    [0.05, 3.5, -0.05],
    [0.45, 4.3, 0.05],
  ];
  // Mitte x, y, z, Größe und der Punkt am Stamm, an dem der Ast ansetzt
  const POLSTER = [
    [-1.5, 2.35, 0.2, 1.15, 2],
    [1.35, 2.9, -0.25, 1.2, 3],
    [-0.75, 3.75, -0.3, 1.05, 4],
    [0.5, 4.5, 0.1, 1.25, 5],
    [0.35, 2.75, 1.05, 0.8, 3],
    [-2.3, 2.75, -0.35, 0.7, 2],
  ];
  const polster = (x, y, z, g) => {
    const form = new T.SphereGeometry(1, 30, 16);
    const ecken = form.attributes.position;
    for (let i = 0; i < ecken.count; i++) {
      const [a, b, c] = [ecken.getX(i), ecken.getY(i), ecken.getZ(i)];
      const beule = 1 + 0.13 * Math.sin(a * 5 + x * 3) * Math.cos(c * 5 + y) + 0.04 * Math.sin(a * 8 + b * 6 + c * 7);
      ecken.setXYZ(i, x + a * beule * g * 1.15, y + b * beule * g * (b < 0 ? 0.22 : 0.46), z + c * beule * g);
    }
    form.computeVertexNormals();
    return form;
  };
  function baum(laub) {
    return buendel([
      [ast(STAMM, 0.46, 0.1), NR.rinde],
      ...[0, 1, 2, 3].map((i) => {
        const w = i * 1.7;
        const wurzel = [
          [0, 0.45, 0],
          [Math.cos(w) * 0.5, 0.12, Math.sin(w) * 0.5],
          [Math.cos(w) * 1.05, -0.1, Math.sin(w) * 1.05],
        ];
        return [ast(wurzel, 0.24, 0.07), NR.rinde];
      }),
      ...POLSTER.map(([a, b, c, , ansatz]) => {
        const [sx, sy, sz] = STAMM[ansatz];
        return [
          ast(
            [
              [sx, sy, sz],
              [(sx + a) / 2, (sy + b) / 2 - 0.2, (sz + c) / 2],
              [a, b, c],
            ],
            0.15,
            0.06,
          ),
          NR.rinde,
        ];
      }),
      ...POLSTER.map(([a, b, c, g]) => [polster(a, b, c, g), laub]),
    ]);
  }
  function bonsai(x, z, groesse, drehung, form) {
    stelleHin(form, x, z, { groesse, drehung });
    // Darunter ist es schattig
    const schatten = new T.Mesh(mitStoff(new T.CircleGeometry(2.3 * groesse, 28).rotateX(-PI / 2), NR.gras, 90), STOFF);
    schatten.position.set(x, 0.01, z);
    gruppe.add(schatten);
  }
  const kiefer = baum(NR.nadeln);
  const kirsche = baum(NR.bluete);
  bonsai(-7.6, -11.6, 1.45, 0.3, kiefer);
  bonsai(3.2, -14.8, 1.7, 2.4, kirsche);
  bonsai(-14.5, -3.5, 1.5, 1.2, kirsche);
  bonsai(13.6, -4.5, 1.55, 4.1, kiefer);
  bonsai(-11, 9, 1.5, 5.2, kiefer);
  bonsai(11.5, 8.5, 1.5, 0.8, kirsche);
  bonsai(1, 14.5, 1.6, 3.3, kiefer);

  /* ---------- Torii, Brücke und Steinlaternen ---------- */
  stelleHin(
    buendel([
      [saeule(-1.7, 2, 0, 0.19, 0.23, 4), NR.zinnober],
      [saeule(1.7, 2, 0, 0.19, 0.23, 4), NR.zinnober],
      [saeule(-1.7, 0.15, 0, 0.3, 0.32, 0.4), NR.gummi],
      [saeule(1.7, 0.15, 0, 0.3, 0.32, 0.4), NR.gummi],
      [box(0, 3.25, 0, 4.1, 0.24, 0.2), NR.zinnober],
      [box(0, 3.65, 0, 0.3, 0.6, 0.14), NR.gold],
      [
        ast(
          [
            [-2.7, 4.3, 0],
            [0, 4.05, 0],
            [2.7, 4.3, 0],
          ],
          0.24,
          0.24,
        ),
        NR.zinnober,
      ],
      [
        ast(
          [
            [-2.9, 4.55, 0],
            [0, 4.27, 0],
            [2.9, 4.55, 0],
          ],
          0.17,
          0.17,
        ),
        NR.gummi,
      ],
    ]),
    -2.4,
    -12.4,
    { drehung: 0.12 },
  );
  {
    const bohlen = Array.from({ length: 15 }, (_, i) => {
      const w = (i / 14 - 0.5) * 1.5;
      return [box(0, 3.4, 0, 0.36, 0.09, 1.3).rotateZ(-w).translate(0, -2.3, 0), NR.rinde];
    });
    const gelaender = [-0.62, 0.62].flatMap((z) => {
      const bogen = (radius, dicke) =>
        ast(
          [-0.75, -0.4, 0, 0.4, 0.75].map((w) => [Math.sin(w) * radius, Math.cos(w) * radius - 2.3, z]),
          dicke,
          dicke,
        );
      const pfosten = [-0.7, -0.35, 0, 0.35, 0.7].map((w) => [
        saeule(0, 3.75, 0, 0.05, 0.05, 0.75, 8).rotateZ(-w).translate(0, -2.3, z),
        NR.zinnober,
      ]);
      return [[bogen(4.1, 0.07), NR.zinnober], ...pfosten];
    });
    stelleHin(buendel([...bohlen, ...gelaender]), 8.5, -13.2, { groesse: 1.25, drehung: 1.2 });
  }
  const laterne = buendel([
    [saeule(0, 0.1, 0, 0.36, 0.42, 0.2, 6), NR.gartenstein],
    [saeule(0, 0.6, 0, 0.13, 0.17, 0.9, 10), NR.gartenstein],
    [saeule(0, 1.1, 0, 0.36, 0.2, 0.16, 6), NR.gartenstein],
    [saeule(0, 1.35, 0, 0.2, 0.2, 0.34, 6), NR.papier],
    [saeule(0, 1.65, 0, 0.1, 0.52, 0.28, 6), NR.gartenstein],
    [kugel(0, 1.85, 0, 0.1, 0.13, 0.1), NR.gartenstein],
  ]);
  for (const [x, z] of [
    [-5.6, -8.4],
    [5.4, -8.6],
    [-9.6, 3.2],
    [9.7, 2.4],
    [4.6, 9.2],
  ])
    stelleHin(laterne, x, z);

  /* ---------- Zuschauer ---------- */
  const auge = (x, y, z) => [kugel(x, y, z, 0.022, 0.012, 0.01), NR.pupille];
  /* Dame im Kimono mit Papierschirm */
  const dame = (kimono, schirm) => [
    [
      gedreht(
        [
          [0, 0],
          [0.36, 0],
          [0.33, 0.25],
          [0.23, 0.75],
          [0.22, 1],
          [0.25, 1.2],
          [0.2, 1.36],
          [0.08, 1.44],
          [0, 1.45],
        ],
        RUND,
      ),
      kimono,
    ],
    [saeule(0, 0.93, 0, 0.245, 0.245, 0.26, 22), NR.gold],
    [box(0, 0.98, -0.24, 0.32, 0.34, 0.14), NR.gold],
    ...[-1, 1].flatMap((s) => [
      [
        ast(
          [
            [s * 0.2, 1.28, 0],
            [s * 0.33, 1.05, 0.08],
            [s * 0.05, 0.93, 0.3],
          ],
          0.09,
          0.12,
        ),
        kimono,
      ],
      [box(s * 0.25, 0.76, 0.16, 0.06, 0.42, 0.24), kimono],
      auge(s * 0.055, 1.62, 0.134),
    ]),
    [kugel(0, 0.93, 0.4, 0.06, 0.04, 0.04), NR.klar],
    [saeule(0, 1.47, 0, 0.05, 0.06, 0.14), NR.klar],
    [kugel(0, 1.62, 0.02, 0.125, 0.155, 0.13), NR.klar],
    [kugel(0, 1.555, 0.145, 0.022, 0.013, 0.012), NR.lippe],
    [kugel(0, 1.68, -0.04, 0.165, 0.15, 0.155), NR.fell],
    [kugel(0, 1.86, -0.05, 0.1, 0.085, 0.1), NR.fell],
    [kugel(-0.15, 1.66, -0.02, 0.06, 0.1, 0.1), NR.fell],
    [kugel(0.15, 1.66, -0.02, 0.06, 0.1, 0.1), NR.fell],
    [box(0, 1.84, -0.02, 0.46, 0.018, 0.018), NR.gold],
    [kugel(0.15, 1.78, 0.08, 0.05), NR.bluete],
    // Der Schirm liegt über der Schulter
    [saeule(0, 0, 0, 0.016, 0.016, 1.5, 6).rotateX(-0.35).translate(0.12, 1.55, -0.02), NR.holz],
    [new T.ConeGeometry(0.82, 0.3, 20, 1).rotateX(-0.35).translate(0.12, 2.25, -0.28), schirm],
  ];
  /* Alter Meister, sitzt mit verschränkten Beinen auf einem Kissen */
  const meister = (robe) => [
    [saeule(0, 0.08, 0, 0.5, 0.54, 0.16, 24), NR.samt],
    [kugel(0, 0.3, 0.1, 0.52, 0.17, 0.36), robe],
    [
      gedreht(
        [
          [0, 0.2],
          [0.36, 0.22],
          [0.31, 0.6],
          [0.27, 0.85],
          [0.1, 0.98],
          [0, 1],
        ],
        RUND,
      ),
      robe,
    ],
    ...[-1, 1].flatMap((s) => [
      [
        ast(
          [
            [s * 0.24, 0.84, 0],
            [s * 0.38, 0.58, 0.14],
            [s * 0.07, 0.5, 0.38],
          ],
          0.1,
          0.11,
        ),
        robe,
      ],
      [box(s * 0.065, 1.19, 0.15, 0.07, 0.016, 0.02), NR.pelz],
      auge(s * 0.062, 1.155, 0.152),
      [kugel(s * 0.165, 1.13, 0, 0.03, 0.05, 0.03), NR.haut3],
    ]),
    [kugel(0, 0.5, 0.41, 0.09, 0.06, 0.07), NR.haut3],
    [kugel(0, 1.15, 0.01, 0.16, 0.18, 0.16), NR.haut3],
    [kugel(0, 1.12, 0.17, 0.025, 0.03, 0.03), NR.haut3],
    [new T.ConeGeometry(0.11, 0.48, 14).rotateX(PI).translate(0, 0.86, 0.15), NR.pelz],
    [kugel(0, 1.07, 0.15, 0.085, 0.03, 0.03), NR.pelz],
  ];
  const gaesteImGarten = [
    [dame(NR.samt, NR.papier), -3.9, -9.6],
    [dame(NR.blau, NR.zinnober), -2.9, -9.8],
    [meister(NR.gartenstein), 1.2, -9.7],
    [dame(NR.lila, NR.bluete), 7.2, -7.6],
    [meister(NR.seil), -9.8, -1],
    [dame(NR.zinnober, NR.papier), 9.9, 0.4],
    [meister(NR.gartenstein), -4.4, 9.3],
    [dame(NR.blau, NR.papier), 1.6, 9.9],
  ].map(([teile, x, z]) => stelleHin(buendel(teile), x, z, { groesse: 1.12, drehung: Math.atan2(-x, -z) }));

  /* ---------- Schmetterlinge, bewegen sich ganz auf der Grafikkarte ---------- */
  if (!calm) {
    const ANZAHL = 18;
    const form = new T.InstancedBufferGeometry();
    const fluegel = new T.PlaneGeometry(0.17, 0.2, 2, 1).rotateX(-PI / 2);
    form.index = fluegel.index;
    form.attributes.position = fluegel.attributes.position;
    form.instanceCount = ANZAHL;
    const zufall = Float32Array.from({ length: ANZAHL * 4 }, () => Math.random());
    form.setAttribute('zufall', new T.InstancedBufferAttribute(zufall, 4));
    const koerper = new T.Mesh(
      form,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { zeit: UHR },
        vertexShader: /* glsl */ `
          attribute vec4 zufall;
          uniform float zeit;
          varying vec2 v;
          varying vec3 farbe;
          vec3 bahn(float t) {
            float w = t * (0.16 + zufall.w * 0.16) + zufall.x * 40.0,
              r = 3.5 + zufall.y * 6.5;
            return vec3(
              cos(w) * r + sin(t * 1.3 + zufall.z * 30.0) * 0.6,
              1.5 + zufall.z * 1.8 + sin(t * 2.1 + zufall.x * 20.0) * 0.45,
              sin(w * 1.2) * r + cos(t * 1.1 + zufall.y * 30.0) * 0.6
            );
          }
          void main() {
            v = position.xz / vec2(0.085, 0.1);
            float t = zeit + zufall.x * 90.0,
              schlag = 0.25 + 1.05 * abs(sin(t * (9.0 + zufall.w * 4.0)));
            vec3 hier = bahn(t),
              vor = normalize(bahn(t + 0.1) - hier),
              quer = normalize(cross(vor, vec3(0.0, 1.0, 0.0))),
              p = position * (1.1 + zufall.w * 0.6) * smoothstep(2.5, 5.0, distance(cameraPosition, hier)); // nie groß vor der Kamera
            p = vec3(p.x * cos(schlag), abs(p.x) * sin(schlag), p.z);
            hier += quer * p.x + cross(quer, vor) * p.y - vor * p.z;
            farbe = zufall.y < 0.35 ? vec3(1.0, 0.35, 0.03) : zufall.y < 0.65 ? vec3(0.1, 0.35, 1.0) : vec3(1.0, 0.85, 0.3);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(hier, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 v;
          varying vec3 farbe;
          void main() {
            vec2 p = vec2(abs(v.x), v.y);
            float vorn = length((p - vec2(0.5, -0.4)) * vec2(1.0, 0.95)) - 0.5,
              hinten = length((p - vec2(0.4, 0.42)) * vec2(1.15, 1.0)) - 0.4,
              d = min(min(vorn, hinten), max(p.x - 0.07, abs(p.y) - 0.75));
            if (d > 0.0) discard;
            vec3 c = mix(farbe, vec3(0.015), smoothstep(-0.17, -0.06, d));
            gl_FragColor = vec4(p.x < 0.07 ? vec3(0.015) : c, 1.0);
          }
        `,
      }),
    );
    koerper.frustumCulled = false;
    gruppe.add(koerper);
  }

  return {
    gruppe,
    sperren,
    /* Die Zuschauer wiegen sich ganz leicht */
    lauf() {
      if (calm) return;
      gaesteImGarten.forEach((gast, i) => (gast.rotation.z = Math.sin(time * 1.1 + i * 1.9) * 0.025));
    },
  };
})();
