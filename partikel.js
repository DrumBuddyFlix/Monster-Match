/* ========== PARTIKEL ==========
   Rauch und Funken (puff), Felsbrocken (brocken) und die Druckwelle (welle). Alles aus festem Vorrat, damit nichts ruckelt. */

/* ---------- Rauch, Funken, Gestank ---------- */
const VORRAT = 360;
const teilchen = Array.from({ length: VORRAT }, () => ({ l: 0, p: new T.Vector3(), v: new T.Vector3() }));

const wolkenNetz = (() => {
  const form = new T.InstancedBufferGeometry();
  const quadrat = new T.PlaneGeometry(1, 1);
  form.index = quadrat.index;
  form.attributes.position = quadrat.attributes.position;
  form.attributes.uv = quadrat.attributes.uv;
  for (const [name, breite] of [
    ['ortGroesse', 4],
    ['farbeDeckung', 4],
    ['drehungLeuchten', 2],
  ]) {
    const werte = new T.InstancedBufferAttribute(new Float32Array(VORRAT * breite), breite);
    werte.setUsage(T.DynamicDrawUsage);
    form.setAttribute(name, werte);
  }
  const netz = new T.Mesh(
    form,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      uniforms: { rauschen: { value: RAUSCH } },
      vertexShader: /* glsl */ `
        attribute vec4 ortGroesse, farbeDeckung;
        attribute vec2 drehungLeuchten;
        varying vec4 farbe;
        varying vec2 v;
        varying vec2 e;
        void main() {
          v = uv;
          farbe = farbeDeckung;
          e = drehungLeuchten;
          float s = sin(e.x),
            c = cos(e.x);
          vec4 q = modelViewMatrix * vec4(ortGroesse.xyz, 1.0);
          q.xy += mat2(c, s, -s, c) * position.xy * ortGroesse.w;
          gl_Position = projectionMatrix * q;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec4 farbe;
        varying vec2 v;
        varying vec2 e;
        uniform sampler2D rauschen;
        void main() {
          float d = length(v - 0.5) * 2.0;
          float r = texture2D(rauschen, v * 0.45 + e.x * 0.1).b;
          float a = smoothstep(1.0, 0.0, d + (1.0 - e.y) * (r - 0.5) * 1.5) * farbe.a;
          a *= mix(0.55 + r * 0.8, 1.0, e.y);
          gl_FragColor = vec4(farbe.rgb * a, a * (1.0 - e.y));
        }
      `,
    }),
  );
  netz.frustumCulled = false;
  netz.renderOrder = 5;
  scene.add(netz);
  return netz;
})();

let naechstesTeilchen = 0;
/* Ein Teilchen losschicken. Kurze Namen, weil es an sehr vielen Stellen gebraucht wird:
   p = Ort, vx vy vz = Geschwindigkeit, l = Lebensdauer in Sekunden, s = Größe, w = Wachstum bis zum Ende,
   c = Farbe, a = Deckkraft, g = Schwerkraft, d = Luftbremse, dr = Drehung, add = 1 leuchtet, 0 deckt ab */
function puff({ p, vx = 0, vy = 0, vz = 0, l = 1, s = 0.3, w = 0, c, a = 1, g = 0, d = 0, dr = 1, add = 0 }) {
  naechstesTeilchen = (naechstesTeilchen + 1) % VORRAT;
  const q = teilchen[naechstesTeilchen];
  q.p.copy(p);
  q.v.set(vx, vy, vz);
  const winkel = Math.random() * 6;
  Object.assign(q, { l, dauer: l, s, w, c, a, g, d, add, winkel, dreh: (Math.random() - 0.5) * dr });
}

