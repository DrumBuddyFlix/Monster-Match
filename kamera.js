/* ========== KAMERA ==========
   Jede Einstellung setzt, wo die Kamera hin will (want), wohin sie schaut (aim) und wo das Licht sitzt (mid),
   und liefert Bildwinkel und Tempo. Danach wird weich dorthin gefahren. */
const want = V3();
const aim = V3();
const mid = V3();
const look = V3(); // wohin sie gerade wirklich schaut
const blick = V3(0, 0, -1); // waagerechte Blickrichtung
const NAHBLICK = 0.7; // Sekunden Großaufnahme vor dem Laserblick
let letzterAbschnitt = 0; // Abschnitt des Steinschlags im vorigen Bild
let nahAuf = false;
let kamW = 0; // Winkel um die Kämpfer

const hochkant = () => innerWidth < innerHeight;

function camera(dt) {
  const flug = p1 && (p1.flug || p2?.flug);
  let sicht;
  if (state === 'menu' || state === 'laden') sicht = sichtMenue(dt);
  else if (state === 'feier') sicht = sichtFeier(dt);
  else if (flug && flug.st === 1.5 && !calm) sicht = sichtHimmel(flug, dt);
  else if (flug && flug.st === 1 && !calm) sicht = sichtAufstieg(flug, dt);
  else if (state === 'over' && (p1.win || p2.win) && clock > 1.2) sicht = sichtSieger(dt);
  else sicht = sichtKampf(flug, dt);
  sicht = grossaufnahme() || sicht;
  letzterAbschnitt = flug ? flug.st : 0;

  const k = snap ? 1 : sicht.k;
  snap = false;
  cam.position.lerp(want, k);
  look.lerp(aim, k);
  if (Math.abs(cam.fov - sicht.fov) > 0.05) cam.fov += (sicht.fov - cam.fov) * k;
  cam.updateProjectionMatrix();
  cam.lookAt(look);
  wackeln(dt);
  blick.set(look.x - cam.position.x, 0, look.z - cam.position.z).normalize();
  freieSicht();
  licht(flug && flug.st === 1 ? flug.p : mid, blick);
}

function sichtMenue(dt) {
  const hoch = cam.aspect < 1;
  const r = hoch ? clamp(5.6 / cam.aspect, 7, 11) : innerWidth < 1100 ? 9.6 : 8.6;
  want.set(Math.sin(hoch ? 0.3 : 0.1) * r * 0.9, hoch ? 2.7 : 2.35, RADIUS * 0.5 + r);
  aim.set(hoch ? 0.2 : 0.25, 1.32, RADIUS * 0.55);
  if (hoch) aim.y = body.dataset.schritt === '2' ? 0.72 : 0.95;
  else if (innerHeight < 480) aim.y = 1.5;
  mid.set(0, 0, 1);
  return { fov: hoch ? 50 : 42, k: annaeherung(7, dt) };
}

/* Turnier: alle Monster von vorn, bei der Siegerehrung näher am Treppchen */
function sichtFeier(dt) {
  const breite = turnier.ehrung ? 5.6 : 9;
  const fov = hochkant() ? 52 : 38;
  const r = clamp(breite / (2 * Math.tan((fov * PI) / 360) * cam.aspect), turnier.ehrung ? 8.2 : 8.6, 13);
  const w = calm ? 0 : Math.sin(time * 0.35) * 0.16;
  mid.set(0, 0, 0);
  want.set(Math.sin(w) * r, 2.5, Math.cos(w) * r);
  aim.set(0, turnier.ehrung ? 1.95 : 1.5, 0);
  return { fov, k: annaeherung(4, dt) };
}

/* Bira hoch über den Wolken, tief unten die Arena */
function sichtHimmel(flug, dt) {
  if (letzterAbschnitt !== 1.5) snap = true;
  const { x, z } = flug.z;
  mid.copy(flug.z);
  want.set(x + achse.z * 4.6 - achse.x * 2.8, HIMMEL + 4.6, z - achse.x * 4.6 - achse.z * 2.8);
  aim.set(x, HIMMEL + 0.4, z);
  return { fov: hochkant() ? 72 : 62, k: annaeherung(9, dt) };
}

/* Vom Boden aus dem Flug zum Mond nachschauen */
function sichtAufstieg(flug, dt) {
  mid.copy(flug.s);
  want.copy(flug.s).addScaledVector(MOND, -3.4);
  want.y = 0.45;
  want.x += 0.9;
  aim.copy(flug.p);
  aim.y += 1.2 - Math.min(1.2, flug.p.y * 0.12);
  return { fov: hochkant() ? 58 : 44, k: annaeherung(9, dt) };
}

