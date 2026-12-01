/* Entrega de filme Darzan Produções: monta a página a partir de window.ENTREGA (index.html de cada casal).
   Para uma entrega nova, copie a pasta "modelo" e troque só os dados. */
(function () {
  var E = window.ENTREGA || {};
  var COMUM = '../../orcamento/comum/';
  var ICO = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    baixar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm0-21.6A11.8 11.8 0 0 0 1.9 18L.2 24l6.2-1.6A11.8 11.8 0 1 0 12 .2z"/></svg>',
    insta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function img(n) { return !n ? '' : /[\/.]/.test(n) ? n : 'frames/' + n + '.webp'; }
  function idDrive(u) { var m = String(u || '').match(/\/d\/([\w-]+)|id=([\w-]+)/); return m ? (m[1] || m[2]) : ''; }
  var frames = E.frames || [];
  var id = idDrive(E.drive);
  var baixar = E.baixar || (id ? 'https://drive.google.com/uc?export=download&id=' + id : '');
  var nomes = E.casal || '';

  var h = '';
  // Topo
  var capa = img(E.capa || frames[0]);
  h += '<header class="topo"><div class="topo-bg' + (capa ? '' : ' vazio-foto') + '">' + (capa ? (E.capaCelular ? '<picture><source media="(max-width: 700px)" srcset="' + esc(img(E.capaCelular)) + '">' : '<picture>') + '<img src="' + esc(capa) + '" alt="' + esc(nomes) + '" fetchpriority="high"' + '></picture>' : '') + '</div>' +
    '<div class="cx barra-topo"><img src="' + COMUM + 'logo-dourado.svg" alt="Darzan Produções"><span>Entrega do filme</span></div>' +
    '<div class="cx topo-txt"><p class="eti rv">O filme de</p><h1 class="h1 rv d1">' + (E.titulo || esc(nomes)) + '</h1>' +
    (E.data ? '<p class="topo-data rv d2">' + esc(E.data) + '</p>' : '') + '</div></header>';

  // Assistir
  var capa2 = img(E.capaFilme || frames[1] || frames[0]);
  h += '<section class="preto" id="filme"><div class="cx assistir"><a class="capa-filme rv' + (capa2 ? '' : ' vazio-foto') + '" href="' + esc(E.drive) + '" target="_blank" rel="noopener" aria-label="Assistir ao filme">' +
    (capa2 ? '<img loading="lazy" src="' + esc(capa2) + '" alt="">' : '') + '<i class="play"></i></a>' +
    '<div><p class="eti rv">O filme</p><h2 class="h2 rv d1">Chegou <i>o filme de vocês.</i></h2>' +
    '<p class="sub rv d1">' + esc(E.textoFilme || 'O filme completo está guardado no Google Drive, na qualidade original. Toque para assistir ou baixar.') + '</p>' +
    '<div class="botoes rv d2"><a class="bt dourado" href="' + esc(E.drive) + '" target="_blank" rel="noopener">' + ICO.play + 'Assistir ao filme</a>' +
    (baixar ? '<a class="bt vazio" href="' + esc(baixar) + '" target="_blank" rel="noopener">' + ICO.baixar + 'Baixar' + (E.tamanho ? ' (' + esc(E.tamanho) + ')' : '') + '</a>' : '') + '</div>' +
    '<ul class="dicas rv d2">' + (E.dicas || [
      'No celular, abra pelo app do Google Drive para o vídeo rodar sem travar.',
      'Para baixar, use Wi-Fi e confira se tem espaço livre' + (E.tamanho ? ' (o arquivo tem ' + E.tamanho + ')' : '') + '.',
      'Guarde uma cópia em mais de um lugar: computador, HD externo ou outra nuvem.'
    ]).map(function (d, i) { return '<li><b>0' + (i + 1) + '</b><span>' + esc(d) + '</span></li>'; }).join('') + '</ul></div></div></section>';

  // Galeria de frames
  h += '<section><div class="cx"><p class="eti rv">Momentos</p><h2 class="h2 rv d1">' + (E.tituloFotos || 'Alguns quadros <i>do dia de vocês.</i>') + '</h2>' +
    '<div class="galeria">' + (frames.length > 2 ? frames.slice(2).map(function (f, k, a) {
      var c = k % 3 === 0 || (k % 3 === 1 && k === a.length - 1) ? 'f' : 'm';
      return '<figure class="' + c + ' rv"><img loading="lazy" src="' + esc(img(f)) + '" alt=""></figure>';
    }).join('') : [1, 2, 3].map(function (n) { return '<figure class="' + (n === 1 ? 'f' : 'm') + ' reserva rv">Frame do filme</figure>'; }).join('')) + '</div></div></section>';

  // Cenas extras
  var cenas = E.cenas || [];
  var breve = E.cenasEmBreve || 0;
  if (cenas.length || breve) {
    h += '<section class="preto"><div class="cx"><p class="eti rv">Cenas extras</p><h2 class="h2 rv d1">Um pouco <i>a mais.</i></h2>' +
      '<p class="sub rv d1">' + esc(E.textoCenas || 'Pedacinhos curtos do dia, para assistir rapidinho e postar quando quiserem.') + '</p><div class="cenas">' +
      cenas.map(function (c) { return '<div class="cena rv' + (c.vertical === false ? ' h' : '') + '"><video src="' + esc(c.video) + '" poster="' + esc(img(c.capa)) + '" controls playsinline preload="metadata"></video>' + (c.titulo ? '<span>' + esc(c.titulo) + '</span>' : '') + '</div>'; }).join('') +
      Array.apply(null, Array(breve)).map(function () { return '<div class="cena breve rv"><div><b>Em breve</b><small>Mais uma cena chegando</small></div></div>'; }).join('') +
      '</div></div></section>';
  }

  // Obrigado
  var carta = E.carta || [];
  h += '<section><div class="cx obrigado"><figure class="rv"><img loading="lazy" src="' + COMUM + 'fotos/' + esc(E.fotoJoao || 'joao-camera') + '.webp" alt="João Darzan com a câmera"></figure>' +
    '<div><p class="eti rv">Obrigado</p><h2 class="h2 rv d1">' + (E.tituloObrigado || 'Obrigado por <i>confiarem em mim.</i>') + '</h2>' +
    '<div class="carta rv d1">' + carta.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
    '<p class="assina rv d2">João Darzan<small>Darzan Produções</small></p></div></div></section>';

  // Rodapé
  h += '<footer class="preto rodape"><div class="cx"><p class="eti rv">Indique</p><h2 class="h2 rv d1">Conhece alguém <i>que vai casar?</i></h2>' +
    '<p class="sub rv d1">Postou o filme? Me marca no Instagram. E se alguém perguntar quem filmou, pode mandar meu contato.</p>' +
    '<div class="botoes rv d2"><a class="bt dourado" href="https://instagram.com/darzanproducoes" target="_blank" rel="noopener">' + ICO.insta + '@darzanproducoes</a>' +
    '<a class="bt vazio" href="https://wa.me/5519995273041" target="_blank" rel="noopener">' + ICO.zap + 'WhatsApp</a></div>' +
    '<div class="linha"><img src="' + COMUM + 'logo-dourado.svg" alt=""><span>Darzan Produções · Campinas e região</span><span>WhatsApp (19) 99527-3041</span></div></div></footer>';

  document.getElementById('app').innerHTML = h;
  if (E.posCelular) document.documentElement.style.setProperty('--pos-cel', E.posCelular);
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .1 });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
})();