function partikel(dt) {
  const { ortGroesse, farbeDeckung, drehungLeuchten } = wolkenNetz.geometry.attributes;
  let n = 0;
  for (const q of teilchen) {
    if (q.l <= 0) continue;
    q.l -= dt;
    if (q.l <= 0) continue;
    q.v.y -= q.g * dt;
    q.v.multiplyScalar(Math.exp(-q.d * dt));
    q.p.addScaledVector(q.v, dt);
    q.winkel += q.dreh * dt;
    if (q.p.y < 0.03 && q.g) {
      q.p.y = 0.03;
      q.v.y *= -0.35;
    }
    const alter = 1 - q.l / q.dauer; // 0 = neu, 1 = am Ende
    const deckung = Math.min(1, alter * 8) * (1 - alter) * q.a;
    ortGroesse.setXYZW(n, q.p.x, q.p.y, q.p.z, q.s + q.w * alter);
    farbeDeckung.setXYZW(n, q.c[0], q.c[1], q.c[2], Math.min(1, deckung * 1.4));
    drehungLeuchten.setXY(n, q.winkel, q.add);
    n++;
  }
  wolkenNetz.geometry.instanceCount = n;
  wolkenNetz.visible = n > 0;
  for (const werte of [ortGroesse, farbeDeckung, drehungLeuchten]) werte.needsUpdate = true;
}

/* ---------- Felsbrocken ---------- */
const steine = Array.from({ length: 46 }, () => ({
  p: new T.Vector3(0, -9, 0),
  v: new T.Vector3(),
  drehung: new T.Vector3(),
  drall: new T.Vector3(),
  groesse: 0,
  rest: 0, // Sekunden, die er noch zu sehen ist
}));
const steinNetz = new T.InstancedMesh(mitStoff(new T.IcosahedronGeometry(1, 0), NR.fels), STOFF, steine.length);
steinNetz.castShadow = true;
steinNetz.frustumCulled = false;
steinNetz.visible = false;
scene.add(steinNetz);

let naechsterStein = 0;
/* Brocken aus dem Boden schleudern: p = Ort, kraft = Wucht, groesse = Größe */
function brocken(p, anzahl, kraft, groesse) {
  for (let i = 0; i < anzahl; i++) {
    naechsterStein = (naechsterStein + 1) % steine.length;
    const stein = steine[naechsterStein];
    const winkel = Math.random() * KREIS;
    const q = Math.random();
    const weite = kraft * (0.3 + q * 0.7);
    stein.p.set(p.x + Math.cos(winkel) * q * 0.7, 0.1, p.z + Math.sin(winkel) * q * 0.7);
    stein.v.set(Math.cos(winkel) * weite, kraft * (0.6 + Math.random()), Math.sin(winkel) * weite);
    stein.drall.set(Math.random() * 9, Math.random() * 9, 0);
    stein.groesse = groesse * (0.35 + Math.random());
    stein.rest = 1.6 + Math.random();
  }
  steinNetz.visible = true;
}

const steinLage = new T.Object3D();
function brockenLauf(dt) {
  if (!steinNetz.visible) return;
  steinNetz.visible = steine.some((stein) => stein.rest > 0);
  steine.forEach((stein, i) => {
    if (stein.rest > 0) bewegeStein(stein, dt);
    steinLage.position.copy(stein.p);
    steinLage.rotation.set(stein.drehung.x, stein.drehung.y, stein.drehung.z);
    steinLage.scale.setScalar(stein.rest > 0 ? stein.groesse * Math.min(1, stein.rest * 3) : 0);
    steinLage.updateMatrix();
    steinNetz.setMatrixAt(i, steinLage.matrix);
  });
  steinNetz.instanceMatrix.needsUpdate = true;
}
function bewegeStein(stein, dt) {
  stein.rest -= dt;
  stein.v.y -= 15 * dt;
  stein.p.addScaledVector(stein.v, dt);
  const boden = stein.groesse * 0.5;
  if (stein.p.y < boden) {
    stein.p.y = boden;
    stein.v.y *= -0.3;
    stein.v.x *= 0.7;
    stein.v.z *= 0.7;
    stein.drall.multiplyScalar(0.6);
  }
  stein.drehung.addScaledVector(stein.drall, dt);
}

/* ---------- Druckwelle am Boden, gesteuert in wirkung.js ---------- */
const welle = new T.Mesh(
  new T.RingGeometry(0.55, 1, 64).rotateX(-Math.PI / 2),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { a: { value: 0 } },
    vertexShader: /* glsl */ `
      varying float r;
      void main() {
        r = length(position.xz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float r;
      uniform float a;
      void main() {
        float f = smoothstep(0.55, 0.95, r) * smoothstep(1.0, 0.96, r);
        gl_FragColor = vec4(vec3(1.3, 0.5, 0.16) * f * a, 1.0);
      }
    `,
  }),
);
welle.visible = false;
welle.position.y = 0.05;
scene.add(welle);
