/* Entrega de evento (aniversário, festa) Darzan Produções: monta a página a partir de window.ENTREGA.
   Ordem: topo, mini filme (vídeo ao lado do texto), todos os vídeos, takes soltos + brutos, fotos, obrigado, rodapé. */
(function () {
  var E = window.ENTREGA || {};
  var COMUM = '../../orcamento/comum/';
  var ICO = {
    baixar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm0-21.6A11.8 11.8 0 0 0 1.9 18L.2 24l6.2-1.6A11.8 11.8 0 1 0 12 .2z"/></svg>',
    insta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function btDrive(txt, cls) { return '<a class="bt dourado ' + (cls || '') + '" href="' + esc(E.drive) + '" target="_blank" rel="noopener">' + ICO.baixar + esc(txt) + '</a>'; }
  function cab(eti, tit, sub) { return '<p class="eti rv">' + esc(eti) + '</p><h2 class="h2 rv d1">' + tit + '</h2>' + (sub ? '<p class="sub rv d1">' + esc(sub) + '</p>' : ''); }

  var todos = [];
  function grade(lista) {
    return '<div class="ev-grade">' + lista.map(function (c) {
      var i = todos.push(c) - 1;
      return '<button class="ev-v rv' + (c.destaque ? ' d' + c.destaque : '') + '" data-c="' + i + '" aria-label="Assistir ' + esc(c.titulo || 'vídeo') + '"><img loading="lazy" src="' + esc(c.capa) + '" alt=""><i class="play"></i>' +
        (c.titulo ? '<span class="st-nome">' + esc(c.titulo) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  var h = '';
  // Topo
  h += '<header class="topo"><div class="topo-bg"><picture>' + (E.capaCelular ? '<source media="(max-width: 700px)" srcset="' + esc(E.capaCelular) + '">' : '') +
    '<img src="' + esc(E.capa) + '" alt="' + esc(E.nome) + '" fetchpriority="high"></picture></div>' +
    '<div class="cx barra-topo"><img src="' + COMUM + 'logo-dourado.svg" alt="Darzan Produções"><span>' + esc(E.rotulo) + '</span></div>' +
    '<div class="cx topo-txt"><p class="eti rv">' + esc(E.antesTitulo) + '</p><h1 class="h1 rv d1">' + esc(E.nome) + '</h1>' +
    (E.data ? '<p class="topo-data rv d2">' + esc(E.data) + '</p>' : '') + '</div></header>';

  // Mini filme: vídeo ao lado do texto
  var f = E.filme || {};
  h += '<section class="preto" id="filme"><div class="cx ev-filme">' +
    '<div class="ev-player rv"><video controls playsinline preload="none" poster="' + esc(f.capa) + '" src="' + esc(f.video) + '"></video><a class="ev-baixa-filme">' + ICO.baixar + 'Baixar o mini filme</a></div>' +
    '<div class="ev-filme-txt">' + cab('O mini filme', E.tituloFilme, E.textoFilme) +
    '<div class="baixar rv"><p class="eti">Qualidade original</p><h3>Baixe tudo em alta</h3><p class="baixar-txt">' + esc(E.textoBaixar) + '</p>' + btDrive('Abrir a pasta no Drive') +
    '<ul class="dicas">' + (E.dicas || []).map(function (d, i) { return '<li><b>0' + (i + 1) + '</b><span>' + esc(d) + '</span></li>'; }).join('') + '</ul></div>' +
    '</div></div></section>';

  // Todos os vídeos
  h += '<section id="videos"><div class="cx">' + cab('Os vídeos', E.tituloVideos, E.textoVideos) + grade(E.videos || []) + '</div></section>';

  // Takes soltos + brutos
  h += '<section class="preto" id="takes"><div class="cx">' + cab('Takes soltos', E.tituloTakes, E.textoTakes) + grade(E.takes || []) +
    '<div class="ev-brutos rv"><div><h3>' + esc(E.tituloBrutos) + '</h3><p>' + esc(E.textoBrutos) + '</p></div>' + btDrive('Baixar os brutos no Drive') + '</div></div></section>';

  // Fotos
  var fotos = E.fotos || [], PAG = 60;
  // miniatura para a grade (fotos/p/), se a página tiver (E.miniFotos)
  function mini(s) { return E.miniFotos ? s.replace(/([^/]+)$/, 'p/$1') : s; }
  h += '<section id="fotos"><div class="cx">' + cab('Fotos', E.tituloFotos, E.textoFotos) +
    '<div class="ev-fotos">' + fotos.map(function (s, i) { return '<button class="ev-f' + (i >= PAG ? ' oculta' : '') + '" data-f="' + i + '"><img loading="lazy" src="' + esc(mini(s)) + '" alt=""></button>'; }).join('') + '</div>' +
    (fotos.length > PAG ? '<div class="ev-centro"><button class="bt ev-mais" id="maisF">Ver mais fotos <span></span></button></div>' : '') +
    '<div class="ev-centro rv">' + btDrive('Baixar todas as fotos no Drive') + '</div></div></section>';

  // Obrigado (escuro)
  h += '<section class="preto ev-obrigado"><div class="cx obrigado"><figure class="rv"><img loading="lazy" src="' + COMUM + 'fotos/' + esc(E.fotoJoao || 'joao-camera') + '.webp" alt="João Darzan com a câmera"></figure>' +
    '<div><p class="eti rv">Obrigado</p><h2 class="h2 rv d1">' + E.tituloObrigado + '</h2>' +
    '<div class="carta rv d1">' + (E.carta || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
    '<p class="assina rv d2">João Darzan<small>Darzan Produções</small></p></div></div></section>';

  // Rodapé
  h += '<footer class="preto rodape"><div class="cx"><p class="eti rv">Indique</p><h2 class="h2 rv d1">' + E.tituloIndique + '</h2>' +
    '<p class="sub rv d1">' + esc(E.textoIndique) + '</p>' +
    '<div class="botoes rv d2"><a class="bt dourado" href="https://instagram.com/darzanproducoes" target="_blank" rel="noopener">' + ICO.insta + '@darzanproducoes</a>' +
    '<a class="bt vazio" href="https://wa.me/5519995273041" target="_blank" rel="noopener">' + ICO.zap + 'WhatsApp</a></div>' +
    '<div class="linha"><img src="' + COMUM + 'logo-dourado.svg" alt=""><span>Darzan Produções · Campinas e região</span><span>WhatsApp (19) 99527-3041</span></div></div></footer>';

  h += '<div class="janela" id="janela" role="dialog" aria-modal="true"><button class="fechar" aria-label="Fechar">×</button><video id="cenaV" class="em-pe" controls playsinline></video><a class="bt dourado baixa-um" id="baixaV">' + ICO.baixar + 'Baixar este vídeo</a></div>';
  h += '<div class="luz" id="luz" role="dialog" aria-modal="true"><button class="fechar" aria-label="Fechar">×</button><button class="ant" aria-label="Anterior">‹</button><img alt=""><button class="prox" aria-label="Próxima">›</button><span class="cont"></span><a class="bt dourado baixa-um" id="baixaF">' + ICO.baixar + 'Baixar esta foto</a></div>';
  // Link para baixar um arquivo: o original no Drive (id do arquivo) ou, sem id, a versão do site
  function link(a, arq, idDrive, nome) {
    if (idDrive) { a.href = 'https://drive.usercontent.google.com/download?id=' + idDrive + '&export=download&confirm=t'; a.removeAttribute('download'); a.target = '_blank'; a.rel = 'noopener'; }
    else { a.href = arq; a.setAttribute('download', nome); a.removeAttribute('target'); }
  }
  function nomeArq(arq, pre) { return (E.prefixo || 'darzan') + '-' + pre + '-' + arq.split('/').pop().split('?')[0]; }
  document.getElementById('app').innerHTML = h;
  var bf = document.querySelector('.ev-baixa-filme');
  if (bf) link(bf, f.video, f.drive, nomeArq(f.video, 'filme'));
  if (E.posCelular) document.documentElement.style.setProperty('--pos-cel', E.posCelular);
  if (E.aspectoCelular) document.documentElement.style.setProperty('--asp-cel', E.aspectoCelular);

  // Vídeos em tela cheia (um por vez; pausa o filme)
  var jan = document.getElementById('janela'), cv = document.getElementById('cenaV'), fv = document.querySelector('.ev-player video');
  function fechar() { jan.classList.remove('on'); cv.pause(); cv.removeAttribute('src'); cv.load(); }
  document.querySelectorAll('.ev-v').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = todos[+b.dataset.c]; if (fv) fv.pause();
      link(document.getElementById('baixaV'), c.video, c.drive, nomeArq(c.video, 'video'));
      cv.poster = c.capa; cv.src = c.video; jan.classList.add('on'); cv.play().catch(function () {});
    });
  });
  jan.addEventListener('click', function (e) { if (e.target === jan || e.target.classList.contains('fechar')) fechar(); });

  // Fotos em tela cheia
  var luz = document.getElementById('luz'), li = luz.querySelector('img'), lc = luz.querySelector('.cont'), at = 0, x0 = null;
  function mostra(i) { at = (i + fotos.length) % fotos.length; li.src = fotos[at]; link(document.getElementById('baixaF'), fotos[at], (E.fotosDrive || [])[at], nomeArq(fotos[at], 'foto')); lc.textContent = (at + 1) + ' / ' + fotos.length; }
  var mf = document.getElementById('maisF');
  function contaMais() { var r = document.querySelectorAll('.ev-f.oculta').length; if (!r) mf.parentNode.remove(); else mf.querySelector('span').textContent = '(faltam ' + r + ')'; }
  if (mf) { contaMais(); mf.addEventListener('click', function () { var o = document.querySelectorAll('.ev-f.oculta'); for (var k = 0; k < PAG && k < o.length; k++) o[k].classList.remove('oculta'); contaMais(); }); }
  document.querySelectorAll('.ev-f').forEach(function (b) { b.addEventListener('click', function () { mostra(+b.dataset.f); luz.classList.add('on'); }); });
  luz.addEventListener('click', function (e) {
    if (e.target.classList.contains('ant')) mostra(at - 1); else if (e.target.classList.contains('prox')) mostra(at + 1);
    else if (e.target === luz || e.target.classList.contains('fechar')) luz.classList.remove('on');
  });
  luz.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  luz.addEventListener('touchend', function (e) { if (x0 == null) return; var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) mostra(at + (d < 0 ? 1 : -1)); x0 = null; });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { fechar(); luz.classList.remove('on'); }
    if (!luz.classList.contains('on')) return;
    if (e.key === 'ArrowRight') mostra(at + 1); if (e.key === 'ArrowLeft') mostra(at - 1);
  });

  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .1 });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
})();
