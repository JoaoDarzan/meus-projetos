/* Orçamento Darzan Produções (v2): monta a página a partir de window.ORCAMENTO (index.html de cada cliente).
   Para um orçamento novo, copie a pasta "modelo" e troque só os dados. */
(function () {
  var O = window.ORCAMENTO || {};
  var ZAP = '5519995273041';
  var NUVEM = 'https://pub-130031e922ee48738efb8b8f3926986b.r2.dev/';
  var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var FOTOS = '../comum/fotos/';
  var ICO = {
    zap: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm0-21.6A11.8 11.8 0 0 0 1.9 18L.2 24l6.2-1.6A11.8 11.8 0 1 0 12 .2z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    mais: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    somOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"/></svg>',
    somOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rs(v) { return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function dia(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dd(n) { return ('0' + n).slice(-2); }
  function curta(s) { var d = dia(s); return dd(d.getDate()) + '/' + dd(d.getMonth() + 1); }
  function longa(s) { var d = dia(s); return dd(d.getDate()) + '/' + dd(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function porExtenso(s) { var d = dia(s); return d.getDate() + ' de ' + MES[d.getMonth()]; }
  function foto(n) { return /[\/.]/.test(n) ? n : FOTOS + n + '.webp'; }
  function capa(v) { return v.capa || NUVEM + v.nuvem + '.jpg'; }
  function src(v, grande) { return v.arquivo || NUVEM + v.nuvem + (grande ? '-1080' : '-720') + '.mp4'; }

  var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  var vencida = O.validade && dia(O.validade) < hoje;
  var esp = O.especial && !vencida && (!O.especial.ate || dia(O.especial.ate).getTime() + 864e5 > Date.now()) ? O.especial : null;
  var opcoes = O.opcoes || [];
  var sel = Math.max(0, opcoes.findIndex(function (o) { return o.destaque; }));
  var reserva = O.reserva == null ? 20 : O.reserva;
  var vids = O.videos || [], verts = O.verticais || [];
  var num = 0; function eti(t) { num++; return '<p class="eti rv"><span class="n">' + dd(num) + '</span>' + esc(t) + '</p>'; }
  function nomeOp(i) { return 'Opção ' + dd(i + 1) + ' · ' + opcoes[i].nome; }

  function linkZap() {
    var o = opcoes[sel] || {};
    var t = 'Oi, João!' + (O.cliente ? ' Somos ' + O.cliente + '.' : '') + ' Vi a proposta do ' + (O.tipo || 'filme').toLowerCase() +
      (O.data ? ' (' + longa(O.data) + ')' : '') + ' e escolhemos a Opção ' + dd(sel + 1) + ': ' + o.nome + ' (' + rs(o.valor) + '). Como fazemos a reserva da data?';
    return 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(t);
  }

  /* ---------- Montagem ---------- */
  var h = '';
  var fundo = O.fundo || { video: '../../videos/topo-720.mp4', capa: '../../videos/topo.jpg' };

  // Formato do trabalho: escolhe as fotos do João e os textos (videomaker = câmera, storymaker = celular, ambos = as duas)
  var FORMATOS = {
    videomaker: { fotos: [['joao-camera', 'Videomaker']], quem: ['joao-bastidores-2', 'joao-gimbal'],
      texto: 'Videomaker em Campinas e região. Filmo com câmera de cinema para contar o dia de vocês num filme para guardar a vida toda.' },
    storymaker: { fotos: [['joao-gimbal', 'Storymaker']], quem: ['joao-bastidores-1', 'joao-bastidores-2'],
      texto: 'Storymaker em Campinas e região. Filmo com o celular e entrego vídeos prontos para o Instagram, para todo mundo viver o dia junto com vocês.' },
    ambos: { fotos: [['joao-camera', 'Videomaker'], ['joao-gimbal', 'Storymaker']], quem: ['joao-bastidores-1', 'joao-bastidores-2'],
      texto: 'Videomaker e storymaker em Campinas e região. Na câmera, o filme para guardar. No celular, os vídeos para postar.' }
  };
  var fq = location.search.match(/formato=(\w+)/); if (fq && FORMATOS[fq[1]]) O.formato = fq[1];   // prévia: ?formato=ambos
  var F = FORMATOS[O.formato] || null;
  if (F) { O.quem = O.quem || {}; O.quem.foto1 = O.quem.foto1 || F.quem[0]; O.quem.foto2 = O.quem.foto2 || F.quem[1]; O.quem.texto = O.quem.texto || F.texto; }

  // 1. Topo em vídeo
  if (F) {
    h += '<header class="topo perfil' + (F.fotos.length > 1 ? ' duas' : '') + '"><div class="cx barra-topo"><img src="../comum/logo-dourado.svg" alt="Darzan Produções"><span class="rec">Proposta</span></div>' +
      '<div class="cx perfil-grid"><div class="perfil-fotos">' + F.fotos.map(function (f, i) {
        return '<figure class="rv d' + (i + 1) + '"><img src="' + esc(foto(f[0])) + '" alt="João Darzan, ' + esc(f[1]) + '" fetchpriority="high"><figcaption>' + esc(f[1]) + '</figcaption></figure>';
      }).join('') + '</div><div class="topo-txt"><p class="eti rv">' + esc(O.cliente ? 'Para ' + O.cliente + ' · ' + (O.tipo || '') : (O.tipo || 'Proposta')) + '</p>' +
      '<h1 class="h1 rv d1">' + (O.titulo || 'O seu dia, <i>em filme.</i>') + '</h1>' +
      '<div class="ficha rv d2">' + (O.ficha || []).map(function (c) { return '<div><small>' + esc(c[0]) + '</small><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div></div></div></header>';
  } else
  h += '<header class="topo"><div class="topo-bg">' +
    (fundo.video ? '<video autoplay muted loop playsinline preload="auto" poster="' + esc(fundo.capa) + '"><source src="' + esc(fundo.video) + '" type="video/mp4"></video>' : '<picture>' + (fundo.celular ? '<source media="(max-width: 700px)" srcset="' + esc(foto(fundo.celular)) + '">' : '') + '<img src="' + esc(foto(fundo.foto || fundo.capa)) + '" alt="João Darzan filmando" fetchpriority="high"></picture>') +
    '</div><div class="cx barra-topo"><img src="../comum/logo-dourado.svg" alt="Darzan Produções"><span class="rec">Proposta</span></div>' +
    '<div class="cx topo-txt"><p class="eti rv">' + esc(O.cliente ? 'Para ' + O.cliente + ' · ' + (O.tipo || '') : (O.tipo || 'Proposta')) + '</p>' +
    '<h1 class="h1 rv d1">' + (O.titulo || 'O seu dia, <i>em filme.</i>') + '</h1>' +
    '<div class="ficha rv d2">' + (O.ficha || []).map(function (c) { return '<div><small>' + esc(c[0]) + '</small><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div></div></header>';

  // 3. Vídeos: abas Filmes / Verticais / Fotos
  var fotosEx = O.fotos || [];
  function ytId(u) { var m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : ''; }
  function capaV(v) { return v.capa ? foto(v.capa) : (v.youtube ? 'https://i.ytimg.com/vi/' + ytId(v.youtube) + '/hqdefault.jpg' : capa(v)); }
  if (vids.length || verts.length || fotosEx.length) {
    var abas = [];
    if (vids.length) abas.push(['filmes', 'Filmes']);
    if (verts.length) abas.push(['verticais', 'Verticais']);
    if (fotosEx.length) abas.push(['fotos', 'Fotos']);
    h += '<section class="preto" id="videos"><div class="cx"><div class="cab lado"><div>' + eti('Assista') + '<h2 class="h2 rv d1">Veja como <i>fica o filme.</i></h2></div>' +
      '<p class="sub rv d2">Trabalhos de casais que já viveram esse dia com a gente.</p></div>' +
      (abas.length > 1 ? '<div class="abas rv" role="tablist">' + abas.map(function (a, i) { return '<button role="tab" class="aba' + (i ? '' : ' on') + '" data-aba="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' : '');
    if (vids.length) {
      h += '<div class="painel on" data-painel="filmes"><div class="palco rv"><div id="palcoBox"></div>' +
        '<button class="seta esq" id="vAnt" aria-label="Vídeo anterior">‹</button><button class="seta dir" id="vProx" aria-label="Próximo vídeo">›</button>' +
        '<span class="palco-nome" id="palcoNome"></span></div>' +
        '<div class="lista-v">' + vids.map(function (v, i) { return '<button class="mini' + (i ? '' : ' on') + '" data-i="' + i + '"><span class="mini-img"><img loading="lazy" src="' + esc(capaV(v)) + '" alt=""><i class="play"></i></span><span>' + esc(v.titulo) + '</span></button>'; }).join('') + '</div></div>';
    }
    if (verts.length) {
      h += '<div class="painel' + (vids.length ? '' : ' on') + '" data-painel="verticais"><div class="grade-v">' +
        verts.map(function (v, i) { return '<button class="vert" data-v="' + i + '"><img loading="lazy" src="' + esc(capaV(v)) + '" alt=""><i class="play"></i>' + (v.titulo ? '<span>' + esc(v.titulo) + '</span>' : '') + '</button>'; }).join('') + '</div></div>';
    }
    if (fotosEx.length) {
      h += '<div class="painel" data-painel="fotos"><div class="grade-f">' +
        fotosEx.map(function (f, i) { return '<button class="ft" data-f="' + i + '"><img loading="lazy" src="' + esc(foto(f)) + '" alt=""></button>'; }).join('') + '</div></div>';
    }
    h += '</div></section>';
  }

  // 5. Opções
  var nOp = opcoes.length;
  h += '<section class="cinza" id="opcoes"><div class="cx"><div class="cab lado"><div>' + eti(nOp > 1 ? 'Escolha a sua' : 'O que está incluso') +
    '<h2 class="h2 rv d1">' + (O.opcoesTitulo || (nOp > 1 ? (nOp === 2 ? 'Duas' : nOp) + ' formas de <i>guardar esse dia.</i>' : 'Tudo o que <i>vocês recebem.</i>')) + '</h2></div>' +
    (nOp > 1 ? '<p class="sub rv d2">Toque na que mais combina com vocês.</p>' : '') + '</div>' +
    '<div class="opcoes">' + opcoes.map(function (o, i) {
      var brs = (o.brindes || []).map(function (b) { return [b, 'Brinde']; });
      if (esp) brs.push([esp.nome, 'Até ' + curta(esp.ate)]);
      return '<article class="op rv d' + (i % 3 + 1) + '" data-op="' + i + '" tabindex="0" role="radio" aria-checked="false">' +
        (o.foto ? '<div class="op-foto"><img loading="lazy" src="' + esc(foto(o.foto)) + '" alt=""></div>' : '') +
        '<div class="op-corpo"><div class="op-top"><span class="eti"><span class="n">' + dd(i + 1) + '</span>Opção</span>' + (o.selo ? '<span class="selo">' + esc(o.selo) + '</span>' : '') +
        '<span class="marca-op">' + ICO.ok + '</span></div><h3>' + esc(o.nome) + '</h3><ul>' +
        (o.itens || []).map(function (t) { return '<li>' + ICO.ok + '<span>' + esc(t) + '</span></li>'; }).join('') +
        brs.map(function (b) { return '<li class="brinde">' + ICO.mais + '<span>' + esc(b[0]) + '</span><em>' + esc(b[1]) + '</em></li>'; }).join('') +
        '</ul><div class="op-preco"><div><small>Investimento</small><strong>' + rs(o.valor) + '</strong></div>' +
        '</div><div class="pag"><div><span>Reserva da data · ' + reserva + '% via Pix</span><b>' + rs(Math.round(o.valor * reserva) / 100) + '</b></div><div><span>Saldo ' + esc(O.saldoQuando || 'até a semana do casamento') + '</span><b>' + rs(o.valor - Math.round(o.valor * reserva) / 100) + '</b></div></div></div></article>';
    }).join('') + '</div>' + (O.rodapeOpcoes ? '<p class="nota-op rv">' + esc(O.rodapeOpcoes) + '</p>' : '') + '</div></section>';

  // 6. Condição especial
  if (esp) {
    h += '<section class="preto"><div class="cx esp">' + (esp.foto ? '<div class="esp-foto rv"><img loading="lazy" src="' + esc(foto(esp.foto)) + '" alt=""></div>' : '') +
      '<div class="esp-txt">' + eti('Condição especial') + '<h2 class="h2 rv d1">' + (esp.titulo || 'Fechando até ' + curta(esp.ate) + ', <i>ganha mais.</i>') + '</h2>' +
      '<p class="sub rv d2"><b style="color:#fff">' + esc(esp.nome) + '</b> de presente. ' + esc(esp.texto || '') + '</p>' +
      '<div class="relogio rv d3" id="relogio" aria-live="off"></div></div></div></section>';
  }

  // 4. Quem vai filmar
  var Q = O.quem || {};
  h += '<section><div class="cx"><div class="quem"><div class="quem-fotos rv"><figure class="a"><img loading="lazy" src="' + esc(foto(Q.foto1 || 'joao-gimbal')) + '" alt="João Darzan filmando com estabilizador"></figure>' +
    '<figure class="b"><img loading="lazy" src="' + esc(foto(Q.foto2 || 'joao-camera')) + '" alt="João Darzan com a câmera numa festa"></figure></div>' +
    '<div>' + eti('Quem vai filmar') + '<h2 class="h2 rv d1">Prazer, <i>João Darzan.</i></h2>' +
    '<p class="sub rv d2">' + esc(Q.texto || 'Videomaker e storymaker em Campinas e região. Filmo sem atrapalhar, para vocês só viverem o dia.') + '</p>' +
    (Q.fatos ? '<ul class="fatos rv d3">' + Q.fatos
      .map(function (f) { return '<li><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></li>'; }).join('') + '</ul>' : '') + '</div></div>' +
    (Q.larga ? '<figure class="larga rv"><img loading="lazy" src="' + esc(foto(Q.larga)) + '" alt=""></figure>' : '') + '</div></section>';

  // 8. Final
  h += '<section class="final"><div class="final-bg">' + (O.fotoFinal !== '' ? '<img loading="lazy" src="' + esc(foto(O.fotoFinal || 'joao-bastidores-1')) + '" alt="">' : '') + '</div><div class="cx">' +
    '<h2 class="h2 rv">' + (O.fraseFinal || 'Vamos garantir <i>o ' + (O.data ? curta(O.data) : 'seu dia') + '?</i>') + '</h2>' +
    '<p class="sub rv d1">Me conta qual opção combina com vocês e eu envio o contrato.</p>' +
    (vencida ? '<p class="vencido">Esta proposta venceu em ' + longa(O.validade) + '. Me chama no WhatsApp que eu atualizo para vocês.</p>' : '') +
    '<div class="botoes rv d2"><a class="bt dourado" id="zap2" target="_blank" rel="noopener">' + ICO.zap + 'Aceitar pelo WhatsApp</a><button class="bt vazio" id="pdf">Baixar em PDF</button></div>' +
    '<div class="rodape"><img src="../comum/logo-dourado.svg" alt=""><span>Darzan Produções · Campinas e região</span><span>WhatsApp (19) 99527-3041</span>' +
    '<a href="https://instagram.com/darzanproducoes" target="_blank" rel="noopener">@darzanproducoes</a>' +
    (O.validade && !vencida ? '<span>Proposta válida até ' + longa(O.validade) + '</span>' : '') + '</div></div></section>';

  h += '<div class="barra" id="barra"><div><small id="bNome"></small><b id="bValor"></b></div><a class="bt cheio" id="zap1" target="_blank" rel="noopener">' + ICO.zap + 'Reservar</a></div>' +
    '<div class="janela" id="janela" role="dialog" aria-modal="true"><button class="fechar" aria-label="Fechar">×</button><div id="jConteudo"></div></div>';

  document.getElementById('app').innerHTML = h;

  /* ---------- Interação ---------- */
  function $(s) { return document.querySelector(s); }
  function escolher(i) {
    sel = i;
    document.querySelectorAll('.op').forEach(function (el, k) { el.classList.toggle('sel', k === i); el.setAttribute('aria-checked', k === i); });
    var o = opcoes[i]; if (!o) return;
    var r = Math.round(o.valor * reserva) / 100;
    $('#bNome').textContent = nomeOp(i); $('#bValor').textContent = rs(o.valor);
    var l = linkZap(); ['#zap1', '#zap2'].forEach(function (s) { $(s).href = l; });
  }
  document.querySelectorAll('.op').forEach(function (el) {
    el.addEventListener('click', function () { escolher(+el.dataset.op); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(+el.dataset.op); } });
  });
  if (opcoes.length) escolher(sel);

  // Relógio da condição especial
  if (esp) {
    var fim = dia(esp.ate).getTime() + 864e5 - 1;
    (function tic() {
      var s = Math.max(0, Math.floor((fim - Date.now()) / 1000));
      $('#relogio').innerHTML = [[Math.floor(s / 86400), 'dias'], [Math.floor(s % 86400 / 3600), 'horas'], [Math.floor(s % 3600 / 60), 'min']]
        .map(function (p) { return '<div><b>' + dd(p[0]) + '</b><small>' + p[1] + '</small></div>'; }).join('');
      setTimeout(tic, 30000);
    })();
  }

  // Palco de vídeos (com controles: pausar, avançar, tela cheia) + setas
  var box = $('#palcoBox'), atual = 0, jan = $('#janela'), cont = $('#jConteudo');
  function tocar(i, auto) {
    atual = (i + vids.length) % vids.length; var v = vids[atual], id = ytId(v.youtube);
    box.innerHTML = id ? '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0&playsinline=1' + (auto ? '&autoplay=1' : '') + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="' + esc(v.titulo) + '"></iframe>'
      : '<video controls playsinline preload="metadata"' + (auto ? ' autoplay' : '') + ' poster="' + esc(capaV(v)) + '" src="' + esc(src(v, innerWidth > 1000)) + '"></video>';
    $('#palcoNome').textContent = id ? '' : (v.titulo || '');
    document.querySelectorAll('.mini').forEach(function (m, k) { m.classList.toggle('on', k === atual); if (k === atual && auto) m.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); });
  }
  if (box) {
    tocar(0, false);
    document.querySelectorAll('.mini').forEach(function (b) { b.addEventListener('click', function () { tocar(+b.dataset.i, true); }); });
    $('#vAnt').addEventListener('click', function () { tocar(atual - 1, true); });
    $('#vProx').addEventListener('click', function () { tocar(atual + 1, true); });
    new IntersectionObserver(function (es) { es.forEach(function (e) { var vv = box.querySelector('video'); if (!e.isIntersecting && vv) vv.pause(); }); }, { threshold: .2 }).observe(box);
  }
  // Abas
  document.querySelectorAll('.aba').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.aba').forEach(function (x) { x.classList.toggle('on', x === b); });
      document.querySelectorAll('.painel').forEach(function (p) { p.classList.toggle('on', p.dataset.painel === b.dataset.aba); });
      var vv = box && box.querySelector('video'); if (vv) vv.pause();
      if (box && b.dataset.aba !== 'filmes' && box.querySelector('iframe')) tocar(atual, false);
    });
  });
  // Verticais e fotos em tela cheia
  function fechar() { jan.classList.remove('on'); cont.innerHTML = ''; }
  function abrir(html) { var vv = box && box.querySelector('video'); if (vv) vv.pause(); cont.innerHTML = html; jan.classList.add('on'); }
  document.querySelectorAll('.vert').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = verts[+b.dataset.v], id = ytId(v.youtube);
      abrir(id ? '<iframe class="vert-if" src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1" allow="autoplay; fullscreen" allowfullscreen></iframe>'
        : '<video controls autoplay playsinline poster="' + esc(capaV(v)) + '" src="' + esc(src(v)) + '"></video>');
    });
  });
  document.querySelectorAll('.ft').forEach(function (b) { b.addEventListener('click', function () { abrir('<img src="' + esc(foto(fotosEx[+b.dataset.f])) + '" alt="">'); }); });
  jan.addEventListener('click', function (e) { if (e.target === jan || e.target.classList.contains('fechar')) fechar(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  // Aparecer ao rolar + barra fixa
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  var barra = $('#barra'), topo = $('.topo'), fim2 = $('.final');
  function barraVer() {
    var a = topo.getBoundingClientRect().bottom < 60, b = fim2.getBoundingClientRect().top < innerHeight * .7;
    barra.classList.toggle('on', a && !b);
  }
  addEventListener('scroll', barraVer, { passive: true }); barraVer();

  $('#pdf').addEventListener('click', function () { document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('on'); }); setTimeout(print, 150); });
  /* ---------- PDF (só aparece ao imprimir / "Baixar em PDF"), no estilo da proposta em PDF antiga ---------- */
  (function () {
    var tipo = O.tipo || 'Proposta';
    var dt = O.data ? dia(O.data) : null;
    var MESC = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    var titulo = (O.titulo || 'O seu dia, <i>em filme.</i>').replace(/<(?!\/?(i|br)\b)[^>]*>/g, '');
    var pg = 0, total = 2 + opcoes.length + ((O.pdfFotos || ['robe', 'casal', 'terco', 'alianca', 'noivo']).length ? 1 : 0);
    function rod() { pg++; return '<div class="pp-rod"><span>Darzan Produções</span><span>Proposta · ' + esc(tipo) + '</span><span>' + dd(pg) + '</span></div>'; }
    var d = '<div class="pdf-doc" aria-hidden="true">';
    // Capa
    d += '<section class="pp escura"><div class="pp-topo"><img src="../comum/logo-dourado.svg" alt=""><div><b>Darzan Produções</b><small>Produtora audiovisual</small></div></div>' +
      '<div class="pp-capa"><p class="pp-eti">Proposta · ' + esc(tipo) + (O.cliente ? ' · Para ' + esc(O.cliente) : '') + '</p><h1>' + titulo + '</h1>' +
      (O.frase ? '<p class="pp-frase">' + esc(O.frase) + '</p>' : '') + '</div>' +
      '<div class="pp-ficha">' + (O.ficha || []).map(function (c) { return '<div><small>' + esc(c[0]) + '</small><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div>' +
      '<div class="pp-rod"><span>@darzanproducoes · WhatsApp (19) 99527-3041</span><span></span><span>' + dd(++pg) + '</span></div></section>';
    // Nosso olhar
    var pf = O.pdfFotos || ['robe', 'casal', 'terco', 'alianca', 'noivo'];
    if (pf.length) {
      d += '<section class="pp"><p class="pp-eti">Nosso olhar</p><h2>Cada <i>detalhe</i> conta a história.</h2>' +
        '<p class="pp-frase">' + esc(O.textoOlhar || 'O bordado no robe, o terço com as iniciais, a aliança, o olhar de quem espera no altar. É isso que fica no filme de vocês.') + '</p>' +
        '<div class="pp-mosaico">' + pf.slice(0, 5).map(function (f, i) { return '<img class="m' + i + '" src="' + esc(foto(f)) + '" alt="">'; }).join('') + '</div>' + rod() + '</section>';
    }
    // Opções
    opcoes.forEach(function (o, i) {
      var r = Math.round(o.valor * reserva) / 100, esc2 = o.destaque ? ' escuro' : '';
      d += '<section class="pp"><p class="pp-eti">Opção ' + dd(i + 1) + '</p><h2>' + esc(o.nome).replace(/(\S+)$/, '<i>$1</i>') + '</h2>' +
        (o.foto ? '<img class="pp-foto" src="' + esc(foto(o.foto)) + '" alt="">' : '') +
        '<div class="pp-cartao' + esc2 + '"><div class="pp-cab"><small>Opção ' + dd(i + 1) + '</small><h3>' + esc(o.nome) + (o.selo ? ' <em>' + esc(o.selo) + '</em>' : '') + '</h3></div>' +
        '<small class="pp-mini">O que está incluso</small><ul>' + (o.itens || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        ((o.brindes || []).length || esp ? '<small class="pp-mini ouro">Brinde</small><ul class="brinde">' + (o.brindes || []).concat(esp ? [esp.nome + ' (até ' + curta(esp.ate) + ')'] : []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="pp-preco"><small>Investimento</small><b>' + rs(o.valor) + '</b></div>' +
        '<p class="pp-pag">Reserva de ' + rs(r) + ' (' + reserva + '% via Pix) · saldo de ' + rs(o.valor - r) + ' ' + esc(O.saldoQuando || 'até a semana do casamento') + '</p></div>' +
        (O.rodapeOpcoes ? '<p class="pp-nota">' + esc(O.rodapeOpcoes) + '</p>' : '') + rod() + '</section>';
    });
    // Condições + contato
    var conds = [['Reserva da data', reserva + '% do valor via Pix + assinatura do contrato.'], ['Saldo', (O.saldoQuando || 'até a semana do casamento').replace(/^./, function (c) { return c.toUpperCase(); }) + '.']].concat(O.condicoes || []);
    d += '<section class="pp">' + (esp ? '<p class="pp-eti">Condição especial</p><h2>Para quem fecha <i>até ' + curta(esp.ate) + '.</i></h2>' +
        '<div class="pp-esp"><div><b>' + esc(esp.nome) + '</b><small>' + esc(esp.texto || '') + '</small></div><i>Brinde</i></div>' : '<p class="pp-eti">Condições</p><h2>Como <i>funciona.</i></h2>') +
      '<small class="pp-mini">Condições</small><dl class="pp-conds">' + conds.map(function (c) { return '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (O.validade ? '<p class="pp-nota">Proposta válida até ' + longa(O.validade) + '.</p>' : '') +
      '<div class="pp-cta"><div><b>' + (O.data ? 'Vamos garantir o ' + curta(O.data) + '?' : 'Vamos fazer juntos?') + '</b><small>Me conta qual opção mais combina com vocês e eu envio o contrato.</small></div>' +
      '<div class="pp-contato"><small>WhatsApp</small><b>(19) 99527-3041</b><small>Instagram</small><b>@darzanproducoes</b></div></div>' + rod() + '</section>';
    d += '</div>';
    document.body.insertAdjacentHTML('beforeend', d);
  })();
})();
