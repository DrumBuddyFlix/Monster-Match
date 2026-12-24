/* ========== TAG-TEAM ==========
   Jede Seite hat zwei Figuren: Eine kämpft, die andere wartet dahinter auf der Bank und erholt sich langsam.
   s = Seite, 0 links und 1 rechts */
let tag = false; // Tag-Team gewählt
const mitWem = [1, 2]; // gewählte Partner
const bank = [null, null]; // wer gerade wartet
const partnerKaempft = [0, 0]; // 1, wenn der Partner kämpft
const wechselPause = [0, 0];

const paar = (figur, partner) => mod(partner === figur ? partner + 1 : partner, KAEMPFER.length);
const imTag = () => ort !== 'dojo' && (modus === 'netz' ? netz.tag : tag);
const aktiver = (s) => (s ? p2 : p1);

const schatten = (f, an) => {
  f.wirft = an;
  if (f.ball) f.ball.netz.castShadow = an;
  for (const teil of Object.values(f.m)) teil.castShadow = an;
};
const entfaerbt = (f) => {
  f.leuchtet = false;
  for (const teil of Object.values(f.m)) teil.material = teil.mat0;
};

/* Der Platz schräg hinter dem Kämpfer der eigenen Seite, wird in ziel geschrieben */
function bankPlatz(s, ziel) {
  const f = aktiver(s);
  const hinten = (s ? 1 : -1) * (cam.aspect < 1 ? 0.35 : 1.5);
  ziel.set(f.pos.x + achse.x * hinten + achse.z * 2.7, 0, f.pos.z + achse.z * hinten - achse.x * 2.7);
  const r = Math.hypot(ziel.x, ziel.z);
  if (r > 6.3) ziel.multiplyScalar(6.3 / r);
  return ziel;
}

function partnerNr(s) {
  if (modus === 'netz') return netz.par[s];
  if (s && modus === 'solo') return zufallsPartner();
  return paar(s ? hero2 : hero, mitWem[s]);
}

/* Der Computer nimmt irgendwen außer der Figur des Spielers, der schon geladen ist */
function zufallsPartner() {
  const i = paar(hero, (Math.random() * KAEMPFER.length) | 0);
  return mods[i] ? i : mods.findIndex((modell, n) => modell && n !== hero);
}

/* Vor einem Kampf die Bank neu besetzen */
function bankNeu() {
  for (const s of [0, 1]) {
    if (bank[s]) schatten(bank[s], true);
    bank[s] = null;
    schatten(aktiver(s), true);
    partnerKaempft[s] = 0;
    wechselPause[s] = 1;
  }
  if (imTag())
    for (const s of [0, 1]) {
      const i = partnerNr(s);
      const f = s ? gast(i) : heroes[i];
      reset(f);
      entfaerbt(f);
      f.cur = { ...POSE.guard };
      bank[s] = f;
      schatten(f, false);
      bankPlatz(s, f.pos);
    }
  body.dataset.tag = bank[0] ? 1 : 0;
}

function bankLeeren() {
  for (const s of [0, 1]) {
    const f = bank[s];
    bank[s] = null;
    if (!f) continue;
    entfaerbt(f);
    reset(f);
    schatten(f, true);
  }
  body.dataset.tag = 0;
}

/* Was beim Wechsel zurückgesetzt wird: bei beiden, bei der Figur, die kommt, und bei der, die geht */
const RUHIG = { move: null, queue: null, merk: null, hit: 0, gas: 0, down: 0, push: 0, stepT: 0, erholt: 0 };
const KOMMT = {
  ...RUHIG,
  y: 2.4, // springt herein
  vy: -2,
  schutz: 0.6,
  fall: 0,
  dead: false,
  serie: 0,
  hiebe: 0,
  matt: false,
  prall: 0,
  stepCd: 0.3,
  guard: 0,
  think: 0.2,
};
const GEHT = {
  ...RUHIG,
  block: false,
  duck: false,
  walk: 0,
  y: 0,
  nass: 0,
  flug: null,
  rausT: 0,
  fessel: false,
  starr: false,
  kreisel: false,
  wankt: false,
};

