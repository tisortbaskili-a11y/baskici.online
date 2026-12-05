const catalog = JSON.parse(document.querySelector('#catalogData').textContent);
const MAIN_WA = '905010215332';
const viewer = document.querySelector('#teeViewer');
const toast = document.querySelector('#toast');
const loading = document.querySelector('#modelLoading');
const modelError = document.querySelector('#modelError');

function notify(message){
  toast.textContent=message;toast.classList.add('show');
  clearTimeout(notify.timer);
  notify.timer=setTimeout(()=>toast.classList.remove('show'),2600);
}
function waLink(message){
  return `https://wa.me/${MAIN_WA}?text=${encodeURIComponent(message)}`;
}
function escapeHTML(value){
  return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

// -----------------------------------------------------------------------------
// Catalogues: product cards open a real swipeable gallery, not a dead image link.
// -----------------------------------------------------------------------------
const categoryById={
  tee:'apparel',polo:'apparel',softshell:'apparel',beanie:'accessory',
  vest:'workwear',cap:'accessory',cottoncap:'accessory'
};
const modal=document.querySelector('#catalogModal');
let activeProduct=null,activeSlide=0;


function renderHeroCategories(){
  const strip=document.querySelector('#heroCategoryStrip');
  if(!strip)return;
  const featured=['tee','polo','softshell','vest','beanie','cap'];
  strip.innerHTML=featured.map((id,index)=>{
    const item=catalog.find(p=>p.id===id);
    if(!item)return '';
    return `<a class="hero-category-card" href="#catalog" data-hero-product="${item.id}">
      <img loading="lazy" src="${item.cover}" alt="${escapeHTML(item.name)}">
      <span>${escapeHTML(item.name.replace(' Tişört','\nTişört'))}</span><b>›</b>
    </a>`;
  }).join('');
  strip.querySelectorAll('[data-hero-product]').forEach(card=>{
    card.addEventListener('click',event=>{
      event.preventDefault();
      openGallery(card.dataset.heroProduct);
    });
  });
}

function renderCatalog(){
  const grid=document.querySelector('#catalogGrid');
  grid.innerHTML=catalog.map((p,index)=>`
    <article class="catalog-card" data-category="${categoryById[p.id]||'apparel'}">
      <button class="catalog-image" type="button" data-open-gallery="${p.id}" aria-label="${escapeHTML(p.name)} kataloğunu aç">
        <img loading="lazy" src="${p.cover}" alt="${escapeHTML(p.name)} ürün görseli">
        <span class="catalog-number">${String(index+1).padStart(2,'0')} / ${escapeHTML(p.category.toUpperCase())}</span>
        <span class="catalog-variant-badge">${p.variants.length} ${p.variants.length===1?'ÜRÜN GÖRSELİ':'RENK / MODEL'} ↗</span>
      </button>
      <div class="catalog-info">
        <div class="catalog-meta"><span>${escapeHTML(p.category.toUpperCase())}</span><span>${escapeHTML(p.minimum.toUpperCase())}</span></div>
        <h3>${escapeHTML(p.name)}</h3>
        <div class="catalog-price">${escapeHTML(p.price)}<small> / ${escapeHTML(p.unit)}</small></div>
        <p>${escapeHTML(p.description)}</p>
        <div class="catalog-actions">
          <a class="order-btn" href="${waLink(p.message)}" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.52 3.48A11.88 11.88 0 0 0 12.07 0C5.5 0 .15 5.35.15 11.92c0 2.1.55 4.15 1.61 5.96L0 24l6.28-1.65a11.9 11.9 0 0 0 5.78 1.48h.01C18.64 23.83 24 18.49 24 11.92c0-3.18-1.24-6.17-3.48-8.44ZM12.07 21.8h-.01a9.85 9.85 0 0 1-5.02-1.37l-.36-.21-3.73.98.99-3.64-.24-.37a9.86 9.86 0 0 1-1.51-5.27c0-5.46 4.44-9.9 9.9-9.9 2.65 0 5.14 1.04 7.01 2.91a9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.44 9.9-9.93 9.9Zm5.43-7.42c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.88-.78-1.48-1.74-1.66-2.04-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.5 1.7.64.71.22 1.36.19 1.87.11.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg>
            <span>Sipariş ver</span><b>↗</b>
          </a>
          <button class="gallery-btn" type="button" data-open-gallery="${p.id}">Renkleri incele</button>
        </div>
      </div>
    </article>`).join('');

  grid.querySelectorAll('[data-open-gallery]').forEach(button=>{
    button.addEventListener('click',()=>openGallery(button.dataset.openGallery));
  });
}
function openGallery(id){
  activeProduct=catalog.find(item=>item.id===id);
  if(!activeProduct)return;
  activeSlide=0;
  document.querySelector('#modalTitle').textContent=activeProduct.name;
  document.querySelector('#modalPrice').textContent=`${activeProduct.price} / ${activeProduct.unit}`;
  document.querySelector('#modalMin').textContent=activeProduct.minimum;
  document.querySelector('#modalDescription').textContent=activeProduct.description;
  document.querySelector('#modalOrder').href=waLink(activeProduct.message);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
  renderGallerySlide();
}
function closeGallery(){
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden','true');
  document.body.style.overflow='';
}
function renderGallerySlide(){
  if(!activeProduct)return;
  const variant=activeProduct.variants[activeSlide];
  const image=document.querySelector('#galleryImage');
  image.style.opacity='0';
  image.src=variant.src;
  image.alt=`${activeProduct.name} · ${variant.name}`;
  image.onload=()=>{image.style.opacity='1';};
  document.querySelector('#slideCount').textContent=
    `${String(activeSlide+1).padStart(2,'0')} / ${String(activeProduct.variants.length).padStart(2,'0')}`;
  document.querySelector('#variantName').textContent=variant.name;
  const dots=document.querySelector('#modalDots');
  dots.innerHTML=activeProduct.variants.map((item,i)=>
    `<button type="button" data-slide="${i}" class="${i===activeSlide?'active':''}" aria-label="${escapeHTML(item.name)}"></button>`
  ).join('');
  dots.querySelectorAll('[data-slide]').forEach(button=>{
    button.addEventListener('click',()=>{
      activeSlide=Number(button.dataset.slide);
      renderGallerySlide();
    });
  });
}
function moveSlide(delta){
  if(!activeProduct)return;
  activeSlide=(activeSlide+delta+activeProduct.variants.length)%activeProduct.variants.length;
  renderGallerySlide();
}
document.querySelector('#closeModal').addEventListener('click',closeGallery);
modal.querySelectorAll('[data-close]').forEach(el=>el.addEventListener('click',closeGallery));
document.querySelector('#prevSlide').addEventListener('click',()=>moveSlide(-1));
document.querySelector('#nextSlide').addEventListener('click',()=>moveSlide(1));
let galleryTouchX=0;
document.querySelector('#galleryWindow').addEventListener('touchstart',event=>{
  galleryTouchX=event.changedTouches[0].clientX;
},{passive:true});
document.querySelector('#galleryWindow').addEventListener('touchend',event=>{
  const dx=event.changedTouches[0].clientX-galleryTouchX;
  if(Math.abs(dx)>40)moveSlide(dx<0?1:-1);
},{passive:true});
document.addEventListener('keydown',event=>{
  if(!modal.classList.contains('open'))return;
  if(event.key==='Escape')closeGallery();
  if(event.key==='ArrowRight')moveSlide(1);
  if(event.key==='ArrowLeft')moveSlide(-1);
});
document.querySelectorAll('#catalogFilters button').forEach(button=>{
  button.addEventListener('click',()=>{
    document.querySelectorAll('#catalogFilters button').forEach(b=>b.classList.toggle('active',b===button));
    const filter=button.dataset.filter;
    document.querySelectorAll('.catalog-card').forEach(card=>{
      card.hidden=filter!=='all'&&card.dataset.category!==filter;
    });
  });
});
document.querySelector('#menuToggle').addEventListener('click',()=>{
  document.querySelector('#navLinks').classList.toggle('open');
});
document.querySelectorAll('#navLinks a').forEach(link=>link.addEventListener('click',()=>{
  document.querySelector('#navLinks').classList.remove('open');
}));
renderCatalog();
renderHeroCategories();

// -----------------------------------------------------------------------------
// Real garment model via Google <model-viewer>.
// The GLB is a textured, realistic cotton T-shirt model with a blank print surface.
// -----------------------------------------------------------------------------
let currentColorName='Siyah';
let layers=[];
let activeLayer=null;
let isMoveMode=false;
let dragging=false;
let cameraView='front';
let currentPrintWidth=21;
let currentRotation=0;

function modelLoaded(){
  if(loading)loading.style.display='none';
  window.__BASKILI_MODEL_READY=true;
  const fallback=document.querySelector('#modelFallback');
  if(fallback)fallback.style.opacity='0';
  applyGarmentColor(document.querySelector('.tee-swatch.selected')?.dataset.color||'#171717');
}
viewer.addEventListener('load',modelLoaded);
viewer.addEventListener('error',()=>{
  loading.style.display='none';
  modelError.hidden=false;
});
window.setTimeout(()=>{
  if(!window.__BASKILI_MODEL_READY){
    // Keep the poster/fallback visible and explain the network dependency rather than showing an empty stage.
    loading.style.display='none';
    modelError.hidden=false;
  }
},22000);

function applyGarmentColor(hex){
  const model=viewer.model;
  if(!model||!model.materials)return;
  const rgb=[0,2,4].map(i=>parseInt(hex.slice(1+i,3+i),16)/255);
  try{
    model.materials.forEach(material=>{
      const pbr=material.pbrMetallicRoughness;
      if(pbr&&pbr.setBaseColorFactor)pbr.setBaseColorFactor([...rgb,1]);
    });
  }catch(error){console.warn('Renk değiştirilemedi:',error);}
}
document.querySelectorAll('.tee-swatch').forEach(button=>{
  button.addEventListener('click',()=>{
    document.querySelectorAll('.tee-swatch').forEach(b=>b.classList.toggle('selected',b===button));
    currentColorName=button.dataset.name;
    applyGarmentColor(button.dataset.color);
  });
});

function setCamera(view){
  cameraView=view;
  const orbits={
    front:'0deg 75deg 2.65m',
    back:'180deg 75deg 2.65m',
    left:'270deg 75deg 2.75m',
    right:'90deg 75deg 2.75m',
    reset:'25deg 75deg 2.65m'
  };
  viewer.autoRotate=false;
  viewer.cameraOrbit=orbits[view]||orbits.front;
  document.querySelectorAll('.view-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
}
document.querySelectorAll('.view-btn').forEach(button=>{
  button.addEventListener('click',()=>{
    const view=button.dataset.view;
    if(view==='reset'){
      viewer.autoRotate=!viewer.autoRotate;
      document.querySelectorAll('.view-btn').forEach(b=>b.classList.toggle('active',b===button));
      if(viewer.autoRotate)notify('360° otomatik döndürme açık.');
      return;
    }
    setCamera(view);
  });
});

// -----------------------------------------------------------------------------
// Each uploaded logo/text becomes a true 3D hotspot attached to the garment
// surface. positionAndNormalFromPoint() returns the model-surface coordinates.
// -----------------------------------------------------------------------------
let nextLayerNumber=1;
function defaultSurfacePosition(){
  try{
    if(typeof viewer.positionAndNormalFromPoint==='function'){
      const rect=viewer.getBoundingClientRect();
      const hit=viewer.positionAndNormalFromPoint(rect.width*.5,rect.height*.51);
      if(hit)return {position:hit.position.toString(),normal:hit.normal.toString()};
    }
  }catch(error){}
  return {position:'0m 0.25m 0.43m',normal:'0m 0m 1m'};
}
function addLayer(name,src,type,extra={}){
  const id='print-'+nextLayerNumber++;
  const slot='hotspot-'+id;
  const placement=defaultSurfacePosition();
  const element=document.createElement('div');
  element.slot=slot;
  element.className='print-hotspot';
  element.dataset.position=placement.position;
  element.dataset.normal=placement.normal;
  element.style.width=(extra.width||currentPrintWidth)*5+'px';
  element.style.setProperty('--rotation',(extra.rotation||0)+'deg');
  const img=document.createElement('img');
  img.src=src;
  img.alt=name;
  element.appendChild(img);
  viewer.appendChild(element);
  const record={id,slot,name,src,type,element,img,width:extra.width||currentPrintWidth,rotation:extra.rotation||0,
    position:placement.position,normal:placement.normal,textStyle:extra.textStyle||null};
  layers.push(record);
  activeLayer=record;
  renderLayers();
  syncEditor();
  setMoveMode(true);
  notify('Baskı katmanı eklendi. Tişört üzerinde istediğin noktaya sürükle.');
}
function placeLayerFromPointer(event){
  if(!activeLayer)return;
  if(typeof viewer.positionAndNormalFromPoint!=='function' || typeof viewer.updateHotspot!=='function'){
    notify('3D motor yüklenmeden baskı yerleşimi yapılamaz. İnternet bağlantısını kontrol edin.');
    return;
  }
  const rect=viewer.getBoundingClientRect();
  const x=event.clientX-rect.left;
  const y=event.clientY-rect.top;
  const hit=viewer.positionAndNormalFromPoint(x,y);
  if(!hit)return;
  const position=hit.position.toString();
  const normal=hit.normal.toString();
  activeLayer.position=position;
  activeLayer.normal=normal;
  viewer.updateHotspot({name:activeLayer.slot,position,normal});
}
function setMoveMode(enabled){
  isMoveMode=!!enabled&&!!activeLayer;
  if('cameraControls' in viewer) viewer.cameraControls=!isMoveMode;
  document.querySelector('#moveLayer').classList.toggle('active',isMoveMode);
  document.querySelector('#moveLayer').textContent=isMoveMode?'✓ Taşıma modu açık':'↔ Katmanı taşı';
  document.querySelector('#modelTip').textContent=isMoveMode?
    'Baskıyı istediğin yüzeye sürükle':
    'Sürükle: 360° döndür · İki parmak: yakınlaştır';
  document.querySelector('#editorHint').textContent=isMoveMode?
    'Taşıma modu açık: tişört yüzeyine basılı tutup seçili baskıyı istediğin konuma sürükle.':
    'Tişörtü döndürmek için sürükle. Baskıyı taşımak için taşıma modunu aç.';
}
viewer.addEventListener('pointerdown',event=>{
  if(!isMoveMode||!activeLayer)return;
  const rect=viewer.getBoundingClientRect();
  const hit=viewer.positionAndNormalFromPoint(event.clientX-rect.left,event.clientY-rect.top);
  if(!hit)return;
  dragging=true;
  try{viewer.setPointerCapture(event.pointerId);}catch(error){}
  placeLayerFromPointer(event);
  event.preventDefault();
},true);
viewer.addEventListener('pointermove',event=>{
  if(!dragging||!isMoveMode||!activeLayer)return;
  placeLayerFromPointer(event);
},true);
function stopDragging(){dragging=false;}
viewer.addEventListener('pointerup',stopDragging,true);
viewer.addEventListener('pointercancel',stopDragging,true);

function renderLayers(){
  const list=document.querySelector('#layerList');
  list.innerHTML=layers.map(layer=>`
    <div class="layer-row ${layer===activeLayer?'active':''}">
      <button class="select-layer" type="button" data-select="${layer.id}">◈ ${escapeHTML(layer.name)}</button>
      <button class="remove-layer" type="button" data-remove="${layer.id}" aria-label="Katmanı sil">×</button>
    </div>`).join('');
  list.querySelectorAll('[data-select]').forEach(button=>{
    button.addEventListener('click',()=>{
      activeLayer=layers.find(layer=>layer.id===button.dataset.select)||null;
      renderLayers();syncEditor();
    });
  });
  list.querySelectorAll('[data-remove]').forEach(button=>{
    button.addEventListener('click',()=>removeLayer(button.dataset.remove));
  });
}
function removeLayer(id){
  const index=layers.findIndex(layer=>layer.id===id);
  if(index<0)return;
  const [layer]=layers.splice(index,1);
  layer.element.remove();
  activeLayer=layers.at(-1)||null;
  renderLayers();syncEditor();
  if(!activeLayer)setMoveMode(false);
  notify('Seçili baskı katmanı kaldırıldı.');
}
function syncEditor(){
  const enabled=!!activeLayer;
  document.querySelector('#moveLayer').disabled=!enabled;
  document.querySelector('#deleteLayer').disabled=!enabled;
  document.querySelector('#printWidth').value=activeLayer?.width||currentPrintWidth;
  document.querySelector('#printWidthValue').textContent=(activeLayer?.width||currentPrintWidth).toFixed(1)+' cm';
  document.querySelector('#printRotation').value=activeLayer?.rotation||0;
  document.querySelector('#printRotationValue').textContent=(activeLayer?.rotation||0)+'°';
  if(activeLayer?.type==='text'&&activeLayer.textStyle){
    const s=activeLayer.textStyle;
    document.querySelector('#designText').value=s.text;
    document.querySelector('#fontFamily').value=s.family;
    document.querySelector('#fontWeight').value=s.weight;
    document.querySelector('#textColor').value=s.color;
    document.querySelector('#textSize').value=s.size;
    document.querySelector('#textSizeValue').textContent=s.size;
    document.querySelector('#textItalic').checked=s.italic;
  }
}
document.querySelector('#moveLayer').addEventListener('click',()=>setMoveMode(!isMoveMode));
document.querySelector('#deleteLayer').addEventListener('click',()=>{if(activeLayer)removeLayer(activeLayer.id);});

// Image upload -> independent 3D hotspot layer.
document.querySelector('#artUpload').addEventListener('change',event=>{
  const file=event.target.files?.[0];
  event.target.value='';
  if(!file)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
    notify('PNG, JPG veya WEBP dosyası seçin.');return;
  }
  const reader=new FileReader();
  reader.onload=()=>addLayer(file.name,reader.result,'image');
  reader.onerror=()=>notify('Görsel okunamadı. Tekrar deneyin.');
  reader.readAsDataURL(file);
});

// Text editor. Every added line becomes its own transparent texture and hotspot.
function createTextImage(style){
  const canvas=document.createElement('canvas');
  canvas.width=1400;canvas.height=700;
  const ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  let size=style.size*3.2;
  const italic=style.italic?'italic ':'';
  const lines=style.text.split('\\n').slice(0,3);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=style.color;
  ctx.font=`${italic}${style.weight} ${size}px "${style.family}", sans-serif`;
  while(Math.max(...lines.map(line=>ctx.measureText(line).width))>1280&&size>20){
    size-=3;ctx.font=`${italic}${style.weight} ${size}px "${style.family}", sans-serif`;
  }
  const lineHeight=size*1.15;
  const top=canvas.height/2-(lines.length-1)*lineHeight/2;
  lines.forEach((line,i)=>ctx.fillText(line,canvas.width/2,top+i*lineHeight));
  return canvas.toDataURL('image/png');
}
function addTextLayer(){
  const text=document.querySelector('#designText').value.trim();
  if(!text){notify('Önce baskıya eklenecek yazıyı yazın.');return;}
  const style={
    text,
    family:document.querySelector('#fontFamily').value,
    weight:document.querySelector('#fontWeight').value,
    color:document.querySelector('#textColor').value,
    size:Number(document.querySelector('#textSize').value),
    italic:document.querySelector('#textItalic').checked
  };
  addLayer('Yazı: '+text,createTextImage(style),'text',{textStyle:style});
}
document.querySelector('#addText').addEventListener('click',addTextLayer);
function updateActiveTextStyle(){
  if(!activeLayer||activeLayer.type!=='text')return;
  const style={
    text:document.querySelector('#designText').value.trim()||activeLayer.textStyle.text,
    family:document.querySelector('#fontFamily').value,
    weight:document.querySelector('#fontWeight').value,
    color:document.querySelector('#textColor').value,
    size:Number(document.querySelector('#textSize').value),
    italic:document.querySelector('#textItalic').checked
  };
  activeLayer.textStyle=style;
  activeLayer.name='Yazı: '+style.text;
  activeLayer.src=createTextImage(style);
  activeLayer.img.src=activeLayer.src;
  renderLayers();
  syncEditor();
}
['fontFamily','fontWeight','textColor','textItalic'].forEach(id=>{
  document.querySelector('#'+id).addEventListener('change',updateActiveTextStyle);
});
document.querySelector('#textSize').addEventListener('input',()=>{
  document.querySelector('#textSizeValue').textContent=document.querySelector('#textSize').value;
});
document.querySelector('#textSize').addEventListener('change',updateActiveTextStyle);
document.querySelector('#designText').addEventListener('change',updateActiveTextStyle);

document.querySelector('#printWidth').addEventListener('input',()=>{
  if(!activeLayer)return;
  activeLayer.width=Number(document.querySelector('#printWidth').value);
  activeLayer.element.style.width=activeLayer.width*5+'px';
  document.querySelector('#printWidthValue').textContent=activeLayer.width.toFixed(1)+' cm';
  updatePrintPrice();
});
document.querySelector('#printRotation').addEventListener('input',()=>{
  if(!activeLayer)return;
  activeLayer.rotation=Number(document.querySelector('#printRotation').value);
  activeLayer.element.style.setProperty('--rotation',activeLayer.rotation+'deg');
  document.querySelector('#printRotationValue').textContent=activeLayer.rotation+'°';
});
function updatePrintPrice(){
  const width=Number(document.querySelector('#printWidth').value);
  let price=150,label='A4 boyutuna kadar 150 TL';
  if(width>21&&width<29.7){
    price=150+Math.round((width-21)/(29.7-21)*100/10)*10;
    label='A4–A3 arası özel ölçü';
  }else if(width>=29.7&&width<=29.8){
    price=250;label='A3 boyutuna kadar 250 TL';
  }else if(width>29.8){
    price=250+Math.ceil((width-29.7)/4)*25;
    label='A3 üzeri özel ölçü';
  }
  document.querySelector('#livePrice').textContent='₺'+price;
  document.querySelector('#priceLabel').textContent=label;
}
document.querySelector('#printWidth').addEventListener('input',updatePrintPrice);
updatePrintPrice();

document.querySelector('#quoteButton').addEventListener('click',()=>{
  const width=Number(document.querySelector('#printWidth').value);
  const price=document.querySelector('#livePrice').textContent;
  const designs=layers.map(layer=>layer.name).join(', ')||'Henüz baskı tasarımı eklenmedi';
  const message=`Merhaba, 3D tasarım stüdyosunda sıfır yaka tişört tasarladım. Renk: ${currentColorName}. Baskı katmanları: ${designs}. Baskı genişliği: ${width.toFixed(1)} cm. Tahmini baskı birim fiyatı: ${price}. Adet ve üretim için teklif rica ediyorum.`;
  window.open(waLink(message),'_blank','noopener');
});