function sichtSieger(dt) {
  const w = p1.win ? p1 : p2;
  const a = w.root.rotation.y + Math.sin(time * 0.3) * 0.25;
  const r = cam.aspect < 1 ? 6.6 : 5.6;
  mid.copy(w.pos);
  want.set(w.pos.x + Math.sin(a) * r, 1.0, w.pos.z + Math.cos(a) * r);
  aim.set(w.pos.x, 1.45, w.pos.z);
  return { fov: hochkant() ? 54 : 36, k: annaeherung(2.5, dt) };
}

function sichtKampf(flug, dt) {
  const fov = hochkant() ? 54 : 36;
  const breite = p1.pos.distanceTo(p2.pos) + (bank[0] ? 5 : 3.9);
  const r = clamp(breite / (2 * Math.tan((fov * PI) / 360) * cam.aspect), 8.3, cam.aspect < 1 ? 12.6 : 13);
  const hoehe = flug ? 0 : Math.max(p1.y, p2.y);
  mid.addVectors(p1.pos, p2.pos).multiplyScalar(0.5);
  // Der Blickwinkel zieht verzögert nach, so sieht man beim Ausweichen die Bewegung im Raum
  const w = Math.atan2(achse.z, achse.x);
  kamW = snap ? w : angle(kamW, w, annaeherung(2.6, dt));
  want.set(mid.x - Math.sin(kamW) * r, 1.7 + r * 0.12, mid.z + Math.cos(kamW) * r);
  aim.set(mid.x, 1.12 + hoehe * 0.5, mid.z);
  platzFuerKnoepfe();
  if (!flug || flug.st !== 2) return { fov, k: annaeherung(7, dt) };
  // Sturzflug von unten
  want.y = 0.7;
  aim.y = 2.2;
  if (letzterAbschnitt !== 2 && !calm) snap = true;
  return { fov, k: annaeherung(16, dt) };
}

/* Die Kämpfer dorthin rücken, wo weder Räder noch Trainingstafel sind */
function platzFuerKnoepfe() {
  if (modus === 'lokal' && cam.aspect < 0.8) aim.y -= 1.35;
  if (ort !== 'dojo') return;
  if (cam.aspect < 1) {
    aim.y += 0.55;
    want.y += 0.3;
  } else if (cam.aspect > 1.2) {
    const s = cam.aspect > 1.9 ? -1.5 : -0.75;
    want.addScaledVector(achse, s);
    aim.addScaledVector(achse, s);
  }
}

/* Vor dem Laserblick: das V zwischen den Augen. Alle anderen Figuren sind solange unsichtbar. */
function grossaufnahme() {
  const f = !calm && imKampf() ? SPIELER().find((q) => q?.move === MOVE.laserblick && q.mt < NAHBLICK) : null;
  if (!!f !== nahAuf) {
    nahAuf = !!f;
    snap = true;
    if (imKampf()) {
      p1.root.visible = !f || f === p1;
      p2.root.visible = !f || f === p2;
      for (const b of bank) if (b) b.root.visible = !f;
    }
  }
  if (!f) return null;
  const a = f.root.rotation.y - 0.28 * richtungVon(f);
  const r = 3 - f.mt * 0.9;
  f.root.updateMatrixWorld(true);
  f.J.head.localToWorld(aim.set(0, 0.33, 0.1));
  want.set(aim.x + Math.sin(a) * r, aim.y + 0.02, aim.z + Math.cos(a) * r);
  return { fov: cam.aspect < 1 ? 34 : 26, k: 1 };
}

function wackeln(dt) {
  if (shake <= 0.002) return;
  shake *= Math.exp(-6.5 * dt);
  cam.position.x += streu() * shake * 0.5;
  cam.position.y += streu() * shake * 0.5;
  cam.rotation.z += streu() * shake * 0.05;
}

/* Feuerschalen zwischen Kamera und Kämpfern ausblenden */
const pfeilerWeg = [];
const flammenLage = new T.Matrix4();
function freieSicht() {
  if (ort !== 'arena') return;
  pfeiler.forEach((p, i) => {
    const davor = (p.position.x - look.x) * blick.x + (p.position.z - look.z) * blick.z < -2.2;
    const weg = ((imKampf() || state === 'feier') && davor) || p.position.distanceTo(cam.position) < 2.4;
    if (weg === !!pfeilerWeg[i]) return;
    pfeilerWeg[i] = weg;
    p.visible = !weg;
    flammen.setMatrixAt(i, flammenLage.makeTranslation(p.position.x, weg ? -60 : 1.85, p.position.z));
    flammen.instanceMatrix.needsUpdate = true;
  });
}