function darfTauschen(s) {
  const f = aktiver(s);
  return bank[s].hp > 0 && state === 'fight' && !(wechselPause[s] > 0) && !busy(f) && !f.move && !(f.y > 0);
}

/* Kampf und Bank tauschen. zwang = auch dann, wenn die Figur gerade nicht frei wäre (k.o. oder vom anderen Gerät) */
function tausch(s, zwang) {
  if (!bank[s] || !(zwang || darfTauschen(s))) return;
  const geht = aktiver(s);
  const kommt = bank[s];
  uebergibGeschosse(geht, kommt);
  strahl.los(geht);
  kommt.pos.copy(geht.pos);
  Object.assign(kommt, KOMMT, { yaw: geht.yaw });
  Object.assign(geht, GEHT);
  entfaerbt(geht);
  bankPlatz(s, geht.pos);
  if (s) p2 = kommt;
  else p1 = kommt;
  bank[s] = geht;
  partnerKaempft[s] ^= 1;
  wechselPause[s] = TAGTEAM.pause;
  schatten(kommt, true);
  schatten(geht, false);
  lautlos(() => {
    staub(geht.pos, 8);
    staub(kommt.pos, 8);
  });
  if (!bot) ton.spiel('wusch');
  schild();
}

/* Was noch in der Luft ist, gehört jetzt dem neuen Kämpfer */
function uebergibGeschosse(geht, kommt) {
  for (const q of [...wolken, ...salven]) {
    if (q.by === geht) q.by = kommt;
    if (q.stick === geht) q.on = false;
  }
  wurf.tausch(geht, kommt);
}

/* Eine Figur ist k.o., aber der Partner kann noch: kurz liegen bleiben, dann springt er ein */
function raus(t) {
  Object.assign(t, { dead: true, rausT: 1.5, move: null, queue: null, flug: null });
  Object.assign(t, { hit: 0, down: 0, block: false, duck: false, walk: 0 });
  if (!calm) lupe = 0.3;
  say('Wechsel!');
}

function bankLauf(dt) {
  for (const s of [0, 1]) {
    if (!bank[s]) continue;
    if (wechselPause[s] > 0) wechselPause[s] -= dt;
    if (netz.rolle !== 'gast') {
      const f = aktiver(s);
      if (f.rausT > 0 && (f.rausT -= dt) <= 0 && state === 'fight') {
        say('');
        tausch(s, true);
        continue;
      }
      erholen(bank[s], dt);
    }
    warten(s, bank[s], dt);
  }
  for (const s of [0, 1])
    if (bank[s])
      put('t' + s, Math.ceil(bank[s].hp), (hp) => {
        $('t' + (s + 1)).lastChild.style.transform = `scaleX(${hp / LEBEN})`;
      });
}

function erholen(f, dt) {
  if (state !== 'fight' || !(f.hp > 0) || f.hp >= LEBEN || f.erholt >= TAGTEAM.hoechstens) return;
  const vorher = Math.floor(f.erholt);
  f.erholt += dt * TAGTEAM.erholung;
  f.hp = Math.min(LEBEN, f.hp + Math.floor(f.erholt) - vorher);
}

/* Auf der Bank mitlaufen und zum Gegner schauen */
const wegZurBank = V3();
function warten(s, n, dt) {
  n.walk = 0;
  if (!n.dead) {
    bankPlatz(s, wegZurBank).sub(n.pos);
    const weg = wegZurBank.length();
    n.laeuft = weg > (n.laeuft ? 0.1 : 0.7);
    if (n.laeuft) {
      n.pos.addScaledVector(wegZurBank, Math.min(1, (dt * (2.2 + weg * 1.2)) / weg));
      n.walk = 1;
    }
  }
  n.win = aktiver(s).win && !n.dead;
  if (!n.win) {
    const gegner = aktiver(1 - s);
    n.yaw = angle(n.yaw, Math.atan2(gegner.pos.x - n.pos.x, gegner.pos.z - n.pos.z), 1 - Math.exp(-8 * dt));
  }
  n.root.rotation.y = n.yaw;
  animate(n, dt, time, { pose: STAND });
}
