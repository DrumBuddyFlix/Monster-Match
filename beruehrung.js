/* ========== BERÜHRUNG ==========
   Verhindert, dass der Browser schnelle Daumen für seine eigenen Gesten hält: zweimal Tippen oder zwei Finger zum Zoomen,
   langes Drücken für die Textlupe. Das meiste erledigt touch-action in stil.css, Safari braucht zusätzlich das hier. */
{
  const STEUERUNG = '[data-k], [data-q]';
  const imMenueknopf = (ziel) => !!ziel.closest?.('button, input')?.matches(`:not(${STEUERUNG})`);
  // Ist die Seite trotz allem vergrößert, müssen zwei Finger sie wieder kleiner machen können
  const vergroessert = () => (window.visualViewport?.scale || 1) > 1.01;
  const verhindere = (e) => {
    if (e.cancelable && !vergroessert()) e.preventDefault();
  };
  const aktiv = { passive: false }; // sonst darf man nichts verhindern

  // Im Kampf gehört jede Berührung dem Spiel, außer auf Knöpfen wie „Menü“. Die brauchen ihren Klick
  document.addEventListener('touchstart', (e) => imKampf() && !imMenueknopf(e.target) && verhindere(e), aktiv);
  document.addEventListener('touchmove', (e) => e.touches.length > 1 && verhindere(e), aktiv);
  for (const geste of ['gesturestart', 'gesturechange', 'dblclick'])
    document.addEventListener(geste, verhindere, aktiv);

  window.visualViewport?.addEventListener('resize', () => body.toggleAttribute('data-vergroessert', vergroessert()));
}
