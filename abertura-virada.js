(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const itens = JSON.parse(el('capa-fotos').textContent);
  const capa = el('capa');
  const quadro = el('capa-quadro');
  const busca = el('capa-busca');
  const contador = el('capa-contador');
  const pausa = el('capa-pausa');
  const tempo = el('capa-tempo');
  const ampliar = el('capa-ampliar');
  const som = el('capa-som');
  const aviso = el('capa-aviso');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  const video = midia => midia instanceof HTMLVideoElement;
  const caminhoVideo = src => /\.mp4$/i.test(src);
  const rotulo = (botao, texto) => {
    botao.title = texto;
    botao.setAttribute('aria-label', texto);
  };
  let atual = quadro.querySelector('img');
  let indice = 0;
  let destino = 0;
  let pendente = null;
  let pausada = reduzir.matches;
  let visivel = false;
  let ampliada = false;
  let timer, arraste, focoAnterior, toque;
  let falhas = 0;
  busca.max = itens.length;

  function atualizarPausa() {
    pausa.setAttribute('aria-pressed', String(pausada));
    rotulo(pausa, pausada ? 'Continuar apresentação' : 'Pausar apresentação');
  }

  function posicionar(i) {
    busca.value = i + 1;
    busca.style.setProperty('--p', i * 100 / Math.max(itens.length - 1, 1) + '%');
    const titulo = (i + 1) + ' de ' + itens.length;
    busca.setAttribute('aria-valuetext', titulo);
    contador.firstChild.nodeValue = String(i + 1).padStart(2, '0') + ' ';
    contador.lastElementChild.textContent = '/ ' + itens.length;
  }

  function definirSom(ouvir) {
    if (video(atual)) atual.muted = !ouvir;
    som.setAttribute('aria-pressed', String(ouvir));
    rotulo(som, ouvir ? 'Silenciar vídeo' : 'Ouvir vídeo');
  }

  function tocando() {
    return !pausada && !document.hidden && (visivel || ampliada);
  }

  function sincronizar() {
    clearTimeout(timer);
    atualizarPausa();
    if (pendente || !tocando()) {
      if (video(atual)) atual.pause();
      return;
    }
    if (video(atual)) {
      if (atual.ended) { mover(1); return; }
      const alvo = atual;
      alvo.play().catch(erro => {
        if (alvo !== atual || pendente || erro.name === 'AbortError') return;
        if (erro.name === 'NotAllowedError') {
          pausada = true;
          atualizarPausa();
          aviso.textContent = 'Toque em continuar para reproduzir o vídeo.';
        } else falha(alvo);
      });
    } else {
      timer = setTimeout(() => mover(1), Number(tempo.value) * 1000);
    }
  }

  function descartar(midia) {
    midia.onload = midia.onloadeddata = midia.onended = midia.onerror = null;
    midia.remove();
    if (video(midia)) {
      midia.pause();
      midia.removeAttribute('src');
      midia.load();
    }
  }

  function cancelar() {
    clearTimeout(timer);
    clearTimeout(arraste);
    if (pendente) {
      clearTimeout(pendente.limite);
      if (pendente.midia !== atual) descartar(pendente.midia);
      pendente = null;
    }
    quadro.removeAttribute('aria-busy');
  }

  function falha(midia) {
    if (midia !== pendente?.midia && (midia !== atual || pendente)) return;
    midia.onerror = null;
    cancelar();
    falhas++;
    if (video(atual)) definirSom(false);
    aviso.textContent = 'Não foi possível abrir esta lembrança.';
    if (falhas >= 3) {
      pausada = true;
      atualizarPausa();
    }
    if (tocando()) timer = setTimeout(() => mover(1), 1100);
    else posicionar(indice);
  }

  function exibir(midia, i) {
    if (pendente?.midia !== midia) return;
    clearTimeout(pendente.limite);
    pendente = null;
    falhas = 0;
    aviso.textContent = '';
    quadro.removeAttribute('aria-busy');
    const anterior = atual;
    if (anterior !== midia) {
      if (video(anterior)) {
        anterior.pause();
        definirSom(false);
      }
      anterior.onended = anterior.onerror = null;
      anterior.setAttribute('aria-hidden', 'true');
      if (midia.parentNode !== quadro) quadro.append(midia);
      // O arquivo novo já foi decodificado. Não se apaga a foto durante a espera.
      void midia.offsetWidth;
      anterior.classList.remove('atual');
      midia.classList.add('atual');
      if (reduzir.matches) descartar(anterior);
      else setTimeout(() => descartar(anterior), 560);
    }
    atual = midia;
    indice = destino = i;
    posicionar(i);
    el('capa-descricao').textContent = (video(atual) ? 'Vídeo ' : 'Foto ') +
      (i + 1) + ' de ' + itens.length + (itens[i].alt ? '. ' + itens[i].alt : '');
    if (document.activeElement === som && !video(atual)) pausa.focus({preventScroll:true});
    if (document.activeElement === tempo && video(atual)) pausa.focus({preventScroll:true});
    som.hidden = !video(atual);
    el('capa-ritmo').hidden = video(atual);
    if (video(atual)) {
      midia.onended = () => {
        if (atual !== midia || pendente) return;
        definirSom(false);
        if (tocando()) mover(1);
      };
    }
    sincronizar();
    const seguinte = itens[(i + 1) % itens.length];
    if (!caminhoVideo(seguinte.src) && !navigator.connection?.saveData) {
      const previa = new Image();
      previa.fetchPriority = 'low';
      previa.src = seguinte.src;
    }
  }

  function irPara(numero, inicio = false) {
    cancelar();
    const i = (numero + itens.length) % itens.length;
    destino = i;
    if (!inicio && i === indice && !atual.error && (video(atual) || atual.naturalWidth)) {
      posicionar(i);
      sincronizar();
      return;
    }
    const item = itens[i];
    const filme = caminhoVideo(item.src);
    const midia = inicio ? atual : document.createElement(filme ? 'video' : 'img');
    quadro.setAttribute('aria-busy', 'true');
    pendente = {midia, limite:setTimeout(() => falha(midia), 22000)};
    if (video(atual)) atual.pause();
    midia.onerror = () => falha(midia);
    if (filme) {
      midia.playsInline = true;
      midia.muted = midia.defaultMuted = true;
      midia.preload = 'auto';
      midia.setAttribute('aria-label', item.alt);
      midia.onloadeddata = () => {
        midia.onloadeddata = null;
        exibir(midia, i);
      };
      quadro.append(midia);
      midia.src = item.src;
    } else {
      midia.draggable = false;
      midia.alt = item.alt || 'Lembrança de Filipe e Thati';
      midia.decoding = 'async';
      const pronta = async () => {
        midia.onload = null;
        try { await midia.decode(); } catch {}
        if (pendente?.midia !== midia) return;
        if (midia.naturalWidth) exibir(midia, i);
        else falha(midia);
      };
      midia.onload = pronta;
      if (!inicio) midia.src = item.src;
      if (midia.complete) pronta();
    }
  }
  function mover(passo) { irPara(destino + passo); }
  function alternar() {
    pausada = !pausada;
    aviso.textContent = '';
    if (!pausada && falhas) { falhas = 0; irPara(destino); }
    else sincronizar();
  }
  pausa.onclick = alternar;
  el('capa-proxima').onclick = () => mover(1);
  el('capa-anterior').onclick = () => mover(-1);
  tempo.onchange = sincronizar;
  busca.oninput = () => {
    cancelar();
    posicionar(Number(busca.value) - 1);
    if (video(atual)) atual.pause();
    arraste = setTimeout(() => irPara(Number(busca.value) - 1), 100);
  };
  busca.onchange = () => {
    clearTimeout(arraste);
    if (!pendente || destino !== Number(busca.value) - 1) irPara(Number(busca.value) - 1);
  };
  som.onclick = () => {
    if (video(atual)) definirSom(atual.muted);
  };
  el('replay').addEventListener('click', () => {
    pausada = reduzir.matches;
    irPara(0);
  });
  reduzir.addEventListener('change', () => {
    if (reduzir.matches) { pausada = true; sincronizar(); }
  });
  document.addEventListener('visibilitychange', sincronizar);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entrada]) => {
      const vendo = entrada.intersectionRatio >= .25;
      if (vendo === visivel) return;
      visivel = vendo;
      sincronizar();
    }, {threshold:[0,.25]}).observe(capa);
  } else visivel = true;

  // Também funciona quando o navegador da TV não oferece tela cheia nativa.
  function ampliarTela(ativa) {
    ampliada = ativa;
    capa.classList.toggle('ampla', ativa);
    document.body.classList.toggle('capa-aberta', ativa);
    ampliar.setAttribute('aria-pressed', String(ativa));
    const texto = ativa ? 'Sair da apresentação ampliada' : 'Ampliar apresentação';
    rotulo(quadro, texto);
    rotulo(ampliar, texto);
    if (ativa) {
      focoAnterior = document.activeElement;
      ampliar.focus({preventScroll:true});
    } else if (focoAnterior) focoAnterior.focus({preventScroll:true});
    sincronizar();
  }
  function alternarTela() {
    if (ampliada) {
      if (document.fullscreenElement === capa) document.exitFullscreen().catch(() => {});
      ampliarTela(false);
    } else {
      ampliarTela(true);
      if (!document.fullscreenElement && document.fullscreenEnabled && capa.requestFullscreen) {
        capa.requestFullscreen().catch(() => {});
      }
    }
  }
  ampliar.onclick = quadro.onclick = alternarTela;
  document.addEventListener('fullscreenchange', () => {
    if (ampliada && document.fullscreenElement !== capa) ampliarTela(false);
  });
  quadro.addEventListener('touchstart', e => {
    toque = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  quadro.addEventListener('touchend', e => {
    if (!toque || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - toque.clientX;
    const dy = e.changedTouches[0].clientY - toque.clientY;
    toque = null;
    if (Math.abs(dx) < 44 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    if (e.cancelable) e.preventDefault();
    mover(dx < 0 ? 1 : -1);
  }, {passive:false});
  quadro.addEventListener('touchcancel', () => { toque = null; });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    if (ampliada && e.key === 'Escape') { e.preventDefault(); alternarTela(); return; }
    if (ampliada && e.key === 'Tab') {
      if (e.shiftKey && e.target === quadro) { e.preventDefault(); ampliar.focus(); }
      if (!e.shiftKey && e.target === ampliar) { e.preventDefault(); quadro.focus(); }
      return;
    }
    if (!(ampliada || visivel) || document.querySelector('dialog[open],.menu-open')) return;
    if (e.target !== document.body && !capa.contains(e.target)) return;
    if (e.target === busca || e.target === tempo) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      mover(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.code === 'Space' && (e.target === document.body || e.target === quadro)) {
      e.preventDefault();
      if (!e.repeat) alternar();
    }
  });
  atualizarPausa();
  irPara(0, true);
})();

