/* ========== FUNKEN DER BEWEGUNGEN ==========
   Leuchten und Staub, solange eine Kombination oder ein Rammstoß läuft. Reine Anzeige.
   f = Figur, t = Sekunden in der Bewegung, m = die Bewegung, dir = Blickrichtung entlang der achse */
const bewegungsFunken = (() => {
  const A = V3(),
    B = V3(),
    BLAU = [0.5, 1.6, 3.6];
  const FUNKEN = {
    rammen(f, t, m, dir) {
      if (t < 1.3)
        for (let j = 0; j < 2; j++)
          puff(
            t < m.at
              ? {
                  p: A.set(f.pos.x + streu() * 1.1, 0.15 + Math.random() * 1.7, f.pos.z + streu() * 1.1),
                  vy: 1.4,
                  l: 0.35,
                  s: 0.07,
                  c: [2.6, 1.7, 0.4],
                  add: 1,
                }
              : {
                  p: A.set(f.pos.x + streu() * 0.7, 0.12 + Math.random() * (j ? 1.6 : 0.1), f.pos.z + streu() * 0.7),
                  vx: -achse.x * dir * 3,
                  vy: 0.6,
                  vz: -achse.z * dir * 3,
                  l: 0.45,
                  s: 0.26,
                  w: 0.6,
                  c: j ? [2.4, 1.4, 0.3] : STAUB,
                  add: j,
                  a: 0.6,
                },
          );
    },

    faust(f, t, m, dir) {
      if (t < 0.8) {
        f.J.gR.localToWorld(A.set(0, -0.05, 0));
        if (t < 0.52)
          for (let j = 0; j < 2; j++) {
            const a = Math.random() * KREIS,
              r = 0.35 + Math.random() * 0.4;
            puff({
              p: B.set(A.x + Math.cos(a) * r, A.y + streu() * r * 1.6, A.z + Math.sin(a) * r),
              vx: -Math.cos(a) * r * 4.5,
              vz: -Math.sin(a) * r * 4.5,
              l: 0.22,
              s: 0.07,
              c: BLAU,
              add: 1,
            });
          }
        puff({ p: A, l: 0.13, s: 0.18 + t * 0.55, c: t < 0.52 ? BLAU : [1.6, 2.4, 3.4], add: 1 });
        if (t >= 0.52)
          for (let j = 0; j < 3; j++)
            puff({
              p: A,
              vx: -achse.x * dir * 3 + streu() * 2,
              vy: streu() * 2,
              vz: -achse.z * dir * 3 + streu() * 2,
              l: 0.25 + Math.random() * 0.2,
              s: 0.16,
              w: 0.2,
              c: BLAU,
              add: 1,
            });
        einschlag.color.setHex(0x5ab4ff);
        einschlag.position.copy(A);
        einschlag.intensity = Math.max(einschlag.intensity, 8 + t * 22);
      }
    },

    wirbel(f, t) {
      if (t > 0.14 && t < 0.6) {
        f.J.tR.localToWorld(A.set(0, -0.05, 0.18));
        for (let j = 0; j < 2; j++)
          puff({
            p: A,
            vx: streu(),
            vy: streu(),
            vz: streu(),
            l: 0.2,
            s: 0.24,
            w: -0.1,
            c: f.rig.welle ? TROPFEN : [1.9, 0.85, 0.25],
            add: f.rig.welle ? 0 : 1,
            a: 0.8,
          });
      }
    },

    haar(f, t, m) {
      if (f.wirbelW && t < m.dreh[1]) {
        const a = f.root.rotation.y + f.wirbelW + PI,
          r = m === MOVE.haar ? 1.15 : 0.95;
        puff({
          p: A.set(f.pos.x + Math.sin(a) * r, 1.35 + streu() * 0.3, f.pos.z + Math.cos(a) * r),
          l: 0.22,
          s: 0.3,
          w: 0.2,
          c: m === MOVE.haar ? [1.3, 0.35, 0.7] : [1.5, 1.1, 0.6],
          add: 1,
          a: 0.7,
        });
      }
    },

    sturm(f, t, m, dir) {
      if (t > 0.5 && t < 0.78)
        for (let j = 0; j < 6; j++)
          puff({
            p: A.set(
              f.pos.x + achse.x * dir * 0.6 + achse.z * streu() * 1.6,
              0.4 + Math.random() * 1.6,
              f.pos.z + achse.z * dir * 0.6 - achse.x * streu() * 1.6,
            ),
            vx: achse.x * dir * (9 + Math.random() * 5),
            vy: streu() * 2,
            vz: achse.z * dir * (9 + Math.random() * 5),
            l: 0.35 + Math.random() * 0.25,
            s: 0.28,
            w: 0.7,
            c: j % 2 ? STAUB : [0.42, 0.4, 0.38],
            a: 0.6,
            d: 1.5,
          });
    },

    bauch(f, t) {
      if (t > 0.25 && t < 0.6)
        puff({
          p: A.set(f.pos.x + streu() * 0.5, 0.12, f.pos.z + streu() * 0.5),
          vy: 0.8,
          l: 0.5,
          s: 0.25,
          w: 0.6,
          c: STAUB,
          a: 0.6,
        });
    },

    ranken(f, t) {
      if (t > 0.36 && t < 0.62)
        for (const n of ['vL', 'vR']) {
          f.J[n].localToWorld(A.set(0, 0.55, 0));
          puff({ p: A, l: 0.24, s: 0.16, c: SAFT, add: 1 });
        }
    },

    // Beide Schuhe schlagen auf: Staubkranz und ein Ruck
    stampfer(f, t) {
      if (t < 0.5 || t > 0.62) return;
      for (let j = 0; j < 8; j++) {
        const a = Math.random() * KREIS;
        puff({
          p: A.set(f.pos.x + Math.cos(a) * 0.5, 0.1, f.pos.z + Math.sin(a) * 0.5),
          vx: Math.cos(a) * 4,
          vy: 0.8,
          vz: Math.sin(a) * 4,
          l: 0.5,
          s: 0.25,
          w: 0.7,
          c: STAUB,
          a: 0.6,
          d: 2,
        });
      }
      if (!calm) shake = Math.max(shake, 0.16);
    },

    stockschlag(f, t) {
      if (t > 0.62 && t < 1.15) {
        for (const l of [-0.75, -0.45]) {
          f.J.hR.localToWorld(A.set(-0.1, l, 0.045));
          puff({ p: A, l: 0.2, s: 0.26, c: [2.6, 1.3, 0.35], add: 1, a: 0.9 });
        }
      }
    },
  };
  FUNKEN.sack = FUNKEN.haar;
  const zuMove = new Map(Object.entries(FUNKEN).map(([name, zeige]) => [MOVE[name], zeige]));

  return (f) => {
    const zeige = zuMove.get(f.move);
    if (!zeige) return;
    f.root.updateMatrixWorld(true);
    zeige(f, f.mt, f.move, richtungVon(f));
  };
})();
