import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const canvas = document.querySelector('#shirt3d');
const scene = new THREE.Scene();
scene.background = null;
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 0.35, 6.2);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 4.6;
controls.maxDistance = 8;
controls.minPolarAngle = 0.48;
controls.maxPolarAngle = 2.55;
controls.rotateSpeed = 0.72;
controls.target.set(0, 0.05, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c5, 2.0));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
keyLight.position.set(-3.5, 5, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xffe3d2, 1.0);
fillLight.position.set(4, 1.5, 2.5);
scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0xffffff, 1.3);
rimLight.position.set(0, 3, -4);
scene.add(rimLight);

const shirt = new THREE.Group();
scene.add(shirt);
const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#f4f2ed', roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });
const trimMaterial = new THREE.MeshStandardMaterial({ color: '#e8e5df', roughness: 0.9, side: THREE.DoubleSide });
const detailMaterial = new THREE.MeshStandardMaterial({ color: '#d7d3cb', roughness: 0.95 });

function widthAt(t) {
  const stops = [[0, .55], [.075, .82], [.19, .96], [.48, .91], [.78, .87], [1, .84]];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, w0] = stops[i], [t1, w1] = stops[i + 1];
    if (t >= t0 && t <= t1) return w0 + (w1 - w0) * ((t - t0) / (t1 - t0));
  }
  return .84;
}

