/* ========== ARENA ==========
   Steinboden, Gelände, Felsen, Feuerschalen und Glut. Alles hängt an einer Gruppe, damit orte.js sie ausblenden kann. */
const arena = new T.Group();
scene.add(arena);
const pfeiler = []; // die Feuerschalen

/* Kampfplatz mit Steinrand */
{
  const platz = new T.CircleGeometry(8.6, 72).rotateX(-Math.PI / 2);
  const steinrand = new T.TorusGeometry(8.75, 0.3, 10, 90).rotateX(Math.PI / 2).scale(1, 0.8, 1);
  for (const form of [mitStoff(platz, NR.boden), mitStoff(steinrand, NR.fels), mitStoff(gelaende(), NR.fels)]) {
    const teil = new T.Mesh(form, STOFF);
    teil.receiveShadow = true;
    arena.add(teil);
  }
}

/* Hügeliges Land ringsum, unter dem Kampfplatz abgesenkt */
function gelaende() {
  const form = new T.PlaneGeometry(130, 130, 60, 60).rotateX(-Math.PI / 2);
  const punkte = form.attributes.position;
  for (let i = 0; i < punkte.count; i++) {
    const x = punkte.getX(i);
    const z = punkte.getZ(i);
    const abstand = Math.hypot(x, z);
    const huegel = Math.max(0, abstand - 16) * 0.05 * (1 + Math.sin(x * 0.5) * Math.cos(z * 0.43));
    punkte.setY(i, -0.35 - (abstand > 9 ? 0 : 0.4) + huegel + Math.sin(x * 1.3 + z) * 0.12);
  }
  form.computeVertexNormals();
  return form;
}

/* Verstreute Felsen, immer an denselben Stellen */
{
  const ANZAHL = 54;
  const form = new T.IcosahedronGeometry(1, 3);
  const punkte = form.attributes.position;
  for (let i = 0; i < punkte.count; i++) {
    const x = punkte.getX(i);
    const y = punkte.getY(i);
    const z = punkte.getZ(i);
    const beule = 1 + 0.22 * Math.sin(x * 3.1 + y * 2) * Math.cos(z * 2.7 + x) + 0.09 * Math.sin(y * 8 + z * 7);
    punkte.setXYZ(i, x * beule, y * beule * 0.8, z * beule);
  }
  form.computeVertexNormals();

  let saat = 11;
  const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  const felsen = new T.InstancedMesh(mitStoff(form, NR.fels), STOFF, ANZAHL);
  const lage = new T.Object3D();
  for (let i = 0; i < ANZAHL; i++) {
    const winkel = zufall() * KREIS;
    const abstand = 9.6 + zufall() * 13;
    const groesse = 0.25 + zufall() * zufall() * 1.7 * (abstand > 12 ? 1.5 : 0.6);
    lage.position.set(Math.cos(winkel) * abstand, -0.25 + groesse * 0.2, Math.sin(winkel) * abstand);
    lage.rotation.set(zufall() * 3, zufall() * 6, zufall() * 3);
    lage.scale.set(groesse, groesse * (0.6 + zufall() * 0.7), groesse);
    lage.updateMatrix();
    felsen.setMatrixAt(i, lage.matrix);
  }
  arena.add(felsen);
}

/* Sieben Feuerschalen im Kreis */
{
  const SOCKEL = [
    [0, -0.6],
    [0.62, -0.6],
    [0.62, 0.1],
    [0.5, 0.22],
    [0.36, 0.34],
    [0.32, 1.3],
    [0.4, 1.42],
    [0.5, 1.5],
    [0.5, 1.62],
    [0, 1.62],
  ];
  const SCHALE = [
    [0, 1.6],
    [0.2, 1.62],
    [0.42, 1.78],
    [0.56, 2.0],
    [0.6, 2.04],
    [0.54, 2.05],
    [0.36, 1.88],
    [0, 1.86],
  ];
  const sockel = gedreht(SOCKEL, 12);
  sockel.computeVertexNormals();
  mitStoff(sockel, NR.fels);
  const schale = mitStoff(gedreht(SCHALE, 18), NR.basalt);
  for (let i = 0; i < 7; i++) {
    const winkel = ((i + 0.5) / 7) * 6.2832 - 1.5708;
    const feuerschale = new T.Group();
    feuerschale.add(new T.Mesh(sockel, STOFF), new T.Mesh(schale, STOFF));
    feuerschale.position.set(Math.cos(winkel) * 10.9, 0, Math.sin(winkel) * 10.9);
    arena.add(feuerschale);
    pfeiler.push(feuerschale);
  }
}

