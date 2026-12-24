/* ========== ANZEIGE ==========
   Lebensbalken, Spezial-Leiste, Namen und Siegpunkte. Der große 3D-Balken mit dem Affen steht in hud.js. */
let siege = [0, 0]; // zählt, solange es mit Revanche weitergeht
function punkte() {
  const text = (n) => (n ? ` · ${n} ${n > 1 ? 'Siege' : 'Sieg'}` : '');
  for (const i of [0, 1]) $('b' + (i + 1)).firstChild.textContent = `${i + 1}P${text(siege[i])}`;
  $('stand').textContent = siege.join(' : ');
}

function hud() {
  SPIELER().forEach((f, i) => {
    const id = 'b' + (i + 1);
    put(id, f.hp, (leben) => {
      $(id).lastElementChild.textContent = leben;
      $(id).setAttribute('aria-label', leben + ' Leben');
    });
  });
  const leiste = (id, f) =>
    put(id, Math.floor(f.meter), (v) => {
      $(id).style.transform = `scaleY(${v / 100})`;
      $(id).parentNode.classList.toggle('full', v >= 100);
    });
  if (modus === 'lokal') {
    leiste('meter0', p1);
    leiste('meter1', p2);
  } else leiste('meter', SPIELER()[ich]);
}

/* Lange Namen in der runden Mitte an der Wortfuge trennen */
const trenneName = (name) =>
  (name || '').replace(/(?=(socke|blick|schlag|kanone|strahl|bombe|stoß|schuss)$)/, '\u00ad');
function schild() {
  if (!imKampf()) return;
  SPIELER().forEach((f, i) => {
    $('n' + (i + 1)).textContent = f.wert.name + duText(i);
    $('spez' + i).textContent = trenneName(f.wert.spezial);
    const partner = $('t' + (i + 1));
    partner.hidden = !bank[i];
    if (bank[i]) partner.firstChild.textContent = '+ ' + bank[i].wert.name;
  });
  $('spName').textContent = trenneName(SPIELER()[ich].wert.spezial);
}