function makePanel(back = false, offset = 0) {
  const rows = 42, cols = 36;
  const positions = [], uvs = [], indices = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const topY = 1.38 + .13 * Math.pow(Math.abs(2 * u - 1), 2.2);
      const y = topY + (-1.52 - topY) * v;
      const w = widthAt(v);
      const x = (u - .5) * 2 * w;
      const curve = Math.max(0, 1 - Math.pow((u - .5) * 2, 2));
      const z = back ? (-.155 - .105 * curve + offset) : (.155 + .12 * curve + offset);
      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + 1;
      const d = (r + 1) * (cols + 1) + c + 1;
      const e = d - 1;
      if (back) indices.push(a, b, e, b, d, e);
      else indices.push(a, e, b, b, e, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const frontGeo = makePanel(false, 0);
const backGeo = makePanel(true, 0);
const frontOverlayGeo = makePanel(false, .009);
const backOverlayGeo = makePanel(true, -.009);
const frontBody = new THREE.Mesh(frontGeo, bodyMaterial);
const backBody = new THREE.Mesh(backGeo, bodyMaterial);
frontBody.castShadow = backBody.castShadow = true;
frontBody.receiveShadow = backBody.receiveShadow = true;
shirt.add(frontBody, backBody);

function createSleeve(side) {
  const sleeveGeo = new THREE.CylinderGeometry(.235, .315, .88, 36, 5, false);
  const sleeve = new THREE.Mesh(sleeveGeo, bodyMaterial);
  sleeve.position.set(side * .91, .87, 0);
  sleeve.rotation.z = side * (Math.PI * .23);
  sleeve.rotation.x = side * .04;
  sleeve.castShadow = true;
  sleeve.receiveShadow = true;
  shirt.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(.235, .025, 8, 36), trimMaterial);
  cuff.position.set(side * 1.18, .47, 0);
  cuff.rotation.z = side * (Math.PI * .23);
  cuff.rotation.x = Math.PI / 2;
  shirt.add(cuff);
}
createSleeve(-1);
createSleeve(1);

// Collar ring and soft ribbing.
const collarOuter = new THREE.Mesh(new THREE.TorusGeometry(.255, .058, 14, 56), trimMaterial);
collarOuter.position.set(0, 1.35, 0.015);
collarOuter.rotation.x = Math.PI / 2;
shirt.add(collarOuter);
const collarInner = new THREE.Mesh(new THREE.TorusGeometry(.207, .018, 10, 56), detailMaterial);
collarInner.position.set(0, 1.355, 0.035);
collarInner.rotation.x = Math.PI / 2;
shirt.add(collarInner);

// Subtle hem line across the front and back.
function addHem(back = false) {
  const z = back ? -.265 : .275;
  const pts = [];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    pts.push(new THREE.Vector3((u - .5) * 1.68, -1.47 + .018 * Math.pow(Math.abs(2*u-1), 2), z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const hem = new THREE.Mesh(new THREE.TubeGeometry(curve, 50, .006, 6, false), detailMaterial);
  shirt.add(hem);
}
addHem(false); addHem(true);

// Print surfaces use transparent canvas textures so uploaded artwork remains editable.
function newDesignCanvas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; return c;
}
const designState = {
  front: { image: null, text: '' },
  back: { image: null, text: '' }
};
const designCanvases = { front: newDesignCanvas(), back: newDesignCanvas() };
const designContexts = { front: designCanvases.front.getContext('2d'), back: designCanvases.back.getContext('2d') };
const designTextures = {};
const designMeshes = {};
for (const side of ['front', 'back']) {
  const tex = new THREE.CanvasTexture(designCanvases[side]);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  designTextures[side] = tex;
  const material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(side === 'front' ? frontOverlayGeo : backOverlayGeo, material);
  mesh.renderOrder = 2;
  designMeshes[side] = mesh;
  shirt.add(mesh);
}

let printWidth = 21;
let selectedSide = 'front';
let selectedColor = '#f4f2ed';
function drawSide(side) {
  const ctx = designContexts[side];
  ctx.clearRect(0, 0, 1024, 1024);
  const state = designState[side];
  const scale = printWidth / 21;
  if (state.image) {
    const maxW = 410 * scale;
    const maxH = 440 * scale;
    const ratio = Math.min(maxW / state.image.width, maxH / state.image.height, 1.8);
    const w = state.image.width * ratio;
    const h = state.image.height * ratio;
    ctx.drawImage(state.image, 512 - w / 2, 438 - h / 2, w, h);
  }
  if (state.text) {
    const fontPx = Math.round(62 * Math.min(scale, 1.45));
    ctx.save();
    ctx.font = `800 ${fontPx}px Manrope, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = selectedColor.toLowerCase() === '#171717' ? '#ffffff' : '#20201f';
    ctx.shadowColor = 'rgba(0,0,0,0)';
    const maxLine = 760;
    let text = state.text;
    while (ctx.measureText(text).width > maxLine && text.length > 2) text = text.slice(0, -1);
    const y = state.image ? 700 : 505;
    ctx.fillText(text, 512, y, maxLine);
    ctx.restore();
  }
  designTextures[side].needsUpdate = true;
}
drawSide('front'); drawSide('back');

// A subtle floor shadow keeps the garment grounded without making the page visually heavy.
const shadowPlane = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshBasicMaterial({ color: 0x918a80, transparent: true, opacity: .10 }));
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.set(0, -1.64, 0);
shadowPlane.scale.set(1.2, .45, 1);
scene.add(shadowPlane);

function resizeRenderer() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
const resizeObserver = new ResizeObserver(resizeRenderer);
resizeObserver.observe(canvas);
resizeRenderer();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

function setCameraView(view) {
  const positions = {
    front: [0, .28, 6.2],
    back: [0, .28, -6.2],
    side: [6.2, .28, .1]
  };
  const [x, y, z] = positions[view];
  camera.position.set(x, y, z);
  controls.target.set(0, 0.05, 0);
  controls.update();
  document.querySelectorAll('.view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
}
document.querySelectorAll('.view-btn').forEach(btn => btn.addEventListener('click', () => setCameraView(btn.dataset.view)));
const autoRotateBtn = document.querySelector('#autoRotateBtn');
autoRotateBtn.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  controls.autoRotateSpeed = 1.3;
  autoRotateBtn.classList.toggle('active', controls.autoRotate);
  showToast(controls.autoRotate ? '360° otomatik döndürme açık.' : 'Otomatik döndürme durduruldu.');
});
document.querySelectorAll('[data-side]').forEach(btn => btn.addEventListener('click', () => {
  selectedSide = btn.dataset.side;
  document.querySelectorAll('[data-side]').forEach(b => b.classList.toggle('active', b === btn));
}));

document.querySelector('#artUpload').addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('Lütfen bir görsel dosyası seç.'); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    designState[selectedSide].image = img;
    drawSide(selectedSide);
    URL.revokeObjectURL(url);
    showToast(`${selectedSide === 'front' ? 'Ön' : 'Arka'} yüz tasarımı yüklendi.`);
  };
  img.onerror = () => { URL.revokeObjectURL(url); showToast('Görsel açılamadı. Başka bir dosya dene.'); };
  img.src = url;
  event.target.value = '';
});

document.querySelector('#addText').addEventListener('click', () => {
  const field = document.querySelector('#designText');
  const text = field.value.trim();
  if (!text) { showToast('Önce eklemek istediğin yazıyı gir.'); field.focus(); return; }
  designState[selectedSide].text = text;
  drawSide(selectedSide);
  showToast('Yazı tasarımına eklendi.');
});
document.querySelector('#designText').addEventListener('keydown', e => { if (e.key === 'Enter') document.querySelector('#addText').click(); });

document.querySelectorAll('.swatch').forEach(btn => btn.addEventListener('click', () => {
  selectedColor = btn.dataset.color;
  bodyMaterial.color.set(selectedColor);
  document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('active', s === btn));
  drawSide('front'); drawSide('back');
}));

document.querySelector('#printSize').addEventListener('input', event => {
  printWidth = Number(event.target.value);
  document.querySelector('#sizeValue').textContent = `${printWidth} cm`;
  const price = getUnitPrice(printWidth);
  document.querySelector('#priceValue').textContent = `${price} TL`;
  drawSide('front'); drawSide('back');
});
function getUnitPrice(width) {
  if (width <= 21) return 150;
  if (width <= 30) return 250;
  return 350 + Math.ceil((width - 30) / 6) * 50;
}

let cartItems = 0;
document.querySelector('#addToCart').addEventListener('click', () => {
  cartItems += 1;
  document.querySelector('#cartCount').textContent = `Sepet · ${cartItems}`;
  const size = document.querySelector('#sizeSelect').value;
  const price = getUnitPrice(printWidth);
  showToast(`${size} beden tasarım sepete eklendi · ${price} TL`);
});

document.querySelectorAll('.category-card').forEach(card => card.addEventListener('click', event => {
  const category = card.dataset.category;
  if (category !== 'Tişört') {
    event.preventDefault();
    showToast(`${category} için 3D ürün modeli sonraki entegrasyon aşamasında eklenecek.`);
  } else {
    showToast('Tişört tasarım stüdyosuna yönlendiriliyorsun.');
  }
}));

document.querySelector('#menuToggle').addEventListener('click', () => document.querySelector('#navLinks').classList.toggle('open'));
document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => document.querySelector('#navLinks').classList.remove('open')));
document.querySelector('#year').textContent = new Date().getFullYear();

let toastTimer;
window.showToast = function(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
};
