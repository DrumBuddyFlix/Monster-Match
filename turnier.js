/* ========== TURNIER ==========
   Begrüßung, Turnierplan, drei Kämpfe hintereinander und die Siegerehrung.
   Gekämpft wird ganz normal mit fight(), dazwischen ist state 'feier'. */
const turnier = (() => {
  const RUNDEN = ['Runde 1', 'Runde 2', 'Finale'];
  const BEGRUESSUNG = 3.2; // Sekunden bis zum Turnierplan
  const FEIER = 5; // Sekunden, bis nach der Siegerehrung die Knöpfe kommen
  const APPLAUS = { abstand: 2, bis: 14 }; // Sekunden
  let laeuft = false;
  let runde = 0;
  let szene = ''; // eroeffnung | plan | ehrung
  let applausAb = 0;

  const imFinale = () => runde === RUNDEN.length - 1;
  const kannBeginnen = () => foes.every(Boolean) && kannStarten();

  function feiere(neu) {
    szene = neu;
    allesRuhig();
    state = 'feier';
    clock = 0;
    body.className = 'feier';
    teller.visible = false;
    if (szene === 'ehrung') buehne.siegerehrung(heroes[hero]);
    else buehne.eroeffnung(heroes[hero]);
    zeigeFiguren();
  }

  function beginne() {
    if (!kannBeginnen()) return;
    laeuft = true;
    runde = 0;
    siege = [0, 0];
    feiere('eroeffnung');
    say('Herzlich willkommen zum Turnier!');
    ton.spiel('fanfare');
  }

  /* ---------- Turnierplan ---------- */
  const portrait = (adresse) => (adresse ? `<img src="${adresse}" alt="">` : '');
  const paarung = (gegner, i) => {
    const stand = i < runde ? 'gewonnen' : i === runde ? 'jetzt' : 'spaeter';
    const kaempfer = KAEMPFER[hero].name;
    return `<li class="${stand}"><b>${RUNDEN[i]}</b>
      <div>${portrait(bilder[hero])}<i>gegen</i>${portrait(gegnerBilder[i])}</div>
      <p>${kaempfer} gegen ${gegner.name}</p>${i < runde ? '<small>Gewonnen</small>' : ''}</li>`;
  };
  function zeigePlan() {
    szene = 'plan';
    say('');
    $('runden').innerHTML = STUFEN.map(paarung).join('');
    $('antreten').textContent = `${RUNDEN[runde]} starten`;
    $('plan').hidden = false;
    $('antreten').focus({ preventScroll: true });
  }
  function kaempfe() {
    $('plan').hidden = true;
    choose(hero, runde);
    fight();
  }

  /* ---------- Nach dem Kampf ---------- */
  /* Beschriftung des großen Knopfs unter dem Ergebnis */
  function knopfText() {
    if (state === 'feier') return 'Neues Turnier';
    if (!p1.win) return `${RUNDEN[runde]} nochmal`;
    return imFinale() ? 'Zur Siegerehrung' : 'Zum Turnierplan';
  }
  function weiter() {
    if (state === 'feier') return beginne();
    if (!p1.win) return fight();
    if (imFinale()) return ehre();
    runde++;
    feiere('eroeffnung');
    zeigePlan();
  }
  function ehre() {
    feiere('ehrung');
    applausAb = 0;
    say(KAEMPFER[hero].name + ' gewinnt das Turnier!');
    ton.spiel('fanfare');
  }

  function schritt(dt) {
    buehne.schritt(dt);
    if (szene === 'eroeffnung' && clock > BEGRUESSUNG) zeigePlan();
    if (szene !== 'ehrung') return;
    if (clock >= applausAb && clock < APPLAUS.bis) {
      applausAb = clock + APPLAUS.abstand;
      ton.spiel('applaus');
    }
    if (clock > FEIER && $('end').hidden) endbildschirm();
  }

  function schluss() {
    laeuft = false;
    $('plan').hidden = true;
  }

  return {
    beginne,
    kannBeginnen,
    kaempfe,
    knopfText,
    weiter,
    schritt,
    schluss,
    get laeuft() {
      return laeuft;
    },
    get ehrung() {
      return szene === 'ehrung';
    },
  };
})();
