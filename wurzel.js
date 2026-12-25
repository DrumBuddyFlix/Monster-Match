/* Wurzelkanone: sechs Wurzelspeere aus den Tentakeln, beim Treffer schießen Ranken aus dem Boden und packen zu */
const wurzel = (() => {
  const bau = () => {
    const rohr = (pts, r0, U, W) => {
      const k = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
        g = new T.TubeGeometry(k, U, 1, W),
        P = g.attributes.position,
        M = k.getSpacedPoints(U);
      for (let i = 0; i <= U; i++) {
        const t = i / U,
          r = r0 * (1 - t * 0.97) * (1 + 0.22 * Math.sin(i * 2.4));
        for (let j = 0; j <= W; j++) {
          const n = i * (W + 1) + j,
            m = M[i];
          P.setXYZ(n, m.x + (P.getX(n) - m.x) * r, m.y + (P.getY(n) - m.y) * r, m.z + (P.getZ(n) - m.z) * r);
        }
      }
      g.computeVertexNormals();
      return mitStoff(g, NR.ranke);
    };
    const mesh = (g, n) => {
      const m = new T.InstancedMesh(g, STOFF, n);
      m.castShadow = true;
      m.frustumCulled = false;
      m.visible = false;
      scene.add(m);
      return m;
    };
    const speer = mesh(
      rohr(
        [
          [0, 0, -1.25],
          [0.07, 0.05, -0.8],
          [-0.06, -0.05, -0.35],
          [0.05, 0.04, 0.1],
          [0, 0, 0.75],
        ],
        0.085,
        20,
        7,
      ),
      6,
    );
    const NK = 11,
      kaefig = mesh(
        rohr(
          [
            [0, -0.1, 0],
            [0.16, 0.45, 0.1],
            [-0.1, 1.0, 0.24],
            [0.05, 1.5, 0.02],
            [0.2, 1.85, -0.34],
            [-0.02, 1.95, -0.62],
          ],
          0.095,
          26,
          7,
        ),
        NK,
      );
    const O = new T.Object3D(),
      dir = new T.Vector3(),
      ab = [...Array(6)].map(() => new T.Vector3()),
      q = new T.Vector3(),
      ka = new T.Vector3();
    let s = -1,
      weit = 0,
      k = -1;
    return {
      // from: Kämpfer; Spitzen der Tentakel sind die Mündungen
      schuss(f, x, z) {
        dir.set(x, 0, z).normalize();
        s = 0;
        weit = 6;
        f.root.updateMatrixWorld(true);
        ab.forEach((a, i) => {
          const b = f.J[i < 3 ? 'vL' : 'vR'];
          a.set((i < 3 ? 1 : -1) * (-0.12 + 0.17 * (i % 3)), 0.55, 0);
          b.localToWorld(a);
        });
        speer.visible = true;
      },
      stopp(w) {
        weit = w;
      },
      fang(p) {
        ka.copy(p);
        k = 0;
        kaefig.visible = true;
      },
      // Wer sich befreit, steht nicht länger im Käfig: Die Ranken ziehen sich gleich zurück
      loese() {
        if (k >= 0) k = Math.max(k, 1.35);
      },
      weg() {
        s = k = -1;
        speer.visible = kaefig.visible = false;
      },
      lauf(dt) {
        if (s >= 0) {
          s += dt;
          let an = false;
          for (let i = 0; i < 6; i++) {
            const w = Math.max(0, (s - i * 0.045) * 11),
              a = ab[i],
              los = s > i * 0.045 && w < weit + (i % 3) * 0.12;
            an = an || w < weit + 0.4;
            const t = Math.min(1, w / 2.6);
            q.copy(a).addScaledVector(dir, w);
            q.y += (1.15 + ((i % 3) - 1) * 0.22 - a.y) * t;
            O.position.copy(q);
            O.rotation.set(0, Math.atan2(dir.x, dir.z), 0, 'YXZ');
            O.rotateX((a.y - 1.15) * 0.32 * (1 - t));
            O.rotateZ(s * 16 + i);
            O.scale.setScalar(los ? 0.8 + 0.4 * Math.min(1, w) : 0);
            O.updateMatrix();
            speer.setMatrixAt(i, O.matrix);
            if (los && Math.random() < dt * 70)
              puff({
                p: q,
                vx: streu() * 0.6,
                vy: streu() * 0.6,
                vz: streu() * 0.6,
                l: 0.4 + Math.random() * 0.3,
                s: 0.12,
                w: 0.3,
                c: [0.05, 0.16, 0.02],
                a: 0.7,
              });
          }
          speer.instanceMatrix.needsUpdate = true;
          if (!an) {
            s = -1;
            speer.visible = false;
          }
        }
        if (k >= 0) {
          k += dt;
          const e = k < 0.22 ? 1 - Math.pow(1 - k / 0.22, 3) : k > 1.35 ? Math.max(0, 1 - (k - 1.35) / 0.45) : 1;
          for (let i = 0; i < NK; i++) {
            const a = (i / NK) * KREIS + 0.3,
              r = 0.8 + (i % 3) * 0.1,
              h = (0.72 + ((i * 7) % 5) * 0.1) * Math.min(1, Math.max(0, e * 1.25 - (i % 4) * 0.06));
            O.position.set(ka.x + Math.sin(a) * r, -0.05, ka.z + Math.cos(a) * r);
            O.rotation.set(Math.sin(k * 30 + i) * 0.03 * (k < 0.5 ? 1 : 0.2), a, 0, 'YXZ');
            O.scale.set(1.1, Math.max(0.001, h), e > 0.01 ? 1.05 : 0.001);
            O.updateMatrix();
            kaefig.setMatrixAt(i, O.matrix);
          }
          kaefig.instanceMatrix.needsUpdate = true;
          if (k > 1.8) {
            k = -1;
            kaefig.visible = false;
          }
        }
      },
    };
  };
  // Jeder Spieler hat seine eigenen Wurzeln, auch wenn zwei Pflanzen kämpfen
  const W = [bau(), bau()],
    von = (f) => W[nrVon(f)];
  return {
    schuss: (f, x, z) => von(f).schuss(f, x, z),
    stopp: (f, w) => von(f).stopp(w),
    fang: (f, p) => von(f).fang(p),
    weg() {
      W.forEach((w) => w.weg());
    },
    lauf(dt) {
      W.forEach((w, i) => {
        const opfer = SPIELER()[1 - i];
        if (opfer && !gefangen(opfer)) w.loese();
        w.lauf(dt);
      });
    },
  };
})();
