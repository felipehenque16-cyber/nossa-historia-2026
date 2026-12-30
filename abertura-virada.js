(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var itens = JSON.parse(el('capa-fotos').textContent);
  var capa = el('capa');
  var quadro = el('capa-quadro');
  var busca = el('capa-busca');
  var contador = el('capa-contador');
  var pausa = el('capa-pausa');
  var tempo = el('capa-tempo');
  var ampliar = el('capa-ampliar');
  var som = el('capa-som');
  var aviso = el('capa-aviso');
  var reduzir = ViradaTV.media('(prefers-reduced-motion: reduce)');
  function video(midia) { return midia && midia.nodeName === 'VIDEO'; }
  function caminhoVideo(src) { return /\.mp4$/i.test(src); }
  var rotulo = function (botao, texto) {
    botao.title = texto;
    botao.setAttribute('aria-label', texto);
  };
  var atual = quadro.querySelector('img');
  var indice = 0;
  var destino = 0;
  var pendente = null;
  var pausada = reduzir.matches;
  var visivel = false;
  var ampliada = false;
  var timer, arraste, focoAnterior, toque;
  var falhas = 0;
  busca.max = itens.length;

  function atualizarPausa() {
    pausa.setAttribute('aria-pressed', String(pausada));
    rotulo(pausa, pausada ? 'Continuar apresentação' : 'Pausar apresentação');
  }

  function posicionar(i) {
    busca.value = i + 1;
    busca.style.setProperty('--p', i * 100 / Math.max(itens.length - 1, 1) + '%');
    var titulo = (i + 1) + ' de ' + itens.length;
    busca.setAttribute('aria-valuetext', titulo);
    contador.firstChild.nodeValue = (i < 9 ? '0' : '') + (i + 1) + ' ';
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

  var vigilancia;
  function vigiar(alvo) {
    clearTimeout(vigilancia);
    if (!tocando() || pendente || alvo !== atual) return;
    var tempoInicial = alvo.currentTime;
    vigilancia = setTimeout(function () {
      if (atual !== alvo || pendente || !tocando() || alvo.ended) return;
      if (alvo.paused) pedirGesto();
      else if (alvo.currentTime === tempoInicial) falha(alvo);
      else vigiar(alvo);
    }, 9000);
  }
  function pedirGesto() {
    pausada = true;
    atualizarPausa();
    aviso.textContent = 'Selecione ▶ para iniciar o vídeo.';
    pausa.focus();
  }
  function sincronizar() {
    clearTimeout(timer);
    clearTimeout(vigilancia);
    atualizarPausa();
    if (pendente || !tocando()) {
      if (video(atual)) atual.pause();
      return;
    }
    if (video(atual)) {
      if (atual.ended) { mover(1); return; }
      var alvo = atual;
      vigiar(alvo);
      ViradaTV.tentar(function () { return alvo.play(); }, function (erro) {
        if (alvo !== atual || pendente || (erro && erro.name === 'AbortError')) return;
        if (erro && erro.name === 'NotAllowedError') {
          pedirGesto();
        } else falha(alvo);
      });
    } else {
      timer = setTimeout(function () { mover(1); }, Number(tempo.value) * 1000);
    }
  }

  function descartar(midia) {
    midia.onload = midia.onloadeddata = midia.onended = midia.onerror = null;
    if (midia.parentNode) midia.parentNode.removeChild(midia);
    if (video(midia)) {
      midia.pause();
      midia.removeAttribute('src');
      midia.load();
    }
  }

  function cancelar() {
    clearTimeout(timer);
    clearTimeout(vigilancia);
    clearTimeout(arraste);
    if (pendente) {
      clearTimeout(pendente.limite);
      if (pendente.midia !== atual) descartar(pendente.midia);
      pendente = null;
    }
    quadro.removeAttribute('aria-busy');
  }

  function falha(midia) {
    if (midia !== (pendente && pendente.midia) && (midia !== atual || pendente)) return;
    midia.onerror = null;
    // Uma única segunda tentativa. Nunca trocar a fonte por bloqueio de autoplay.
    if (video(midia) && !midia.segunda) {
      irPara(destino, false, true);
      return;
    }
    cancelar();
    falhas++;
    if (video(atual)) definirSom(false);
    aviso.textContent = 'Não foi possível abrir esta lembrança.';
    if (falhas >= 3) {
      pausada = true;
      atualizarPausa();
    }
    if (tocando()) timer = setTimeout(function () { mover(1); }, 1100);
    else posicionar(indice);
  }

  function exibir(midia, i) {
    if ((pendente && pendente.midia) !== midia) return;
    clearTimeout(pendente.limite);
    pendente = null;
    falhas = 0;
    aviso.textContent = '';
    quadro.removeAttribute('aria-busy');
    var anterior = atual;
    if (anterior !== midia) {
      if (video(anterior)) {
        anterior.pause();
        definirSom(false);
      }
      anterior.onended = anterior.onerror = null;
      anterior.setAttribute('aria-hidden', 'true');
      if (midia.parentNode !== quadro) quadro.appendChild(midia);
      // O arquivo novo já foi decodificado. Não se apaga a foto durante a espera.
      void midia.offsetWidth;
      anterior.classList.remove('atual');
      midia.classList.add('atual');
      if (reduzir.matches) descartar(anterior);
      else setTimeout(function () { descartar(anterior); }, 560);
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
      midia.onended = function () {
        if (atual !== midia || pendente) return;
        definirSom(false);
        if (tocando()) mover(1);
      };
    }
    sincronizar();
    var seguinte = itens[(i + 1) % itens.length];
    if (!caminhoVideo(seguinte.src) && !(navigator.connection && navigator.connection.saveData)) {
      var previa = new Image();
      previa.fetchPriority = 'low';
      previa.src = seguinte.src;
    }
  }

  function irPara(numero, inicio, segunda) {
    cancelar();
    var i = (numero + itens.length) % itens.length;
    destino = i;
    if (!inicio && !segunda && i === indice && !atual.error && (video(atual) || atual.naturalWidth)) {
      posicionar(i);
      sincronizar();
      return;
    }
    var item = itens[i];
    var filme = caminhoVideo(item.src);
    var midia = inicio ? atual : document.createElement(filme ? 'video' : 'img');
    quadro.setAttribute('aria-busy', 'true');
    pendente = {midia:midia, limite:setTimeout(function () { falha(midia); }, filme ? 10000 : 22000)};
    if (video(atual)) atual.pause();
    midia.onerror = function () { falha(midia); };
    if (filme) {
      ViradaTV.configurarVideo(midia);
      midia.segunda = !!segunda;
      midia.setAttribute('muted', '');
      midia.muted = midia.defaultMuted = true;
      if (segunda) aviso.textContent = 'Tentando outra versão do vídeo…';
      midia.setAttribute('aria-label', item.alt);
      midia.onloadeddata = function () {
        midia.onloadeddata = null;
        exibir(midia, i);
      };
      quadro.appendChild(midia);
      midia.src = ViradaTV.fonte(item.src, segunda);
    } else {
      midia.draggable = false;
      midia.alt = item.alt || 'Lembrança de Filipe e Thati';
      midia.decoding = 'async';
      var pronta = function () {
        midia.onload = null;
        function prontaParaExibir() {
          if (!pendente || pendente.midia !== midia) return;
          if (midia.naturalWidth) exibir(midia, i);
          else falha(midia);
        }
        try {
          var decodificacao = midia.decode && midia.decode();
          if (decodificacao && decodificacao.then) {
            decodificacao.then(prontaParaExibir, prontaParaExibir);
            return;
          }
        } catch (erro) {}
        prontaParaExibir();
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
  el('capa-proxima').onclick = function () { mover(1); };
  el('capa-anterior').onclick = function () { mover(-1); };
  tempo.onchange = sincronizar;
  busca.oninput = function () {
    cancelar();
    posicionar(Number(busca.value) - 1);
    if (video(atual)) atual.pause();
    arraste = setTimeout(function () { irPara(Number(busca.value) - 1); }, 100);
  };
  busca.onchange = function () {
    clearTimeout(arraste);
    if (!pendente || destino !== Number(busca.value) - 1) irPara(Number(busca.value) - 1);
  };
  som.onclick = function () {
    if (!video(atual)) return;
    definirSom(atual.muted);
    if (!atual.muted && atual.paused) {
      pausada = false;
      aviso.textContent = '';
      sincronizar();
    }
  };
  el('replay').addEventListener('click', function () {
    pausada = reduzir.matches;
    irPara(0);
  });
  ViradaTV.observar(reduzir, function () {
    if (reduzir.matches) { pausada = true; sincronizar(); }
  });
  document.addEventListener('visibilitychange', sincronizar);
  function visibilidade(vendo) {
    if (vendo === visivel) return;
    visivel = vendo;
    sincronizar();
  }
  if (typeof window.IntersectionObserver === 'function') {
    new IntersectionObserver(function (entradas) {
      visibilidade(entradas[0].intersectionRatio >= .25);
    }, {threshold:[0,.25]}).observe(capa);
  } else {
    var conferir = function () {
      var r = capa.getBoundingClientRect();
      visibilidade(Math.min(r.bottom, window.innerHeight) - Math.max(0, r.top) >= r.height / 4);
    };
    window.addEventListener('scroll', conferir);
    window.addEventListener('resize', conferir);
    conferir();
  }

  // Também funciona quando o navegador da TV não oferece tela cheia nativa.
  function ampliarTela(ativa) {
    ampliada = ativa;
    capa.classList.toggle('ampla', ativa);
    document.body.classList.toggle('capa-aberta', ativa);
    ampliar.setAttribute('aria-pressed', String(ativa));
    var texto = ativa ? 'Sair da apresentação ampliada' : 'Ampliar apresentação';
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
      if (ViradaTV.tela() === capa) ViradaTV.sair();
      ampliarTela(false);
    } else {
      ampliarTela(true);
      if (!ViradaTV.tela()) ViradaTV.pedir(capa, function () {});
    }
  }
  ampliar.onclick = quadro.onclick = alternarTela;
  ViradaTV.mudou(function () {
    if (ampliada && ViradaTV.tela() !== capa) ampliarTela(false);
  });
  quadro.addEventListener('touchstart', function (e) {
    toque = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  quadro.addEventListener('touchend', function (e) {
    if (!toque || e.touches.length) return;
    var dx = e.changedTouches[0].clientX - toque.clientX;
    var dy = e.changedTouches[0].clientY - toque.clientY;
    toque = null;
    if (Math.abs(dx) < 44 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    if (e.cancelable) e.preventDefault();
    mover(dx < 0 ? 1 : -1);
  }, {passive:false});
  quadro.addEventListener('touchcancel', function () { toque = null; });
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
    var tecla = ViradaTV.tecla(e);
    if (document.querySelector('dialog[open],.menu-open')) return;
    if (ampliada && (tecla === 'ArrowDown' || tecla === 'ArrowUp')) {
      var botoes = capa.querySelectorAll('button:not([hidden])');
      var pos = Array.prototype.indexOf.call(botoes, document.activeElement);
      e.preventDefault();
      botoes[(pos + (tecla === 'ArrowDown' ? 1 : -1) + botoes.length) % botoes.length].focus();
      return;
    }
    if (ampliada && tecla === 'Escape') { e.preventDefault(); alternarTela(); return; }
    if (ampliada && tecla === 'Tab') {
      if (e.shiftKey && e.target === quadro) { e.preventDefault(); ampliar.focus(); }
      if (!e.shiftKey && e.target === ampliar) { e.preventDefault(); quadro.focus(); }
      return;
    }
    if (!(ampliada || visivel)) return;
    if (e.target !== document.body && !capa.contains(e.target)) return;
    if (e.target === busca || e.target === tempo) return;
    if (tecla === 'MediaPlay' || tecla === 'MediaPause') {
      e.preventDefault();
      if (pausada === (tecla === 'MediaPlay')) alternar();
    } else if (tecla === 'ArrowRight' || tecla === 'ArrowLeft') {
      e.preventDefault();
      mover(tecla === 'ArrowRight' ? 1 : -1);
    } else if (tecla === 'MediaPlayPause' || (tecla === ' ' && (e.target === document.body || e.target === quadro))) {
      e.preventDefault();
      if (!e.repeat) alternar();
    }
  });
  atualizarPausa();
  irPara(0, true);
})();

// Somente os botões mudam de lugar. O elemento de áudio permanece no documento.
(function () {
  function el(id) { return document.getElementById(id); }
  var controles = el('trilha');
  var cinema = el('foto-cinema');
  var pergunta = el('modal-question');
  var festa = el('celebration');
  var capa = el('capa');
  var virada = document.querySelector('.midnight-board');

  function posicionar() {
    var antes = el('tv-mode');
    if (festa.open) antes = el('celebration-label');
    else if (pergunta.open) antes = el('modal-accent');
    else if (cinema && cinema.open) antes = el('foto-tela');
    else if (capa.classList.contains('ampla')) antes = el('capa-busca');
    else if (ViradaTV.tela() === virada || virada.classList.contains('is-immersive')) {
      antes = virada.querySelector('.eyebrow');
    }
    if (antes && controles.nextElementSibling !== antes) antes.parentNode.insertBefore(controles, antes);
  }
  if (typeof window.MutationObserver === 'function') {
    var observer = new MutationObserver(posicionar);
    [cinema, pergunta, festa].forEach(function (dialogo) {
      if (dialogo) observer.observe(dialogo, {attributeFilter:['open']});
    });
    [capa, virada].forEach(function (painel) {
      observer.observe(painel, {attributeFilter:['class']});
    });
  } else {
    setInterval(posicionar, 350);
  }
  ViradaTV.mudou(posicionar);
  controles.addEventListener('keydown', function (e) {
    // Espaço e as setas não devem avançar a apresentação ao controlar a música.
    var tecla = ViradaTV.tecla(e);
    if (tecla === ' ' || tecla === 'ArrowLeft' || tecla === 'ArrowRight') e.stopPropagation();
  });
  posicionar();
})();

(function () {
  var audio = document.getElementById('trilha-audio');
  var button = document.getElementById('trilha-tocar');
  var next = document.getElementById('trilha-proxima');
  var label = document.getElementById('trilha-nome');
  var status = document.getElementById('trilha-estado');
  var tracks = [
    { src: audio.getAttribute('src'), title: 'Home', name: 'Home (Acoustic)' },
    { src: './media/trilha/skott-overcome.mp3', title: 'Overcome', name: 'Skott — Overcome (Slowed N Reverb, 432 Hz)' }
  ];
  var index = 0;
  var autoplayPending = true;
  // O som dos vídeos tem prioridade, sem interromper a faixa nem desfazer uma pausa manual.
  var volumeNormal = null;
  function ajustarVolume() {
    var videos = document.querySelectorAll('#capa-quadro video, #foto-quadro video');
    var ouvindo = Array.prototype.some.call(videos, function (v) {
      return !v.paused && !v.ended && !v.muted && v.volume > 0;
    });
    if (ouvindo && volumeNormal === null) {
      volumeNormal = audio.volume;
      try { audio.volume = volumeNormal * 0.18; } catch (erro) {}
    } else if (!ouvindo && volumeNormal !== null) {
      try { audio.volume = volumeNormal; } catch (erro) {}
      volumeNormal = null;
    }
  }
  document.addEventListener('play', function (event) {
    if (event.target.nodeName !== 'VIDEO') return;
    if (!event.target.trilhaLigada) {
      event.target.trilhaLigada = true;
      ['volumechange','pause','ended','emptied','error'].forEach(function (tipo) {
        event.target.addEventListener(tipo, ajustarVolume);
      });
    }
    ajustarVolume();
  }, true);
  document.addEventListener('close', ajustarVolume, true);
  function update() {
    var action = audio.paused ? 'Tocar música' : 'Pausar música';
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
  function play() {
    status.textContent = '';
    ViradaTV.tentar(function () { return audio.play(); }, function (error) {
      update();
      if (error && error.name === 'NotAllowedError') status.textContent = 'Selecione ▶ para ouvir a música.';
      else if (!error || error.name !== 'AbortError') status.textContent = 'Não foi possível tocar a música.';
    });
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
    if (event.type === 'keydown' && ViradaTV.tecla(event) !== 'Enter' && ViradaTV.tecla(event) !== ' ') return;
    if (audio.paused) play();
    else stopRetry();
  }
  function tryWhenVisible() {
    if (!document.hidden && autoplayPending && audio.paused) play();
  }
  button.onclick = function () {
    stopRetry();
    if (audio.error) audio.load();
    if (audio.paused) play();
    else audio.pause();
  };
  next.onclick = advance;
  audio.addEventListener('ended', advance);
  audio.addEventListener('play', update);
  audio.addEventListener('playing', function () { status.textContent = ''; update(); stopRetry(); });
  audio.addEventListener('pause', update);
  audio.addEventListener('error', function () {
    update(); stopRetry();
    status.textContent = 'Não foi possível carregar a música.';
  });
  document.addEventListener('click', retryOnGesture, true);
  document.addEventListener('keydown', retryOnGesture, true);
  document.addEventListener('visibilitychange', tryWhenVisible);
  update();
  tryWhenVisible();
})();
