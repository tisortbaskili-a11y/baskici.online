const viewer = document.querySelector('#shirtViewer');
const heroViewer = document.querySelector('#heroShirt');
const loading = document.querySelector('#modelLoading');
const printImage = document.querySelector('#printPreview');
const hotspot = document.querySelector('#printHotspot');
let uploadedData = '';
let activeSide = 'front';
let currentColor = '#f4f2ec';

function setCamera(view) {
  const orbits = {front:'0deg 75deg 2.8m', back:'180deg 75deg 2.8m', side:'90deg 75deg 2.8m'};
  viewer.cameraOrbit = orbits[view] || orbits.front;
  viewer.jumpCameraToGoal();
  document.querySelectorAll('.view-tabs button[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
}
document.querySelectorAll('.view-tabs button[data-view]').forEach(b=>b.addEventListener('click',()=>setCamera(b.dataset.view)));
document.querySelector('#spinBtn').addEventListener('click',()=>{
  viewer.cameraOrbit = '360deg 75deg 2.8m';
  viewer.jumpCameraToGoal();
});
document.querySelectorAll('.segmented button').forEach(btn=>btn.addEventListener('click',()=>{
  activeSide=btn.dataset.side;
  document.querySelectorAll('.segmented button').forEach(b=>b.classList.toggle('active',b===btn));
  hotspot.setAttribute('data-position', activeSide==='front' ? '0m 0.28m 0.43m' : '0m 0.28m -0.43m');
  hotspot.setAttribute('data-normal', activeSide==='front' ? '0m 0m 1m' : '0m 0m -1m');
  if(uploadedData){ hotspot.style.display='flex'; }
  setCamera(activeSide==='front'?'front':'back');
}));
document.querySelectorAll('.swatch').forEach(btn=>btn.addEventListener('click',()=>{
  currentColor=btn.dataset.color;
  document.querySelectorAll('.swatch').forEach(b=>b.classList.toggle('selected',b===btn));
  const apply=()=>{
    try{
      const material=viewer.model?.materials?.[0];
      if(material?.pbrMetallicRoughness) material.pbrMetallicRoughness.setBaseColorFactor(hexToRgba(currentColor));
      const heroMat=heroViewer.model?.materials?.[0];
      if(heroMat?.pbrMetallicRoughness) heroMat.pbrMetallicRoughness.setBaseColorFactor(hexToRgba(currentColor));
    }catch(e){console.warn('Renk uygulanamadı',e)}
  };
  if(viewer.model) apply(); else viewer.addEventListener('load',apply,{once:true});
}));
function hexToRgba(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).concat(1)}
document.querySelector('#designUpload').addEventListener('change',e=>{
  const file=e.target.files?.[0]; if(!file)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){alert('Lütfen PNG, JPG veya WEBP dosyası seç.');return;}
  const reader=new FileReader();
  reader.onload=()=>{
    uploadedData=reader.result;
    printImage.src=uploadedData;
    printImage.style.display='block';
    hotspot.style.display='flex';
  };
  reader.readAsDataURL(file);
});
document.querySelector('#printSize').addEventListener('input',e=>{
  const val=Number(e.target.value);
  document.querySelector('#printSizeValue').textContent=val+'%';
  hotspot.style.width=(val*1.15)+'px';
  hotspot.style.height=(val*1.3)+'px';
});
document.querySelector('#removeDesign').addEventListener('click',()=>{
  uploadedData='';printImage.removeAttribute('src');printImage.style.display='none';hotspot.style.display='none';
  document.querySelector('#designUpload').value='';
});
viewer.addEventListener('load',()=>{
  loading.classList.add('hidden');
  if(currentColor!=='#f4f2ec'){
    try{viewer.model.materials[0].pbrMetallicRoughness.setBaseColorFactor(hexToRgba(currentColor));}catch(e){}
  }
});
viewer.addEventListener('error',()=>{loading.textContent='3D model yüklenemedi. İnternet bağlantınızı kontrol edin.'});
document.querySelector('#sendDesign').addEventListener('click',()=>{
  const text=`Merhaba, Baskılı Tshirt web sitesindeki tasarım stüdyosundan teklif almak istiyorum.%0AÜrün: Sıfır yaka tişört%0ARenk: ${currentColor}%0ABaskı yüzeyi: ${activeSide==='front'?'Ön':'Arka'}%0ATasarım dosyamı ayrıca iletiyorum.`;
  window.open('https://www.instagram.com/baskici06/','_blank','noopener');
  alert('Instagram sayfamız açılıyor. Teklif mesajınızı gönderirken tasarım dosyanızı da ekleyebilirsiniz.');
});
document.querySelector('#menuToggle').addEventListener('click',()=>document.querySelector('#mainNav').classList.toggle('open'));
document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',()=>document.querySelector('#mainNav').classList.remove('open')));
