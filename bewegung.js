/* ========== BEWEGUNG ==========
   Beide Kämpfer einen Zeitschritt weit bewegen, auf Abstand halten, zueinander drehen und darstellen. */
/* Setzt die achse neu und liefert den Abstand der beiden */
function messe() {
  achse.subVectors(p2.pos, p1.pos).setY(0);
  const sep = achse.length() || 1;
  achse.divideScalar(sep);
  return sep;
}

function gegnerWille(sep, dt) {
  if (!aktiv() || (ort === 'dojo' && !dojo.wehrt)) return {};
  if (bot || modus === 'solo') return computerZug(p2, p1, STUFEN[ort === 'dojo' ? 1 : level], sep, dt);
  return modus === 'lokal' ? eingabe(1) : netz.inp;
}
function meinWille(sep, dt) {
  if (!bot) return eingabe(0);
  return state === 'fight' ? computerZug(p1, p2, bot, sep, dt) : {};
}

function bewegeKaempfer(dt) {
  const flug = p1.flug || p2.flug;
  const sep = messe();
  const meiner = meinWille(sep, dt);
  const seiner = gegnerWille(sep, dt);
  // Wer zuerst dran ist, entscheidet der Zufall, sonst wäre eine Seite im Vorteil
  const zuege = [() => kaempferSchritt(p1, p2, meiner, 1, sep, dt), () => kaempferSchritt(p2, p1, seiner, -1, sep, dt)];
  if (Math.random() >= 0.5) zuege.reverse();
  zuege.forEach((ausfuehren) => ausfuehren());
  imRing(p1.pos);
  imRing(p2.pos);
  if (!(flug && flug.st >= 1 && flug.st < 3)) halteAbstand(flug);
}

const RING = 5; // Radius der Arena
const imRing = (p) => {
  const r = Math.hypot(p.x, p.z);
  if (r <= RING) return;
  p.x *= RING / r;
  p.z *= RING / r;
};

/* Die Kämpfer laufen weder durcheinander noch zu weit auseinander */
const WEITESTER = 7.5;
function halteAbstand(flug) {
  const vorher = achse.clone();
  let sep = messe();
  if (achse.dot(vorher) < -0.2) {
    achse.copy(vorher);
    sep = 0.01;
  }
  const schiebe = (weg) => {
    p1.pos.addScaledVector(achse, -weg / 2);
    p2.pos.addScaledVector(achse, weg / 2);
  };
  const engster = p1.rig.radius + p2.rig.radius;
  if (sep < engster) {
    schiebe(engster - sep);
    if (flug) (p1.flug || p2.flug)?.p.copy(p1.flug ? p1.pos : p2.pos);
  } else if (sep > WEITESTER) schiebe(WEITESTER - sep);
}

/* Beide schauen einander an, leicht zur Kamera gedreht, der Gewinner noch weiter */
function drehe(dt) {
  const w = Math.atan2(achse.x, achse.z);
  const k = 1 - Math.exp(-14 * dt);
  const offen = (f, ruhe) => (f.win ? 1.4 : f.flug ? 0.1 : f.move ? 0.2 : ruhe);
  p1.yaw = angle(p1.yaw, w - offen(p1, 0.6), k);
  p2.yaw = angle(p2.yaw, w + PI + offen(p2, 0.5), k);
}
/* Wer auf einen Liegenden einschlägt, beugt sich zu ihm hinunter, sonst gingen die Hiebe über ihn hinweg */
function bueckeSich(f, dt) {
  const { down, fall } = gegnerVon(f);
  const zumBoden = f.move && !f.move.spezial && down > 0 && fall > 0.3;
  f.buecken += ((zumBoden ? 1 : 0) - f.buecken) * annaeherung(18, dt);
}
function stelleDar(f, dt) {
  bueckeSich(f, dt);
  const steigt = f.flug && f.flug.st === 1;
  f.root.rotation.y = steigt ? angle(f.root.rotation.y, 0, 1 - Math.exp(-5 * dt)) : f.yaw;
  animate(f, dt, time, { pose: f.block ? POSE.block : f.duck ? POSE.crouch : STAND });
}

/* Tasten, die kurz zu früh kamen */
function holeNach(f) {
  if (!f.move && f.queue && !busy(f)) attack(f, f.queue);
  if (!f.merk) return;
  const [k, wann] = f.merk;
  if (time - wann > MERKEN) f.merk = null;
  else if (!busy(f) && !f.move) act(f, k);
}
