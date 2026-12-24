/* ========== EINGABE ==========
   Tastatur, die beiden Räder auf dem Bildschirm und das Erkennen von Kombinationen. Alles läuft über press(). */
const down = {}; // gedrückte Tasten von Spieler 1
const down2 = {}; // gedrückte Tasten von Spieler 2
const gedrueckt = (p) => (p ? down2 : down);

const TASTEN = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyJ: 'punch',
  KeyK: 'kick',
  KeyL: 'block',
  KeyE: 'step',
  KeyI: 'special',
  KeyQ: 'tag',
};
/* Zu zweit an einer Tastatur: [Spieler, Taste] */
const TASTEN_ZU_ZWEIT = {
  KeyA: [0, 'left'],
  KeyD: [0, 'right'],
  KeyW: [0, 'up'],
  KeyS: [0, 'down'],
  KeyF: [0, 'punch'],
  KeyG: [0, 'kick'],
  KeyH: [0, 'block'],
  KeyR: [0, 'step'],
  KeyT: [0, 'special'],
  KeyQ: [0, 'tag'],
  ArrowLeft: [1, 'left'],
  ArrowRight: [1, 'right'],
  ArrowUp: [1, 'up'],
  ArrowDown: [1, 'down'],
  KeyJ: [1, 'punch'],
  KeyK: [1, 'kick'],
  KeyL: [1, 'block'],
  KeyU: [1, 'step'],
  KeyI: [1, 'special'],
  KeyO: [1, 'tag'],
};

/* Spieler 2 schaut nach links, für ihn ist vor und zurück vertauscht */
const eingabe = (p) => {
  const q = gedrueckt(p);
  return { fwd: p ? q.left : q.right, back: p ? q.right : q.left, down: q.down, block: q.block };
};

/* ---------- Kombinationen erkennen ----------
   Richtungen werden mitgeschrieben, die Schlag- oder Tritttaste löst aus. Eine noch gehaltene erste Richtung zählt auch,
   und eine unterwegs gestreifte Taste stört nicht. */
const spur = [[], []]; // je Spieler die letzten Richtungen als [Richtung, Zeit]
const RICHTUNGEN = ['up', 'down', 'left', 'right'];
const FRIST = { taste: 0.65, erste: 1.1 }; // so alt dürfen zweite und erste Richtung höchstens sein

const richtung = (k, p) => {
  if (k === 'left') return p ? 'fwd' : 'back';
  if (k === 'right') return p ? 'back' : 'fwd';
  return k;
};
/* Wurde Richtung r als n-ter Eintrag zum zweiten Mal schnell hintereinander gedrückt? */
const doppelt = (s, n, r) => n > 0 && s[n][0] === r && s[n - 1][0] === r && s[n][1] - s[n - 1][1] < DOPPELT;

function folgeStimmt([erst, dann], s, n, gehalten) {
  if (n < 0 || time - s[n][1] >= FRIST.taste) return false;
  if (erst === dann) return doppelt(s, n, dann);
  const kurzVorher = s.slice(Math.max(0, n - 2), n).some(([r, t]) => r === erst && time - t < FRIST.erste);
  return s[n][0] === dann && (gehalten[erst] || kurzVorher);
}

/* Liefert die Kombination, die Taste k gerade auslöst, sonst k selbst */
function kombo(k, p) {
  const s = spur[p];
  if (RICHTUNGEN.includes(k)) {
    s.push([richtung(k, p), time]);
    if (s.length > 6) s.shift();
    return KOMBOS.find((q) => !q.taste && doppelt(s, s.length - 1, q.folge[0]))?.id || k;
  }
  if (k !== 'punch' && k !== 'kick') return k;
  const gehalten = eingabe(p);
  for (const zurueck of [1, 2])
    for (const q of KOMBOS)
      if (q.taste === k && folgeStimmt(q.folge, s, s.length - zurueck, gehalten) && komboMove(SPIELER()[p], q.id)) {
        s.length = 0;
        return q.id;
      }
  return k;
}

/* ---------- Taste drücken und loslassen ---------- */
function press(k, an, p = modus === 'netz' ? ich : 0) {
  const q = gedrueckt(p);
  if (an && !q[k]) {
    const befehl = aktiv() ? kombo(k, p) : k;
    if (netz.rolle === 'gast') netz.tippen(befehl);
    else act(SPIELER()[p], befehl);
    if (ort === 'dojo') dojo.taste(k, p);
  }
  q[k] = an;
  const knoepfe = modus === 'lokal' ? `[data-p="${p}"][data-q=${k}]` : `[data-k=${k}]`;
  document.querySelectorAll(knoepfe).forEach((b) => b.classList.toggle('on', an));
}
const release = () => {
  for (const p of [0, 1]) for (const k of Object.keys(gedrueckt(p))) press(k, false, p);
};

/* ---------- Tastatur ---------- */