/* Flammen darin: flache Bilder, die immer zur Kamera zeigen */
const flammen = new T.InstancedMesh(
  new T.PlaneGeometry(1.5, 2.3).translate(0, 0.85, 0),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { zeit: UHR, rauschen: { value: RAUSCH } },
    vertexShader: /* glsl */ `
      varying vec2 v;
      varying float versatz;
      void main() {
        v = uv;
        vec4 c = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
        versatz = instanceMatrix[3].x * 3.0;
        c.x += position.x;
        c.y += position.y;
        gl_Position = projectionMatrix * c;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 v;
      varying float versatz;
      uniform float zeit;
      uniform sampler2D rauschen;
      void main() {
        float a = texture2D(rauschen, vec2(v.x * 0.55 + versatz, v.y * 0.38 - zeit * 0.42)).b,
          b = texture2D(rauschen, vec2(v.x * 1.1 - versatz, v.y * 0.7 - zeit * 0.8)).b;
        float x = (v.x - 0.5) * 2.0 + (a - 0.5) * 1.3 * v.y;
        float f = 1.0 - abs(x) * (1.25 + v.y * 1.9);
        f -= v.y * 0.95;
        f += (a + b - 0.85) * 1.15;
        f *= smoothstep(0.0, 0.1, v.y);
        f = clamp(f, 0.0, 1.0);
        vec3 c = mix(vec3(1.3, 0.1, 0.01), vec3(3.2, 1.25, 0.25), f);
        gl_FragColor = vec4(c * f * f * 1.6, 1.0);
      }
    `,
  }),
  pfeiler.length,
);
flammen.frustumCulled = false;
arena.add(flammen);

/* Für freieSicht() in orte.js: Mit der Schale verschwindet auch ihre Flamme */
const FLAMMENHOEHE = 1.85;
const VERSTECKT = -60; // weit unter dem Boden
const flammenLage = new T.Matrix4();
const feuerschalen = pfeiler.map((schale, i) => ({
  stelle: schale.position,
  zeige(an) {
    schale.visible = an;
    flammen.setMatrixAt(
      i,
      flammenLage.makeTranslation(schale.position.x, an ? FLAMMENHOEHE : VERSTECKT, schale.position.z),
    );
    flammen.instanceMatrix.needsUpdate = true;
  },
}));
feuerschalen.forEach((schale) => schale.zeige(true));

/* Schwebende Glut, bewegt sich ganz auf der Grafikkarte */
if (!calm) {
  const form = new T.BufferGeometry();
  const zufall = Float32Array.from({ length: 170 * 3 }, () => Math.random());
  form.setAttribute('position', new T.BufferAttribute(zufall, 3));
  const glut = new T.Points(
    form,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { zeit: UHR },
      vertexShader: /* glsl */ `
        uniform float zeit;
        varying float hell;
        void main() {
          vec3 p = position;
          float y = fract(p.y + zeit * (0.03 + p.x * 0.04));
          vec3 q = vec3(
            (p.x - 0.5) * 24.0 + sin(zeit * 0.7 + p.z * 40.0) * 0.8,
            y * 9.0,
            (p.z - 0.5) * 24.0 + cos(zeit * 0.5 + p.x * 40.0) * 0.8
          );
          hell = sin(y * 3.14) * (0.5 + 0.5 * sin(zeit * 6.0 + p.x * 90.0));
          vec4 c = modelViewMatrix * vec4(q, 1.0);
          gl_PointSize = min(9.0, 34.0 / -c.z);
          gl_Position = projectionMatrix * c;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float hell;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(3.0, 0.75, 0.12) * hell * smoothstep(1.0, 0.1, d), 1.0);
        }
      `,
    }),
  );
  glut.frustumCulled = false;
  arena.add(glut);
}
