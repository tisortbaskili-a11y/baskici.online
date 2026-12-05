import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

const MODEL_URL = 'https://cdn.mint.gg/owned-artifacts/458fae7dde065a18127e6184bf8186b06641f20e89aa858e45153e5352874b62';
const canvas = document.querySelector('#shirtCanvas');
const stage = document.querySelector('#threeStage');
const loaderCover = document.querySelector('#canvasLoader');
const toast = document.querySelector('#toast');
const phone = '905010215332';

let scene, camera, renderer, controls, shirtRoot, shirtMesh, shirtMaterials=[];
let animationFrame, clothTime=0, clothEnergy=0, lastTheta=0, lastControlTime=0;
let activeDesignTexture=null, activeDesignObjectURL=null, activeDecal=null, activeDecalMaterial=null, activeDesignRecord=null, lastSurfaceHit=null;
const designRecords=[];
let isMoveMode=false, isDraggingDesign=false, currentColor='#f3f1eb', currentSide='front';
let decalWidthCm=21, currentDesignName='';

const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();
const clock=new THREE.Clock();

function notify(message){
  toast.textContent=message;toast.classList.add('show');
  clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('show'),2600);
}
function initScene(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color('#eeece6');
  camera=new THREE.PerspectiveCamera(32,stage.clientWidth/stage.clientHeight,.1,100);
  camera.position.set(0,.1,3.25);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(stage.clientWidth,stage.clientHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene.add(new THREE.HemisphereLight(0xffffff,0xaaa49a,2.15));
  const key=new THREE.DirectionalLight(0xfff5e8,3.1);key.position.set(-2.5,3.6,4.5);key.castShadow=true;scene.add(key);
  const fill=new THREE.DirectionalLight(0xdce7ff,1.25);fill.position.set(3,1.5,-3);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,1.2);rim.position.set(0,2,-4);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.2,64),new THREE.MeshBasicMaterial({color:'#e7e3dc'}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.83;scene.add(floor);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.065;controls.enablePan=false;
  controls.minDistance=2.05;controls.maxDistance=4.5;
  controls.minPolarAngle=.35;controls.maxPolarAngle=2.55;
  controls.target.set(0,0,0);controls.update();
  lastTheta=controls.getAzimuthalAngle();lastControlTime=performance.now();
  controls.addEventListener('change',()=>{
    const now=performance.now(),theta=controls.getAzimuthalAngle();
    const dt=Math.max(.008,(now-lastControlTime)/1000);
    let delta=theta-lastTheta;while(delta>Math.PI)delta-=Math.PI*2;while(delta< -Math.PI)delta+=Math.PI*2;
    const speed=Math.abs(delta)/dt;
    clothEnergy=Math.min(1,Math.max(clothEnergy,Math.min(1,speed*.11)));
    lastTheta=theta;lastControlTime=now;
    updateMotionLabel(speed);
  });
  const loader=new GLTFLoader();
  loader.load(MODEL_URL,gltf=>{
    shirtRoot=gltf.scene;
    const bounds=new THREE.Box3().setFromObject(shirtRoot);
    const size=bounds.getSize(new THREE.Vector3());
    const center=bounds.getCenter(new THREE.Vector3());
    const scale=1.52/size.y;
    shirtRoot.scale.setScalar(scale);
    shirtRoot.position.set(-center.x*scale,-center.y*scale,-center.z*scale);
    shirtRoot.traverse(node=>{
      if(!node.isMesh)return;
      node.castShadow=true;node.receiveShadow=true;
      const mats=Array.isArray(node.material)?node.material:[node.material];
      mats.forEach(mat=>{
        mat.side=THREE.DoubleSide;
        if(mat.color)mat.color.set(currentColor);
        mat.roughness=Math.max(.78,mat.roughness||.8);
        mat.metalness=0;
        addFabricResponse(mat);
        shirtMaterials.push(mat);
      });
      if(!shirtMesh)shirtMesh=node;
    });
    scene.add(shirtRoot);
    // Calibrate camera framing around the scaled shirt.
    camera.position.set(0,.03,3.15);controls.target.set(0,0,0);controls.update();
    loaderCover.style.display='none';
    notify('Gerçek kumaş dokulu tişört yüklendi.');
    animate();
  },xhr=>{
    if(xhr.total)loaderCover.querySelector('b').textContent=`3D model yükleniyor · ${Math.round(xhr.loaded/xhr.total*100)}%`;
  },err=>{
    console.error(err);
    loaderCover.innerHTML='<b>3D model yüklenemedi</b><small>Bağlantıyı kontrol edip sayfayı yenileyin.</small>';
  });
}

