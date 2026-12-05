const model = document.querySelector('#shirtModel');
const loading = document.querySelector('#modelLoading');
const toast = document.querySelector('#toast');
const hotspot = document.querySelector('#printHotspot');
const printPreview = document.querySelector('#printPreview');
const upload = document.querySelector('#artUpload');
const fileName = document.querySelector('#fileName');
const uploadedFile = document.querySelector('#uploadedFile');
let activeSide = 'front';
let uploadedURL = null;
let selectedColor = '#f4f2ed';
let currentText = '';

function notify(message){
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(()=>toast.classList.remove('show'),2600);
}

model.addEventListener('load',()=>{
  loading.style.display='none';
  applyColor(selectedColor);
});
model.addEventListener('error',()=>{
  loading.innerHTML='<b>3D model yüklenemedi</b><small>İnternet bağlantını kontrol edip sayfayı yenile.</small>';
});
function applyColor(hex){
  selectedColor=hex;
  const rgb=hex.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255);
  if(model.model?.materials){
    model.model.materials.forEach(material=>{
      try{material.pbrMetallicRoughness.setBaseColorFactor([...rgb,1]);}catch(e){}
    });
  }
}
document.querySelectorAll('.color-chip').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.color-chip').forEach(b=>b.classList.toggle('selected',b===btn));
    applyColor(btn.dataset.color);
  });
});
function setView(view){
  const views={
    front:{orbit:'0deg 75deg 2.7m',position:'0m 0.25m 0.43m',normal:'0m 0m 1m'},
    back:{orbit:'180deg 75deg 2.7m',position:'0m 0.25m -0.43m',normal:'0m 0m -1m'},
    side:{orbit:'90deg 75deg 2.7m',position:'0.43m 0.25m 0m',normal:'1m 0m 0m'},
    reset:{orbit:'25deg 72deg 2.7m',position:'0m 0.25m 0.43m',normal:'0m 0m 1m'}
  };
  const v=views[view]||views.front;
  model.cameraOrbit=v.orbit;
  hotspot.setAttribute('data-position',v.position);
  hotspot.setAttribute('data-normal',v.normal);
  document.querySelectorAll('.model-view-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  if(view==='reset') model.autoRotate=true; else model.autoRotate=false;
}
document.querySelectorAll('.model-view-btn').forEach(btn=>btn.addEventListener('click',()=>setView(btn.dataset.view)));
document.querySelectorAll('.side-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    activeSide=btn.dataset.side;
    document.querySelectorAll('.side-btn').forEach(b=>b.classList.toggle('active',b===btn));
    setView(activeSide==='front'?'front':'back');
    if(currentText) drawText(currentText);
  });
});
function showArtwork(url){
  printPreview.src=url;
  printPreview.style.display='block';
  hotspot.style.display='flex';
  const width=Number(document.querySelector('#printWidth').value);
  printPreview.style.maxWidth=Math.min(95,42+width*1.35)+'%';
  printPreview.style.maxHeight=Math.min(95,45+width*1.2)+'%';
}
upload.addEventListener('change',e=>{
  const file=e.target.files?.[0];
  if(!file)return;
  if(!file.type.startsWith('image/')){notify('Lütfen PNG, JPG veya WEBP görsel seç.');return;}
  if(uploadedURL)URL.revokeObjectURL(uploadedURL);
  uploadedURL=URL.createObjectURL(file);
  showArtwork(uploadedURL);
  fileName.textContent=file.name;
  uploadedFile.hidden=false;
  notify('Tasarım tişört önizlemesine eklendi.');
});
document.querySelector('#removeArt').addEventListener('click',()=>{
  if(uploadedURL)URL.revokeObjectURL(uploadedURL);
  uploadedURL=null;printPreview.removeAttribute('src');printPreview.style.display='none';
  uploadedFile.hidden=true;upload.value='';
  notify('Tasarım kaldırıldı.');
});
function drawText(text){
  currentText=text;
  const c=document.createElement('canvas');c.width=900;c.height=900;
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,900,900);
  ctx.fillStyle=selectedColor==='#171717'?'#ffffff':'#181818';
  ctx.font='800 84px Manrope, Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  let size=84;while(ctx.measureText(text).width>760&&size>25){size-=2;ctx.font=`800 ${size}px Manrope, Arial`;}
  ctx.fillText(text,450,450);
  showArtwork(c.toDataURL('image/png'));
}
document.querySelector('#addText').addEventListener('click',()=>{
  const text=document.querySelector('#designText').value.trim();
  if(!text){notify('Önce baskıya eklenecek yazıyı yaz.');return;}
  drawText(text);notify('Yazı tasarımına eklendi.');
});
const widthSlider=document.querySelector('#printWidth');
const widthValue=document.querySelector('#widthValue');
const printPrice=document.querySelector('#printPrice');
const priceHint=document.querySelector('#priceHint');
function updatePrice(){
  const w=Number(widthSlider.value);
  const h=w*1.414;
  widthValue.textContent=w+' cm';
  let price=150, hint='A4 boyutuna kadar 150 TL';
  if(w>21&&w<=29.7){
    price=150+Math.round(((w-21)/(29.7-21))*10)*10;
    hint=w>=29.65?'A3 boyutuna kadar 250 TL':'Özel ölçü • '+Math.round(w*10)/10+' × '+Math.round(h*10)/10+' cm';
  }
  if(w>29.7){
    price=250+Math.ceil((w-29.7)/4)*25;
    hint='A3 üzeri özel ölçü • '+Math.round(w*10)/10+' × '+Math.round(h*10)/10+' cm';
  }
  printPrice.textContent='₺'+price;
  priceHint.textContent=hint;
  if(uploadedURL)showArtwork(uploadedURL);
  else if(currentText)drawText(currentText);
}
widthSlider.addEventListener('input',updatePrice);
updatePrice();

document.querySelector('#requestQuote').addEventListener('click',()=>{
  const productColor=document.querySelector('.color-chip.selected span')?.textContent||'Beyaz';
  const message=`Merhaba, 3D tasarım stüdyosunda tişört tasarladım. Renk: ${productColor}, baskı yüzeyi: ${activeSide==='front'?'Ön':'Arka'}, baskı genişliği: ${widthSlider.value} cm, tahmini baskı fiyatı: ${printPrice.textContent}. Sipariş için bilgi almak istiyorum.`;
  window.open('https://www.instagram.com/baskici06/','_blank','noopener');
  notify('Instagram @baskici06 üzerinden teklif isteyebilirsin.');
});
document.querySelectorAll('.filter').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===btn));
    const filter=btn.dataset.filter;
    document.querySelectorAll('.product-card').forEach(card=>{
      card.style.display=filter==='all'||card.dataset.category===filter?'':'none';
    });
  });
});
document.querySelector('#menuToggle').addEventListener('click',()=>document.querySelector('#navLinks').classList.toggle('open'));
document.querySelectorAll('#navLinks a').forEach(a=>a.addEventListener('click',()=>document.querySelector('#navLinks').classList.remove('open')));
