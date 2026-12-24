/* ========== MUSTER ==========
   Kleine Programme für die Grafikkarte, die einen Stoff bemalen. Vor jedem Muster stehen die Stoffe, die es bekommen.
   Stoffe ohne eigenes Muster bekommen SCHLICHT. material.js baut daraus ein gemeinsames Material.

   Ein Muster darf ändern:
   farbe      Grundfarbe                      rau        0 = spiegelglatt, 1 = matt
   leucht     Eigenleuchten                   metall     0 = keins, 1 = blankes Metall
   neigung    Richtung der Unebenheiten       relief     Stärke der Unebenheiten
   deckkraft  nur bei Wasser                  korn       feines Rauschen, 0 bis 1

   Außerdem nutzbar:
   ort        Stelle am Modell in Ruhehaltung, wandert also beim Bewegen mit
   rausch     feines Rauschen mit vier Werten, b = Körnung, a = weiche Flecken
   grob       dasselbe, aber großflächig
   rauschen   die Textur dahinter, für eigenes Rauschen an beliebiger Stelle
   ruheNormale  wohin die Oberfläche in Ruhehaltung zeigt
   stoff      Nummer des Stoffs, zum Vergleichen mit NR_WASSER und so weiter
   zeit       Sekunden
   krater     x, y = Mitte am Boden, z = Glühen, w = wie weit offen
   streifen(von, bis, x), innen(abstand), zufall(p), streiflicht(schaerfe): Hilfen aus material.js */
/* Dunkle Risse um einen Einschlag, für helle Böden */
const EINSCHLAG = /* glsl */ `
    // Risse um einen Einschlag
    vec2 zumKrater = ort.xz - krater.xy;
    float abstand = length(zumKrater);
    if (krater.z > 0.0 && abstand < 3.4) {
      float riss = abs(fract(atan(zumKrater.y, zumKrater.x) * 1.75 + texture2D(rauschen, ort.xz * 0.35).b * 1.4) - 0.5) * abstand;
      farbe *= 1.0 - 0.85 * krater.z * smoothstep(0.09 * (1.0 - abstand / 3.4), 0.0, riss);
    }
`;

