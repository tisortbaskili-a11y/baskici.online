import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const PRIMARY_WA = '905010215332';
const toast = document.querySelector('#toast');
function notify(message){
  if(!toast)return;
  toast.textContent=message;toast.classList.add('show');
  clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('show'),2600);
}
function waLink(message){return `https://wa.me/${PRIMARY_WA}?text=${encodeURIComponent(message)}`;}

// Procedural 3D tee. No GLB URL or third-party garment file is required.
// The model is generated from geometry with visible collar, seams, cuffs and
// a fabric bump texture. Three.js itself is loaded by the import map.
// -----------------------------------------------------------------------------
const canvas=document.querySelector('#shirtCanvas');
const stage=document.querySelector('#threeStage');
const loaderCover=document.querySelector('#canvasLoader');
const fabricStatus=document.querySelector('#fabricStatus');
let scene,camera,renderer,controls,shirtParts=[],clothMaterials=[];
let clothTime=0,clothEnergy=0,lastAzimuth=0,lastPolar=0,lastMotionTime=performance.now();
let currentColor='#e9bb27',currentColorName='Sarı',currentView='front';
let layers=[],activeLayer=null,moveMode=false,pointerDragging=false,textureBump=null;
let decalWidthCm=21;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),clock=new THREE.Clock();
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

