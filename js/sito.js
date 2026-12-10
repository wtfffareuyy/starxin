// L'Autobella — vetrina che si muove con lo scorrimento.
// Un solo canvas fisso dietro la pagina: ogni sezione ha il suo prodotto,
// che entra dal lato libero, gira mentre scorri ed esce quando passi oltre.
(() => {
'use strict';
// librerie caricate da js/librerie-three.min.js, modelli da js/modelli-3d.js
const { THREE, GLTFLoader, MeshoptDecoder, RoomEnvironment } = window.LIB;
const MODELLI = window.MODELLI;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- orari (ora italiana)
const ORARI = {
  0: [], 1: [[960, 1185]],
  2: [[525, 765], [960, 1185]], 3: [[525, 765], [960, 1185]], 4: [[525, 765], [960, 1185]], 5: [[525, 765], [960, 1185]],
  6: [[555, 765], [960, 1185]],
};
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const hhmm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
function oraItalia() {
  const p = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const g = { dom: 0, lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6 }[p.find(x => x.type === 'weekday').value.slice(0, 3).toLowerCase()];
  return { g, min: (+p.find(x => x.type === 'hour').value % 24) * 60 + +p.find(x => x.type === 'minute').value };
}
function stato() {
  const { g, min } = oraItalia();
  for (const [a, b] of ORARI[g]) if (min >= a && min < b) return { aperto: true, testo: b - min <= 30 ? `Aperto, ma chiudiamo alle ${hhmm(b)}` : `Aperto adesso · fino alle ${hhmm(b)}` };
  for (let k = 0; k < 8; k++) {
    const gg = (g + k) % 7;
    for (const [a] of ORARI[gg]) if (k > 0 || a > min) return { aperto: false, testo: `Ora chiuso · riapriamo ${k === 0 ? 'oggi' : k === 1 ? 'domani' : GIORNI[gg]} alle ${hhmm(a)}` };
  }
  return { aperto: false, testo: 'Ora chiuso' };
}
function aggiornaOrari() {
  const s = stato();
  $$('[data-stato]').forEach(el => { el.textContent = s.testo; el.classList.toggle('aperto', s.aperto); });
  const { g } = oraItalia();
  $$('#orari tr').forEach(tr => tr.classList.toggle('oggi', tr.dataset.g.split(',').map(Number).includes(g)));
}
aggiornaOrari();
setInterval(aggiornaOrari, 30000);

// ---------------------------------------------------------------- informativa
const dlg = $('#privacy');
$$('[data-privacy]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); dlg.showModal(); }));
$('#privacy button')?.addEventListener('click', () => dlg.close());
dlg?.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

// ---------------------------------------------------------------- indice laterale
const scene = $$('.scena');
const indice = $('#indice');
scene.forEach((s, i) => {
  const a = document.createElement('a');
  a.href = '#' + s.id;
  a.textContent = s.dataset.nome;
  indice.appendChild(a);
});
const vociIndice = $$('#indice a');

// le scritte entrano quando la sezione arriva
const osserva = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('dentro-vista')), { threshold: 0.25 });
$$('.scena .testo, .riveli').forEach(el => osserva.observe(el));

// ---------------------------------------------------------------- 3D
const tela = $('#tela');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true }); }
catch (e) { document.documentElement.classList.add('senza3d'); }
if (renderer) avvia().catch(e => { console.warn(e); document.documentElement.classList.add('senza3d'); });

function b64(s) {
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
function tex(w, h, disegna) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// pila a bottone (disegnata qui, nessun marchio)
function pila() {
  const faccia = tex(256, 256, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#f4f4f2'); g.addColorStop(1, '#b9b8b3');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#3b3833'; x.textAlign = 'center';
    x.font = '700 50px Arial, sans-serif'; x.fillText('CR2032', w / 2, h / 2 + 8);
    x.font = '600 30px Arial, sans-serif'; x.fillText('3V  +', w / 2, h / 2 + 50);
  });
  const metallo = new THREE.MeshStandardMaterial({ color: 0xcfcdc8, metalness: 0.9, roughness: 0.28 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 64), [metallo, new THREE.MeshStandardMaterial({ map: faccia, metalness: 0.75, roughness: 0.3 }), metallo]);
  m.rotation.x = Math.PI / 2;
  const g = new THREE.Group(); g.add(m); return g;
}

// parasole a fisarmonica con un sole stampato sopra
function parasole() {
  const stampa = tex(1024, 512, (x, w, h) => {
    x.fillStyle = '#e9e4da'; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(60,50,40,.12)'; x.lineWidth = 3;
    for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(i * w / 40, 0); x.lineTo(i * w / 40, h); x.stroke(); }
    x.translate(w / 2, h / 2);
    x.fillStyle = '#c23a22';
    x.beginPath(); x.arc(0, 0, 78, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#c23a22'; x.lineWidth = 16; x.lineCap = 'round';
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; x.beginPath(); x.moveTo(Math.cos(a) * 112, Math.sin(a) * 112); x.lineTo(Math.cos(a) * 158, Math.sin(a) * 158); x.stroke(); }
  });
  const geo = new THREE.PlaneGeometry(2, 1, 120, 1), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const X = pos.getX(i), f = ((X + 1) * 20) % 1;
    pos.setZ(i, Math.abs(f - 0.5) * 0.09);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: stampa, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide, flatShading: true })));
  return g;
}

