/* ========== HIMMEL ==========
   Nachthimmel mit Mond und Taghimmel mit Sonne. Sie werden gemalt und dann nur noch angezeigt, außerdem
   spiegeln sie sich in allem. */
const GESTIRN = new T.Vector3(-0.4, 0.29, -1).normalize(); // Richtung von Mond und Sonne, auch für den Flug beim Steinschlag

/* Wolkiges Rauschen und die Blickrichtung zu einem Bildpunkt */
const HIMMELSHILFEN = /* glsl */ `
    varying vec2 v;
    uniform vec3 mond;
    vec3 blickrichtung() {
      float laenge = (v.x - 0.5) * 6.28318,
        breite = (v.y - 0.5) * 3.14159;
      return vec3(cos(breite) * cos(laenge), sin(breite), cos(breite) * sin(laenge));
    }
    float zufall(vec3 p) {
      p = fract(p * 0.3183 + 0.1);
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float verlauf(vec3 x) {
      vec3 i = floor(x),
        f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(
          mix(zufall(i), zufall(i + vec3(1, 0, 0)), f.x),
          mix(zufall(i + vec3(0, 1, 0)), zufall(i + vec3(1, 1, 0)), f.x),
          f.y
        ),
        mix(
          mix(zufall(i + vec3(0, 0, 1)), zufall(i + vec3(1, 0, 1)), f.x),
          mix(zufall(i + vec3(0, 1, 1)), zufall(i + vec3(1, 1, 1)), f.x),
          f.y
        ),
        f.z
      );
    }
    float wolken(vec3 p) {
      float s = 0.0,
        a = 0.5;
      for (int i = 0; i < 7; i++) {
        s += a * verlauf(p);
        p = p * 2.03 + 7.1;
        a *= 0.5;
      }
      return s;
    }
`;

const NACHT = /* glsl */ `
    void main() {
      vec3 d = blickrichtung();
      float laenge = (v.x - 0.5) * 6.28318;
      // Verlauf vom Horizont nach oben, Schein um den Mond
      float hoch = max(d.y, 0.0);
      vec3 c = mix(vec3(0.085, 0.06, 0.046), vec3(0.016, 0.03, 0.036), smoothstep(0.0, 0.36, hoch));
      c = mix(c, vec3(0.006, 0.009, 0.012), smoothstep(0.3, 0.95, hoch));
      float winkel = acos(clamp(dot(d, mond), -1.0, 1.0));
      c += vec3(0.55, 0.4, 0.22) * exp(-winkel * 4.2) * 0.6;
      // Mondscheibe mit Flecken
      vec3 rechts = normalize(cross(mond, vec3(0, 1, 0))),
        oben = cross(rechts, mond);
      vec3 aufMond = vec3(dot(d, rechts), dot(d, oben), 0.0) * 15.0;
      float scheibe = smoothstep(0.212, 0.206, winkel);
      vec3 mondFarbe =
        vec3(1.35, 1.12, 0.8) *
        (0.3 + 0.95 * smoothstep(0.25, 0.7, wolken(aufMond + 3.0))) *
        (1.0 - 0.35 * smoothstep(0.05, 0.21, winkel));
      // Wolken, am Mond angeleuchtet
      vec3 q = d / (abs(d.y) + 0.28) * 1.5;
      float wo = wolken(q + vec3(wolken(q * 1.7) * 1.6, 0.0, wolken(q * 1.3 + 9.0) * 1.4)),
        dichte = smoothstep(0.4, 0.72, wo);
      c = mix(c, mondFarbe, scheibe * (1.0 - dichte * 0.62));
      vec3 wolkenFarbe = mix(vec3(0.018, 0.022, 0.026), vec3(0.12, 0.085, 0.06), smoothstep(0.75, 0.42, wo));
      wolkenFarbe += vec3(0.95, 0.62, 0.32) * exp(-winkel * 3.4) * smoothstep(0.78, 0.45, wo) * 0.8;
      c = mix(c, wolkenFarbe, dichte * 0.86 * (1.0 - scheibe * 0.35));
      // Berge am Horizont
      float berg =
        0.035 +
        0.13 * wolken(vec3(cos(laenge), sin(laenge), 0.0) * 3.2 + 2.0) +
        0.05 * verlauf(vec3(cos(laenge), sin(laenge), 1.0) * 13.0);
      float davor = smoothstep(0.0, 0.004, berg - d.y);
      c = mix(c, mix(vec3(0.05, 0.04, 0.036), vec3(0.016, 0.02, 0.023), smoothstep(-0.05, 0.14, d.y)), davor);
      if (d.y < 0.0) c = mix(c, vec3(0.03, 0.022, 0.018), smoothstep(0.0, -0.25, d.y));
      gl_FragColor = vec4(c, 1.0);
    }
`;

