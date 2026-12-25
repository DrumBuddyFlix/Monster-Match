/* ========== BILD ==========
   Vom gezeichneten Raum zum fertigen Bild: Leuchten, Filmfarben, dunkle Ecken, Nachschärfen.
   Dazu die Bildschärfe, die sich an das Gerät anpasst.

   Wichtig gegen Flackern: Ändert sich die Größe der Zeichenfläche, ist sie danach leer. Deshalb ändert nur bild() die
   Größe und malt im selben Moment neu. Alle anderen melden mit merkeGroesseVeraltet(), dass es nötig ist. */
let hudAn = false; // Lebensbalken mitzeichnen
let schaerfe = 1; // berechnete Bildpunkte je Bildpunkt der Seite
let glanz = true; // Leuchten um helle Stellen
let groesseVeraltet = true;
const merkeGroesseVeraltet = () => (groesseVeraltet = true);

/* Die wirklich sichtbare Fläche in Bildpunkten der Seite */
const flaeche = () => ({ breite: canvas.clientWidth, hoehe: canvas.clientHeight });

/* ---------- Zwischenbilder ---------- */
/* Ein Satz für ein Bild dieser Größe: raum = die Szene, nah und weit = zwei Stufen Leuchten, je zwei zum Hin- und Herrechnen */
function baueZwischenbilder(breite, hoehe, kantenglaettung) {
  const klein = (teiler) =>
    new T.WebGLRenderTarget(Math.max(8, Math.floor(breite / teiler)), Math.max(8, Math.floor(hoehe / teiler)), {
      type: T.HalfFloatType,
      depthBuffer: false,
    });
  return {
    raum: new T.WebGLRenderTarget(breite, hoehe, { type: T.HalfFloatType, samples: kantenglaettung }),
    nah: [klein(4), klein(4)],
    weit: [klein(12), klein(12)],
  };
}
const gibFrei = (bilder) => [bilder.raum, ...bilder.nah, ...bilder.weit].forEach((b) => b.dispose());

