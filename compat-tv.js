// Base ES5 para navegadores de TV. Não exige Promise nem bibliotecas externas.
var ViradaTV = (function () {
  'use strict';
  var doc = document;
  var proto = Element.prototype;
  if (!proto.append) proto.append = function () {
    for (var i = 0; i < arguments.length; i++) {
      var item = arguments[i];
      this.appendChild(typeof item === 'string' ? doc.createTextNode(item) : item);
    }
  };
  if (!proto.replaceChildren) proto.replaceChildren = function () {
    this.textContent = '';
    this.append.apply(this, arguments);
  };
  if (!proto.closest) proto.closest = function (selector) {
    for (var node = this; node; node = node.parentElement) {
      if ((node.matches || node.webkitMatchesSelector).call(node, selector)) return node;
    }
    return null;
  };

  function media(query) {
    return window.matchMedia ? window.matchMedia(query) : {matches: false};
  }
  function observar(consulta, fn) {
    if (consulta.addEventListener) consulta.addEventListener('change', fn);
    else if (consulta.addListener) consulta.addListener(fn);
  }
  function tentar(acao, erro) {
    try {
      var r = acao();
      if (r && typeof r.then === 'function') r.then(null, erro);
    } catch (e) { erro(e); }
  }
  function tela() {
    return doc.fullscreenElement || doc.webkitFullscreenElement || doc.webkitCurrentFullScreenElement || null;
  }
  function pedir(alvo, falhou) {
    var fn = alvo.requestFullscreen || alvo.webkitRequestFullscreen || alvo.webkitRequestFullScreen;
    if (!fn) return falhou();
    tentar(function () { return fn.call(alvo); }, falhou);
  }
  function sair() {
    var fn = doc.exitFullscreen || doc.webkitExitFullscreen || doc.webkitCancelFullScreen;
    if (fn && tela()) tentar(function () { return fn.call(doc); }, function () {});
  }
  function mudou(fn) {
    doc.addEventListener('fullscreenchange', fn);
    doc.addEventListener('webkitfullscreenchange', fn);
  }
  function dialogo(el) {
    if (el.showModal && el.close) return;
    el.setAttribute('role','dialog');
    el.classList.add('dialogo-tv');
    el.showModal = function () {
      el.open = true;
      el.setAttribute('open','');
      var botao = el.querySelector('[autofocus], button');
      if (botao) botao.focus();
    };
    el.close = function () {
      if (!el.open) return;
      el.open = false;
      el.removeAttribute('open');
      var evento = doc.createEvent('Event');
      evento.initEvent('close', false, false);
      el.dispatchEvent(evento);
    };
    el.addEventListener('keydown', function (e) {
      if (e.keyCode === 27 || e.key === 'Escape') {
        e.preventDefault();
        el.close();
      }
    });
  }
  function configurarVideo(v) {
    v.playsInline = true;
    v.setAttribute('playsinline','');
    v.setAttribute('webkit-playsinline','');
    v.preload = 'auto';
  }
  // ?tv=1 inverte a ordem das tentativas, sem modificar a lista original.
  var preferirLeve = /[?&]tv=1(?:&|$)/.test(window.location ? window.location.search : '');
  function fonte(src, segunda) {
    return preferirLeve !== !!segunda ? src.replace('/abertura-virada/', '/tv/') : src;
  }
  function tecla(e) {
    return ({13:'Enter',27:'Escape',32:' ',37:'ArrowLeft',38:'ArrowUp',
      39:'ArrowRight',40:'ArrowDown',179:'MediaPlayPause',415:'MediaPlay',
      19:'MediaPause',461:'Escape',10009:'Escape'})[e.keyCode] || e.key;
  }
  return {media:media, observar:observar, tentar:tentar, tela:tela, pedir:pedir,
    sair:sair, mudou:mudou, dialogo:dialogo, configurarVideo:configurarVideo, fonte:fonte, tecla:tecla};
})();