/* Liefert [Spieler, Taste] oder nichts */
const tasteVon = (code) => (modus === 'lokal' ? TASTEN_ZU_ZWEIT[code] : [undefined, TASTEN[code]]) || [];
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || state === 'laden') return;
  if (state === 'menu') return menueTaste(e);
  if (e.code === 'Escape') return menu();
  if (!imKampf()) return;
  const [p, k] = tasteVon(e.code);
  if (!k) return;
  e.preventDefault();
  if (!e.repeat) press(k, true, p);
});
function menueTaste(e) {
  if (e.target.id === 'treffEingabe') return;
  if (e.code === 'Escape' && body.dataset.schritt === '2') $('zurueck').click();
  const k = TASTEN[e.code];
  if (k !== 'left' && k !== 'right') return;
  e.preventDefault();
  waehle(platz() + (k === 'left' ? -1 : 1));
}
addEventListener('keyup', (e) => {
  if (!p1) return;
  const [p, k] = tasteVon(e.code);
  if (k) press(k, false, p);
});
addEventListener('blur', () => p1 && release());

/* ---------- Räder auf dem Bildschirm ---------- */

/* Zu zweit an einem Gerät: Jede Ecke bekommt ihr eigenes Steuerkreuz und Schlagrad */
function baueEcke(p) {
  const beschriftung = Object.fromEntries(
    Object.entries(TASTEN_ZU_ZWEIT)
      .filter(([, [spieler]]) => spieler === p)
      .map(([code, [, k]]) => [k, { ArrowUp: '▲', ArrowLeft: '◀', ArrowDown: '▼', ArrowRight: '▶' }[code] || code[3]]),
  );
  const klein = (k) => `<small>${beschriftung[k]}</small>`;
  const knopf = (k, klasse, text) =>
    `<button data-p="${p}" data-q="${k}" class="${klasse}">${text}${klein(k)}</button>`;
  const pfeil = (k, klasse, grad, name) =>
    `<button data-p="${p}" data-q="${k}" class="${klasse}" aria-label="${name}"><span style="display:block;rotate:${grad}deg"><svg viewBox="0 0 10 10"><path d="m5 2 4 6H1z"/></svg></span>${klein(k)}</button>`;
  const kreuz =
    pfeil('up', 'o', 0, 'Springen') +
    pfeil('left', 'l', -90, 'Links') +
    pfeil('right', 'r', 90, 'Rechts') +
    pfeil('down', 'u', 180, 'Ducken');
  const hiebe =
    knopf('step', 'o', 'Ausweichen') +
    knopf('punch', 'l', 'Schlag') +
    knopf('kick', 'r', 'Tritt') +
    knopf('block', 'u', 'Block') +
    knopf('special', 'sp', `<i id="meter${p}"></i><span id="spez${p}"></span>`);
  $('ecke' + p).innerHTML =
    `<div class="rad">${kreuz}<i class="nabe"></i></div>` +
    `<div class="hiebe">${knopf('tag', 'tagT', 'Wechsel')}<div class="rad">${hiebe}</div></div>`;
}

/* Steuerkreuz als eine Fläche: Der Daumen darf rollen. In der Nabe passiert nichts, außen zählt nur der Winkel,
   schräg gelten zwei Richtungen. */
const WINKEL = { up: -90, left: 180, right: 0, down: 90 };
const NABE = 0.24; // Anteil am Radius
const OEFFNUNG = 58; // Grad zu jeder Seite einer Richtung

function steuerkreuz(feld, p) {
  const finger = new Map(); // je Finger die gedrückten Richtungen
  const lage = (e) => {
    const q = feld.getBoundingClientRect();
    const x = ((e.clientX - q.left) / q.width) * 2 - 1;
    const y = ((e.clientY - q.top) / q.height) * 2 - 1;
    if (Math.hypot(x, y) < NABE) return [];
    const grad = (Math.atan2(y, x) / PI) * 180;
    return Object.keys(WINKEL).filter((k) => Math.abs(mod(grad - WINKEL[k] + 180, 360) - 180) < OEFFNUNG);
  };
  const setze = (id, neu) => {
    const alt = finger.get(id) || [];
    if (neu) finger.set(id, neu);
    else finger.delete(id);
    const nochGehalten = (k) => [...finger.values()].some((q) => q.includes(k));
    for (const k of alt) if (!nochGehalten(k)) press(k, false, p);
    for (const k of neu || []) if (!alt.includes(k)) press(k, true, p);
  };
  feld.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    feld.setPointerCapture(e.pointerId);
    setze(e.pointerId, lage(e));
  });
  feld.addEventListener('pointermove', (e) => {
    if (finger.has(e.pointerId)) setze(e.pointerId, lage(e));
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    feld.addEventListener(n, (e) => {
      if (finger.has(e.pointerId)) setze(e.pointerId, null);
    });
}

function verbindeKnopf(b) {
  const k = b.dataset.k || b.dataset.q;
  const p = b.dataset.p === undefined ? undefined : +b.dataset.p;
  // Richtungen übernimmt das Steuerkreuz, hier zählen für sie nur Klicks ohne Zeiger (Tastatur, Bedienhilfen)
  if (!RICHTUNGEN.includes(k)) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      press(k, true, p);
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(n, () => press(k, false, p));
  }
  b.addEventListener('click', (e) => {
    if (e.detail) return;
    press(k, true, p);
    setTimeout(() => press(k, false, p), 120);
  });
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}

baueEcke(0);
baueEcke(1);
steuerkreuz($('pad'));
steuerkreuz($('ecke0').firstChild, 0);
steuerkreuz($('ecke1').firstChild, 1);
document.querySelectorAll('[data-k],[data-q]').forEach(verbindeKnopf);
