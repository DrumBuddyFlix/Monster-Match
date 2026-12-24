/* ========== MATERIAL ==========
   Ein einziges Material für alles, damit die Grafikkarte nie umschalten muss: Jeder Punkt eines Modells kennt die Nummer
   seines Stoffs (stoffe.js) und wird mit dessen Muster (muster.js) bemalt. */
const T = THREE;

/* Werte, die alle Materialien gemeinsam benutzen */
const UHR = { value: 0 };
const KRATER = { value: new T.Vector4(0, 0, 0, 0) }; // x, y = Mitte am Boden, z = wie stark er glüht, w = wie weit er offen ist

/* ---------- Rauschen: ein nahtlos kachelbares Bild, aus dem alle Muster ihre Unregelmäßigkeit holen ----------
   r, g = Steigung nach rechts und oben, b = feine Körnung, a = weiche Flecken */
const RAUSCH = (() => {
  const GROESSE = 256;
  const zufall = Array.from({ length: 4096 }, () => Math.random());
  const umlauf = (i, n) => ((i % n) + n) % n;
  const punkt = (x, y, felder, lage) => zufall[(umlauf(x, felder) * 57 + umlauf(y, felder) * 131 + lage * 977) & 4095];
  const sanft = (t) => t * t * (3 - 2 * t);

  /* Zufallswerte auf einem Gitter mit so vielen Feldern, dazwischen weich verlaufend */
  const verlauf = (x, y, felder, lage) => {
    const gx = (x * felder) / GROESSE;
    const gy = (y * felder) / GROESSE;
    const i = Math.floor(gx);
    const j = Math.floor(gy);
    const u = sanft(gx - i);
    const v = sanft(gy - j);
    const unten = punkt(i, j, felder, lage) * (1 - u) + punkt(i + 1, j, felder, lage) * u;
    const oben = punkt(i, j + 1, felder, lage) * (1 - u) + punkt(i + 1, j + 1, felder, lage) * u;
    return unten * (1 - v) + oben * v;
  };

  /* Sechs Lagen übereinander, jede doppelt so fein und etwas schwächer */
  const koernung = new Float32Array(GROESSE * GROESSE);
  const flecken = new Float32Array(GROESSE * GROESSE);
  for (let y = 0; y < GROESSE; y++)
    for (let x = 0; x < GROESSE; x++) {
      let summe = 0;
      let staerke = 0.5;
      for (let lage = 0; lage < 6; lage++) {
        const wert = verlauf(x, y, 4 << lage, lage);
        summe += staerke * wert;
        if (lage < 2) flecken[y * GROESSE + x] += wert * 0.5;
        staerke *= 0.55;
      }
      koernung[y * GROESSE + x] = summe / 1.08;
    }

  const bild = new Uint8Array(GROESSE * GROESSE * 4);
  const hoehe = (x, y) => koernung[umlauf(y, GROESSE) * GROESSE + umlauf(x, GROESSE)];
  const steigung = (a, b) => Math.max(0, Math.min(255, 128 + (a - b) * 900));
  for (let y = 0; y < GROESSE; y++)
    for (let x = 0; x < GROESSE; x++) {
      const i = y * GROESSE + x;
      bild[i * 4] = steigung(hoehe(x - 1, y), hoehe(x + 1, y));
      bild[i * 4 + 1] = steigung(hoehe(x, y - 1), hoehe(x, y + 1));
      bild[i * 4 + 2] = koernung[i] * 255;
      bild[i * 4 + 3] = flecken[i] * 255;
    }
  const textur = new T.DataTexture(bild, GROESSE, GROESSE);
  textur.wrapS = textur.wrapT = T.RepeatWrapping;
  textur.magFilter = T.LinearFilter;
  textur.minFilter = T.LinearMipmapLinearFilter;
  textur.generateMipmaps = true;
  textur.anisotropy = 8;
  textur.needsUpdate = true;
  return textur;
})();

/* ---------- Bausteine für die Grafikkarte ---------- */
/* Die Stoffliste als feste Tabelle: STOFF_FARBE = Farbe und rau, STOFF_FORM = metall, relief, skala */
const TABELLE = (() => {
  const farbe = new T.Color();
  const zahlen = (...werte) => werte.map((w) => w.toFixed(4)).join();
  const farben = STOFFLISTE.map(([, hex, rau]) => {
    farbe.setHex(hex);
    return `vec4(${zahlen(farbe.r, farbe.g, farbe.b, rau)})`;
  });
  const formen = STOFFLISTE.map(([, , , metall, relief, skala]) => `vec3(${zahlen(metall, relief, skala)})`);
  const n = STOFFLISTE.length;
  return `const vec4 STOFF_FARBE[${n}] = vec4[${n}](${farben.join()});
const vec3 STOFF_FORM[${n}] = vec3[${n}](${formen.join()});`;
})();

