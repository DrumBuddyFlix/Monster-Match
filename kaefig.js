/* ========== KÄFIG ==========
   Achteckiger Käfig bei Nacht. Rundherum Tribünen mit jubelnden Schatten und Flutlicht.
   Jede der acht Seiten ist eine eigene Gruppe, damit freieSicht() die vorderen ausblenden kann. */
const kaefig = (() => {
  const SEITEN = 8;
  const ABSTAND = 6.9; // von der Mitte bis zum Zaun
  const BREITE = 2 * ABSTAND * Math.tan(PI / SEITEN);
  const HOEHE = 2.5;
  const RAENGE = { anzahl: 6, ab: 11.5, tiefe: 1.25, hoehe: 0.62, plaetze: 13 };
  const jubel = { value: 0 }; // 0 = ruhig, 1 = alle außer sich

  const gruppe = new T.Group();
  gruppe.visible = false;
  scene.add(gruppe);

  /* ---------- Matte und Hallenboden ---------- */
  {
    const matte = new T.CircleGeometry(ABSTAND / Math.cos(PI / SEITEN), SEITEN, PI / SEITEN).rotateX(-PI / 2);
    const hallenboden = new T.CircleGeometry(60, 48).rotateX(-PI / 2).translate(0, -0.35, 0);
    for (const [form, nr] of [
      [matte, NR.matte],
      [hallenboden, NR.gummi],
    ]) {
      const teil = new T.Mesh(mitStoff(form, nr), STOFF);
      teil.receiveShadow = true;
      gruppe.add(teil);
    }
  }

  /* ---------- Maschendraht ---------- */
  const draht = (() => {
    const K = 64;
    const c = document.createElement('canvas');
    c.width = c.height = K;
    const stift = c.getContext('2d');
    stift.strokeStyle = '#fff';
    stift.lineWidth = 5;
    for (const [von, bis] of [
      [-K, 0],
      [0, K],
      [K, 2 * K],
    ]) {
      stift.moveTo(von, 0);
      stift.lineTo(bis, K);
      stift.moveTo(bis, 0);
      stift.lineTo(von, K);
    }
    stift.stroke();
    const textur = new T.CanvasTexture(c);
    textur.wrapS = textur.wrapT = T.RepeatWrapping;
    textur.repeat.set(BREITE * 3.2, HOEHE * 3.2);
    textur.anisotropy = 8;
    return new T.MeshBasicMaterial({
      color: 0x8b939c,
      map: textur,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
  })();
  const zaunForm = new T.PlaneGeometry(BREITE, HOEHE).translate(0, HOEHE / 2, 0);

  const gestell = buendel([
    [box(-BREITE / 2, HOEHE / 2, 0, 0.24, HOEHE + 0.1, 0.24), NR.gummi],
    [box(0, HOEHE, 0, BREITE, 0.2, 0.2), NR.rotleder],
    [box(0, 0.06, 0, BREITE, 0.16, 0.2), NR.gummi],
    [box(0, -0.18, 0.12, BREITE + 0.1, 0.36, 0.06), NR.basalt],
  ]);

  /* ---------- Tribüne ---------- */
  const rang = (i) => ({ z: -(RAENGE.ab - ABSTAND + i * RAENGE.tiefe), y: i * RAENGE.hoehe });
  const tribuene = buendel(
    Array.from({ length: RAENGE.anzahl }, (_, i) => {
      const { z, y } = rang(i);
      const breite = 2 * (ABSTAND - z + RAENGE.tiefe / 2) * Math.tan(PI / SEITEN);
      return [box(0, y / 2 - 0.4, z, breite, y + 0.5, RAENGE.tiefe), NR.obsidian];
    }),
  );

  /* ---------- Publikum: flache Schattenrisse, die Arme bewegt die Grafikkarte ---------- */
  const publikum = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { zeit: calm ? { value: 0 } : UHR, jubel },
    vertexShader: /* glsl */ `
      attribute vec4 zufall; // x = Versatz, y = Größe, z = Temperament, w = Reihe von 0 bis 1
      uniform float zeit, jubel;
      varying vec2 v;
      varying vec4 z;
      varying float arme;
      void main() {
        v = position.xy;
        z = zufall;
        float laune = clamp(zufall.z * 0.75 + jubel, 0.0, 1.0),
          takt = zeit * (5.0 + zufall.y * 3.0) + zufall.x * 40.0;
        arme = laune * (0.72 + 0.28 * sin(takt));
        vec3 p = position * (0.92 + zufall.y * 0.2);
        p.y += abs(sin(takt * 0.5)) * 0.16 * laune;
        p.x += sin(takt * 0.25) * 0.06;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 v;
      varying vec4 z;
      varying float arme;
      float strecke(vec2 p, vec2 a, vec2 b) {
        vec2 q = b - a;
        return length(p - a - q * clamp(dot(p - a, q) / dot(q, q), 0.0, 1.0));
      }
      void main() {
        vec2 p = vec2(abs(v.x), v.y);
        float kopf = length((v - vec2(0.0, 1.13)) * vec2(1.1, 0.95)) - 0.135,
          rumpf = strecke(p, vec2(0.0, 0.2), vec2(0.11, 0.8)) - 0.15,
          w = mix(-1.1, 1.25, arme * (v.x > 0.0 ? 1.0 : 0.6 + 0.4 * z.y));
        vec2 schulter = vec2(0.2, 0.86),
          ellbogen = schulter + vec2(cos(w), sin(w)) * 0.26,
          hand = ellbogen + vec2(cos(w + 0.5), sin(w + 0.5)) * 0.27;
        float arm = min(strecke(p, schulter, ellbogen) - 0.055, strecke(p, ellbogen, hand) - 0.045),
          d = min(min(kopf, rumpf), arm),
          kante = fwidth(d) + 0.004,
          deckung = smoothstep(kante, -kante, d);
        if (deckung < 0.02) discard;
        // Weiter hinten liegt mehr Dunst davor, von oben streift das Flutlicht Köpfe und Schultern
        vec3 farbe = mix(vec3(0.002, 0.003, 0.005), vec3(0.03, 0.04, 0.062), z.w);
        float vonOben = max(0.0, dFdy(d) / max(length(vec2(dFdx(d), dFdy(d))), 0.0001));
        farbe += vec3(0.16, 0.2, 0.3) * smoothstep(-0.05, 0.0, d) * vonOben * smoothstep(0.6, 1.2, v.y);
        gl_FragColor = vec4(farbe, deckung);
      }
    `,
  });
  const mensch = new T.PlaneGeometry(1.5, 1.7).translate(0, 0.8, 0);
  function zuschauer(seite) {
    const { anzahl, plaetze, tiefe } = RAENGE;
    const form = mensch.clone();
    const reihen = new T.InstancedMesh(form, publikum, anzahl * plaetze);
    const zufall = new Float32Array(anzahl * plaetze * 4);
    const lage = new T.Matrix4();
    // Von hinten nach vorn, damit die vorderen Reihen die hinteren verdecken
    for (let n = 0; n < anzahl * plaetze; n++) {
      const reihe = anzahl - 1 - Math.floor(n / plaetze);
      const { y, z } = rang(reihe);
      const breite = 2 * (ABSTAND - z) * Math.tan(PI / SEITEN);
      const x = (((n % plaetze) + 0.5) / plaetze - 0.5) * breite;
      const eigen = [1, 2, 3].map((k) => mod(Math.sin((n + seite * 91) * 12.9898 * k) * 43758.5, 1));
      reihen.setMatrixAt(
        n,
        lage.makeTranslation(x + (eigen[0] - 0.5) * 0.4, y - 0.15, z + (eigen[1] - 0.5) * tiefe * 0.4),
      );
      zufall.set([...eigen, reihe / (anzahl - 1)], n * 4);
    }
    form.setAttribute('zufall', new T.InstancedBufferAttribute(zufall, 4));
    reihen.frustumCulled = false;
    reihen.renderOrder = 1;
    return reihen;
  }

  /* ---------- Dunst hinter den Rängen und Flutlicht ---------- */
  const leuchten = (fragment) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 v; void main() { ${fragment} }`,
    });
  const DUNST = leuchten(
    'gl_FragColor = vec4(vec3(0.16, 0.24, 0.42) * pow(1.0 - v.y, 1.6) * smoothstep(0.0, 0.05, v.y), 1.0);',
  );
  const STRAHL = leuchten(
    'gl_FragColor = vec4(vec3(0.5, 0.65, 1.0) * 0.16 * pow(v.y, 1.5) * pow(sin(v.x * 3.1416), 2.0), 1.0);',
  );
  const hinten = rang(RAENGE.anzahl).z;
  const dunstForm = new T.PlaneGeometry(2 * (ABSTAND - hinten) * Math.tan(PI / SEITEN), 9).translate(0, 3.6, hinten);
  const mast = buendel([
    [box(0, 3.6, hinten + 0.3, 0.2, 7.2, 0.2), NR.panzer],
    [box(0, 7.2, hinten + 0.4, 2.5, 1.1, 0.2), NR.panzer],
  ]);
  const lampen = buendel(
    Array.from({ length: 8 }, (_, i) => [
      new T.SphereGeometry(0.2, 12, 8)
        .scale(1, 1, 0.5)
        .translate((i % 4) * 0.58 - 0.87, i < 4 ? 6.95 : 7.45, hinten + 0.52),
      NR.weiss,
    ]),
  );
  const LAMPENLICHT = new T.MeshBasicMaterial({ color: new T.Color(5, 5.6, 7) });
  // Der Lichtkegel als flaches Dreieck vom Mast zur Matte
  const kegel = new T.PlaneGeometry(1, 1, 8, 8);
  {
    const p = kegel.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const oben = p.getY(i) + 0.5;
      p.setXYZ(i, p.getX(i) * (6 - oben * 3.6), oben * 7.2, (hinten + 0.5) * oben - ABSTAND * (1 - oben) * 0.4);
    }
  }

  /* ---------- Die acht Seiten ---------- */
  const sperren = Array.from({ length: SEITEN }, (_, i) => {
    const winkel = (i * 2 * PI) / SEITEN;
    const seite = new T.Group();
    seite.rotation.y = winkel;
    seite.position.set(-Math.sin(winkel) * ABSTAND, 0, -Math.cos(winkel) * ABSTAND);
    const zaun = new T.Mesh(zaunForm, draht);
    zaun.renderOrder = 2;
    seite.add(
      new T.Mesh(gestell, STOFF),
      new T.Mesh(tribuene, STOFF),
      new T.Mesh(dunstForm, DUNST),
      zaun,
      zuschauer(i),
    );
    if (i % 2) seite.add(new T.Mesh(mast, STOFF), new T.Mesh(lampen, LAMPENLICHT), new T.Mesh(kegel, STRAHL));
    gruppe.add(seite);
    return { stelle: seite.position, zeige: (an) => (seite.visible = an) };
  });

  return {
    gruppe,
    sperren,
    /* Etwas Tolles ist passiert: Alle reißen die Arme hoch */
    juble() {
      if (!calm) jubel.value = 1;
    },
    lauf(dt) {
      jubel.value *= Math.exp(-0.7 * dt);
    },
  };
})();
