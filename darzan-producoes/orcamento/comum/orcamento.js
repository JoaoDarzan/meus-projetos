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
  var num = 0; function eti(t) { num++; return '<p class="eti rv"><span class="n">' + dd(num) + '</span>— ' + esc(t) + '</p>'; }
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

  // 1. Topo em vídeo
  h += '<header class="topo"><div class="topo-bg">' +
    (fundo.video ? '<video autoplay muted loop playsinline preload="auto" poster="' + esc(fundo.capa) + '"><source src="' + esc(fundo.video) + '" type="video/mp4"></video>' : '<img src="' + esc(foto(fundo.capa)) + '" alt="">') +
    '</div><div class="cx barra-topo"><img src="../comum/logo-branco.svg" alt="Darzan Produções"><span class="rec">Proposta</span></div>' +
    '<div class="cx topo-txt"><p class="eti rv">' + esc(O.cliente ? 'Para ' + O.cliente + ' · ' + (O.tipo || '') : (O.tipo || 'Proposta')) + '</p>' +
    '<h1 class="h1 rv d1">' + (O.titulo || 'O seu dia, <i>em filme.</i>') + '</h1>' +
    '<div class="ficha rv d2">' + (O.ficha || []).map(function (c) { return '<div><small>' + esc(c[0]) + '</small><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div></div></header>';

  // 2. A proposta + detalhes
  var faltam = O.data ? Math.round((dia(O.data) - hoje) / 864e5) : -1;
  h += '<section><div class="cx resumo-grid"><div>' + eti('A proposta') + '<h2 class="h2 rv d1">' + (O.chamada || esc(O.frase || '')) + '</h2>' +
    (O.texto ? '<p class="sub rv d2">' + esc(O.texto) + '</p>' : '') + '</div>' +
    (faltam > 0 ? '<div class="dias rv d2">' + faltam + '<small>dias para o ' + porExtenso(O.data) + '. Cada um deles conta.</small></div>' : '') +
    '</div>' + ((O.galeria || []).length ? '<div class="tira rv d2">' + O.galeria.map(function (f) { return '<figure><img loading="lazy" src="' + esc(foto(f)) + '" alt=""></figure>'; }).join('') + '</div>' : '') + '</section>';

  // 3. Vídeos
  if (vids.length) {
    h += '<section class="preto" id="videos"><div class="cx"><div class="cab lado">' + '<div>' + eti('Assista') + '<h2 class="h2 rv d1">Veja como <i>fica o filme.</i></h2></div>' +
      '<p class="sub rv d2">Filmes de casais que já viveram esse dia com a gente. Ative o som.</p></div>' +
      '<div class="palco rv"><video id="palco" autoplay muted loop playsinline preload="metadata" poster="' + esc(capa(vids[0])) + '" src="' + esc(src(vids[0])) + '"></video>' +
      '<button class="som" id="som">' + ICO.somOff + '<span>Ativar som</span></button><span class="palco-nome" id="palcoNome">' + esc(vids[0].titulo) + '</span></div>' +
      '<div class="lista-v rv">' + vids.map(function (v, i) { return '<button class="mini' + (i ? '' : ' on') + '" data-i="' + i + '"><img loading="lazy" src="' + esc(capa(v)) + '" alt=""><span>' + esc(v.titulo) + '</span></button>'; }).join('') + '</div>' +
      (verts.length ? '<div class="verticais"><p class="eti rv">Para os stories e depoimentos</p><div class="verticais-l rv">' +
        verts.map(function (v, i) { return '<button class="vert" data-v="' + i + '"><img loading="lazy" src="' + esc(capa(v)) + '" alt=""><i class="play"></i><span>' + esc(v.titulo) + '</span></button>'; }).join('') + '</div></div>' : '') +
      '</div></section>';
  }

  // 4. Quem vai filmar
  var Q = O.quem || {};
  h += '<section><div class="cx"><div class="quem"><div class="quem-fotos rv"><figure class="a"><img loading="lazy" src="' + esc(foto(Q.foto1 || 'joao-gimbal')) + '" alt="João Darzan filmando com estabilizador"></figure>' +
    '<figure class="b"><img loading="lazy" src="' + esc(foto(Q.foto2 || 'joao-camera')) + '" alt="João Darzan com a câmera numa festa"></figure></div>' +
    '<div>' + eti('Quem vai filmar') + '<h2 class="h2 rv d1">Prazer, <i>João Darzan.</i></h2>' +
    '<p class="sub rv d2">' + esc(Q.texto || 'Videomaker e storymaker em Campinas e região. Eu chego antes, filmo sem atrapalhar e conto o dia de vocês do jeito que ele foi: com calma, verdade e cara de cinema.') + '</p>' +
    '<ul class="fatos rv d3">' + (Q.fatos || [['Formato', 'Vídeos em 4K'], ['Entrega', 'Por link, para guardar e postar'], ['Equipe', 'Câmera + celular com estabilizador'], ['Atende', 'Campinas e região']])
      .map(function (f) { return '<li><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></li>'; }).join('') + '</ul></div></div>' +
    '<figure class="larga rv"><img loading="lazy" src="' + esc(foto(Q.larga || 'joao-bastidores-2')) + '" alt="Bastidores de uma gravação"></figure></div></section>';

  // 5. Opções
  var nOp = opcoes.length;
  h += '<section class="cinza" id="opcoes"><div class="cx"><div class="cab lado"><div>' + eti(nOp > 1 ? 'Escolha a sua' : 'O que está incluso') +
    '<h2 class="h2 rv d1">' + (O.opcoesTitulo || (nOp > 1 ? (nOp === 2 ? 'Duas' : nOp) + ' formas de <i>guardar esse dia.</i>' : 'Tudo o que <i>vocês recebem.</i>')) + '</h2></div>' +
    (nOp > 1 ? '<p class="sub rv d2">Toque na opção que mais combina com vocês. O valor e a mensagem de reserva mudam juntos.</p>' : '') + '</div>' +
    '<div class="opcoes">' + opcoes.map(function (o, i) {
      var brs = (o.brindes || []).map(function (b) { return [b, 'Brinde']; });
      if (esp) brs.push([esp.nome, 'Até ' + curta(esp.ate)]);
      return '<article class="op rv d' + (i % 3 + 1) + '" data-op="' + i + '" tabindex="0" role="radio" aria-checked="false">' +
        (o.foto ? '<div class="op-foto"><img loading="lazy" src="' + esc(foto(o.foto)) + '" alt=""></div>' : '') +
        '<div class="op-corpo"><div class="op-top"><span class="eti"><span class="n">' + dd(i + 1) + '</span>— Opção</span>' + (o.selo ? '<span class="selo">' + esc(o.selo) + '</span>' : '') +
        '<span class="marca-op">' + ICO.ok + '</span></div><h3>' + esc(o.nome) + '</h3><ul>' +
        (o.itens || []).map(function (t) { return '<li>' + ICO.ok + '<span>' + esc(t) + '</span></li>'; }).join('') +
        brs.map(function (b) { return '<li class="brinde">' + ICO.mais + '<span>' + esc(b[0]) + '</span><em>' + esc(b[1]) + '</em></li>'; }).join('') +
        '</ul><div class="op-preco"><div><small>Investimento</small><strong>' + rs(o.valor) + '</strong></div>' +
        '<span class="parc">Reserva de ' + rs(Math.round(o.valor * reserva) / 100) + '<br>e o resto depois</span></div></div></article>';
    }).join('') + '</div></div></section>';

  // 6. Condição especial
  if (esp) {
    h += '<section class="preto"><div class="cx esp">' + (esp.foto ? '<div class="esp-foto rv"><img loading="lazy" src="' + esc(foto(esp.foto)) + '" alt=""></div>' : '') +
      '<div class="esp-txt">' + eti('Condição especial') + '<h2 class="h2 rv d1">' + (esp.titulo || 'Fechando até ' + curta(esp.ate) + ', <i>ganha mais.</i>') + '</h2>' +
      '<p class="sub rv d2"><b style="color:#fff">' + esc(esp.nome) + '</b> de presente. ' + esc(esp.texto || '') + '</p>' +
      '<div class="relogio rv d3" id="relogio" aria-live="off"></div></div></div></section>';
  }

  // 7. Investimento
  var passos = O.passos || [
    ['Vocês escolhem', 'Tocam na opção e mandam pelo WhatsApp.'],
    ['Reserva da data', reserva + '% via Pix e assinatura do contrato. A data fica só de vocês.'],
    ['O grande dia', 'Eu chego antes, filmo sem atrapalhar. Vocês só vivem.'],
    ['Entrega', O.entrega || 'Vídeos editados em 4K, por link.']
  ];
  h += '<section><div class="cx inv"><div>' + eti('Como funciona') + '<h2 class="h2 rv d1">Do sim <i>ao filme.</i></h2>' +
    '<ol class="passos rv d2" style="margin-top:40px">' + passos.map(function (p) { return '<li><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ol>' +
    '<dl class="conds rv">' + (O.condicoes || []).map(function (c, i, a) { return '<div' + (i === a.length - 1 && a.length % 2 ? ' class="full"' : '') + '><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
    '<aside class="resumo-v rv d2"><p class="eti" style="color:var(--cinza-esc)">Sua escolha</p><h3 id="sNome"></h3><div id="sLinhas"></div>' +
    '<a class="bt cheio" style="background:#fff;color:var(--tinta)" id="zap3" target="_blank" rel="noopener">' + ICO.zap + 'Reservar a data</a></aside></div></section>';

  // 8. Final
  h += '<section class="final"><div class="final-bg">' + (O.fotoFinal !== '' ? '<img loading="lazy" src="' + esc(foto(O.fotoFinal || 'joao-bastidores-1')) + '" alt="">' : '') + '</div><div class="cx">' +
    '<h2 class="h2 rv">' + (O.fraseFinal || 'Vamos garantir <i>o ' + (O.data ? curta(O.data) : 'seu dia') + '?</i>') + '</h2>' +
    '<p class="sub rv d1">Me conta qual opção combina com vocês e eu envio o contrato.</p>' +
    (vencida ? '<p class="vencido">Esta proposta venceu em ' + longa(O.validade) + '. Me chama no WhatsApp que eu atualizo para vocês.</p>' : '') +
    '<div class="botoes rv d2"><a class="bt cheio" id="zap2" target="_blank" rel="noopener">' + ICO.zap + 'Aceitar pelo WhatsApp</a><button class="bt vazio" id="pdf">Baixar em PDF</button></div>' +
    '<div class="rodape"><img src="../comum/logo-branco.svg" alt=""><span>Darzan Produções · Campinas e região</span><span>WhatsApp (19) 99527-3041</span>' +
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
    $('#sNome').textContent = nomeOp(i);
    $('#sLinhas').innerHTML = '<div class="lin"><span>Reserva (' + reserva + '% via Pix)</span><b>' + rs(r) + '</b></div>' +
      '<div class="lin"><span>Saldo ' + esc(O.saldoQuando || 'até a semana do casamento') + '</span><b>' + rs(o.valor - r) + '</b></div>' +
      (o.brindes || []).concat(esp ? [esp.nome] : []).map(function (b) { return '<div class="lin"><span>' + esc(b) + '</span><b>Brinde</b></div>'; }).join('') +
      '<div class="lin total"><span>Total</span><b>' + rs(o.valor) + '</b></div>';
    $('#bNome').textContent = nomeOp(i); $('#bValor').textContent = rs(o.valor);
    var l = linkZap(); ['#zap1', '#zap2', '#zap3'].forEach(function (s) { $(s).href = l; });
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

  // Palco de vídeos
  var palco = $('#palco');
  if (palco) {
    var som = $('#som');
    function rotuloSom() { som.innerHTML = (palco.muted ? ICO.somOff + '<span>Ativar som</span>' : ICO.somOn + '<span>Som ligado</span>'); }
    som.addEventListener('click', function () { palco.muted = !palco.muted; if (!palco.muted) { palco.currentTime = 0; palco.play(); } rotuloSom(); });
    document.querySelectorAll('.mini').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = vids[+b.dataset.i];
        document.querySelectorAll('.mini').forEach(function (m) { m.classList.toggle('on', m === b); });
        palco.poster = capa(v); palco.src = src(v, innerWidth > 1000); palco.muted = false; palco.play().catch(function () { palco.muted = true; palco.play(); rotuloSom(); });
        $('#palcoNome').textContent = v.titulo; rotuloSom();
      });
    });
    // pausa quando sai da tela (economiza internet)
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) palco.play().catch(function () {}); else palco.pause(); }); }, { threshold: .2 }).observe(palco);
  }

  // Verticais em tela cheia
  var jan = $('#janela'), cont = $('#jConteudo');
  function fechar() { jan.classList.remove('on'); cont.innerHTML = ''; }
  document.querySelectorAll('.vert').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = verts[+b.dataset.v], yt = v.youtube && String(v.youtube).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
      cont.innerHTML = yt ? '<iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1&rel=0" allow="autoplay; fullscreen" allowfullscreen></iframe>'
        : '<video controls autoplay playsinline poster="' + esc(capa(v)) + '" src="' + esc(src(v)) + '"></video>';
      if (palco) palco.pause();
      jan.classList.add('on');
    });
  });
  jan.addEventListener('click', function (e) { if (e.target === jan || e.target.classList.contains('fechar')) fechar(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  // Aparecer ao rolar + barra fixa
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  var barra = $('#barra'), topo = $('.topo'), fim2 = $('.final'), inv = $('.resumo-v');
  function barraVer() {
    var a = topo.getBoundingClientRect().bottom < 60, b = fim2.getBoundingClientRect().top < innerHeight * .7;
    var r = inv.getBoundingClientRect(), c = r.top < innerHeight && r.bottom > 0;
    barra.classList.toggle('on', a && !b && !c);
  }
  addEventListener('scroll', barraVer, { passive: true }); barraVer();

  $('#pdf').addEventListener('click', function () { document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('on'); }); setTimeout(print, 150); });
})();
