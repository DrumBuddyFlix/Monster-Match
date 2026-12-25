/* Alles, was fliegt: Geschenkbombe, Gebiss, Flutwelle und der Fußball beim Monsterschuss.
   Jeder Kämpfer hat höchstens ein Geschoss in der Luft. Treffer zählt nur das rechnende Gerät (echt). */
const WASSER_BEID = stoff({ transparent: true, envMapIntensity: 1.5, side: T.DoubleSide });
/* hoehe = in dieser Höhe geht es los, dauer = Sekunden bis zum Verschwinden, tempo = Meter je Sekunde, klang beim Abwurf,
   steigt = Meter, die es unterwegs an Höhe gewinnt,   trifft = in dieser Lage wird der Gegner erwischt, spezial = zählt als Spezialmove, sonst als Kombination gleichen Namens.
   Das Geschenk fliegt im Bogen zu einem Ziel und explodiert dort, deshalb hat es kein eigenes Tempo. */
const GESCHOSS = {
  geschenk: { hoehe: 1.9, klang: 'wusch', spezial: true },
  gebiss: { hoehe: 1.35, dauer: 0.85, tempo: 8.5, klang: 'wusch', trifft: (foe) => !foe.duck && foe.y < 0.9 },
  flut: { hoehe: 0, dauer: 0.75, tempo: 6.8, klang: 'wasser', trifft: (foe) => foe.y < 0.45 },
  ball: {
    hoehe: 0.5,
    dauer: 0.6,
    tempo: 14,
    steigt: 0.9,
    klang: 'schuss',
    trifft: (foe) => foe.y < 0.9,
    spezial: true,
  },
};
const ARTEN = Object.keys(GESCHOSS), // feste Reihenfolge für die Übertragung
  wurf = (() => {
    const box = (x, y, z, a, b, c, ry = 0) => new T.BoxGeometry(a * 2, b * 2, c * 2).rotateY(ry).translate(x, y, z);
    const BAU = {
      geschenk: () => {
        const L = [
          [box(0, 0, 0, 0.19, 0.17, 0.19), NR.samt],
          [box(0, 0, 0, 0.196, 0.176, 0.045), NR.koenigsgold],
          [box(0, 0, 0, 0.045, 0.176, 0.196), NR.koenigsgold],
        ];
        for (const q of [1, -1])
          L.push([
            new T.TorusGeometry(0.075, 0.022, 8, 16)
              .rotateY(0.4 * q)
              .rotateZ(q * 0.6)
              .translate(q * 0.075, 0.23, 0),
            NR.koenigsgold,
          ]);
        return [buendel(L), STOFF];
      },
      gebiss: () => {
        const L = [];
        for (const q of [1, -1]) {
          L.push([
            new T.TorusGeometry(0.13, 0.034, 8, 18, PI).rotateX(-PI / 2).translate(0, q * 0.062, -0.02),
            NR.pink,
          ]);
          for (let i = 0; i < 8; i++) {
            const a = ((i + 0.5) / 8) * PI;
            L.push([
              box(Math.cos(a) * 0.135, q * 0.028, -0.02 + Math.sin(a) * 0.135, 0.017, 0.03, 0.013, PI / 2 - a),
              NR.klar,
            ]);
          }
        }
        return [buendel(L), STOFF];
      },
      flut: () => {
        const g = new T.PlaneGeometry(1.9, 1.9, 22, 12),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) / 0.95,
            u = (p.getY(i) + 0.95) / 1.9,
            h = 1 - x * x * 0.75;
          p.setXYZ(
            i,
            x * 0.95,
            u * 1.15 * h + Math.sin(x * 9) * 0.05 * u,
            -0.55 + u * 0.55 + Math.pow(u, 4) * 0.55 * h - x * x * 0.3,
          );
        }
        g.computeVertexNormals();
        return [mitStoff(g, NR.wasser), WASSER_BEID];
      },
      ball: () => [ballForm(), STOFF],
    };
    const vorrat = {},
      hol = (art, i) => {
        const k = art + i;
        if (!vorrat[k]) {
          const [g, m] = BAU[art](),
            o = (vorrat[k] = new T.Mesh(g, m));
          o.castShadow = art !== 'flut';
          o.frustumCulled = false;
          o.renderOrder = art === 'flut' ? 3 : 0;
          o.visible = false;
          scene.add(o);
        }
        return vorrat[k];
      };
    const W = [null, null],
      A = new T.Vector3();
    const BUNT = [
        [2.2, 0.25, 0.2],
        [0.25, 1.6, 0.4],
        [2.4, 1.5, 0.25],
        [0.4, 0.7, 2.4],
        [1.8, 0.4, 1.6],
      ],
      GLUT = [3.4, 1.2, 0.2],
      SCHWEIF = [1.1, 2.6, 0.5];
    function knall(p) {
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * KREIS,
          s = 2 + Math.random() * 7;
        puff({
          p: A.set(p.x, 0.4, p.z),
          vx: Math.cos(a) * s,
          vz: Math.sin(a) * s,
          vy: 2 + Math.random() * 7,
          l: 0.6 + Math.random() * 0.8,
          s: 0.07 + Math.random() * 0.09,
          c: BUNT[i % 5],
          add: i % 3 ? 1 : 0,
          g: 9,
          d: 0.8,
        });
      }
      for (let i = 0; i < 14; i++)
        puff({
          p: A.set(p.x + streu() * 0.8, 0.5 + Math.random() * 0.7, p.z + streu() * 0.8),
          vx: streu() * 3,
          vy: 1 + Math.random() * 2,
          vz: streu() * 3,
          l: 0.6 + Math.random() * 0.5,
          s: 0.5,
          w: 1.6,
          c: i % 2 ? GLUT : STAUB,
          add: i % 2,
          a: 0.8,
          d: 2,
        });
      puff({ p: A.set(p.x, 0.8, p.z), l: 0.22, s: 1.2, w: 3.4, c: [3, 1.6, 0.6], add: 1 });
      leuchte(0xffa24a, p.x, 1, p.z, 95);
      lautlos(() => ring(p, 4.2, 0.6));
      if (!calm) {
        shake = Math.max(shake, 0.5);
        blitz = Math.max(blitz, 0.16);
      }
      ton.spiel('knall');
    }
    const weg = (i) => {
      const w = W[i];
      if (w) {
        for (const a of ARTEN) if (vorrat[a + i]) vorrat[a + i].visible = false;
        W[i] = null;
      }
    };
    return {
      von: (f) => W[nrVon(f)],
      tausch(f, n) {
        for (const w of W) if (w && w.by === f) w.by = n;
      },
      los(f, art, ziel) {
        const i = nrVon(f),
          dir = richtungVon(f);
        weg(i);
        const L = Math.min(5.5, Math.max(1.3, Math.hypot(ziel.x - f.pos.x, ziel.z - f.pos.z))),
          w = (W[i] = {
            art,
            t: 0,
            by: f,
            wert: f.wert,
            s: f.pos.clone().addScaledVector(achse, dir * 0.5),
            p: new T.Vector3(),
            r: achse.clone().multiplyScalar(dir),
          });
        w.z = art === 'geschenk' ? f.pos.clone().addScaledVector(achse, dir * L) : null;
        w.s.y = GESCHOSS[art].hoehe;
        w.p.copy(w.s);
        w.T = GESCHOSS[art].dauer || 0.42 + L * 0.05;
        melde('G', f.pos, ziel.x, ziel.z, i + 1, ARTEN.indexOf(art));
        if (!bot) ton.spiel(GESCHOSS[art].klang);
      },
      treffer(f) {
        const i = nrVon(f);
        if (W[i] && W[i].art === 'flut') strahl.spritz(W[i].p, 24, 4);
        weg(i);
      },
      schritt(dt, echt) {
        for (let i = 0; i < 2; i++) {
          const w = W[i];
          if (!w) continue;
          w.t += dt;
          const f = w.by,
            foe = gegnerVon(f),
            q = Math.min(1, w.t / w.T);
          if (w.art === 'geschenk') {
            w.p.lerpVectors(w.s, w.z, q);
            w.p.y = GESCHOSS.geschenk.hoehe * (1 - q) + 0.17 * q + Math.sin(PI * q) * 1.15;
            if (q >= 1 && w.t > w.T + 0.1) {
              const p = w.p.clone();
              weg(i);
              if (!bot) knall(p);
              if (
                echt &&
                aktiv() &&
                foe.y < 1.2 &&
                frei(foe) &&
                Math.hypot(foe.pos.x - p.x, foe.pos.z - p.z) < 1.5 + (foe.rig.radius - NORMALER_RADIUS)
              )
                trefferAuf(foe, f, 'spezial', null, w.wert);
            }
            continue;
          }
          const { hoehe, tempo, steigt = 0, trifft, spezial } = GESCHOSS[w.art];
          w.p.addScaledVector(w.r, dt * tempo);
          w.p.y = hoehe + steigt * q;
          const nah = (foe.pos.x - w.p.x) * w.r.x + (foe.pos.z - w.p.z) * w.r.z,
            quer = Math.abs((foe.pos.x - w.p.x) * w.r.z - (foe.pos.z - w.p.z) * w.r.x);
          if (
            echt &&
            aktiv() &&
            nah < 0.55 &&
            nah > -0.4 &&
            quer < 0.8 &&
            (spezial ? frei : treffbar)(foe) &&
            trifft(foe)
          ) {
            melde('H', w.p, i + 1);
            if (w.art === 'flut') {
              if (!bot) strahl.spritz(w.p, 24, 4);
              if (!foe.block) foe.nass = 4;
            }
            weg(i);
            if (spezial) trefferAuf(foe, f, 'spezial', null, w.wert);
            else trefferAuf(foe, f, MOVE[w.art].kombo, MOVE[w.art], w.wert);
            continue;
          }
          if (q >= 1) weg(i);
        }
      },
      // Nur Anblick: Lage der Geschosse, Funken und Leuchten der Kombinationen
      lauf() {
        if (bot) return;
        [p1, p2].forEach((f, i) => {
          if (!f || !imKampf()) return;
          const w = W[i],
            m = f.move;
          if (m === MOVE.geschenkbombe && f.mt > 0.34 && f.mt < m.at && !w) {
            const o = hol('geschenk', i);
            o.visible = true;
            f.root.updateMatrixWorld(true);
            f.J.gR.localToWorld(o.position.set(0, -0.12, 0.1));
            o.rotation.set(0.3, time * 2, 0);
            o.scale.setScalar(Math.min(1, (f.mt - 0.34) * 7));
          } else if (!w && vorrat['geschenk' + i]) vorrat['geschenk' + i].visible = false;
          if (w) {
            const o = hol(w.art, i),
              y = Math.atan2(w.r.x, w.r.z);
            o.visible = true;
            o.scale.setScalar(1);
            o.position.copy(w.p);
            if (w.art === 'geschenk') {
              o.rotation.set(w.t * 9, w.t * 5, 0);
              if (w.t > w.T) o.scale.setScalar(1.25);
              puff({
                p: w.p,
                vx: streu(),
                vy: 0.4,
                vz: streu(),
                l: 0.35,
                s: 0.08,
                c: BUNT[(Math.random() * 5) | 0],
                add: 1,
              });
            } else if (w.art === 'gebiss') {
              o.rotation.set(Math.sin(w.t * 30) * 0.35, y, 0, 'YXZ');
              o.scale.set(1.15, 1.15 * (1 + 0.5 * Math.abs(Math.sin(w.t * 24))), 1.15);
            } else if (w.art === 'ball') {
              o.rotation.set(w.t * 30, y, 0, 'YXZ');
              for (let j = 0; j < 3; j++)
                puff({
                  p: A.copy(o.position).addScaledVector(w.r, -0.15 - j * 0.12),
                  vx: streu() * 0.6,
                  vy: streu() * 0.6,
                  vz: streu() * 0.6,
                  l: 0.3,
                  s: 0.2 - j * 0.03,
                  w: 0.1,
                  c: SCHWEIF,
                  add: 1,
                  a: 0.7,
                });
            } else {
              const e = Math.min(1, w.t * 6) * Math.min(1, (w.T - w.t) * 5);
              o.rotation.set(0, y, 0);
              o.scale.set(1.15, Math.max(0.01, e * 1.1), 1);
              for (let j = 0; j < 3; j++)
                puff({
                  p: A.set(w.p.x + w.r.z * streu() * 1.7, 1.05 * e, w.p.z - w.r.x * streu() * 1.7),
                  vx: w.r.x * 4 + streu() * 2,
                  vy: 1 + Math.random() * 2,
                  vz: w.r.z * 4 + streu() * 2,
                  l: 0.35 + Math.random() * 0.3,
                  s: 0.06 + Math.random() * 0.08,
                  c: j ? TROPFEN : GISCHT,
                  a: 0.9,
                  g: 9,
                });
            }
          }
          bewegungsFunken(f);
        });
      },
      weg() {
        weg(0);
        weg(1);
      },
    };
  })();