async function avvia() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const luce = new THREE.DirectionalLight(0xfff0dc, 1.7);
  luce.position.set(3, 5, 4);
  scena.add(luce);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  cam.position.set(0, 0.35, 6);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const carica = id => new Promise((ok, ko) => loader.parse(b64(MODELLI[id]), '', g => ok(g.scene), ko));
  const misura = (obj, grande = 1.6) => {
    const box = new THREE.Box3().setFromObject(obj), d = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    obj.position.sub(c);
    const g = new THREE.Group(); g.add(obj);
    g.scale.setScalar(grande / Math.max(d.x, d.y, d.z));
    return g;
  };

  // un pezzo (o due) per ogni sezione con data-modello
  const costruttori = {
    cerchi: async () => misura(await carica('oc'), 1.75),
    volante: async () => misura(await carica('sc'), 1.7),
    profumi: async () => misura(await carica('ac'), 1.5),
    batterie: async () => {
      const g = new THREE.Group();
      const k = misura(await carica('_c'), 1.45); k.position.set(0.25, 0.05, 0); k.rotation.z = -0.25;
      const p = misura(pila(), 0.7); p.position.set(-0.7, -0.35, 0.3); p.userData.gira = true;
      g.add(k, p); return g;
    },
    parasole: async () => misura(parasole(), 1.9),
    portabici: async () => misura(await carica('hc'), 1.75),
  };

  // basamento: ombra morbida + un anello sottile disegnato
  const base = new THREE.Group();
  const ombra = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({
    map: tex(256, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(60,45,30,.5)'); g.addColorStop(1, 'rgba(60,45,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }),
    transparent: true, depthWrite: false,
  }));
  ombra.rotation.x = -Math.PI / 2;
  const anello = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.2, 128), new THREE.MeshBasicMaterial({ color: 0xc23a22, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  anello.rotation.x = -Math.PI / 2;
  base.add(ombra, anello);

  const pezzi = [];
  for (const s of scene) {
    const id = s.dataset.modello;
    if (!id || !costruttori[id]) { pezzi.push(null); continue; }
    try {
      const obj = await costruttori[id]();
      const perno = new THREE.Group();
      perno.add(obj);
      const b = base.clone(); b.traverse(m => { if (m.material) m.material = m.material.clone(); }); b.position.y = -1.05; perno.add(b);
      perno.visible = false;
      perno.userData = { obj, b };
      scena.add(perno);
      pezzi.push(perno);
    } catch (e) { console.warn('modello non caricato', id, e); pezzi.push(null); }
  }

  let W = 1, H = 1, mobile = false;
  function dimensiona() {
    W = innerWidth; H = innerHeight; mobile = W < 900;
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    cam.fov = mobile ? 42 : 30;
    cam.updateProjectionMatrix();
  }
  dimensiona();
  addEventListener('resize', dimensiona);

  // il mouse sposta appena la vista (sui computer)
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / W - 0.5; ty = e.clientY / H - 0.5; } });

  // ogni pezzo segue la posizione della sua sezione sullo schermo
  const metaLarghezza = () => Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z * cam.aspect;
  let prima = performance.now(), giro = 0;
  function disegna(t) {
    requestAnimationFrame(disegna);
    const dt = Math.max(0, Math.min(0.05, (t - prima) / 1000)); prima = t;
    if (!ridotto) giro += dt * 0.25;
    mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4);
    const hw = metaLarghezza();
    let attiva = -1, migliore = 9;
    scene.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      // p: 0 quando la sezione è al centro, -1 sotto lo schermo, +1 sopra
      const p = ((H / 2) - (r.top + r.height / 2)) / (H * 0.9);
      if (Math.abs(p) < migliore) { migliore = Math.abs(p); attiva = i; }
      const pz = pezzi[i];
      if (!pz) return;
      const vis = Math.abs(p) < 1.15;
      pz.visible = vis;
      if (!vis) return;
      const lato = s.classList.contains('destra') ? -1 : 1; // il prodotto sta dalla parte opposta al testo
      const k = Math.max(0, Math.min(1, 1.25 - Math.abs(p) * 1.7)); // arriva quando la sezione è quasi al centro
      const ease = 1 - Math.pow(1 - k, 3);
      if (mobile) {
        // sul telefono: in alto sopra il foglio col testo; nella prima schermata sta sotto il titolo
        const y0 = i === 0 ? -1.55 : 0.95;
        pz.position.set(0, y0 - p * 2.6, 0);
        pz.scale.setScalar((i === 0 ? 0.55 : 0.75) * (0.8 + 0.2 * ease));
      } else {
        // entra ed esce dal bordo dello schermo, così non passa sopra le scritte dell'altra sezione
        const fuori = 1 - ease;
        const x = lato * hw * 0.4 + lato * fuori * fuori * hw * 1.2;
        // segue la sua sezione mentre scorri (un po' più lento della pagina)
        const altezza = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z * 2;
        pz.position.set(x, p * 0.9 * altezza * 0.85 + 0.3, 0);
        pz.scale.setScalar(0.7 + 0.3 * ease);
      }
      const { obj, b } = pz.userData;
      obj.rotation.set(0.12 + my * 0.25, p * 2.4 + giro + mx * 0.6 - lato * 0.35, 0);
      obj.position.y = Math.sin(t / 1100 + i) * 0.04 * ease;
      obj.children.forEach(c => { if (c.userData.gira) c.rotation.y = t / 900; });
      b.children[1].material.opacity = 0.55 * ease;
      b.children[0].material.opacity = ease;
    });
    vociIndice.forEach((a, i) => a.classList.toggle('qui', i === attiva && migliore < 0.6));
    indice.classList.toggle('nascosto', migliore > 0.45);
    renderer.render(scena, cam);
  }
  requestAnimationFrame(disegna);
  document.documentElement.classList.add('pronto3d');
}
})();
