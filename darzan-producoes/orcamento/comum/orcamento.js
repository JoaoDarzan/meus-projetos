/* Orçamento Darzan Produções: monta a página a partir de window.ORCAMENTO (no index.html de cada cliente).
   Não precisa mexer aqui para um orçamento novo: copie a pasta "modelo" e troque só os dados. */
(function () {
  var O = window.ORCAMENTO || {};
  var ZAP = '5519995273041';
  var NUVEM = 'https://pub-130031e922ee48738efb8b8f3926986b.r2.dev/';
  var MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  var fotoDir = '../comum/fotos/';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rs(v) { return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function dia(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dataBonita(s) { var d = dia(s); return d.getDate() + ' · ' + MESES[d.getMonth()] + ' · ' + d.getFullYear(); }
  function dataCurta(s) { var d = dia(s); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); }
  function dataLonga(s) { var d = dia(s); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }
  function foto(n) { return /\//.test(n) ? n : fotoDir + n + '.webp'; }
  var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  var vencida = O.validade && dia(O.validade) < hoje;
  var esp = O.especial && !vencida && (!O.especial.ate || new Date(dia(O.especial.ate).getTime() + 864e5) > new Date()) ? O.especial : null;
  var opcoes = O.opcoes || [];
  var sel = Math.max(0, opcoes.findIndex(function (o) { return o.destaque; }));
  var reserva = O.reserva == null ? 20 : O.reserva;

  var zapIcone = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm0-21.6A11.8 11.8 0 0 0 1.9 18L.2 24l6.2-1.6A11.8 11.8 0 1 0 12 .2z"/></svg>';

  function msgZap() {
    var o = opcoes[sel] || {};
    var quem = O.cliente ? ' Somos ' + O.cliente + '.' : '';
    return 'Oi, João!' + quem + ' Vi a proposta do ' + (O.tipo || 'filme').toLowerCase() + ' (' + (O.data ? dataLonga(O.data) : '') + ') e escolhemos a ' +
      'Opção ' + ('0' + (sel + 1)).slice(-2) + ': ' + o.nome + ' (' + rs(o.valor) + '). Como fazemos a reserva da data?';
  }
  function linkZap() { return 'https://wa.me/' + ZAP + '?text=' + encodeURIComponent(msgZap()); }

  /* ---------- Montagem ---------- */
  var h = '';
  // Topo
  var fundo = O.fundo || { video: '../../videos/topo-720.mp4', capa: '../../videos/topo.jpg' };
  h += '<header class="topo"><div class="topo-bg">' +
    (fundo.video ? '<video autoplay muted loop playsinline preload="metadata" poster="' + esc(fundo.capa) + '"><source src="' + esc(fundo.video) + '" type="video/mp4"></video>' : '<img src="' + esc(foto(fundo.capa)) + '" alt="">') +
    '</div><div class="cx marca"><img src="../../img/logo-darzan.svg" alt="Darzan Produções"><span>Proposta<br>' + esc(O.tipo || '') + '</span></div>' +
    '<div class="cx"><p class="rotulo rv">' + esc(O.cliente ? 'Para ' + O.cliente : 'Proposta · ' + (O.tipo || '')) + '</p>' +
    '<h1 class="titulo rv d1">' + (O.titulo || 'O seu dia, <em>em filme</em>') + '</h1>' +
    (O.frase ? '<p class="lead rv d2">' + esc(O.frase) + '</p>' : '') +
    '<div class="chips rv d3">' + (O.ficha || []).map(function (c) { return '<div class="chip"><small>' + esc(c[0]) + '</small><b>' + esc(c[1]) + '</b></div>'; }).join('') + '</div>' +
    '<p class="contagem rv d3" id="contagem"></p>' +
    '<a class="descer" href="#olhar"><i></i>Role para ver a proposta</a></div></header>';

  // Nosso olhar
  var g = O.galeria || [];
  if (g.length) {
    h += '<section id="olhar"><div class="cx"><p class="rotulo rv">Nosso olhar</p><h2 class="h2 rv d1">' + (O.olharTitulo || 'Cada detalhe <em>conta a história.</em>') + '</h2>' +
      (O.olharTexto ? '<p class="lead rv d2">' + esc(O.olharTexto) + '</p>' : '') +
      '<div class="olhar-grid">' + g.map(function (f, i) { return '<figure class="rv f' + (i + 1) + '"><img loading="lazy" src="' + esc(foto(f[0])) + '" alt="' + esc(f[1] || '') + '">' + (f[1] ? '<figcaption>' + esc(f[1]) + '</figcaption>' : '') + '</figure>'; }).join('') +
      '</div></div></section>';
  }

  // Vídeos de exemplo
  var vs = O.videos || [];
  if (vs.length) {
    h += '<section class="videos"><div class="cx"><p class="rotulo rv">Assista</p><h2 class="h2 rv d1">' + (O.videosTitulo || 'Sinta como <em>fica o filme.</em>') + '</h2>' +
      '<p class="lead rv d2">Dê o play com som. É assim que o dia de vocês vai ser contado.</p>' +
      '<div class="vlista rv d2">' + vs.map(function (v, i) {
        var capa = v.capa || (v.nuvem ? NUVEM + v.nuvem + '.jpg' : '');
        return '<button class="vcard" data-v="' + i + '"><img loading="lazy" src="' + esc(capa) + '" alt=""><span>' + esc(v.titulo) + '</span><i class="play"></i></button>';
      }).join('') + '</div></div></section>';
  }

  // Opções
  h += '<section id="opcoes"><div class="cx"><p class="rotulo rv">' + (opcoes.length > 1 ? 'Escolha a sua' : 'A proposta') + '</p><h2 class="h2 rv d1">' +
    (O.opcoesTitulo || (opcoes.length > 1 ? (opcoes.length === 2 ? 'Duas' : opcoes.length) + ' formas de <em>guardar esse dia.</em>' : 'O que <em>vocês recebem.</em>')) + '</h2>' +
    (opcoes.length > 1 ? '<p class="lead rv d2">Toque na que mais combina com vocês. O valor e a mensagem de reserva mudam juntos.</p>' : '') +
    '<div class="opcoes">' + opcoes.map(function (o, i) {
      return '<article class="op rv d' + (i % 3 + 1) + '" data-op="' + i + '" tabindex="0" role="button" aria-pressed="false">' +
        (o.foto ? '<div class="op-foto"><img loading="lazy" src="' + esc(foto(o.foto)) + '" alt="">' + (o.selo ? '<span class="selo">' + esc(o.selo) + '</span>' : '') + '</div>' : '') +
        '<div class="op-corpo"><span class="op-num">OPÇÃO ' + ('0' + (i + 1)).slice(-2) + '</span><h3>' + esc(o.nome) + '</h3>' +
        '<ul>' + (o.itens || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
        ((o.brindes || []).length || esp ? '<div class="brindes">' + (o.brindes || []).map(function (b) { return '<span class="brinde"><b>Brinde</b>' + esc(b) + '</span>'; }).join('') +
          (esp ? '<span class="brinde"><b>Brinde</b>' + esc(esp.nome) + ' (até ' + dataCurta(esp.ate) + ')</span>' : '') + '</div>' : '') +
        '<div class="op-preco"><div><small>Investimento</small><strong>' + rs(o.valor) + '</strong></div><span class="escolher">Escolher</span></div>' +
        (o.nota ? '<p class="op-nota">' + esc(o.nota) + '</p>' : '') + '</div></article>';
    }).join('') + '</div></div></section>';

  // Condição especial
  if (esp) {
    h += '<section style="padding-top:0"><div class="cx"><div class="especial rv">' + (esp.foto ? '<img loading="lazy" src="' + esc(foto(esp.foto)) + '" alt="">' : '') +
      '<div><p class="rotulo">Condição especial</p><h2 class="h2">' + (esp.titulo || 'Para quem fecha <em>até ' + dataCurta(esp.ate) + '.</em>') + '</h2>' +
      '<p class="lead"><b style="color:var(--creme)">' + esc(esp.nome) + '</b> de brinde' + (esp.texto ? '. ' + esc(esp.texto) : '.') + '</p>' +
      '<div class="relogio" id="relogio"></div></div></div></div></section>';
  }

  // Pagamento e como funciona
  var passos = O.passos || [
    ['Escolha a opção', 'Toque na que mais combina com vocês e mande pelo WhatsApp.'],
    ['Reserva da data', reserva + '% do valor via Pix e assinatura do contrato. A data fica só de vocês.'],
    ['O grande dia', 'Eu chego antes, gravo sem atrapalhar e vocês só vivem o momento.'],
    ['Entrega', O.entrega || 'Vídeos editados em 4K, entregues por link.']
  ];
  h += '<section class="videos"><div class="cx pagto"><div><p class="rotulo rv">Como funciona</p><h2 class="h2 rv d1">Simples, <em>do sim ao filme.</em></h2>' +
    '<ol class="passos">' + passos.map(function (p, i) { return '<li class="rv d' + (i % 3 + 1) + '"><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></li>'; }).join('') + '</ol>' +
    '<dl class="conds rv">' + (O.condicoes || []).map(function (c) { return '<div><dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1]) + '</dd></div>'; }).join('') + '</dl></div>' +
    '<aside class="simul rv d2"><p class="rotulo">Sua escolha</p><h3 id="sNome"></h3><div id="sLinhas"></div></aside></div></section>';

  // Final
  h += '<section class="final"><div class="final-bg">' + (O.fotoFinal ? '<img loading="lazy" src="' + esc(foto(O.fotoFinal)) + '" alt="">' : '') + '</div><div class="cx">' +
    '<p class="rotulo rv">Vamos juntos?</p><h2 class="h2 rv d1">' + (O.fraseFinal || 'Vamos garantir <em>o ' + (O.data ? dataCurta(O.data) : 'seu dia') + '?</em>') + '</h2>' +
    '<p class="lead rv d2">Me conta qual opção mais combina com vocês e eu envio o contrato.</p>' +
    (vencida ? '<p class="vencido">Esta proposta venceu em ' + dataLonga(O.validade) + '. Me chama no WhatsApp que eu atualizo para vocês.</p>' : '') +
    '<div class="botoes rv d3"><a class="bt ouro" id="zap2" target="_blank" rel="noopener">' + zapIcone + 'Aceitar pelo WhatsApp</a>' +
    '<button class="bt" id="pdf">Baixar em PDF</button></div>' +
    '<div class="rodape"><img src="../../img/logo-darzan.svg" alt="">Darzan Produções · Videomaker e storymaker · Campinas e região<br>WhatsApp (19) 99527-3041 · <a href="https://instagram.com/darzanproducoes" target="_blank" rel="noopener">@darzanproducoes</a>' +
    (O.validade && !vencida ? '<br>Proposta válida até ' + dataLonga(O.validade) + '.' : '') + '</div></div></section>';

  // Barra e janela
  h += '<div class="barra" id="barra"><div><small id="bNome"></small><b id="bValor"></b></div><a class="bt ouro" id="zap1" target="_blank" rel="noopener">' + zapIcone + 'Reservar</a></div>' +
    '<div class="janela" id="janela"><button class="fechar" aria-label="Fechar">×</button><div id="jConteudo"></div></div>';

  document.getElementById('app').innerHTML = h;

  /* ---------- Interação ---------- */
  function $(s) { return document.querySelector(s); }
  function escolher(i) {
    sel = i;
    document.querySelectorAll('.op').forEach(function (el, k) { el.classList.toggle('sel', k === i); el.setAttribute('aria-pressed', k === i); el.querySelector('.escolher').textContent = k === i ? 'Escolhida ✓' : 'Escolher'; });
    var o = opcoes[i]; if (!o) return;
    var r = Math.round(o.valor * reserva) / 100;
    $('#sNome').textContent = 'Opção ' + ('0' + (i + 1)).slice(-2) + ' · ' + o.nome;
    $('#sLinhas').innerHTML = '<div class="linha"><span>Reserva da data (' + reserva + '% via Pix)</span><b>' + rs(r) + '</b></div>' +
      '<div class="linha"><span>Saldo ' + esc(O.saldoQuando || 'até a semana do casamento') + '</span><b>' + rs(o.valor - r) + '</b></div>' +
      ((o.brindes || []).concat(esp ? [esp.nome] : [])).map(function (b) { return '<div class="linha"><span>' + esc(b) + '</span><b>Brinde</b></div>'; }).join('') +
      '<div class="linha total"><span>Total</span><b>' + rs(o.valor) + '</b></div>';
    $('#bNome').textContent = 'Opção ' + ('0' + (i + 1)).slice(-2) + ' · ' + o.nome;
    $('#bValor').textContent = rs(o.valor);
    var l = linkZap(); $('#zap1').href = l; $('#zap2').href = l;
  }
  document.querySelectorAll('.op').forEach(function (el) {
    el.addEventListener('click', function () { escolher(+el.dataset.op); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(+el.dataset.op); } });
  });
  escolher(sel);

  // Contagem até o dia
  if (O.data) {
    var faltam = Math.round((dia(O.data) - hoje) / 864e5);
    $('#contagem').textContent = faltam > 1 ? 'Faltam ' + faltam + ' dias para o grande dia' : faltam === 1 ? 'É amanhã!' : faltam === 0 ? 'É hoje!' : '';
    if (faltam < 0) $('#contagem').remove();
  }
  // Relógio da condição especial
  if (esp) {
    var fim = dia(esp.ate).getTime() + 864e5 - 1;
    var tic = function () {
      var s = Math.max(0, Math.floor((fim - Date.now()) / 1000));
      $('#relogio').innerHTML = [[Math.floor(s / 86400), 'dias'], [Math.floor(s % 86400 / 3600), 'horas'], [Math.floor(s % 3600 / 60), 'min']]
        .map(function (p) { return '<div><b>' + p[0] + '</b><small>' + p[1] + '</small></div>'; }).join('');
    };
    tic(); setInterval(tic, 30000);
  }

  // Aparecer ao rolar + barra fixa
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  var barra = $('#barra'), topo = $('.topo'), final = $('.final');
  function barraVer() { var t = topo.getBoundingClientRect().bottom < 80, f = final.getBoundingClientRect().top < innerHeight * .55; barra.classList.toggle('on', t && !f); }
  addEventListener('scroll', barraVer, { passive: true }); barraVer();

  // Vídeo em tela cheia
  var jan = $('#janela'), cont = $('#jConteudo');
  function fechar() { jan.classList.remove('on'); cont.innerHTML = ''; }
  document.querySelectorAll('.vcard').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = vs[+b.dataset.v], yt = v.youtube && String(v.youtube).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
      cont.innerHTML = yt ? '<iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1&rel=0" allow="autoplay; fullscreen" allowfullscreen></iframe>'
        : '<video controls autoplay playsinline poster="' + esc(v.capa || NUVEM + v.nuvem + '.jpg') + '" src="' + esc(v.arquivo || NUVEM + v.nuvem + (innerWidth > 900 ? '-1080' : '-720') + '.mp4') + '"></video>';
      jan.classList.add('on');
    });
  });
  jan.addEventListener('click', function (e) { if (e.target === jan || e.target.classList.contains('fechar')) fechar(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  $('#pdf').addEventListener('click', function () { document.querySelectorAll('.rv').forEach(function (el) { el.classList.add('on'); }); setTimeout(function () { print(); }, 150); });
})();