// Somente os botões mudam de lugar. O elemento de áudio permanece no documento.
(() => {
  const el = id => document.getElementById(id);
  const controles = el('trilha');
  const cinema = el('foto-cinema');
  const pergunta = el('modal-question');
  const festa = el('celebration');
  const capa = el('capa');
  const virada = document.querySelector('.midnight-board');

  function posicionar() {
    let antes = el('tv-mode');
    if (festa.open) antes = el('celebration-label');
    else if (pergunta.open) antes = el('modal-accent');
    else if (cinema.open) antes = el('foto-tela');
    else if (capa.classList.contains('ampla')) antes = el('capa-busca');
    else if (document.fullscreenElement === virada || virada.classList.contains('is-immersive')) {
      antes = virada.querySelector('.eyebrow');
    }
    if (controles.nextElementSibling !== antes) antes.before(controles);
  }
  const observer = new MutationObserver(posicionar);
  for (const dialogo of [cinema, pergunta, festa]) observer.observe(dialogo, {attributeFilter:['open']});
  for (const painel of [capa, virada]) observer.observe(painel, {attributeFilter:['class']});
  document.addEventListener('fullscreenchange', posicionar);
  controles.addEventListener('keydown', e => {
    // Espaço e as setas não devem avançar a apresentação ao controlar a música.
    if (e.code === 'Space' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.stopPropagation();
  });
  posicionar();
})();

(() => {
  const audio = document.getElementById('trilha-audio');
  const button = document.getElementById('trilha-tocar');
  const next = document.getElementById('trilha-proxima');
  const label = document.getElementById('trilha-nome');
  const status = document.getElementById('trilha-estado');
  const tracks = [
    { src: audio.getAttribute('src'), title: 'Home', name: 'Home (Acoustic)' },
    { src: './media/trilha/skott-overcome.mp3', title: 'Overcome', name: 'Skott — Overcome (Slowed N Reverb, 432 Hz)' }
  ];
  let index = 0;
  let autoplayPending = true;
  // O som dos vídeos tem prioridade, sem interromper a faixa nem desfazer uma pausa manual.
  let volumeNormal = null;
  function ajustarVolume() {
    const videos = document.querySelectorAll('#capa-quadro video, #foto-quadro video');
    const ouvindo = Array.from(videos).some(v => !v.paused && !v.ended && !v.muted && v.volume > 0);
    if (ouvindo && volumeNormal === null) {
      volumeNormal = audio.volume;
      audio.volume = volumeNormal * 0.18;
    } else if (!ouvindo && volumeNormal !== null) {
      audio.volume = volumeNormal;
      volumeNormal = null;
    }
  }
  document.addEventListener('play', event => {
    if (!(event.target instanceof HTMLVideoElement)) return;
    for (const tipo of ['volumechange','pause','ended','emptied','error']) {
      event.target.addEventListener(tipo, ajustarVolume);
    }
    ajustarVolume();
  }, true);
  document.addEventListener('close', ajustarVolume, true);
  function update() {
    const action = audio.paused ? 'Tocar música' : 'Pausar música';
    if (label.textContent !== tracks[index].title) label.textContent = tracks[index].title;
    label.title = tracks[index].name;
    button.setAttribute('aria-label', action);
    button.setAttribute('data-tocando', String(!audio.paused));
    button.title = action + ' · ' + tracks[index].name;
    next.title = 'Próxima música · ' + tracks[(index + 1) % tracks.length].name;
    next.setAttribute('aria-label', next.title);
  }
  function stopRetry() {
    autoplayPending = false;
    document.removeEventListener('click', retryOnGesture, true);
    document.removeEventListener('keydown', retryOnGesture, true);
    document.removeEventListener('visibilitychange', tryWhenVisible);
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
  function advance() {
    stopRetry();
    index = (index + 1) % tracks.length;
    audio.autoplay = false;
    audio.src = tracks[index].src;
    update();
    play();
  }
  function retryOnGesture(event) {
    if (!autoplayPending || !event.isTrusted || button.contains(event.target) || next.contains(event.target)) return;
    if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
    if (audio.paused) play();
    else stopRetry();
  }
  function tryWhenVisible() {
    if (!document.hidden && autoplayPending && audio.paused) play();
  }
  button.onclick = () => {
    stopRetry();
    if (audio.error) audio.load();
    if (audio.paused) play();
    else audio.pause();
  };
  next.onclick = advance;
  audio.addEventListener('ended', advance);
  audio.addEventListener('play', update);
  audio.addEventListener('playing', () => { update(); stopRetry(); });
  audio.addEventListener('pause', update);
  audio.addEventListener('error', () => {
    update(); stopRetry();
    status.textContent = 'Não foi possível carregar a música.';
  });
  document.addEventListener('click', retryOnGesture, true);
  document.addEventListener('keydown', retryOnGesture, true);
  document.addEventListener('visibilitychange', tryWhenVisible);
  update();
  tryWhenVisible();
})();