function createFabricBump(){
  const c=document.createElement('canvas');c.width=512;c.height=512;
  const ctx=c.getContext('2d');ctx.fillStyle='#898989';ctx.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=3){
    for(let x=0;x<512;x+=3){
      const n=115+Math.random()*75;
      ctx.fillStyle=`rgb(${n|0},${n|0},${n|0})`;
      ctx.fillRect(x+(Math.random()-.5)*.7,y+(Math.random()-.5)*.7,1.8,1.5);
    }
  }
  for(let y=0;y<512;y+=12){
    ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=.5;
    ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
  }
  const tex=new THREE.CanvasTexture(c);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(4,5);
  tex.anisotropy=8;tex.needsUpdate=true;return tex;
}
function fabricMaterial(color){
  const mat=new THREE.MeshStandardMaterial({color,roughness:.94,metalness:0,bumpMap:textureBump,bumpScale:.012,side:THREE.DoubleSide});
  const uniforms={uTime:{value:0},uClothEnergy:{value:0}};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uTime=uniforms.uTime;shader.uniforms.uClothEnergy=uniforms.uClothEnergy;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;\nuniform float uClothEnergy;');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float waveA = sin(position.y * 8.2 + uTime * 8.5 + position.x * 5.4);
      float waveB = sin(position.x * 12.8 - uTime * 10.0 + position.z * 7.6);
      float waveC = sin(position.y * 17.0 - uTime * 6.3 + position.z * 9.2);
      float edgeFactor = smoothstep(0.05, 0.55, abs(position.x));
      float foldMotion = (waveA * 0.0045 + waveB * 0.0030 + waveC * 0.0016) * uClothEnergy;
      transformed += objectNormal * foldMotion * (0.35 + edgeFactor * 0.85);
      transformed.x += waveB * 0.0015 * uClothEnergy;
    `);
  };
  mat.customProgramCacheKey=()=>'baskili-soft-cotton-fabric-v4';
  mat.userData.clothUniforms=uniforms;clothMaterials.push(mat);return mat;
}
function profileAt(t){
  const keys=[
    [0,.835,.17,.125],[.035,.812,.205,.14],[.075,.75,.345,.16],
    [.12,.675,.49,.18],[.17,.57,.595,.205],[.29,.34,.60,.207],
    [.55,-.12,.535,.18],[.84,-.66,.565,.192],[1,-.875,.565,.195]
  ];
  for(let i=0;i<keys.length-1;i++){
    if(t>=keys[i][0]&&t<=keys[i+1][0]){
      const a=keys[i],b=keys[i+1],u=(t-a[0])/(b[0]-a[0]);
      return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u];
    }
  }
  const k=keys[keys.length-1];return [k[1],k[2],k[3]];
}
function bodyGeometry(){
  const uCount=112,vCount=82,pos=[],uv=[],indices=[];
  for(let iy=0;iy<=vCount;iy++){
    const t=iy/vCount,[y,rx,rz]=profileAt(t);
    for(let ix=0;ix<=uCount;ix++){
      const u=ix/uCount,theta=u*Math.PI*2;
      const fold=(Math.sin(theta*7+t*12)*.0019+Math.sin(theta*15-t*7.5)*.0012)*Math.sin(Math.PI*t);
      const radial=fold+Math.sin(theta*3+t*18)*.0012;
      const x=(rx+radial)*Math.sin(theta);
      const z=(rz+radial*.52)*Math.cos(theta);
      const yy=y+Math.sin(theta*5+t*10)*.0025*Math.sin(Math.PI*t);
      pos.push(x,yy,z);uv.push(u,t);
    }
  }
  for(let iy=0;iy<vCount;iy++)for(let ix=0;ix<uCount;ix++){
    const a=iy*(uCount+1)+ix,b=(iy+1)*(uCount+1)+ix,c=b+1,d=a+1;
    indices.push(a,b,d,b,c,d);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function sleeveGeometry(side){
  const rings=42,segments=48,pos=[],uv=[],indices=[];
  const cuff=V(side*.865,.277,0),shoulder=V(side*.475,.585,0);
  const axis=shoulder.clone().sub(cuff).normalize();
  const b1=V(0,0,1).cross(axis).normalize();
  const b2=axis.clone().cross(b1).normalize();
  for(let i=0;i<=rings;i++){
    const t=i/rings,center=cuff.clone().lerp(shoulder,t),radius=.157+.048*t;
    for(let j=0;j<=segments;j++){
      const u=j/segments,angle=u*Math.PI*2;
      const wrinkle=(Math.sin(angle*8+t*8)*.0025+Math.sin(angle*15-t*6)*.0012)*Math.sin(Math.PI*t);
      const r=radius+wrinkle;
      const p=center.clone().addScaledVector(b1,Math.cos(angle)*r).addScaledVector(b2,Math.sin(angle)*r);
      pos.push(p.x,p.y,p.z);uv.push(u,t);
    }
  }
  for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){
    const a=i*(segments+1)+j,b=(i+1)*(segments+1)+j,c=b+1,d=a+1;indices.push(a,d,b,d,c,b);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  return {geometry:g,cuff,shoulder,axis,b1,b2};
}
function tubeLine(points,radius,material,closed=false){
  const curve=new THREE.CatmullRomCurve3(points,closed,'centripetal');
  const geo=new THREE.TubeGeometry(curve,Math.max(80,points.length*2),radius,7,closed);
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
function circlePoints(center,b1,b2,rx,rz,steps=80){
  const out=[];for(let i=0;i<steps;i++){const a=i/steps*Math.PI*2;out.push(center.clone().addScaledVector(b1,Math.cos(a)*rx).addScaledVector(b2,Math.sin(a)*rz));}return out;
}
function createGarment(){
  textureBump=createFabricBump();
  const body=new THREE.Mesh(bodyGeometry(),fabricMaterial(currentColor));
  body.name='shirt-body';body.castShadow=true;body.receiveShadow=true;body.userData.part='body';scene.add(body);shirtParts.push(body);

  for(const side of [-1,1]){
    const data=sleeveGeometry(side);
    const sleeve=new THREE.Mesh(data.geometry,fabricMaterial(currentColor));
    sleeve.name=side<0?'left-sleeve':'right-sleeve';sleeve.castShadow=true;sleeve.receiveShadow=true;sleeve.userData.part=side<0?'leftSleeve':'rightSleeve';
    scene.add(sleeve);shirtParts.push(sleeve);
    const thread=new THREE.MeshStandardMaterial({color:'#b7b4ad',roughness:1});
    const cuffCenter=data.cuff.clone().lerp(data.shoulder,.018);
    tubeLine(circlePoints(cuffCenter,data.b1,data.b2,.158,.158),.0035,thread,true);
    tubeLine(circlePoints(cuffCenter.clone().addScaledVector(data.axis,.017),data.b1,data.b2,.157,.157),.0025,thread,true);
  }
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.158,.024,14,96),fabricMaterial(currentColor));
  collar.rotation.x=Math.PI/2;collar.scale.y=.83;collar.position.set(0,.827,0);collar.name='crew-neck-rib';scene.add(collar);shirtParts.push(collar);
  const thread=new THREE.MeshStandardMaterial({color:'#bdbab3',roughness:1});
  const inner=new THREE.Mesh(new THREE.TorusGeometry(.133,.004,6,96),thread);
  inner.rotation.x=Math.PI/2;inner.scale.y=.83;inner.position.set(0,.817,0);scene.add(inner);
  const hemPts=[];for(let i=0;i<112;i++){const a=i/112*Math.PI*2;hemPts.push(V(.565*Math.sin(a),-.85,.195*Math.cos(a)));}
  tubeLine(hemPts,.0035,thread,true);
  tubeLine(hemPts.map(p=>p.clone().add(V(0,-.014,0)),),.0024,thread,true);
  for(const side of [-1,1]){
    const pts=[];for(let i=0;i<=25;i++){const t=i/25;pts.push(V(side*(.18+t*.36),.82-t*.24,.125+Math.sin(t*Math.PI)*.015));}
    tubeLine(pts,.0025,thread,false);
  }
}
function setGarmentColor(color,name){
  currentColor=color;currentColorName=name||currentColorName;
  clothMaterials.forEach(m=>m.color.set(color));
  document.querySelectorAll('.tee-color').forEach(btn=>btn.classList.toggle('selected',btn.dataset.color===color));
}
document.querySelectorAll('.tee-color').forEach(btn=>btn.addEventListener('click',()=>setGarmentColor(btn.dataset.color,btn.dataset.name)));

function fitRenderer(){
  if(!renderer||!camera)return;
  const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',fitRenderer);

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);clothTime+=dt;clothEnergy*=Math.exp(-dt*2.2);
  clothMaterials.forEach(mat=>{
    const u=mat.userData.clothUniforms;
    if(u){u.uTime.value=clothTime;u.uClothEnergy.value=clothEnergy;}
  });
  controls.update();renderer.render(scene,camera);
  if(clothEnergy<.04)fabricStatus.textContent='KUMAŞ HAREKETİ: HAZIR';
}
function init3D(){
  try{
    scene=new THREE.Scene();scene.background=new THREE.Color('#e6e2d9');
    camera=new THREE.PerspectiveCamera(31,stage.clientWidth/stage.clientHeight,.1,50);
    camera.position.set(0,.02,3.45);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    scene.add(new THREE.HemisphereLight(0xffffff,0x9d9a94,2.3));
    const key=new THREE.DirectionalLight(0xfff4e7,3.0);key.position.set(-2.5,3.5,4);key.castShadow=true;scene.add(key);
    const fill=new THREE.DirectionalLight(0xdbe8ff,1.25);fill.position.set(3,1.8,-3);scene.add(fill);
    const rim=new THREE.DirectionalLight(0xffffff,1.3);rim.position.set(0,2.8,-4);scene.add(rim);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShadowMaterial({opacity:.12}));
    floor.rotation.x=-Math.PI/2;floor.position.y=-.92;floor.receiveShadow=true;scene.add(floor);
    const base=new THREE.Mesh(new THREE.CircleGeometry(1.55,80),new THREE.MeshBasicMaterial({color:'#e1ddd5'}));
    base.rotation.x=-Math.PI/2;base.position.y=-.925;scene.add(base);
    controls=new OrbitControls(camera,renderer.domElement);
    controls.enableDamping=true;controls.dampingFactor=.07;controls.enablePan=false;
    controls.minDistance=2.4;controls.maxDistance=4.8;controls.minPolarAngle=.25;controls.maxPolarAngle=2.8;
    controls.target.set(0,-.02,0);controls.update();
    lastAzimuth=controls.getAzimuthalAngle();lastPolar=controls.getPolarAngle();lastMotionTime=performance.now();
    controls.addEventListener('change',()=>{
      const now=performance.now(),dt=Math.max(.008,(now-lastMotionTime)/1000);
      const az=controls.getAzimuthalAngle(),pol=controls.getPolarAngle();
      let da=az-lastAzimuth;while(da>Math.PI)da-=Math.PI*2;while(da< -Math.PI)da+=Math.PI*2;
      const dp=pol-lastPolar,speed=Math.sqrt(da*da+dp*dp)/dt;
      clothEnergy=Math.min(1,Math.max(clothEnergy,Math.min(1,speed*.12)));
      lastAzimuth=az;lastPolar=pol;lastMotionTime=now;
      if(speed>.7)fabricStatus.textContent='KUMAŞ HAREKETİ: AKTİF';
    });
    createGarment();
    renderer.domElement.addEventListener('pointerdown',onCanvasPointerDown);
    renderer.domElement.addEventListener('pointermove',onCanvasPointerMove);
    renderer.domElement.addEventListener('pointerup',onCanvasPointerUp);
    renderer.domElement.addEventListener('pointercancel',onCanvasPointerUp);
    window.__BASKILI_3D_READY=true;loaderCover.style.display='none';animate();
  }catch(error){
    console.error(error);
    loaderCover.innerHTML='<b>3D görüntüleme başlatılamadı</b><small>Tarayıcınızda WebGL desteğini etkinleştirin veya Chrome ile açın.</small>';
  }
}

// -----------------------------------------------------------------------------
// Decal layers: each imported image or text item becomes its own movable layer.
// -----------------------------------------------------------------------------
function setCameraView(view){
  currentView=view;
  const poses={
    front:[0,.02,3.45],
    back:[0,.02,-3.45],
    left:[-3.45,.02,0],
    right:[3.45,.02,0],
    reset:[.48,.16,3.65]
  };
  const pose=poses[view]||poses.front;
  const wasEnabled=controls.enabled;
  controls.enabled=true;
  camera.position.set(...pose);
  controls.target.set(0,-.02,0);
  controls.update();
  controls.enabled=wasEnabled;
  document.querySelectorAll('.camera-btn').forEach(btn=>btn.classList.toggle('active',btn.dataset.camera===view));
}
document.querySelectorAll('.camera-btn').forEach(btn=>btn.addEventListener('click',()=>setCameraView(btn.dataset.camera)));

function canvasCoords(event){
  const rect=canvas.getBoundingClientRect();
  pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
  pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);
  return raycaster.intersectObjects(shirtParts,true);
}
function surfaceNormal(hit){
  return hit.face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize();
}
function createDecal(record,hit){
  if(!record||!record.texture||!hit)return;
  record.lastHit=hit;
  if(record.mesh){scene.remove(record.mesh);record.mesh.geometry.dispose();record.mesh=null;}
  const normal=surfaceNormal(hit),position=hit.point.clone().addScaledVector(normal,.004);
  const q=new THREE.Quaternion().setFromUnitVectors(V(0,0,1),normal);
  const roll=new THREE.Quaternion().setFromAxisAngle(V(0,0,1),THREE.MathUtils.degToRad(record.rotation||0));
  q.multiply(roll);const euler=new THREE.Euler().setFromQuaternion(q);
  const width=(record.width||decalWidthCm)*.0095;
  const aspect=(record.texture.image?.width||1)/(record.texture.image?.height||1);
  const height=Math.min(width/Math.max(aspect,.15),.8);
  try{
    const geo=new DecalGeometry(hit.object,position,euler,new THREE.Vector3(width,height,.16));
    const mesh=new THREE.Mesh(geo,record.material);mesh.renderOrder=5;mesh.userData.layerId=record.id;
    scene.add(mesh);record.mesh=mesh;
  }catch(error){console.warn('Baskı yerleşimi başarısız:',error);}
}
function findCenterHit(){
  raycaster.setFromCamera(new THREE.Vector2(0,.05),camera);
  return raycaster.intersectObjects(shirtParts,true)[0]||null;
}
function addLayerRecord(name,texture,type,meta={}){
  const material=new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.015,roughness:.94,metalness:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide});
  const record={id:'layer-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),name,type,texture,material,mesh:null,width:decalWidthCm,rotation:0,lastHit:null,...meta};
  layers.push(record);activeLayer=record;
  const hit=findCenterHit();if(hit)createDecal(record,hit);
  renderLayers();syncLayerControls();setMoveMode(true);
  notify('Baskı katmanı eklendi. Tişört üzerinde taşıyabilirsiniz.');
}
function loadImageLayer(file){
  if(!file)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){notify('PNG, JPG veya WEBP dosyası seçin.');return;}
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
    const tex=new THREE.Texture(img);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();tex.needsUpdate=true;
    addLayerRecord(file.name,tex,'image',{objectURL:url});
  };
  img.onerror=()=>{URL.revokeObjectURL(url);notify('Görsel açılamadı.');};
  img.src=url;
}
document.querySelector('#artUpload').addEventListener('change',e=>{loadImageLayer(e.target.files?.[0]);e.target.value='';});
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function renderLayers(){
  const list=document.querySelector('#layerList');
  list.innerHTML=layers.map(layer=>`<div class="layer-row ${layer===activeLayer?'active':''}">
    <button class="layer-select" type="button" data-select-layer="${layer.id}">◈ ${escapeHTML(layer.name)}</button>
    <button class="layer-delete" type="button" data-delete-layer="${layer.id}" aria-label="Katmanı sil">×</button>
  </div>`).join('');
  list.querySelectorAll('[data-select-layer]').forEach(btn=>btn.addEventListener('click',()=>{
    activeLayer=layers.find(x=>x.id===btn.dataset.selectLayer);renderLayers();syncLayerControls();
  }));
  list.querySelectorAll('[data-delete-layer]').forEach(btn=>btn.addEventListener('click',()=>deleteLayer(btn.dataset.deleteLayer)));
}
function syncLayerControls(){
  const enabled=!!activeLayer;
  document.querySelector('#moveLayer').disabled=!enabled;
  document.querySelector('#deleteLayer').disabled=!enabled;
  document.querySelector('#printWidth').value=activeLayer?.width||decalWidthCm;
  document.querySelector('#printRotation').value=activeLayer?.rotation||0;
  document.querySelector('#printWidthValue').textContent=(activeLayer?.width||decalWidthCm).toFixed(1)+' cm';
  document.querySelector('#rotationValue').textContent=(activeLayer?.rotation||0)+'°';
  if(activeLayer?.type==='text'){
    const t=activeLayer.textStyle;
    document.querySelector('#designText').value=t.text;
    document.querySelector('#fontFamily').value=t.family;
    document.querySelector('#fontWeight').value=t.weight;
    document.querySelector('#textColor').value=t.color;
    document.querySelector('#textItalic').checked=t.italic;
    document.querySelector('#textSize').value=t.size;
    document.querySelector('#textSizeValue').textContent=t.size;
  }
  document.querySelector('#placementHelp').textContent=enabled?`Seçili katman: ${activeLayer.name}. Taşıma modunu açıp tişört üzerinde istediğin yere sürükle.`:'Bir logo veya yazı ekledikten sonra taşıma modunu açıp tişörtün üzerinde istediğin noktaya sürükle.';
  if(typeof updatePrintPrice==='function')updatePrintPrice();
}
function deleteLayer(id){
  const idx=layers.findIndex(x=>x.id===id);if(idx<0)return;
  const layer=layers[idx];
  if(layer.mesh){scene.remove(layer.mesh);layer.mesh.geometry.dispose();}
  layer.material.dispose();layer.texture.dispose();
  if(layer.objectURL)URL.revokeObjectURL(layer.objectURL);
  layers.splice(idx,1);activeLayer=layers.at(-1)||null;
  renderLayers();syncLayerControls();if(!activeLayer)setMoveMode(false);
  notify('Seçili baskı katmanı kaldırıldı.');
}
document.querySelector('#deleteLayer').addEventListener('click',()=>{if(activeLayer)deleteLayer(activeLayer.id);});
function setMoveMode(on){
  moveMode=!!on&&!!activeLayer;
  if(controls)controls.enabled=!moveMode;
  const button=document.querySelector('#moveLayer');
  button.classList.toggle('active',moveMode);
  button.textContent=moveMode?'✓ Taşıma modu açık':'↔ Seçili katmanı taşı';
  document.querySelector('#canvasTip').textContent=moveMode?'Baskıyı istediğin yere sürükle':'Sürükle: 360° döndür · Yakınlaştır: iki parmak / tekerlek';
  document.querySelector('#placementHelp').textContent=moveMode?'Taşıma modu açık: tişörtün üzerindeki noktaya basılı tutup sürükle.':'Tişörtü döndürmek için sürükle. Baskıyı taşımak için taşıma modunu aç.';
}
document.querySelector('#moveLayer').addEventListener('click',()=>setMoveMode(!moveMode));
function onCanvasPointerDown(event){
  if(!moveMode||!activeLayer)return;
  const hits=canvasCoords(event).filter(hit=>shirtParts.includes(hit.object));
  if(!hits.length)return;
  pointerDragging=true;canvas.setPointerCapture(event.pointerId);createDecal(activeLayer,hits[0]);event.preventDefault();
}
function onCanvasPointerMove(event){
  if(!pointerDragging||!moveMode||!activeLayer)return;
  const hits=canvasCoords(event).filter(hit=>shirtParts.includes(hit.object));
  if(hits.length)createDecal(activeLayer,hits[0]);
}
function onCanvasPointerUp(){pointerDragging=false;}

function makeTextTexture(style){
  const c=document.createElement('canvas');c.width=1400;c.height=700;
  const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
  const italic=style.italic?'italic ':'';
  let size=style.size*3.2;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=style.color;
  ctx.font=`${italic}${style.weight} ${size}px "${style.family}", sans-serif`;
  const lines=style.text.split('\n').slice(0,3);
  while(Math.max(...lines.map(line=>ctx.measureText(line).width))>1280&&size>25){
    size-=3;ctx.font=`${italic}${style.weight} ${size}px "${style.family}", sans-serif`;
  }
  const lineHeight=size*1.18,top=c.height/2-(lines.length-1)*lineHeight/2;
  lines.forEach((line,i)=>ctx.fillText(line,c.width/2,top+i*lineHeight));
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;texture.needsUpdate=true;return texture;
}
function addTextLayer(){
  const text=document.querySelector('#designText').value.trim();
  if(!text){notify('Önce baskıya eklenecek yazıyı yazın.');return;}
  const style={text,family:document.querySelector('#fontFamily').value,weight:document.querySelector('#fontWeight').value,color:document.querySelector('#textColor').value,size:Number(document.querySelector('#textSize').value),italic:document.querySelector('#textItalic').checked};
  const texture=makeTextTexture(style);addLayerRecord('Yazı: '+text,texture,'text',{textStyle:style});
}
document.querySelector('#addText').addEventListener('click',addTextLayer);
function updateActiveTextStyle(){
  if(!activeLayer||activeLayer.type!=='text')return;
  const style={text:document.querySelector('#designText').value.trim()||activeLayer.textStyle.text,family:document.querySelector('#fontFamily').value,weight:document.querySelector('#fontWeight').value,color:document.querySelector('#textColor').value,size:Number(document.querySelector('#textSize').value),italic:document.querySelector('#textItalic').checked};
  activeLayer.textStyle=style;activeLayer.name='Yazı: '+style.text;
  const next=makeTextTexture(style);activeLayer.texture.dispose();activeLayer.texture=next;
  activeLayer.material.map=next;activeLayer.material.needsUpdate=true;
  if(activeLayer.lastHit)createDecal(activeLayer,activeLayer.lastHit);
  renderLayers();syncLayerControls();
}
['fontFamily','fontWeight','textColor','textItalic'].forEach(id=>document.querySelector('#'+id).addEventListener('change',updateActiveTextStyle));
document.querySelector('#textSize').addEventListener('input',()=>document.querySelector('#textSizeValue').textContent=document.querySelector('#textSize').value);
document.querySelector('#textSize').addEventListener('change',updateActiveTextStyle);
document.querySelector('#designText').addEventListener('change',updateActiveTextStyle);

function updateDecalSize(){
  if(!activeLayer)return;
  activeLayer.width=Number(document.querySelector('#printWidth').value);
  document.querySelector('#printWidthValue').textContent=activeLayer.width.toFixed(1)+' cm';
  if(activeLayer.lastHit)createDecal(activeLayer,activeLayer.lastHit);
}
document.querySelector('#printWidth').addEventListener('input',updateDecalSize);
document.querySelector('#printRotation').addEventListener('input',()=>{
  if(!activeLayer)return;
  activeLayer.rotation=Number(document.querySelector('#printRotation').value);
  document.querySelector('#rotationValue').textContent=activeLayer.rotation+'°';
  if(activeLayer.lastHit)createDecal(activeLayer,activeLayer.lastHit);
});
function updatePrintPrice(){
  const w=Number(document.querySelector('#printWidth').value);
  let price=150,note='A4 boyutuna kadar 150 TL';
  if(w>21&&w<29.7){price=150+Math.round((w-21)/(29.7-21)*100/10)*10;note='A4–A3 arası özel ölçü';}
  if(w>=29.7&&w<=29.8){price=250;note='A3 boyutuna kadar 250 TL';}
  if(w>29.8){price=250+Math.ceil((w-29.7)/4)*25;note='A3 ve üzeri özel ölçü';}
  document.querySelector('#unitPrice').textContent='₺'+price;
  document.querySelector('#priceNote').textContent=note;
}
document.querySelector('#printWidth').addEventListener('input',updatePrintPrice);updatePrintPrice();

document.querySelector('#quoteButton').addEventListener('click',()=>{
  const size=Number(document.querySelector('#printWidth').value);
  const price=document.querySelector('#unitPrice').textContent;
  const layerNames=layers.map(l=>l.name).join(', ')||'Henüz tasarım eklenmedi';
  const message=`Merhaba, 3D tasarım stüdyosunda tişört tasarladım. Renk: ${currentColorName}. Görünüm: ${currentView}. Baskı katmanları: ${layerNames}. Baskı genişliği: ${size.toFixed(1)} cm. Tahmini birim fiyat: ${price}. Adet ve üretim için teklif rica ediyorum.`;
  window.open(waLink(message),'_blank','noopener');
});
init3D();
