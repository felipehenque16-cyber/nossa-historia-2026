(() => {
  'use strict';
  const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  // Mês-dia, descrição, foco vertical, paisagem e arquivo opcional da abertura.
  const lembrancas = [
    ['01-01','Filipe e Thati sorrindo no primeiro dia do ano',50,true],
    ['01-01','Um beijo de Filipe e Thati na sala',52],
    ['01-03','Filipe e Thati debaixo da coberta',34],
    ['01-05','Uma selfie com Thati descansando ao fundo',44,true],
    ['01-19','Uma colherada de doce com cobertura de chocolate',50],
    ['01-23','Um abraço dos dois em casa',40],
    ['01-23','Um pacotinho de doces com laço dourado',60],
    ['01-26','Um sorriso dos dois na cozinha',50,true],
    ['01-30','Televisão e um pacote de salgadinhos',50,true],
    ['01-31','Thati colorindo um desenho em frente à TV',40,true],
    ['02-05','Os dois com os gatos e um bolo na mesa',50],
    ['02-05','O recheio de um bolo com cobertura amarela',50],
    ['02-09','Biscoitos e pães na cozinha',50,true],
    ['02-14','Doce no potinho com a sala ao fundo',51],
    ['03-08','Uma caixa branca com fita rosa',50],
    ['03-09','Thati em uma selfie no espelho',40],
    ['03-21','Filipe montando um móvel de madeira',43],
    ['03-31','Um doce decorado com fios de chocolate',50],
    ['04-03','Um ovo de colher com cobertura amarela',50],
    ['04-03','Ovo de colher na caixa de presente',50],
    ['05-12','Thati com um livro e um gato ao lado',35],
    ['05-12','Thati sorrindo à luz das velas',50],
    ['05-19','Um abraço dos dois sob a luz azul',45],
    ['05-21','Uma bolsa rosa de crochê',50],
    ['06-16','Gatinho laranja com colar azul estampado',48],
    ['06-16','Uma soneca na cama em frente à TV',55],
    ['06-18','Gatinho com uma das patinhas para cima',43],
    ['06-26','Gatinha tricolor na cama',53],
    ['06-29','Gatinha tricolor olhando para a câmera',36],
    ['06-30','O cochilo da gatinha na hora do jogo',57],
    ['07-03','Gatinha tricolor de roupinha azul',45],
    ['07-22','Os dois gatos lado a lado no corredor',53],
    ['07-27','Os dois gatos brincando no chão',54],
    ['07-28','Thati mostrando uma bolsa com desenho de gato',50],
    ['08-01','Thati mostrando uma estampa com gatinhos',33],
    ['08-16','Filipe com os gatos atrás do bolo',45],
    ['08-16','Filipe à mesa com o gato laranja',42],
    ['08-16','Filipe e Thati sorrindo, rosto com rosto',24],
    ['08-16','Filipe soprando as velas do bolo',35],
    ['08-16','Filipe sorrindo à mesa de aniversário',42],
    ['09-04','Um colchão na loja',50],
    ['09-08','Thati pedalando em casa',41],
    ['09-09','Detalhe da embalagem dos pés de um móvel',50],
    ['09-09','Os dois gatos na cama com colcha xadrez',52],
    ['09-19','O céu de setembro sobre as luzes da cidade',50,true],
    ['10-02','Uma selfie de Filipe de óculos',35],
    ['10-05','Filipe ao ar livre sob o céu azul',35],
    ['10-31','Filipe e Thati fazendo graça no sofá',40,true],
    ['11-23','Um retrato de Thati',30],
    ['11-24','Thati soprando as velas do bolo de aniversário',50,false,129],
    ['11-24','Thati com o bolo de aniversário nas mãos',50,false,'parabens.mp4'],
    ['12-24','Filipe e Thati sorrindo na noite de Natal',50,true,123],
    ['12-24','Filipe e Thati juntos na véspera de Natal',50,true,137]
  ].map(([data, alt, foco, paisagem, abertura], i) => {
    const [mes, dia] = data.split('-').map(Number);
    const arquivo = (i < 9 ? '0' : '') + (i + 1) + '.webp';
    const video = typeof abertura === 'string' && abertura.endsWith('.mp4');
    const src = abertura ? './media/abertura-virada/'+abertura+(video ? '' : '.webp') : './media/ano-2026/'+arquivo;
    const mini = abertura ? src.replace(/\.mp4$/, '.webp') : './media/ano-2026/mini/'+arquivo;
    return {id:i+1, mes, data:dia+' de '+meses[mes-1].toLowerCase(), alt, foco, paisagem,
      src, mini, video};
  });
  const fotos = lembrancas.filter(f => !f.video);

  function contagem(itens) {
    const videos = itens.filter(f => f.video).length;
    const imagens = itens.length - videos;
    return [imagens && imagens + (imagens === 1 ? ' foto' : ' fotos'),
      videos && videos + (videos === 1 ? ' vídeo' : ' vídeos')].filter(Boolean).join(' e ');
  }

  const $ = id => document.getElementById(id);
  const mural = $('mural');
  const album = $('album');
  const grade = $('album-grade');
  const filtros = $('album-filtros');
  const play = $('foto-play');
  const playAlbum = $('album-play');
  const historia = $('foto-historia');
  let modoHistoria = false;
  let baralho = [];
  let ultimaFoto = -1;
  let vezHistoria = 0;
  let sorteando = false;
  let animacaoHistoria;
  const duplaHistoria = ['Filipe', 'Thati'];
  const menosMovimento = ViradaTV.media('(prefers-reduced-motion: reduce)');
  const perguntas = [
    'Que detalhe daquele dia só vocês dois lembram?',
    'O que aconteceu logo antes ou depois dessa foto?',
    'Se essa foto fosse capa de um filme, qual seria o título?',
    'Qual foi a parte mais gostosa desse dia?',
    'Que som ou cheiro faz vocês voltarem pra esse momento?',
    'Que detalhe vocês só perceberam olhando a foto agora?'
  ];
  let filtradas = lembrancas;
  let lista = lembrancas;
  let posicao = 0;
  let tocando = false;
  let timer;
  let volta;
  let telaPropria = false;
  let painelTimer;
  let podeExpandir = Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  let disponivel = false;
  let proximaImagem;
  let filme = null;
  const svg = path => '<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
  const icones = {
    tocar:svg('<path d="M7 4.5v15l12-7.5Z" fill="currentColor"/>'),
    pausar:svg('<path d="M8.5 5.5v13m7-13v13" stroke-width="3.5"/>'),
    anterior:svg('<path d="m14.5 5-7 7 7 7"/>'),
    proxima:svg('<path d="m9.5 5 7 7-7 7"/>'),
    fechar:svg('<path d="m6 6 12 12M6 18 18 6"/>'),
    ampliar:svg('<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>'),
    reduzir:svg('<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>')
  };

  function cartao(foto) {
    const link = document.createElement('a');
    link.className = 'foto-papel' + (foto.paisagem ? ' foto-paisagem' : '');
    if (foto.video || foto.src === foto.mini) link.classList.add('foto-inteira');
    if (foto.video) {
      link.classList.add('foto-video');
      link.setAttribute('aria-label', 'Assistir ao vídeo de ' + foto.data + ' — ' + foto.alt);
    }
    link.href = foto.src;
    link.dataset.foto = foto.id;
    link.style.setProperty('--foco', '50% '+foto.foco+'%');
    const imagem = document.createElement('img');
    imagem.alt = foto.alt;
    imagem.loading = 'lazy';
    imagem.decoding = 'async';
    imagem.src = foto.mini;
    const data = document.createElement('span');
    data.textContent = foto.data;
    link.append(imagem, data);
    return link;
  }

  const destaques = $('fim-de-ano');
  if (destaques) {
    const ids = destaques.dataset.fotos.split(' ').map(Number);
    destaques.replaceChildren(...lembrancas.filter(f => ids.indexOf(f.id) >= 0).map(cartao));
    $('abrir-album').textContent = 'Ver ' + contagem(lembrancas);
  }

  function filtrar(mes) {
    filtradas = mes ? lembrancas.filter(f => f.mes === mes) : lembrancas;
    for (const botao of Array.from(filtros.children)) {
      botao.setAttribute('aria-pressed', String(Number(botao.value) === mes));
    }
    $('foto-contagem').textContent = contagem(filtradas);
    playAlbum.hidden = filtradas.length < 2;
    grade.replaceChildren(...filtradas.map(cartao));
  }

  if (grade) {
    for (const mes of [0,...new Set(lembrancas.map(f => f.mes))]) {
      const botao = document.createElement('button');
      const nome = mes ? meses[mes-1] : 'Todas';
      botao.type = 'button';
      botao.value = mes;
      botao.setAttribute('aria-label',nome);
      botao.title = nome;
      botao.innerHTML = '<span class="album-mes-longo">'+nome+'</span><span class="album-mes-curto">'+(mes ? nome.slice(0,3) : nome)+'</span>';
      botao.addEventListener('click', () => {
        filtrar(mes);
        mural.scrollIntoView({block:'start',behavior:'instant'});
      });
      filtros.append(botao);
    }
  }

  // Um único visualizador para a colagem e o álbum por mês.
  const cinema = document.createElement('dialog');
  cinema.id = 'foto-cinema';
  cinema.setAttribute('aria-label','Retrospectiva de 2026');
  cinema.innerHTML =
    '<div class="foto-barra"><div class="foto-data" id="foto-data"></div>'+
    '<button type="button" id="foto-tela"></button>'+
    '<button type="button" id="foto-fechar" aria-label="Fechar" title="Fechar" autofocus>'+icones.fechar+'</button></div>'+
    '<div class="foto-tela" id="foto-quadro"></div>'+
    '<div class="foto-controles"><div class="foto-contador" id="foto-contador"></div>'+
    '<div class="foto-transporte">'+
    '<button type="button" id="foto-anterior" aria-label="Lembrança anterior" title="Lembrança anterior">'+icones.anterior+'</button>'+
    '<button type="button" id="foto-tocar"></button>'+
    '<button type="button" id="foto-proxima" aria-label="Próxima lembrança" title="Próxima lembrança">'+icones.proxima+'</button></div>'+
    '<span class="foto-assinatura" aria-hidden="true">Filipe &amp; Thati</span></div>'+
    '<div id="historia-rodape" hidden><div><strong id="historia-vez">Vez de Filipe</strong><p id="historia-pergunta"></p></div><button type="button" id="historia-outra">Sortear outra</button></div>'+
    '<span class="historia-sr" id="historia-anuncio" role="status" aria-atomic="true"></span>'+
    '<div class="foto-trilha"><div id="foto-andamento"></div></div>';
  document.body.append(cinema);
  ViradaTV.dialogo(cinema);
  const quadro = $('foto-quadro');

  function configurar(botao, rotulo, desenho) {
    botao.setAttribute('aria-label',rotulo);
    botao.title = rotulo;
    botao.innerHTML = desenho;
  }
  function mostrarPainel() {
    clearTimeout(painelTimer);
    cinema.classList.remove('sem-painel');
    if (cinema.open && cinema.classList.contains('ampliado')) {
      painelTimer = setTimeout(() => cinema.classList.add('sem-painel'), 3000);
    }
  }
  function ampliar(ativa) {
    cinema.classList.toggle('ampliado',ativa && !modoHistoria);
    cinema.classList.toggle('historia-expandida',ativa && modoHistoria);
    const titulo = !ViradaTV.tela() && podeExpandir ? 'Tela cheia' : 'Ampliar';
    configurar($('foto-tela'), ativa ? 'Restaurar visualização' : titulo, ativa ? icones.reduzir : icones.ampliar);
    mostrarPainel();
  }
  $('foto-tela').onclick = () => {
    if (cinema.classList.contains('ampliado') || cinema.classList.contains('historia-expandida')) {
      if (telaPropria) ViradaTV.sair();
      telaPropria = false;
      ampliar(false);
      return;
    }
    ampliar(true);
    if (!ViradaTV.tela()) {
      telaPropria = true;
      ViradaTV.pedir(document.documentElement, () => { telaPropria = false; });
    }
  };
  ViradaTV.mudou(() => {
    if (telaPropria && !ViradaTV.tela()) {
      telaPropria = false;
      ampliar(false);
    }
  });
  for (const evento of ['pointermove','pointerdown','focusin','keydown']) {
    cinema.addEventListener(evento,mostrarPainel);
  }

  function proximaAutomatica() {
    if (!tocando || !cinema.open) return;
    if (posicao === lista.length - 1) reproduzir(false);
    else exibir(posicao + 1);
  }
  function agendar() {
    clearTimeout(timer);
    if (tocando && disponivel && cinema.open && !document.hidden) {
      if (filme && !filme.ended) return;
      timer = setTimeout(proximaAutomatica, filme ? 0 : 5000);
    }
  }
  function reproduzir(ativo) {
    tocando = ativo && lista.length > 1;
    configurar($('foto-tocar'), tocando ? 'Pausar apresentação' : 'Iniciar apresentação', tocando ? icones.pausar : icones.tocar);
    agendar();
  }
  function liberarFilme() {
    if (!filme) return;
    filme.onended = filme.onerror = null;
    filme.pause();
    filme.removeAttribute('src');
    filme.load();
    filme = null;
  }
  function tocarFilme(video) {
    ViradaTV.tentar(() => video.play(), erro => {
      if (filme !== video || erro.name === 'AbortError') return;
      // Se o navegador bloquear a reprodução, os controles nativos continuam disponíveis.
      reproduzir(false);
    });
  }
  function mostrarFilme(item) {
    const video = filme = document.createElement('video');
    ViradaTV.configurarVideo(video);
    video.controls = true;
    video.muted = tocando;
    video.poster = item.mini;
    video.setAttribute('aria-label', item.alt);
    video.onended = agendar;
    let segunda = false;
    video.onerror = () => {
      if (video !== filme) return;
      if (!segunda) {
        segunda = true;
        video.src = ViradaTV.fonte(item.src, true);
        tocarFilme(video);
        return;
      }
      liberarFilme();
      const link = document.createElement('a');
      link.href = item.src;
      link.textContent = 'Abrir o vídeo de ' + item.data + ' em outra aba';
      link.target = '_blank';
      link.rel = 'noopener';
      quadro.replaceChildren(link);
      agendar();
    };
    quadro.replaceChildren(video);
    video.src = ViradaTV.fonte(item.src);
    disponivel = true;
    tocarFilme(video);
  }
  function exibir(destino) {
    clearTimeout(timer);
    liberarFilme();
    disponivel = false;
    posicao = (destino + lista.length) % lista.length;
    const foto = lista[posicao];
    $('foto-data').textContent = foto.data+' de 2026';
    $('foto-contador').textContent = (posicao + 1)+' / '+lista.length;
    $('foto-andamento').style.width = (posicao + 1) / lista.length * 100 + '%';
    cinema.classList.toggle('com-video', foto.video);
    if (foto.video) {
      mostrarFilme(foto);
      return;
    }
    const imagem = new Image();
    imagem.alt = foto.alt;
    imagem.draggable = false;
    imagem.onload = () => {
      if (!quadro.contains(imagem)) return;
      disponivel = true;
      imagem.classList.add('pronta');
      if (!modoHistoria && posicao + 1 < lista.length && !lista[posicao + 1].video) {
        proximaImagem = new Image();
        proximaImagem.src = lista[posicao + 1].src;
      }
      agendar();
    };
    imagem.onerror = () => {
      if (!quadro.contains(imagem)) return;
      if (foto.mini !== foto.src && imagem.getAttribute('src') === foto.src) { imagem.src = foto.mini; return; }
      quadro.textContent = 'Não foi possível abrir esta foto.';
      disponivel = true;
      agendar();
    };
    quadro.replaceChildren(imagem);
    imagem.src = foto.src;
  }
  function abrir(indice, iniciar, origem, contar = false) {
    volta = origem;
    modoHistoria = contar;
    lista = contar ? fotos : album.hidden ? lembrancas : filtradas;
    cinema.classList.toggle('modo-historia', contar);
    cinema.setAttribute('aria-label', contar ? 'Uma foto, uma história' : 'Retrospectiva de 2026');
    $('historia-rodape').hidden = !contar;
    cinema.querySelector('.foto-transporte').hidden = lista.length === 1;
    cinema.showModal();
    ampliar(false);
    reproduzir(iniciar);
    if (!contar) exibir(indice);
  }
  function alternar() {
    if (filme && !filme.ended) {
      reproduzir(!tocando);
      if (tocando) tocarFilme(filme);
      else filme.pause();
      return;
    }
    if (!tocando && posicao === lista.length - 1) exibir(0);
    reproduzir(!tocando);
  }
  function avancar(salto) {
    if (lista.length < 2) return;
    exibir(posicao + salto);
  }
  function sortear() {
    if (!baralho.length) {
      baralho = fotos.map((_, i) => i);
      for (let i = baralho.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [baralho[i], baralho[j]] = [baralho[j], baralho[i]];
      }
      const fim = baralho.length - 1;
      if (fim > 0 && baralho[fim] === ultimaFoto) {
        [baralho[0], baralho[fim]] = [baralho[fim], baralho[0]];
      }
    }
    ultimaFoto = baralho.pop();
    const pergunta = perguntas[(fotos.length - baralho.length - 1) % perguntas.length];
    return {indice:ultimaFoto, pergunta};
  }
  function sortearComAnimacao() {
    if (sorteando || !cinema.open || !modoHistoria) return;
    sorteando = true;
    const botao = $('historia-outra');
    const nome = duplaHistoria[vezHistoria];
    $('historia-vez').textContent = 'Vez de ' + nome;
    $('historia-pergunta').textContent = 'Sorteando a foto…';
    $('foto-data').textContent = 'Sorteando foto';
    botao.textContent = 'Sorteando…';
    botao.setAttribute('aria-disabled', 'true');
    const revelar = () => {
      if (!cinema.open || !modoHistoria) return;
      const resultado = sortear();
      $('historia-pergunta').textContent = resultado.pergunta;
      exibir(resultado.indice);
      vezHistoria = 1 - vezHistoria;
      botao.textContent = 'Sortear para ' + duplaHistoria[vezHistoria];
      botao.removeAttribute('aria-disabled');
      sorteando = false;
      $('historia-anuncio').textContent = 'Vez de ' + nome + '. ' + fotos[resultado.indice].data + '. ' + resultado.pergunta;
    };
    if (menosMovimento.matches) { revelar(); return; }
    const previa = [];
    const inicio = Math.floor(Math.random() * fotos.length);
    for (let i = 0; i < 5; i++) {
      const mini = new Image();
      mini.alt = '';
      mini.setAttribute('aria-hidden', 'true');
      mini.className = 'historia-quadro-previa';
      mini.src = fotos[(inicio + i * 11) % fotos.length].mini;
      previa.push(mini);
    }
    const intervalo = [100, 125, 155, 195, 265];
    function passar(i) {
      if (!cinema.open || !modoHistoria) return;
      if (i === previa.length) { revelar(); return; }
      quadro.replaceChildren(previa[i]);
      animacaoHistoria = setTimeout(() => passar(i + 1), intervalo[i]);
    }
    passar(0);
  }
  if (historia) historia.onclick = () => {
    abrir(0, false, historia, true);
    sortearComAnimacao();
    if (!ViradaTV.tela() && podeExpandir) $('foto-tela').click();
  };
  $('historia-outra').onclick = sortearComAnimacao;
  play.onclick = () => abrir(0, true, play);
  playAlbum.onclick = () => abrir(0, true, playAlbum);
  mural.addEventListener('click', e => {
    const link = e.target.closest('a[data-foto]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const itens = album.hidden ? lembrancas : filtradas;
    const indice = itens.findIndex(f => f.id === Number(link.dataset.foto));
    if (indice < 0) return;
    e.preventDefault();
    abrir(indice, false, link);
  });
  $('foto-fechar').onclick = () => cinema.close();
  $('foto-tocar').onclick = alternar;
  $('foto-anterior').onclick = () => avancar(-1);
  $('foto-proxima').onclick = () => avancar(1);
  cinema.addEventListener('keydown', e => {
    const tecla = ViradaTV.tecla(e);
    if (tecla === 'Escape' && !e.defaultPrevented) {
      e.preventDefault();
      cinema.close();
      return;
    }
    if (e.target === filme) return;
    if (modoHistoria) {
      if (tecla === 'ArrowRight' && !e.repeat) {
        e.preventDefault();
        sortearComAnimacao();
      }
      return;
    }
    if (tecla === 'ArrowRight' || tecla === 'ArrowLeft') {
      e.preventDefault();
      avancar(tecla === 'ArrowRight' ? 1 : -1);
    } else if ((tecla === ' ' || tecla === 'MediaPlayPause') && lista.length > 1) {
      e.preventDefault();
      if (!e.repeat) alternar();
    }
  });
  let toque = null;
  quadro.addEventListener('touchstart', e => {
    toque = !filme && e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  quadro.addEventListener('touchend', e => {
    if (!toque) return;
    const dx = e.changedTouches[0].clientX - toque.clientX;
    const dy = e.changedTouches[0].clientY - toque.clientY;
    toque = null;
    if (!modoHistoria && Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.5) avancar(dx < 0 ? 1 : -1);
  },{passive:true});
  quadro.addEventListener('touchcancel', () => { toque = null; });
  document.addEventListener('visibilitychange', agendar);
  cinema.addEventListener('close', () => {
    clearTimeout(animacaoHistoria);
    liberarFilme();
    cinema.classList.remove('com-video');
    sorteando = false;
    $('historia-anuncio').textContent = '';
    reproduzir(false);
    ampliar(false);
    proximaImagem = null;
    quadro.replaceChildren();
    if (telaPropria) ViradaTV.sair();
    telaPropria = false;
    if (volta) volta.focus({preventScroll:true});
  });

  // Os dois modos do mural compartilham a página e o mesmo áudio da abertura.
  function mostrarAlbum() {
    const destino = location.hash.slice(1);
    const completo = destino === 'album';
    if (completo === !album.hidden) return;
    if (cinema.open) cinema.close();
    $('mural-resumo').hidden = completo;
    album.hidden = !completo;
    mural.setAttribute('aria-labelledby', completo ? 'album-titulo' : 'foto-titulo');
    if (completo) {
      filtrar(0);
      $('album-titulo').focus({preventScroll:true});
    } else if (destino === 'mural') {
      $('abrir-album').focus({preventScroll:true});
    }
    const secao = completo ? mural : $(destino || 'mural');
    if (secao) secao.scrollIntoView({block:'start', behavior:'instant'});
  }
  window.addEventListener('hashchange', mostrarAlbum);
  mostrarAlbum();
})();
