/* ========== ORTE ==========
   Die Schauplätze zum Auswählen und der Wechsel dazwischen. Das Dojo gehört nur zum Training und steht in dojo.js.
   gruppe   alles, was dort steht
   himmel   Name des Himmelsbilds aus himmel.js, das Licht dazu steht in licht.js
   sperren  was ausgeblendet wird, sobald es zwischen Kamera und Kämpfern steht: [{ stelle, zeige(an) }]
   lauf(dt) Bewegung bei jedem Bild, falls es etwas zu bewegen gibt
   juble()  das Publikum tobt, falls es eines gibt */
const ORTE = {
  arena: { name: 'Knochental', himmel: 'nacht', gruppe: arena, sperren: feuerschalen },
  kaefig: { name: 'Käfig', himmel: 'nacht', ...kaefig },
  garten: { name: 'Zen-Garten', himmel: 'tag', ...garten },
};
const ORTSNAMEN = Object.keys(ORTE);

function ortWechsel(neu) {
  if (neu === ort) return;
  ort = neu;
  for (const [name, { gruppe }] of Object.entries(ORTE)) gruppe.visible = name === neu;
  dojo.zeigeRaum(neu === 'dojo');
  kuppel.visible = neu !== 'dojo';
  setzeHimmel(ORTE[neu]?.himmel || 'nacht');
  stimmung(neu);
  body.dataset.ort = neu;
}

function naechsteArena() {
  arenaWahl = ORTSNAMEN[mod(ORTSNAMEN.indexOf(arenaWahl) + 1, ORTSNAMEN.length)];
  ortWechsel(arenaWahl);
  arenaBild();
  netz.neuGewaehlt();
}
function arenaBild() {
  $('ortWahl').lastChild.textContent = ORTE[arenaWahl].name;
}

const DAVOR = 2.2; // so weit vor den Kämpfern beginnt die freie Sicht
const ZU_NAH = 2.4; // Abstand zur Kamera
/* Alles ausblenden, was zwischen Kamera und Kämpfern steht oder der Kamera zu nahe kommt */
function freieSicht() {
  for (const sperre of ORTE[ort]?.sperren || []) {
    const { x, z } = sperre.stelle;
    const davor = (x - look.x) * blick.x + (z - look.z) * blick.z < -DAVOR;
    const weg = davor || sperre.stelle.distanceTo(cam.position) < ZU_NAH;
    if (weg === !!sperre.weg) continue;
    sperre.weg = weg;
    sperre.zeige(!weg);
  }
}
