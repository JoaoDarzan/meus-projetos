/* =====================================================================
   DARZAN PRODUÇÕES · SITE VERSÃO 2
   Os vídeos entram sozinhos da Cloudflare (o robô lista o bucket em /api/videos).
   Cada vídeo vai para uma área pela PASTA no bucket ou pelo NOME do arquivo:
     casamentos/  · nome com "-e-" (casal), casamento, noiv, wedding
     festas/      · aniversario, cha, bebe, revelacao, 15-anos, batizado, infantil
     empresas/    · empresa, institucional, corporativo, clinica, cirurgia, marca
     stories/     · story, stories, reels, vertical
     depoimentos/ · depoimento (vídeo) ou print de conversa (imagem jpg/png/webp)
   Cada vídeo: nome-1080.mp4 + nome-720.mp4 (ou só nome.mp4) + nome.jpg (capa).
   ===================================================================== */
(function () {
  'use strict';
  const WHATS = '5519995273041';
  const BUCKET = 'https://pub-130031e922ee48738efb8b8f3926986b.r2.dev';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const esc = (t = '') => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.8l-10-6.5A1 1 0 0 0 8 5.5Z"/></svg>';
  const SETA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const whats = msg => `https://wa.me/${WHATS}?text=${encodeURIComponent(msg)}`;

  /* ---------- as áreas do site ---------- */
  const AREAS = {
    casamentos: { nome: 'Casamentos', curto: 'Casamento', texto: 'Teaser, filme completo, cerimônia na íntegra e making of. O meu foco e o meu xodó.' },
    festas: { nome: 'Festas e família', curto: 'Festa', texto: 'Aniversários, festas infantis, chá de bebê e chá revelação.' },
    empresas: { nome: 'Empresas e clínicas', curto: 'Empresa', texto: 'Institucional, conteúdo para redes, eventos e clínicas.' },
    stories: { nome: 'Storymaker', curto: 'Stories', texto: 'Vídeos em pé para o celular, prontos no mesmo dia.' }
  };
  const PELO_NOME = [
    ['depoimentos', /depoimento|feedback|print/],
    ['stories', /(^|-)(story|stories|reels?|vertical)(-|$)/],
    ['festas', /anivers|aniver|infantil|(^|-)cha(-|$)|bebe|revela|15-anos|debutante|batizado/],
    ['empresas', /empresa|institucional|corporativ|clinica|cirurgi|plastica|marca|comercial|conteudo/],
    ['casamentos', /-e-|casamento|noiv|wedding|making|teaser|casal|festa/]
  ];
  const FORA = /(^|-)(take|topo|fundo|hero|background)(-|$)/;

  /* nomes bonitos: "davi-e-leticia-making-of-noivo" vira "Davi & Letícia" + "Making of do noivo" */
  const ACENTOS = { leticia: 'letícia', joao: 'joão', vitoria: 'vitória', antonio: 'antônio', lucia: 'lúcia', decoracao: 'decoração', cerimonia: 'cerimônia', integra: 'íntegra', alianca: 'aliança', seria: 'séria', video: 'vídeo', aniversario: 'aniversário', cha: 'chá', revelacao: 'revelação', recepcao: 'recepção', danca: 'dança', emocao: 'emoção', clinica: 'clínica', bebe: 'bebê' };
  const FRASES = [[/^making of noivo$/, 'Making of do noivo'], [/^making of noiva$/, 'Making of da noiva'], [/^(v[ií]deo )?casal$/, 'Vídeo do casal'], [/^melhores momentos festa$/, 'Melhores momentos da festa'], [/^trend alian[cç]a$/, 'Trend da aliança'], [/^teaser oficial$/, 'Teaser oficial']];
  const TECNICO = /^(v\d+|\d{3,4}p?|4k|hd|sd|final|export|render|editado|vertical|horizontal|story|stories|reels?|\d{4})$/;
  const acento = p => ACENTOS[p] || p;
  const maiuscula = t => t.charAt(0).toUpperCase() + t.slice(1);
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  function nomeBonito(stem, area) {
    let n = stem.split('/').pop().toLowerCase();
    let data = '';
    const md = n.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (md) { data = `${MESES[+md[2] - 1] || ''} ${md[1]}`; n = n.replace(md[0], ''); }
    let titulo = '', resto = n;
    const par = n.match(/^(?:casal-)?([a-zà-ú]+)-e-([a-zà-ú]+)(?:-(.*))?$/);
    if (par) { titulo = `${maiuscula(acento(par[1]))} & ${maiuscula(acento(par[2]))}`; resto = par[3] || (n.startsWith('casal-') ? 'casal' : ''); }
    let frase = resto.split(/[-_\s.]+/).filter(p => p && !TECNICO.test(p)).map(acento).join(' ');
    const pronta = FRASES.find(([re]) => re.test(frase));
    frase = pronta ? pronta[1] : maiuscula(frase);
    if (area === 'depoimentos') return { titulo: titulo || 'Cliente Darzan', detalhe: data };
    if (!titulo) return { titulo: /^\d*$/.test(frase.replace(/\s/g, '')) || /^Story/.test(frase) ? '' : frase, detalhe: '' };
    return { titulo, detalhe: frase };
  }
  function areaDe(chave) {
    const pasta = chave.includes('/') ? chave.split('/')[0].toLowerCase() : '';
    if (AREAS[pasta] || pasta === 'depoimentos') return pasta;
    const n = chave.split('/').pop().toLowerCase();
    const achou = PELO_NOME.find(([, re]) => re.test(n));
    return achou ? achou[0] : 'casamentos';
  }
  function prioridade(stem) {
    const n = stem.toLowerCase();
    if (/teaser|filme/.test(n)) return 0;
    if (/casal/.test(n)) return 1;
    if (/making/.test(n)) return 2;
    if (/trend/.test(n)) return 5;
    return 3;
  }
  const url = chave => `${BUCKET}/${chave.split('/').map(encodeURIComponent).join('/')}`;

  /* ---------- lê a lista da Cloudflare e monta os vídeos ---------- */
  async function lerLista() {
    const parar = new AbortController();
    const relogio = setTimeout(() => parar.abort(), 8000);
    try {
      const r = await fetch('/api/videos', { signal: parar.signal, cache: 'no-cache' });
      return r.ok ? await r.json() : { arquivos: [] };
    } catch (e) { return { arquivos: [] }; } finally { clearTimeout(relogio); }
  }
  function montar(dados) {
    const info = dados.info || {};
    const grupos = new Map();
    const prints = [];
    for (const a of dados.arquivos || []) {
      if (!a || !a.nome || a.nome === 'lista.json') continue;
      const ext = (a.nome.match(/\.[^./]+$/) || [''])[0].toLowerCase();
      let stem = a.nome.slice(0, a.nome.length - ext.length);
      if (/^(fotos)\//i.test(a.nome)) continue;
      let q = 0;
      const mq = stem.match(/[-_ ](2160p?|4k|1080p?|720p?|480p?)$/i);
      if (mq) { stem = stem.slice(0, -mq[0].length); q = parseInt(mq[1], 10) || 2160; }
      const g = grupos.get(stem) || { stem, videos: [], capa: '', enviado: '' };
      if (/\.(mp4|m4v|mov|webm)$/.test(ext)) { g.videos.push({ q, nome: a.nome }); if (String(a.enviado) > g.enviado) g.enviado = String(a.enviado); }
      else if (/\.(jpe?g|png|webp)$/.test(ext)) g.capa = url(a.nome);
      grupos.set(stem, g);
    }
    const itens = [];
    for (const g of grupos.values()) {
      const nome = g.stem.split('/').pop().toLowerCase();
      if (!g.videos.length) { if (areaDe(g.stem) === 'depoimentos' && g.capa) prints.push({ img: g.capa, enviado: g.enviado }); continue; }
      if (FORA.test(nome)) continue;
      const peso = v => (v.q === 0 ? 1500 : v.q);
      let vs = g.videos.slice().sort((a, b) => peso(b) - peso(a));
      const leves = vs.filter(v => !(v.q > 1080));
      if (leves.length) vs = leves;
      const fontes = (vs.length > 1 ? [vs[0], vs[vs.length - 1]] : [vs[0]]).map(v => ({ rotulo: v.q >= 2160 ? '4K' : v.q ? `${v.q}p` : 'Original', src: url(v.nome) }));
      const extra = info[g.stem] || info[nome] || {};
      const area = extra.area || areaDe(g.stem);
      const nb = nomeBonito(g.stem, area);
      itens.push({
        stem: g.stem, area, fontes, capa: extra.capa || g.capa, enviado: g.enviado,
        titulo: extra.titulo != null ? extra.titulo : nb.titulo,
        detalhe: extra.detalhe != null ? extra.detalhe : nb.detalhe,
        destaque: !!extra.destaque, ordem: typeof extra.ordem === 'number' ? extra.ordem : null,
        vertical: area === 'stories' || area === 'depoimentos'
      });
    }
    itens.sort((a, b) => {
      if (a.ordem != null || b.ordem != null) return (a.ordem ?? 999) - (b.ordem ?? 999);
      const pa = prioridade(a.stem), pb = prioridade(b.stem);
      if (pa !== pb) return pa - pb;
      return a.enviado < b.enviado ? 1 : -1;
    });
    return { itens, prints };
  }

  /* ---------- janela com o player ---------- */
  let focoAntes = null;
  function abrirJanela(html, classe) {
    const j = $('#janela'), c = $('#janelaConteudo');
    focoAntes = document.activeElement;
    c.className = 'janela__conteudo' + (classe ? ' ' + classe : '');
    c.innerHTML = html;
    j.hidden = false;
    document.body.classList.add('sem-rolar');
    if (window.__lenis) window.__lenis.stop();
    $('.janela__fecha', j).focus({ preventScroll: true });
  }
  function fecharJanela() {
    const j = $('#janela');
    if (j.hidden) return;
    j.hidden = true;
    $('#janelaConteudo').innerHTML = '';
    document.body.classList.remove('sem-rolar');
    if (window.__lenis) window.__lenis.start();
    if (focoAntes) focoAntes.focus({ preventScroll: true });
  }
  function assistir(item) {
    abrirJanela('', item.vertical ? 'vertical' : '');
    const quem = item.titulo || AREAS[item.area]?.curto || 'vídeo';
    Player.criar($('#janelaConteudo'), {
      fontes: item.fontes, capa: item.capa, titulo: [item.titulo, item.detalhe].filter(Boolean).join(' · '),
      whatsapp: whats(`Olá, João! Vi o vídeo "${quem}" no site e queria um orçamento.`)
    });
  }

  /* ---------- desenha as partes ---------- */
  function capaOuNada(item, alt) {
    return item && item.capa ? `<img src="${esc(item.capa)}" alt="${esc(alt || '')}" loading="lazy">` : '';
  }
  function desenharPortas(itens) {
    const ordem = ['casamentos', 'festas', 'empresas', 'stories'];
    $('#portas').innerHTML = ordem.map((a, i) => {
      const daArea = itens.filter(x => x.area === a);
      const n = daArea.length;
      const conta = n ? `${n} ${n === 1 ? 'vídeo' : 'vídeos'}` : 'Em breve';
      return `<button type="button" class="porta${i === 0 ? ' porta--grande' : ''}${n ? '' : ' porta--vazia'}" data-area="${a}">
        ${capaOuNada(daArea[0], AREAS[a].nome)}
        <span class="porta__seta">${SETA}</span>
        <span class="porta__info"><small>${conta}</small><strong>${AREAS[a].nome}</strong><span>${AREAS[a].texto}</span></span>
      </button>`;
    }).join('');
    $$('.porta').forEach(p => p.addEventListener('click', () => { escolherAba(p.dataset.area); irPara('#portfolio'); }));
  }
  function desenharCasos(itens) {
    /* um filme por casal: o melhor de cada (teaser primeiro), até 4 */
    const casos = itens.filter(x => x.destaque);
    for (const x of itens) {
      if (casos.length >= 4) break;
      if (x.area === 'casamentos' && x.titulo && !casos.some(c => c.titulo === x.titulo)) casos.push(x);
    }
    casos.splice(4);
    const lista = $('#casos');
    if (!casos.length) { lista.innerHTML = '<li class="falas__vazio">Os filmes aparecem aqui assim que subirem.</li>'; return; }
    lista.innerHTML = casos.map((c, i) => `<li class="caso">
      <button type="button" data-i="${itens.indexOf(c)}" aria-label="Assistir ${esc(c.titulo)}">
        <span class="caso__num">0${i + 1}</span>
        <span class="caso__nome">${esc(c.titulo).replace('&amp;', '<em>&amp;</em>')}</span>
        <span class="caso__tipo">${esc(c.detalhe || AREAS[c.area].curto)}</span>
      </button>
      <span class="caso__miniatura">${capaOuNada(c, '')}</span>
    </li>`).join('');
    $$('.caso button', lista).forEach(b => b.addEventListener('click', () => assistir(itens[+b.dataset.i])));
  }

  let ITENS = [];
  let abaAtual = 'todas';
  let mostrando = 9;
  function desenharAbas() {
    const naAba = (x, a) => (a === 'todas' ? x.area !== 'depoimentos' && x.area !== 'stories' : x.area === a);
    const conta = a => ITENS.filter(x => naAba(x, a)).length;
    const abas = [['todas', 'Todos'], ['casamentos', 'Casamentos'], ['festas', 'Festas e família'], ['empresas', 'Empresas'], ['stories', 'Stories']];
    $('#abas').innerHTML = abas.map(([a, rot]) => `<button type="button" class="aba" role="tab" data-aba="${a}" aria-selected="${a === abaAtual}">${rot}<small>${conta(a)}</small></button>`).join('');
    $$('.aba').forEach(b => b.addEventListener('click', () => escolherAba(b.dataset.aba)));
  }
  function escolherAba(a) {
    abaAtual = a; mostrando = 9;
    $$('.aba').forEach(b => b.setAttribute('aria-selected', String(b.dataset.aba === a)));
    desenharGrade();
  }
  function desenharGrade() {
    const lista = ITENS.filter(x => (abaAtual === 'todas' ? x.area !== 'depoimentos' && x.area !== 'stories' : x.area === abaAtual));
    const grade = $('#grade');
    if (!lista.length) {
      grade.innerHTML = `<p class="grade__vazio"><em>Em breve.</em><br>Os vídeos de ${esc((AREAS[abaAtual] || {}).nome || 'trabalhos').toLowerCase()} estão sendo separados.</p>`;
    } else {
      grade.innerHTML = lista.slice(0, mostrando).map(x => `<button type="button" class="cartao${x.vertical ? ' cartao--vertical' : ''}" data-i="${ITENS.indexOf(x)}">
        <span class="cartao__img">${capaOuNada(x, x.titulo)}<span class="cartao__play">${PLAY}</span></span>
        <span class="cartao__legenda"><strong>${esc(x.titulo || AREAS[x.area].curto)}</strong><small>${esc(x.detalhe || AREAS[x.area].curto)}</small></span>
      </button>`).join('') + (lista.length > mostrando ? `<div class="mais" style="grid-column:1/-1"><button type="button" class="botao botao--escuro" id="verMais">Ver mais ${lista.length - mostrando}</button></div>` : '');
    }
    $$('.cartao', grade).forEach(b => b.addEventListener('click', () => assistir(ITENS[+b.dataset.i])));
    const mais = $('#verMais');
    if (mais) mais.addEventListener('click', () => { mostrando += 9; desenharGrade(); });
  }
  function desenharFalas(itens, prints) {
    const videos = itens.filter(x => x.area === 'depoimentos');
    const falas = $('#falas');
    const partes = [];
    prints.forEach((p, i) => partes.push(`<figure class="fala fala--print" style="--giro:${[-1.6, 1.2, -.8, 1.8][i % 4]}deg" data-print="${esc(p.img)}"><img src="${esc(p.img)}" alt="Mensagem de cliente elogiando o trabalho" loading="lazy"></figure>`));
    videos.forEach(v => partes.push(`<figure class="fala fala--video" data-i="${ITENS.indexOf(v)}">
      <span class="cartao__img">${capaOuNada(v, '')}<span class="cartao__play">${PLAY}</span></span>
      <figcaption>Depoimento em vídeo${v.detalhe ? ' · ' + esc(v.detalhe) : ''}</figcaption></figure>`));
    falas.innerHTML = partes.length ? partes.join('') : '<p class="falas__vazio">Os depoimentos e prints das conversas entram aqui.</p>';
    $$('.fala--print', falas).forEach(f => f.addEventListener('click', () => abrirJanela(`<img src="${esc(f.dataset.print)}" alt="Mensagem de cliente">`, 'foto')));
    $$('.fala--video', falas).forEach(f => f.addEventListener('click', () => assistir(ITENS[+f.dataset.i])));
  }

  /* ---------- vídeo da abertura ---------- */
  function videoAbertura() {
    const caixa = $('#aberturaVideo');
    const c = navigator.connection;
    const fraca = !!c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ''));
    const pequeno = window.matchMedia('(max-width: 760px)').matches;
    const src = fraca || pequeno ? '/videos/topo-720.mp4' : '/videos/topo-1080.mp4';
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'auto', src });
    v.setAttribute('playsinline', '');
    v.poster = '/videos/topo.jpg';
    v.addEventListener('playing', () => v.classList.add('toca'), { once: true });
    caixa.append(v);
    v.play().catch(() => { });
  }

  /* ---------- rolagem, menu e surgir ---------- */
  function irPara(alvo) {
    const el = typeof alvo === 'string' ? $(alvo) : alvo;
    if (!el) return;
    const topo = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--topo'), 10) || 70;
    if (window.__lenis) window.__lenis.scrollTo(el, { offset: -topo + 1 });
    else window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - topo + 1, behavior: 'smooth' });
  }
  function preparar() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    $('#ano').textContent = new Date().getFullYear();
    $$('.js-whats').forEach(a => { a.href = whats(a.dataset.msg || 'Olá, João!'); a.target = '_blank'; a.rel = 'noopener'; });

    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.Lenis && !reduz) {
      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      window.__lenis = lenis;
      const quadro = t => { lenis.raf(t); requestAnimationFrame(quadro); };
      requestAnimationFrame(quadro);
    }
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2 || !$(id)) return;
      e.preventDefault();
      document.body.classList.remove('menu-aberto');
      $('#abreMenu').setAttribute('aria-expanded', 'false');
      irPara(id);
    }));
    $('#abreMenu').addEventListener('click', () => {
      const aberto = document.body.classList.toggle('menu-aberto');
      $('#abreMenu').setAttribute('aria-expanded', String(aberto));
    });
    const topo = $('#topo');
    const aoRolar = () => {
      topo.classList.toggle('rolou', scrollY > 30);
      document.body.classList.toggle('passou-abertura', scrollY > innerHeight * 0.6);
    };
    addEventListener('scroll', aoRolar, { passive: true });
    aoRolar();

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: 0.15 });
      $$('.surge').forEach(el => io.observe(el));
    } else $$('.surge').forEach(el => el.classList.add('visto'));

    $$('#janela [data-fecha]').forEach(b => b.addEventListener('click', fecharJanela));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharJanela(); });

    videoAbertura();
    requestAnimationFrame(() => setTimeout(() => $('#inicio').classList.add('pronta'), 80));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    preparar();
    desenharPortas([]); desenharCasos([]); desenharAbas(); desenharGrade(); desenharFalas([], []);
    const { itens, prints } = montar(await lerLista());
    ITENS = itens;
    desenharPortas(itens); desenharCasos(itens); desenharAbas(); desenharGrade(); desenharFalas(itens, prints);
  });
})();
