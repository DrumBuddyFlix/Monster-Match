/* ========== GRAFIK ==========
   Zeichenfläche, Szene und Kamera. Darauf bauen himmel.js, licht.js, arena.js, partikel.js und bild.js auf. */
const canvas = document.getElementById('c');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; // Gerät wünscht wenig Bewegung

const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
R.info.autoReset = false;

const scene = new T.Scene();
const cam = new T.PerspectiveCamera(38, 1, 0.1, 260);

/* Eine Fläche über das ganze Bild, um Bilder zu berechnen statt Körper zu zeichnen */
const pass = (() => {
  const flaeche = new T.Mesh(new T.PlaneGeometry(2, 2));
  const szene = new T.Scene();
  const kamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  flaeche.frustumCulled = false;
  szene.add(flaeche);
  return (material, ziel) => {
    flaeche.material = material;
    R.setRenderTarget(ziel);
    R.render(szene, kamera);
  };
})();
const VOLLBILD = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