/* Was die Ecken eines Modells an seine Flächen weitergeben */
const WEITERGABE = /* glsl */ `
  varying vec3 ort, ruheNormale;
  varying vec2 stoffUndSchatten;
  varying mat3 drehung;
  flat varying vec4 stoffFarbe;
  flat varying vec3 stoffForm;
`;

const ECKEN_KOPF = `${WEITERGABE}
attribute vec4 aM; // x = Nummer des Stoffs, y = vorberechneter Schatten
${TABELLE}`;

const ECKEN = /* glsl */ `
  ort = position;
  ruheNormale = normal;
  stoffUndSchatten = vec2(aM.x, aM.y / 255.0);
  stoffFarbe = STOFF_FARBE[int(aM.x + 0.5)];
  stoffForm = STOFF_FORM[int(aM.x + 0.5)];
  drehung = normalMatrix;
  #ifdef USE_SKINNING
  drehung = normalMatrix * mat3(skinMatrix);
  #endif
  #ifdef USE_INSTANCING
  drehung = normalMatrix * mat3(instanceMatrix);
  ort += instanceMatrix[3].xyz;
  #endif
`;

const FLAECHE_KOPF = `${WEITERGABE}
uniform sampler2D rauschen;
uniform float zeit, naesse;
uniform vec4 krater, glut;
${STOFFLISTE.map(([name], nr) => `#define NR_${name.toUpperCase()} ${nr}`).join('\n')}
// Am Rand eines Körpers 1, zur Mitte hin 0. Je höher schaerfe, desto schmaler
#define streiflicht(schaerfe) pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), schaerfe)
// 1 zwischen a und b, mit glatten Kanten
float streifen(float a, float b, float x) {
  float w = fwidth(x) + 0.0001;
  return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x);
}
// 1, wo der Abstand negativ ist, mit glatter Kante
float innen(float abstand) {
  float w = fwidth(abstand) + 0.0001;
  return 1.0 - smoothstep(-w, w, abstand);
}
float zufall(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}`;

/* Rauschen aus drei Richtungen auflegen, damit es nirgends verzerrt */
const GRUNDLAGE = /* glsl */ `
  int stoff = int(stoffUndSchatten.x + 0.5);
  vec3 anteil = pow(abs(normalize(ruheNormale)), vec3(5.0));
  anteil /= anteil.x + anteil.y + anteil.z;
  vec4 seite = texture2D(rauschen, ort.zy * stoffForm.z * 0.5),
    oben = texture2D(rauschen, ort.xz * stoffForm.z * 0.5),
    vorn = texture2D(rauschen, ort.xy * stoffForm.z * 0.5);
  vec4 rausch = seite * anteil.x + oben * anteil.y + vorn * anteil.z;
  vec4 grob = texture2D(rauschen, ort.xz * 0.21 + ort.y * 0.17);
  vec3 neigung =
    vec3(0.0, seite.g - 0.5, seite.r - 0.5) * anteil.x +
    vec3(oben.r - 0.5, 0.0, oben.g - 0.5) * anteil.y +
    vec3(vorn.r - 0.5, vorn.g - 0.5, 0.0) * anteil.z;
  vec3 farbe = stoffFarbe.rgb,
    leucht = vec3(0.0);
  float rau = stoffFarbe.a,
    metall = stoffForm.x,
    relief = stoffForm.y,
    korn = rausch.b,
    deckkraft = 1.0;
