/* ========== PRÜFUNG ==========
   window.game ist der Zugang für automatische Tests: Kämpfe Schritt für Schritt oder im Schnelldurchlauf. */
window.game = {
  bank,
  mitWem,
  netz,
  down,
  wurf,
  ton,
  tausch,
  training,
  turnier,
  fight,
  menu,
  choose,
  press,
  info: R.info,
  get siege() {
    return siege;
  },
  get sieger() {
    return sieger;
  },
  get modus() {
    return modus;
  },
  get ort() {
    return ort;
  },
  get state() {
    return state;
  },
  get p1() {
    return p1;
  },
  get p2() {
    return p2;
  },
  get heroes() {
    return heroes;
  },
  get foes() {
    return foes;
  },
  set arena(name) {
    arenaWahl = name;
    ortWechsel(name);
  },
  set tag(an) {
    tag = an;
  },
  /* n Zeitschritte ausführen, die Bildschleife steht dabei */
  tick(n, dt = 1 / 60) {
    pause = true;
    for (let i = 0; i < n; i++) {
      step(dt);
      effekte(dt);
      camera(dt);
      sprueche.setze();
    }
    dojo.bild();
  },
  /* Kamera an eine feste Stelle setzen */
  schau(x, y, z, zielX, zielY, zielZ) {
    pause = true;
    cam.position.set(x, y, z);
    cam.lookAt(zielX, zielY, zielZ);
    cam.updateProjectionMatrix();
    mid.set(zielX, 0, zielZ);
    licht(mid, V3(zielX - x, 0, zielZ - z).normalize());
  },
  /* n Kämpfe Computer gegen Computer, liefert [Siege links, Siege rechts, unentschieden, Sekunden im Schnitt] */
  sim(figur, staerke, stufe, n) {
    return simuliere(figur, STUFEN[staerke], stufe, n);
  },
  duell(figur, figur2, staerke, n) {
    const vorher = modus;
    modus = 'lokal';
    hero2 = figur2;
    return simuliere(figur, STUFEN[staerke], staerke, n, () => (modus = vorher));
  },
};

function simuliere(figur, staerke, stufe, n, danach) {
  const ergebnis = [0, 0, 0];
  let sekunden = 0;
  pause = true;
  for (let i = 0; i < n; i++) {
    bot = staerke;
    hero = figur;
    level = stufe;
    fight();
    let schritte = 0;
    while (state !== 'over' && schritte++ < 10800) step(1 / 60);
    ergebnis[p2.dead ? 0 : p1.dead ? 1 : 2]++;
    sekunden += schritte / 60;
  }
  bot = null;
  danach?.();
  menu();
  return [...ergebnis, Math.round(sekunden / n)];
}
