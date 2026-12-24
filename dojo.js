/* Das Dojo: Raum mit Tatami, Papierwänden und Laternen, dazu das Training mit den Kombinationen.
   Der Raum wird erst beim ersten Besuch gebaut. */
const dojo = (() => {
  const H = 7.6,
    HOCH2 = 4.3,
    A = new T.Vector3();
  let raum = null,
    waende = [],
    wehrt = false,
    zahl = {},
    ruhe = 0,
    letzte = [],
    schaden = 0,
    seit = 9;
  const box = (x, y, z, a, b, c) => new T.BoxGeometry(a, b, c).translate(x, y, z);
  // Schriftzeichen als Pinselstriche (Einheitsquadrat, y nach oben), damit keine Schriftart geladen werden muss
  const ZEICHEN = {
    kraft: [
      [
        [0.18, 0.68],
        [0.8, 0.68],
        [0.78, 0.3],
        [0.66, 0.08],
        [0.55, 0.16],
      ],
      [
        [0.48, 0.95],
        [0.46, 0.55],
        [0.32, 0.22],
        [0.1, 0.05],
      ],
    ],
    herz: [
      [
        [0.14, 0.52],
        [0.08, 0.25],
      ],
      [
        [0.3, 0.6],
        [0.32, 0.22],
        [0.5, 0.1],
        [0.74, 0.14],
        [0.76, 0.34],
      ],
      [
        [0.46, 0.8],
        [0.56, 0.62],
      ],
      [
        [0.78, 0.62],
        [0.92, 0.38],
      ],
    ],
    wasser: [
      [
        [0.5, 0.96],
        [0.5, 0.08],
        [0.4, 0.16],
      ],
      [
        [0.12, 0.66],
        [0.4, 0.66],
        [0.12, 0.2],
      ],
      [
        [0.84, 0.78],
        [0.58, 0.56],
      ],
      [
        [0.55, 0.56],
        [0.92, 0.12],
      ],
    ],
    feuer: [
      [
        [0.22, 0.68],
        [0.3, 0.46],
      ],
      [
        [0.82, 0.74],
        [0.66, 0.5],
      ],
      [
        [0.5, 0.96],
        [0.48, 0.48],
        [0.1, 0.05],
      ],
      [
        [0.5, 0.46],
        [0.92, 0.06],
      ],
    ],
    berg: [
      [
        [0.5, 0.92],
        [0.5, 0.14],
      ],
      [
        [0.16, 0.62],
        [0.16, 0.12],
        [0.84, 0.12],
      ],
      [
        [0.84, 0.62],
        [0.84, 0.08],
      ],
    ],
    baum: [
      [
        [0.1, 0.68],
        [0.9, 0.68],
      ],
      [
        [0.5, 0.96],
        [0.5, 0.04],
      ],
      [
        [0.48, 0.66],
        [0.1, 0.22],
      ],
      [
        [0.52, 0.66],
        [0.92, 0.2],
      ],
    ],
    mensch: [
      [
        [0.52, 0.94],
        [0.44, 0.52],
        [0.08, 0.06],
      ],
      [
        [0.48, 0.56],
        [0.92, 0.06],
      ],
    ],
    gross: [
      [
        [0.1, 0.64],
        [0.9, 0.64],
      ],
      [
        [0.5, 0.95],
        [0.46, 0.55],
        [0.1, 0.05],
      ],
      [
        [0.5, 0.6],
        [0.92, 0.05],
      ],
    ],
  };
  const strich = (P, g, x, y, z) => {
    const k = new T.CatmullRomCurve3(
        P.map((p) => new T.Vector3((p[0] - 0.5) * g + x, (p[1] - 0.5) * g + y, z)),
        false,
        'catmullrom',
        0.25,
      ),
      n = 22,
      q = k.getPoints(n),
      v = [],
      o = new T.Vector2();
    for (let i = 0; i <= n; i++) {
      const a = q[Math.max(0, i - 1)],
        b = q[Math.min(n, i + 1)];
      o.set(-(b.y - a.y), b.x - a.x).normalize();
      const w = g * 0.062 * (1.15 - 0.75 * Math.pow(i / n, 2.2)) * (0.95 + 0.12 * Math.sin(i * 0.6 + x * 9));
      v.push([q[i].x + o.x * w, q[i].y + o.y * w, q[i].x - o.x * w, q[i].y - o.y * w]);
    }
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = v[i],
        b = v[i + 1];
      p.push(
        a[0],
        a[1],
        z,
        a[2],
        a[3],
        z,
        b[0],
        b[1],
        z,
        b[0],
        b[1],
        z,
        a[2],
        a[3],
        z,
        b[2],
        b[3],
        z,
        a[0],
        a[1],
        z,
        b[0],
        b[1],
        z,
        a[2],
        a[3],
        z,
        b[0],
        b[1],
        z,
        b[2],
        b[3],
        z,
        a[2],
        a[3],
        z,
      );
    }
    const h = new T.BufferGeometry();
    h.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    h.computeVertexNormals();
    const N = h.attributes.normal;
    for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 0, 1);
    return h;
  };
  function bau() {
    raum = new T.Group();
    scene.add(raum);
    const boden = new T.Mesh(mitStoff(new T.PlaneGeometry(H * 2, H * 2).rotateX(-PI / 2), NR.tatami), STOFF);
    boden.receiveShadow = true;
    raum.add(boden);
    const dach = [];
    for (const x of [-4.6, 0, 4.6]) dach.push([box(x, HOCH2 + 0.55, 0, 0.26, 0.34, H * 2), NR.holz]);
    for (const z of [-3.8, 3.8]) dach.push([box(0, HOCH2 + 0.85, z, H * 2, 0.26, 0.24), NR.holz]);
    raum.add(new T.Mesh(buendel(dach), STOFF));
    const namen = Object.keys(ZEICHEN);
    for (let w = 0; w < 4; w++) {
      const L = [],
        z = 0,
        n = 6,
        b = (H * 2) / n; // eine Wand: sechs Schiebetüren mit Papier
      L.push(
        [box(0, 0.12, z, H * 2, 0.24, 0.22), NR.holz],
        [box(0, 3.05, z, H * 2, 0.2, 0.24), NR.holz],
        [box(0, HOCH2 + 0.18, z, H * 2, 0.36, 0.26), NR.holz],
        [box(0, 3.72, z - 0.05, H * 2, 1.2, 0.04), NR.altehaut],
      );
      for (let i = 0; i <= n; i++)
        L.push([box(-H + i * b, HOCH2 / 2, z + 0.02, i % 2 ? 0.1 : 0.24, HOCH2, i % 2 ? 0.14 : 0.26), NR.holz]);
      for (let i = 0; i < n; i++) {
        const x = -H + (i + 0.5) * b;
        L.push(
          [box(x, 1.68, z - 0.03, b - 0.08, 2.6, 0.03), NR.papier],
          [box(x, 0.52, z + 0.02, b - 0.1, 0.56, 0.06), NR.holz],
        );
        const zeichen = i % 2 === w % 2;
        for (const q of zeichen ? [-0.5, 0.5] : [-0.5, -0.25, 0, 0.25, 0.5])
          L.push([box(x + q * (b - 0.16), 1.86, z + 0.02, 0.035, 2.2, 0.035), NR.holz]);
        for (let j = 0; j < (zeichen ? 2 : 6); j++)
          L.push([box(x, zeichen ? 0.84 + j * 2.06 : 0.84 + j * 0.41, z + 0.02, b - 0.12, 0.035, 0.035), NR.holz]);
        if (zeichen)
          for (const s of ZEICHEN[namen[(w * 3 + (i >> 1)) % namen.length]])
            L.push([strich(s, 1.55, x, 1.92, z + 0.012), NR.fell]);
      }
      for (const x of [-3.4, 3.4]) {
        L.push(
          [new T.SphereGeometry(0.34, 18, 14).scale(1, 1.22, 1).translate(x, 3.0, 0.95), NR.laterne],
          [new T.CylinderGeometry(0.16, 0.16, 0.08, 14).translate(x, 3.44, 0.95), NR.holz],
          [new T.CylinderGeometry(0.16, 0.16, 0.08, 14).translate(x, 2.56, 0.95), NR.holz],
          [box(x, 3.9, 0.95, 0.02, 0.9, 0.02), NR.pupille],
          [box(x, HOCH2 + 0.1, 0.5, 0.07, 0.07, 1.1), NR.holz],
        );
      }
      const g = new T.Group(),
        m = new T.Mesh(buendel(L), STOFF);
      m.receiveShadow = true;
      g.add(m);
      g.rotation.y = (w * PI) / 2;
      g.position.set(-Math.sin((w * PI) / 2) * H, 0, -Math.cos((w * PI) / 2) * H);
      raum.add(g);
      waende.push(g);
    }
    // Waffenständer, Gong und Vasen in den Ecken
    const E = [];
    for (const [x, z] of [
      [-6.4, -6.4],
      [6.4, -6.4],
      [-6.4, 6.4],
      [6.4, 6.4],
    ]) {
      E.push([
        new T.LatheGeometry(
          [
            [0, 0],
            [0.22, 0],
            [0.4, 0.35],
            [0.34, 0.72],
            [0.14, 0.92],
            [0.2, 1.02],
            [0.17, 1.02],
            [0.1, 0.92],
          ].map((p) => new T.Vector2(...p)),
          20,
        ).translate(x, 0, z),
        NR.saft,
      ]);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        E.push(
          [
            new T.CylinderGeometry(0.018, 0.028, 1.5, 6)
              .rotateX(Math.cos(a) * 0.16)
              .rotateZ(Math.sin(a) * 0.16)
              .translate(x - Math.sin(a) * 0.12, 1.65, z + Math.cos(a) * 0.12),
            NR.ranke,
          ],
          [
            new T.SphereGeometry(0.12, 8, 6)
              .scale(1, 0.35, 0.6)
              .rotateY(a)
              .translate(x - Math.sin(a) * 0.3, 2.1 + i * 0.06, z + Math.cos(a) * 0.3),
            NR.blatt,
          ],
        );
      }
    }
    const e = new T.Mesh(buendel(E), STOFF);
    e.castShadow = e.receiveShadow = true;
    raum.add(e);
  }
  function ortWechsel(o) {
    ort = o;
    const da = o === 'dojo';
    if (da && !raum) bau();
    if (raum) raum.visible = da;
    arena.visible = !da;
    kuppel.visible = !da;
    stimmung(o);
    body.dataset.ort = o;
  }
  /* Trainingstafel: eine Übung nach der anderen, nach drei gelungenen Versuchen geht es weiter. Auf großen Bildschirmen stehen alle da. */
  const PFEIL = { fwd: '▶', back: '◀', up: '▲', down: '▼' },
    TASTE = {
      left: '◀',
      right: '▶',
      up: '▲',
      down: '▼',
      punch: 'Schlag',
      kick: 'Tritt',
      block: 'Block',
      step: 'Ausweichen',
      special: 'Spezial',
    },
    GESCHAFFT = 3;
  let uebungen = [],
    nr = 0,
    weiterIn = 0,
    liste = true;
  try {
    liste = localStorage.getItem('mm-liste') !== '0';
  } catch {}
  const listeBild = () => {
    $('training').dataset.liste = liste ? 'ganz' : 'kurz';
    $('listeAn').textContent = liste ? 'Einklappen' : 'Alle Tricks';
    $('listeAn').setAttribute('aria-expanded', liste);
    zeigeTipp();
  };
  // In der vollen Liste wäre die Erklärung nur im Weg
  const zeigeTipp = () => ($('taste').textContent = liste ? '' : uebungen[nr]?.tipp || '');
  const sammle = (w) => [
    ...KOMBOS.map((k) => ({
      id: k.id,
      name: k.name || w.eigen.name,
      tipp: k.tipp,
      zeichen: k.folge.map((r) => PFEIL[r]),
      taste: TASTE[k.taste],
    })),
    { id: 'sp', name: w.spezial, tipp: 'Geht, sobald die Mitte leuchtet.', zeichen: [], taste: 'Spezial' },
    {
      id: 'frei',
      name: 'Befreiung',
      tipp: 'Stell den Gegner auf aktiv und drücke, wenn du getroffen wirst.',
      zeichen: [],
      taste: 'Ausweichen',
    },
  ];
  const zeile = (u) =>
    `<li data-id="${u.id}"><b>${u.name}</b><span>${u.zeichen.map((z) => `<i>${z}</i>`).join('')}${u.taste ? `<i class="t">${u.taste}</i>` : ''}</span><em></em></li>`;
  const knopf = () => {
    $('gegenwehr').textContent = wehrt ? 'Gegner aktiv' : 'Gegner still';
  };
  function zeige(n) {
    nr = (n + uebungen.length) % uebungen.length;
    weiterIn = 0;
    [...$('uebung').children].forEach((l, i) => l.classList.toggle('jetzt', i === nr));
    zeigeTipp();
  }
  return {
    ortWechsel,
    an() {
      zahl = {};
      letzte = [];
      schaden = 0;
      uebungen = sammle(p1.wert);
      $('uebung').innerHTML = uebungen.map(zeile).join('');
      knopf();
      listeBild();
      zeige(0);
    },
    listeUmschalten() {
      liste = !liste;
      listeBild();
      try {
        localStorage.setItem('mm-liste', liste ? '1' : '0');
      } catch {}
    },
    umschalten() {
      wehrt = !wehrt;
      knopf();
    },
    get wehrt() {
      return wehrt;
    },
    blaettern(n) {
      zeige(nr + n);
    },
    taste(k, p) {
      if (p) return;
      letzte.push(TASTE[k]);
      if (letzte.length > 5) letzte.shift();
      $('taste').textContent = letzte.join('  ');
    },
    gemacht(f, id) {
      if (ort !== 'dojo' || f !== p1 || state !== 'fight') return;
      const i = uebungen.findIndex((u) => u.id === id),
        l = $('uebung').children[i];
      if (!l) return;
      zahl[id] = (zahl[id] || 0) + 1;
      l.lastElementChild.textContent = zahl[id] + '×';
      l.classList.add('ok');
      l.classList.remove('blink');
      void l.offsetWidth;
      l.classList.add('blink');
      ton.spiel('gut');
      if (i === nr && zahl[id] === GESCHAFFT) weiterIn = 1.4;
    },
    // Im Training geht niemand K.o.
    treffer(t, by, n) {
      if (ort !== 'dojo') return;
      t.hp = Math.max(1, t.hp);
      ruhe = 2;
      if (by === p1) {
        schaden = seit < 1.6 ? schaden + n : n;
        seit = 0;
        $('taste').textContent = schaden + ' Schaden';
      }
    },
    schritt(dt) {
      if (weiterIn > 0 && (weiterIn -= dt) <= 0) zeige(nr + 1);
      ruhe -= dt;
      seit += dt;
      if (ruhe < 0) for (const f of [p1, p2]) if (f.hp < LEBEN) f.hp = Math.min(LEBEN, Math.ceil(f.hp + 60 * dt));
      if (!p1.move) p1.meter = 100;
    },
    bild() {
      if (ort !== 'dojo' || !raum) return;
      for (const g of waende) {
        A.copy(g.position).negate().normalize();
        g.visible = (cam.position.x - g.position.x) * A.x + (cam.position.z - g.position.z) * A.z > 0.3;
      }
    },
  };
})();
