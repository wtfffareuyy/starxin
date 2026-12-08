(() => {
const stage = document.getElementById('stage');
if (!window.THREE) return;
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
stage.appendChild(renderer.domElement);
document.body.classList.add('ready');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);
scene.add(new THREE.HemisphereLight(0xffffff, 0x55585c, .8));
const key = new THREE.DirectionalLight(0xffffff, .7);
key.position.set(-6, 8, 10);
const rim = new THREE.DirectionalLight(0xffffff, .5);
rim.position.set(9, 2, -5);
scene.add(key, rim);
const mat = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });

// ---------- Extruded logo (no background) ----------
const logo = new THREE.Group();
const ink = mat(0x1b1d20, .35, { metalness: .45 });
const edge = mat(0x6c7075, .3, { metalness: .7 });
const S = 1 / 80, CX = 512, CY = 512;
const toPts = a => a.map(([x, y]) => new THREE.Vector2((x - CX) * S, (CY - y) * S));
window.LOGO_SHAPES.forEach(s => {
  const shape = new THREE.Shape(toPts(s.o));
  s.h.forEach(h => shape.holes.push(new THREE.Path(toPts(h))));
  const depth = s.g === 'mark' ? .85 : .5;
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .04, bevelSize: .018, bevelSegments: 2 });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, [ink, edge]);
  logo.add(mesh);
});
scene.add(logo);

// ---------- The logo moves only when the visitor moves it ----------
let dragging = false, lastX = 0, lastY = 0;
const render = () => renderer.render(scene, camera);
function turn(dy, dx) {
  logo.rotation.y += dy;
  logo.rotation.x = Math.max(-1.2, Math.min(1.2, logo.rotation.x + dx));
  render();
}
stage.addEventListener('pointerdown', e => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (!dragging) return;
  turn((e.clientX - lastX) * .01, (e.clientY - lastY) * .008);
  lastX = e.clientX; lastY = e.clientY;
});
['pointerup', 'pointercancel'].forEach(n => stage.addEventListener(n, () => dragging = false));
stage.addEventListener('keydown', e => {
  const step = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[e.key];
  if (step) { e.preventDefault(); turn(...step); }
});
document.getElementById('reset').addEventListener('click', () => { logo.rotation.set(0, 0, 0); render(); });

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.z = Math.max(8.4 / (2 * tan), 8 / (2 * tan * camera.aspect));
  camera.updateProjectionMatrix();
  render();
}
addEventListener('resize', resize);
resize();
})();

// Copy wallet addresses (works even if the 3D logo cannot load)
document.querySelectorAll('.copy').forEach(button => button.addEventListener('click', async () => {
  const code = button.parentElement.querySelector('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    button.textContent = 'Copied';
  } catch (e) {
    getSelection().selectAllChildren(code);
    button.textContent = 'Selected';
  }
  setTimeout(() => button.textContent = 'Copy', 2000);
}));