function addFabricResponse(material){
  const uniforms={uFabricTime:{value:0},uFabricEnergy:{value:0}};
  material.onBeforeCompile=shader=>{
    shader.uniforms.uFabricTime=uniforms.uFabricTime;
    shader.uniforms.uFabricEnergy=uniforms.uFabricEnergy;
    shader.vertexShader=`uniform float uFabricTime;\nuniform float uFabricEnergy;\n`+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float waveA = sin(position.y * 8.7 + uFabricTime * 8.0 + position.x * 5.2);
       float waveB = sin(position.x * 13.5 - uFabricTime * 10.5 + position.z * 7.0);
       float waveC = sin(position.y * 16.0 - uFabricTime * 6.4 + position.z * 9.0);
       float sleeveMotion = 0.45 + abs(normal.x) * 0.75;
       float fabricFlutter = (waveA * 0.0065 + waveB * 0.0032 + waveC * 0.0018) * uFabricEnergy * sleeveMotion;
       transformed += objectNormal * fabricFlutter;
       transformed.x += waveB * 0.0018 * uFabricEnergy * sleeveMotion;`
    );
    material.userData.fabricShader=shader;
  };
  material.customProgramCacheKey=()=> 'baskili-speed-cloth-v1';
  material.userData.fabricUniforms=uniforms;
  material.needsUpdate=true;
}

function animate(){
  animationFrame=requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  clothTime+=dt;
  clothEnergy*=Math.exp(-dt*2.6);
  for(const material of shirtMaterials){
    const uniforms=material.userData.fabricUniforms;
    if(uniforms){uniforms.uFabricTime.value=clothTime;uniforms.uFabricEnergy.value=clothEnergy;}
  }
  controls.update();
  renderer.render(scene,camera);
}
function resize(){
  if(!renderer||!camera)return;
  const w=stage.clientWidth,h=stage.clientHeight;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
}
window.addEventListener('resize',resize);

function setShirtColor(color){
  currentColor=color;
  shirtMaterials.forEach(mat=>{if(mat.color)mat.color.set(color);});
  document.querySelectorAll('.swatch').forEach(btn=>btn.classList.toggle('selected',btn.dataset.color===color));
}
document.querySelectorAll('.swatch').forEach(btn=>btn.addEventListener('click',()=>setShirtColor(btn.dataset.color)));

function setCameraView(view){
  currentSide=view;
  const poses={
    front:[0,.06,3.15],
    back:[0,.06,-3.15],
    left:[-3.15,.06,0],
    right:[3.15,.06,0]
  };
  const p=poses[view]||poses.front;
  camera.position.set(...p);
  controls.target.set(0,0,0);controls.update();
  document.querySelectorAll('.view-btn').forEach(btn=>btn.classList.toggle('active',btn.dataset.view===view));
}
document.querySelectorAll('.view-btn').forEach(btn=>btn.addEventListener('click',()=>setCameraView(btn.dataset.view)));
document.querySelector('#resetCamera').addEventListener('click',()=>setCameraView('front'));

function canvasPointer(event){
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  return raycaster.intersectObject(shirtRoot,true).filter(hit=>hit.object.isMesh);
}
function createDecalAt(hit){
  if(!activeDesignRecord?.texture||!hit)return;
  lastSurfaceHit=hit;
  const record=activeDesignRecord;
  record.lastHit=hit;
  if(record.mesh){
    scene.remove(record.mesh);
    record.mesh.geometry.dispose();
  }
  const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
  const position=hit.point.clone().addScaledVector(normal,.006);
  const quaternion=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal);
  const orientation=new THREE.Euler().setFromQuaternion(quaternion);
  const width=decalWidthCm/100;
  const image=record.texture.image;
  const aspect=(image?.width||1)/(image?.height||1);
  const height=Math.min(width/Math.max(aspect,.15),.58);
  const projectorSize=new THREE.Vector3(width,height,.11);
  try{
    const geometry=new DecalGeometry(hit.object,position,orientation,projectorSize);
    record.mesh=new THREE.Mesh(geometry,record.material);
    record.mesh.renderOrder=4;
    record.mesh.userData.designId=record.id;
    scene.add(record.mesh);
    activeDecal=record.mesh;
    activeDesignTexture=record.texture;
    activeDecalMaterial=record.material;
  }catch(error){console.warn('Baskı yerleşimi başarısız',error);}
}
function aimToChest(){
  if(!shirtRoot)return;
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set(0,.12);raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObject(shirtRoot,true).filter(hit=>hit.object.isMesh);
  if(hits.length)createDecalAt(hits[0]);
}
function loadDesign(file){
  if(!file)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){notify('PNG, JPG veya WEBP dosyası seç.');return;}
  const objectURL=URL.createObjectURL(file);
  const image=new Image();
  image.onload=()=>{
    const texture=new THREE.Texture(image);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
    texture.needsUpdate=true;
    const material=new THREE.MeshStandardMaterial({
      map:texture,transparent:true,alphaTest:.025,roughness:.86,metalness:0,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide
    });
    const record={id:`design-${Date.now()}-${designRecords.length}`,name:file.name,texture,material,objectURL,mesh:null};
    designRecords.push(record);
    activeDesignRecord=record;
    activeDesignObjectURL=objectURL;
    activeDesignTexture=texture;
    activeDecalMaterial=material;
    activeDecal=null;
    document.querySelector('#designFilename').textContent=`${file.name} · ${designRecords.length} katman`;
    document.querySelector('#designFile').hidden=false;
    document.querySelector('#moveMode').disabled=false;
    document.querySelector('#placementState').textContent='Yeni mockup eklendi · sürükleyerek konumlandır';
    aimToChest();
    setMoveMode(true);
    notify(`Mockup eklendi. Toplam ${designRecords.length} baskı katmanı var.`);
  };
  image.onerror=()=>{URL.revokeObjectURL(objectURL);notify('Görsel açılamadı. Başka bir dosya dene.');};
  image.src=objectURL;
}
document.querySelector('#artFile').addEventListener('change',event=>loadDesign(event.target.files?.[0]));
document.querySelector('#deleteDesign').addEventListener('click',()=>{
  if(!activeDesignRecord)return;
  const record=activeDesignRecord;
  if(record.mesh){scene.remove(record.mesh);record.mesh.geometry.dispose();}
  record.material.dispose();record.texture.dispose();if(record.objectURL)URL.revokeObjectURL(record.objectURL);
  const index=designRecords.indexOf(record);
  if(index>=0)designRecords.splice(index,1);
  activeDesignRecord=designRecords.at(-1)||null;
  activeDecal=activeDesignRecord?.mesh||null;
  activeDesignTexture=activeDesignRecord?.texture||null;
  activeDecalMaterial=activeDesignRecord?.material||null;
  activeDesignObjectURL=activeDesignRecord?.objectURL||null;
  const filePanel=document.querySelector('#designFile');
  filePanel.hidden=!activeDesignRecord;
  if(activeDesignRecord){
    document.querySelector('#designFilename').textContent=`${activeDesignRecord.name} · ${designRecords.length} katman`;
    document.querySelector('#placementState').textContent='Son eklenen katman seçili.';
  }else{
    document.querySelector('#moveMode').disabled=true;
    document.querySelector('#placementState').textContent='Logo yükledikten sonra taşıma modunu aç.';
    setMoveMode(false);
  }
  notify('Seçili baskı katmanı kaldırıldı. Diğer baskılar korunuyor.');
});
function setMoveMode(enabled){
  isMoveMode=enabled;
  controls.enabled=!enabled;
  const btn=document.querySelector('#moveMode');
  btn.classList.toggle('active',enabled);
  btn.textContent=enabled?'✓ Yerleşim Modu Açık':'↔ Logoyu Taşı';
  document.querySelector('#placementState').textContent=enabled?'Tişört üzerinde parmağınla sürükle.':(activeDesignTexture?'Kamerayı döndür veya logoyu taşımaya devam et.':'Logo yükledikten sonra taşıma modunu aç.');
  document.querySelector('#stageHint').textContent=enabled?'Logo konumunu tişörtün üzerinde sürükleyerek değiştir':'Sürükle: döndür · İki parmak: yakınlaştır';
}
document.querySelector('#moveMode').addEventListener('click',()=>setMoveMode(!isMoveMode));

let pointerDown=false;
rendererSafeSetup();
function rendererSafeSetup(){
  // The scene is initialized after handlers are installed; the canvas element is already available.
  const canvasElement=document.querySelector('#shirtCanvas');
  canvasElement.addEventListener('pointerdown',event=>{
    if(!isMoveMode||!activeDesignTexture||!shirtRoot)return;
    const hits=canvasPointer(event);
    if(!hits.length)return;
    pointerDown=true;isDraggingDesign=true;canvasElement.setPointerCapture(event.pointerId);
    createDecalAt(hits[0]);event.preventDefault();
  });
  canvasElement.addEventListener('pointermove',event=>{
    if(!pointerDown||!isMoveMode||!shirtRoot)return;
    const hits=canvasPointer(event);
    if(hits.length)createDecalAt(hits[0]);
  });
  const stop=()=>{pointerDown=false;isDraggingDesign=false;};
  canvasElement.addEventListener('pointerup',stop);
  canvasElement.addEventListener('pointercancel',stop);
}

function drawTextAsDesign(text){
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=600;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=currentColor==='#171717'?'#ffffff':'#181818';
  let size=120;ctx.textAlign='center';ctx.textBaseline='middle';
  do{ctx.font=`800 ${size}px Manrope, Arial`;if(ctx.measureText(text).width<1100)break;size-=4;}while(size>24);
  ctx.fillText(text,600,300);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  const material=new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.025,roughness:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide});
  const record={id:`design-${Date.now()}-${designRecords.length}`,name:'Yazı: '+text,texture,material,objectURL:null,mesh:null};
  designRecords.push(record);
  activeDesignRecord=record;activeDesignTexture=texture;activeDecalMaterial=material;activeDecal=null;
  document.querySelector('#designFilename').textContent=`Yazı: ${text} · ${designRecords.length} katman`;
  document.querySelector('#designFile').hidden=false;
  document.querySelector('#moveMode').disabled=false;
  aimToChest();setMoveMode(true);
  notify('Yazı ayrı bir baskı katmanı olarak eklendi.');
}
document.querySelector('#addText').addEventListener('click',()=>{
  const text=document.querySelector('#customText').value.trim();
  if(!text){notify('Önce eklenecek yazıyı yaz.');return;}
  drawTextAsDesign(text);
});

const widthRange=document.querySelector('#widthRange');
function updateSize(){
  decalWidthCm=Number(widthRange.value);
  document.querySelector('#widthLabel').textContent=decalWidthCm.toFixed(1)+' cm';
  const h=decalWidthCm*1.414;
  let price=150,desc='A4 boyutuna kadar 150 TL';
  if(decalWidthCm>21&&decalWidthCm<29.7){
    price=150+Math.round(((decalWidthCm-21)/(29.7-21))*100/10)*10;
    desc='A4–A3 arası özel ölçü';
  }
  if(decalWidthCm>=29.7&&decalWidthCm<=29.8){price=250;desc='A3 boyutuna kadar 250 TL';}
  if(decalWidthCm>29.8){price=250+Math.ceil((decalWidthCm-29.7)/4)*25;desc=`A3 üzeri özel ölçü · ${decalWidthCm.toFixed(1)} × ${h.toFixed(1)} cm`;}
  document.querySelector('#livePrice').textContent='₺'+price;
  document.querySelector('#priceDesc').textContent=desc;
  if(activeDesignRecord?.mesh&&activeDesignRecord.lastHit)createDecalAt(activeDesignRecord.lastHit);
}
widthRange.addEventListener('input',updateSize);
updateSize();

document.querySelector('#sendOrder').addEventListener('click',()=>{
  const colorName=document.querySelector('.swatch.selected small')?.textContent||'Beyaz';
  const text=`Merhaba, 3D tasarım stüdyosunda tişört tasarladım. Renk: ${colorName}. Baskı yüzeyi: ${currentSide}. Baskı genişliği: ${decalWidthCm.toFixed(1)} cm. Tahmini birim fiyat: ${document.querySelector('#livePrice').textContent}. Adet ve üretim için teklif rica ediyorum.`;
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`,'_blank','noopener');
});

document.querySelectorAll('#catalogTabs button').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('#catalogTabs button').forEach(b=>b.classList.toggle('active',b===btn));
    const filter=btn.dataset.filter;
    document.querySelectorAll('.catalog-card').forEach(card=>{
      card.hidden=filter!=='all'&&card.dataset.group!==filter;
    });
  });
});
document.querySelector('#mobileMenu').addEventListener('click',()=>document.querySelector('#navigation').classList.toggle('open'));
document.querySelectorAll('#navigation a').forEach(a=>a.addEventListener('click',()=>document.querySelector('#navigation').classList.remove('open')));

initScene();