const MUSTER = {
  ringel: /* glsl */ `
    // Sechs Lagen je Wiederholung, am Körper nach Höhe, an den Ärmeln nach Länge
    float aermel = smoothstep(0.46, 0.5, abs(ort.x)),
      lage = mix(ort.y, abs(ort.x) * 1.05, step(0.5, aermel)) / 0.056 + (korn - 0.5) * 0.7,
      imStreifen = mod(lage, 6.0);
    farbe = mix(farbe, vec3(0.55, 0.012, 0.13), streifen(0.0, 1.15, imStreifen) + streifen(3.6, 4.7, imStreifen));
    farbe = mix(farbe, vec3(0.012, 0.045, 0.34), streifen(2.3, 3.1, imStreifen));
    // Vorn das große P mit dunklem Rand
    if (ort.z > 0.0) {
      vec2 p = vec2(ort.x + 0.02, ort.y - 1.265);
      p.x += p.y * 0.1;
      vec2 q = abs(p - vec2(-0.085, 0.0)) - vec2(0.052, 0.175);
      float strich = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0),
        bogen = length((p - vec2(0.015, 0.075)) * vec2(0.92, 1.12)) - 0.115,
        buchstabe = min(strich, bogen) - 0.012;
      farbe = mix(farbe, vec3(0.006), innen(buchstabe - 0.026));
      farbe = mix(farbe, vec3(0.012, 0.17, 0.27) * (0.8 + korn * 0.5), innen(buchstabe));
      farbe = mix(farbe, vec3(0.006), innen(length(p - vec2(0.03, 0.08)) - 0.03 + (korn - 0.5) * 0.02));
    }
    // Rippen des Stoffs
    neigung += vec3(0.0, sin(ort.y * 900.0), 0.0) * 0.03;
    farbe *= 0.72 + korn * 0.45;
  `,

  'haut haut2': /* glsl */ `
    farbe *= 0.72 + korn * 0.55;
    farbe = mix(farbe, farbe * vec3(1.0, 0.55, 0.45), smoothstep(0.5, 0.75, grob.a) * 0.45);
    rau += (korn - 0.5) * 0.35;
  `,

  granit: /* glsl */ `
    float abstand = abs(rausch.a - 0.5),
      riss = smoothstep(0.022, 0.0, abstand);
    float koernung = texture2D(rauschen, ort.xy * 2.3 + ort.z * 1.7).b;
    farbe = mix(vec3(0.1, 0.1, 0.105), vec3(0.44, 0.43, 0.41), smoothstep(0.25, 0.72, koernung));
    farbe = mix(farbe, vec3(0.62, 0.6, 0.57), smoothstep(0.62, 0.7, korn) * 0.6);
    farbe *= mix(1.0, 0.16, riss);
    float glimmer = smoothstep(0.7, 0.76, koernung);
    metall = glimmer * 0.9;
    rau = mix(0.62, 0.18, glimmer);
  `,

  'basalt panzer': /* glsl */ `
    float kratzer = smoothstep(0.6, 0.72, korn);
    farbe = mix(farbe, vec3(0.24, 0.235, 0.24), kratzer * 0.6);
    rau = mix(rau + 0.12, 0.24, kratzer);
  `,

  fluegel: /* glsl */ `
    float kratzer = smoothstep(0.62, 0.72, korn);
    farbe = mix(farbe * (0.45 + grob.b * 0.95), vec3(0.42, 0.05, 0.03), kratzer * 0.5);
    rau += (grob.b - 0.5) * 0.5;
  `,

  gold: /* glsl */ `
    farbe *= 0.55 + korn * 0.75;
    rau += (korn - 0.5) * 0.4;
  `,

  diamant: /* glsl */ `
    float glanz = pow(1.0 - abs(dot(normalize(ruheNormale), normalize(vec3(0.4, 0.6, -0.7)))), 2.0);
    leucht = vec3(0.1, 0.42, 0.62) * (0.25 + glanz * 0.9 + 0.15 * sin(zeit * 2.0 + ort.x * 20.0 + ort.y * 13.0));
  `,

  eis: /* glsl */ `
    leucht = vec3(0.62, 1.15, 1.4) * (0.95 + 0.3 * sin(zeit * 3.0));
  `,

  glut: /* glsl */ `
    leucht = vec3(3.4, 0.62, 0.09) * (1.1 + 0.35 * sin(zeit * 4.0 + ort.x));
  `,

  auge: /* glsl */ `
    farbe = mix(farbe, vec3(0.6, 0.08, 0.05), smoothstep(0.02, 0.0, abs(korn - 0.5)) * 0.35);
  `,

  blatt: /* glsl */ `
    farbe = mix(farbe * 0.38, farbe * vec3(1.5, 1.25, 0.8), smoothstep(0.25, 0.75, grob.b * 0.5 + korn * 0.5));
    float ader = smoothstep(0.018, 0.0, abs(rausch.a - 0.5));
    farbe = mix(farbe, vec3(0.3, 0.42, 0.1), ader * 0.55);
    leucht = farbe * 0.05;
    rau += (korn - 0.5) * 0.3;
  `,

  ranke: /* glsl */ `
    float rinde = smoothstep(0.4, 0.62, korn);
    farbe = mix(vec3(0.01, 0.022, 0.008), farbe * 1.35, rinde);
    farbe = mix(farbe, vec3(0.16, 0.22, 0.05), smoothstep(0.66, 0.78, grob.b) * 0.5);
    rau = mix(0.85, 0.45, rinde);
  `,

  tentakel: /* glsl */ `
    farbe *= 0.45 + korn * 0.9;
    leucht = vec3(0.01, 0.3, 0.3) * smoothstep(2.3, 2.95, ort.y) * (0.7 + 0.4 * sin(zeit * 3.0 + ort.y * 7.0));
  `,

  goldhaut: /* glsl */ `
    farbe = mix(farbe * vec3(0.62, 0.42, 0.3), farbe * 1.1, smoothstep(0.3, 0.6, korn));
    rau += (korn - 0.5) * 0.3;
  `,

  weiss: /* glsl */ `
    leucht = vec3(1.45, 1.5, 1.35) * (0.95 + 0.12 * sin(zeit * 2.3));
  `,

  fell: /* glsl */ `
    float straehne = texture2D(rauschen, vec2(ort.x * 9.0 + ort.z * 7.0, ort.y * 2.2)).b;
    farbe = mix(farbe * 0.7, vec3(0.12, 0.105, 0.12), smoothstep(0.45, 0.75, straehne));
  `,

  saft: /* glsl */ `
    leucht =
      vec3(0.03, 0.34, 0.62) *
      (0.35 + 0.9 * smoothstep(0.4, 0.7, rausch.b)) *
      (0.8 + 0.25 * sin(zeit * 2.4 + ort.y * 8.0));
  `,

  ringel2: /* glsl */ `
    // Wie ringel, in anderen Farben
    float aermel = smoothstep(0.4, 0.43, abs(ort.x)),
      lage = mix(ort.y, abs(ort.x) * 1.05, step(0.5, aermel)) / 0.056 + (korn - 0.5) * 0.5,
      imStreifen = mod(lage, 6.0);
    farbe = mix(farbe, vec3(0.1, 0.018, 0.32), streifen(0.0, 1.15, imStreifen) + streifen(3.6, 4.7, imStreifen));
    farbe = mix(farbe, vec3(0.012, 0.36, 0.36), streifen(2.3, 3.1, imStreifen));
    // Vorn das große M mit dunklem Rand
    if (ort.z > 0.0) {
      vec2 p = vec2(abs(ort.x), ort.y - 1.345),
        bein = p - vec2(0.098, clamp(p.y, -0.105, 0.105)),
        schraege = vec2(-0.098, -0.135),
        zurSchraege = p - vec2(0.098, 0.105);
      float buchstabe = min(length(bein), length(zurSchraege - schraege * clamp(dot(zurSchraege, schraege) / dot(schraege, schraege), 0.0, 1.0))) - 0.027;
      farbe = mix(farbe, vec3(0.012, 0.004, 0.02), innen(buchstabe - 0.016));
      farbe = mix(farbe, vec3(0.8, 0.035, 0.2) * (0.85 + korn * 0.35), innen(buchstabe));
    }
    // Rippen des Stoffs
    neigung += vec3(0.0, sin(ort.y * 900.0), 0.0) * 0.03;
    farbe *= 0.76 + korn * 0.4;
  `,

  haut3: /* glsl */ `
    farbe *= 0.9 + korn * 0.18;
    vec2 zurWange = vec2(abs(ort.x) - 0.225, ort.y - 1.965);
    farbe = mix(farbe, vec3(0.72, 0.16, 0.12), smoothstep(0.1, 0.0, length(zurWange)) * step(0.1, ort.z) * 0.38);
  `,

  hellehaut: /* glsl */ `
    farbe *= 0.92 + korn * 0.14;
    vec2 zurWange = vec2(abs(ort.x) - 0.17, ort.y - 2.1);
    farbe = mix(farbe, vec3(0.85, 0.3, 0.24), smoothstep(0.08, 0.0, length(zurWange)) * step(0.1, ort.z) * 0.4);
  `,

  haar: /* glsl */ `
    float straehne = texture2D(rauschen, vec2(atan(ort.x, ort.z + 0.05) * 2.6, ort.y * 0.22)).b;
    farbe = mix(farbe * 0.45, farbe * 1.9 + vec3(0.05, 0.022, 0.004), smoothstep(0.32, 0.72, straehne));
    rau = mix(0.6, 0.36, straehne);
  `,

  iris2: /* glsl */ `
    float vonMitte = length(vec2(abs(ort.x) - 0.116, ort.y - 2.1)) / 0.062;
    farbe = mix(vec3(0.1, 0.62, 0.36), vec3(0.004, 0.1, 0.07), smoothstep(0.45, 1.0, vonMitte));
  `,

  'wasser strahl': /* glsl */ `
    // Zwei Wellenbilder laufen gegeneinander
    vec2 fluss = vec2(0.0, zeit * (stoff == NR_STRAHL ? 0.0 : 0.2));
    vec4 wellen = texture2D(rauschen, ort.xy * vec2(0.95, 0.5) + fluss),
      gegenwellen = texture2D(rauschen, ort.zy * vec2(1.15, 0.55) + fluss * 1.6 + 0.37);
    // Im Wasserstrahl laufen sie um die Achse nach vorn
    if (stoff == NR_STRAHL) {
      float a = atan(ort.y, ort.x) / 6.2832;
      wellen = texture2D(rauschen, vec2(a * 2.0, ort.z * 0.55 - zeit * 2.6));
      gegenwellen = texture2D(rauschen, vec2(a * 3.0 + 0.4, ort.z * 0.8 - zeit * 3.7));
    }
    neigung = vec3(wellen.r + gegenwellen.r - 1.0, wellen.g + gegenwellen.g - 1.0, wellen.r - gegenwellen.r);
    float rand = streiflicht(2.0),
      lichtlinie = smoothstep(0.045, 0.0, abs(wellen.b - gegenwellen.b)),
      schaum = smoothstep(0.6, 0.76, gegenwellen.b + (stoff == NR_STRAHL ? 0.1 : smoothstep(0.5, 0.02, ort.y) * 0.22));
    // Aufsteigende Luftblasen, nur im Körper
    vec2 raster = vec2(ort.x + ort.z * 0.6, ort.y - zeit * 0.16) * 8.5,
      feld = floor(raster);
    float los = zufall(feld),
      blasenrand = length(fract(raster) - 0.5 - 0.22 * vec2(sin(los * 40.0), cos(los * 31.0))) - 0.05 - 0.1 * fract(los * 7.0),
      blase = stoff == NR_WASSER && los > 0.62 ? smoothstep(0.035, 0.0, abs(blasenrand)) : 0.0;
    farbe = mix(vec3(0.002, 0.085, 0.17), vec3(0.012, 0.36, 0.43), wellen.b * 0.6 + rand * 0.5);
    farbe = mix(farbe, vec3(0.7, 0.86, 0.92), schaum * 0.85);
    leucht = vec3(0.015, 0.2, 0.28) * rand * 1.25 + vec3(0.07, 0.42, 0.5) * (lichtlinie * 0.34 + blase * 0.4);
    rau = mix(0.05, 0.45, schaum);
    deckkraft = clamp(mix(ort.y > 1.95 ? 0.86 : 0.72, 0.98, rand) + lichtlinie * 0.12 + schaum * 0.4 + blase * 0.2, 0.0, 1.0);
  `,

  gischt: /* glsl */ `
    vec4 wellen = texture2D(rauschen, ort.xy * 1.6 + vec2(0.0, zeit * 0.16));
    float schaum = smoothstep(0.34, 0.6, wellen.b * 0.6 + korn * 0.4);
    farbe = mix(vec3(0.05, 0.34, 0.42), vec3(0.8, 0.92, 0.95), schaum);
    leucht = farbe * 0.05;
    rau = mix(0.12, 0.6, schaum);
    deckkraft = mix(0.6, 0.97, schaum);
  `,

  koralle: /* glsl */ `
    vec2 raster = vec2(ort.x + ort.z * 0.7, ort.y + ort.z * 0.3) * 34.0,
      feld = floor(raster);
    float polyp =
      smoothstep(0.3, 0.18, length(fract(raster) - 0.5 - 0.2 * (vec2(zufall(feld), zufall(feld + 9.0)) - 0.5))) *
      step(0.45, zufall(feld + 3.0));
    farbe *= 0.45 + korn * 0.95;
    farbe = mix(farbe, vec3(0.98, 0.62, 0.4), polyp * 0.75);
    leucht = farbe * 0.06;
  `,

  koenigsgold: /* glsl */ `
    farbe *= 0.72 + korn * 0.5;
    rau += (korn - 0.5) * 0.2;
    float glanz = streiflicht(2.0);
    leucht = vec3(0.3, 0.145, 0.012) * (0.55 + glanz * 0.9);
  `,

  bluemchen: /* glsl */ `
    vec2 raster = vec2(ort.x + ort.z * 0.75, ort.y + ort.z * 0.18) * 13.0,
      feld = floor(raster),
      zurMitte = fract(raster) - 0.5 - 0.22 * (vec2(zufall(feld), zufall(feld + 7.0)) - 0.5);
    float winkel = atan(zurMitte.y, zurMitte.x) + zufall(feld) * 6.0,
      vonMitte = length(zurMitte),
      bluete = vonMitte - 0.23 * (1.0 + 0.16 * cos(winkel * 5.0));
    farbe *= 0.7 + korn * 0.6;
    // Nicht in jedem Feld eine Blume
    float sichtbar = step(0.28, zufall(feld + 3.0));
    farbe = mix(
      farbe,
      mix(vec3(0.88, 0.8, 0.84), vec3(0.8, 0.16, 0.3), step(0.6, zufall(feld + 4.0))),
      innen(bluete) * sichtbar
    );
    farbe = mix(farbe, vec3(0.92, 0.58, 0.05), innen(vonMitte - 0.065) * sichtbar);
  `,

  strick: /* glsl */ `
    float reihe = ort.x * 46.0 + ort.z * 46.0,
      zopf = abs(fract(reihe * 0.5) - 0.5) * 2.0;
    float masche = fract(ort.y * 34.0 + zopf * 0.7);
    neigung += vec3(zopf - 0.5, masche - 0.5, 0.0) * 0.55;
    farbe *= (0.42 + 0.65 * smoothstep(0.0, 0.35, masche) * smoothstep(1.0, 0.75, masche)) * (0.75 + korn * 0.5);
  `,

  blond: /* glsl */ `
    float straehne = texture2D(rauschen, vec2(atan(ort.x, ort.z + 0.05) * 2.6, ort.y * 0.22)).b;
    farbe = mix(farbe * 0.5, farbe * 1.25, smoothstep(0.3, 0.68, straehne));
  `,

  trikot: /* glsl */ `
    // Feines Netzgewebe
    vec2 masche = sin(vec2(ort.x + ort.z, ort.y) * 420.0);
    neigung += vec3(masche, 0.0) * 0.03;
    farbe *= 0.88 + korn * 0.2;
  `,

  fussball: /* glsl */ `
    // Zwölf schwarze Fünfecke und zwanzig weiße Sechsecke: Es zählt, welche beiden Mitten am nächsten liegen
    vec3 r = normalize(ort),
      p = abs(r);
    float fuenfeck = max(max(dot(p, vec3(0.0, 0.5257, 0.8507)), dot(p, vec3(0.8507, 0.0, 0.5257))), dot(p, vec3(0.5257, 0.8507, 0.0)));
    vec4 sechsecke = vec4(
      dot(p, vec3(0.5774)),
      dot(p, vec3(0.0, 0.3568, 0.9342)),
      dot(p, vec3(0.9342, 0.0, 0.3568)),
      dot(p, vec3(0.3568, 0.9342, 0.0))
    );
    float naechstes = max(max(sechsecke.x, sechsecke.y), max(sechsecke.z, sechsecke.w)),
      zweites = 0.0;
    for (int i = 0; i < 4; i++) if (sechsecke[i] < naechstes) zweites = max(zweites, sechsecke[i]);
    // Über die Spiegelebenen hinweg liegt das Gegenstück desselben Sechsecks daneben
    vec3 gespiegelt = vec3(
      dot(p, vec3(0.0, -0.3568, 0.9342)),
      dot(p, vec3(0.9342, 0.0, -0.3568)),
      dot(p, vec3(-0.3568, 0.9342, 0.0))
    );
    zweites = max(zweites, max(gespiegelt.x, max(gespiegelt.y, gespiegelt.z)));
    float naht = smoothstep(0.02, 0.008, naechstes - zweites),
      schwarz = smoothstep(-0.004, 0.004, fuenfeck - naechstes - 0.012);
    farbe *= 0.9 + korn * 0.15;
    farbe = mix(farbe, vec3(0.12), naht * 0.8);
    farbe = mix(farbe, vec3(0.012), schwarz);
  `,

  grauhaar: /* glsl */ `
    float straehne = texture2D(rauschen, vec2(atan(ort.x, ort.z + 0.05) * 2.4, ort.y * 0.5)).b;
    farbe = mix(farbe * 0.42, farbe * 1.12, smoothstep(0.3, 0.68, straehne));
  `,

  holz: /* glsl */ `
    float maserung = texture2D(rauschen, vec2(ort.y * 0.35 + ort.x * 0.3, (ort.x + ort.z) * 2.2 + ort.y * 0.05)).b;
    farbe = mix(farbe * 0.35, farbe * 1.6, smoothstep(0.28, 0.72, maserung));
    rau += (maserung - 0.5) * 0.25;
  `,

  samt: /* glsl */ `
    float flor = streiflicht(2.2);
    farbe *= 0.62 + korn * 0.6;
    farbe += vec3(0.3, 0.03, 0.035) * flor;
  `,

  tatami: /* glsl */ `
    // Matten im Verband, jede in etwas anderem Ton
    vec2 matte = ort.xz / vec2(1.9, 0.95);
    matte.x += 0.5 * mod(floor(matte.y), 2.0);
    vec2 inMatte = fract(matte),
      zumRand = min(inMatte, 1.0 - inMatte) * vec2(1.9, 0.95);
    float eigenton = zufall(floor(matte)),
      halm = sin(ort.x * 150.0) * 0.5 + 0.5;
    farbe *= (0.6 + eigenton * 0.22) * (0.7 + korn * 0.45) * (0.86 + 0.14 * halm);
    neigung = vec3(cos(ort.x * 150.0) * 0.16, 0.0, (korn - 0.5) * 0.2);
    // Dunkle Borte mit goldenen Rauten
    float borte = 1.0 - smoothstep(0.055, 0.062, zumRand.y);
    vec2 raute = fract(ort.xz * vec2(14.0, 14.0)) - 0.5;
    farbe = mix(
      farbe,
      vec3(0.012, 0.03, 0.024) + vec3(0.2, 0.14, 0.03) * smoothstep(0.2, 0.16, abs(raute.x) + abs(raute.y)) * 0.5,
      borte
    );
    farbe *= mix(0.35, 1.0, smoothstep(0.0, 0.012, min(zumRand.x, zumRand.y)));
    ${EINSCHLAG}
  `,

  papier: /* glsl */ `
    leucht = farbe * vec3(1.0, 0.88, 0.68) * (0.26 + 0.22 * korn + 0.16 * smoothstep(3.6, 0.4, ort.y));
    farbe *= 0.55 + korn * 0.4;
  `,

  laterne: /* glsl */ `
    float rippe = abs(fract(ort.y * 9.0) - 0.5) * 2.0;
    leucht = farbe * vec3(1.5, 1.15, 0.75) * (0.75 + 0.55 * rippe);
  `,

  perle: /* glsl */ `
    float schimmer = streiflicht(1.5);
    farbe = mix(farbe, mix(vec3(0.95, 0.62, 0.7), vec3(0.5, 0.85, 0.9), schimmer), 0.45 * schimmer + 0.1);
    leucht = farbe * 0.05;
  `,

  pfuetze: /* glsl */ `
    float vonMitte = length(ort.xz),
      flecken = texture2D(rauschen, ort.xz * 0.22).b,
      rand = vonMitte + (flecken - 0.5) * 0.75;
    vec4 wellen = texture2D(rauschen, ort.xz * 0.5 + zeit * 0.03);
    // Ringe laufen nach außen
    float ringe = sin(vonMitte * 17.0 - zeit * 9.0) * exp(-vonMitte * 1.3);
    neigung = vec3(
      normalize(ort.xz + 0.001).x * ringe + (wellen.r - 0.5) * 0.35,
      0.0,
      normalize(ort.xz + 0.001).y * ringe + (wellen.g - 0.5) * 0.35
    );
    // Ausgefranster Rand mit hellem Saum
    deckkraft = smoothstep(1.0, 0.86, rand) * 0.86;
    float saum = streifen(0.86, 0.93, rand);
    farbe = mix(vec3(0.006, 0.045, 0.062), vec3(0.5, 0.7, 0.76), saum * 0.5);
    leucht = vec3(0.01, 0.07, 0.09) * (0.4 + max(ringe, 0.0));
  `,

  streifen: /* glsl */ `
    float umfang = atan(ort.x, ort.z) / 6.2832 * 26.0;
    farbe = mix(farbe, vec3(0.42, 0.02, 0.02), streifen(0.0, 0.5, fract(umfang + (korn - 0.5) * 0.2)));
    farbe *= 0.7 + korn * 0.5;
  `,

  socke: /* glsl */ `
    float imStreifen = fract(ort.z * 7.0 + (korn - 0.5) * 0.3);
    farbe = mix(farbe, vec3(0.42, 0.03, 0.12), streifen(0.0, 0.3, imStreifen));
    farbe = mix(farbe, vec3(0.14, 0.2, 0.03), smoothstep(0.52, 0.62, korn));
  `,

  'sack seil': /* glsl */ `
    neigung += vec3(sin(ort.x * 260.0), sin(ort.y * 260.0), 0.0) * 0.12;
    farbe *= 0.45 + korn * 0.95;
  `,

  'knochen zahn': /* glsl */ `
    if (length(ort) > 4.5) {
      korn = mix(
        korn,
        texture2D(rauschen, vec2(ort.x * 0.083 + ort.z * 0.03, ort.y * 0.071 + ort.z * 0.05)).b,
        0.7
      );
      neigung *= 0.8;
    }
    farbe *= 0.42 + korn * 0.95;
    farbe = mix(farbe, vec3(0.1, 0.07, 0.045), smoothstep(0.5, 0.3, korn) * 0.55);
  `,

  boden: /* glsl */ `
    // Pflastersteine in Ringen, außen mehr Steine je Ring
    vec2 stelle = ort.xz;
    float vonMitte = length(stelle),
      winkel = atan(stelle.y, stelle.x),
      ring = floor(vonMitte / 1.18),
      steine = max(1.0, floor(ring * 5.0 + 3.0)),
      imRing = (winkel / 6.2832 + 0.5 + zufall(vec2(ring, 3.0)) * 0.37) * steine,
      stein = mod(floor(imRing), steine);
    float zurFuge = min(
      min(fract(vonMitte / 1.18), 1.0 - fract(vonMitte / 1.18)) * 1.18,
      min(fract(imRing), 1.0 - fract(imRing)) * 6.2832 * max(vonMitte, 0.5) / steine
    );
    if (ring < 1.0) zurFuge = min(1.18 - vonMitte, 1.0);
    zurFuge += (korn - 0.5) * 0.05;
    // Fugen, jeder Stein in etwas anderem Ton
    float fuge = smoothstep(0.055, 0.02, zurFuge),
      eigenton = zufall(vec2(ring, stein));
    farbe *= (0.45 + eigenton * 0.55) * (0.45 + korn * 1.1);
    farbe = mix(farbe, vec3(0.012, 0.011, 0.01), fuge);
    // Nasse Stellen sind glatt und dunkel
    float nass = smoothstep(0.54, 0.72, grob.a + eigenton * 0.1 - 0.05);
    rau = mix(0.72 - eigenton * 0.18, 0.07, nass);
    relief *= mix(1.0, 0.1, nass);
    farbe *= mix(1.0, 0.42, nass);
    // Glühender Runenring
    float runen =
      streifen(4.98, 5.05, vonMitte) +
      streifen(5.55, 5.62, vonMitte) +
      streifen(5.1, 5.5, vonMitte) *
        step(0.72, zufall(vec2(floor(winkel * 22.0), 1.0))) *
        step(0.35, zufall(vec2(floor(winkel * 88.0), floor(vonMitte * 9.0))));
    leucht = vec3(1.5, 0.2, 0.03) * runen * (0.3 + 0.18 * sin(zeit * 1.3 + winkel * 3.0)) * smoothstep(0.3, 0.55, korn);
    farbe *= 1.0 - runen * 0.7;
    // Einschlag: glühende Risse, die nach außen laufen, und eine verkohlte Mitte
    vec2 zumKrater = stelle - krater.xy;
    float abstand = length(zumKrater),
      richtung = atan(zumKrater.y, zumKrater.x);
    if (krater.z > 0.0 && abstand < 3.6) {
      float zumRiss = abs(fract(richtung * 1.75 + texture2D(rauschen, stelle * 0.35).b * 1.4) - 0.5) * abstand,
        riss = smoothstep(0.1 * (1.0 - abstand / 3.6), 0.0, zumRiss) * step(abstand, 3.5 * krater.w);
      farbe *= 1.0 - riss * 0.9 * krater.z;
      leucht += vec3(4.0, 0.75, 0.1) * riss * krater.z * krater.z;
      farbe *= 1.0 - 0.6 * krater.z * smoothstep(1.4, 0.2, abstand);
    }
  `,

  matte: /* glsl */ `
    // Achteck mit rotem Rand und rotem Ring in der Mitte
    vec2 p = abs(ort.xz);
    float achteck = max(max(p.x, p.y), (p.x + p.y) * 0.7071),
      vonMitte = length(ort.xz);
    farbe *= 0.72 + korn * 0.3 + 0.16 * smoothstep(0.4, 0.7, grob.a);
    farbe = mix(farbe, vec3(0.34, 0.012, 0.012), streifen(5.7, 6.05, achteck) + streifen(1.75, 1.98, vonMitte));
    farbe = mix(farbe, vec3(0.012), step(6.55, achteck));
    // Blitz in der Mitte: ein spitzes Dreieck und dasselbe noch einmal, um die Mitte gedreht
    vec2 b = vec2(ort.x, -ort.z);
    #define ZACKE(q) max(-q.y - 0.17, max(q.x - 0.07 - 0.14 * q.y, 0.52 * q.y - q.x - 0.4))
    farbe = mix(farbe, vec3(0.34, 0.012, 0.012), innen(min(ZACKE(b), ZACKE(-b))));
    ${EINSCHLAG}
  `,

  kies: /* glsl */ `
    // Geharkt: innen Ringe, außen gerade Rillen
    float vonMitte = length(ort.xz),
      innenKreis = innen(vonMitte - 5.6),
      welle = mix(ort.z, vonMitte, innenKreis) * 24.0 + (korn - 0.5) * 0.7,
      sichtbar = 1.0 - smoothstep(0.25, 1.1, fwidth(welle));
    vec2 quer = mix(vec2(0.0, 1.0), ort.xz / max(vonMitte, 0.01), innenKreis);
    farbe *= (0.62 + korn * 0.42) * (1.0 - 0.2 * sichtbar * (0.5 - 0.5 * cos(welle)));
    neigung += vec3(quer.x, 0.0, quer.y) * sin(welle) * 0.55 * sichtbar;
    farbe *= 1.0 - 0.3 * streifen(5.54, 5.66, vonMitte);
    ${EINSCHLAG}
  `,

  gras: /* glsl */ `
    // Zwei gegeneinander gedrehte Lagen, damit sich nichts sichtbar wiederholt
    float halme = texture2D(rauschen, mat2(0.8, 0.6, -0.6, 0.8) * ort.xz * 1.3).b,
      flecken = texture2D(rauschen, mat2(0.54, -0.84, 0.84, 0.54) * ort.xz * 0.071).b;
    farbe *= 0.3 + halme * 0.55 + flecken * 0.75;
    farbe = mix(farbe, farbe * vec3(1.45, 1.2, 0.6), smoothstep(0.45, 0.7, grob.a) * 0.6);
  `,

  'nadeln bluete': /* glsl */ `
    // Oben sonnig, unten im Schatten
    float buschel = texture2D(rauschen, ort.xz * 1.3 + ort.y * 0.9).b;
    farbe *= (0.4 + 0.75 * smoothstep(0.3, 0.7, buschel)) * mix(0.42, 1.12, smoothstep(-0.7, 0.7, ruheNormale.y));
  `,

  teich: /* glsl */ `
    vec4 wellen = texture2D(rauschen, ort.xz * 0.16 + zeit * vec2(0.012, 0.008));
    neigung = vec3(wellen.r - 0.5, 0.0, wellen.g - 0.5) * 0.5;
  `,

  'fels gartenstein': /* glsl */ `
    farbe *= 0.35 + korn * 1.1;
  `,
};

const SCHLICHT = /* glsl */ `
  farbe *= 0.66 + korn * 0.6;
  rau += (korn - 0.5) * 0.2;
`;

/* Nach einem Treffer mit Wasser: dunkler, glänzend, mit laufenden Tropfen */
const NASS = /* glsl */ `
  vec2 raster = vec2(ort.x + ort.z * 0.8, ort.y + zeit * 0.05) * 13.0,
    feld = floor(raster);
  float tropfen =
    smoothstep(0.34, 0.12, length(fract(raster) - 0.5 + 0.25 * (vec2(zufall(feld), zufall(feld + 5.0)) - 0.5))) *
    step(0.5, zufall(feld + 2.0)) *
    naesse;
  farbe *= 1.0 - 0.42 * naesse;
  rau = mix(rau, 0.1, naesse * 0.85);
  relief *= 1.0 - 0.5 * naesse;
  neigung += vec3(tropfen * 0.5, tropfen * 0.6, 0.0);
  leucht += vec3(0.03, 0.1, 0.13) * tropfen;
`;