const TAG = /* glsl */ `
    void main() {
      vec3 d = blickrichtung();
      float laenge = (v.x - 0.5) * 6.28318,
        hoch = max(d.y, 0.0);
      vec3 dunst = vec3(0.72, 0.82, 0.88);
      vec3 c = mix(dunst, vec3(0.2, 0.46, 0.86), smoothstep(0.0, 0.42, hoch));
      c = mix(c, vec3(0.07, 0.24, 0.62), smoothstep(0.35, 1.0, hoch));
      // Sonne mit warmem Schein
      float winkel = acos(clamp(dot(d, mond), -1.0, 1.0));
      c += vec3(1.0, 0.72, 0.4) * (exp(-winkel * 5.0) * 0.55 + exp(-winkel * 22.0) * 0.8);
      c = mix(c, vec3(7.0, 6.0, 4.4), smoothstep(0.075, 0.066, winkel));
      // Leichte weiße Wolken
      vec3 q = d / (abs(d.y) + 0.22) * 1.1;
      float wo = wolken(q + vec3(wolken(q * 1.5) * 1.3, 0.0, 4.0)),
        dichte = smoothstep(0.5, 0.78, wo) * smoothstep(0.02, 0.16, d.y);
      c = mix(c, mix(vec3(0.78, 0.83, 0.9), vec3(1.25, 1.2, 1.12), smoothstep(0.5, 0.85, wo)), dichte * 0.8);
      // Berg mit Schneekappe rechts im Hintergrund
      vec2 nachVorn = normalize(vec2(0.3, -1.0)),
        waagerecht = normalize(d.xz);
      float seite = atan(nachVorn.x * waagerecht.y - nachVorn.y * waagerecht.x, dot(nachVorn, waagerecht)),
        rauh = wolken(vec3(seite * 9.0, d.y * 9.0, 3.0)) - 0.5,
        gipfel = min(0.42 * exp(-abs(seite) * 2.7), 0.29 + 0.012 * sin(seite * 90.0)) + rauh * 0.02;
      vec3 hang = mix(vec3(0.2, 0.3, 0.46), vec3(1.0, 1.02, 1.08), smoothstep(-0.012, 0.012, d.y - 0.2 + rauh * 0.13));
      hang *= 0.86 + 0.22 * smoothstep(0.05, -0.05, seite + rauh * 0.2);
      c = mix(c, mix(dunst, hang, smoothstep(0.02, 0.2, d.y)), smoothstep(0.0, 0.004, gipfel - d.y));
      // Zwei grüne Hügelketten
      vec3 rund = vec3(cos(laenge), sin(laenge), 0.0);
      float fern = 0.03 + 0.1 * wolken(rund * 2.6 + 5.0),
        nah = 0.005 + 0.09 * wolken(rund * 4.0 + 9.0);
      c = mix(c, vec3(0.3, 0.45, 0.42), smoothstep(0.0, 0.004, fern - d.y));
      c = mix(c, vec3(0.13, 0.26, 0.1) * (0.7 + verlauf(rund * 60.0 + d.y * 90.0) * 0.6), smoothstep(0.0, 0.004, nah - d.y));
      if (d.y < 0.0) c = mix(c, vec3(0.3, 0.3, 0.2), smoothstep(0.0, -0.2, d.y));
      gl_FragColor = vec4(c, 1.0);
    }
`;

/* Nur der gerade sichtbare Himmel liegt als großes Bild auf der Grafikkarte, beim Wechsel wird er neu gemalt.
   Fertig bereit liegen nur die Spiegelungen. breite = Bildpunkte, aus denen die Spiegelung entsteht */
const himmelsmaler = (fragmentShader) =>
  new T.ShaderMaterial({
    uniforms: { mond: { value: GESTIRN } },
    vertexShader: VOLLBILD,
    fragmentShader: HIMMELSHILFEN + fragmentShader,
  });
const HIMMELSBILDER = {
  nacht: { material: himmelsmaler(NACHT), breite: 2048, spiegelung: null },
  tag: { material: himmelsmaler(TAG), breite: 1024, spiegelung: null },
};
function himmelsflaeche(breite) {
  const flaeche = new T.WebGLRenderTarget(breite, breite / 2, {
    type: T.HalfFloatType,
    depthBuffer: false,
    wrapS: T.RepeatWrapping,
  });
  flaeche.texture.mapping = T.EquirectangularReflectionMapping;
  return flaeche;
}
const himmel = himmelsflaeche(2048);
let himmelJetzt = '';

function spiegelungenMalen() {
  const generator = new T.PMREMGenerator(R);
  for (const bild of Object.values(HIMMELSBILDER)) {
    const vorlage = himmelsflaeche(bild.breite);
    pass(bild.material, vorlage);
    bild.spiegelung = generator.fromEquirectangular(vorlage.texture).texture;
    vorlage.dispose();
  }
  generator.dispose();
}

function setzeHimmel(name) {
  if (name === himmelJetzt) return;
  himmelJetzt = name;
  pass(HIMMELSBILDER[name].material, himmel);
  scene.environment = HIMMELSBILDER[name].spiegelung;
}
spiegelungenMalen();
setzeHimmel('nacht');

/* iOS wirft die Grafik nach einem App-Wechsel manchmal weg. three.js richtet sich dann zuerst selbst neu ein */
canvas.addEventListener('webglcontextrestored', () => {
  const vorher = himmelJetzt;
  spiegelungenMalen();
  himmelJetzt = '';
  setzeHimmel(vorher);
  hud3.umgebung();
});

/* Die Himmelskugel um die Kamera herum */
const kuppel = new T.Mesh(
  new T.SphereGeometry(200, 40, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { bild: { value: himmel.texture }, blitz: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 d;
      void main() {
        d = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 d;
      uniform sampler2D bild;
      uniform float blitz;
      void main() {
        vec3 n = normalize(d);
        vec2 u = vec2(atan(n.z, n.x) / 6.28318 + 0.5, asin(n.y) / 3.14159 + 0.5);
        vec3 c = textureLod(bild, u, 0.0).rgb;
        gl_FragColor = vec4(c * (1.0 + blitz * 2.5), 1.0);
      }
    `,
  }),
);
kuppel.renderOrder = -1;
kuppel.frustumCulled = false;
scene.add(kuppel);
