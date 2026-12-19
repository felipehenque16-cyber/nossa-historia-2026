(() => {
  'use strict';
  const $ = id => document.getElementById(id);

  // Enlarge the reading and controls for TVs; preserve ordinary navigation.
  const tvButton = $('tv-mode');
  const syncTv = () => {
    const active = document.fullscreenElement === document.documentElement || document.body.classList.contains('tv-fallback');
    document.body.classList.toggle('tv-mode', active);
    tvButton.setAttribute('aria-pressed', String(active));
    $('tv-label').textContent = active ? 'Sair da tela cheia' : 'Tela cheia';
    tvButton.title = active ? 'Sair da tela cheia' : 'Ativar tela cheia';
  };
  tvButton.onclick = async () => {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    if (document.body.classList.contains('tv-fallback')) {
      document.body.classList.remove('tv-fallback'); syncTv(); return;
    }
    try { await document.documentElement.requestFullscreen(); }
    catch { document.body.classList.add('tv-fallback'); syncTv(); notify('Modo TV ativado. A tela cheia depende do navegador.'); }
  };
  document.addEventListener('fullscreenchange', syncTv);

  // An intentionally local notebook: no uploads or remote writes.
  if ($('note-form')) {
    const key = 'nossa_virada_bilhetes_v1';
    const lists = {past: [], future: []};
    const drafts = {past: '',future: ''};
    let tab = 'past';
    const prompts = {
      past: ['Uma lembrança que vale ouro, mesmo que seja simples.','Uma risada que queremos lembrar para sempre.','Um dia comum que foi extraordinário por estarmos juntos.','Uma vitória nossa que merece ser celebrada.','Um gesto de amor que fez toda a diferença.'],
      future: ['Escrevam um sonho que gostariam de realizar juntos.','Uma pequena tradição que queremos criar em 2027.','Uma aventura que queremos viver a dois.','O que podemos fazer para ter mais tempo de qualidade?','Um jeito de cultivar a nossa paz e felicidade no próximo ano.']
    };
    let promptIndex = 0;
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      for (const kind of ['past','future']) {
        if (Array.isArray(saved?.[kind])) lists[kind] = saved[kind].filter(n => n && typeof n.text === 'string' && typeof n.author === 'string').slice(0,200);
      }
    } catch {}
    let persisted = true;
    function saveNotes() {
      try { localStorage.setItem(key, JSON.stringify(lists)); window.dispatchEvent(new Event('virada-notes-changed')); }
      catch { persisted = false; document.querySelector('.note-private').textContent = 'O navegador bloqueou o armazenamento. Baixe os bilhetes antes de fechar a página.'; }
    }
    function renderNotes() {
      const past = tab === 'past';
      $('note-heading').textContent = past ? 'O que queremos guardar?' : 'O que queremos construir?';
      $('note-label').textContent = past ? 'Escreva uma memória' : 'Escreva um sonho ou intenção';
      $('note-text').placeholder = past ? 'Neste ano, quero lembrar de…' : 'Em 2027, quero que a gente…';
      $('note-submit').textContent = past ? 'Guardar bilhete' : 'Guardar sonho';
      $('note-prompt').textContent = prompts[tab][promptIndex];
      document.querySelectorAll('.memory-tab').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.memory === tab)));
      const entries = lists[tab];
      $('notes-count').textContent = entries.length === 0 ? 'Nenhum bilhete ainda' : entries.length + (entries.length === 1 ? ' bilhete guardado' : ' bilhetes guardados');
      $('notes-export').disabled = !lists.past.length && !lists.future.length;
      const nodes = entries.map((entry,i) => {
        const article = document.createElement('article');
        article.className = 'memory-note';
        const head = document.createElement('div');
        head.className = 'memory-note-head';
        const author = document.createElement('span'); author.textContent = entry.author;
        const remove = document.createElement('button');
        remove.type = 'button'; remove.textContent = 'Excluir'; remove.className = 'note-remove';
        remove.setAttribute('aria-label', 'Excluir bilhete de ' + entry.author);
        remove.onclick = () => {
          if (confirm('Excluir este bilhete?')) { lists[tab].splice(i,1); saveNotes(); renderNotes(); }
        };
        const p = document.createElement('p'); p.textContent = entry.text;
        head.append(author,remove); article.append(head,p); return article;
      });
      $('notes-list').replaceChildren(...nodes);
    }
    document.querySelectorAll('.memory-tab').forEach(b => b.onclick = () => {
      drafts[tab] = $('note-text').value;
      tab = b.dataset.memory;
      $('note-text').value = drafts[tab];
      promptIndex = 0;
      renderNotes();
    });
    $('note-idea').onclick = () => { promptIndex = (promptIndex + 1) % prompts[tab].length; $('note-prompt').textContent = prompts[tab][promptIndex]; };
    $('note-form').onsubmit = event => {
      event.preventDefault();
      const text = $('note-text').value.trim();
      if (!text) { $('note-text').focus(); return; }
      if (lists[tab].length >= 200) { notify('Limite de 200 bilhetes nesta caixa. Baixem uma cópia antes de excluir alguns.'); return; }
      lists[tab].unshift({author:$('note-author').value,text,date:new Date().toISOString()});
      saveNotes();
      drafts[tab] = '';
      $('note-text').value = '';
      renderNotes();
      notify(persisted ? (tab === 'past' ? 'Memória guardada ♡' : 'Sonho guardado ♡') : 'Bilhete guardado nesta sessão. Baixe uma cópia.');
    };
    $('notes-export').onclick = () => {
      const body = ['NOSSA VIRADA — Filipe & Thati','2026 / 2027','',
        'CAIXA DE MEMÓRIAS', ...lists.past.slice().reverse().map(n => n.author + ':\n' + n.text + '\n'),
        '', 'MURAL DE SONHOS', ...lists.future.slice().reverse().map(n => n.author + ':\n' + n.text + '\n')].join('\n');
      const url = URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));
      const a = document.createElement('a'); a.href=url; a.download='Nossa-Virada-Memorias-e-Sonhos.txt'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    };
    function refreshNotesFromStorage() {
      try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved) for (const kind of ['past','future']) {
          if (Array.isArray(saved[kind])) lists[kind] = saved[kind].filter(n => n && typeof n.text === 'string' && typeof n.author === 'string').slice(0,200);
        }
        renderNotes();
      } catch {}
    }
    window.addEventListener('pageshow', e => { if (e.persisted) refreshNotesFromStorage(); });
    window.addEventListener('storage', e => { if (e.key === key) refreshNotesFromStorage(); });
    window.addEventListener('mural-notes-changed', refreshNotesFromStorage);
    renderNotes();
  }

  // Midnight follows the time at João Pessoa, not the computer's local time zone.
  const target = Date.parse('2027-01-01T00:00:00-03:00');
  const board = document.querySelector('.midnight-board');
  const dialog = $('celebration');
  let demoTarget = null;
  let realFired = Date.now() >= target;
  let frame = 0, confettiStarted = 0;
  const canvas = $('confetti');
  const ctx = canvas.getContext('2d');
  let particles = [];
  const palette = ['#c46e96','#efb7cf','#cab1e4','#e2ab97','#d5b36d'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function confetti() {
    cancelAnimationFrame(frame);
    const rect=canvas.getBoundingClientRect();
    canvas.width= Math.max(1,rect.width); canvas.height = Math.max(1,rect.height);
    particles=Array.from({length:reduce.matches ? 45 : 125},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,w:2+Math.random()*6,h:4+Math.random()*9,a:Math.random()*Math.PI,s:.4+Math.random()*2.5,c:palette[Math.floor(Math.random()*palette.length)]}));
    confettiStarted = performance.now();
    function draw(now) {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for (const p of particles) {
        if (!reduce.matches) { p.y += p.s; p.x += Math.sin(p.a)*.5; p.a += .02; if (p.y>canvas.height+12) p.y=-12; }
        ctx.save(); ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.globalAlpha=.7;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore();
      }
      if (!reduce.matches && dialog.open && now-confettiStarted<14000) frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }
  async function celebrate(isDemo) {
    $('celebration-label').textContent = isDemo ? 'Prévia · Feliz Ano Novo' : 'Feliz Ano Novo';
    $('midnight-demo-label').hidden = true;
    $('midnight-test').textContent = 'Testar últimos 10 segundos';
    if (!dialog.open) dialog.showModal();
    confetti();
  }
  $('celebration-close').onclick = () => dialog.close();
  dialog.addEventListener('close',()=>{cancelAnimationFrame(frame); tick();});
  function tick() {
    const now=Date.now();
    const remaining=Math.max(0,Math.ceil(((demoTarget ?? target)-now)/1000));
    const values=[Math.floor(remaining/86400), Math.floor(remaining/3600)%24, Math.floor(remaining/60)%60,remaining%60];
    ['count-days','count-hours','count-mins','count-secs'].forEach((id,i)=>$(id).textContent=String(values[i]).padStart(2,'0'));
    if (!realFired && now >= target) { realFired=true; demoTarget=null; celebrate(false); return; }
    if (demoTarget !== null && now >= demoTarget) {
      demoTarget=null; celebrate(true); return;
    }
    $('midnight-copy').textContent = now>=target ? 'O novo capítulo começou. Feliz 2027!' : 'A cada segundo, mais perto de um novo capítulo juntos.';
    if (demoTarget === null) $('midnight-demo-label').hidden=true;
  }
  $('midnight-test').onclick = () => {
    if(demoTarget !== null) {
      demoTarget=null; $('midnight-demo-label').hidden=true; $('midnight-test').textContent='Testar últimos 10 segundos'; tick(); return;
    }
    demoTarget=Date.now()+10000;
    $('midnight-demo-label').hidden=false;
    $('midnight-test').textContent='Cancelar prévia';
    tick();
  };
  $('midnight-fullscreen').onclick = async () => {
    if (document.fullscreenElement === board) { await document.exitFullscreen(); return; }
    if (board.classList.contains('is-immersive')) { board.classList.remove('is-immersive'); $('midnight-fullscreen').textContent='Tela cheia da virada'; return; }
    if(document.fullscreenElement) { try { await document.exitFullscreen(); } catch {} }
    try { await board.requestFullscreen(); }
    catch { board.classList.add('is-immersive'); $('midnight-fullscreen').textContent='Sair da tela cheia'; }
  };
  document.addEventListener('fullscreenchange',()=>{ $('midnight-fullscreen').textContent=document.fullscreenElement===board ? 'Sair da tela cheia' : 'Tela cheia da virada'; });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && board.classList.contains('is-immersive')) { board.classList.remove('is-immersive'); $('midnight-fullscreen').textContent='Tela cheia da virada'; } });
  setInterval(tick,250); tick();
})();