/* ---------- Rechenschritte ---------- */
/* Nur die hellen Stellen behalten */
const mHell = new T.ShaderMaterial({
  uniforms: { bild: { value: null } },
  vertexShader: VOLLBILD,
  fragmentShader: /* glsl */ `
    varying vec2 v;
    uniform sampler2D bild;
    void main() {
      vec3 c = min(texture2D(bild, v).rgb, vec3(8.0));
      float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(0.75, 1.7, l), 1.0);
    }
  `,
});
/* Weichzeichnen in eine Richtung */
const mWeich = new T.ShaderMaterial({
  uniforms: { bild: { value: null }, weite: { value: new T.Vector2() } },
  vertexShader: VOLLBILD,
  fragmentShader: /* glsl */ `
    varying vec2 v;
    uniform sampler2D bild;
    uniform vec2 weite;
    void main() {
      vec3 c = texture2D(bild, v).rgb * 0.227;
      c += (texture2D(bild, v + weite * 1.385).rgb + texture2D(bild, v - weite * 1.385).rgb) * 0.316;
      c += (texture2D(bild, v + weite * 3.23).rgb + texture2D(bild, v - weite * 3.23).rgb) * 0.0703;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});
/* Alles zusammensetzen */
const mEnde = new T.ShaderMaterial({
  depthTest: false,
  uniforms: {
    raum: { value: null },
    nah: { value: null },
    weit: { value: null },
    glanz: { value: 1 },
    blitz: { value: 0 },
    rotlicht: { value: 0 },
    zeit: UHR,
    hell: { value: 1.12 },
  },
  vertexShader: VOLLBILD,
  fragmentShader: /* glsl */ `
    varying vec2 v;
    uniform sampler2D raum, nah, weit;
    uniform float glanz, blitz, rotlicht, zeit, hell;
    // Sehr helle Werte zusammendrücken, damit beim Schärfen keine Säume entstehen
    vec3 gedrueckt(vec3 c) {
      return c / (1.0 + max(c.r, max(c.g, c.b)));
    }
    void main() {
      // Nachschärfen: Unterschied zu den vier Nachbarn verstärken
      vec2 p = 1.0 / vec2(textureSize(raum, 0));
      vec3 o = gedrueckt(texture2D(raum, v).rgb),
        n1 = gedrueckt(texture2D(raum, v + vec2(p.x, 0.0)).rgb),
        n2 = gedrueckt(texture2D(raum, v - vec2(p.x, 0.0)).rgb),
        n3 = gedrueckt(texture2D(raum, v + vec2(0.0, p.y)).rgb),
        n4 = gedrueckt(texture2D(raum, v - vec2(0.0, p.y)).rgb);
      vec3 dunkelster = min(o, min(min(n1, n2), min(n3, n4))),
        hellster = max(o, max(max(n1, n2), max(n3, n4)));
      o = clamp(o + (o - (n1 + n2 + n3 + n4) * 0.25) * 0.85, mix(dunkelster, o, 0.35), mix(hellster, o, 0.35));
      vec3 c = o / max(1.0 - max(o.r, max(o.g, o.b)), 0.02);
      // Leuchten, Belichtung, dunkle Ecken
      if (glanz > 0.5) c += texture2D(nah, v).rgb * 0.24 + texture2D(weit, v).rgb * 0.27;
      c *= hell * (1.0 + blitz * 3.0);
      float q = dot(v - 0.5, v - 0.5);
      c *= 1.0 - q * 1.15;
      // Filmkurve, dann etwas sattere Farben und kühle Schatten
      c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
      c = clamp(c, 0.0, 1.0);
      float l = dot(c, vec3(0.3, 0.59, 0.11));
      c = mix(vec3(l), c, 1.12);
      c = mix(c, c * vec3(0.93, 1.0, 1.03), 1.0 - l);
      // Blitzdings: alles in rotes Licht getaucht
      c = mix(c, vec3(0.12 + l * 1.1, l * l * 0.35, l * l * 0.3), rotlicht);
      // Für den Bildschirm umrechnen, dazu ganz feines Korn gegen Streifen in Verläufen
      c = mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c));
      c += (fract(sin(dot(v + fract(zeit), vec2(12.98, 78.23))) * 43758.5) - 0.5) * 0.01;
      gl_FragColor = vec4(c, 1.0);
    }
  `,
});

/* ---------- Zeichnen ---------- */
/* Die Szene mit der Kamera cam nach ziel malen, null = auf den Bildschirm */
function zeichne(bilder, ziel) {
  const { raum, nah, weit } = bilder;
  R.info.reset();
  kuppel.position.copy(cam.position);
  R.setRenderTarget(raum);
  R.render(scene, cam);
  if (hudAn) hud3.bild();
  if (glanz) {
    mHell.uniforms.bild.value = raum.texture;
    pass(mHell, nah[0]);
    weichzeichnen(nah[0], nah[1], 1, 0);
    weichzeichnen(nah[1], nah[0], 0, 1);
    weichzeichnen(nah[0], weit[0], 1, 0);
    weichzeichnen(weit[0], weit[1], 0, 1);
    weichzeichnen(weit[1], weit[0], 1.6, 0);
    weichzeichnen(weit[0], weit[1], 0, 1.6);
  }
  const u = mEnde.uniforms;
  u.raum.value = raum.texture;
  u.nah.value = nah[0].texture;
  u.weit.value = weit[1].texture;
  u.glanz.value = glanz ? 1 : 0;
  pass(mEnde, ziel);
}
function weichzeichnen(von, nach, x, y) {
  mWeich.uniforms.bild.value = von.texture;
  mWeich.uniforms.weite.value.set(x / von.width, y / von.height);
  pass(mWeich, nach);
}

let zwischenbilder = null;
function setzeGroesse(breite, hoehe) {
  groesseVeraltet = false;
  R.setPixelRatio(schaerfe);
  R.setSize(breite, hoehe, false);
  if (zwischenbilder) gibFrei(zwischenbilder);
  const punkteX = Math.round(breite * schaerfe);
  const punkteY = Math.round(hoehe * schaerfe);
  // Viele Bildpunkte brauchen weniger Kantenglättung, und das spart auf Tablets sehr viel Speicher
  zwischenbilder = baueZwischenbilder(punkteX, punkteY, punkteX * punkteY > 2e6 ? 2 : 4);
  cam.aspect = breite / hoehe;
  cam.updateProjectionMatrix();
  hud3.groesse(breite, hoehe);
}

function bild() {
  if (groesseVeraltet) {
    const { breite, hoehe } = flaeche();
    if (!breite || !hoehe) return; // Seite ist gerade nicht zu sehen
    setzeGroesse(breite, hoehe);
  }
  zeichne(zwischenbilder, null);
}

/* ---------- Kleine Bilder, ohne den Bildschirm anzufassen ---------- */
/* Die Szene quadratisch zeichnen, liefert die Bildpunkte zeilenweise von unten nach oben */
function zeichneKlein(kante) {
  const bilder = baueZwischenbilder(kante, kante, 4);
  const ziel = new T.WebGLRenderTarget(kante, kante, { depthBuffer: false });
  zeichne(bilder, ziel);
  const punkte = new Uint8Array(kante * kante * 4);
  R.readRenderTargetPixels(ziel, 0, 0, kante, kante, punkte);
  R.setRenderTarget(null);
  gibFrei(bilder);
  ziel.dispose();
  return punkte;
}
/* Bildpunkte als Adresse für <img> */
function alsBildadresse(punkte, kante) {
  const blatt = Object.assign(document.createElement('canvas'), { width: kante, height: kante });
  const stift = blatt.getContext('2d');
  const daten = stift.createImageData(kante, kante);
  const zeile = kante * 4;
  for (let y = 0; y < kante; y++) daten.data.set(punkte.subarray(y * zeile, (y + 1) * zeile), (kante - 1 - y) * zeile);
  stift.putImageData(daten, 0, 0);
  return blatt.toDataURL('image/jpeg', 0.86);
}

/* ---------- Bildschärfe an das Gerät anpassen ----------
   Startet so scharf, wie es sinnvoll ist, und misst dann die Zeit je Bild. Ist es zu langsam, wird erst die Auflösung kleiner,
   dann fällt der Glanz weg. Bringt das nichts (zum Beispiel Stromsparmodus mit festen 30 Bildern), geht es zurück auf scharf. */
const guete = (() => {
  const MESSUNGEN = 40; // so viele Bilder je Urteil, das mittlere zählt
  const FLUESSIG = 21.5; // Millisekunden je Bild
  const dpr = devicePixelRatio || 1;
  let schaerfste = 1;
  let groebste = 1;
  let gemessen = 0; // Fläche, für die das gilt
  let zeiten = [];
  let ruhe = 60; // Bilder, die nach einer Änderung nicht zählen
  let start = null; // Stand vor dem ersten Schritt nach unten
  let schritte = 0;
  let geraetetakt = 0; // Zeit je Bild, die das Gerät fest vorgibt
  let fluessigeRunden = 0;
  let vorher = null; // Stand vor einem Versuch nach oben
  let ausgereizt = false; // Versuch nach oben ist gescheitert, keine weiteren

  const messeNeu = (pause) => {
    zeiten = [];
    ruhe = pause;
  };
  const setze = (neueSchaerfe, neuerGlanz) => {
    schaerfe = neueSchaerfe;
    glanz = neuerGlanz;
    merkeGroesseVeraltet();
    messeNeu(12);
  };

  /* Flüssig: nach fünf guten Runden vorsichtig eine Stufe nach oben */
  function hinauf(mitte, grenze) {
    start = vorher = null;
    schritte = 0;
    if (ausgereizt || mitte >= grenze * 0.85 || ++fluessigeRunden < 5) return;
    fluessigeRunden = 0;
    if (glanz && schaerfe >= schaerfste - 0.01) return;
    vorher = { schaerfe, glanz };
    if (!glanz) setze(schaerfe, true);
    else setze(Math.min(schaerfste, schaerfe * 1.15), true);
  }

  /* Zu langsam: eine Stufe nach unten, oder zurück, wenn es nichts gebracht hat */
  function hinab(mitte) {
    fluessigeRunden = 0;
    if (vorher) {
      ausgereizt = true;
      setze(vorher.schaerfe, vorher.glanz);
      vorher = null;
      return;
    }
    start = start || { mitte, schaerfe, glanz };
    const amEnde = schaerfe <= groebste + 0.01 && !glanz;
    if ((schritte >= 3 || amEnde) && mitte > start.mitte * 0.9) {
      geraetetakt = mitte;
      const zurueck = start;
      start = null;
      schritte = 0;
      setze(zurueck.schaerfe, zurueck.glanz);
      return;
    }
    if (amEnde) return;
    schritte++;
    if (schaerfe > groebste + 0.01) setze(Math.max(groebste, schaerfe * 0.82), glanz);
    else setze(schaerfe, false);
  }

  return {
    /* Von vorn, wenn sich die Fläche deutlich geändert hat */
    neu() {
      const { breite, hoehe } = flaeche();
      const punkte = breite * hoehe;
      if (!punkte || Math.abs(punkte - gemessen) < punkte * 0.2) return;
      gemessen = punkte;
      schaerfste = Math.max(Math.min(dpr, 1), Math.min(dpr, 2.6, Math.sqrt(3.1e6 / punkte)));
      groebste = Math.min(schaerfste, dpr >= 2 ? 1.3 : 0.8);
      schaerfe = schaerfste;
      glanz = true;
      start = vorher = null;
      schritte = fluessigeRunden = geraetetakt = 0;
      ausgereizt = false;
      messeNeu(60);
    },
    /* Nach jedem Bild: ms = Zeit seit dem vorigen */
    takt(ms) {
      if (ms > 250) return messeNeu(20); // Seite war im Hintergrund
      if (ruhe-- > 0) return;
      zeiten.push(ms);
      if (zeiten.length < MESSUNGEN) return;
      const mitte = zeiten.sort((a, b) => a - b)[MESSUNGEN / 2];
      const grenze = geraetetakt ? geraetetakt * 1.25 : FLUESSIG;
      zeiten = [];
      if (mitte <= grenze) hinauf(mitte, grenze);
      else hinab(mitte);
    },
  };
})();
