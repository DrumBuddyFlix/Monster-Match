/* Wasserstrahl aus dem Dreizack: schleudert den Gegner in eine Pfütze, danach ist er eine Weile klatschnass */
const TROPFEN = [0.3, 0.62, 0.74],
  GISCHT = [0.72, 0.88, 0.95],
  strahl = (() => {
    const rohr = (r0, W, ph) => {
      const g = new T.CylinderGeometry(1, 1, 1, W, 34, true).rotateX(Math.PI / 2).translate(0, 0, 0.5),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i),
          a = Math.atan2(p.getY(i), p.getX(i)),
          r =
            r0 *
            (0.42 + 0.58 * Math.min(1, z * 4)) *
            (1 + 0.24 * Math.sin(a * 3 + z * 26 + ph) + 0.1 * Math.sin(a * 5 - z * 47));
        p.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, z * 6);
      }
      g.computeVertexNormals();
      return mitStoff(g, NR.strahl);
    };
    const teil = (g, o) => {
        const m = new T.Mesh(g, WASSER);
        m.frustumCulled = false;
        m.visible = false;
        m.renderOrder = o;
        scene.add(m);
        return m;
      },
      kern = teil(rohr(0.085, 12, 1), 3),
      huelle = teil(rohr(0.19, 16, 0), 4);
    const lachen = [0, 1].map(() => {
      const m = new T.Mesh(mitStoff(new T.CircleGeometry(1.75, 56).rotateX(-Math.PI / 2), NR.pfuetze), WASSER);
      m.position.y = 0.035;
      m.receiveShadow = true;
      m.visible = false;
      m.renderOrder = 0;
      scene.add(m);
      return { m, t: 0, f: null };
    });
    const nasse = [stoff(), stoff()],
      A = new T.Vector3(),
      B = new T.Vector3(),
      C = new T.Vector3();
    const spitze = (f, v) => f.J.hR.localToWorld(v.set(-1.0, f.rig.dreizack[1] - 0.02, f.rig.dreizack[2]));
    const spritz = (p, n, k, h = 1) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * KREIS,
          s = k * (0.3 + Math.random() * 0.9);
        puff({
          p: B.set(p.x + Math.cos(a) * 0.25, p.y, p.z + Math.sin(a) * 0.25),
          vx: Math.cos(a) * s,
          vz: Math.sin(a) * s,
          vy: h * (1.5 + Math.random() * 4),
          l: 0.4 + Math.random() * 0.5,
          s: 0.05 + Math.random() * 0.1,
          w: 0.05,
          c: i % 3 ? TROPFEN : GISCHT,
          a: 0.95,
          g: 11,
          d: 0.4,
        });
      }
      for (let i = 0; i < n / 5; i++)
        puff({
          p: B.set(p.x + streu() * 0.7, p.y + Math.random() * 0.5, p.z + streu() * 0.7),
          vx: streu() * k * 0.7,
          vy: 0.6 + Math.random(),
          vz: streu() * k * 0.7,
          l: 0.5 + Math.random() * 0.4,
          s: 0.35,
          w: 1.0,
          c: GISCHT,
          a: 0.3,
          d: 2,
        });
    };
    return {
      spritz,
      nasse,
      los(f) {
        for (const l of lachen) if (l.f === f) l.f = null;
      },
      // f liegt gleich in der Pfütze; sie wandert mit, bis er liegen bleibt
      lache(p, f) {
        const l = lachen[nrVon(f)];
        l.t = 7;
        l.a = 0;
        l.f = f;
        l.m.visible = true;
        l.m.position.set(p.x, 0.035 + (f === p1 ? 0.004 : 0), p.z);
        l.m.rotation.y = Math.random() * 6;
        spritz(A.set(p.x, 0.9, p.z).clone(), 46, 5.5);
      },
      lauf(dt) {
        kern.visible = huelle.visible = false;
        for (const f of [p1, p2]) {
          if (!f || bot || f.move !== MOVE.wasserstrahl) continue;
          const t = f.mt,
            foe = gegnerVon(f),
            dir = richtungVon(f);
          f.root.updateMatrixWorld(true);
          spitze(f, A);
          if (t < 0.74)
            for (let i = 0; i < 3; i++)
              if (Math.random() < dt * 50) {
                const w = Math.random() * KREIS,
                  r = 0.5 + Math.random() * 0.6;
                B.set(A.x + Math.cos(w) * r, A.y + streu() * r * 1.5, A.z + Math.sin(w) * r);
                puff({
                  p: B,
                  vx: (A.x - B.x) * 3.4,
                  vy: (A.y - B.y) * 3.4,
                  vz: (A.z - B.z) * 3.4,
                  l: 0.32,
                  s: 0.06 + t * 0.07,
                  c: i ? TROPFEN : GISCHT,
                  a: 0.95,
                });
              }
          if (t >= 0.78 && t < 1.62) {
            const nass = foe.nass > 0 && foe.down > 0,
              w = Math.min(7.5, (t - 0.78) * 17),
              zu = Math.min(1, (1.62 - t) * 6);
            if (nass) C.set(foe.pos.x, Math.max(0.35, 1.25 - foe.fall * 0.9 + foe.y * 0.6), foe.pos.z);
            else
              C.copy(f.pos)
                .addScaledVector(achse, dir * 7)
                .setY(0.95);
            B.subVectors(C, A);
            const L = B.length(),
              l = nass ? Math.min(w, L) : w;
            for (const [m, k] of [
              [kern, 1],
              [huelle, -1],
            ]) {
              m.visible = true;
              m.position.copy(A);
              m.lookAt(C);
              m.rotateZ(time * k * 19);
              m.scale.set(zu, zu, Math.max(0.05, l / 6));
            }
            B.divideScalar(L);
            for (let i = 0; i < 3; i++) {
              const q = Math.random() * l;
              puff({
                p: C.copy(A).addScaledVector(B, q),
                vx: B.x * 5 + streu() * 2.4,
                vy: B.y * 5 + streu() * 2.4 + 0.6,
                vz: B.z * 5 + streu() * 2.4,
                l: 0.25 + Math.random() * 0.3,
                s: 0.05 + Math.random() * 0.08,
                c: i ? TROPFEN : GISCHT,
                a: 0.9,
                g: 8,
              });
            }
            if (l > 0.5) {
              C.copy(A).addScaledVector(B, l);
              for (let i = 0; i < 4; i++)
                puff({
                  p: C,
                  vx: -B.x * 2 + streu() * 8,
                  vy: 1 + streu() * 6,
                  vz: -B.z * 2 + streu() * 8,
                  l: 0.25 + Math.random() * 0.35,
                  s: 0.07 + Math.random() * 0.1,
                  w: 0.15,
                  c: i % 2 ? TROPFEN : GISCHT,
                  a: 0.9,
                  g: 9,
                });
              einschlag.color.setHex(0x6fd8f0);
              einschlag.position.copy(C);
              einschlag.intensity = Math.max(einschlag.intensity, 13);
            }
            if (!calm) shake = Math.max(shake, 0.07);
          }
        }
        for (const l of lachen)
          if (l.t > 0) {
            l.t -= dt;
            l.a += dt;
            if (l.f && l.f.down > 0) {
              const w = l.f === p1 ? -0.45 : 0.45;
              l.m.position.x = l.f.pos.x + achse.x * w;
              l.m.position.z = l.f.pos.z + achse.z * w;
            }
            const s = Math.min(1, 0.15 + l.a * 2.6) * Math.min(1, l.t * 0.7);
            l.m.scale.set(s, 1, s);
            l.m.visible = l.t > 0;
          }
        // Gischt um die Welle des Wasserkönigs
        for (const f of imKampf() ? [p1, p2] : heroes)
          if (f && f.rig.welle && f.root.visible && !bot && f.fall < 0.5 && Math.random() < dt * (f.walk ? 46 : 20)) {
            const a = Math.random() * KREIS,
              r = 0.45 + Math.random() * 0.25;
            puff({
              p: B.set(
                f.root.position.x + Math.cos(a) * r,
                f.root.position.y + 0.25 + Math.random() * 0.2,
                f.root.position.z + Math.sin(a) * r,
              ),
              vx: Math.cos(a) * 0.7,
              vy: 0.9 + Math.random() * 0.9,
              vz: Math.sin(a) * 0.7,
              l: 0.45 + Math.random() * 0.3,
              s: 0.04 + Math.random() * 0.05,
              c: Math.random() < 0.6 ? TROPFEN : GISCHT,
              a: 0.9,
              g: 5,
            });
          }
        [p1, p2].forEach((f, i) => {
          if (!f) return;
          if (f.nass > 0) {
            f.nass -= dt;
            if (Math.random() < dt * 22 && !bot) {
              const a = Math.random() * KREIS;
              puff({
                p: B.set(
                  f.pos.x + Math.cos(a) * 0.35,
                  0.5 + Math.random() * 1.4 * (1 - f.fall),
                  f.pos.z + Math.sin(a) * 0.35,
                ),
                l: 0.45,
                s: 0.05,
                c: TROPFEN,
                a: 0.95,
                g: 9,
              });
            }
            nasse[i].nass.value = Math.min(1, Math.max(0, f.nass) * 0.5);
          }
          if (!f.leuchtet) {
            const n = f.nass > 0;
            for (const o of Object.values(f.m)) {
              const z = n && o.mat0 === STOFF ? nasse[i] : o.mat0;
              if (o.material !== z) o.material = z;
            }
          }
        });
      },
      weg() {
        kern.visible = huelle.visible = false;
        for (const l of lachen) {
          l.t = 0;
          l.f = null;
          l.m.visible = false;
        }
      },
    };
  })();
