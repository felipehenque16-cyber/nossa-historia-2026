(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const KEY='nossa_virada_mural_imagens_v1', NOTES='nossa_virada_bilhetes_v1';
  const categories=[['all','Todas'],['lar','Lar'],['viagens','Viagens'],['conquistas','Conquistas'],['casal','A dois'],['bem','Bem-estar'],['custom','Minhas fotos']];
  const originals=[
    ['casa','Nossa casa','lar'],['aconchego','Lar aconchegante','lar'],['escritorio','Cantinho de trabalho','lar'],['plantas','Um cantinho verde','lar'],
    ['praia','Viagem à praia','viagens'],['montanhas','Refúgio nas montanhas','viagens'],['estrada','Uma viagem de carro','viagens'],['cidade','Conhecer novas cidades','viagens'],
    ['estudos','Estudos e formação','conquistas'],['tecnologia','Carreira em tecnologia','conquistas'],['financas','Estabilidade financeira','conquistas'],['negocio','Empreender','conquistas'],
    ['jantar','Jantar a dois','casal'],['piquenique','Piquenique a dois','casal'],['cinema','Noites de cinema','casal'],['memorias','Novas memórias','casal'],
    ['movimento','Cuidar da saúde','bem'],['leitura','Mais momentos de leitura','bem'],['descanso','Descanso e tranquilidade','bem'],['paz','Paz e espiritualidade','bem'],
    ['gatos','Nossos companheirinhos','lar'],['familia','Tempo com a família','casal'],['musica','Música e criatividade','bem'],['carro','Um carro para nós','conquistas']
  ].map(([id,title,category])=>({id,title,category,src:'./media/mural/'+id+'.webp?v=5'}));
  let custom=[],selected=[],filter='all',toastTimer,notes={past:[],future:[]};
  try {
    const data=JSON.parse(localStorage.getItem(KEY));
    if(Array.isArray(data?.custom)) custom=data.custom.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&typeof x.src==='string'&&x.src.startsWith('data:image/')).slice(0,6);
    if(Array.isArray(data?.selected)) selected=[...new Set(data.selected)].filter(id=>[...originals,...custom].some(x=>x.id===id));
  } catch {}
  function readNotes(){
    try{
      const data=JSON.parse(localStorage.getItem(NOTES));
      if(data) for(const kind of ['past','future']) if(Array.isArray(data[kind])) notes[kind]=data[kind].filter(n=>n&&typeof n.author==='string'&&typeof n.text==='string').slice(0,200);
    }catch{}
  }
  readNotes();
  function toast(message){
    clearTimeout(toastTimer); const el=$('mural-toast');el.textContent=message;el.hidden=false;
    toastTimer=setTimeout(()=>{el.hidden=true},3000);
  }
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify({selected,custom}));return true}
    catch{$('local-note').textContent='O armazenamento deste navegador está cheio ou indisponível. Baixem o mural antes de fechar.';return false}
  }
  function saveNotes(){
    try{localStorage.setItem(NOTES,JSON.stringify(notes));window.dispatchEvent(new Event('mural-notes-changed'));return true}
    catch{toast('Não foi possível salvar no navegador. Guardem uma cópia deste sonho.');return false}
  }
  const allPhotos=()=>[...originals,...custom];
  const chosenPhotos=()=>selected.map(id=>allPhotos().find(x=>x.id===id)).filter(Boolean);
  function createImg(photo,eager=false){const image=document.createElement('img');image.src=photo.src;image.alt='';image.loading=eager?'eager':'lazy';image.decoding='async';image.onerror=()=>{image.alt='Foto indisponível — '+photo.title};return image}
  function setFilter(value){filter=value;renderFilters();renderGallery()}
  function renderFilters(){
    $('filters').replaceChildren(...categories.map(([id,title])=>{
      const button=document.createElement('button');button.type='button';button.className='filter';button.dataset.filter=id;button.textContent=title;
      button.setAttribute('aria-pressed',String(filter===id));
      button.onclick=()=>{setFilter(id);$('filters').querySelector('[data-filter="'+id+'"]').focus({preventScroll:true})};
      return button;
    }));
  }
  function togglePhoto(id){
    const next=selected.includes(id)?selected.filter(x=>x!==id):[...selected,id];
    selected=next;
    save();renderGallery();renderBoard();
    const btn=$('gallery').querySelector('[data-photo="'+id+'"]');if(btn)btn.focus({preventScroll:true});
  }
  function removeImported(photo){
    if(!confirm('Excluir esta foto importada deste navegador?')) return;
    custom=custom.filter(x=>x.id!==photo.id);selected=selected.filter(x=>x!==photo.id);
    save();renderGallery();renderBoard();toast('Foto importada excluída.');
  }
  function renderGallery(){
    const items=allPhotos().filter(p=>filter==='all'||p.category===filter);
    const nodes=items.map(p=>{
      const wrap=document.createElement('div');wrap.className='photo-wrap';
      const b=document.createElement('button');b.type='button';b.className='photo-card';b.dataset.photo=p.id;
      b.setAttribute('aria-pressed',String(selected.includes(p.id)));b.setAttribute('aria-label',p.title);
      b.onclick=()=>togglePhoto(p.id);
      const title=document.createElement('span');title.className='photo-title';title.textContent=p.title;
      const mark=document.createElement('span');mark.className='select-mark';mark.textContent='✓';mark.setAttribute('aria-hidden','true');
      b.append(createImg(p),mark,title);wrap.append(b);
      if(p.category==='custom'){
        const remove=document.createElement('button');remove.type='button';remove.className='custom-remove';remove.textContent='Excluir';remove.setAttribute('aria-label','Excluir foto '+p.title);remove.onclick=()=>removeImported(p);wrap.append(remove);
      }
      return wrap;
    });
    if(!nodes.length){
      const empty=document.createElement('div');empty.className='empty empty-gallery';
      const h=document.createElement('h3');h.textContent='Nenhuma foto sua ainda';
      const p=document.createElement('p');p.textContent='Importem até seis fotos pessoais para deixar o mural com a cara de vocês.';
      const b=document.createElement('button');b.type='button';b.className='soft-btn';b.textContent='Importar foto';b.onclick=()=>$('upload-files').click();b.style.marginTop='12px';
      empty.append(h,p,b);nodes.push(empty);
    }
    $('gallery').replaceChildren(...nodes);
  }
  function tile(photo,removable){
    const el=document.createElement('article');el.className='board-tile';const image=createImg(photo,true);image.alt=photo.title;
    const label=document.createElement('span');label.textContent=photo.title;el.append(image,label);
    if(removable){
      const b=document.createElement('button');b.type='button';b.className='tile-remove';b.textContent='×';b.setAttribute('aria-label','Retirar '+photo.title+' do mural');
      b.onclick=()=>{selected=selected.filter(id=>id!==photo.id);save();renderGallery();renderBoard()};el.append(b);
    }
    return el;
  }
  function renderBoard(){
    const items=chosenPhotos(),n=items.length;
    const count=n+' '+(n===1?'escolhida':'escolhidas');$('selected-count').textContent=count;$('mobile-count').textContent=count;
    $('present-btn').disabled=!n&&!notes.future.length;$('export-btn').disabled=!n;
    if(!n){
      const el=document.createElement('div');el.className='empty';el.innerHTML='<div class="empty-icon" aria-hidden="true">♡</div><h3>Vamos sonhar juntos?</h3><p>Escolham suas primeiras imagens e comecem a criar o mural de vocês.</p>';$('board').replaceChildren(el);
    }else{const grid=document.createElement('div');grid.className='board-grid';grid.append(...items.map(x=>tile(x,true)));$('board').replaceChildren(grid)}
  }
  function renderNotes(){
    const list=$('dream-list');
    list.replaceChildren(...notes.future.map((note,i)=>{
      const el=document.createElement('article');el.className='written-dream';const head=document.createElement('div');head.className='written-head';
      const a=document.createElement('span');a.textContent=note.author;
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Excluir sonho escrito');b.textContent='Excluir';b.onclick=()=>{
        if(!confirm('Excluir este sonho escrito?'))return;readNotes();const found=notes.future.findIndex(n=>n.date===note.date&&n.author===note.author&&n.text===note.text);
        if(found>=0){notes.future.splice(found,1);saveNotes();renderNotes();renderBoard()}
      };
      const p=document.createElement('p');p.textContent=note.text;head.append(a,b);el.append(head,p);return el;
    }));
  }
  $('dream-form').onsubmit=e=>{
    e.preventDefault();const text=$('dream-text').value.trim();if(!text){$('dream-text').focus();return}
    readNotes();if(notes.future.length>=200){toast('O limite de sonhos escritos foi atingido.');return}
    notes.future.unshift({author:$('dream-author').value,text,date:new Date().toISOString()});const ok=saveNotes();$('dream-text').value='';
    renderNotes();renderBoard();if(ok)toast('Sonho guardado ♡');
  };
  window.addEventListener('storage',e=>{if(e.key===NOTES){readNotes();renderNotes();renderBoard()}});
  window.addEventListener('virada-notes-changed',()=>{readNotes();renderNotes();renderBoard()});
  window.addEventListener('pageshow',e=>{if(e.persisted){readNotes();renderNotes();renderBoard()}});
  $('upload-btn').onclick=()=>$('upload-files').click();
  function decodeImage(src){
    return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Imagem inválida'));img.src=src});
  }
  async function compress(file){
    if(!file.type.startsWith('image/')||file.size>15*1024*1024)throw new Error('Foto inválida ou acima de 15 MB.');
    const url=URL.createObjectURL(file);
    try{
      const img=await decodeImage(url);const scale=Math.min(1,750/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff8f5';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.81)
    }finally{URL.revokeObjectURL(url)}
  }
  $('upload-files').onchange=async e=>{
    const files=Array.from(e.target.files),max=6-custom.length;
    if(max<=0){toast('Até seis fotos pessoais. Excluam uma para importar outra.');e.target.value='';return}
    const chosen=files.slice(0,max);let added=0,errors=0;$('upload-btn').disabled=true;
    for(const file of chosen){try{
      const src=await compress(file);const id='custom-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);
      let title=file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim().slice(0,42)||'Nossa fotografia';
      custom.push({id,title,category:'custom',src});selected.push(id);added++;
    }catch{errors++}}
    const saved=save();if(added){setFilter('custom');renderBoard()}
    e.target.value='';$('upload-btn').disabled=false;
    if(added)toast(saved ? added+' '+(added===1?'foto adicionada':'fotos adicionadas')+(errors?' · Algumas fotos não abriram.':'')+(files.length>max?' · Limite de 6.':'') : 'Fotos disponíveis nesta sessão. Baixem o mural antes de fechar.');
    else if(errors)toast('Não consegui abrir a foto. Tente JPG, PNG ou WebP de até 15 MB.');
  };
  const showcase=$('showcase');let fullscreen=false;
  $('present-btn').onclick=async()=>{
    const items=chosenPhotos();$('showcase-grid').replaceChildren(...items.map(p=>tile(p,false)));
    $('showcase-words').hidden=!notes.future.length;
    $('showcase-note-list').replaceChildren(...notes.future.map(n=>{
      const el=document.createElement('article');el.className='written-dream';const a=document.createElement('div');a.className='written-head';a.textContent=n.author;const p=document.createElement('p');p.textContent=n.text;el.append(a,p);return el;
    }));
    showcase.showModal();
    if(!document.fullscreenElement&&document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen();fullscreen=true}catch{}}
  };
  $('close-showcase').onclick=()=>showcase.close();
  showcase.addEventListener('close',async()=>{if(fullscreen&&document.fullscreenElement){try{await document.exitFullscreen()}catch{}}fullscreen=false});
  function roundedRect(ctx,x,y,w,h,r){
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function cover(ctx,image,x,y,w,h){
    const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight),sw=w/scale,sh=h/scale;
    ctx.drawImage(image,(image.naturalWidth-sw)/2,(image.naturalHeight-sh)/2,sw,sh,x,y,w,h)
  }
  $('export-btn').onclick=async()=>{
    const items=chosenPhotos();if(!items.length)return;const button=$('export-btn');button.disabled=true;button.textContent='Preparando…';
    try{
      const imgs=await Promise.all(items.map(x=>decodeImage(x.src)));
      const cols=Math.min(items.length,items.length<=4?2:items.length<=9?3:4),rows=Math.ceil(items.length/cols);
      const width=1600,margin=64,gap=24,cell=(width-2*margin-(cols-1)*gap)/cols,photoH=Math.round(cell*.76),cellH=photoH+68,top=210,height=top+rows*cellH+(rows-1)*gap+60;
      const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.fillStyle='#fbf1f2';ctx.fillRect(0,0,width,height);
      ctx.fillStyle='#9c5576';ctx.font='bold 25px Arial';ctx.textAlign='center';ctx.fillText('FILIPE & THATI',width/2,74);
      ctx.fillStyle='#64394e';ctx.font='66px Georgia';ctx.fillText('Nosso 2027',width/2,148);
      for(let i=0;i<items.length;i++){
        const col=i%cols,row=Math.floor(i/cols),x=margin+col*(cell+gap),y=top+row*(cellH+gap);
        ctx.fillStyle='#fffdfb';roundedRect(ctx,x,y,cell,cellH,15);ctx.fill();ctx.save();roundedRect(ctx,x+9,y+9,cell-18,photoH-9,10);ctx.clip();cover(ctx,imgs[i],x+9,y+9,cell-18,photoH-9);ctx.restore();
        ctx.fillStyle='#64394e';ctx.font='bold 23px Arial';ctx.textAlign='center';ctx.fillText(items[i].title,x+cell/2,y+photoH+39,cell-30)
      }
      const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw new Error('Export unavailable');
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Nosso-mural-2027-Filipe-e-Thati.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
      toast('Mural pronto para guardar ♡');
    }catch{toast('Não consegui gerar a imagem. Tente novamente.')}
    finally{button.disabled=!selected.length;button.textContent='Baixar em imagem'}
  };
  renderFilters();renderGallery();renderNotes();renderBoard();
})();
