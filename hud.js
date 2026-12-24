/* Der Lebensbalken: ein durchgehendes Rohr, links rot, rechts blau, und das Äffchen, das daran hängt. Beides ist echtes 3D und wird über die Arena gezeichnet. */
const hud3 = (() => {
  const S = new T.Scene(),
    C = new T.OrthographicCamera(0, 1, 0, -1, -600, 600),
    stoffAffe = stoff();
  S.environment = HIMMELSBILDER.nacht.spiegelung;
  const l1 = new T.DirectionalLight(0xffe6c4, 5.5),
    l2 = new T.DirectionalLight(0x66c4ff, 5);
  l1.position.set(-0.5, 0.9, 1);
  l2.position.set(0.9, -0.1, 0.35);
  S.add(l1, l2, new T.HemisphereLight(0xb4c6d4, 0x6a4a34, 2.4));
  const u = {
    lage: { value: new T.Vector4() },
    leben: { value: new T.Vector4(1, 1, 1, 1) },
    zeit: UHR,
    rauschen: { value: RAUSCH },
  };
  const rohr = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      uniforms: u,
      vertexShader: /* glsl */ `
        varying vec2 ort, imBild;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          ort = vec2(w.x, -w.y);
          gl_Position = projectionMatrix * viewMatrix * w;
          imBild = gl_Position.xy * 0.5;
        }
      `,
      // lage = links, rechts, Mitte y, halbe Höhe. leben = links, rechts, nachlaufend links, rechts
      fragmentShader: /* glsl */ `
        varying vec2 ort, imBild;
        uniform vec4 lage, leben;
        uniform float zeit;
        uniform sampler2D rauschen;
        void main() {
          float mitte = (lage.x + lage.y) * 0.5,
            laenge = (lage.y - lage.x) * 0.5,
            seite = (ort.x - mitte) / laenge,
            vonMitte = abs(seite),
            hoehe = ort.y - lage.z,
            zumEnde = (laenge - abs(ort.x - mitte)) / lage.w;
          float dicke =
            lage.w *
            (1.0 + 0.06 * sin(ort.x * 0.021 + 1.0) + 0.04 * sin(ort.x * 0.047)) *
            sqrt(clamp(1.0 - pow(1.0 - clamp(zumEnde / 2.6, 0.0, 1.0), 2.4), 0.0, 1.0));

          // Rohr mit unregelmäßiger Dicke, an den Enden rund
          float abstand = abs(hoehe) - dicke,
            weich = fwidth(ort.y) + 0.6,
            deckkraft = 1.0 - smoothstep(-weich, weich, abstand - 3.5);
          if (deckkraft < 0.01 || vonMitte > 1.0) discard;
          float woelbung = clamp(hoehe / max(dicke, 0.5), -1.0, 1.0),
            zumBetrachter = sqrt(1.0 - woelbung * woelbung);
          vec4 schlieren = texture2D(
              rauschen,
              vec2(ort.x * 0.0042 + (seite < 0.0 ? -1.0 : 1.0) * zeit * 0.03, ort.y * 0.012)
            ),
            schaum = texture2D(rauschen, vec2(ort.x * 0.011 - zeit * 0.05, ort.y * 0.03 + zeit * 0.02));
          float jetzt = seite < 0.0 ? leben.x : leben.y,
            eben = seite < 0.0 ? leben.z : leben.w,
            zittern = (schaum.b - 0.5) * 0.012,
            voll = 1.0 - smoothstep(jetzt - 0.002, jetzt + 0.002, vonMitte + zittern),
            nachlaufend = 1.0 - smoothstep(eben - 0.002, eben + 0.002, vonMitte);
          if (jetzt <= 0.0) voll = 0.0;

          // Links rot, rechts blau. Unter einem Viertel Leben pulsiert es
          vec3 farbe = seite < 0.0 ? vec3(0.5, 0.008, 0.006) : vec3(0.004, 0.085, 0.34);
          float puls = jetzt <= 0.25 ? 0.65 + 0.35 * sin(zeit * 9.0) : 0.0;
          vec3 saft =
            farbe * (0.35 + 1.1 * schlieren.b + 0.55 * schaum.b) * (0.35 + 0.9 * zumBetrachter) + farbe * puls * 1.4;
          vec3 leer =
            vec3(0.012, 0.01, 0.011) * (0.6 + zumBetrachter) + vec3(0.05) * smoothstep(0.55, 0.9, woelbung) * 0.5;

          // Füllstand mit Schaumkante, dahinter der eben verlorene Teil
          vec3 c = mix(mix(leer, vec3(0.55, 0.42, 0.25) * (0.4 + 0.7 * zumBetrachter), nachlaufend), saft, voll);
          c += farbe * 1.2 * voll * smoothstep(0.012, 0.0, abs(vonMitte + zittern - jetzt)) * step(jetzt, 0.995);
          c +=
            vec3(1.0, 0.95, 0.88) *
            (smoothstep(0.16, 0.0, abs(woelbung + 0.52)) * 0.3 + smoothstep(0.1, 0.0, abs(woelbung - 0.72)) * 0.12) *
            (0.55 + 0.45 * schlieren.b) *
            mix(0.35, 1.0, voll);

          // Metallfassung außen und Steg in der Mitte
          float fassung = smoothstep(-1.0, 0.8, abstand);
          vec3 metall =
            vec3(0.34, 0.29, 0.23) * (0.35 + 0.9 * smoothstep(0.5, -1.0, hoehe / lage.w)) * (0.6 + 0.8 * schaum.b);
          c = mix(c, metall, fassung);
          float zumSteg = abs(ort.x - mitte);
          c = mix(
            c,
            vec3(0.42, 0.36, 0.27) * (0.35 + 0.9 * zumBetrachter) * (0.6 + 0.7 * schaum.b),
            1.0 - smoothstep(3.0, 4.2, zumSteg)
          );
          float ecke = dot(imBild, imBild);
          c /= max(0.35, 1.0 - ecke * 1.15);
          gl_FragColor = vec4(c, deckkraft);
        }
      `,
    }),
  );
  rohr.frustumCulled = false;
  rohr.renderOrder = 1;
  S.add(rohr);
  const affe = new T.Group();
  S.add(affe);
  let J = null,
    sz = 60,
    by = 0,
    bh = 15,
    mx = 0;
  const ruhe = {
      schw: 0.16,
      hand: 0,
      fx: -0.25,
      fz: 0.35,
      ff: -0.5,
      kx: 0,
      ky: 0,
      kz: 0,
      b1: -0.3,
      b2: 0.1,
      k1: 0.7,
      k2: 0.5,
      kl: 0,
    },
    c = { ...ruhe, hand: 1 };
  // Was das Äffchen so treibt: Dauer und Haltung nach Zeit
  const UNFUG = [
    { d: 2.4, f: (t) => ({ fz: 2.5 + Math.sin(t * 13) * 0.45, ff: -0.25, kz: 0.18, ky: 0.25 }) }, // winken
    {
      d: 2.6,
      f: (t) => ({ fz: 2.15, ff: -2.15 + Math.sin(t * 24) * 0.22, kz: -0.28 + Math.sin(t * 24) * 0.05, kx: 0.1 }),
    }, // am Kopf kratzen
    {
      d: 2.8,
      f: (t) => ({
        b1: -0.9 + Math.sin(t * 15) * 0.8,
        b2: -0.9 - Math.sin(t * 15) * 0.8,
        k1: 1.1,
        k2: 1.1,
        schw: 0.3,
        fz: 1.2 + Math.sin(t * 15) * 0.5,
      }),
    }, // strampeln
    { d: 3.2, f: (t) => ({ schw: 0.85, b1: -1.2 * Math.cos(t * 3.4), b2: -1.2 * Math.cos(t * 3.4), fz: 1.5 }) }, // weit schaukeln
    { d: 2.2, f: (t) => ({ b1: -2.15, b2: -2.15, k1: 1.9, k2: 1.9, fz: 0.7, ff: -1.7, kx: 0.45 }) }, // zusammenrollen
    { d: 2.6, f: (t) => ({ ky: Math.sin(t * 2.6) * 1.0, kx: -0.15, fx: -1.5, fz: 0.3, ff: -1.75 }) }, // Ausschau halten
    { d: 0.9, f: () => ({ kl: 0.5 }), wechsel: true },
  ];
  let tun = null,
    tz = 0,
    pau = 1.2,
    seite = 1,
    phase = 0,
    vorher = [0, 0];
  const v = new T.Vector3(),
    gelenk = (b, x, y, z) => b.rotation.set(x, y, z);
  function lauf(dt) {
    if (!J) return;
    const jetzt = [p1.hp, p2.hp],
      an = imKampf();
    if (an && (jetzt[0] < vorher[0] || jetzt[1] < vorher[1]) && state === 'fight') {
      tun = { d: 0.7, f: (t) => ({ schw: 0.55, b1: -1.5, b2: -1.3, k1: 1.7, k2: 1.6, fz: 2.3, ff: -0.6, kx: -0.2 }) };
      tz = 0;
    }
    vorher = jetzt;
    if (state === 'finish') {
      tun = {
        d: 9,
        f: (t) => ({ fz: 0.9, ff: -2.3, fx: -1.5, kx: 0.35, b1: -1.6, b2: -1.6, k1: 1.9, k2: 1.9, schw: 0.08 }),
      };
    } else if (tun && tun.d === 9) tun = null; // Augen zuhalten
    if (state === 'over' && !tun) ((tun = UNFUG[clock % 5 < 2.5 ? 0 : 2]), (tz = 0));
    if (calm) tun = null;
    if (!tun) {
      if ((pau -= dt) <= 0) {
        tun = UNFUG[(Math.random() * UNFUG.length) | 0];
        tz = 0;
        if (tun.wechsel) seite *= -1;
      }
    } else if ((tz += dt) > tun.d) {
      tun = null;
      pau = 0.8 + Math.random() * 2;
    }
    const z = { ...ruhe, ...(tun ? tun.f(tz) : {}) },
      k = 1 - Math.exp(-9 * dt);
    for (const n in c) if (n !== 'hand') c[n] += (z[n] - c[n]) * k;
    c.hand += (seite - c.hand) * (1 - Math.exp(-7 * dt));
    phase += dt * 3.4;
    const sw = calm ? 0 : Math.sin(phase) * c.schw,
      h = c.hand,
      o = 1 - Math.abs(h); // o = beide Hände greifen gerade um
    const halt = (s, fest) => {
      const q = s === 'L' ? 1 : -1,
        a = J['a' + s],
        f = J['f' + s]; // Arme: festhalten oder Quatsch machen
      gelenk(a, c.fx * (1 - fest), 0, q * (Math.PI * 0.97 * fest + c.fz * (1 - fest)));
      gelenk(f, -0.1 * fest + c.ff * (1 - fest), 0, 0);
      J['h' + s].rotation.set(0.0, 0, 0);
      J['g' + s].rotation.x = -1.05 * fest - 0.35 * (1 - fest);
      J['j' + s].rotation.x = -1.25 * fest - 0.4 * (1 - fest);
    };
    const wL = Math.min(1, Math.max(0, 0.5 + h * 0.75 + (o > 0.6 ? 0.3 : 0))),
      wR = Math.min(1, Math.max(0, 0.5 - h * 0.75 + (o > 0.6 ? 0.3 : 0)));
    halt('L', wL);
    halt('R', wR);
    gelenk(J.hips, 0, Math.sin(phase * 0.5) * 0.25 - h * 0.35, 0);
    gelenk(J.torso, 0, 0, 0);
    gelenk(J.head, c.kx + Math.sin(phase * 2) * 0.03, c.ky + h * 0.35, c.kz - sw * 0.5);
    gelenk(J.lL, c.b1 - sw * 0.5, 0, 0.12);
    gelenk(J.lR, c.b2 + sw * 0.4, 0, -0.12);
    J.sL.rotation.x = c.k1;
    J.sR.rotation.x = c.k2;
    J.tL.rotation.x = J.tR.rotation.x = 0.4;
    affe.rotation.set(0, 0, sw);
    affe.scale.setScalar(sz);
    affe.position.set(0, 0, 0);
    affe.updateMatrixWorld(true);
    const s = wL >= wR ? 'L' : 'R';
    J['g' + s].getWorldPosition(v);
    c.gx = c.gx || 0;
    affe.position.set(mx + (s === 'L' ? 6 : -6) * Math.abs(h) - v.x, -by - bh * 0.45 - v.y, -sz * 0.12 - v.z);
    const f = u.leben.value,
      a = p1.hp / LEBEN,
      b = p2.hp / LEBEN,
      q = 1 - Math.exp(-16 * dt);
    f.x += (a - f.x) * q;
    f.y += (b - f.y) * q;
    if (f.x - a < 0.004) f.x = a;
    if (f.y - b < 0.004) f.y = b;
    const r = Math.min(1, dt * 0.35);
    f.z = Math.max(f.x, f.z - r);
    f.w = Math.max(f.y, f.w - r);
  }
  return {
    bau(m) {
      const f = fighter(m, { schwebt: 0 }, 1, stoffAffe);
      f.root.removeFromParent();
      f.root.visible = true;
      for (const o of Object.values(f.m)) {
        o.castShadow = o.receiveShadow = false;
        o.renderOrder = 2;
      }
      J = f.J;
      for (const s of 'LR') J['a' + s].rotation.order = 'ZYX';
      affe.add(f.root);
    },
    umgebung() {
      S.environment = HIMMELSBILDER.nacht.spiegelung;
    },
    neu() {
      u.leben.value.set(1, 1, 1, 1);
    },
    lauf,
    groesse(w, h) {
      const kl = Math.min(w, h) < 520;
      bh = kl ? 11 : 15;
      by = kl ? 34 : 42;
      sz = kl ? 42 : 68;
      const r = Math.max(12, w * 0.018);
      mx = w / 2;
      C.right = w;
      C.bottom = -h;
      C.updateProjectionMatrix();
      u.lage.value.set(r, w - r, by, bh);
      rohr.scale.set(w, bh * 2 + 16, 1);
      rohr.position.set(w / 2, -by, 0);
    },
    bild() {
      if (!J) return;
      R.autoClear = false;
      R.clearDepth();
      R.render(S, C);
      R.autoClear = true;
    },
  };
})();
