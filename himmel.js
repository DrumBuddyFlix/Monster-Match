/* ========== HIMMEL ==========
   Nachthimmel mit Mond und Wolken. Er wird einmal berechnet und dann nur noch angezeigt, außerdem spiegelt er sich in allem. */
const himmel = new T.WebGLRenderTarget(2048, 1024, {
  type: T.HalfFloatType,
  depthBuffer: false,
  wrapS: T.RepeatWrapping,
});
himmel.texture.mapping = T.EquirectangularReflectionMapping;

const MOND = new T.Vector3(-0.4, 0.29, -1).normalize(); // Richtung, auch für den Flug beim Steinschlag

const mHimmel = new T.ShaderMaterial({
  uniforms: { mond: { value: MOND } },
  vertexShader: VOLLBILD,
  fragmentShader: /* glsl */ `
    varying vec2 v;
    uniform vec3 mond;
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
    void main() {
      // Blickrichtung zu diesem Bildpunkt
      float laenge = (v.x - 0.5) * 6.28318,
        breite = (v.y - 0.5) * 3.14159;
      vec3 d = vec3(cos(breite) * cos(laenge), sin(breite), cos(breite) * sin(laenge));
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
  `,
});
function himmelMalen() {
  pass(mHimmel, himmel);
  const spiegelung = new T.PMREMGenerator(R);
  scene.environment = spiegelung.fromEquirectangular(himmel.texture).texture;
  spiegelung.dispose();
}
himmelMalen();

/* iOS wirft die Grafik nach einem App-Wechsel manchmal weg. three.js richtet sich dann zuerst selbst neu ein */
canvas.addEventListener('webglcontextrestored', () => {
  himmelMalen();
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
