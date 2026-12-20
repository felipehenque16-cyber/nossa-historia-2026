(()=>{
  const catalogo=JSON.parse(document.getElementById('capa-fotos').textContent);
  const capa=document.querySelector('.capa-mural');
  const tiles=Array.from(capa.querySelectorAll('.capa-quadro'));
  const pausa=document.getElementById('capa-pausa'),proxima=document.getElementById('capa-proxima');
  const mobile=matchMedia('(max-width:850px)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let cursor=0, pausado=reduce.matches, timer=0, onScreen=true, trocando=false;
  function agendar(){clearTimeout(timer);if(!pausado&&onScreen&&!document.hidden)timer=setTimeout(avancar,5600);}
  async function avancar(){
    if(trocando)return;
    trocando=true;clearTimeout(timer);
    const count=mobile.matches?1:3;
    cursor=(cursor+count)%catalogo.length;
    await Promise.all(tiles.slice(0,count).map(async(tile,i)=>{
      const [base,top]=tile.querySelectorAll('img'),src=catalogo[(cursor+i)%catalogo.length];
      if(top.classList.contains('visivel')){
        base.src=top.src;
        try{await base.decode()}catch{}
        top.classList.remove('visivel');
        await Promise.all(top.getAnimations().map(a=>a.finished.catch(()=>{})));
      }
      top.src=src;
      try{await top.decode();top.classList.add('visivel')}catch{}
    }));
    trocando=false;agendar();
  }
  function estado(){pausa.textContent=pausado?'Reproduzir fotos':'Pausar fotos';pausa.setAttribute('aria-pressed',String(pausado));agendar();}
  pausa.onclick=()=>{pausado=!pausado;estado()};
  proxima.onclick=avancar;
  reduce.addEventListener('change',()=>{pausado=reduce.matches;estado();});
  document.addEventListener('visibilitychange',agendar);
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;agendar();}).observe(capa);
  estado();
})();

(() => {
  const audio = document.getElementById('trilha-audio');
  const button = document.getElementById('trilha-tocar');
  const status = document.getElementById('trilha-estado');
  function update() {
    button.textContent = audio.paused ? '♪ Tocar música' : '♪ Pausar música';
  }
  async function play() {
    status.textContent = '';
    try { await audio.play(); }
    catch (error) {
      update();
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
        status.textContent = 'Não foi possível tocar a música.';
      }
    }
  }
  button.onclick = () => { if (audio.paused) play(); else audio.pause(); };
  audio.addEventListener('play', update);
  audio.addEventListener('pause', update);
  audio.addEventListener('error', () => {
    update();
    status.textContent = 'Não foi possível carregar a música.';
  });
  if (!document.hidden) play();
  else document.addEventListener('visibilitychange', function start() {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', start);
    play();
  });
})();