`;

/* Aus allen Mustern eine Kette: Ist es dieser Stoff, dann dieses Muster, sonst weiter */
const BEMALUNG =
  Object.entries(MUSTER)
    .map(([namen, muster]) => {
      const passt = namen.split(' ').map((name) => `stoff == NR_${name.toUpperCase()}`);
      return `if (${passt.join(' || ')}) {${muster}} else `;
    })
    .join('') + `{${SCHLICHT}}`;

/* Der eingebackene Schatten in Falten und Ecken, dazu etwas durchscheinendes Rot auf Haut */
const SCHATTEN = /* glsl */ `
  float schatten = stoffUndSchatten.y;
  reflectedLight.indirectDiffuse *= schatten;
  reflectedLight.indirectSpecular *= schatten * schatten;
  reflectedLight.directDiffuse *= mix(0.45, 1.0, schatten);
  reflectedLight.directSpecular *= schatten;
  if (stoff == NR_HAUT || stoff == NR_HAUT2)
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.5, 0.12, 0.05) * 0.1 * schatten;
`;

/* Diese Stellen im Standardmaterial von three.js werden ersetzt */
const ECKEN_ERSATZ = {
  '#include <common>': `#include <common>\n${ECKEN_KOPF}`,
  '#include <skinnormal_vertex>': `#include <skinnormal_vertex>\n${ECKEN}`,
};
const FLAECHE_ERSATZ = {
  '#include <common>': `#include <common>\n${FLAECHE_KOPF}`,
  '#include <map_fragment>': `${GRUNDLAGE}
${BEMALUNG}
if (naesse > 0.0) {${NASS}}
diffuseColor = vec4(farbe, deckkraft);`,
  '#include <roughnessmap_fragment>': 'float roughnessFactor = clamp(rau, 0.03, 1.0);',
  '#include <metalnessmap_fragment>': 'float metalnessFactor = metall;',
  '#include <normal_fragment_maps>': 'normal = normalize(normal + drehung * (neigung * relief) * faceDirection);',
  '#include <emissivemap_fragment>': `totalEmissiveRadiance = leucht + glut.rgb * glut.a
    * (0.09 + 1.35 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.6));`,
  '#include <aomap_fragment>': SCHATTEN,
};
const ersetze = (text, ersatz) =>
  Object.entries(ersatz).reduce((t, [stelle, neu]) => t.replace(stelle, () => neu), text);

/* Neues Material. Eigene Materialien braucht nur, was einzeln nass werden (nass) oder aufglühen (glut) kann */
function stoff(optionen = {}) {
  const material = new T.MeshStandardMaterial({ envMapIntensity: 0.9, ...optionen });
  material.nass = { value: 0 };
  material.glut = { value: new T.Vector4() }; // Farbe und Stärke
  material.onBeforeCompile = (programm) => {
    Object.assign(programm.uniforms, {
      rauschen: { value: RAUSCH },
      zeit: UHR,
      krater: KRATER,
      glut: material.glut,
      naesse: material.nass,
    });
    programm.vertexShader = ersetze(programm.vertexShader, ECKEN_ERSATZ);
    programm.fragmentShader = ersetze(programm.fragmentShader, FLAECHE_ERSATZ);
  };
  return material;
}
const STOFF = stoff();
const WASSER = stoff({ transparent: true, envMapIntensity: 1.5 });
/* Schreibt nur die Tiefe: Danach scheint beim Wasser nur die vorderste Schicht durch */
const TIEFE = new T.MeshBasicMaterial({
  colorWrite: false,
  transparent: true,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 2,
});

/* ---------- Formen vorbereiten ---------- */
/* Einer Form einen Stoff geben, schatten = 0 bis 255 */
function mitStoff(form, nr, schatten = 255) {
  const anzahl = form.attributes.position.count;
  const werte = new Uint8Array(anzahl * 4);
  for (let i = 0; i < anzahl; i++) {
    werte[i * 4] = nr;
    werte[i * 4 + 1] = schatten;
  }
  form.setAttribute('aM', new T.BufferAttribute(werte, 4));
  return form;
}

/* Zwei Grundformen, aus denen viele Kulissen bestehen */
const box = (x, y, z, breite, hoehe, tiefe) => new T.BoxGeometry(breite, hoehe, tiefe).translate(x, y, z);
const gedreht = (umriss, seiten) =>
  new T.LatheGeometry(
    umriss.map((p) => new T.Vector2(...p)),
    seiten,
  );

/* Mehrere [Form, Stoff] zu einer einzigen Form zusammenfassen: Das spart der Grafikkarte viele Einzelaufträge */
function buendel(teile) {
  const formen = teile.map(([form, nr]) => mitStoff(form.index ? form.toNonIndexed() : form, nr));
  const anzahl = formen.reduce((summe, form) => summe + form.attributes.position.count, 0);
  const ganz = new T.BufferGeometry();
  for (const [name, breite, Art] of [
    ['position', 3, Float32Array],
    ['normal', 3, Float32Array],
    ['aM', 4, Uint8Array],
  ]) {
    const werte = new Art(anzahl * breite);
    let ab = 0;
    for (const form of formen) {
      werte.set(form.attributes[name].array, ab);
      ab += form.attributes[name].array.length;
    }
    ganz.setAttribute(name, new T.BufferAttribute(werte, breite));
  }
  return ganz;
}
