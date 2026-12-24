/* Laserblick: ein roter und ein grüner Strahl aus den Augen. Der Getroffene erstarrt leuchtend, dann durchzuckt es ihn. */
const laser = (() => {
  const N = 14,
    ROT = [5, 0.18, 0.1],
    GRUEN = [0.1, 3.0, 0.32],
    g = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const pool = [...Array(N)].map(() => {
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: {
          farbe: { value: new T.Vector3() },
          staerke: { value: 1 },
          zeit: UHR,
          rauschen: { value: RAUSCH },
        },
        vertexShader: /* glsl */ `
          varying vec2 v;
          void main() {
            v = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        // Weißer Kern, außen herum flackerndes Leuchten in der Farbe
        fragmentShader: /* glsl */ `
          varying vec2 v;
          uniform vec3 farbe;
          uniform float staerke, zeit;
          uniform sampler2D rauschen;
          void main() {
            float x = abs(v.x - 0.5) * 2.0,
              r = texture2D(rauschen, vec2(v.y * 1.3 - zeit * 5.0, v.x * 0.25 + zeit)).b,
              kern = smoothstep(0.22, 0.05, x),
              schein = pow(1.0 - x, 2.6) * (0.35 + r * 0.9);
            gl_FragColor = vec4(
              (farbe * schein + (farbe * 0.6 + vec3(1.6)) * kern) * staerke * smoothstep(0.0, 0.02, v.y),
              1.0
            );
          }
        `,
      }),
    );
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    m.visible = false;
    m.renderOrder = 6;
    scene.add(m);
    return m;
  });
  const A = new T.Vector3(),
    B = new T.Vector3(),
    x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3();
  let n = 0;
  const strahl = (a, b, w, c, s) => {
    if (n >= N) return;
    const m = pool[n++];
    y.subVectors(b, a);
    z.subVectors(cam.position, a);
    x.crossVectors(y, z).normalize().multiplyScalar(w);
    z.crossVectors(x, y).normalize();
    m.matrix.makeBasis(x, y, z).setPosition(a);
    m.matrixWorldNeedsUpdate = true;
    m.material.uniforms.farbe.value.set(...c);
    m.material.uniforms.staerke.value = s;
    m.visible = true;
  };
  const auge = (f, q, v) => f.J.head.localToWorld(v.set(q * f.rig.auge[0], f.rig.auge[1], f.rig.auge[2]));
  const stoffe = [stoff(), stoff()];
  return {
    lauf(dt) {
      n = 0;
      [p1, p2].forEach((f, i) => {
        if (!f || bot) return;
        const foe = i ? p1 : p2,
          an = f.starr && f.gas > 0;
        if (f.move === MOVE.laserblick) {
          const t = f.mt;
          f.root.updateMatrixWorld(true);
          if (t > 0.5 && t < 0.8)
            for (const q of [1, -1])
              if (Math.random() < dt * 55)
                puff({
                  p: auge(f, q, A),
                  vx: streu() * 0.5,
                  vy: streu() * 0.5,
                  vz: streu() * 0.5,
                  l: 0.18,
                  s: 0.04 + (t - 0.5) * 0.4,
                  w: 0.03,
                  c: q > 0 ? ROT : GRUEN,
                  add: 1,
                });
          if (t >= 0.8 && t < 1.42) {
            const s = Math.min(1, (1.42 - t) * 7) * (0.85 + Math.random() * 0.3),
              da = foe && foe.starr;
            for (const q of [1, -1]) {
              auge(f, q, A);
              if (da) B.set(foe.pos.x, 1.42 + q * 0.26, foe.pos.z).addScaledVector(achse, -0.3 * richtungVon(f));
              else
                B.copy(A)
                  .addScaledVector(achse, 9 * richtungVon(f))
                  .setY(1.1 + q * 0.3);
              strahl(A, B, 0.22, q > 0 ? ROT : GRUEN, s);
              if (da)
                for (let j = 0; j < 2; j++)
                  puff({
                    p: B,
                    vx: streu() * 6,
                    vy: streu() * 6,
                    vz: streu() * 6,
                    l: 0.2 + Math.random() * 0.25,
                    s: 0.08,
                    c: q > 0 ? ROT : GRUEN,
                    add: 1,
                    g: 6,
                  });
            }
            einschlag.color.setHex(Math.sin(time * 40) > 0 ? 0xff4030 : 0x40ff70);
            einschlag.position.copy(B);
            einschlag.intensity = Math.max(einschlag.intensity, 26);
            if (!calm) shake = Math.max(shake, 0.09);
          }
        }
        // Erstarren und Zucken
        if (an !== !!f.leuchtet) {
          f.leuchtet = an;
          for (const o of Object.values(f.m)) o.material = an ? stoffe[i] : o.mat0;
        }
        if (an) {
          const t = f.starrT || 0,
            rot = calm ? 1 : t < 0.75 ? (Math.sin(t * 17) > 0 ? 1 : 0) : Math.random() < 0.5 ? 1 : 0,
            k = t < 0.75 ? 1.1 : calm ? 0.6 : 0.25 + Math.random() * 1.1,
            c = rot ? ROT : GRUEN;
          stoffe[i].glut.value.set(c[0] * 0.3, c[1] * 0.3, c[2] * 0.3, k);
          if (t > 0.7 && !calm)
            for (let j = 0; j < 4; j++) {
              const w = Math.random() * KREIS,
                v = w + streu() * 2.4;
              A.set(f.pos.x + Math.sin(w) * 0.62, 0.2 + Math.random() * 2, f.pos.z + Math.cos(w) * 0.62);
              B.set(f.pos.x + Math.sin(v) * 0.6, A.y + streu() * 1.2, f.pos.z + Math.cos(v) * 0.6);
              strahl(A, B, 0.1, j % 2 ? ROT : GRUEN, 1);
            }
        }
      });
      for (let i = n; i < N; i++) pool[i].visible = false;
    },
    weg() {
      pool.forEach((m) => (m.visible = false));
    },
  };
})();
