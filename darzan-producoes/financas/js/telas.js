(function (A) {
  const u = A.u, c = A.c, db = A.db;
  const ui = A.ui = { jseg: 'quadro', jano: '', rvfil: 'banco', rvq: '', rvsel: new Set(), view: 'inicio', mes: null, fseg: 'extrato', rseg: 'mes', tfil: 'todas', efil: 'Todos', filtro: 'tudo', q: '', cartao: null, oculto: false };
  try { ui.oculto = localStorage.getItem('df-oculto') === '1'; } catch (e) { /* sem armazenamento */ }
  const R = {}, DEPOIS = {};
  const $ = id => document.getElementById(id);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= peças ================= */
  const pill = () => {
    const ms = c.meses(), i = ms.indexOf(ui.mes);
    return `<div class="mpill"><button type="button" data-a="mes" data-d="-1" aria-label="Mês anterior" ${i <= 0 ? 'disabled' : ''}>${u.svg('chevron-left')}</button><button type="button" class="mnome" data-a="escolherMes" aria-haspopup="dialog" aria-label="Escolher o mês (agora: ${u.esc(u.nomeMes(ui.mes))} de ${ui.mes.slice(0, 4)})">${u.nomeMes(ui.mes)}${ui.mes.slice(0, 4) !== u.hoje().slice(0, 4) ? ' ' + ui.mes.slice(2, 4) : ''}</button><button type="button" data-a="mes" data-d="1" aria-label="Próximo mês" ${i >= ms.length - 1 ? 'disabled' : ''}>${u.svg('chevron-right')}</button></div>`;
  };
  /* fora do início: voltar (um passo, até chegar no início) e a casinha (direto para o início). No início não tem nenhum dos dois */
  const bar = (titulo, voltar, comMes = true) => `<header class="bar"><button class="back menub" type="button" data-a="menu" aria-label="Abrir o menu">${u.svg('menu')}</button>${ui.view !== 'inicio' ? `<span class="navb"><button class="back" type="button" data-a="voltar" aria-label="Voltar">${u.svg('chevron-left')}</button><button class="back casa" type="button" data-a="go" data-v="inicio" aria-label="Ir para o início">${u.svg('house')}</button></span>` : ''}<h1>${titulo}</h1>${comMes ? pill() : ''}</header>`;
  const seg = (nome, atual, ops) => `<div class="seg" role="group">${ops.map(([k, n]) => `<button type="button" data-a="seg" data-s="${u.esc(nome)}" data-v="${u.esc(k)}" aria-pressed="${atual === k}">${n}</button>`).join('')}</div>`;
  const vazio = (icone, txt, botao) => `<div class="vazio">${u.ti(icone, 'lg')}<span>${txt}</span>${botao || ''}</div>`;
  /* dia + horário da compra (o horário vem do banco e não se mexe à mão) */
  const quandoL = l => u.dm(l.data) + (c.hora(l) ? ' às ' + c.hora(l) : '');
  function linhaL(l) {
    const renda = l.grupo === 'Renda' || (l.grupo === 'Reembolso' && l.valor > 0), ic = c.icone(l.cat, l.sub);
    const meta = [l.sub || l.cat, l.banco + (l.tipo === 'cartão' ? ' (cartão)' : ''), quandoL(l)].filter(Boolean).map(x => `<span>${u.esc(x)}</span>`).join('<span>·</span>');
    return `<button type="button" class="it btn" data-a="editL" data-id="${u.esc(l.id)}">${u.ti(ic)}<div style="min-width:0"><div class="t">${u.esc(u.cap(l.desc))}</div><div class="m">${meta}${l.parcela ? `<span>· ${u.esc(l.parcela)}</span>` : ''}${l.status === 'Previsto' ? '<span class="prev">previsto</span>' : ''}${l.grupo === 'Reembolso' ? '<span class="prev">reembolso</span>' : ''}</div></div><div class="v num ${renda ? 'c-in' : ''}">${l.valor > 0 ? '+ ' : l.valor < 0 ? '− ' : ''}${u.brl(Math.abs(l.valor))}</div></button>`;
  }
  /* "Para onde foi": pizza com as 6 categorias que mais gastaram (o resto junto, que abre mostrando as de dentro), a porcentagem
     dentro das fatias grandes e a lista ao lado. Passar o mouse ou tocar destaca a fatia (ela sai um pouco do círculo); tocar abre as subcategorias */
  /* cores bem diferentes entre si (pedido do João, 10/12: os tons de azul se confundiam); testadas para quem não enxerga vermelho/verde */
  const CAT_COR = ['#75aadb', '#f0c060', '#c2553f', '#7fd6bd', '#8a6fd1', '#e9eef5'];
  function ondeFoi(r) {
    if (!r.cats.length) return '';
    const tot = u.sum(r.cats, x => x.valor) || 1, top = r.cats.slice(0, 6), resto = r.cats.slice(6);
    const fatias = top.map((x, i) => Object.assign({ cor: CAT_COR[i] }, x));
    if (resto.length) fatias.push({ cat: 'Outras', valor: u.r2(u.sum(resto, x => x.valor)), cor: '#5b6b85', outras: resto });
    const aberta = ui.cexp && fatias.find(f => f.cat === ui.cexp);
    const mAnt = u.addMes(r.m, -1), ant = c.resumo(mAnt), nAnt = u.nomeMes(mAnt).toLowerCase(), d = u.r2(r.saiu - ant.saiu);
    const cmp = ant.saiu > 0 ? (Math.abs(d) < 1 ? `igual a ${nAnt}` : `<span class="${d > 0 ? 'c-out' : 'c-in'}">${u.brl(Math.abs(d))} ${d > 0 ? 'a mais' : 'a menos'}</span> que ${nAnt}`) : '';
    /* anel igual ao de app de investimento: cada categoria é um pedaço do anel, com um respiro entre eles; no meio, o total (ou a categoria aberta) */
    const R0 = 80, SW = 20, C = 2 * Math.PI * R0, gap = fatias.length > 1 ? 3 : 0;
    let acc = 0;
    const fat = fatias.map(f => {
      const pc = f.valor / tot, len = Math.max(pc * C - gap, 1.2), off = -acc, /* o anel começa às 12h (grupo girado -90°): nenhuma fatia passa pelo ponto de início e é cortada */ meio = -Math.PI / 2 + (acc + len / 2) / C * 2 * Math.PI; acc += pc * C;
      /* a porcentagem de todas as categorias, do lado de fora do anel, discreta (sem sombra) */
      const RL = R0 + SW / 2 + 9, cx = Math.cos(meio), al = cx > .35 ? 'start' : cx < -.35 ? 'end' : 'middle';
      const rot = `<text class="pzp${aberta === f ? ' on' : ''}" x="${(100 + RL * cx).toFixed(1)}" y="${(100 + RL * Math.sin(meio)).toFixed(1)}" dominant-baseline="central" style="text-anchor:${al}">${pc < .01 ? '<1' : Math.round(pc * 100)}%</text>`;
      /* área de toque invisível em cada pedaço: um "gomo" de verdade (caminho), mais largo que o anel. Antes era um círculo tracejado,
         e o navegador conferia o mouse ignorando o tracejado: passando sobre um pedaço, acendia outro e voltava (pedido do João, 10/12) */
      const a0 = -Math.PI / 2 + (acc - pc * C) / C * 2 * Math.PI, a1 = Math.min(-Math.PI / 2 + acc / C * 2 * Math.PI, a0 + 2 * Math.PI - 0.01), ri = R0 - 22, re = R0 + 22, grande = a1 - a0 > Math.PI ? 1 : 0;
      const pt = (r, a) => `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
      const hit = `<path class="fhit" d="M${pt(re, a0)}A${re} ${re} 0 ${grande} 1 ${pt(re, a1)}L${pt(ri, a1)}A${ri} ${ri} 0 ${grande} 0 ${pt(ri, a0)}Z" fill="transparent" data-a="abreCat" data-v="${u.esc(f.cat)}"><title>${u.esc(f.cat)}: ${u.pct(pc)}</title></path>`;
      return { rot, hit, forma: `<circle class="fat${aberta === f ? ' on' : ''}" cx="100" cy="100" r="${R0}" fill="none" style="stroke:${f.cor}" stroke-width="${SW}" stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" data-a="abreCat" data-v="${u.esc(f.cat)}"><title>${u.esc(f.cat)}: ${u.brl(f.valor)} (${u.pct(pc)})</title></circle>` };
    });
    const centro = aberta
      ? `<text class="dc1" x="100" y="80">${u.esc(aberta.cat.length > 18 ? aberta.cat.slice(0, 17) + '…' : aberta.cat)}</text><text class="dc2 num" x="100" y="104">${u.brl(aberta.valor)}</text><text class="dc3" x="100" y="124">${u.pct(aberta.valor / tot)} do mês</text>`
      : `<text class="dc1" x="100" y="80">Saiu em ${u.esc(u.nomeMes(r.m).toLowerCase())}</text><text class="dc2 num" x="100" y="104">${u.brl(r.saiu)}</text><text class="dc3" x="100" y="124">${r.cats.length} categoria${r.cats.length > 1 ? 's' : ''}</text>`;
    /* os lançamentos da categoria aberta (os mais recentes primeiro) */
    const lancsDe = f => c.doMes(r.m).filter(l => c.ehGasto(l) && (l.cat || 'Outros') === f.cat).sort((a, b) => a.data < b.data ? 1 : -1);
    const subs = f => f.outras ? f.outras.map(x => [x.cat, x.valor]) : Object.entries(f.subs || {}).map(([k, v]) => [k, u.r2(v)]).sort((a, b) => b[1] - a[1]);
    return `<div class="ondefoi${aberta ? ' foco' : ''}"><div class="ofh">${cmp ? `<small class="ofcmp">${cmp}</small>` : ''}</div>
      <div class="ofcorpo"><div class="pizza donut"><svg viewBox="-24 -16 248 232" role="img" aria-label="Gastos por categoria: ${u.esc(fatias.map(f => `${f.cat} ${u.pct(f.valor / tot)}`).join(', '))}">
        <g class="pzg"><circle class="dtrilho" cx="100" cy="100" r="${R0}" fill="none" stroke-width="${SW}"/><g transform="rotate(-90 100 100)">${fat.map(x => x.forma).join('')}</g>${fat.map(x => x.rot).join('')}${centro}${fat.map(x => x.hit).join('')}${aberta ? `<circle class="fmeio" cx="100" cy="100" r="${R0 - SW / 2 - 2}" fill="transparent" data-a="abreCat" data-v="${u.esc(aberta.cat)}"><title>Voltar ao total</title></circle>` : ''}</g></svg></div>
      <div class="ofl">${fatias.map(f => `<button type="button" class="catl${aberta === f ? ' on' : ''}" data-a="abreCat" data-v="${u.esc(f.cat)}" aria-expanded="${aberta === f}"><i style="background:${f.cor}"></i><span class="n">${u.esc(f.cat)}</span><b class="num">${u.brl(f.valor)}</b><small class="num">${u.pct(f.valor / tot)}</small></button>${aberta === f ? (() => { const ss = subs(f), m2 = Math.max(...ss.map(x => x[1]), 1); return `<div class="ofsubs">${ss.map(([k, v]) => `<div class="ofsub"><span>${u.esc(k === '—' ? 'Sem subcategoria' : k)}</span><b class="num">${u.brl(v)}</b><em><i style="width:${v / m2 * 100}%;background:${f.cor}"></i></em></div>`).join('')}${f.outras ? '' : (() => { const ls = lancsDe(f); return `<div class="oflancs">${ls.slice(0, 8).map(l => `<button type="button" class="ofl1" data-a="editL" data-id="${u.esc(l.id)}"><span class="d">${u.dm(l.data)}</span><span class="t">${u.esc(u.cap(l.desc))}<small>${u.esc(l.sub || 'sem subcategoria')}${l.tipo === 'cartão' ? ' · cartão' : ''}${l.status === 'Previsto' ? ' · previsto' : ''}</small></span><b class="num">${u.brl(Math.abs(l.valor))}</b></button>`).join('')}</div><button type="button" class="chip mini" data-a="filtroCat" data-v="${u.esc(f.cat)}">${u.svg('search')}${ls.length > 8 ? `Ver os ${ls.length} lançamentos` : 'Ver no extrato'}</button>`; })()}</div>`; })() : ''}`).join('')}<div class="tot-row"><span>Total que saiu</span><b class="num c-out">${u.brl(r.saiu)}</b></div></div></div></div>`;
  }
  /* passar o mouse ou o dedo numa linha da lista acende a fatia dela (e o contrário) */
  (() => {
    const alvo = el => el && el.closest && el.closest('.ondefoi .fat, .ondefoi .fhit, .ondefoi .catl');
    const acender = (box, cat) => { if (!box) return; box.querySelectorAll('.fat').forEach(x => x.classList.toggle('quente', !!cat && x.dataset.v === cat)); box.querySelectorAll('.catl').forEach(x => x.classList.toggle('quente', !!cat && x.dataset.v === cat)); box.classList.toggle('mira', !!cat); };
    document.addEventListener('pointerover', e => { const a = alvo(e.target); if (a) acender(a.closest('.ondefoi'), a.dataset.v); });
    document.addEventListener('pointerout', e => { const a = alvo(e.target); if (a && !alvo(e.relatedTarget)) acender(a.closest('.ondefoi'), null); });
  })();

  function anel(p, tam, esp, cor) { const r = (tam - esp) / 2, cf = 2 * Math.PI * r; return `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}"><circle cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="${esp}"/><circle class="rg" cx="${tam / 2}" cy="${tam / 2}" r="${r}" fill="none" stroke="${cor}" stroke-width="${esp}" stroke-linecap="round" stroke-dasharray="${cf}" stroke-dashoffset="${cf}" data-off="${cf * (1 - Math.min(Math.max(p, 0), 1))}"/></svg>`; }
  const foto = () => window.FOTO_JOAO ? `<img class="ava" src="${window.FOTO_JOAO}" alt="">` : `<span class="ava" style="display:grid;place-items:center;background:linear-gradient(135deg,#ffe08a,#c98a2a);color:#3a2500;font-weight:800">JD</span>`;
  /* botão "Lembrar no WhatsApp" (abre o WhatsApp com a mensagem pronta; você confere e envia) */
  const WA_LOGO = '<svg class="wlogo" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 01-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 012.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0012.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 005.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z"/></svg>';
  const botaoWhats = (j, valor, venc, mini) => {
    const link = j && c.linkWhats(j, valor, venc);
    if (link) return `<a class="whats${mini ? ' mini' : ''}" href="${u.esc(link)}" target="_blank" rel="noopener noreferrer">${WA_LOGO}${mini ? 'Lembrar' : 'Lembrar no WhatsApp'}</a>`;
    return j && !mini ? `<button type="button" class="whats sem" data-a="editJ" data-id="${u.esc(j.ID)}" data-foco="jW">${u.svg('plus')}Adicionar o WhatsApp do cliente para lembrar</button>` : '';
  };
  /* tarefa de receber parcela de um trabalho: de qual trabalho é */
  const jobDoLanc = id => { const l = db.achar('EXTRATO', id), m = l && String(l['OBS'] || '').match(/Trabalho (J[\w-]+)/); return m ? db.achar('TRABALHOS', m[1]) : null; };
  function tkLinha(t) {
    const ok = t.feita, urg = !ok && u.ateHoje(t.data) <= 1;
    const q = u.ateHoje(t.data), chip = ok ? '<span class="due feito">Feito</span>' : q < 0 ? '<span class="due amanha">Atrasada</span>' : q === 0 ? '<span class="due hoje">Hoje</span>' : q === 1 ? '<span class="due amanha">Amanhã</span>' : `<span class="due breve">${u.dm(t.data)}</span>`;
    return `<div class="tk ${ok ? 'ok' : ''} ${urg ? 'urgent' : ''}"><button class="ck" type="button" data-a="tarefa" data-id="${u.esc(t.id)}" aria-pressed="${ok}" aria-label="${ok ? 'Desmarcar' : 'Marcar como feito'}">${u.svg('check')}</button>${u.ti(t.icone)}
      <button type="button" data-a="editT" data-id="${u.esc(t.id)}" style="min-width:0;border:0;background:none;padding:0;text-align:left;color:inherit"><div class="t">${u.esc(t.titulo)}</div><div class="m">${t.valor ? `<b class="num" style="color:var(--fg)">${u.brl(t.valor)}</b>` : ''}${chip}${t.estimado && !ok ? '<span class="estim">vencimento estimado</span>' : ''}${t.banco && t.valor && t.banco !== 'Não informado' ? `<span>${t.grupo === 'receber' ? 'entra no' : 'sai do'} ${u.esc(t.banco)}</span>` : ''}</div></button>
      ${ok ? `<button class="undo" type="button" data-a="tarefa" data-id="${u.esc(t.id)}">${u.svg('undo-2')}Desfazer</button>` : t.grupo === 'receber' && t.id.startsWith('l:') ? botaoWhats(jobDoLanc(t.id.slice(2)), t.valor, t.data, true) || '<span></span>' : t.id.startsWith('v:') ? (() => { const j = db.achar('TRABALHOS', t.id.slice(2)), lk = j && c.linkConversa(j, c.msgRetorno(j)); return lk ? `<a class="whats mini" href="${u.esc(lk)}" target="_blank" rel="noopener noreferrer" data-a="chameiJ" data-id="${u.esc(j.ID)}">${u.svg('message-circle')}Chamar</a>` : '<span></span>'; })() : '<span></span>'}</div>`;
  }

  /* fatura que importa agora: a mais antiga ainda sem pagar (até 10 dias de atraso) ou a que está aberta */
  /* ícone de cada banco (Nubank, PicPay e Mercado Pago: desenhos do Simple Icons, licença CC0; Inter e Pan: a marca em texto) */
  const LOGOS = Object.assign(Object.create(null), {
    'Nubank': ['#820AD1', '<path fill="#fff" d="M7.2795 5.4336c-1.1815 0-2.1846.4628-2.9432 1.252h-.002c-.0541-.0022-.1074-.002-.162-.002-1.5436 0-2.9925.8835-3.699 2.2559-.3088.5996-.4234 1.2442-.459 1.9003-.0321.589 0 1.1863 0 1.7696v5.6523H3.184s.0022-2.784 0-5.1777c-.0014-1.6112-.0118-3.0471 0-3.3418.056-1.3937.4372-2.3053 1.1484-3.0508 2.3585.0018 3.8852 1.6091 3.9705 4.168.0196.5874.0254 3.7304.0254 3.7304v3.672h3.1678v-4.965c0-1.5007.0127-2.8006-.0918-3.6952-.292-2.5-1.821-4.168-4.1248-4.168zm8.3903.3008l-3.166.0039v4.9648c0 1.5009-.0127 2.8007.0919 3.6953.2921 2.5001 1.821 4.168 4.1248 4.168 1.1815 0 2.1846-.4628 2.9432-1.252.0003-.0003.0016.0004.002 0 .0542.0023.1093.002.164.002 1.5435 0 2.9905-.8835 3.6971-2.2558.3088-.5997.4233-1.2442.459-1.9004.032-.5889 0-1.1862 0-1.7695V5.7383H20.816s-.0022 2.784 0 5.1777c.0015 1.6113.0119 3.047 0 3.3418-.056 1.3935-.4372 2.3053-1.1483 3.0508-2.3586-.0018-3.8853-1.6091-3.9706-4.168-.0196-.5874-.0273-2.0437-.0273-3.7324Z"/>'],
    'PicPay': ['#21C25E', '<path fill="#fff" d="M16.463 1.587v7.537H24V1.587zm1.256 1.256h5.025v5.025h-5.025zm1.256 1.256v2.513h2.513V4.099zM3.77 5.355V8.53h3.376c2.142 0 3.358 1.04 3.358 2.939 0 1.947-1.216 3.011-3.358 3.011H3.769V8.53H0v13.884h3.769v-4.76h3.57c4.333 0 6.815-2.352 6.815-6.32 0-3.771-2.482-5.978-6.814-5.978Z"/>'],
    'Mercado Pago': ['#00B1EA', '<path fill="#fff" d="M11.115 16.479a.93.927 0 0 1-.939-.886c-.002-.042-.006-.155-.103-.155-.04 0-.074.023-.113.059-.112.103-.254.206-.46.206a.816.814 0 0 1-.305-.066c-.535-.214-.542-.578-.521-.725.006-.038.007-.08-.02-.11l-.032-.03h-.034c-.027 0-.055.012-.093.039a.788.786 0 0 1-.454.16.7.699 0 0 1-.253-.05c-.708-.27-.65-.928-.617-1.126.005-.041-.005-.072-.03-.092l-.05-.04-.047.043a.728.726 0 0 1-.505.203.73.728 0 0 1-.732-.725c0-.4.328-.722.732-.722.364 0 .675.27.721.63l.026.195.11-.165c.01-.018.307-.46.852-.46.102 0 .21.016.316.05.434.13.508.52.519.68.008.094.075.1.09.1.037 0 .064-.024.083-.045a.746.744 0 0 1 .54-.225c.128 0 .263.03.402.09.69.293.379 1.158.374 1.167-.058.144-.061.207-.005.244l.027.013h.02c.03 0 .07-.014.134-.035.093-.032.235-.08.367-.08a.944.942 0 0 1 .94.93.936.934 0 0 1-.94.928zm7.302-4.171c-1.138-.98-3.768-3.24-4.481-3.77-.406-.302-.685-.462-.928-.533a1.559 1.554 0 0 0-.456-.07c-.182 0-.376.032-.58.095-.46.145-.918.505-1.362.854l-.023.018c-.414.324-.84.66-1.164.73a1.986 1.98 0 0 1-.43.049c-.362 0-.687-.104-.81-.258-.02-.025-.007-.066.04-.125l.008-.008 1-1.067c.783-.774 1.525-1.506 3.23-1.545h.085c1.062 0 2.12.469 2.24.524a7.03 7.03 0 0 0 3.056.724c1.076 0 2.188-.263 3.354-.795a9.135 9.11 0 0 0-.405-.317c-1.025.44-2.003.66-2.946.66-.962 0-1.925-.229-2.858-.68-.05-.022-1.22-.567-2.44-.57-.032 0-.065 0-.096.002-1.434.033-2.24.536-2.782.976-.528.013-.982.138-1.388.25-.361.1-.673.186-.979.185-.125 0-.35-.01-.37-.012-.35-.01-2.115-.437-3.518-.962-.143.1-.28.203-.415.31 1.466.593 3.25 1.053 3.812 1.089.157.01.323.027.491.027.372 0 .744-.103 1.104-.203.213-.059.446-.123.692-.17l-.196.194-1.017 1.087c-.08.08-.254.294-.14.557a.705.703 0 0 0 .268.292c.243.162.677.27 1.08.271.152 0 .297-.015.43-.044.427-.095.874-.448 1.349-.82.377-.296.913-.672 1.323-.782a1.494 1.49 0 0 1 .37-.05.611.61 0 0 1 .095.005c.27.034.533.125 1.003.472.835.62 4.531 3.815 4.566 3.846.002.002.238.203.22.537-.007.186-.11.352-.294.466a.902.9 0 0 1-.484.15.804.802 0 0 1-.428-.124c-.014-.01-1.28-1.157-1.746-1.543-.074-.06-.146-.115-.22-.115a.122.122 0 0 0-.096.045c-.073.09.01.212.105.294l1.48 1.47c.002 0 .184.17.204.395.012.244-.106.447-.35.606a.957.955 0 0 1-.526.171.766.764 0 0 1-.42-.127l-.214-.206a21.035 20.978 0 0 0-1.08-1.009c-.072-.058-.148-.112-.221-.112a.127.127 0 0 0-.094.038c-.033.037-.056.103.028.212a.698.696 0 0 0 .075.083l1.078 1.198c.01.01.222.26.024.511l-.038.048a1.18 1.178 0 0 1-.1.096c-.184.15-.43.164-.527.164a.8.798 0 0 1-.147-.012c-.106-.018-.178-.048-.212-.089l-.013-.013c-.06-.06-.602-.609-1.054-.98-.059-.05-.133-.11-.21-.11a.128.128 0 0 0-.096.042c-.09.096.044.24.1.293l.92 1.003a.204.204 0 0 1-.033.062c-.033.044-.144.155-.479.196a.91.907 0 0 1-.122.007c-.345 0-.712-.164-.902-.264a1.343 1.34 0 0 0 .13-.576 1.368 1.365 0 0 0-1.42-1.357c.024-.342-.025-.99-.697-1.274a1.455 1.452 0 0 0-.575-.125c-.146 0-.287.025-.42.075a1.153 1.15 0 0 0-.671-.564 1.52 1.515 0 0 0-.494-.085c-.28 0-.537.08-.767.242a1.168 1.165 0 0 0-.903-.43 1.173 1.17 0 0 0-.82.335c-.287-.217-1.425-.93-4.467-1.613a17.39 17.344 0 0 1-.692-.189 4.822 4.82 0 0 0-.077.494l.67.157c3.108.682 4.136 1.391 4.309 1.525a1.145 1.142 0 0 0-.09.442 1.16 1.158 0 0 0 1.378 1.132c.096.467.406.821.879 1.003a1.165 1.162 0 0 0 .415.08c.09 0 .179-.012.266-.034.086.22.282.493.722.668a1.233 1.23 0 0 0 .457.094c.122 0 .241-.022.355-.063a1.373 1.37 0 0 0 1.269.841c.37.002.726-.147.985-.41.221.121.688.341 1.163.341.06 0 .118-.002.175-.01.47-.059.689-.24.789-.382a.571.57 0 0 0 .048-.078c.11.032.234.058.373.058.255 0 .501-.086.75-.265.244-.174.418-.424.444-.637v-.01c.083.017.167.026.251.026.265 0 .527-.082.773-.242.48-.31.562-.715.554-.98a1.28 1.279 0 0 0 .978-.194 1.04 1.04 0 0 0 .502-.808 1.088 1.085 0 0 0-.16-.653c.804-.342 2.636-1.003 4.795-1.483a4.734 4.721 0 0 0-.067-.492 27.742 27.667 0 0 0-5.049 1.62zm5.123-.763c0 4.027-5.166 7.293-11.537 7.293-6.372 0-11.538-3.266-11.538-7.293 0-4.028 5.165-7.293 11.539-7.293 6.371 0 11.537 3.265 11.537 7.293zm.46.004c0-4.272-5.374-7.755-12-7.755S.002 7.277.002 11.55L0 12.004c0 4.533 4.695 8.203 11.999 8.203 7.347 0 12-3.67 12-8.204z"/>'],
    'Inter': ['#FF7A00', '<text x="12" y="15.2" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="8.6" font-weight="700" fill="#fff">inter</text>'],
    'Banco Pan': ['#0A9DE3', '<text x="12" y="15.8" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10" font-weight="800" fill="#fff">pan</text>'],
  });
  const logoBanco = nome => { const l = LOGOS[nome]; if (l) return `<span class="logob" style="background:${l[0]}" aria-hidden="true"><svg viewBox="0 0 24 24">${l[1]}</svg></span>`; const g = c.CORBANCO[nome] || c.CORBANCO['Não informado']; return `<span class="logob" style="background:linear-gradient(145deg,${g[0]},${g[1]})" aria-hidden="true">${u.esc(String(nome || '?').charAt(0))}</span>`; };


  /* ================= INÍCIO ================= */
  /* atalhos redondos (Nubank / Mercado Pago): o primeiro, em destaque, é o mais usado */
  function atalhos() {
    const nr = c.totalRevisar();
    const at = (a, ic, t, extra, pri) => `<button type="button" class="at${pri ? ' pri' : ''}" data-a="${a}" ${extra || ''}><i>${u.svg(ic)}</i><span>${t}</span></button>`;
    return `<nav class="atalhos sec" aria-label="Atalhos">${at('novoL', 'plus', 'Lançar gasto', 'data-t="saida"', true)}${at('novoL', 'arrow-up', 'Recebi', 'data-t="entrada"')}${at('novoL', 'piggy-bank', 'Guardei', 'data-t="guardar"')}${at('transferir', 'arrow-left-right', 'Transferir')}${at('irRevisar', 'sparkles', 'Revisar', nr ? `aria-label="Revisar (${nr})" data-n="${nr > 99 ? '99+' : nr}"` : '')}</nav>`;
  }
  /* caixinhas e metas deslizando para o lado (Nubank): quanto tem, quanto rendeu no mês e a barrinha da meta */
  function railCaixinhas() {
    const cxs = c.caixinhas().filter(x => (c.saldo(x) || 0) > 0).sort((a, b) => c.saldo(b) - c.saldo(a)), ms = c.metas();
    if (!ms.length) return '';
    const fimAnt = u.addDias(u.mes(u.hoje()) + '-01', -1), nome = x => String(x['CONTA']).replace(/^(Caixinha|Cofrinho)\s+/i, '');
    const cardCx = x => { const rd = c.semSaldos() ? null : rendeuDesde([x], fimAnt); return `<button type="button" class="cxm" data-a="irBancos"><span class="e">${u.svg('piggy-bank')}</span><small>${u.esc(nome(x))}</small><b class="num">${u.brl(c.saldo(x))}</b><span class="p">${u.esc(x['BANCO'])}${rd && rd.v ? ` · <span class="${rd.v > 0 ? 'c-in' : 'c-out'}">${rd.v > 0 ? '+' : '−'} ${u.brl(Math.abs(rd.v))} no mês</span>` : ''}</span></button>`; };
    const cardM = g => { const alvo = c.num(g['VALOR ALVO']), t = c.noPote(g), p = alvo ? Math.min(t / alvo, 1) : 0; return `<button type="button" class="cxm meta" data-a="irMetas"><span class="e">${u.svg('target')}</span><small>${u.esc(g['META'])}</small><b class="num">${u.brl(t)}</b>${alvo ? `<span class="mbar"><i style="width:${(p * 100).toFixed(1)}%"></i></span><span class="p">${u.pct(p)} de ${u.k0(alvo)}</span>` : ''}</button>`; };
    return `<section class="sec" id="hCaixinhas"><div class="sec-h"><h2>Metas</h2><button class="more" type="button" data-a="irMetas">Ver todas</button></div><div class="rail">${ms.map(cardM).join('')}</div></section>`;
  }
  R.inicio = () => {
    const r = c.resumo(ui.mes), m = ui.mes;
    const ult = c.ordenar(r.L);
    const nov = c.novidades().novas.length;
    /* no início, só o que está na conta corrente de cada banco (caixinhas e cofrinhos ficam na aba Bancos) */
    const bancos = c.contas().filter(x => u.sem(x['CONTA']) === 'conta').map(x => ({ b: x['BANCO'], v: c.saldo(x), tem: c.saldo(x) != null }));
    const cartoes = c.cartoes();
    const media = n => c.media(x => x.fonte[n], m);
    const dif = (v, med) => { if (!med) return ''; const d = v / med - 1; return `<span class="d ${d >= 0 ? 'c-in' : 'c-out'}">${d >= 0 ? '▲' : '▼'} ${u.pct(Math.abs(d))} vs média</span>`; };
    const d1 = c.dicas(m)[0];
    return `<div class="home"><div class="col-l">
      <section class="hero"><span class="blob b1"></span><span class="blob b2"></span>
        <div class="hello"><button type="button" class="menub hm" data-a="menu" aria-label="Abrir o menu">${u.svg('menu')}</button><button type="button" class="ava-w" data-a="conta" aria-label="Sua conta" style="border:0;padding:0;background:none;cursor:pointer">${foto()}</button><div class="hi"><b>Olá, João!</b><span>${new Date(u.hoje() + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
          <button class="eye" type="button" data-a="ocultar" aria-label="${ui.oculto ? 'Mostrar valores' : 'Esconder valores'}">${u.svg(ui.oculto ? 'eye-off' : 'eye')}</button>
          <button class="bell ${nov ? 'ring' : ''}" type="button" data-a="novidades" aria-label="${nov ? `${nov} ${nov > 1 ? 'novidades' : 'novidade'} do banco` : 'Novidades do banco'}">${u.svg('bell')}${nov ? `<span class="cnt">${nov > 99 ? '99+' : nov}</span>` : ''}</button></div>
        <div class="bal"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div class="lbl">${r.futuro ? 'Previsto para' : 'Sobrou em'} ${u.nomeMes(m).toLowerCase()}</div>${pill()}</div>
          <div class="big num" data-cnt="${r.futuro ? r.prevSobra : r.sobra}" data-fmt="big">${u.big(r.futuro ? r.prevSobra : r.sobra)}</div></div>
        <div class="flows num"><span class="flow f-in">${u.svg('arrow-up')}<span>Entrou</span><b data-cnt="${r.entr}" data-fmt="brl">${u.brl(r.entr)}</b>${r.aReceber ? `<small class="arec">+ ${u.brl(r.aReceber)} a receber</small>` : ''}</span><span class="flow f-out">${u.svg('arrow-down')}<span>Saiu</span><b data-cnt="${r.saiu}" data-fmt="brl">${u.brl(r.saiu)}</b></span><span class="flow f-sav">${u.svg('piggy-bank')}<span>Guardou</span><b data-cnt="${r.guardou}" data-fmt="brl">${u.brl(r.guardou)}</b></span></div>
        <div class="bankpills" aria-label="Saldo na conta corrente">${bancos.filter(x => x.tem && Math.abs(x.v) >= 0.005).map(x => `<button type="button" class="bp" data-a="irBancos" aria-label="${u.esc(x.b)}: ${x.tem ? u.brl(x.v) : 'sem saldo informado'} na conta">${logoBanco(x.b)}${u.esc(x.b)} <b class="num">${x.tem ? u.brl(x.v) : '—'}</b></button>`).join('')}${c.semSaldo() ? `<button type="button" class="bp" data-a="irBancos" style="--a:#ffe08a;--b:#c98a2a"><i></i>Informar saldos</button>` : ''}</div>
      </section>
      ${atalhos()}
      ${cartoes.length ? `<section class="sec"><div class="sec-h"><h2>Cartões</h2><button class="more" type="button" data-a="irCartoes">Ver faturas</button></div><div class="rail">${cartoes.map(k => { const nome = k['CARTÃO'], fm = m, v = c.fatura(nome, fm), ven = c.vence(nome, fm), q = u.ateHoje(ven.data); return `<button type="button" class="gcard sm glassc" style="--c:${c.CORCARTAO[nome] || '#75aadb'}" data-a="irCartoes" data-v="${u.esc(nome)}"><span class="bank">${u.esc(nome)}${u.svg('smartphone-nfc')}</span><span><span class="k">Fatura de ${u.nomeMes(fm).toLowerCase()}</span><br><span class="amt num">${u.brl(v)}</span></span><span class="foot"><span>${q < 0 ? 'Venceu' : 'Vence'} ${u.dm(ven.data)}${ven.estimado ? '*' : ''}</span><span>${c.pagFatura(nome, fm) ? 'Paga ✓' : q < 0 && v > 0 ? 'Atrasada' : 'Crédito'}</span></span></button>`; }).join('')}</div></section>` : ''}
      <section class="sec"><div class="sec-h"><h2>Minhas rendas</h2></div><div class="incomes">
        ${[['Salário CLT', 'Salário CLT'], ['Darzan Produções', 'Darzan'], ['JPL SOM', 'JPL SOM']].map(([k, n]) => `<button class="inc" type="button" data-a="irRel" data-v="${u.esc(k === 'Darzan Produções' ? 'darzan' : k === 'JPL SOM' ? 'jpl' : 'mes')}">${u.ti(c.icone(k))}<span class="n">${n}</span><b class="v num">${u.k0(r.fonte[k])}</b>${k === 'Darzan Produções' && c.lucroMes(ui.mes).custos ? `<small class="luc-t num">lucro ${u.k0(c.lucroMes(ui.mes).lucro)}</small>` : ''}${dif(r.fonte[k], media(k))}</button>`).join('')}</div></section>
    ${railCaixinhas()}</div><div class="col-r">
      ${(() => { const n = c.totalRevisar(); return n ? `<button type="button" class="rv-aviso" data-a="irRevisar">${u.ti(['sparkles', '#a9d1f5', '#3a6ea5'])}<span><b>${n} lançamento${n > 1 ? 's' : ''} para revisar</b><small>Sem banco, sem categoria ou para conferir. Conserte vários de uma vez.</small></span>${u.svg('chevron-right')}</button>` : ''; })()}
      <section class="sec"><div class="sec-h"><h2>Para onde foi</h2><span class="c-muted num" style="font-size:.86rem">${r.cats.length} categorias</span></div>
        <div class="panel">${r.cats.length ? ondeFoi(r) : vazio(['shopping-bag', '#c2a8ff', '#6b34e0'], 'Nenhum gasto neste mês.')}</div></section>
      <section class="sec"><div class="sec-h"><h2>Lançamentos de ${u.nomeMes(m).toLowerCase()}</h2><button class="more" type="button" data-a="irExtrato">Ver extrato</button></div>
        <div class="panel" style="padding:6px 10px">${ult.length ? `<div class="scrollbox fade">${ult.map(linhaL).join('')}</div><div class="tot-row" style="font-weight:600;font-size:.84rem"><span class="c-muted">${ult.length} lançamentos · toque para editar</span></div>` : vazio(['list-checks', '#9cc6ff', '#2a62e0'], 'Nada lançado neste mês.', `<button class="btn2 pri" type="button" data-a="novoL" data-t="saida">${u.svg('plus')}Lançar</button>`)}</div></section>
      <section class="sec"><div class="panel insight"><span class="eyebrow">Dica de ${u.nomeMes(m).toLowerCase()}</span><h3>${u.esc(d1.t)}</h3><p>${d1.s}</p><button class="more" type="button" data-a="irRel" data-v="mes" style="margin-top:8px">Ver relatório →</button></div></section>
    </div></div>`;
  };

  /* ================= TAREFAS ================= */
  R.tarefas = () => {
    const F = ui.tfil, hj = u.hoje(), m0 = u.mes(hj), M = ui.mes || m0, dia = null; /* Agenda: o mês é o mesmo do seletor do app */
    const doGrupo = t => F === 'todas' || t.grupo === F || (F === 'conta' && t.grupo === 'receber');
    const doMes = c.tarefas(M).filter(t => u.mes(t.data) === M && doGrupo(t)), abertas = doMes.filter(t => !t.feita);
    const antes = M === m0 ? c.tarefas().filter(t => !t.feita && u.mes(t.data) < m0 && doGrupo(t)) : [];
    const aPagar = u.r2(u.sum(abertas.filter(t => t.grupo === 'conta'), t => t.valor)), aRec = u.r2(u.sum(abertas.filter(t => t.grupo === 'receber'), t => t.valor));
    const cnt = g => c.tarefas(M).filter(t => !t.feita && u.mes(t.data) === M && (g === 'todas' || t.grupo === g || (g === 'conta' && t.grupo === 'receber'))).length;
    /* calendário do mês: cada dia mostra quantas tarefas tem (toque no dia para ver só ele) */
    const ini = new Date(M + '-01T12:00:00'), nd = new Date(ini.getFullYear(), ini.getMonth() + 1, 0).getDate(), pula = ini.getDay();
    const cel = Array.from({ length: pula }, () => '<span></span>').concat(Array.from({ length: nd }, (_, k) => { const d = `${M}-${String(k + 1).padStart(2, '0')}`, ts = doMes.filter(t => t.data === d), ab = ts.filter(t => !t.feita).length;
      return `<button type="button" class="tc-d${d === hj ? ' hoje' : ''}${d === dia ? ' on' : ''}${ts.length ? ' tem' : ''}${ab && d < hj ? ' atr' : ''}" data-a="tDia" data-v="${d}" aria-label="${u.dm(d)}: ${ts.length} tarefa${ts.length === 1 ? '' : 's'}"><span>${k + 1}</span>${ts.length ? `<i>${ab || '✓'}</i>` : ''}</button>`; })).join('');
    const lista = (dia ? doMes.filter(t => t.data === dia) : doMes);
    const dias = [...new Set(lista.map(t => t.data))].sort();
    const sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], nomeDia = d => `${sem[new Date(d + 'T12:00:00').getDay()]}, ${u.dm(d)}${d === hj ? ' · hoje' : ''}`;
    const AS = ui.agseg === 'dias' ? 'dias' : 'fazer', topo = `<div class="ag-fazer"><div class="sec ag-seg">${seg('agseg', AS, [['fazer', 'A fazer'], ['dias', 'Dias trabalhados']])}</div>`;
    if (AS === 'dias') return bar('Agenda', null, false) + `<div class="ag-pc">` + calendario() + topo + diasTrab() + '</div></div>';
    return bar('Agenda', null, false) + `<div class="ag-pc">` + calendario() + topo + `<div class="kpis k4" id="tResumo"><div class="kpi"><span>A pagar no mês</span><b class="num c-out">${u.brl(aPagar)}</b></div><div class="kpi"><span>A receber no mês</span><b class="num c-in">${u.brl(aRec)}</b></div><div class="kpi"><span>Abertas</span><b class="num">${abertas.length}</b></div><div class="kpi"><span>Feitas</span><b class="num">${doMes.length - abertas.length} de ${doMes.length}</b></div></div>
      ${antes.length ? `<button type="button" class="rv-aviso" data-a="tMes" data-v="${u.mes(antes[0].data)}">${u.ti(['clock', '#ffd36b', '#c07a12'])}<span><b>${antes.length} atrasada${antes.length > 1 ? 's' : ''} de meses anteriores</b><small>ficam no mês delas, sem misturar com ${u.nomeMes(M).toLowerCase()} · toque para ver</small></span></button>` : ''}
      <div class="sec" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div class="chips">${[['todas', 'Todas'], ['conta', 'Contas'], ['darzan', 'Darzan'], ['pessoal', 'Pessoais']].map(([k, n]) => `<button class="chip" type="button" data-a="seg" data-s="tfil" data-v="${u.esc(k)}" aria-pressed="${F === k}">${n} · ${cnt(k)}</button>`).join('')}</div><button class="chip" type="button" data-a="novoT" style="border-color:var(--blue);color:var(--blue-hi)">${u.svg('plus')} Nova tarefa</button></div>
      <div class="tlistw"><div id="tLista">${dias.map(d => `<div class="grp"><span>${nomeDia(d)}</span><b>${lista.filter(t => t.data === d && !t.feita).length || '✓'}</b></div>${lista.filter(t => t.data === d).sort((a, b) => a.feita - b.feita).map(tkLinha).join('')}`).join('') || `<div class="panel" style="margin-top:16px">${vazio(['party-popper', '#cf9cff', '#7a35e6'], dia ? 'Nada neste dia.' : 'Nada para este mês.')}</div>`}
      <p class="aviso">Cada tarefa fica no mês dela. As contas do mês (seguro, boletos) e as faturas dos cartões entram aqui sozinhas. Marcar uma fatura como paga tira o valor do banco que paga o cartão.</p></div></div></div></div>`;
  };

  /* ================= TRABALHOS ================= */
  /* "Novo contato" e "Orçamento" viraram uma etapa só: todo contato novo já recebe orçamento (os antigos em "Novo contato" aparecem em Orçamento) */
  const ETAPAS = [['Orçamento', '#7fd6ff'], ['Fechado', '#8fb0ff'], ['Em andamento', '#ffc86b'], ['Entregue', '#5fe0a1']];
  const MOTIVOS = ['Preço', 'Data ocupada', 'Não respondeu', 'Fechou com outro', 'Desistiu do evento', 'Outro'];
  const ORIGENS = ['Instagram', 'Indicação', 'WhatsApp', 'Google', 'Outro'];
  const TIPOEV = { 'Casamento': ['heart', '#ff9cd0', '#d2257f'], '15 anos': ['cake', '#cf9cff', '#7a35e6'], 'Aniversário': ['cake', '#cf9cff', '#7a35e6'], 'Social media': ['smartphone', '#8fb6ff', '#2148d6'], 'Corporativo': ['building-2', '#5fe3f5', '#0a8bb0'], 'Palestra': ['speaker', '#d79bf0', '#8a3fb0'], 'Formatura': ['graduation-cap', '#9cc6ff', '#2a62e0'], 'Evento': ['party-popper', '#ffd97a', '#c07a0a'] };
  function cardJob(j) {
    const s = TIPOEV[j['TIPO DE EVENTO']] || TIPOEV.Evento, tot = c.num(j['VALOR TOTAL']), rec = c.recebido(j), falta = c.faltaReceber(j), d = String(j['DATA DO EVENTO'] || '');
    const vs = c.entregas(j), ok = vs.filter(v => v.feito).length, nx = c.anexos(j).length;
    return `<button type="button" class="job" data-a="editJ" data-id="${u.esc(j.ID)}" style="--a:${s[1]};--b:${s[2]}"><div class="cov"></div><div class="in">
      <div class="tp"><span>${u.esc(j['TIPO DE EVENTO'] || 'Trabalho')}</span>${j['ETAPA'] === 'Entregue' ? '<span class="c-in">✓</span>' : ''}</div><div class="nm">${u.esc(j['CLIENTE'])}</div>
      <div class="meta">${d ? `<span>${u.svg('calendar-days')}${u.dm(d)}${c.horario(j) ? ` · ${u.esc(c.horario(j))}` : ''}${u.ateHoje(d) >= 0 && u.ateHoje(d) <= 60 ? ` · em ${u.ateHoje(d)} dias` : ''}</span>` : ''}${j['LOCAL'] ? `<span>${u.svg('map-pin')}${u.esc(j['LOCAL'])}</span>` : ''}</div>
      ${c.naoFechado(j) ? (tot ? `<div class="mrow num"><span class="c-muted">orçamento</span><b>${u.k0(tot)}</b></div>` : '') : tot ? `<div class="money"><i style="width:${Math.min(rec / tot, 1) * 100}%"></i></div><div class="mrow num"><span class="c-muted">${u.k0(rec)} de ${u.k0(tot)}</span>${falta > 0 ? `<b class="c-warn">falta ${u.k0(falta)}</b>` : '<b class="c-in">pago</b>'}</div>` : `<div class="mrow num"><span class="c-muted">Recebido ${u.k0(rec)}</span><span class="estim">sem valor total</span></div>`}
      ${j['O QUE FOI FECHADO'] ? `<div class="ft"><span>${u.svg('package')}${u.esc(j['O QUE FOI FECHADO'])}</span></div>` : ''}
      ${(() => { const n = c.semResposta(j), o = c.crm(j).origem; return n != null || o ? `<div class="meta">${n != null ? `<span class="${n >= c.DIAS_RESPOSTA ? 'c-warn' : ''}">${u.svg('message-circle')}${n ? `sem resposta há ${n} ${n > 1 ? 'dias' : 'dia'}` : 'falou hoje'}</span>` : ''}${o ? `<span>${u.svg('user')}${u.esc(o)}</span>` : ''}${j['TELEFONE'] ? `<span>${u.svg('smartphone')}${u.esc(j['TELEFONE'])}</span>` : ''}</div>` : ''; })()}
      ${vs.length || nx ? `<div class="meta">${vs.length ? `<span class="${ok < vs.length ? 'c-warn' : ''}">${u.svg('clapperboard')}${ok} de ${vs.length} vídeos</span>` : ''}${nx ? `<span>${u.svg('paperclip')}${nx} ${nx > 1 ? 'arquivos' : 'arquivo'}</span>` : ''}</div>` : ''}</div></button>`;
  }
  const BAL_COR = [['trab', 'Trabalhos e outros', '--clt-sal'], ['rec', 'Recorrentes', '--clt-bon']];
  R.trabalhos = () => {
    const js = c.trabalhos(), quadro = js.filter(j => !c.recorrente(j) && j['ETAPA'] !== 'Perdido'), perdidos = js.filter(j => j['ETAPA'] === 'Perdido'), abertos = quadro.filter(j => j['ETAPA'] !== 'Entregue' && !c.naoFechado(j));
    const receber = u.sum(quadro.filter(j => !c.naoFechado(j)), j => Math.max(c.faltaReceber(j) || 0, 0)), /* inclui entregue que ainda deve */ orc = u.sum(quadro.filter(j => c.etapaQuadro(j) === 'Orçamento'), j => c.num(j['VALOR TOTAL']));
    const prox = quadro.filter(j => j['DATA DO EVENTO'] && u.ateHoje(String(j['DATA DO EVENTO'])) >= 0).sort((a, b) => String(a['DATA DO EVENTO']) < String(b['DATA DO EVENTO']) ? -1 : 1)[0];
    const fat = c.resumo(ui.mes).fonte['Darzan Produções'], S = ['recorrentes', 'clientes', 'balanco', 'relatorio'].includes(ui.jseg) ? ui.jseg : 'quadro';
    const corpo = S === 'relatorio' ? relatorio() : S === 'recorrentes' ? recorrentes(js.filter(c.recorrente)) : S === 'clientes' ? clientes() : S === 'balanco' ? balanco() : `${vendas()}<section class="sec"><div class="sec-h"><h2>${u.svg('layers')}Quadro</h2><span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="chip" type="button" data-a="novoLead" style="border-color:#7fd6ff;color:#bfeaff">${u.svg('user')} Novo cliente</button><button class="chip" type="button" data-a="novoJ" style="border-color:var(--blue);color:var(--blue-hi)">${u.svg('plus')} Novo trabalho</button></span></div>
        <p class="dica-q">${u.svg('hand-coins')}Segure um cartão e arraste para outra coluna para mudar a etapa.</p>
        <div class="board">${ETAPAS.map(([n, cor]) => { const l = quadro.filter(j => c.etapaQuadro(j) === n); return `<div class="col" data-etapa="${u.esc(n)}"><div class="col-h"><span><i style="--c:${cor}"></i>${n}</span><em>${l.length}</em></div>${l.map(cardJob).join('') || '<p class="c-muted vaziocol">Nada aqui.</p>'}</div>`; }).join('')}</div>
        ${perdidos.length ? `<details class="perd"><summary>${u.svg('x')}Não fecharam (${perdidos.length})</summary>${perdidos.sort((a, b) => String(c.crm(b).perdido || '') < String(c.crm(a).perdido || '') ? -1 : 1).map(j => `<button type="button" class="it btn diai" data-a="editJ" data-id="${u.esc(j.ID)}"><span class="pto" style="background:#ff8f8f"></span><div style="min-width:0"><div class="t">${u.esc(j['CLIENTE'])}</div><div class="m"><span>${u.esc(j['TIPO DE EVENTO'] || '')}</span>${c.crm(j).motivo ? `<span>·</span><span>${u.esc(c.crm(j).motivo)}</span>` : ''}${c.crm(j).perdido ? `<span>·</span><span>${u.esc(u.dm(c.crm(j).perdido))}</span>` : ''}</div></div><div class="v num">${c.num(j['VALOR TOTAL']) ? u.k0(c.num(j['VALOR TOTAL'])) : ''}</div></button>`).join('')}</details>` : ''}
        <p class="aviso">Toque no trabalho para ver os vídeos, os comprovantes e o contrato. “Recebido” soma o que você registra dentro do trabalho (dá para anexar o comprovante junto) e as entradas que têm o nome do cliente.</p></section>`;
    return bar('Trabalhos', null, S === 'relatorio') + `<div class="sub" style="margin-top:-4px">Darzan Produções</div>
      ${S === 'quadro' ? '' : `<div class="sec">${seg('jseg', S, [['quadro', 'Quadro'], ['recorrentes', 'Recorrentes'], ['clientes', 'Clientes'], ['relatorio', 'Relatório'], ['balanco', 'Balanço']])}</div>`}
      ${S !== 'quadro' ? '' : `<section class="sec"><div class="kpis k4"><button type="button" class="kpi btnk" data-a="aReceber"><span>A receber</span><b class="num c-warn">${u.k0(receber)}</b><small>dos trabalhos fechados · ver ›</small></button><div class="kpi"><span>Em orçamento</span><b class="num">${u.k0(orc)}</b><small>${quadro.filter(j => c.etapaQuadro(j) === 'Orçamento').length} esperando resposta</small></div><div class="kpi"><span>Próximo evento</span><b>${prox ? u.dm(String(prox['DATA DO EVENTO'])) : '—'}</b><small>${prox ? u.esc(prox['CLIENTE']) : 'nenhum marcado'}</small></div><div class="kpi"><span>Faturou em ${u.nomeMes(ui.mes).toLowerCase()}</span><b class="num c-in">${u.k0(fat)}</b><small>${c.lucroMes(ui.mes).custos ? `lucro ${u.k0(c.lucroMes(ui.mes).lucro)} (−${u.k0(c.lucroMes(ui.mes).custos)} de freelas)` : 'na Darzan'}</small></div></div></section>`}
      ${S === 'quadro' ? `<div class="sec">${seg('jseg', S, [['quadro', 'Quadro'], ['recorrentes', 'Recorrentes'], ['clientes', 'Clientes'], ['relatorio', 'Relatório'], ['balanco', 'Balanço']])}</div>` : ''}` + corpo;
  };
  /* ---------- clientes (como no Finance Maker): um por WhatsApp, com os trabalhos, quanto pagou e "chamar de novo" ---------- */
  const iniciais = n => String(n || '?').split(/\s+/).filter(w => w.length > 1 && !/^(e|de|da|do|dos|das)$/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  function clientes() {
    const q = u.sem(ui.cq || ''), cs = c.clientes().filter(x => !q || u.sem(x.nome + ' ' + x.fone).indexOf(q) >= 0);
    return `<section class="sec"><input class="search" id="buscaCli" type="search" placeholder="Buscar cliente" value="${u.esc(ui.cq || '')}" aria-label="Buscar cliente">
      <div class="panel cli-lista" style="margin-top:12px;padding:4px 10px">${cs.map(x => `<button type="button" class="it btn cli" data-a="abreCli" data-v="${u.esc(x.chave)}"><span class="cli-ini">${u.esc(iniciais(x.nome))}</span><div style="min-width:0"><div class="t">${u.esc(x.nome)}</div><div class="m"><span>${x.trabalhos.length} ${x.trabalhos.length > 1 ? 'trabalhos' : 'trabalho'}</span>${x.proximo ? `<span>· próximo ${u.esc(u.dm(x.proximo))}</span>` : x.ultimo ? `<span>· último ${u.esc(u.dm(x.ultimo))}</span>` : ''}${x.origem ? `<span>· ${u.esc(x.origem)}</span>` : ''}</div></div><div class="v num">${x.pago ? u.k0(x.pago) : ''}</div></button>`).join('') || vazio(['users', '#9cc6ff', '#2a62e0'], q ? 'Nenhum cliente com esse nome.' : 'Os clientes aparecem aqui quando você cria um trabalho.')}</div>
      <p class="aviso">Cada cliente junta os trabalhos com o mesmo WhatsApp (ou o mesmo nome, quando não tem número).</p></section>`;
  }
  function fichaCliente(chave) {
    const x = c.clientes().find(k => k.chave === chave); if (!x) return;
    const f = c.foneWhats(x.fone), lk = f ? `https://wa.me/${f}?text=${encodeURIComponent(c.msgChamar(x))}` : '';
    abrir(`<div class="cli-top"><span class="cli-ini g">${u.esc(iniciais(x.nome))}</span><div style="min-width:0"><h3 style="margin:0">${u.esc(x.nome)}</h3><p class="c-muted" style="margin:2px 0 0;font-size:.84rem">${u.esc([x.fone, x.origem && 'veio por ' + x.origem].filter(Boolean).join(' · ') || 'sem WhatsApp')}</p></div></div>
      <div class="kpis k3" style="margin:14px 0"><div class="kpi"><span>Trabalhos</span><b class="num">${x.trabalhos.length}</b><small>${x.fechados} fechado${x.fechados === 1 ? '' : 's'}</small></div><div class="kpi"><span>Já pagou</span><b class="num c-in">${u.k0(x.pago)}</b>${x.falta ? `<small class="c-warn">falta ${u.k0(x.falta)}</small>` : '<small>tudo pago</small>'}</div><div class="kpi"><span>${x.proximo ? 'Próximo' : 'Último'}</span><b>${x.proximo || x.ultimo ? u.esc(u.dm(x.proximo || x.ultimo)) : '—'}</b><small>${x.proximo ? 'já marcado' : x.diasSem != null ? `há ${x.diasSem} dia${x.diasSem === 1 ? '' : 's'}` : ''}</small></div></div>
      ${lk ? `<a class="whats" href="${u.esc(lk)}" target="_blank" rel="noopener noreferrer" style="width:100%;justify-content:center">${u.svg('message-circle')}Chamar de novo no WhatsApp</a>` : '<p class="aviso">Coloque o WhatsApp num trabalho dele para chamar daqui.</p>'}
      <h4 style="margin:16px 0 6px">Trabalhos</h4><div class="panel" style="padding:4px 10px">${x.trabalhos.map(j => `<button type="button" class="it btn diai" data-a="editJ" data-id="${u.esc(j.ID)}"><span class="pto" style="background:${(ETAPAS.find(e => e[0] === c.etapaQuadro(j)) || [0, j['ETAPA'] === 'Perdido' ? '#ff8f8f' : '#c9a7ff'])[1]}"></span><div style="min-width:0"><div class="t">${u.esc(j['TIPO DE EVENTO'] || 'Trabalho')}</div><div class="m"><span>${j['DATA DO EVENTO'] ? u.esc(u.ddmmaa(String(j['DATA DO EVENTO']))) : 'sem data'}</span><span>· ${u.esc(j['ETAPA'] || 'Orçamento')}</span></div></div><div class="v num">${c.num(j['VALOR TOTAL']) ? u.k0(c.num(j['VALOR TOTAL'])) : ''}</div></button>`).join('')}</div>
      <button type="button" class="btn2" data-a="novoJCli" data-v="${u.esc(chave)}" style="width:100%;margin-top:12px">${u.svg('plus')}Novo trabalho para ${u.esc(String(x.nome).split(' ')[0])}</button>`);
  }
  /* ---------- vendas: como foi o mês e quem está esperando resposta ---------- */
  /* A receber: o que cada cliente ainda deve, o que está atrasado e o que vence em cada mês */
  function telaReceber() {
    const R = c.aReceber(), h = u.hoje(), m0 = u.mes(h), nm = m => u.cap(u.nomeMes(m)) + (m.slice(0, 4) !== m0.slice(0, 4) ? ' ' + m.slice(0, 4) : '');
    const item = x => { const j = x.j, tot = c.num(j['VALOR TOTAL']), rec = c.recebido(j), alvo = x.parcelas.find(p => p.data < h) || x.prox;
      return `<div class="rjob${x.atrasado ? ' atr' : ''}"><button type="button" class="rjh" data-a="editJ" data-id="${u.esc(j.ID)}"><div style="min-width:0"><b>${u.esc(j['CLIENTE'])}</b><small>${u.esc(c.recorrente(j) ? 'Recorrente' : j['TIPO DE EVENTO'] || 'Trabalho')}${j['DATA DO EVENTO'] && !c.recorrente(j) ? ' · ' + u.dm(String(j['DATA DO EVENTO'])) : ''}</small></div><b class="num c-warn">${u.brl(x.falta)}</b></button>
        ${tot && !c.recorrente(j) ? `<div class="money"><i style="width:${Math.min(rec / tot, 1) * 100}%"></i></div><small class="c-muted">${u.brl(rec)} de ${u.brl(tot)} recebido</small>` : ''}
        <p class="rjp">${x.atrasado ? `<span class="c-out">${u.brl(x.atrasado)} atrasado</span>` : ''}${x.prox ? `${x.atrasado ? ' · ' : ''}Próxima: ${u.brl(x.prox.valor)} em ${u.dm(x.prox.data)}` : ''}${x.semData ? `${x.atrasado || x.prox ? ' · ' : ''}${u.brl(x.semData)} sem data combinada` : ''}</p>
        <div class="whatsl">${botaoWhats(j, alvo ? alvo.valor : x.falta, alvo ? alvo.data : null, true)}</div></div>`; };
    const meses = Object.keys(R.porMes).filter(k => k !== 'atrasado').sort();
    abrir(`<h3 style="margin:0 0 12px">A receber</h3>
      <div class="kpis k4"><div class="kpi"><span>Total</span><b class="num c-warn">${u.brl(R.total)}</b><small>${R.itens.length} ${R.itens.length === 1 ? 'cliente' : 'clientes'}</small></div><div class="kpi"><span>Atrasado</span><b class="num ${R.atrasado ? 'c-out' : ''}">${u.brl(R.atrasado)}</b><small>já venceu</small></div><div class="kpi"><span>Este mês</span><b class="num">${u.brl(R.esteMes)}</b><small>${u.esc(u.nomeMes(m0).toLowerCase())}</small></div><div class="kpi"><span>Depois</span><b class="num">${u.brl(u.r2(R.depois + R.semData))}</b><small>${R.semData ? `${u.brl(R.semData)} sem data` : 'próximos meses'}</small></div></div>
      <h4 class="divt">Por cliente</h4>${R.itens.map(item).join('') || `<p class="c-muted">Ninguém te deve nada agora.</p>`}
      ${R.itens.length ? `<h4 class="divt">Por mês</h4><div class="panel" style="padding:4px 14px">${(R.atrasado ? [['Atrasado', R.atrasado, 'c-out']] : []).concat(meses.map(m => [nm(m), R.porMes[m], ''])).concat(R.semData ? [['Sem data combinada', R.semData, 'c-muted']] : []).map(([n, v, cl]) => `<div class="mrow2 rmes"><span class="${cl}">${u.esc(n)}</span><b class="num ${cl}">${u.brl(v)}</b></div>`).join('')}</div>` : ''}
      <p class="aviso">Cada parcela combinada aparece no mês dela; o que falta sem parcela marcada fica em “sem data”. Toque no cliente para abrir o trabalho e registrar o que recebeu.</p>`, null, true);
  }
  /* relatório de vendas do mês (mês do seletor do app), comparando com o mês anterior */
  function relatorio() {
    if (c.semCrm()) return vendas();
    const m = ui.mes, r = c.relatorio(m), a = c.relatorio(u.addMes(m, -1)), nm = u.nomeMes(m).toLowerCase();
    const vs = (x, y, din) => { const d = u.r2(x - y); return d ? `<small class="${d > 0 ? 'c-in' : 'c-out'}">${d > 0 ? '+' : '−'}${din ? u.k0(Math.abs(d)) : Math.abs(d)} vs ${u.esc(u.nomeMes(a.m).toLowerCase())}</small>` : `<small>igual a ${u.esc(u.nomeMes(a.m).toLowerCase())}</small>`; };
    const tabela = (lista, vazio, comFechou) => lista.length ? `<div class="panel" style="padding:4px 14px">${lista.map(([n, x]) => `<div class="mrow2 rrel"><span>${u.esc(n)}<small class="c-muted">${x.n} ${x.n === 1 ? 'cliente' : 'clientes'}${comFechou ? ` · ${x.fechou} ${x.fechou === 1 ? 'fechou' : 'fecharam'}` : ''}</small></span><b class="num">${x.valor ? u.k0(x.valor) : ''}</b></div>`).join('')}</div>` : `<p class="c-muted" style="font-size:.86rem">${vazio}</p>`;
    return `<section class="sec"><div class="kpis k4"><div class="kpi"><span>Pedidos de orçamento</span><b class="num">${r.pedidos}</b>${vs(r.pedidos, a.pedidos)}</div><div class="kpi"><span>Fecharam</span><b class="num c-in">${r.fechados}</b><small>${u.k0(r.vendido)} vendido${r.taxa == null ? '' : ` · ${r.taxa}% dos que decidiram`}</small></div><div class="kpi"><span>Faturou</span><b class="num">${u.k0(r.faturou)}</b>${vs(r.faturou, a.faturou, true)}</div><div class="kpi"><span>Lucro</span><b class="num ${r.lucro >= 0 ? 'c-in' : 'c-out'}">${u.k0(r.lucro)}</b>${r.custos ? `<small>−${u.k0(r.custos)} de freelas e gastos</small>` : vs(r.lucro, a.lucro, true)}</div></div></section>
      <div class="rel-grid"><section class="sec"><div class="sec-h"><h2>${u.svg('user')}De onde vieram os clientes</h2></div>${tabela(r.origem, `Nenhum pedido em ${u.esc(nm)}.`, true)}</section>
      <section class="sec"><div class="sec-h"><h2>${u.svg('trending-up')}O que você vendeu</h2></div>${tabela(r.tipos, `Nada fechado em ${u.esc(nm)}.`)}</section>
      <section class="sec"><div class="sec-h"><h2>${u.svg('x')}Por que não fecharam</h2></div>${tabela(r.motivos, `Ninguém desistiu em ${u.esc(nm)}.`)}</section>
      <section class="sec"><div class="sec-h"><h2>${u.svg('message-circle')}Esperando resposta</h2></div>${r.esperando.length ? `<div class="panel" style="padding:4px 10px">${r.esperando.map(j => { const lk = c.linkConversa(j, c.msgRetorno(j)); return `<div class="mrow2 rrel"><button type="button" class="lnk" data-a="editJ" data-id="${u.esc(j.ID)}">${u.esc(j['CLIENTE'])}<small class="c-muted">há ${c.semResposta(j)} dias sem resposta</small></button>${lk ? `<a class="whats mini" href="${u.esc(lk)}" target="_blank" rel="noopener noreferrer">${u.svg('message-circle')}Chamar</a>` : ''}</div>`; }).join('')}</div>` : `<p class="c-muted" style="font-size:.86rem">Ninguém esperando há ${c.DIAS_RESPOSTA} dias ou mais.</p>`}</section></div>
      <p class="aviso">Pedidos = orçamentos enviados no mês; fecharam e não fecharam contam pelo dia em que você mudou a etapa. Faturou = o que caiu na conta no mês; lucro = faturou − freelas e gastos dos trabalhos.</p>`;
  }
  function vendas() {
    const m0 = u.mes(u.hoje()), f = c.funil(m0), tx = f.fechados + f.perdidos ? Math.round(f.fechados / (f.fechados + f.perdidos) * 100) : null;
    if (c.semCrm()) return `<section class="sec"><div class="panel" style="padding:16px"><h2 style="margin:0 0 6px">${u.svg('user')}Falta 1 passo para usar as vendas (CRM)</h2><p class="c-muted" style="margin:0">Abra o Supabase › SQL Editor › New query, cole o arquivo <b>atualizacao-crm.sql</b> e toque em Run. Depois é só abrir o app de novo.</p></div></section>`;
    return `<section class="sec"><div class="sec-h"><h2>${u.svg('trending-up')}Vendas de ${u.esc(u.nomeMes(m0).toLowerCase())}</h2></div><div class="kpis k4">
      <div class="kpi"><span>Orçamentos</span><b class="num">${f.enviados}</b><small>clientes novos no mês</small></div>
      <div class="kpi"><span>Fecharam</span><b class="num c-in">${f.fechados}</b><small>${tx == null ? 'no mês' : `${tx}% dos que decidiram`}</small></div>
      <div class="kpi"><span>Não fecharam</span><b class="num">${f.perdidos}</b><small>no mês</small></div>
      <div class="kpi"><span>Esperando resposta</span><b class="num ${f.esperando ? 'c-warn' : ''}">${f.esperando}</b><small>há ${c.DIAS_RESPOSTA} dias ou mais</small></div></div></section>`;
  }
  /* cliente novo: o mínimo para começar (o resto vai na ficha) */
  function formLead() {
    if (c.semCrm()) { toast('Falta rodar a atualização do CRM no Supabase'); return; }
    abrir(`<h3 style="margin:0 0 12px">Novo cliente</h3>
      ${campo('Nome', `<input class="txt" id="nN" required placeholder="Ex.: Ana e Pedro">`)}
      ${campo('WhatsApp', `<input class="txt" id="nW" inputmode="tel" placeholder="(19) 9…">`)}
      <div class="grid2">${campo('Tipo de evento', `<select class="txt" id="nT">${opts(Object.keys(TIPOEV), 'Casamento')}</select>`)}${campo('Data do evento', `<input class="txt" id="nD" type="date" data-dig>`)}</div>
      ${campo('De onde veio', `<div class="rchips">${ORIGENS.map((o, i) => `<input type="radio" name="nO" id="nO${i}" value="${u.esc(o)}" ${!i ? 'checked' : ''}><label for="nO${i}">${u.esc(o)}</label>`).join('')}</div>`)}
      ${campo('O que pediu', `<textarea class="txt" id="nB" rows="3" placeholder="Ex.: filme do casamento, igreja e festa, uns 200 convidados"></textarea>`)}
      <button class="save" type="submit">Criar cliente</button>`, () => {
      const nome = val('nN').trim(); if (!nome) { toast('Coloque o nome do cliente'); return false; }
      const o = document.querySelector('#s2 input[name=nO]:checked'), h = u.hoje(), id = db.novoId('TRABALHOS');
      db.salvar('TRABALHOS', { ID: id, 'CLIENTE': nome, 'TIPO DE EVENTO': val('nT'), 'DATA DO EVENTO': val('nD'), 'TELEFONE': val('nW').trim(), 'BRIEFING': val('nB'), 'ETAPA': 'Orçamento', 'CRM': JSON.stringify({ origem: o ? o.value : '', criado: h, enviado: h, contato: h }) });
      fechar(); render(false); toast(`${nome} entrou em “Orçamento”`, () => { db.apagar('TRABALHOS', id); render(false); }, 'Desfazer');
    });
  }
  /* venda na ficha: de onde veio, último contato, "mandei o orçamento", fechou / não fechou e o WhatsApp para retomar a conversa.
     O orçamento em si o João faz por fora; aqui só fica anotado (e conta nos números do mês) */
  function blocoVenda(j) {
    if (c.semCrm() || !c.naoFechado(j)) return '';
    const k = c.crm(j), n = c.semResposta(j), lk = j['ETAPA'] !== 'Perdido' && c.linkConversa(j, c.msgRetorno(j));
    const fatos = [k.criado ? `chamou em ${u.ddmmaa(k.criado)}` : '', k.enviado ? `orçamento enviado em ${u.ddmmaa(k.enviado)}` : '', n != null ? (n ? `último contato há ${n} ${n > 1 ? 'dias' : 'dia'}` : 'falou hoje') : ''].filter(Boolean);
    return `<div class="jsec" id="jVenda"><h4>${u.svg('trending-up')} Venda</h4>
      ${fatos.length ? `<p class="c-muted" style="margin:0 0 10px;font-size:.84rem">${u.esc(fatos.join(' · '))}</p>` : ''}
      ${campo('De onde veio', `<select class="txt" id="oOg">${opts([['', '—']].concat(ORIGENS), k.origem || '')}</select>`)}
      ${lk ? `<a class="whats" href="${u.esc(lk)}" target="_blank" rel="noopener noreferrer" data-a="chameiJ" data-id="${u.esc(j.ID)}" style="width:100%;justify-content:center">${u.svg('message-circle')}Perguntar se viu o orçamento</a>` : j['ETAPA'] !== 'Perdido' ? '<p class="aviso">Coloque o WhatsApp do cliente (mais abaixo) para mandar mensagem daqui.</p>' : ''}
      <div class="grid2" style="margin-top:10px">${j['ETAPA'] === 'Perdido' ? `<button type="button" class="btn2" data-a="reabrirJ" data-id="${u.esc(j.ID)}" style="grid-column:1/-1">${u.svg('undo-2')}Voltar a negociar</button>` : `<button type="button" class="btn2 ok" data-a="fechouJ" data-id="${u.esc(j.ID)}">${u.svg('check')}Fechou!</button><button type="button" class="btn2 perigo" data-a="perdeuJ" data-id="${u.esc(j.ID)}">${u.svg('x')}Não fechou</button>`}</div>
      ${j['ETAPA'] === 'Perdido' && k.motivo ? `<p class="aviso">Não fechou: <b>${u.esc(k.motivo)}</b>${k.perdido ? ` (${u.esc(u.ddmmaa(k.perdido))})` : ''}.</p>` : ''}</div>`;
  }
  function crmSalvar(id, mudar, extra) {
    const j = db.achar('TRABALHOS', id); if (!j) return;
    db.salvar('TRABALHOS', Object.assign({ ID: id, 'CRM': JSON.stringify(Object.assign(c.crm(j), mudar)) }, extra || {}));
  }
  function perdeu(id) {
    const j = db.achar('TRABALHOS', id); if (!j) return;
    abrir(`<h3 style="margin:0 0 12px">${u.esc(j['CLIENTE'])} não fechou</h3>${campo('Por quê?', `<div class="rchips">${MOTIVOS.map((m, i) => `<input type="radio" name="pM" id="pM${i}" value="${u.esc(m)}" ${!i ? 'checked' : ''}><label for="pM${i}">${u.esc(m)}</label>`).join('')}</div>`)}
      <p class="aviso">Fica guardado em “Não fecharam”, para você ver no fim do mês o que mais faz perder cliente. Dá para voltar a negociar depois.</p><button class="save" type="submit">Salvar</button>`, () => {
      const m = document.querySelector('#s2 input[name=pM]:checked');
      moverJob(id, 'Perdido', true); crmSalvar(id, { motivo: m ? m.value : '', perdido: u.hoje() }); fechar(); render(false); toast(`${j['CLIENTE']}: não fechou`);
    });
  }

  /* ---------- calendário dos dias trabalhados ---------- */
  const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const semDias = () => db.faltando && db.faltando.has('DIAS');
  const diaLongo = d => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  function calendario() {
    if (semDias()) return `<section class="sec"><div class="panel" style="padding:18px"><h2 style="margin:0 0 8px">${u.svg('calendar-days')}Falta 1 passo para usar o calendário</h2>
      <p class="c-muted" style="margin:0">O Supabase ainda não tem a “gaveta” dos dias. Abra o Supabase › SQL Editor › New query, cole o arquivo <b>atualizacao-novembro.sql</b> e toque em Run. Depois é só abrir o app de novo.</p></div></section>`;
    const m = ui.mes, k = c.calendario(m), h = u.hoje(), sel = ui.calSel || (ui.calSel = new Set()), multi = !!ui.calMulti;
    const pula = new Date(m + '-01T12:00:00').getDay(), nDias = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
    const visDia = {}; c.todasVisitas().filter(v => u.mes(v.data) === m).forEach(v => (visDia[v.data] || (visDia[v.data] = [])).push(v));
    let cel = SEMANA.map(x => `<span class="cs">${x}</span>`).join('') + '<span class="cd vaz"></span>'.repeat(pula);
    for (let d = 1; d <= nDias; d++) {
      const data = `${m}-${String(d).padStart(2, '0')}`, x = k.porData[data];
      const cores = x ? x.dias.map(z => c.corEmpresa(z.empresa)).concat(x.eventos.map(() => c.corEmpresa('Darzan Produções'))) : [];
      const falta = !!x && x.dias.some(z => z.valor > 0 && !c.diaPago(z)), vd = x ? u.sum(x.dias, z => z.valor) + u.sum(x.eventos, j => c.num(j['VALOR TOTAL'])) : 0, dow = (pula + d - 1) % 7;
      const vd0 = visDia[data] || [], itens = (x ? x.dias.map(z => [c.corEmpresa(z.empresa), z.desc || z.empresa]).concat(x.eventos.map(j => [c.corEmpresa('Darzan Produções'), j['CLIENTE']])) : []).concat(vd0.map(v => [COR_VIS, v.tipo + ' · ' + v.job['CLIENTE']]));
      const rot = `${d} de ${u.nomeMes(m).toLowerCase()}: ${cores.length ? cores.length + (cores.length > 1 ? ' trabalhos' : ' trabalho') : 'sem trabalho'}${vd0.length ? `, ${vd0.length} ${vd0.length > 1 ? 'visitas ou reuniões' : 'visita ou reunião'}` : ''}${falta ? ', falta receber' : ''}`;
      cel += `<button type="button" class="cd${dow === 0 || dow === 6 ? ' fds' : ''}${data === h ? ' hoje' : ''}${itens.length ? ' tem' : ''}${falta ? ' falta' : ''}${sel.has(data) ? ' sel' : ''}${data > h ? ' fut' : ''}" data-a="calDia" data-v="${data}" aria-label="${u.esc(rot)}"${multi ? ` aria-pressed="${sel.has(data)}"` : ''}><b>${d}</b><span class="pts">${itens.slice(0, 3).map(([cor, t]) => `<i style="--c:${cor}"><em>${u.esc(t)}</em></i>`).join('')}${itens.length > 3 ? `<em class="mais">+${itens.length - 3}</em>` : ''}</span>${vd ? `<small class="vd num">${Math.round(vd).toLocaleString('pt-BR')}</small>` : ''}</button>`;
    }
    return `<div class="ag-cal"><section class="sec"><div class="sec-h"><h2>${u.svg('calendar-days')}Calendário</h2><button class="chip" type="button" data-a="calMulti" aria-pressed="${multi}">${u.svg(multi ? 'x' : 'list-checks')}${multi ? 'Cancelar' : 'Marcar vários dias'}</button></div>
        ${multi ? `<p class="dica-q">${u.svg('hand-coins')}Toque nos dias que você trabalhou e depois em “Marcar”.</p>` : ''}
        <div class="panel calw"><div class="calh"><button type="button" class="chip mini" data-a="mes" data-d="-1" aria-label="Mês anterior" ${c.meses().indexOf(m) <= 0 ? 'disabled' : ''}>${u.svg('chevron-left')}</button><b>${u.esc(u.cap(u.nomeMes(m)))} ${m.slice(0, 4)}</b><button type="button" class="chip mini" data-a="mes" data-d="1" aria-label="Próximo mês" ${c.meses().indexOf(m) >= c.meses().length - 1 ? 'disabled' : ''}>${u.svg('chevron-right')}</button>${m !== u.mes(h) ? `<button type="button" class="chip mini" data-a="irMes" data-v="${u.mes(h)}">Hoje</button>` : ''}</div>
        <div class="cal" role="group" aria-label="Dias de ${u.esc(u.nomeMes(m).toLowerCase())}">${cel}</div></div>
        ${multi ? `<button type="button" class="save" data-a="calMarcar" ${sel.size ? '' : 'disabled'} style="margin-top:12px">Marcar ${sel.size || ''} ${sel.size === 1 ? 'dia' : 'dias'}</button>` : ''}
        <div class="leg">${c.empresasDias().map(e => `<span><i style="background:${c.corEmpresa(e)}"></i>${u.esc(e)}</span>`).join('')}<span><i style="background:${COR_VIS}"></i>Visita ou reunião</span><span><i class="lf"></i>falta receber</span></div>${(() => { const xs = Object.values(k.porData); return linhaValor({ bruto: u.r2(u.sum(xs, x => valorDia(x).bruto)), custos: u.r2(u.sum(xs, x => valorDia(x).custos)), liq: u.r2(u.sum(xs, x => valorDia(x).liq)) }, 'Trabalhos em ' + u.esc(u.nomeMes(m).toLowerCase())); })()}</section>${proximoBloco()}</div>`;
  }
  /* dias trabalhados do mês (Agenda › Dias trabalhados): números, lista com "Ligar pagamento", empresas e o ano */
  function diasTrab() {
    if (semDias()) return '';
    const m = ui.mes, k = c.calendario(m);
    const vistos = new Set();
    const linhas = k.datas.flatMap(dt => k.porData[dt].dias.map(z => { const pg = c.diaPago(z);
      if (z.grupo) { if (vistos.has(z.grupo)) return ''; vistos.add(z.grupo); }
      const g = c.doGrupo(z.grupo), vt = g.length ? u.r2(u.sum(g, d => d.valor)) : z.valor, quando = g.length > 1 ? `${g.map(d => +d.data.slice(8, 10)).join(g.length === 2 ? ' e ' : ', ')}/${u.dm(g[0].data).split('/')[1] || ''} · ${g.length} dias, uma paga` : u.dm(z.data);
      return `<button type="button" class="it btn diai${g.length > 1 ? ' junto' : ''}" data-a="editDia" data-id="${u.esc(z.id)}"><span class="pto" style="background:${c.corEmpresa(z.empresa)}"></span><div style="min-width:0"><div class="t">${u.esc(z.desc || z.empresa)}</div><div class="m"><span>${u.esc(quando)}</span><span>·</span><span>${u.esc(z.empresa)}</span>${vt ? (pg ? '<span class="pago">pago</span>' : '<span class="prev">a receber</span>') : g.length > 1 ? '<span class="prev">valor a combinar</span>' : ''}</div></div><div class="v num">${vt ? u.brl(vt) : ''}</div></button>`; })
      .concat(k.porData[dt].eventos.map(j => `<button type="button" class="it btn diai" data-a="editJ" data-id="${u.esc(j.ID)}"><span class="pto" style="background:${c.corEmpresa('Darzan Produções')}"></span><div style="min-width:0"><div class="t">${u.esc(j['CLIENTE'])}</div><div class="m"><span>${u.esc(u.dm(dt))}</span><span>·</span><span>evento da Darzan${c.horario(j) ? ' · ' + u.esc(c.horario(j)) : ''}</span></div></div><div class="v num">${c.num(j['VALOR TOTAL']) ? u.brl(c.num(j['VALOR TOTAL'])) : ''}${c.custos(j).length && c.sobraTrabalho(j) != null ? `<small class="liq">líquido ${u.brl(c.sobraTrabalho(j))}</small>` : ''}</div></button>`))).join('');
    return `<section class="sec"><div class="kpis k4"><div class="kpi"><span>Dias trabalhados</span><b class="num">${k.trabalhados}</b><small>${k.agendados ? `+ ${k.agendados} marcado${k.agendados > 1 ? 's' : ''} para frente` : u.nomeMes(m).toLowerCase()}</small></div><div class="kpi"><span>Valor dos dias</span><b class="num c-in">${u.k0(k.valor)}</b><small>soma do mês</small></div><div class="kpi"><span>A receber</span><b class="num c-warn">${u.k0(k.aReceber)}</b><small>dias ainda sem pagamento</small></div><div class="kpi"><span>Média por dia</span><b class="num">${u.k0(k.media)}</b><small>nos dias com valor</small></div></div></section>
      <section class="sec dias-s"><div class="sec-h"><h2>${u.svg('list-checks')}Dias de ${u.esc(u.nomeMes(m).toLowerCase())}</h2><button class="chip" type="button" data-a="ligarPag">${u.svg('link-2')}Ligar pagamento</button></div>
        <div class="panel" style="padding:4px 10px">${linhas || vazio(['calendar-days', '#9cc6ff', '#2a62e0'], 'Nenhum dia marcado neste mês. Toque num dia do calendário.')}</div>
        <p class="aviso">Recebeu um pagamento por vários dias (ex.: R$ 500 por sábado e domingo)? Toque em “Ligar pagamento”, escolha o Pix e os dias: o app divide o valor e conta cada dia como um trabalho.</p></section>
      ${k.empresas.length ? `<section class="sec emp-s"><div class="panel" style="padding:4px 14px">${k.empresas.map(x => `<div class="empd"><i class="pto" style="background:${x.cor}"></i><div style="min-width:0"><b>${u.esc(x.empresa)}</b><small>${x.n} ${x.n > 1 ? 'dias' : 'dia'}${x.aReceber ? ` · <span class="c-warn">${u.brl(x.aReceber)} a receber</span>` : ''}</small></div><b class="num">${x.valor ? u.brl(x.valor) : '—'}</b></div>`).join('')}</div></section>` : ''}
      ${(() => { const a = c.anoTrabalho(m.slice(0, 4)), mx = Math.max(1, ...a.meses.map(x => x.dias)); return `<section class="sec ano-s"><div class="sec-h"><h2>${u.svg('chart-column')}${u.esc(a.ano)}: ${a.total} ${a.total === 1 ? 'dia trabalhado' : 'dias trabalhados'}</h2></div><div class="panel" style="padding:14px">
        <div class="anob" role="group" aria-label="Dias trabalhados por mês em ${u.esc(a.ano)}">${a.meses.map(x => `<button type="button" class="mb${x.m === m ? ' on' : ''}" data-a="irMes" data-v="${x.m}" aria-label="${u.esc(u.nomeMes(x.m))}: ${x.dias} ${x.dias === 1 ? 'dia' : 'dias'}"><b class="num">${x.dias || ''}</b><i style="height:${x.dias ? Math.max(x.dias / mx * 80, 6) : 2}px"></i><span>${u.CURTO[+x.m.slice(5) - 1]}</span></button>`).join('')}</div>
        ${a.empresas.length ? `<div class="leg" style="margin-top:12px">${a.empresas.map(e => `<span><i style="background:${e.cor}"></i>${u.esc(e.empresa)}: ${e.n} ${e.n === 1 ? 'dia' : 'dias'}${e.valor ? ` · ${u.k0(e.valor)}` : ''}</span>`).join('')}${a.agendados ? `<span>+ ${a.agendados} marcado${a.agendados > 1 ? 's' : ''} para frente</span>` : ''}</div>` : ''}</div></section>`; })()}`;
  }
  const COR_VIS = '#bfdcf5';
  /* o que vem por aí (trabalhos, dias marcados e visitas) + botões para marcar; fica embaixo do calendário da Agenda */
  function proximoBloco() {
    const h = u.hoje(), vis = c.todasVisitas().filter(v => !v.feito && v.data >= h).map(v => ({ data: v.data, hora: v.hora, empresa: v.tipo, titulo: v.job['CLIENTE'], vis: v }));
    const pr = c.proximosTrabalhos(6).concat(vis).sort((a, b) => (a.data + (a.hora || '')) < (b.data + (b.hora || '')) ? -1 : 1).slice(0, 5), p0 = pr[0];
    const falta = d => { const n = u.ateHoje(d); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `daqui a ${n} dias`; };
    const item = x => `<button type="button" class="it btn diai" ${x.vis ? `data-a="editVis" data-id="${u.esc(x.vis.job.ID)}" data-v="${u.esc(x.vis.id)}"` : x.job ? `data-a="editJ" data-id="${u.esc(x.job.ID)}"` : `data-a="editDia" data-id="${u.esc(x.dia.id)}"`}><span class="pto" style="background:${x.vis ? COR_VIS : c.corEmpresa(x.empresa)}"></span><div style="min-width:0"><div class="t">${u.esc(x.titulo)}</div><div class="m"><span>${u.esc(u.cap(diaLongo(x.data)))}${x.hora ? ' · ' + u.esc(x.hora) : ''}</span><span>·</span><span>${u.esc(x.empresa)}</span></div></div><div class="v"><span class="due breve">${u.esc(u.quando(x.data))}</span></div></button>`;
    return `<section class="sec ag-prox"><div class="sec-h"><h2>${u.svg('calendar-clock')}Próximo trabalho</h2></div>
      ${p0 ? `<div class="panel prox1"><small class="c-muted">${u.esc(u.cap(falta(p0.data)))}</small>${item(p0)}</div>` : `<div class="panel" style="padding:14px"><p class="c-muted" style="margin:0">Nada marcado daqui para frente.</p></div>`}
      ${pr.length > 1 ? `<div class="panel" style="padding:4px 10px;margin-top:10px">${pr.slice(1).map(item).join('')}</div>` : ''}
      <div class="ag-marcar"><button type="button" class="btn2" data-a="novoJ">${u.svg('plus')}Trabalho</button><button type="button" class="btn2" data-a="novoDia" data-v="${u.esc(h)}">${u.svg('plus')}Dia trabalhado</button><button type="button" class="btn2" data-a="novaVis">${u.svg('plus')}Visita ou reunião</button></div></section>`;
  }
  /* tocar num dia: sem nada marcado já abre para marcar; com algo, mostra o que tem e deixa marcar mais */
  /* quanto vale o dia: bruto (dias marcados + trabalhos da Darzan) e líquido (tirando os freelas e gastos de cada trabalho) */
  const valorDia = x => { const bruto = u.r2(u.sum(x.dias, z => z.valor) + u.sum(x.eventos, j => c.num(j['VALOR TOTAL']))), custos = u.r2(-u.sum(x.eventos.flatMap(j => c.custos(j)), l => l.valor)); return { bruto, custos, liq: u.r2(bruto - custos) }; };
  const linhaValor = (v, rot) => v.bruto ? `<div class="vdia"><span>${rot}</span><b class="num">${u.brl(v.bruto)}</b>${v.custos ? `<small>líquido <b class="num c-in">${u.brl(v.liq)}</b> (−${u.brl(v.custos)} de freelas e gastos)</small>` : ''}</div>` : '';
  function abrirDia(data) {
    const x0 = c.calendario(u.mes(data)).porData[data], vs = c.todasVisitas().filter(v => v.data === data);
    if (!x0 && !vs.length) return formDia([data]);
    const x = x0 || { dias: [], eventos: [] };
    abrir(`<h3 style="margin:0 0 4px">${u.esc(u.cap(diaLongo(data)))}</h3><p class="c-muted" style="margin:0 0 12px">O que você fez neste dia</p>${linhaValor(valorDia(x), 'Neste dia')}
      <div class="panel" style="padding:4px 10px">${x.dias.map(z => `<button type="button" class="it btn diai" data-a="editDia" data-id="${u.esc(z.id)}"><span class="pto" style="background:${c.corEmpresa(z.empresa)}"></span><div style="min-width:0"><div class="t">${u.esc(z.desc || z.empresa)}</div><div class="m"><span>${u.esc(z.empresa)}</span>${z.valor ? (c.diaPago(z) ? '<span class="pago">pago</span>' : '<span class="prev">a receber</span>') : ''}</div></div><div class="v num">${z.valor ? u.brl(z.valor) : ''}</div></button>`).join('')}${x.eventos.map(j => `<button type="button" class="it btn diai" data-a="editJ" data-id="${u.esc(j.ID)}"><span class="pto" style="background:${c.corEmpresa('Darzan Produções')}"></span><div style="min-width:0"><div class="t">${u.esc(j['CLIENTE'])}</div><div class="m"><span>evento da Darzan${c.horario(j) ? ' · ' + u.esc(c.horario(j)) : ''}</span></div></div><div class="v num">${c.num(j['VALOR TOTAL']) ? u.brl(c.num(j['VALOR TOTAL'])) : ''}${c.custos(j).length && c.sobraTrabalho(j) != null ? `<small class="liq">líquido ${u.brl(c.sobraTrabalho(j))}</small>` : ''}</div></button>`).join('')}</div>
      ${vs.length ? `<div class="panel" style="padding:4px 10px;margin-top:10px">${vs.map(v => `<button type="button" class="it btn diai" data-a="editVis" data-id="${u.esc(v.job.ID)}" data-v="${u.esc(v.id)}"><span class="pto" style="background:${COR_VIS}"></span><div style="min-width:0"><div class="t">${u.esc(v.tipo)} · ${u.esc(v.job['CLIENTE'])}</div><div class="m"><span>${v.hora ? 'às ' + u.esc(v.hora) : 'sem hora'}</span>${v.local ? `<span>·</span><span>${u.esc(v.local)}</span>` : ''}${v.feito ? '<span class="pago">feita</span>' : ''}</div></div><div class="v"></div></button>`).join('')}</div>` : ''}
      <button type="button" class="btn2" data-a="novoJ" data-v="${u.esc(data)}" style="width:100%;margin-top:12px">${u.svg('clapperboard')}Novo trabalho da Darzan neste dia</button>
      <button type="button" class="btn2" data-a="novoDia" data-v="${u.esc(data)}" style="width:100%;margin-top:8px">${u.svg('plus')}Marcar outro trabalho neste dia</button>
      <button type="button" class="btn2" data-a="novaVis" data-d="${u.esc(data)}" style="width:100%;margin-top:8px">${u.svg('plus')}Marcar visita ou reunião neste dia</button>`);
  }
  /* entradas que podem ter pago dias: as dos últimos 4 meses, a mais nova primeiro */
  const pagamentosRecentes = () => { const ini = u.addMes(u.mes(u.hoje()), -4) + '-01'; return c.lancs().filter(l => l.valor > 0 && l.grupo === 'Renda' && l.status !== 'Previsto' && l.data >= ini).sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0); };
  const rotPag = l => `${u.dm(l.data)} · ${l.desc} · ${u.brl(l.valor)}`;
  function formDia(datas, z) {
    if (semDias()) { toast('Falta rodar a atualização no Supabase para usar o calendário'); return; }
    const emps = c.empresasDias(), emp0 = z ? z.empresa : 'JPL SOM', outro = !emps.includes(emp0);
    /* dias perto (até 10 dias) da mesma empresa: dá para dizer que são o mesmo trabalho, com uma paga só */
    const viz = z ? c.dias().filter(d => d.id !== z.id && d.empresa === z.empresa && Math.abs(u.ateHoje(d.data) - u.ateHoje(z.data)) <= 10).sort((a, b) => a.data < b.data ? -1 : 1) : [];
    const grp = new Set(z && z.grupo ? c.doGrupo(z.grupo).filter(d => d.id !== z.id).map(d => d.id) : []), vz = z ? (grp.size ? u.sum(c.doGrupo(z.grupo), d => d.valor) : z.valor) : 0;
    /* trabalho de mais de um dia (montagem no sábado, evento no domingo): marca os outros dias aqui mesmo, o valor vira do trabalho todo */
    const d0 = z ? z.data : datas[0], ocup = new Set(viz.map(d => d.data).concat(z && z.grupo ? c.doGrupo(z.grupo).map(d => d.data) : []));
    const perto = datas.length > 1 ? [] : [-3, -2, -1, 1, 2, 3].map(n => u.addDias(d0, n)).filter(d => !ocup.has(d));
    const curto = d => { const x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '') + ' ' + x.getDate(); };
    abrir(`<h3 style="margin:0 0 4px">${z ? 'Editar dia trabalhado' : datas.length > 1 ? `Marcar ${datas.length} dias trabalhados` : 'Marcar dia trabalhado'}</h3>${!z && datas.length === 1 ? `<button type="button" class="btn2" data-a="novoJ" data-v="${u.esc(d0)}" style="width:100%;margin:8px 0 4px">${u.svg('clapperboard')}É trabalho da Darzan? Novo trabalho neste dia</button>` : ''}
      <p class="c-muted" style="margin:0 0 12px">${u.esc(datas.map(d => u.cap(diaLongo(d))).join(' · '))}</p>
      ${campo('Para quem', `<div class="rchips">${emps.map((e, i) => `<input type="radio" name="wE" id="wE${i}" value="${u.esc(e)}" ${e === emp0 ? 'checked' : ''}><label for="wE${i}">${u.esc(e)}</label>`).join('')}<input type="radio" name="wE" id="wEo" value="" ${outro ? 'checked' : ''}><label for="wEo">Outro</label></div>`)}
      <div id="boxOutro" ${outro ? '' : 'hidden'}>${campo('Nome de quem', `<input class="txt" id="wEn" value="${u.esc(outro ? emp0 : '')}" placeholder="Ex.: Buffet Alegria">`)}</div>
      ${campo('O que foi', `<input class="txt" id="wD" value="${u.esc(z ? z.desc : '')}" placeholder="Ex.: som no casamento, corrida, ensaio">`)}
      ${perto.length ? campo('O trabalho teve mais dias?', `<p class="c-muted" style="margin:0 0 8px;font-size:.84rem">Ex.: montagem no sábado e evento no domingo. Marque os outros dias: o valor fica para o trabalho todo.</p><div class="rchips wdias"><input type="checkbox" id="wX0" checked disabled><label for="wX0">${u.esc(curto(d0))}</label>${perto.map(d => `<input type="checkbox" id="wX-${d}" data-xd="${d}"><label for="wX-${d}">${u.esc(curto(d))}</label>`).join('')}</div>`) : ''}
      ${datas.length > 1 ? `<div class="checkline"><input type="checkbox" id="wJ"><label for="wJ">É um trabalho só (uma paga para todos esses dias)</label></div>` : ''}
      ${viz.length ? campo('Mesmo trabalho de outros dias? (uma paga só)', `<div class="panel" style="padding:4px 10px">${viz.map(d => `<div class="checkline"><input type="checkbox" id="wJd-${u.esc(d.id)}" data-jd="${u.esc(d.id)}" ${grp.has(d.id) ? 'checked' : ''}><label for="wJd-${u.esc(d.id)}">${u.esc(u.cap(diaLongo(d.data)))} · ${u.esc(d.desc || d.empresa)}</label></div>`).join('')}</div>`) : ''}
      ${campo(grp.size ? 'Valor do trabalho (todos os dias juntos)' : datas.length > 1 ? 'Valor de cada dia' : 'Valor do dia', `<input class="txt num" id="wV" inputmode="decimal" value="${u.esc(vz ? String(vz.toFixed(2)).replace('.', ',') : '')}" placeholder="Opcional. Ex.: 250,00">`)}
      ${campo('Já recebeu?', `<select class="txt" id="wP">${opts([['', 'Ainda não (fica a receber)']].concat(pagamentosRecentes().map(l => [l.id, rotPag(l)])), z ? z.pag : '')}</select>`)}
      <p class="aviso">Se escolher um pagamento e deixar o valor em branco, o app divide o pagamento entre ${datas.length > 1 ? 'esses dias' : 'os dias ligados a ele'}.</p>
      ${z ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarDia" data-id="${u.esc(z.id)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Marcar</button>'}`,
      () => salvarDia(datas, z));
    const rotV = () => { const lb = $('wV') && $('wV').closest('.campo') && $('wV').closest('.campo').querySelector('.fl'), n = document.querySelectorAll('#s2 input[data-xd]:checked, #s2 input[data-jd]:checked').length + ($('wJ') && $('wJ').checked ? 1 : 0);
      if (lb) lb.textContent = n ? 'Valor do trabalho (todos os dias juntos)' : datas.length > 1 ? 'Valor de cada dia' : 'Valor do dia'; };
    $('s2').addEventListener('change', e => { if (e.target.matches('[data-xd],[data-jd],#wJ')) rotV(); });
    document.querySelectorAll('#s2 input[name=wE]').forEach(r => r.addEventListener('change', () => { $('boxOutro').hidden = !$('wEo').checked; if ($('wEo').checked) $('wEn').focus(); }));
  }
  function salvarDia(datas, z) {
    const r = document.querySelector('#s2 input[name=wE]:checked'), empresa = (r && r.value) || val('wEn').trim() || 'Outro';
    const desc = val('wD').trim(), pag = val('wP'), v = u.num(val('wV'));
    const extras = [...document.querySelectorAll('#s2 input[data-xd]:checked')].map(i => i.dataset.xd);
    if (!z && extras.length) datas = datas.concat(extras).sort();
    const juntos = z ? [...document.querySelectorAll('#s2 input[data-jd]:checked')].map(i => i.dataset.jd) : [], juntoNovo = !z && datas.length > 1 && (extras.length > 0 || !!($('wJ') && $('wJ').checked));
    const g = juntoNovo ? 'G' + Date.now().toString(36).toUpperCase() : z && (juntos.length || extras.length) ? (z.grupo || (c.dias().find(d => juntos.includes(d.id) && d.grupo) || {}).grupo || 'G' + Date.now().toString(36).toUpperCase()) : '';
    let regs = datas.map(d => ({ ID: z ? z.id : db.novoId('DIAS'), 'DATA': d, 'EMPRESA': empresa, 'O QUE FOI': desc, 'VALOR': v > 0 ? u.r2(v) : '', 'PAGAMENTO': pag, 'OBS': c.obsGrupo(z ? z.obs : '', g) }));
    /* um trabalho de vários dias: o valor é do trabalho todo (dividido igual entre os dias) e o pagamento vale para todos */
    const soltos = z && z.grupo ? c.doGrupo(z.grupo).filter(d => d.id !== z.id && !juntos.includes(d.id)) : [];
    if (z && extras.length) regs = regs.concat(extras.map(d => ({ ID: db.novoId('DIAS'), 'DATA': d, 'EMPRESA': empresa, 'O QUE FOI': desc, 'VALOR': '', 'PAGAMENTO': pag, 'OBS': c.obsGrupo('', g) })));
    if (z && juntos.length) regs = regs.concat(juntos.map(id => { const d = c.dias().find(x => x.id === id); return { ID: id, 'PAGAMENTO': pag, 'OBS': c.obsGrupo(d.obs, g) }; }));
    if (g && v > 0) { const p = dividir(v, regs.length); regs.forEach((x, i) => { x['VALOR'] = p[i]; }); } else if (g) regs.forEach(x => { x['VALOR'] = ''; });
    let ops = regs.map(x => ({ op: 'salvar', aba: 'DIAS', registro: x }));
    soltos.forEach(d => ops.push({ op: 'salvar', aba: 'DIAS', registro: { ID: d.id, 'OBS': c.obsGrupo(d.obs, '') } }));
    /* pagamento sem valor: divide o pagamento igual entre todos os dias ligados a ele (os de antes e estes) */
    if (pag && !(v > 0)) { const l = c.lancs().find(x => x.id === pag), ids = new Set(regs.map(x => x.ID)), todos = c.diasDoPagamento(pag).filter(d => !ids.has(d.id)).map(d => d.id).concat([...ids]);
      if (l) { const partes = dividir(l.valor, todos.length); ops = ops.map(o => Object.assign(o, { registro: Object.assign(o.registro, { 'VALOR': partes[todos.indexOf(o.registro.ID)] }) }))
        .concat(todos.filter(id => !ids.has(id)).map(id => ({ op: 'salvar', aba: 'DIAS', registro: { ID: id, 'VALOR': partes[todos.indexOf(id)] } }))); } }
    if (pag) ops = ops.concat(categorizarPag(pag, empresa));
    db.lote(ops); fechar(); ui.calMulti = false; if (ui.calSel) ui.calSel.clear(); render(false);
    toast(z ? (extras.length ? `Trabalho de ${regs.length} dias salvo` : 'Dia atualizado') : datas.length > 1 ? `${datas.length} dias marcados` : 'Dia marcado');
  }
  /* pagamento ligado a dias de trabalho: sem categoria, vira renda igual aos outros pagamentos dessa empresa; sai do Revisar */
  function categorizarPag(pag, empresa) {
    const l = c.lancs().find(x => x.id === pag); if (!l || !empresa) return [];
    const reg = { ID: l.id };
    if (c.semCategoria(l)) {
      const ref = c.lancs().filter(x => x.id !== l.id && x.grupo === 'Renda' && !c.semCategoria(x) && (u.sem(x.cat) === u.sem(empresa) || c.diasDoPagamento(x.id).some(d => d.empresa === empresa))).sort((a, b) => a.data < b.data ? 1 : -1)[0];
      if (!ref) return [];
      Object.assign(reg, { 'GRUPO': 'Renda', 'CATEGORIA': ref.cat, 'SUB-CATEGORIA': ref.sub || '' });
    }
    if (/conferir/i.test(l.obs || '')) reg['OBS'] = String(l.obs).replace(/\s*·\s*conferir\b[^·]*/ig, '').replace(/^\s*conferir\b[^·]*·?\s*/i, '').trim();
    return Object.keys(reg).length > 1 ? [{ op: 'salvar', aba: 'EXTRATO', registro: reg }] : [];
  }
  /* divide um valor em n partes de centavos certos (a última leva a sobra) */
  const dividir = (v, n) => { if (!n) return []; const p = Math.floor(v / n * 100) / 100; return Array.from({ length: n }, (_, i) => i === n - 1 ? u.r2(v - p * (n - 1)) : p); };
  /* ligar um pagamento a vários dias: escolhe o Pix, marca os dias, o app divide (dá para ajustar cada dia) */
  function ligarPagamento(pag, empresa) {
    if (semDias()) { toast('Falta rodar a atualização no Supabase para usar o calendário'); return; }
    const pags = pagamentosRecentes();
    if (!pag) { const doEmp = empresa && pags.find(l => u.sem(l.desc + ' ' + l.cat).includes(u.sem(empresa)) && !c.diasDoPagamento(l.id).length); pag = (doEmp || pags[0] || {}).id || ''; }
    const l = c.lancs().find(x => x.id === pag);
    const dias = c.dias().filter(d => d.pag === pag || !c.diaPago(d)).sort((a, b) => a.data < b.data ? -1 : 1);
    abrir(`<h3 style="margin:0 0 12px">De quais dias é esse pagamento?</h3>
      ${campo('Pagamento', `<select class="txt" id="lpP">${opts(pags.map(x => [x.id, rotPag(x)]), pag) || '<option value="">Nenhuma entrada nos últimos meses</option>'}</select>`)}
      ${dias.length ? `<div class="panel lpdias" style="padding:4px 10px">${dias.map(d => `<div class="lpd"><input type="checkbox" id="lp-${u.esc(d.id)}" data-id="${u.esc(d.id)}" ${d.pag === pag && pag ? 'checked' : !pag || d.pag ? '' : empresa && d.empresa === empresa ? 'checked' : ''}><label for="lp-${u.esc(d.id)}"><b>${u.esc(u.cap(new Date(d.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')))} ${u.esc(u.dm(d.data))}</b><span>${u.esc(d.empresa)}${d.desc ? ' · ' + u.esc(d.desc) : ''}</span></label><input class="txt num" inputmode="decimal" data-v="${u.esc(d.id)}" value="${d.valor ? String(d.valor.toFixed(2)).replace('.', ',') : ''}" aria-label="Valor de ${u.esc(u.dm(d.data))}" placeholder="0,00"></div>`).join('')}</div>
      <button type="button" class="btn2" data-a="dividirPag" style="width:100%;margin-top:10px">${u.svg('sliders-horizontal')}Dividir igual entre os marcados</button>
      <p class="aviso" id="lpTot"></p><button class="save" type="submit">Salvar</button>`
      : `<p class="c-muted">Nenhum dia esperando pagamento. Marque os dias no calendário primeiro.</p>`}`,
      () => salvarLigacao());
    const tot = () => { const pv = (c.lancs().find(x => x.id === val('lpP')) || {}).valor || 0, s = u.r2(u.sum([...document.querySelectorAll('#s2 .lpd')].filter(x => x.querySelector('input[type=checkbox]').checked), x => u.num(x.querySelector('input[data-v]').value)));
      const t = $('lpTot'); if (t) { t.textContent = `Dias marcados: ${u.brl(s)} de ${u.brl(pv)}${Math.abs(s - pv) > 0.009 ? ' (não bate com o pagamento)' : ' ✓'}`; t.classList.toggle('c-warn', Math.abs(s - pv) > 0.009); } };
    const s2 = $('s2'); s2.oninput = tot; s2.onchange = e => { if (e.target.id === 'lpP') ligarPagamento(e.target.value); else tot(); };
    /* só divide igual sozinho se os dias marcados ainda não têm valor (ex.: sábado 150 e domingo 200 ficam como estão, e o total confere com o Pix) */
    const marcados = [...document.querySelectorAll('#s2 .lpd')].filter(x => x.querySelector('input[type=checkbox]').checked);
    if (pag && l && !c.diasDoPagamento(pag).length && marcados.length && marcados.every(x => !u.num(x.querySelector('input[data-v]').value))) dividirMarcados(); else tot();
  }
  function dividirMarcados() {
    const pv = (c.lancs().find(x => x.id === val('lpP')) || {}).valor || 0, marc = [...document.querySelectorAll('#s2 .lpd')].filter(x => x.querySelector('input[type=checkbox]').checked), p = dividir(pv, marc.length);
    marc.forEach((x, i) => { x.querySelector('input[data-v]').value = p[i].toFixed(2).replace('.', ','); });
    $('s2').oninput && $('s2').oninput();
  }
  function salvarLigacao() {
    const pag = val('lpP'); if (!pag) return;
    const ops = [];
    document.querySelectorAll('#s2 .lpd').forEach(x => { const id = x.querySelector('input[type=checkbox]').dataset.id, d = c.dias().find(z => z.id === id), v = u.num(x.querySelector('input[data-v]').value);
      if (x.querySelector('input[type=checkbox]').checked) ops.push({ op: 'salvar', aba: 'DIAS', registro: { ID: id, 'PAGAMENTO': pag, 'VALOR': v > 0 ? u.r2(v) : '' } });
      else if (d && d.pag === pag) ops.push({ op: 'salvar', aba: 'DIAS', registro: { ID: id, 'PAGAMENTO': '' } }); });
    /* trabalho de vários dias: ligou um dia, ligam todos (uma paga só) */
    ops.filter(o => o.registro['PAGAMENTO']).forEach(o => { const d = c.dias().find(z => z.id === o.registro.ID); if (d && d.grupo) c.doGrupo(d.grupo).forEach(x => { if (!ops.some(y => y.registro.ID === x.id)) ops.push({ op: 'salvar', aba: 'DIAS', registro: { ID: x.id, 'PAGAMENTO': pag } }); }); });
    const d1 = ops.map(o => c.dias().find(z => z.id === o.registro.ID && o.registro['PAGAMENTO'])).find(Boolean);
    const n = ops.filter(o => o.registro['PAGAMENTO']).length;
    db.lote(ops.concat(d1 ? categorizarPag(pag, d1.empresa) : []));
    $('s2').oninput = null; $('s2').onchange = null; fechar(); render(false); toast(n ? `Pagamento ligado a ${n} ${n > 1 ? 'dias' : 'dia'}` : 'Pagamento sem dias');
  }

  /* clientes que pagam todo mês: quanto rendeu cada mês, a média e o total */
  function recorrentes(rs) {
    const m0 = u.mes(u.hoje());
    return `<section class="sec"><div class="sec-h"><h2>${u.svg('refresh-cw')}Clientes recorrentes</h2><button class="chip" type="button" data-a="novoRec" style="border-color:var(--blue);color:var(--blue-hi)">${u.svg('plus')} Novo</button></div>
      ${rs.length ? rs.map((j, i) => {
        const g = c.ganhosPorMes(j), ms = Object.keys(g).sort(), ini = ms[0] || m0, lista = [];
        for (let m = ini; m <= m0; m = u.addMes(m, 1)) lista.push(m);
        const tot = u.sum(Object.values(g), v => v), meses = lista.length, media = meses ? tot / meses : 0, n = c.recebimentos(j);
        return `<div class="panel recp"><button type="button" class="rech" data-a="editJ" data-id="${u.esc(j.ID)}"><span>${u.ti(TIPOEV[j['TIPO DE EVENTO']] ? [TIPOEV[j['TIPO DE EVENTO']][0], TIPOEV[j['TIPO DE EVENTO']][1], TIPOEV[j['TIPO DE EVENTO']][2]] : ['user', '#9cc6ff', '#2a62e0'])}</span><div style="min-width:0"><b>${u.esc(j['CLIENTE'])}</b><small>${u.esc(j['O QUE FOI FECHADO'] || j['TIPO DE EVENTO'] || '')}</small></div>${u.svg('chevron-right')}</button>${resumoPacote(j)}
          <div class="kpis recstats"><div class="kpi"><span>Este mês</span><b class="num c-in">${u.k0(g[m0] || 0)}</b><small>${u.nomeMes(m0).toLowerCase()}</small></div><div class="kpi"><span>Média por mês</span><b class="num">${u.k0(media)}</b><small>em ${meses} ${meses > 1 ? 'meses' : 'mês'}</small></div><div class="kpi"><span>Total</span><b class="num">${u.k0(tot)}</b><small>desde ${u.nomeMes(ini).toLowerCase()}${ini.slice(0, 4) !== m0.slice(0, 4) ? ' de ' + ini.slice(0, 4) : ''}</small></div><div class="kpi"><span>Pagamentos</span><b class="num">${n.length}</b><small>${n.length ? 'último em ' + u.dm(n[n.length - 1].data) : '—'}</small></div></div>
          ${blocoProd(j)}
          <h4 class="divt">Histórico</h4>${histProd(j)}
          <div class="chart" id="chRec${i}" data-id="${u.esc(j.ID)}" style="margin-top:12px"></div>
          ${c.semCrm() ? `<div class="recm">${lista.slice().reverse().map(m => `<div class="mrow2"><span>${u.cap(u.nomeMes(m))}${m.slice(0, 4) !== m0.slice(0, 4) ? ' ' + m.slice(0, 4) : ''}</span><b class="num ${g[m] ? '' : 'c-muted'}">${g[m] ? u.brl(g[m]) : '—'}</b></div>`).join('')}</div>` : ''}</div>`;
      }).join('') : `<div class="panel">${vazio(['refresh-cw', '#c9a7ff', '#7a35e6'], 'Nenhum cliente recorrente ainda. Abra um trabalho e toque em “Recorrente”.')}</div>`}
      <p class="aviso">Cliente recorrente é quem te paga todo mês (social media, pacote de vídeos). Ele não fica no quadro; aqui aparece quanto rendeu em cada mês, somando as entradas com o nome dele.</p></section>`;
  }
  /* ---------- pacote mensal (igual ao Finance Maker): combinado, quadro dos vídeos do mês, captações, extras e mensalidade ---------- */
  const SELO_PAC = { pago: ['pago', 'c-in'], receber: ['a receber', 'c-warn'], atrasado: ['atrasado', 'c-out'], sem: ['sem mensalidade', 'c-muted'] };
  function resumoPacote(j) {
    if (c.semCrm()) return '';
    const m0 = u.mes(u.hoje()), x = c.mesPacote(j, m0), pk = x.pk, s0 = SELO_PAC[x.sit];
    return `<div class="pacr">${pk.valor ? `<p><b class="num">${u.brl(pk.valor)}</b>/mês${pk.dia ? ` · vence dia ${pk.dia}` : ''} · <span class="selo ${s0[1]}">${s0[0]}</span></p>` : ''}
      ${pk.videos || x.vs.length ? `<p class="c-muted">Vídeos de ${u.esc(u.nomeMes(m0).toLowerCase())}: <b>${x.entregues} de ${x.previstos}</b> entregues${pk.captacoes || x.capt ? ` · captações ${x.capt} de ${pk.captacoes}` : ''}${x.aCobrar ? ` · <span class="c-warn">${u.brl(x.aCobrar)} de extras a cobrar</span>` : ''}</p>` : ''}
      <button type="button" class="btn2" data-a="pacote" data-id="${u.esc(j.ID)}" style="width:100%;margin-top:8px">${u.svg(pk.valor ? 'layers' : 'plus')}${pk.valor ? 'Quadro de vídeos do mês' : 'Combinar pacote mensal'}</button></div>`;
  }
  function quadroPacote(id, m) {
    const j = db.achar('TRABALHOS', id); if (!j) return;
    m = m || ui.pacMes || u.mes(u.hoje()); ui.pacMes = m;
    const x = c.mesPacote(j, m), pk = x.pk, s0 = SELO_PAC[x.sit], m0 = u.mes(u.hoje()), preco = c.num((c.crm(j).precos || {}).video) || c.PRECOS_PROD.video;
    const card = (v, i) => `<div class="vcard${v.extra ? ' extra' : ''}"><span class="t">${u.esc(v.nome)}</span>${v.extra ? `<small class="c-warn">extra · ${u.brl(c.num(v.valor))}${v.cobrado ? ' · cobrado' : ''}</small>` : ''}
      <span class="vbt">${v.etapa > 0 ? `<button type="button" class="x" data-a="vidMove" data-id="${u.esc(id)}" data-v="${i}" data-d="-1" aria-label="Voltar ${u.esc(v.nome)}">${u.svg('chevron-left')}</button>` : ''}${v.etapa < 3 ? `<button type="button" class="x" data-a="vidMove" data-id="${u.esc(id)}" data-v="${i}" data-d="1" aria-label="Avançar ${u.esc(v.nome)}">${u.svg('chevron-right')}</button>` : ''}<button type="button" class="x" data-a="vidTira" data-id="${u.esc(id)}" data-v="${i}" aria-label="Tirar ${u.esc(v.nome)}">${u.svg('x')}</button></span></div>`;
    const hist = []; for (let k = 5; k >= 0; k--) { const mm = u.addMes(m0, -k), y = c.mesPacote(j, mm); hist.push(`<div class="mrow2 rmes"><span>${u.esc(u.cap(u.nomeMes(mm)))}<small class="c-muted">${y.vs.length ? `${y.entregues} de ${y.previstos} vídeos` : 'sem vídeos no quadro'}</small></span><span class="selo ${SELO_PAC[y.sit][1]}">${y.rec ? u.brl(y.rec) + ' · ' : ''}${SELO_PAC[y.sit][0]}</span></div>`); }
    abrir(`<h3 style="margin:0 0 2px">${u.esc(j['CLIENTE'])}</h3><p class="c-muted" style="margin:0 0 12px">Pacote mensal</p>
      <details class="pacform"${pk.valor ? '' : ' open'}><summary>${pk.valor ? `${u.brl(pk.valor)}/mês${pk.dia ? ` · dia ${pk.dia}` : ''} · ${pk.videos} vídeos e ${pk.captacoes} captações por mês` : 'Combinar o pacote'} <span class="c-muted">· editar</span></summary>
        <div class="grid2">${campo('Valor por mês', `<input class="txt num" id="pV" inputmode="decimal" value="${pk.valor ? String(pk.valor.toFixed(2)).replace('.', ',') : ''}" placeholder="R$ 0,00">`)}${campo('Paga todo dia', `<input class="txt num" id="pD" inputmode="numeric" value="${pk.dia || ''}" placeholder="ex.: 10">`)}</div>
        <div class="grid2">${campo('Vídeos por mês', `<input class="txt num" id="pVi" inputmode="numeric" value="${pk.videos || ''}">`)}${campo('Captações por mês', `<input class="txt num" id="pCa" inputmode="numeric" value="${pk.captacoes || ''}">`)}</div>
        ${campo('O que foi combinado', `<textarea class="txt" id="pE" rows="2" placeholder="Ex.: 8 reels + 1 captação, legenda inclusa">${u.esc(pk.escopo)}</textarea>`)}
        <button type="button" class="save" data-a="pacSalva" data-id="${u.esc(id)}" style="margin-top:10px">Salvar pacote</button><p class="c-muted" style="font-size:.8rem;margin:8px 2px 0">Com valor e dia, a mensalidade vira “a receber” todo mês (com aviso) e o app liga sozinho quando o Pix cair.</p></details>
      <div class="pacmes"><button type="button" class="chip mini" data-a="pacMes" data-id="${u.esc(id)}" data-v="${u.addMes(m, -1)}" aria-label="Mês anterior">${u.svg('chevron-left')}</button><b>${u.esc(u.cap(u.nomeMes(m)))} ${m.slice(0, 4)}</b><button type="button" class="chip mini" data-a="pacMes" data-id="${u.esc(id)}" data-v="${u.addMes(m, 1)}" aria-label="Próximo mês">${u.svg('chevron-right')}</button></div>
      <div class="kpis k4 pack"><div class="kpi"><span>Mensalidade</span><b class="num ${s0[1]}">${pk.valor ? u.brl(pk.valor) : '—'}</b><small>${x.rec ? `${u.brl(x.rec)} recebido · ` : ''}${s0[0]}${x.venc && x.sit !== 'pago' ? ` (dia ${u.dm(x.venc)})` : ''}</small></div><div class="kpi"><span>Vídeos</span><b class="num">${x.entregues} de ${x.previstos}</b><small>entregues</small></div>
        <div class="kpi"><span>Captações</span><b class="num">${x.capt}${pk.captacoes ? ` de ${pk.captacoes}` : ''}</b><small class="capbt"><button type="button" class="x" data-a="capt" data-id="${u.esc(id)}" data-d="-1" aria-label="Menos uma captação">−</button><button type="button" class="x" data-a="capt" data-id="${u.esc(id)}" data-d="1" aria-label="Mais uma captação">+</button></small></div>
        <div class="kpi"><span>Extras</span><b class="num ${x.aCobrar ? 'c-warn' : ''}">${u.brl(u.sum(x.extras, v => c.num(v.valor)))}</b><small>${x.aCobrar ? `<button type="button" class="chip mini" data-a="cobrarExtras" data-id="${u.esc(id)}">Cobrar ${u.brl(x.aCobrar)}</button>` : x.extras.length ? 'cobrados' : 'nenhum'}</small></div></div>
      <div class="vquadro">${c.ETAPAS_VID.map((n, e) => { const l = x.vs.map((v, i) => [v, i]).filter(([v]) => v.etapa === e); return `<div class="vcol" data-e="${e}"><h5>${n} <em>${l.length}</em></h5>${l.map(([v, i]) => card(v, i)).join('') || '<p class="c-muted vaziocol">—</p>'}</div>`; }).join('')}</div>
      <div class="vadd"><input class="txt" id="vN" placeholder="Novo vídeo, ex.: reels do lançamento" aria-label="Nome do vídeo"><input class="txt num" id="vX" inputmode="decimal" placeholder="extra? R$" aria-label="Valor se for extra" value="${pk.videos && x.vs.filter(v => !v.extra).length >= pk.videos ? String(preco.toFixed(2)).replace('.', ',') : ''}"><button type="button" class="btn2 pri" data-a="vidAdd" data-id="${u.esc(id)}">${u.svg('plus')}Adicionar</button></div>
      <p class="c-muted" style="font-size:.8rem;margin:6px 2px 0">${pk.videos ? `O combinado é ${pk.videos} por mês: o que passar disso entra como extra (com valor).` : 'Com valor em “extra? R$”, o vídeo entra como extra.'}</p>
      <h4 class="divt">Mês a mês</h4><div class="panel" style="padding:4px 14px">${hist.join('')}</div>
      <button type="button" class="btn2" data-a="editJ" data-id="${u.esc(id)}" style="width:100%;margin-top:12px">${u.svg('hand-coins')}Abrir o trabalho (registrar recebimento)</button>`, null, true);
  }
  function mexerCrm(id, f) { const j = db.achar('TRABALHOS', id), k = c.crm(j); f(k); db.salvar('TRABALHOS', { ID: id, 'CRM': JSON.stringify(k) }); db.garantirFixas(); quadroPacote(id); render(false); }
  const mexerVidMes = (id, f) => mexerCrm(id, k => { k.quadro = k.quadro || {}; const m = ui.pacMes, l = Array.isArray(k.quadro[m]) ? k.quadro[m] : []; f(l, k); k.quadro[m] = l; });
  /* produção do recorrente: cada pagamento que caiu do cliente no mês, marcado com o que foi (vídeos, captações) e os dias */
  function blocoProd(j) {
    if (c.semCrm()) return '';
    const P = c.producao(j), m0 = u.mes(u.hoje()), sel = (ui.recMes && ui.recMes[j.ID]) || m0, x = P.linha(sel), nm = u.nomeMes(sel).toLowerCase() + (sel.slice(0, 4) !== m0.slice(0, 4) ? ' de ' + sel.slice(0, 4) : '');
    const ms = P.meses.slice(); if (!ms.includes(m0)) ms.push(m0); if (!ms.includes(sel)) ms.push(sel); ms.sort();
    const pag = l => { const pd = c.prodDe(l), ds = c.diasDoPagamento(l.id).map(d => u.dm(d.data));
      return `<button type="button" class="ppag${pd ? '' : ' falta'}" data-a="prodPag" data-id="${u.esc(l.id)}" data-j="${u.esc(j.ID)}"><span class="d num">${u.dm(l.data)}</span><span class="t">${pd ? [pd.video ? `${pd.video} ${pd.video === 1 ? 'vídeo' : 'vídeos'}` : '', pd.captacao ? `${pd.captacao} ${pd.captacao === 1 ? 'captação' : 'captações'}` : ''].filter(Boolean).join(' · ') || 'nada marcado' : 'Toque para dizer o que foi'}<small>${ds.length ? 'dias ' + ds.join(', ') : 'sem dias marcados'}</small></span><b class="num c-in">${u.brl(l.valor)}</b></button>`; };
    return `<div class="prod"><div class="prodh"><h4 class="divt" style="margin:0;flex:1">Produção do mês</h4><span class="chips"><button type="button" class="chip mini" data-a="prodMes" data-id="${u.esc(j.ID)}" data-v="${u.addMes(sel, -1)}" aria-label="Mês anterior">${u.svg('chevron-left')}</button><b class="pmes">${u.esc(u.cap(nm))}</b><button type="button" class="chip mini" data-a="prodMes" data-id="${u.esc(j.ID)}" data-v="${u.addMes(sel, 1)}" aria-label="Próximo mês" ${sel >= m0 ? 'disabled' : ''}>${u.svg('chevron-right')}</button></span></div>
      <div class="kpis k3"><div class="kpi"><span>Vídeos</span><b class="num">${x.video}</b></div><div class="kpi"><span>Captações</span><b class="num">${x.captacao}</b></div><div class="kpi"><span>Entrou</span><b class="num c-in">${u.k0(x.recebido)}</b></div></div>
      <div class="ppags">${x.pags.map(pag).join('') || `<p class="c-muted" style="font-size:.84rem;margin:8px 2px">Nenhum pagamento em ${u.esc(nm)} ainda. Quando o Pix cair, ele aparece aqui para você marcar o que foi.</p>`}</div>
      ${x.semMarca ? `<p class="aviso" style="margin-top:8px">${x.semMarca} pagamento${x.semMarca > 1 ? 's' : ''} sem dizer o que foi.</p>` : ''}
</div>`;
  }
  /* histórico do recorrente: a tabela de meses (vídeos, captações, quanto entrou) e os valores de referência */
  function histProd(j) {
    if (c.semCrm()) return '';
    const P = c.producao(j), m0 = u.mes(u.hoje()), sel = (ui.recMes && ui.recMes[j.ID]) || m0;
    const ms = P.meses.slice(); if (!ms.includes(m0)) ms.push(m0); if (!ms.includes(sel)) ms.push(sel); ms.sort();
    return `<div class="ptab" role="table" aria-label="Produção por mês"><div class="ptr pth" role="row"><span role="columnheader">Mês</span><span role="columnheader">Vídeos</span><span role="columnheader">Capt.</span><span role="columnheader">Entrou</span></div>${ms.slice().reverse().map(m => { const y = P.linha(m); return `<button type="button" class="ptr${m === sel ? ' on' : ''}" role="row" data-a="prodMes" data-id="${u.esc(j.ID)}" data-v="${m}"><span role="cell">${u.cap(u.CURTO[+m.slice(5) - 1])}${m.slice(0, 4) !== m0.slice(0, 4) ? '/' + m.slice(2, 4) : ''}</span><span role="cell" class="num">${y.video}</span><span role="cell" class="num">${y.captacao}</span><span role="cell" class="num">${y.recebido ? u.k0(y.recebido) : '—'}</span></button>`; }).join('')}</div>
      <button type="button" class="chip mini" data-a="precosRec" data-id="${u.esc(j.ID)}" style="margin-top:10px">${u.svg('pencil')}Valores para sugerir (${u.brl(P.precos.video)} o vídeo, ${u.brl(P.precos.captacao)} a captação)</button>`;
  }
  /* marcar um pagamento: quantos vídeos e captações foram e de quais dias (os dias trabalhados do calendário) */
  function formProdPag(id, jid) {
    const l = c.lancs().find(x => x.id === id), j = db.achar('TRABALHOS', jid); if (!l || !j) return;
    const P = c.producao(j), pd = c.prodDe(l), pv = P.precos.video || 100, pc = P.precos.captacao || 200;
    const sug = pd || (/v[ií]deo/i.test(l.sub) ? { video: Math.round(l.valor / pv), captacao: 0 } : l.valor % pc === 0 ? { video: 0, captacao: l.valor / pc } : { video: Math.round(l.valor / pv), captacao: 0 });
    const ds = c.dias().filter(d => d.pag === id || (!c.diaPago(d) && d.empresa === 'Darzan Produções' && u.ateHoje(d.data) >= -120 && d.data <= u.hoje())).sort((a, b) => a.data < b.data ? 1 : -1);
    abrir(`<h3 style="margin:0 0 4px">O que foi esse pagamento?</h3><p class="c-muted" style="margin:0 0 12px">${u.esc(j['CLIENTE'])} · ${u.dm(l.data)} · <b class="num">${u.brl(l.valor)}</b></p>
      <div class="grid2">${campo('Vídeos', `<input class="txt num" id="ppV" type="number" min="0" inputmode="numeric" value="${sug.video}">`)}${campo('Captações', `<input class="txt num" id="ppC" type="number" min="0" inputmode="numeric" value="${sug.captacao}">`)}</div>
      <p class="c-muted" id="ppT" style="font-size:.82rem;margin:0 0 12px"></p>
      ${campo('De quais dias', ds.length ? `<div class="ppdias">${ds.map(d => `<label class="checkline"><input type="checkbox" value="${u.esc(d.id)}" ${d.pag === id ? 'checked' : ''}><span>${u.dm(d.data)} · ${u.esc(d.desc || 'dia trabalhado')}${d.valor ? ' · ' + u.brl(d.valor) : ''}</span></label>`).join('')}</div>` : '<p class="c-muted" style="font-size:.84rem;margin:0">Nenhum dia trabalhado da Darzan nos últimos meses. Marque os dias no Calendário.</p>')}
      <button class="save" type="submit">Salvar</button>`, () => {
      const v = Math.max(0, Math.round(u.num(val('ppV')) || 0)), cp = Math.max(0, Math.round(u.num(val('ppC')) || 0));
      const obs = String(l.obs || '').replace(/\s*·?\s*Prod v=\d+ c=\d+/g, '').trim();
      db.salvar('EXTRATO', { ID: l.id, 'OBS': [obs, `Prod v=${v} c=${cp}`].filter(Boolean).join(' · ') });
      document.querySelectorAll('#s2 .ppdias input').forEach(cb => { const d = c.dias().find(x => x.id === cb.value); if (!d) return;
        if (cb.checked && d.pag !== id) db.salvar('DIAS', { ID: d.id, 'PAGAMENTO': id }); else if (!cb.checked && d.pag === id) db.salvar('DIAS', { ID: d.id, 'PAGAMENTO': '' }); });
      fechar(); render(false); toast('Pagamento marcado');
    });
    const conta = () => { const v = u.num(val('ppV')) || 0, cp = u.num(val('ppC')) || 0, t = u.r2(v * pv + cp * pc); $('ppT').innerHTML = `Pelos valores: ${u.brl(t)}${Math.abs(t - l.valor) >= 0.01 ? ` · <span class="c-warn">o Pix foi ${u.brl(l.valor)}</span>` : ' · bate com o Pix'}`; };
    ['ppV', 'ppC'].forEach(k => $(k).addEventListener('input', conta)); conta();
  }
  /* sininho: lista do que entrou e saiu pelo robô do banco; o que é novo fica marcado e, ao abrir, passa a "visto" */
  function formNovidades() {
    const { novas, vistas } = c.novidades(), ent = u.sum(novas.filter(l => l.valor > 0), l => l.valor), sai = -u.sum(novas.filter(l => l.valor < 0), l => l.valor);
    const lista = ls => { let h = '', d = null; ls.forEach(l => { if (l.data !== d) { d = l.data; h += `<div class="day">${u.esc(u.quando(l.data))} · ${u.ddmmaa(l.data)}</div>`; } h += linhaL(l); }); return h; };
    const nRev = c.totalRevisar();
    abrir(`<h3 style="margin:0 0 4px">${u.svg('bell')} Novidades do banco</h3><p class="c-muted" style="margin:0 0 12px">O que o robô do Open Finance trouxe das suas contas e cartões.</p>
      ${novas.length ? `<div class="kpis nvk"><div class="kpi"><span>Novas</span><b class="num">${novas.length}</b></div><div class="kpi"><span>Entrou</span><b class="num c-in">${u.brl(ent)}</b></div><div class="kpi"><span>Saiu</span><b class="num c-out">${u.brl(sai)}</b></div></div>
        <div class="panel novas" style="padding:4px 10px;margin-top:10px">${lista(novas)}</div>` : `<div class="panel">${vazio(['bell', '#ffd36b', '#c07a12'], 'Nada novo do banco. Quando o robô trouxer um Pix, compra ou pagamento, aparece aqui.')}</div>`}
      ${nRev ? `<button type="button" class="btn2 pri" data-a="novRev" style="width:100%;margin-top:12px">${u.svg('sparkles')}Conferir ${nRev} no Revisar</button>` : ''}
      ${vistas.length ? `<details class="perd" style="margin-top:12px"><summary>${u.svg('clock')}Já vistas (últimas ${Math.min(vistas.length, 20)})</summary><div class="panel" style="padding:4px 10px">${lista(vistas.slice(0, 20))}</div></details>` : ''}`);
    c.marcarVisto(); nav(); const b = document.querySelector('#view .bell'); if (b) { b.classList.remove('ring'); const k = b.querySelector('.cnt'); if (k) k.remove(); }
  }
  function formPrecos(id) {
    const j = db.achar('TRABALHOS', id); if (!j) return; const P = c.producao(j), f = v => String(v.toFixed(2)).replace('.', ',');
    abrir(`<h3 style="margin:0 0 12px">Valores de ${u.esc(j['CLIENTE'])}</h3><div class="grid2">${campo('Cada vídeo', `<input class="txt num" id="pV" inputmode="decimal" value="${f(P.precos.video)}">`)}${campo('Cada captação', `<input class="txt num" id="pC" inputmode="decimal" value="${f(P.precos.captacao)}">`)}</div>
      <p class="aviso">Vale para todos os meses (o que já foi contado também é recalculado).</p><button class="save" type="submit">Salvar</button>`, () => {
      const v = u.r2(u.num(val('pV'))), cp = u.r2(u.num(val('pC'))); if (!(v >= 0 && cp >= 0)) { toast('Confira os valores'); return false; }
      crmSalvar(id, { precos: { video: v, captacao: cp } }); fechar(); render(false); toast('Valores atualizados');
    });
  }
  /* balanço da Darzan: trabalhos por mês e no ano, faturamento e clientes */
  function balanco() {
    const anos = c.anosDarzan(), ano = anos.includes(ui.jano) ? ui.jano : anos[anos.length - 1] || u.hoje().slice(0, 4), ms = c.balancoDarzan(ano);
    const jobs = ms.flatMap(x => x.jobs), fat = u.sum(ms, x => x.fat), rec = u.sum(ms, x => x.rec), vt = u.sum(jobs, j => c.num(j['VALOR TOTAL'])), comValor = jobs.filter(j => c.num(j['VALOR TOTAL'])).length;
    const melhor = ms.slice().sort((a, b) => b.fat - a.fat)[0];
    return `${anos.length > 1 ? `<div class="sec chips">${anos.map(a => `<button class="chip" type="button" data-a="seg" data-s="jano" data-v="${u.esc(a)}" aria-pressed="${a === ano}">${a}</button>`).join('')}</div>` : ''}
      <div class="bal-top"><section class="sec"><div class="kpis k4"><div class="kpi"><span>Trabalhos em ${ano}</span><b class="num">${jobs.length}</b><small>eventos que aconteceram</small></div><div class="kpi"><span>Faturou em ${ano}</span><b class="num c-in">${u.k0(fat)}</b><small>tudo da Darzan</small></div><div class="kpi"><span>Dos recorrentes</span><b class="num">${u.k0(rec)}</b><small>${fat ? u.pct(rec / fat) + ' do total' : '—'}</small></div><div class="kpi"><span>Valor médio</span><b class="num">${u.k0(comValor ? vt / comValor : 0)}</b><small>por trabalho fechado</small></div><div class="kpi luc"><span>Lucro em ${ano}</span><b class="num ${fat - u.sum(ms, x => x.custos) >= 0 ? 'c-in' : 'c-out'}">${u.k0(u.r2(fat - u.sum(ms, x => x.custos)))}</b><small>faturou ${u.k0(fat)} − ${u.k0(u.sum(ms, x => x.custos))} de freelas e gastos dos trabalhos</small></div></div></section>
      <section class="sec"><div class="panel"><div class="sec-h"><h2>${u.svg('chart-column')}Quanto entrou por mês</h2></div><div class="lgd">${BAL_COR.map(([, n, cor]) => `<span><i style="background:var(${cor})"></i>${n}</span>`).join('')}</div><div class="chart" id="chBal" data-ano="${u.esc(ano)}"></div>${melhor && melhor.fat ? `<p class="c-muted" style="font-size:.84rem;margin:8px 2px 0">Melhor mês: ${u.nomeMes(melhor.m).toLowerCase()}, com ${u.k0(melhor.fat)}.</p>` : ''}</div></section></div>
      <section class="sec"><div class="sec-h"><h2>${u.svg('calendar-days')}Mês a mês</h2></div>
        ${ms.slice().reverse().filter(x => x.fat || x.jobs.length).map(x => `<div class="panel balm"><div class="mrow2"><b>${u.cap(u.nomeMes(x.m))}</b><b class="num c-in">${u.brl(x.fat)}</b></div><div class="c-muted" style="font-size:.8rem;margin-bottom:${x.jobs.length ? 8 : 0}px">${x.jobs.length} ${x.jobs.length === 1 ? 'trabalho' : 'trabalhos'}${x.rec ? ` · ${u.k0(x.rec)} dos recorrentes` : ''}${x.custos ? ` · <b class="luc-t">lucro ${u.k0(x.lucro)}</b> (${u.k0(x.custos)} de freelas e gastos)` : ''}</div>${x.jobs.map(j => `<button type="button" class="balj" data-a="editJ" data-id="${u.esc(j.ID)}"><span>${u.dm(String(j['DATA DO EVENTO']))}</span><b>${u.esc(j['CLIENTE'])}</b><small>${u.esc(j['TIPO DE EVENTO'] || '')}${c.num(j['VALOR TOTAL']) ? ' · ' + u.k0(c.num(j['VALOR TOTAL'])) : ''}</small></button>`).join('')}</div>`).join('') || `<div class="panel">${vazio(['calendar-days', '#9cc6ff', '#2a62e0'], 'Nada neste ano ainda.')}</div>`}</section>`;
  }
  DEPOIS.trabalhos = () => {
    const b = $('chBal');
    if (b) colunas('chBal', c.balancoDarzan(b.dataset.ano).map(x => ({ l: u.CURTO[+x.m.slice(5) - 1], parts: BAL_COR.map(([k, n, cor]) => ({ k: n, v: Math.max(x[k], 0), c: cor })) })));
    document.querySelectorAll('#view [id^=chRec]').forEach(el => {
      const j = db.achar('TRABALHOS', el.dataset.id), g = c.ganhosPorMes(j), m0 = u.mes(u.hoje()), ms = [];
      for (let m = Object.keys(g).sort()[0] || m0; m <= m0; m = u.addMes(m, 1)) ms.push(m);
      colunas(el.id, ms.slice(-12).map(m => ({ l: u.CURTO[+m.slice(5) - 1], parts: [{ k: 'Recebido', v: g[m] || 0, c: '--clt-bon' }] })));
    });
    /* no celular o gráfico rola para o lado: começa mostrando os meses mais novos */
    document.querySelectorAll('#view #chBal, #view [id^=chRec]').forEach(el => { el.scrollLeft = el.scrollWidth; });
  };
  /* arrastar cartões entre as colunas: no celular segura ~0,3s e arrasta; no computador é só arrastar */
  (() => {
    let s = null, engole = false;
    const limpa = () => { if (!s) return; clearTimeout(s.t); cancelAnimationFrame(s.raf); if (s.fant) s.fant.remove(); s.card.classList.remove('arrastando'); const bd = s.card.closest('.board'); if (bd) bd.classList.remove('arrastando'); document.querySelectorAll('.board .col.alvo').forEach(x => x.classList.remove('alvo')); s = null; };
    const segue = () => {
      s.fant.style.transform = `translate(${s.x - s.dx}px,${s.y - s.dy}px) rotate(2deg)`;
      /* a coluna é escolhida pela posição na horizontal: dá para soltar em qualquer altura, mesmo com a coluna curta */
      const bd = s.card.closest('.board'), b = bd && bd.getBoundingClientRect(), dentro = b && s.y >= b.top - 60 && s.y <= Math.max(b.bottom, innerHeight - 90);
      let col = null, perto = Infinity;
      /* se o quadro quebrar em duas fileiras (tela estreita), vale a fileira em que o dedo está */
      if (dentro) { const cs = [...document.querySelectorAll('#view .board .col')].map(x => { const r = x.getBoundingClientRect(); return { x, top: r.top, d: s.x < r.left ? r.left - s.x : s.x > r.right ? s.x - r.right : 0 }; });
        const fil = cs.filter(c0 => c0.top <= s.y + 20).reduce((m, c0) => Math.max(m, c0.top), -Infinity), naFila = cs.filter(c0 => fil === -Infinity ? c0.top === Math.min(...cs.map(z => z.top)) : Math.abs(c0.top - fil) < 4);
        naFila.forEach(c0 => { if (c0.d < perto && c0.d < 40) { perto = c0.d; col = c0.x; } }); }
      document.querySelectorAll('#view .board .col').forEach(x => x.classList.toggle('alvo', x === col && x.dataset.etapa !== s.de));
      s.alvo = col;
    };
    const comeca = () => {
      const r = s.card.getBoundingClientRect(), bd = s.card.closest('.board');
      s.on = true; s.dx = s.x - r.left; s.dy = s.y - r.top;
      s.fant = s.card.cloneNode(true); s.fant.classList.add('fantasma'); s.fant.style.width = r.width + 'px'; s.fant.removeAttribute('data-a');
      document.body.appendChild(s.fant); s.card.classList.add('arrastando'); bd.classList.add('arrastando'); segue();
      if (navigator.vibrate) navigator.vibrate(12);
      const rola = () => { if (!s) return; const b = bd.getBoundingClientRect(); if (s.x < b.left + 40) bd.scrollLeft -= 14; else if (s.x > b.right - 40) bd.scrollLeft += 14; if (s.y < 80) scrollBy(0, -12); else if (s.y > innerHeight - 120) scrollBy(0, 12); segue(); s.raf = requestAnimationFrame(rola); };
      s.raf = requestAnimationFrame(rola);
    };
    document.addEventListener('pointerdown', e => {
      const card = e.target.closest('#view .board .job'); if (!card || (e.pointerType === 'mouse' && e.button !== 0)) return;
      limpa();
      s = { card, id: card.dataset.id, de: card.closest('.col').dataset.etapa, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: false, toque: e.pointerType !== 'mouse' };
      if (s.toque) s.t = setTimeout(() => { if (s && !s.on) comeca(); }, 300);
    });
    document.addEventListener('pointermove', e => {
      if (!s) return;
      s.x = e.clientX; s.y = e.clientY;
      if (!s.on) { const d = Math.hypot(s.x - s.x0, s.y - s.y0); if (s.toque) { if (d > 10) limpa(); } else if (d > 6) comeca(); return; }
      e.preventDefault(); segue();
    });
    document.addEventListener('touchmove', e => { if (s && s.on) e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerup', () => {
      if (!s) return;
      if (!s.on) { limpa(); return; }
      const alvo = s.alvo && s.alvo.dataset.etapa, id = s.id, de = s.de;
      engole = true; setTimeout(() => { engole = false; }, 400); limpa();
      if (alvo && alvo !== de) moverJob(id, alvo);
    });
    document.addEventListener('pointercancel', () => limpa());
    document.addEventListener('contextmenu', e => { if (s) e.preventDefault(); });
    document.addEventListener('click', e => { if (engole && e.target.closest('#view .board')) { e.stopPropagation(); e.preventDefault(); engole = false; } }, true);
  })();


  /* ================= EQUIPAMENTOS ================= */
  const TIPOS_EQ = ['Câmera', 'Lente', 'Drone', 'Celular', 'Áudio', 'Iluminação', 'Estabilizador', 'Armazenamento', 'Computador', 'Acessório', 'Peça do PC'];
  const ICON_EQ = { 'Drone': ['plane', '#9cc6ff', '#2a62e0'], 'Câmera': ['camera', '#8fb6ff', '#2148d6'], 'Lente': ['camera', '#8fb6ff', '#2148d6'], 'Celular': ['smartphone', '#c2a8ff', '#6b34e0'], 'Áudio': ['music', '#ff9cd0', '#d2257f'], 'Iluminação': ['lightbulb', '#ffe066', '#d08a00'], 'Estabilizador': ['video', '#6cc8ff', '#1f5fe0'], 'Armazenamento': ['hard-drive', '#5fe3f5', '#0a8bb0'], 'Computador': ['cpu', '#7cf0c0', '#068a5a'], 'Acessório': ['battery', '#9aa5ff', '#4a46e0'], 'Peça do PC': ['cpu', '#7cf0c0', '#068a5a'] };
  c.fotoEquip = e => e['FOTO'] || null;
  /* quanto paguei x quanto vale hoje, item por item (barras na mesma escala) */
  /* Equipamentos (v101, pedido do João: a "cascata" de barras saiu): resumo em um cartão, lista enxuta (foto pequena, nome, vale hoje e paguei)
     e a aba Meu PC (3D com as peças + paguei x novo hoje de cada uma) */
  const resumoEq = (P, V, extra) => { const d = u.r2(V - P); return `<div class="panel eqresumo"><div class="eqtop3"><span><small>Paguei</small><b class="num">${u.k0(P)}</b></span><span><small>${extra.rotV}</small><b class="num ${extra.rotD ? '' : 'c-in'}">${u.k0(V)}</b></span><span><small>${extra.rotD ? extra.rotD(d) : d >= 0 ? 'Ganhei' : 'Perdi'}</small><b class="num ${extra.rotD ? '' : d >= 0 ? 'c-in' : 'c-out'}">${d >= 0 ? '+' : '−'}${u.k0(Math.abs(d))}</b></span></div>${extra.nota ? `<p class="eqnota">${extra.nota}</p>` : ''}</div>`; };
  R.equip = () => {
    const todos = c.equips(), pcs = c.pcPecas(), es = todos.filter(e => e['TIPO'] !== c.PC_TIPO), aba = ui.eseg === 'pc' ? 'pc' : 'lista';
    const topo = bar('Equipamentos', null, false) + `<div class="eseg">${seg('eseg', aba, [['lista', 'Equipamentos'], ['pc', 'Meu PC']])}<button class="chip eqnovo" type="button" data-a="${aba === 'pc' ? 'pcNova' : 'novoE'}"${aba === 'pc' ? ' data-v="cpu"' : ''}>${u.svg('plus')}${aba === 'pc' ? 'Nova peça' : 'Novo equipamento'}</button></div>`;
    if (aba === 'pc') return topo + telaPC(pcs);
    const tipos = ['Todos', ...new Set(es.map(e => e['TIPO']).filter(Boolean))], lista = es.filter(e => ui.efil === 'Todos' || e['TIPO'] === ui.efil);
    const ativos = todos.filter(e => e['ESTADO'] !== 'Vendido'), falta = u.sum(todos, c.faltaPagar), est = ativos.filter(e => c.valeHoje(e).estimado).length;
    const P = u.sum(ativos, e => c.valeHoje(e).pago || 0), V = u.sum(ativos, e => c.valeHoje(e).v || 0);
    const pcP = u.sum(pcs, e => c.num(e['VALOR'])), pcN = pcs.some(e => c.novoHoje(e)) ? u.sum(pcs, e => (c.novoHoje(e) || {}).v || c.num(e['VALOR'])) : 0; /* peça sem preço de novo conta o que pagou (igual à aba Meu PC) */
    const artEq = e => { const f = c.fotoEquip(e), sx = ICON_EQ[e['TIPO']] || ICON_EQ['Acessório']; return f ? `<img src="${u.esc(u.dadoSeguro(f))}" alt="" loading="lazy">` : `<div class="art" style="--a:${sx[1]};--b:${sx[2]};height:100%">${u.svg(sx[0])}</div>`; };
    const cartaoPC = ui.efil === 'Todos' ? `<button type="button" class="eq eq-pc" data-a="seg" data-s="eseg" data-v="pc"><div class="ph"><div class="art" style="--a:#7cf0c0;--b:#068a5a;height:100%">${u.svg('cpu')}</div></div><span class="st ok">ver em 3D</span><div class="t">Meu PC</div><div class="m">${pcs.length ? `${pcs.length} peça${pcs.length > 1 ? 's' : ''}` : 'anotar as peças'}</div><div class="eqv"><span><small>Paguei</small><b class="num">${u.brl(pcP)}</b></span><span><small>Novo hoje</small><b class="num c-in">${pcN ? u.brl(pcN) : '—'}</b></span></div></button>` : '';
    /* galeria (pedido do João, 14/12: "prefiro igual antes, estilo galeria"); sem a cascata de barras */
    return topo + `<section>${resumoEq(P, V, { rotV: 'Vale hoje', nota: `${todos.length} itens${falta ? ` · falta pagar <b class="c-warn">${u.k0(falta)}</b> no cartão` : ''}${est ? ` · ${est} com valor estimado (*)` : ''}` })}</section>
      <div class="sec eqfil"><div class="chips">${tipos.map(t => `<button class="chip mini" type="button" data-a="seg" data-s="efil" data-v="${u.esc(t)}" aria-pressed="${ui.efil === t}">${u.esc(t)}</button>`).join('')}</div></div>
      <section class="sec"><div class="eqs">${cartaoPC}${lista.map(e => { const x = c.valeHoje(e), fp = c.faltaPagar(e);
        return `<button type="button" class="eq" data-a="editE" data-id="${u.esc(e.ID)}"><div class="ph">${artEq(e)}</div>${fp ? `<span class="st pd">falta ${u.k0(fp)}</span>` : '<span class="st ok">Quitado</span>'}<div class="t">${u.esc(e['NOME'])}</div><div class="m">${u.esc(e['TIPO'] || '')}${e['ESTADO'] ? ' · ' + u.esc(e['ESTADO']) : ''}</div><div class="eqv"><span><small>Paguei</small><b class="num">${u.brl(x.pago)}</b></span><span><small>${x.vendido ? 'Vendido' : x.estimado ? 'Vale hoje*' : 'Vale hoje'}</small><b class="num ${x.vendido ? 'c-muted' : 'c-in'}">${x.vendido ? '—' : u.brl(x.v)}</b></span></div></button>`; }).join('') || vazio(['camera', '#8fb6ff', '#2148d6'], 'Nenhum equipamento cadastrado.')}</div></section>`;
  };
  const nomeSlot = s => (c.PC_SLOTS.find(x => x[0] === s) || [s, 'Outra peça'])[1];
  function telaPC(pcs) {
    const P = u.sum(pcs, e => c.num(e['VALOR'])), N = u.sum(pcs, e => (c.novoHoje(e) || {}).v || 0), comNovo = pcs.filter(e => c.novoHoje(e));
    const Pn = u.sum(comNovo, e => c.num(e['VALOR']));
    const sel = ui.pcSel || null, extras = pcs.filter(e => !c.PC_SLOTS.some(x => x[0] === c.pcSlot(e)));
    const linhas = c.PC_SLOTS.map(([k, n, ic]) => { const ps = pcs.filter(e => c.pcSlot(e) === k);
      if (!ps.length) return `<div class="pcr vazia${sel === k ? ' on' : ''}" data-slot="${k}"><button type="button" class="pcr-m" data-a="pcSel" data-v="${k}"><span class="pci">${u.svg(ic)}</span><span class="eqi"><small>${n}</small><b class="t c-muted">ainda sem modelo e preço</b></span></button><button type="button" class="lapis" data-a="pcNova" data-v="${k}" aria-label="Anotar ${u.esc(n)}">${u.svg('plus')}</button></div>`;
      return ps.map(e => { const nh = c.novoHoje(e), pg = c.num(e['VALOR']), d = nh ? u.r2(nh.v - pg) : 0;
        const fo = c.fotoEquip(e);
        return `<div class="pcr${sel === k ? ' on' : ''}" data-slot="${k}"><button type="button" class="pcr-m" data-a="pcSel" data-v="${k}"><span class="pci${fo ? ' foto' : ''}">${fo ? `<img src="${u.esc(u.dadoSeguro(fo))}" alt="" loading="lazy">` : u.svg(ic)}</span><span class="eqi"><small>${n}</small><b class="t">${u.esc(e['NOME'])}</b>${c.specs(e).length ? `<span class="pcspec">${c.specs(e).map(x => `<i>${u.esc(x)}</i>`).join('')}</span>` : ''}</span><span class="pcv"><span><small>Paguei</small><b class="num">${u.brl(pg)}</b></span><span><small>Novo hoje</small><b class="num">${nh ? u.brl(nh.v) : '—'}</b></span>${nh && pg ? `<em class="${d > 0 ? 'sobe' : d < 0 ? 'desce' : ''}">${d > 0 ? 'subiu ' : d < 0 ? 'baixou ' : 'igual'}${d ? u.k0(Math.abs(d)) : ''}</em>` : ''}</span></button><button type="button" class="lapis" data-a="editE" data-id="${u.esc(e.ID)}" aria-label="Editar ${u.esc(e['NOME'])}">${u.svg('pencil')}</button></div>`; }).join(''); }).join('')
      + extras.map(e => `<div class="pcr"><button type="button" class="pcr-m" data-a="editE" data-id="${u.esc(e.ID)}"><span class="pci">${u.svg('cpu')}</span><span class="eqi"><small>Outra peça</small><b class="t">${u.esc(e['NOME'])}</b></span><span class="pcv"><span><small>Paguei</small><b class="num">${u.brl(c.num(e['VALOR']))}</b></span></span></button></div>`).join('');
    return `<section class="pcgrade"><div class="panel pc3dwrap"><div id="pc3d" class="pc3d" role="img" aria-label="Desenho 3D do PC com as peças"></div><div class="pcctl"><button type="button" class="pcgira" id="pcGira" data-a="pcGira" aria-label="Girar sozinho" aria-pressed="false">${u.svg('play')}</button><button type="button" class="pcgira" data-a="pcZoom" data-v="0.8" aria-label="Aproximar">${u.svg('zoom-in')}</button><button type="button" class="pcgira" data-a="pcZoom" data-v="1.25" aria-label="Afastar">${u.svg('zoom-out')}</button><button type="button" class="pcgira" data-a="pcCentro" aria-label="Voltar ao centro">${u.svg('locate-fixed')}</button></div>
        <div class="pc3d-bar"><span id="pcNome">${sel ? u.esc(nomeSlot(sel)) : 'Arraste gira · role ou 2 dedos movem · toque numa peça'}</span><button type="button" class="chip mini" data-a="pcSep" aria-pressed="${!!(A.pc3d && A.pc3d.separado())}">${u.svg('rotate-3d')}Separar peças</button></div></div>
      <div class="pclado">${resumoEq(P, comNovo.length ? N + (P - Pn) : P, { rotV: 'Novo hoje', rotD: d => d >= 0 ? 'Ficou mais caro' : 'Ficou mais barato', nota: pcs.length ? `${pcs.length} peça${pcs.length > 1 ? 's' : ''}${comNovo.length < pcs.length ? ` · ${pcs.length - comNovo.length} sem o preço de novo (conta o que pagou)` : ''}` : 'Mande o modelo, quanto pagou e quanto custa novo hoje de cada peça: eu anoto aqui.' })}
        <div class="panel pclista">${linhas}</div></div></section>`;
  }
  DEPOIS.equip = () => {
    if (ui.eseg !== 'pc' || !A.pc3d) return;
    const tem = {}; c.pcPecas().forEach(e => { tem[c.pcSlot(e)] = true; });
    A.pc3d.montar($('pc3d'), tem, s => marcarPeca(s, true), ui.pcSel, g => { const b = $('pcGira'); if (b) { b.setAttribute('aria-pressed', g); b.setAttribute('aria-label', g ? 'Parar de girar' : 'Girar sozinho'); b.innerHTML = u.svg(g ? 'pause' : 'play'); } }, sim => { document.querySelectorAll('[data-a=pcSep]').forEach(b => b.setAttribute('aria-pressed', sim)); });
  };
  function marcarPeca(s, do3d) {
    ui.pcSel = s; if (A.pc3d) A.pc3d.escolher(s);
    document.querySelectorAll('.pcr').forEach(r => r.classList.toggle('on', !!s && r.dataset.slot === s));
    const n = $('pcNome'); if (n) n.textContent = s ? nomeSlot(s) : 'Arraste gira · role ou 2 dedos movem · toque numa peça';
    const r = s && document.querySelector(`.pcr[data-slot="${s}"]`); if (r && do3d && innerWidth < 900) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ================= FINANÇAS ================= */
  R.fin = () => {
    const s = seg('fseg', ui.fseg, [['extrato', 'Extrato'], ['revisar', 'Revisar'], ['bancos', 'Bancos'], ['cartoes', 'Cartões'], ['fixas', 'Contas fixas'], ['metas', 'Metas'], ['relatorios', 'Relatórios']]);
    return bar('Finanças', null, !['bancos', 'metas', 'revisar', 'fixas'].includes(ui.fseg)) + `<div class="fin">${s}</div>` + (FIN[ui.fseg] || FIN.extrato)();
  };
  const FIN = {};
  FIN.extrato = () => {
    const r = c.resumo(ui.mes), q = u.sem(ui.q), F = ui.filtro;
    const L = r.L.filter(l => (F === 'tudo' || (F === 'entradas' && l.grupo === 'Renda') || (F === 'saidas' && c.ehGasto(l)) || (F === 'cartao' && l.tipo === 'cartão') || (F === 'previstos' && l.status === 'Previsto') || (F.startsWith('cat:') && l.cat === F.slice(4))) && (!q || u.sem(l.desc + ' ' + l.cat + ' ' + l.sub + ' ' + l.banco).indexOf(q) >= 0));
    let html = '', dia = null, futuro = false;
    c.ordenar(L).forEach(l => { if (!futuro && l.data > u.hoje() && ui.mes <= u.mes(u.hoje())) { futuro = true; html += `<div class="day day-fut">${u.svg('calendar-clock')}Ainda vai acontecer</div>`; }
      if (l.data !== dia) { dia = l.data; const q = u.quando(l.data), sem = new Date(l.data + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' }); const tdia = u.sum(L.filter(x => x.data === l.data), x => x.valor); html += `<div class="day"><span>${/^(Hoje|Ontem|Amanhã)$/.test(q) ? q : u.cap(sem)} · ${u.ddmmaa(l.data)}</span><b class="num ${tdia >= 0 ? 'c-in' : ''}">${tdia >= 0 ? '+ ' : '− '}${u.brl(Math.abs(tdia))}</b></div>`; } html += linhaL(l); });
    const chips = [['tudo', 'Tudo'], ['entradas', 'Entradas'], ['saidas', 'Saídas'], ['cartao', 'Cartão'], ['previstos', 'Previstos']].concat(F.startsWith('cat:') ? [[F, F.slice(4)]] : []);
    return `<section class="sec"><div class="kpis k4"><div class="kpi"><span>Entrou</span><b class="num c-in">${u.brl(r.entr)}</b>${r.aReceber ? `<small>+ ${u.brl(r.aReceber)} a receber (ainda não entrou)</small>` : ''}</div><div class="kpi"><span>Saiu</span><b class="num c-out">${u.brl(r.saiu)}</b></div><div class="kpi"><span>Guardou</span><b class="num c-sav">${u.brl(r.guardou)}</b></div><div class="kpi"><span>Sobrou</span><b class="num">${u.brl(r.sobra)}</b></div></div></section>
      <div class="sec" style="display:grid;gap:12px"><input class="search" id="busca" type="search" placeholder="Buscar: gasolina, cliente, iFood…" value="${u.esc(ui.q)}" aria-label="Buscar"><div class="chips">${chips.map(([k, n]) => `<button class="chip" type="button" data-a="seg" data-s="filtro" data-v="${u.esc(k)}" aria-pressed="${F === k}">${u.esc(n)}</button>`).join('')}</div></div>
      <div class="panel" style="margin-top:14px;padding:4px 10px 10px">${html || vazio(['search', '#9cc6ff', '#2a62e0'], 'Nada encontrado neste mês.')}</div>`;
  };
  /* quanto rendeu desde um dia (somando as caixinhas); sem foto daquele dia usa a primeira foto que tiver depois */
  const rendeuDesde = (cxs, de) => { let desde = de, v = 0, tem = false;
    cxs.forEach(cx => { const f = c.fotos(cx); if (!f.length) return; const d = c.saldoEm(cx, de) == null ? f[0].data : de; if (d > desde) desde = d; const r = c.rendeu(cx, d); if (r != null) { v += r; tem = true; } });
    return tem ? { v: u.r2(v), desde } : null; };
  const maisMenos = v => `<b class="num ${v > 0 ? 'c-in' : v < 0 ? 'c-out' : ''}">${v > 0 ? '+ ' : v < 0 ? '− ' : ''}${u.brl(Math.abs(v))}</b>`;
  /* gráfico do total nas caixinhas, dia a dia (passe o dedo ou o mouse nos pontos para ver o valor) */
  function graficoCaixinhas(ft) {
    const W = 320, H = 96, p = 8, mn = Math.min(...ft.map(z => z.saldo)), mx = Math.max(...ft.map(z => z.saldo)), rg = mx - mn || 1;
    const x = i => p + i * (W - 2 * p) / Math.max(1, ft.length - 1), y = v => H - p - (v - mn) * (H - 2 * p) / rg;
    const pts = ft.map((z, i) => `${x(i).toFixed(1)},${y(z.saldo).toFixed(1)}`).join(' ');
    return `<svg class="cxg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Total nas caixinhas de ${u.dm(ft[0].data)} a ${u.dm(ft[ft.length - 1].data)}: de ${u.brl(ft[0].saldo)} para ${u.brl(ft[ft.length - 1].saldo)}"><polyline points="${pts}" fill="none" stroke="var(--in)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${ft.map((z, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(z.saldo).toFixed(1)}" r="${i === ft.length - 1 ? 4 : 8}" fill="${i === ft.length - 1 ? 'var(--in)' : 'transparent'}"><title>${u.dm(z.data)}: ${u.brl(z.saldo)}</title></circle>`).join('')}</svg><div class="cxg-l c-muted"><span>${u.dm(ft[0].data)}</span><span>${u.dm(ft[ft.length - 1].data)}</span></div>`;
  }
  function cardCaixinhas() {
    const cxs = c.caixinhas(); if (!cxs.length) return '';
    const hj = u.hoje(), tot = u.r2(u.sum(cxs, cx => c.saldo(cx) || 0));
    if (c.semSaldos()) return `<section class="sec" id="cxRende"><div class="panel"><div class="sec-h"><h2>${u.svg('piggy-bank')}Caixinhas</h2><b class="num">${u.brl(tot)}</b></div><p class="aviso">Falta 1 passo para ver quanto as caixinhas rendem todo dia: rodar <b>financas-app/supabase/atualizacao-saldos.sql</b> no Supabase (SQL Editor → New query → colar → Run).</p></div></section>`;
    const ontem = rendeuDesde(cxs, u.addDias(hj, -1)), fimAnt = u.addDias(u.mes(hj) + '-01', -1), mes = rendeuDesde(cxs, fimAnt), ft = c.fotosTotal();
    const kpi = (t, v, sm) => `<div class="kpi"><span>${t}</span>${v}${sm ? `<small>${sm}</small>` : ''}</div>`;
    return `<section class="sec" id="cxRende"><div class="panel"><div class="sec-h"><h2>${u.svg('piggy-bank')}Quanto as caixinhas renderam</h2></div>
      <p class="c-muted" style="font-size:.82rem;margin:-4px 0 10px">Todas as caixinhas e cofrinhos juntos (${u.esc([...new Set(cxs.map(x => x['BANCO']))].join(', '))}): <b class="num" id="cxTotal" style="color:var(--fg)">${u.brl(tot)}</b></p>
      <div class="kpis">${kpi('Rendeu ontem', ontem ? maisMenos(ontem.v) : '<b class="c-muted">—</b>', ontem ? '' : 'amanhã aparece')}${kpi('Rendeu no mês', mes ? maisMenos(mes.v) : '<b class="c-muted">—</b>', mes ? (mes.desde > fimAnt ? 'desde ' + u.dm(mes.desde) : 'desde o fim de ' + u.nomeMes(u.mes(fimAnt)).toLowerCase()) : '')}</div>
      ${(() => { const serie = ft.length && ft[ft.length - 1].data < hj ? ft.concat([{ data: hj, saldo: tot }]) : ft; return serie.length >= 2 ? graficoCaixinhas(serie) : ''; })() ||  '<p class="c-muted" style="font-size:.82rem;margin:10px 0 0">O histórico começa a partir da primeira foto do robô. Com dois dias de fotos o gráfico aparece aqui.</p>'}
      <p class="c-muted" style="font-size:.78rem;margin:8px 0 0">Rendeu = quanto cresceu menos o que você mesmo guardou. O robô confere com o banco todo dia.</p></div></section>`;
  }
  FIN.bancos = () => {
    const falta = c.semSaldo(), rs = c.bancosComConta().map(c.resumoBanco), fimAnt = u.addDias(u.mes(u.hoje()) + '-01', -1);
    const B = u.r2(u.sum(rs, r => r.bruto)), L = u.r2(u.sum(rs, r => r.liquido)), I = u.r2(u.sum(rs, r => r.imposto));
    const rend = rs.map(r => c.semSaldos() ? null : rendeuDesde(c.caixinhas().filter(x => x['BANCO'] === r.banco), fimAnt)), RT = rend.filter(Boolean), desde = RT.reduce((d, x) => (x.desde > d ? x.desde : d), fimAnt);
    const rv = x => x ? maisMenos(x.v) : '<span class="c-muted">—</span>';
    return `<section class="sec" id="bResumo"><div class="sub">Dinheiro nos bancos</div><div class="bignum num" data-cnt="${B}" data-fmt="big">${u.big(B)}</div>
      <p class="c-muted" style="font-size:.86rem;margin:4px 0 0">Se sacar tudo hoje: <b class="num" style="color:var(--fg)">${u.brl(L)}</b>${I ? ` · imposto ${u.brl(I)}` : ''}</p>${falta ? `<p class="c-warn" style="font-size:.84rem;margin:6px 0 0">● Falta informar ${falta} saldo${falta > 1 ? 's' : ''}. Toque em “Conferir saldo”.</p>` : ''}
      <div class="panel bkl" id="tbBancos" style="margin-top:12px"><div class="bkr bkh"><span>Banco</span><span>Bruto</span><span>Líquido</span><span>Rendeu no mês</span></div>${rs.map((r, k) => `<div class="bkr"><b class="bkn">${logoBanco(r.banco)}${u.esc(r.banco)}</b><span class="num" data-l="Bruto">${r.soLiquido ? '<span class="c-muted" title="O app do banco só mostra o líquido">só líquido</span>' : u.brl(r.bruto)}</span><span class="num" data-l="Líquido">${u.brl(r.liquido)}</span><span class="num" data-l="Rendeu no mês">${rv(rend[k])}</span></div>`).join('')}
        <div class="bkr bkt"><b class="bkn">Total</b><span class="num" data-l="Bruto">${u.brl(B)}</span><span class="num" data-l="Líquido">${u.brl(L)}</span><span class="num" data-l="Rendeu no mês">${RT.length ? maisMenos(u.r2(u.sum(RT, x => x.v))) : '—'}</span></div></div>
      <p class="c-muted" style="font-size:.78rem;margin:8px 0 0">Bruto: o que o banco mostra, com todo o rendimento. Líquido: o que cai na conta se sacar hoje, já sem o imposto. Rendeu: quanto as caixinhas cresceram menos o que você guardou${desde > fimAnt ? ` (desde ${u.dm(desde)}, quando começou o histórico)` : ''}.</p></section>${cardCaixinhas()}
      <div class="sec"><button type="button" class="btn2" data-a="transferir">${u.svg('arrow-left-right')}Transferir entre minhas contas</button></div>
      <div class="two"><div><section class="sec">${c.bancosComConta().map(b => {
        const cor = c.CORBANCO[b] || c.CORBANCO['Não informado'], subs = c.contas().filter(x => x['BANCO'] === b);
        return `<article class="bank" style="--a:${cor[0]}"><div class="bank-h">${logoBanco(b)}<div><b>${u.esc(b)}</b><span class="c-muted" style="font-size:.78rem">${c.conferidoPeloBanco(b) ? 'conferido pelo banco todo dia' : 'conferência manual'}</span></div>${(() => { const r = c.resumoBanco(b); return `<div class="tot">${r.soLiquido ? `<span>líquido</span><b class="num">${u.brl(r.liquido)}</b>` : `<span>bruto</span><b class="num">${u.brl(r.bruto)}</b>${r.imposto ? `<span class="liq">líquido <b class="num">${u.brl(r.liquido)}</b></span>` : ''}`}</div>`; })()}</div>
          ${subs.map(x => { const v = c.saldo(x), d = String(x['DATA DA CONFERÊNCIA'] || ''), n = d ? -u.ateHoje(d) : null, mv = c.movimentos(x).length; return `<div class="sub-row"><span class="n">${u.esc(x['CONTA'])}</span><b class="v num">${v == null ? '<span class="nonec">—</span>' : u.brl(v)}</b><span class="s">${!d ? '<span class="nonec">Informe o saldo</span>' : n <= 0 ? '<span class="okc">Conferido hoje</span>' : n <= 7 ? `<span class="okc">Conferido há ${n} dias</span>` : `<span class="oldc">Conferido há ${n} dias</span>`}${mv ? `<span>· ${mv} movimento${mv > 1 ? 's' : ''} desde então</span>` : ''}${(() => { if (String(x['CONTA']).toLowerCase() === 'conta' || c.semSaldos()) return ''; const r = rendeuDesde([x], u.addDias(u.mes(u.hoje()) + '-01', -1)); return r && r.v ? `<span class="${r.v > 0 ? 'c-in' : 'c-out'}">· rendeu ${u.brl(r.v)} no mês</span>` : ''; })()}</span>${potesDaCaixinha(x, v)}</div>`; }).join('')}
          ${c.ehCartao(b) ? `<div class="sub-row"><span class="n">Fatura do cartão (${u.nomeMes(u.mes(u.hoje())).toLowerCase()})</span><b class="v num c-out">${u.brl(c.fatura(b, u.mes(u.hoje())))}</b><span class="s">não sai do saldo até você pagar</span></div>` : ''}
          <div class="bank-a"><button class="chip" type="button" data-a="conferir" data-v="${u.esc(b)}">${u.svg('refresh-ccw')} Conferir saldo</button><button class="chip" type="button" data-a="novaCx" data-v="${u.esc(b)}">${u.svg('plus')} Caixinha</button></div></article>`;
      }).join('')}</section></div>
      <div>${balancoMes()}<section class="sec"><div class="panel"><div class="sec-h"><h2>${u.svg('shield-check')}Como o saldo bate certinho</h2></div><ol class="howto"><li><div><b>O robô confere com o banco todo dia</b><span>Conta que bateu fica “conferida hoje”. As caixinhas ficam iguais ao total que o banco informa (o rendimento entra sozinho, dividido entre elas).</span></div></li><li><div><b>Você informa o saldo uma vez</b><span>Abre o app do banco e digita aqui em “Conferir saldo”.</span></div></li><li><div><b>O app soma o que entra e sai</b><span>Cada lançamento na conta, depois da data da conferência, mexe no saldo daquele banco.</span></div></li><li><div><b>De vez em quando, confere de novo</b><span>Se não bater, o app mostra a diferença na hora. Dica: confira depois de lançar os gastos do dia.</span></div></li></ol></div></section></div></div>`;
  };
  /* o "marco" do mês: começou com, o que entrou e saiu, quanto rendeu, deveria ter x tem agora; diferença = dinheiro a conferir */
  function balancoMes() {
    if (c.semSaldos()) return '';
    const ms = c.mesesComFotos(); if (!ms.length) return '';
    const m = ms.includes(ui.bmes) ? ui.bmes : ms[ms.length - 1], b = c.balancoMes(m), i = ms.indexOf(m), nm = u.cap(u.nomeMes(m));
    const nav = `<div class="bal-nav"><button type="button" class="chip mini" data-a="bMes" data-v="${u.esc(ms[i - 1] || '')}" aria-label="Mês anterior" ${i > 0 ? '' : 'disabled'}>${u.svg('chevron-left')}</button><b>${u.esc(nm)} ${m.slice(0, 4)}</b><button type="button" class="chip mini" data-a="bMes" data-v="${u.esc(ms[i + 1] || '')}" aria-label="Próximo mês" ${i < ms.length - 1 ? '' : 'disabled'}>${u.svg('chevron-right')}</button></div>`;
    if (!b) return `<section class="sec" id="bBalanco"><div class="sec-h"><h2>${u.svg('landmark')}Balanço do mês</h2></div><div class="panel bal">${nav}<p class="c-muted" style="margin:8px 0 0">Ainda sem foto dos saldos neste mês.</p></div></section>`;
    const lin = (rot, v, sinal, cls = '') => `<div class="bal-l ${cls}"><span>${rot}</span><b class="num">${sinal}${u.brl(Math.abs(v))}</b></div>`;
    /* hoje: o app bate com o que cada banco informa? (só no mês atual: é o saldo de agora) */
    const inf = m === u.mes(u.hoje()) ? c.bancosInformam() : [], dif = inf.filter(x => Math.abs(x.dif) >= 0.01), difT = u.r2(u.sum(dif, x => x.dif));
    const ok = Math.abs(b.sobra) < 1 && Math.abs(difT) < 1;
    const bancos = inf.length ? `<div class="bal-b"><span class="sub">Saldo das contas: app x banco (hoje)</span>${inf.map(x => `<div class="bal-l"><span>${u.esc(x.banco)}</span><b class="num ${Math.abs(x.dif) >= 0.01 ? 'c-warn' : ''}">${Math.abs(x.dif) >= 0.01 ? `banco tem ${u.brl(Math.abs(x.dif))} a ${x.dif > 0 ? 'mais' : 'menos'}` : 'bate ✓'}</b></div>`).join('')}</div>` : '';
    return `<section class="sec" id="bBalanco"><div class="sec-h"><h2>${u.svg('landmark')}Balanço do mês</h2></div>
      <div class="panel bal">${nav}
        ${lin(`Começou com <small>(${u.dm(b.d0)})</small>`, b.ini, '')}
        ${lin('Entrou', b.entrou, '+ ', 'c-in')}${b.divida ? lin('Dinheiro de dívida <small>(não é renda)</small>', b.divida, '+ ') : ''}${b.vendas ? lin('Venda de equipamento <small>(não é renda)</small>', b.vendas, '+ ') : ''}${lin('Gastos pagos da conta', b.gastou, '− ', 'c-out')}${lin('Faturas de cartão pagas', b.faturas, '− ', 'c-out')}${lin('Rendeu nas caixinhas <small>(o que cresceram − o que você pôs nelas)</small>', b.rendeu, b.rendeu < 0 ? '− ' : '+ ', b.rendeu < 0 ? 'c-out' : 'c-in')}
        ${lin('Deveria ter', b.deveria, '', 'bal-t')}${lin(`Tem ${b.d1 === u.hoje() ? 'hoje' : 'no fim'} <small>(${u.dm(b.d1)})</small>`, b.fim, '', 'bal-t')}
        ${bancos}
        <div class="bal-r ${ok ? 'ok' : 'warn'}">${u.svg(ok ? 'circle-check' : 'info')}<span>${ok ? `<b>Bate.</b> Nenhum dinheiro sumiu: o total ${b.dif >= 0 ? 'subiu' : 'caiu'} ${u.brl(Math.abs(b.dif))} e tudo está explicado.`
          : Math.abs(b.sobra) >= 1 ? `<b>${u.brl(Math.abs(b.sobra))} ${b.sobra < 0 ? 'a menos' : 'a mais'} sem explicação.</b> Falta algum lançamento ou tem um no banco errado: confira o extrato do mês.`
          : `<b>Diferença de ${u.brl(Math.abs(difT))} com o banco.</b> O banco tem ${difT > 0 ? 'mais' : 'menos'} do que o app: falta algum lançamento ${difT > 0 ? 'de entrada (rendimento da conta, Pix recebido)' : 'de saída'} no app.`}${ok && dif.length ? ` <span class="c-muted">Centavos de rendimento da conta ficam de fora.</span>` : ''}</span></div>
      </div></section>`;
  }
  /* nome da aba que não cabe (letra mais larga em alguns aparelhos, ex.: "Equipamentos" no celular pequeno): diminui só o necessário */
  function ajustarAbas() {
    const tb = $('tabbar'); if (!tb) return;
    tb.style.removeProperty('--tabfs');
    const ss = [...tb.querySelectorAll('.tab>span:last-child')].filter(x => x.parentElement.clientWidth > 0);
    const r = Math.min(1, ...ss.map(x => (x.parentElement.clientWidth - 2) / Math.max(1, x.scrollWidth)));
    if (r < 1) tb.style.setProperty('--tabfs', Math.max(.7, r).toFixed(3));
  }
  addEventListener('resize', () => ajustarAbas());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ajustarAbas());
  /* os potes (metas) que moram nesta caixinha e o que sobra livre */
  function potesDaCaixinha(cx, v) {
    const ps = c.potesDa(cx); if (!ps.length) return '';
    const livre = u.r2((v || 0) - u.sum(ps, g => c.noPote(g)));
    return `<div class="potes">${ps.map(g => `<button type="button" class="pote" data-a="editM" data-id="${u.esc(g.ID)}">${u.svg('target')}${u.esc(g['META'])} <b class="num">${u.brl(c.noPote(g))}</b></button>`).join('')}<span class="pote livre ${livre < 0 ? 'c-out' : ''}">${livre < 0 ? 'Faltam' : 'Livre'} <b class="num">${u.brl(Math.abs(livre))}</b></span></div>`;
  }
  FIN.cartoes = () => {
    const ks = c.cartoes();
    if (!ks.length) return vazio(['credit-card', '#9fd8ff', '#2a62d8'], 'Nenhum cartão na aba CARTOES.');
    if (!ui.cartao || !c.cartao(ui.cartao)) ui.cartao = ks[0]['CARTÃO'];
    const k = c.cartao(ui.cartao), nome = k['CARTÃO'], m = ui.mes, it = c.itensFatura(nome, m).sort((a, b) => a.data < b.data ? 1 : -1), v = c.fatura(nome, m), ven = c.vence(nome, m), uso = c.emUso(nome), lim = c.num(k['LIMITE']);
    const prox = [1, 2, 3].map(n => { const mm = u.addMes(m, n); return { m: mm, v: c.fatura(nome, mm) }; }), mx = Math.max(...prox.map(p => p.v), 1);
    return `<div class="cardsel sec" style="margin-top:14px">${ks.map(x => `<button class="chip" type="button" data-a="seg" data-s="cartao" data-v="${u.esc(x['CARTÃO'])}" aria-pressed="${x['CARTÃO'] === nome}">${u.esc(x['CARTÃO'])}</button>`).join('')}</div>
      <div class="two"><div><section class="sec"><div class="gcard lg tilt" style="--g:${c.GRAD[nome] || 'var(--mp)'};width:100%"><span class="sheen"></span><div class="bank"><span style="font-size:1.1rem">${u.esc(nome)}</span>${u.svg('smartphone-nfc')}</div><div><span class="chipc"></span><span class="pan num">•••• •••• •••• ••••</span></div><div style="display:flex;justify-content:space-between;align-items:end"><div><div class="k">Fatura de ${u.nomeMes(m).toLowerCase()}</div><div class="amt num">${u.brl(v)}</div></div><span class="k">${c.pagFatura(nome, m) ? 'paga ✓' : 'vence ' + u.dm(ven.data)}</span></div></div></section>
        <section class="sec"><div class="panel"><div class="mrow2"><span>Fecha dia</span><b>${u.esc(k['FECHA DIA'] || '—')}</b></div><div class="mrow2"><span>Vence dia</span><b>${k['VENCE DIA'] ? u.esc(k['VENCE DIA']) : '<span class="estim">preencha</span>'}</b></div><div class="mrow2"><span>Pago pela conta</span><b>${u.esc(c.contaQuePaga(nome))}</b></div>
          ${lim ? `<div class="limit"><i style="width:${Math.min(uso / lim, 1) * 100}%"></i></div><div class="mrow2 num"><span>${u.k0(uso)} em uso</span><b>${u.k0(Math.max(lim - uso, 0))} livre de ${u.k0(lim)}</b></div>` : ''}
          <button class="btn2" type="button" data-a="editK" data-v="${u.esc(nome)}" style="width:100%;margin-top:10px">${u.svg('pencil')}Editar cartão</button></div></section>
        <section class="sec"><div class="panel"><div class="sec-h" style="margin:0"><h2>Próximas faturas</h2></div><div class="minibars">${prox.map((p, j) => `<div class="mb"><b class="num">${u.k0(p.v)}</b><i style="height:${Math.max(p.v / mx * 96, 4)}px;--d:${j * .1}s"></i><span>${u.CURTO[+p.m.slice(5) - 1]}</span></div>`).join('')}</div></div></section></div>
      <div><section class="sec"><div class="sec-h"><h2>Na fatura de ${u.nomeMes(m).toLowerCase()}</h2><b class="num">${u.brl(v)}</b></div>${(() => { if (m < u.mes(u.hoje())) return ''; const fl = it.filter(l => c.fixaSemCobranca(l)); if (!fl.length) return ''; const t = u.r2(-u.sum(fl, l => l.valor)); return `<p class="aviso" id="naoBanco" style="margin:0 0 10px">Fora do total, porque o banco ainda não cobrou: ${u.esc(fl.map(l => `${l.desc} (${u.brl(-l.valor)})`).join(', '))} = ${u.brl(t)}. Quando cobrar, entra sozinho.</p>`; })()}<div class="panel" style="padding:6px 10px">${it.map(linhaL).join('') || vazio(['credit-card', '#9fd8ff', '#2a62d8'], 'Nenhuma compra nesta fatura.')}</div></section></div></div>`;
  };
  /* ---------- revisar: consertar vários lançamentos de uma vez ---------- */
  /* o que aparece na lista do Revisar (com o filtro digitado) */
  const listaRevisar = () => { const q = u.sem(ui.rvq); return c.paraRevisar(ui.rvfil).filter(l => !q || u.sem(l.desc + ' ' + l.cat + ' ' + l.sub + ' ' + l.banco).indexOf(q) >= 0).sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0); };
  /* Para conferir: uma compra parcelada (ou um Pix) aparece uma vez só, com tudo o que se sabe dela e o botão "Está certo" */
  const grupoConf = l => c.grupoCompra(l);
  const detalheObs = o => String(o || '').split(' · ').map(p => p.trim()).filter(p => p && !/^(Open Finance|OF [0-9a-f-]{8,}|conferir|planilha antiga|Compra [A-Z0-9-]+$|às \d\d:\d\d$|Trabalho J[\w-]*$|Custo |Recebido pelo app$|venc\. )/i.test(p)).map(p => p.replace(/\s*\(lançado pelo Claude\)/, '')).join(' · ');
  function gruposConferir(L) {
    const gs = new Map(); L.forEach(l => { const k = grupoConf(l); if (!gs.has(k)) gs.set(k, []); gs.get(k).push(l); });
    return [...gs.values()].map(ls => {
      ls.sort((a, b) => a.data < b.data ? -1 : 1);
      const l = ls[0], ids = ls.map(x => x.id).join(','), on = ls.every(x => ui.rvsel.has(x.id)), tot = u.r2(u.sum(ls, x => Math.abs(x.valor)));
      const perg = (String(l.obs || '').match(/conferir:\s*([^·]+)/i) || [])[1], det = detalheObs(l.obs);
      const job = (String(l.obs || '').match(/Trabalho (J[\w-]*)/) || [])[1], jb = job && c.trabalhos().find(j => j.ID === job);
      return `<div class="rv rvg ${on ? 'on' : ''}"><button type="button" class="rv-ck" data-a="rvMarcaG" data-ids="${u.esc(ids)}" aria-pressed="${on}" aria-label="Marcar ${u.esc(l.desc)}">${u.svg('check')}</button>
        <div class="rv-txt"><span class="rvg-top"><span class="t">${u.esc(u.cap(l.desc))}</span><span class="v num ${l.grupo === 'Renda' ? 'c-in' : ''}">${u.brl(tot)}</span></span>
          <span class="m">${ls.length > 1 ? `${ls.length} parcelas de ${u.brl(Math.abs(l.valor))} · ${u.dm(l.data)} a ${u.dm(ls[ls.length - 1].data)}` : quandoL(l)} · ${u.esc(l.banco || 'sem banco')}${l.tipo === 'cartão' ? ' (cartão)' : ' (conta)'}</span>
          <span class="m">Categoria: ${u.esc([l.cat, l.sub].filter(Boolean).join(' · ') || 'sem categoria')}</span>${jb ? `<span class="m">Trabalho: ${u.esc(jb['CLIENTE'])}${jb['DATA DO EVENTO'] ? ' · ' + u.dm(String(jb['DATA DO EVENTO'])) : ''}</span>` : ''}
          ${det ? `<span class="m det">${u.esc(det)}</span>` : ''}${perg ? `<span class="sug">${u.svg('circle-help')}${u.esc(u.cap(perg.trim()))}</span>` : ''}
          <span class="rvg-a"><button type="button" class="chip mini" data-a="rvOk" data-ids="${u.esc(ids)}">${u.svg('check')}Está certo</button><button type="button" class="chip mini" data-a="editL" data-id="${u.esc(l.id)}">${u.svg('pencil')}Mudar</button></span></div></div>`;
    }).join('');
  }
  FIN.revisar = () => {
    const K = ui.rvfil, mem = c.memoria();
    const L = listaRevisar();
    const ids = new Set(c.lancs().map(l => l.id));
    [...ui.rvsel].forEach(id => { if (!ids.has(id)) ui.rvsel.delete(id); });
    const sel = ui.rvsel.size, todosVis = L.length && L.every(l => ui.rvsel.has(l.id));
    const chips = Object.entries(c.REVISAR).map(([k, x]) => `<button class="chip" type="button" data-a="seg" data-s="rvfil" data-v="${u.esc(k)}" aria-pressed="${K === k}">${x.nome} · ${c.contaCompras(c.paraRevisar(k))}</button>`).join('');
    let html = '', mes = null;
    if (K === 'conferir') html = gruposConferir(L);
    else {
      /* parcelas da mesma compra viram uma linha só: marcar ou mudar vale para todas */
      const gs = new Map(); L.forEach(l => { const k = grupoConf(l); if (!gs.has(k)) gs.set(k, []); gs.get(k).push(l); });
      const linhas = [...gs.values()].map(ls => ls.sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
      linhas.forEach(ls => {
        const l = ls[0], m = u.mes(l.data), ids = ls.map(x => x.id), on = ids.every(id => ui.rvsel.has(id)), n = ls.length;
        if (m !== mes) { mes = m; const doMes = linhas.filter(x => u.mes(x[0].data) === m), tudo = doMes.every(x => x.every(y => ui.rvsel.has(y.id))); html += `<div class="rv-mes"><span>${u.nomeMes(m)} ${m.slice(0, 4)} · ${doMes.length}</span><button type="button" class="more" data-a="rvMes" data-v="${u.esc(m)}">${tudo ? 'Desmarcar o mês' : 'Marcar o mês'}</button></div>`; }
        const sug = K === 'categoria' ? c.sugerir(l.desc, mem) : null, desc = n > 1 ? String(l.desc).replace(/\s*\d+\s*\/\s*\d+\s*$/, '') : l.desc;
        const quando = n > 1 ? `${n} parcelas de ${u.brl(Math.abs(l.valor))} · ${u.dm(l.data)} a ${u.dm(ls[n - 1].data)}` : quandoL(l);
        html += `<div class="rv ${on ? 'on' : ''}"><button type="button" class="rv-ck" data-a="rvMarcaG" data-ids="${u.esc(ids.join(','))}" aria-pressed="${on}" aria-label="Marcar ${u.esc(desc)}">${u.svg('check')}</button>
        <button type="button" class="rv-txt" data-a="rvMarcaG" data-ids="${u.esc(ids.join(','))}"><span class="t">${u.esc(u.cap(desc))}</span><span class="m">${quando} · ${u.esc(l.banco || 'sem banco')}${l.tipo === 'cartão' ? ' (cartão)' : ''} · ${u.esc(l.sub || l.cat || 'sem categoria')}</span>${sug ? `<span class="sug">${u.svg('sparkles')}Sugestão: ${u.esc(sug.cat)} · ${u.esc(sug.sub)}</span>` : ''}</button>
        <span class="v num ${l.grupo === 'Renda' ? 'c-in' : ''}">${u.brl(u.sum(ls, x => Math.abs(x.valor)))}</span>
        <button type="button" class="rv-ed" data-a="editL" data-id="${u.esc(l.id)}" aria-label="Editar">${u.svg('pencil')}</button></div>`;
      });
    }
    const comSug = K === 'categoria' ? [...ui.rvsel].filter(id => { const l = c.lancs().find(x => x.id === id); return l && c.sugerir(l.desc, mem); }).length : 0;
    return `<section class="sec rvwrap">
      <p class="c-muted" style="margin:0 0 12px;font-size:.88rem">Marque os lançamentos e conserte todos de uma vez. Toque no lápis para mudar só um.</p>
      <div class="chips">${chips}</div>
      <div class="rv-topo"><input class="search" id="rvBusca" type="search" placeholder="Filtrar: uber, gasolina, cliente…" value="${u.esc(ui.rvq)}" aria-label="Filtrar"><button type="button" class="chip" data-a="rvTodos">${todosVis ? 'Desmarcar todos' : `Marcar todos (${c.contaCompras(L)})`}</button></div>
      <div class="panel rvlista">${html || vazio(['circle-check', '#7cf0c0', '#068a5a'], K === 'banco' ? 'Todos os lançamentos têm banco.' : K === 'categoria' ? 'Todos têm categoria.' : 'Nada para conferir.')}</div>
      <div class="rv-barra" ${sel ? '' : 'hidden'}><b>${sel} marcado${sel > 1 ? 's' : ''}</b>${comSug ? `<button type="button" class="btn2" data-a="rvSugestoes">${u.svg('sparkles')}Usar sugestões (${comSug})</button>` : ''}<button type="button" class="btn2 pri" data-a="rvMudar">${u.svg('pencil')}Mudar</button></div>
    </section>`;
  };
  DEPOIS.revisar = () => { const b = $('rvBusca'); if (b) b.addEventListener('input', () => { ui.rvq = b.value; const pos = b.selectionStart; render(false); const n = $('rvBusca'); n.focus(); n.setSelectionRange(pos, pos); }); };
  /* aplica as mudanças em vários lançamentos; devolve o "desfazer" */
  function mudarVarios(ids, mud) {
    const antes = [], ops = [];
    ids.forEach(id => {
      const r = db.achar('EXTRATO', id); if (!r) return;
      const reg = { ID: id };
      if (mud.banco) reg['BANCO'] = mud.banco;
      if (mud.cat) {
        reg['CATEGORIA'] = mud.cat; reg['SUB-CATEGORIA'] = mud.sub || '';
        const g = mud.grupo || c.grupoDe(mud.cat, mud.sub);
        if (['Necessidades', 'Desejos'].includes(r['GRUPO']) && ['Necessidades', 'Desejos'].includes(g)) reg['GRUPO'] = g;
      }
      if (mud.conferido) reg['OBS'] = String(r['OBS'] || '').replace(/\s*·?\s*conferir[^·]*/ig, '').replace(/^\s*·\s*/, '').trim();
      antes.push(Object.fromEntries(Object.keys(reg).map(k => [k, r[k]])));
      ops.push({ op: 'salvar', aba: 'EXTRATO', registro: reg });
    });
    if (ops.length) db.lote(ops);
    return () => { db.lote(antes.map(r => ({ op: 'salvar', aba: 'EXTRATO', registro: r }))); render(false); };
  }
  function formMudar() {
    const ids = [...ui.rvsel], n = ids.length;
    const cats = c.listaCats();
    abrir(`<h3 style="margin:0 0 4px">Mudar ${n} lançamento${n > 1 ? 's' : ''}</h3><p class="c-muted" style="margin:0 0 6px;font-size:.88rem">Deixe em “Não mudar” o que deve ficar como está.</p>
      ${campo('Banco', `<select class="txt" id="mB">${opts([['', 'Não mudar']].concat(c.BANCOS.filter(b => b !== 'Não informado')), '')}</select>`)}
      <div class="grid2">${campo('Categoria', `<select class="txt" id="mC">${opts([['', 'Não mudar']].concat(cats), '')}</select>`)}${campo('Sub-categoria', `<select class="txt" id="mS"><option value="">—</option></select>`)}</div>
      ${ui.rvfil === 'conferir' ? `<div class="checkline"><input type="checkbox" id="mOk" checked><label for="mOk">Marcar como conferido</label></div>` : ''}
      <button class="save" type="submit">Mudar ${n}</button>`,
      () => {
        const mud = { banco: val('mB'), cat: val('mC'), sub: val('mS'), conferido: !!($('mOk') && $('mOk').checked) };
        if (!mud.banco && !mud.cat && !mud.conferido) { toast('Escolha o que mudar'); return false; }
        const desfazer = mudarVarios(ids, mud);
        ui.rvsel.clear(); fechar(); render(false);
        toast(`${n} lançamento${n > 1 ? 's' : ''} mudado${n > 1 ? 's' : ''}`, desfazer);
      });
    $('mC').addEventListener('change', () => { $('mS').innerHTML = $('mC').value ? opts(c.subsDe($('mC').value), '') : '<option value="">—</option>'; });
  }

  /* contas fixas: o que sai todo mês (assinaturas, seguro…), quanto dá por mês e por ano, e se já saiu neste mês */
  const COMO = { 'cartão': 'no cartão', 'débito': 'débito automático', 'conta': 'pagar na mão', 'anual': 'paga 1 vez por ano', 'parcelado': 'parcelado no cartão' };
  FIN.fixas = () => {
    const m0 = u.mes(u.hoje()), fs = c.fixas().sort((a, b) => (c.fixaAtiva(b) - c.fixaAtiva(a)) || (c.fixaMensal(b) - c.fixaMensal(a)));
    const on = fs.filter(c.fixaAtiva), mes = c.totalFixas();
    const linha = f => {
      const t = c.fixaTipo(f), l = c.fixaNoMes(f, m0), ativa = c.fixaAtiva(f), dia = parseInt(f['DIA'], 10);
      const estado = !ativa ? '<span class="prev">desligada</span>' : t === 'anual' ? '' : l ? (c.paga(l) || l.tipo === 'cartão' ? '<span class="okc">saiu este mês ✓</span>' : '<span class="prev">previsto</span>') : '';
      const meta = [COMO[t], f['BANCO'] && f['BANCO'] !== 'Não informado' ? f['BANCO'] : '', dia ? 'dia ' + dia : ''].filter(Boolean).map(x => `<span>${u.esc(x)}</span>`).join('<span>·</span>');
      return `<button type="button" class="it btn${ativa ? '' : ' off'}" data-a="editF" data-id="${u.esc(f.ID)}">${u.ti(c.icone(f['CATEGORIA'], f['SUB-CATEGORIA']))}<div style="min-width:0"><div class="t">${u.esc(f['DESCRIÇÃO'])}</div><div class="m">${meta}${estado}</div>${f['OBS'] ? `<div class="m">${u.esc(f['OBS'])}</div>` : ''}</div><div class="v num">${u.brl(c.fixaMensal(f))}<small>${t === 'anual' ? `/mês · ${u.brl(Math.abs(c.num(f['VALOR'])))} no ano` : '/mês'}</small></div></button>`;
    };
    return `<section class="sec"><div class="kpis"><div class="kpi"><span>Por mês</span><b class="num c-out">${u.brl(mes)}</b></div><div class="kpi"><span>Por ano</span><b class="num">${u.brl(mes * 12)}</b></div></div></section>
      <section class="sec"><div class="sec-h"><h2>${u.svg('calendar-clock')}Contas fixas · ${on.length}</h2><button class="chip" type="button" data-a="novoF">${u.svg('plus')} Nova conta fixa</button></div>
      <div class="panel" style="padding:4px 10px 10px">${fs.map(linha).join('') || vazio(['calendar-clock', '#9cc6ff', '#2a62e0'], 'Nenhuma conta fixa ainda.')}</div>
      <p class="aviso">O que é "no cartão", "débito automático" ou "pagar na mão" entra sozinho como lançamento todo mês. "Paga 1 vez por ano" conta dividido por 12 aqui, e "parcelado no cartão" já vem das parcelas da fatura.</p></section>`;
  };
  function formFixa(f) {
    const cats = c.listaCats().filter(k => !['Renda', 'Guardado', 'Transferência', 'Reembolso'].includes(c.grupoDe(k))), cat0 = f ? f['CATEGORIA'] : 'Assinaturas';
    const tipos = [['cartão', 'No cartão de crédito'], ['débito automático', 'Débito automático'], ['conta', 'Pagar na mão (Pix/boleto)'], ['anual', 'Paga 1 vez por ano'], ['parcelado', 'Parcelado no cartão']];
    const onde = [c.QUALQUER].concat(c.BANCOS.filter(b => b !== 'Não informado')), t0 = f ? (c.fixaTipo(f) === 'débito' ? 'débito automático' : c.fixaTipo(f)) : 'cartão';
    abrir(`<h3 style="margin:0 0 12px">${f ? 'Editar conta fixa' : 'Nova conta fixa'}</h3>
      ${campo('O que é', `<input class="txt" id="xD" required value="${u.esc(f ? f['DESCRIÇÃO'] : '')}" placeholder="Ex.: Netflix, seguro do carro">`)}
      <div class="grid2">${campo(t0 === 'anual' ? 'Valor no ano' : 'Valor', `<input class="txt num" id="xV" inputmode="decimal" value="${u.esc(f ? String(Math.abs(c.num(f['VALOR']))).replace('.', ',') : '')}" placeholder="R$ 0,00">`)}${campo('Dia que cobra', `<input class="txt num" id="xDia" inputmode="numeric" value="${u.esc(f ? f['DIA'] || '' : '')}" placeholder="ex.: 15">`)}</div>
      <div class="grid2">${campo('Como paga', `<select class="txt" id="xT">${opts(tipos, t0)}</select>`)}${campo('Banco ou cartão', `<select class="txt" id="xB">${opts(onde, f ? f['BANCO'] : 'Inter')}</select>`)}</div>
      <div class="grid2">${campo('Categoria', `<select class="txt" id="xC">${opts(cats, cat0)}</select>`)}${campo('Sub-categoria', `<select class="txt" id="xS">${opts(c.subsDe(cat0), f ? f['SUB-CATEGORIA'] : '')}</select>`)}</div>
      <div class="checkline"><input type="checkbox" id="xA" ${!f || c.fixaAtiva(f) ? 'checked' : ''}><label for="xA">Ativa (ainda pago)</label></div>
      ${(() => { const m = f && String(f['OBS'] || '').match(/Divide: (\d+(?:[.,]\d+)?)% com ([^·]+)/i); return `<div class="grid2">${campo('Divide com alguém?', `<input class="txt" id="xQ" maxlength="30" value="${u.esc(m ? m[2].trim() : '')}" placeholder="Ex.: Lucas (deixe vazio se não)">`)}${campo('Parte da outra pessoa', `<input class="txt num" id="xP" inputmode="decimal" value="${u.esc(m ? m[1] : '50')}" placeholder="50">`)}</div><p class="c-muted" style="font-size:.8rem;margin:-4px 0 10px">O valor acima é o total que sai do banco. Todo mês entra a sua parte como gasto e a parte da outra pessoa como reembolso.</p>`; })()}
      ${campo('Anotação', `<input class="txt" id="xO" value="${u.esc(f ? String(f['OBS'] || '').replace(/\s*·?\s*Divide: [^·]+/i, '').trim() : '')}" placeholder="opcional, ex.: promoção até nov/2027">`)}
      ${f ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarF" data-id="${u.esc(f.ID)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Criar conta fixa</button>'}`,
      () => {
        const d = val('xD').trim(), v = u.num(val('xV')); if (!d) return false;
        if (!(v > 0)) { toast('Digite o valor, por exemplo 19,90'); return false; }
        const cat = val('xC');
        db.salvar('FIXAS', Object.assign(f ? { ID: f.ID } : {}, { 'DESCRIÇÃO': d, 'VALOR': v, 'DIA': parseInt(val('xDia'), 10) || '', 'BANCO': val('xB'), 'TIPO': val('xT'), 'GRUPO': c.grupoDe(cat, val('xS')) === 'Necessidades' ? 'Necessidades' : 'Desejos', 'CATEGORIA': cat, 'SUB-CATEGORIA': val('xS'), 'ATIVA': $('xA').checked ? 'Sim' : 'Não', 'OBS': [val('xO').trim(), val('xQ').trim() && u.num(val('xP')) > 0 ? `Divide: ${u.r2(Math.min(100, u.num(val('xP'))))}% com ${val('xQ').replace(/[·%]/g, ' ').trim()}` : ''].filter(Boolean).join(' · ') }));
        db.garantirFixas(); fechar(); render(false); toast('Conta fixa salva');
      });
    $('xC').addEventListener('change', () => { $('xS').innerHTML = opts(c.subsDe(val('xC')), ''); });
    $('xT').addEventListener('change', () => { const l = $('xV').closest('.campo').querySelector('label'); l.textContent = val('xT') === 'anual' ? 'Valor no ano' : 'Valor'; });
  }
  FIN.metas = () => {
    const gs = db.linhas('METAS').filter(g => g['META']);
    const tem = g => c.noPote(g);
    return `<section class="sec"><div class="sec-h"><h2>${u.svg('target')}Minhas metas</h2><span class="m-acoes"><button class="chip" type="button" data-a="distM">${u.svg('coins')} Distribuir</button><button class="chip" type="button" data-a="novoM">${u.svg('plus')} Nova meta</button></span></div>
      <div class="goals">${gs.map(g => { const alvo = c.num(g['VALOR ALVO']) || 1, t = tem(g), p = t / alvo; return `<button type="button" class="goal" data-a="editM" data-id="${u.esc(g.ID)}"><div class="top">${u.ti(['target', '#9cc6ff', '#2a62e0'], 'lg')}<div class="gring">${anel(p, 52, 5, '#8fb0ff')}<b class="num">${u.pct(p)}</b></div></div><div><div class="t">${u.esc(g['META'])}</div><div class="m num">${u.k0(t)} de ${u.k0(alvo)}</div></div><div class="m">${g['ONDE ESTÁ'] ? (c.pctDaCaixinha(g) != null ? u.r2(c.pctDaCaixinha(g) * 100) + '% da ' : 'Em: ') + u.esc(g['ONDE ESTÁ']) : 'Toque para editar'}${g['PRAZO'] ? ' · até ' + u.dm(String(g['PRAZO'])) : ''}</div></button>`; }).join('') || vazio(['target', '#9cc6ff', '#2a62e0'], 'Nenhuma meta ainda.')}</div>
      <p class="aviso">Cada meta é um pote: o dinheiro fica numa caixinha de verdade (“Onde está”) e o app separa quanto é de cada meta, sem criar nada no banco. Para encher, use <b>Guardei</b> e escolha o pote. Em Bancos, cada caixinha mostra os potes que tem dentro e quanto está livre.</p></section>`;
  };
  FIN.relatorios = () => {
    const s = seg('rseg', ui.rseg, [['mes', 'Mês'], ['ano', 'Ano'], ['darzan', 'Darzan'], ['jpl', 'JPL SOM'], ['clt', 'Meu trabalho']]);
    return `<div class="sec">${s}</div>` + (REL[ui.rseg] || REL.mes)();
  };
  const REL = {};
  REL.mes = () => {
    const r = c.resumo(ui.mes), mm = u.nomeMes(ui.mes).toLowerCase(), mg = c.media(x => x.saiu, ui.mes);
    return `<section class="sec"><div class="panel insight story"><span class="eyebrow">${u.nomeMes(ui.mes)} em poucas palavras</span>
        <p style="margin-top:10px">Entraram <b class="num">${u.brl(r.entr)}</b>: ${u.k0(r.fonte['Salário CLT'])} do salário, ${u.k0(r.fonte['Darzan Produções'])} da Darzan e ${u.k0(r.fonte['JPL SOM'])} da JPL SOM.</p>
        <p>Saíram <b class="num">${u.brl(r.saiu)}</b>${mg ? `, ${r.saiu > mg ? u.pct(r.saiu / mg - 1) + ' a mais' : u.pct(1 - r.saiu / mg) + ' a menos'} que a sua média` : ''}. Você guardou <b class="num">${u.k0(r.guardou)}</b> e ${r.sobra >= 0 ? 'sobraram' : 'faltaram'} <b class="num">${u.brl(Math.abs(r.sobra))}</b>.</p></div></section>
      <div class="two"><section class="sec"><div class="sec-h"><h2>O que dá pra melhorar</h2></div><ol class="tips">${c.dicas(ui.mes).slice(0, 4).map((d, n) => `<li><span class="n">${n + 1}</span><div><b>${u.esc(d.t)}</b><span class="s">${d.s}</span></div></li>`).join('')}</ol></section>
      <section class="sec"><div class="sec-h"><h2>Para onde foi</h2></div><div class="panel">${r.cats.length ? ondeFoi(r) : vazio(['shopping-bag', '#c2a8ff', '#6b34e0'], 'Nenhum gasto em ' + mm + '.')}</div></section></div>`;
  };
  REL.ano = () => {
    const ms = c.mesesPassados().concat(c.doMes(u.mes(u.hoje())).length ? [u.mes(u.hoje())] : []);
    const rs = ms.map(c.resumo), E = u.sum(rs, r => r.entr), G = u.sum(rs, r => r.saiu), S = u.sum(rs, r => r.guardou);
    return `<section class="sec"><div class="sub">Sobrou desde ${ms[0] ? u.nomeMes(ms[0]).toLowerCase() : ''}</div><div class="bignum num">${u.big(E - G - S)}</div>
      <div class="kpis k4" style="margin-top:16px"><div class="kpi"><span>Entrou</span><b class="num c-in">${u.k0(E)}</b></div><div class="kpi"><span>Saiu</span><b class="num c-out">${u.k0(G)}</b></div><div class="kpi"><span>Guardou</span><b class="num c-sav">${u.k0(S)}</b><small>${u.pct(E ? S / E : 0)} da renda</small></div><div class="kpi"><span>Meses</span><b class="num">${ms.length}</b></div></div></section>
      <section class="sec"><div class="sec-h"><h2>Entrou e saiu, mês a mês</h2></div><div class="panel"><div class="lgd">${Object.entries(c.FONTES).map(([k, v]) => `<span><i style="background:var(${v})"></i>${k}</span>`).join('')}<span><i class="ln"></i>Quanto saiu</span></div><div class="chart" id="chAno"></div></div></section>
      <section class="sec"><div class="panel tbl"><table><thead><tr><th>Mês</th><th>Entrou</th><th>Saiu</th><th>Guardou</th><th>Sobrou</th></tr></thead><tbody>${rs.map(r => `<tr><td>${u.nomeMes(r.m)}</td><td class="num">${u.k0(r.entr)}</td><td class="num">${u.k0(r.saiu)}</td><td class="num">${u.k0(r.guardou)}</td><td class="num ${r.sobra < 0 ? 'c-out' : ''}">${u.k0(r.sobra)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="num">${u.k0(E)}</td><td class="num">${u.k0(G)}</td><td class="num">${u.k0(S)}</td><td class="num">${u.k0(E - G - S)}</td></tr></tfoot></table></div></section>`;
  };
  const relFonte = (nome) => () => {
    const ms = c.mesesPassados().concat([u.mes(u.hoje())]), rs = ms.map(c.resumo), ano = u.sum(rs, r => r.fonte[nome]);
    const doMes = c.resumo(ui.mes).ent.filter(l => l.cat === nome).sort((a, b) => a.data < b.data ? 1 : -1);
    return `<section class="sec"><div style="display:flex;gap:14px;align-items:center">${u.ti(c.icone(nome), 'xl')}<div><div class="sub">${nome} em ${u.nomeMes(ui.mes).toLowerCase()}</div><div class="bignum num">${u.big(c.resumo(ui.mes).fonte[nome])}</div></div></div>
      <div class="kpis" style="margin-top:16px"><div class="kpi"><span>No ano</span><b class="num">${u.k0(ano)}</b></div><div class="kpi"><span>Média por mês</span><b class="num">${u.k0(ms.length ? ano / ms.length : 0)}</b></div></div></section>
      <section class="sec"><div class="sec-h"><h2>Mês a mês</h2></div><div class="panel"><div class="chart" id="chFonte" data-fonte="${u.esc(nome)}"></div></div></section>
      <section class="sec"><div class="sec-h"><h2>Entradas do mês</h2></div><div class="panel" style="padding:6px 10px">${doMes.map(linhaL).join('') || vazio(c.icone(nome), 'Nada neste mês.')}</div></section>`;
  };
  /* meu trabalho (CLT): quanto entrou de cada holerite, o que mudou e o que a empresa guardou de FGTS */
  const CLT_COR = [['sal', 'Salário e horas extras', '--clt-sal'], ['ben', 'Vale-transporte e refeição', '--clt-ben'], ['bon', 'Bonificação', '--clt-bon']];
  const semHolerites = () => db.faltando && db.faltando.has('HOLERITES');
  REL.clt = () => {
    const ps = c.clt(); if (!ps.length) return vazio(['briefcase', '#9cc6ff', '#2a62e0'], 'Nenhum salário CLT lançado ainda.');
    const ult = ps[ps.length - 1], recebidos = ps.filter(p => !p.prev), tot = u.sum(recebidos, p => p.liq), fgts = u.sum(ps, p => p.fgts || 0), inss = u.sum(ps, p => p.inss || 0);
    const nomeComp = p => p.comp ? u.cap(p.comp.replace('/', ' de ')) : 'pago em ' + u.nomeMes(p.m).toLowerCase();
    const dest = [];
    const bases = ps.filter(p => p.base);
    for (let i = 1; i < bases.length; i++) if (bases[i].base > bases[i - 1].base) dest.push(['trending-up', `<b>Aumento de salário</b> em ${nomeComp(bases[i]).toLowerCase()}: de ${u.k0(bases[i - 1].base)} para ${u.k0(bases[i].base)} (+${u.pct(bases[i].base / bases[i - 1].base - 1)}).`]);
    const bons = ps.filter(p => p.bon > 0), hb = bons.filter(p => p.comp && p.bon > p.com).map(p => p.bon - p.com); /* a comparação só usa bônus de holerite, sem comissão */
    if (bons.length) dest.push(['award', `<b>Bonificação${bons.some(p => p.com) ? ' e comissão' : ''}</b> em ${bons.length} ${bons.length > 1 ? 'meses' : 'mês'}: ${u.k0(u.sum(bons, p => p.bon))} no total${hb.length > 1 ? `, de ${u.k0(hb[0])} para ${u.k0(hb[hb.length - 1])} nos holerites (${hb[hb.length - 1] >= hb[0] ? '+' : ''}${u.pct(hb[hb.length - 1] / hb[0] - 1)})` : ''}.`]);
    const hes = ps.filter(p => p.he > 0);
    if (hes.length) dest.push(['clock', `<b>Horas extras</b>: ${String(u.r2(u.sum(hes, p => p.horas))).replace('.', ',')} h em ${hes.length} ${hes.length > 1 ? 'meses' : 'mês'}, ${u.k0(u.sum(hes, p => p.he))} a mais no salário.`]);
    if (fgts) dest.push(['piggy-bank', `<b>FGTS</b>: a empresa já guardou ${u.k0(fgts)} para você (não entra na conta, fica no FGTS).`]);
    if (inss) dest.push(['receipt', `<b>INSS</b> descontado: ${u.k0(inss)} no total (conta para a sua aposentadoria).`]);
    const irrf = u.sum(ps, p => p.irrf || 0);
    if (irrf) dest.push(['landmark', `<b>Imposto de renda</b> descontado: ${u.k0(irrf)} no total (entra na declaração do ano que vem).`]);
    const lista = ps.slice().reverse().map(p => `<button type="button" class="it btn" data-a="verHolerite" data-v="${u.esc(p.m)}"><span>${u.ti(['briefcase', '#9cc6ff', '#2a62e0'])}</span><div style="min-width:0"><div class="t">${nomeComp(p)}</div><div class="m">${[p.bruto ? 'bruto ' + u.k0(p.bruto) : '', p.inss ? 'INSS ' + u.k0(p.inss) : '', p.irrf ? 'IR ' + u.k0(p.irrf) : '', p.bon > p.com ? 'bônus ' + u.k0(p.bon - p.com) : '', p.com ? 'comissão ' + u.k0(p.com) : '', p.horas ? String(p.horas).replace('.', ',') + ' h extras' : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('<span>·</span>')}</div></div><div class="v num">${u.brl(p.liq)}<small>${p.prev ? 'a receber' : 'recebido'} ${u.dm(p.data)}</small></div></button>`).join('');
    return `<section class="sec"><div style="display:flex;gap:14px;align-items:center">${u.ti(['briefcase', '#9cc6ff', '#2a62e0'], 'xl')}<div><div class="sub">Último salário (${nomeComp(ult).toLowerCase()})${ult.prev ? ` · a receber ${u.dm(ult.data)}` : ''}</div><div class="bignum num">${u.big(ult.liq)}</div></div></div></section>
      <section class="sec"><div class="kpis"><div class="kpi"><span>Recebido no ano</span><b class="num">${u.brl(tot)}</b></div><div class="kpi"><span>Média por mês</span><b class="num">${u.brl(recebidos.length ? tot / recebidos.length : 0)}</b></div>${fgts ? `<div class="kpi"><span>FGTS guardado</span><b class="num">${u.brl(fgts)}</b></div>` : ''}${ult.base ? `<div class="kpi"><span>Salário base</span><b class="num">${u.brl(ult.base)}</b></div>` : ''}</div></section>
      <section class="sec"><div class="sec-h"><h2>O que entrou de cada salário</h2></div><div class="panel"><div class="lgd">${CLT_COR.map(([, n, v]) => `<span><i style="background:var(${v})"></i>${n}</span>`).join('')}</div><div class="chart" id="chClt"></div></div></section>
      ${dest.length ? `<section class="sec"><div class="sec-h"><h2>${u.svg('sparkles')}Destaques</h2></div><div class="panel" style="display:grid;gap:12px">${dest.map(([i, t]) => `<div class="dest">${u.svg(i)}<span>${t}</span></div>`).join('')}</div></section>` : ''}
      <section class="sec"><div class="sec-h"><h2>Holerites</h2><span class="c-muted" style="font-size:.8rem">toque para ver tudo</span></div>${semHolerites() ? `<p class="aviso">Falta 1 passo para guardar cada holerite detalhado: rodar <b>financas-app/supabase/atualizacao-holerites.sql</b> no Supabase (SQL Editor → New query → colar → Run).</p>` : ''}<div class="panel" style="padding:4px 10px 10px">${lista}</div></section>`;
  };
  REL.darzan = relFonte('Darzan Produções');
  REL.jpl = relFonte('JPL SOM');
  DEPOIS.fin = () => {
    if (ui.fseg === 'revisar') DEPOIS.revisar();
    if (ui.fseg === 'relatorios' && ui.rseg === 'ano') { const ms = c.mesesPassados().concat(c.doMes(u.mes(u.hoje())).length ? [u.mes(u.hoje())] : []); colunas('chAno', ms.map(m => { const r = c.resumo(m); return { l: u.CURTO[+m.slice(5) - 1], parts: Object.entries(c.FONTES).map(([k, v]) => ({ k, v: r.fonte[k], c: v })), line: { k: 'Saiu', v: r.saiu } }; })); }
    if ($('chClt')) colunas('chClt', c.clt().map(p => ({ l: u.CURTO[+p.m.slice(5) - 1], parts: CLT_COR.map(([k, n, v]) => ({ k: n, v: k === 'sal' ? p.sal + p.he : p[k], c: v })) })));
    const el = $('chFonte'); if (el) { const nome = el.dataset.fonte, ms = c.mesesPassados().concat([u.mes(u.hoje())]); colunas('chFonte', ms.map(m => ({ l: u.CURTO[+m.slice(5) - 1], parts: [{ k: nome, v: c.resumo(m).fonte[nome], c: c.FONTES[nome] }] }))); }
    const b = $('busca'); if (b) b.addEventListener('input', () => { ui.q = b.value; const pos = b.selectionStart; render(false); const n = $('busca'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
    const bc = $('buscaCli'); if (bc) bc.addEventListener('input', () => { ui.cq = bc.value; const pos = bc.selectionStart; render(false); const n = $('buscaCli'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  };

  /* ================= gráfico de colunas ================= */
  function colunas(id, data) {
    const el = $(id); if (!el) return;
    const W = 680, H = 250, pl = 48, pr = 10, pt = 14, pb = 28, iw = W - pl - pr, ih = H - pt - pb;
    const mx = Math.max(...data.map(d => Math.max(u.sum(d.parts, p => p.v), d.line ? d.line.v : 0)), 1);
    const passo = mx > 8000 ? 2000 : mx > 4000 ? 1000 : mx > 1500 ? 500 : 250, top = Math.ceil(mx / passo) * passo, y = v => pt + ih - (v / top) * ih, gap = iw / data.length, bw = Math.min(40, gap * .55);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Colunas por mês">`;
    for (let v = 0; v <= top; v += passo) s += `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${v >= 1000 ? v / 1000 + ' mil' : v}</text>`;
    data.forEach((d, i) => {
      const cx = pl + gap * i + gap / 2, x = cx - bw / 2; let acc = 0; const ps = d.parts.filter(p => p.v > 0);
      s += `<g class="col" style="animation-delay:${i * .05}s">`;
      ps.forEach((p, j) => { const yy = y(acc + p.v), hh = Math.max((p.v / top) * ih - (j > 0 ? 2 : 0), 0); s += j === ps.length - 1 ? `<path d="M${x},${yy + hh}V${yy + 5}Q${x},${yy} ${x + 5},${yy}H${x + bw - 5}Q${x + bw},${yy} ${x + bw},${yy + 5}V${yy + hh}Z" fill="var(${p.c})"/>` : `<rect x="${x}" y="${yy}" width="${bw}" height="${hh}" fill="var(${p.c})"/>`; acc += p.v; });
      s += '</g>';
      if (d.line) s += `<line x1="${x - 6}" x2="${x + bw + 6}" y1="${y(d.line.v)}" y2="${y(d.line.v)}" stroke="var(--fg)" stroke-width="2.5" stroke-linecap="round"/>`;
      s += `<text x="${cx}" y="${H - 8}" text-anchor="middle">${d.l}</text><rect class="hit" data-i="${u.esc(i)}" x="${pl + gap * i}" y="${pt}" width="${gap}" height="${ih}" rx="8" tabindex="0"/>`;
    });
    el.innerHTML = s + '</svg>';
    const tip = $('tip');
    const mostrar = (e, i) => { const d = data[i]; tip.innerHTML = `<b>${d.l}</b>` + d.parts.filter(p => p.v > 0).map(p => `<div class="r"><span>${p.k}</span><span class="num">${u.k0(p.v)}</span></div>`).join('') + (d.line ? `<div class="r"><span>${d.line.k}</span><span class="num">${u.k0(d.line.v)}</span></div>` : ''); tip.hidden = false; const r = e.target.getBoundingClientRect(), tw = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, innerWidth - tw - 8)) + 'px'; tip.style.top = Math.max(8, r.top + 8) + 'px'; };
    el.querySelectorAll('.hit').forEach(h => { const i = +h.dataset.i; ['mouseenter', 'focus', 'click'].forEach(ev => h.addEventListener(ev, e => mostrar(e, i))); ['mouseleave', 'blur'].forEach(ev => h.addEventListener(ev, () => tip.hidden = true)); });
  }

  /* ================= folha (formulários) ================= */
  let aoEnviar = null;
  function abrir(html, enviar, largo) { const f = $('s2'); f.oninput = f.onchange = null; f.className = 'sheet f2' + (largo ? ' wide' : ''); f.innerHTML = `<div class="grab"></div><button type="button" class="x2" data-a="fechar" aria-label="Fechar">${u.svg('x')}</button>` + html; aoEnviar = enviar; $('scrim2').hidden = false; f.scrollTop = 0; }
  function fechar() { $('scrim2').hidden = true; aoEnviar = null; }
  /* escolher o mês direto (sem passar um por um): grade dos 12 meses de cada ano */
  function seletorMes(ano) {
    const ms = c.meses(), anos = [...new Set(ms.map(m => m.slice(0, 4)))].sort(), m0 = u.mes(u.hoje());
    ano = anos.includes(ano) ? ano : ui.mes.slice(0, 4);
    const i = anos.indexOf(ano);
    abrir(`<h3 style="margin:0 0 12px">Escolher o mês</h3>
      <div class="mpano"><button type="button" data-a="mpAno" data-v="${u.esc(anos[i - 1] || '')}" aria-label="Ano anterior" ${i <= 0 ? 'disabled' : ''}>${u.svg('chevron-left')}</button><b class="num">${u.esc(ano)}</b><button type="button" data-a="mpAno" data-v="${u.esc(anos[i + 1] || '')}" aria-label="Próximo ano" ${i >= anos.length - 1 ? 'disabled' : ''}>${u.svg('chevron-right')}</button></div>
      <div class="mpgrid">${u.CURTO.map((n, k) => { const m = `${ano}-${String(k + 1).padStart(2, '0')}`, tem = ms.includes(m);
        return `<button type="button" class="mpm${m === m0 ? ' hoje' : ''}" data-a="irMes" data-v="${m}" aria-pressed="${m === ui.mes}" aria-label="${u.esc(u.nomeMes(m))} de ${ano}" ${tem ? '' : 'disabled'}>${u.esc(n)}</button>`; }).join('')}</div>
      ${ui.mes !== m0 ? `<button type="button" class="btn2" data-a="irMes" data-v="${m0}" style="margin-top:14px;width:100%">${u.svg('calendar')}Voltar para ${u.esc(u.nomeMes(m0).toLowerCase())} (mês atual)</button>` : ''}`);
  }
  const val = id => { const e = $(id); return e ? e.value : ''; };
  const opts = (lista, atual) => lista.map(x => { const [v, n] = Array.isArray(x) ? x : [x, x]; return `<option value="${u.esc(v)}" ${String(v) === String(atual) ? 'selected' : ''}>${u.esc(n)}</option>`; }).join('');
  /* nome do campo + caixa ficam juntos num bloco (em linhas de 2 colunas, cada bloco é uma coluna) */
  const campo = (rot, html) => `<div class="campo"><label class="fl">${rot}</label>${html}</div>`;

  /* anotação sem as marcas técnicas (compra parcelada, caixinha, robô dos bancos, "conferir"): elas são guardadas à parte ao salvar */
  const obsLivre = o => String(o || '').replace(/Trabalho J[\w-]* · Custo [^·]+/g, '').replace(/Trabalho J[\w-]*(?: · venc\. [\d-]+)?(?: · Recebido pelo app)?/g, '').replace(/Compra P[\w-]+\s*·?\s*/, '').replace(/^Para [^·]+/, '').replace(/\bPote M[\w-]+/g, '').replace(/\bOpen Finance\b/g, '').replace(/\bOF [0-9a-f-]{20,}/ig, '').replace(/\bconferir\b/ig, '').split('·').map(x => x.trim()).filter(x => x && !/^às \d\d:\d\d$/.test(x)).join(' · ');
  /* ---------- lançamento ---------- */
  /* gasto de um trabalho (freela, aluguel de equipamento, transporte): escolher o trabalho liga o gasto a ele (entra no lucro e no "Você fica com")
     e já sugere o trabalho que tinha esse gasto previsto com o mesmo valor */
  function campoTrabalhoGasto(l) {
    const atual = (l && l.obs.match(/Trabalho (J[\w-]*) · Custo ([^·]+)/)) || [], v = l ? Math.abs(l.valor) : 0;
    const plano = !atual[1] && l ? c.lancs().find(x => x.status === 'Previsto' && x.id !== l.id && /· Custo /.test(x.obs) && Math.abs(-x.valor - v) < 0.011) : null;
    const j0 = atual[1] || (plano ? (plano.obs.match(/Trabalho (J[\w-]*)/) || [])[1] : ''), t0 = (atual[2] || (plano ? (plano.obs.match(/Custo ([^·]+)/) || [])[1] : '') || '').trim() || ((c.TIPOS_CUSTO.find(t => l && t[1] === l.sub) || c.TIPOS_CUSTO[0])[0]);
    const h = u.hoje(), js = c.trabalhos().filter(j => j['ETAPA'] !== 'Perdido' && !c.naoFechado(j)).sort((a, b) => String(b['DATA DO EVENTO'] || '9') < String(a['DATA DO EVENTO'] || '9') ? -1 : 1).slice(0, 60);
    return campo('É gasto de um trabalho? (freela, aluguel, transporte)', `<div class="grid2"><select class="txt" id="fJ" aria-label="De qual trabalho"><option value="">Não</option>${js.map(j => `<option value="${u.esc(j.ID)}" ${j.ID === j0 ? 'selected' : ''}>${u.esc(j['CLIENTE'])}${j['DATA DO EVENTO'] ? ' · ' + u.dm(String(j['DATA DO EVENTO'])) : ''}</option>`).join('')}</select><select class="txt" id="fJT" aria-label="Tipo de gasto">${opts(c.TIPOS_CUSTO.map(t => t[0]), t0)}</select></div>${plano && !atual[1] ? `<small class="c-muted" style="display:block;margin:6px 2px 0">Achei um gasto previsto de ${u.brl(v)} nesse trabalho: ao salvar, este Pix fica no lugar dele.</small>` : ''}`);
  }
  /* recebimento de um trabalho: escolher o trabalho liga a entrada a ele (conta no "recebido", tira o "a receber" igual e sai do Revisar).
     Já vem sugerido: o trabalho ligado, ou o que tem parcela a receber com o mesmo valor, ou o cliente com o nome na descrição */
  function campoTrabalhoEntrada(l) {
    const v = l ? Math.abs(l.valor) : 0, js = c.trabalhos().filter(j => j['ETAPA'] !== 'Perdido' && !c.naoFechado(j)).sort((a, b) => String(b['DATA DO EVENTO'] || '9') < String(a['DATA DO EVENTO'] || '9') ? -1 : 1).slice(0, 60);
    const ligado = l && (l.obs.match(/Trabalho (J[\w-]*)/) || [])[1];
    const porParcela = !ligado && l ? js.find(j => c.parcelasPrevistas(j).some(p => Math.abs(p.valor - v) < 0.011)) : null;
    const porNome = !ligado && !porParcela && l ? js.find(j => { const n = c.nomeCliente(j); return n && (' ' + u.sem(l.desc) + ' ').includes(' ' + n + ' '); }) : null;
    const j0 = ligado || (porParcela || porNome || {}).ID || '';
    return campo('É pagamento de um trabalho?', `<select class="txt" id="fJR" aria-label="De qual trabalho"><option value="">Não</option>${js.map(j => `<option value="${u.esc(j.ID)}" ${j.ID === j0 ? 'selected' : ''}>${u.esc(j['CLIENTE'])}${j['DATA DO EVENTO'] ? ' · ' + u.dm(String(j['DATA DO EVENTO'])) : ''}</option>`).join('')}</select>${!ligado && j0 ? `<small class="c-muted" style="display:block;margin:6px 2px 0">${porParcela ? `Tem uma parcela de ${u.brl(v)} a receber nesse trabalho: ao salvar, este Pix fica no lugar dela.` : 'O nome do cliente está na descrição.'}</small>` : ''}`);
  }
  /* o que entrou abate as parcelas previstas do trabalho, da mais antiga para a mais nova (paga inteira = sai; pedaço = diminui) */
  const abaterPrevistas = (j, v, menos) => { const ops = []; let sobra = u.r2(v);
    c.parcelasPrevistas(j).filter(p => p.id !== menos).sort((a, b) => a.data < b.data ? -1 : 1).forEach(p => { if (sobra < 0.01) return; if (sobra >= p.valor - 0.005) { ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: p.id, 'STATUS': 'Cancelado' } }); sobra = u.r2(sobra - p.valor); } else { ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: p.id, 'VALOR': u.r2(p.valor - sobra) } }); sobra = 0; } });
    return ops; };
  function formLanc(tipo, l) {
    const ed = !!l, hoje = u.hoje();
    tipo = l ? (l.grupo === 'Renda' || (l.grupo === 'Reembolso' && l.valor > 0) || (!l.grupo && l.valor > 0) ? 'entrada' : l.grupo === 'Guardado' ? 'guardar' : l.grupo === 'Transferência' ? 'transf' : 'saida') : tipo;
    const catsSaida = c.listaCats().filter(k => !['Renda', 'Guardado', 'Transferência', 'Reembolso'].includes(c.grupoDe(k)));
    const catsEntrada = c.listaCats().filter(k => c.grupoDe(k) === 'Renda' || c.grupoDe(k) === 'Reembolso');
    const cats = tipo === 'entrada' ? catsEntrada : catsSaida;
    /* sem categoria: abre com o palpite (histórico ou descrição) ou em branco, nunca na primeira da lista (antes caía sempre em "Alimentação") */
    const sug0 = l && !l.cat && (tipo === 'saida' || tipo === 'entrada') ? c.sugerir(l.desc) : null;
    const cat0 = l ? (l.cat || (sug0 && cats.includes(sug0.cat) ? sug0.cat : '')) : tipo === 'entrada' ? 'Darzan Produções' : cats[0], sub0 = l ? (l.sub || (sug0 && sug0.cat === cat0 ? sug0.sub : '')) : '';
    const forma0 = l ? l.tipo : 'conta';
    const bancosConta = c.BANCOS, cartoes = c.cartoes().map(k => k['CARTÃO']);
    const compra = l && (l.obs.match(/Compra (P[\w-]+)/) || [])[1];
    const titulo = { saida: 'Gastei', entrada: 'Recebi', guardar: 'Guardei', transf: 'Transferência' }[tipo];
    abrir(`<h3 style="margin:0 0 12px">${ed ? 'Editar lançamento' : titulo}</h3>
      ${ed ? '' : `<div class="seg" style="margin:0 0 16px;display:grid;grid-template-columns:repeat(4,1fr);width:100%">${[['saida', 'Gastei'], ['entrada', 'Recebi'], ['guardar', 'Guardei'], ['transferir', 'Transferi']].map(([k, n]) => `<button type="button" data-a="trocaTipo" data-v="${u.esc(k)}" aria-pressed="${tipo === k}">${n}</button>`).join('')}</div>`}
      <label class="amount" for="fV"><span>R$</span><input id="fV" class="num" inputmode="decimal" placeholder="0,00" value="${u.esc(l ? String(Math.abs(l.valor).toFixed(2)).replace('.', ',') : '')}" aria-label="Valor" required></label>
      ${campo('O que foi', `<input class="txt" id="fD" value="${u.esc(l ? l.desc : '')}" placeholder="${tipo === 'entrada' ? 'Ex.: Ana - casamento, JPL SOM 2 dias' : 'Ex.: gasolina, mercado'}">`)}
      <div class="grid2">${campo('Data', `<input class="txt" id="fDt" type="date" value="${u.esc(l ? l.data : hoje)}">`)}${tipo === 'saida' && !ed ? campo('Como pagou', `<select class="txt" id="fF">${opts([['conta', 'Pix / débito'], ['cartão', 'Cartão de crédito']], forma0)}</select>`) : campo('Banco', `<select class="txt" id="fB">${opts(l && l.tipo === 'cartão' ? cartoes : bancosConta, l ? l.banco : 'Nubank')}</select>`)}</div>
      ${l && c.hora(l) ? `<p class="hora-banco" id="fHora">${u.svg('clock')}<span><span>${tipo === 'entrada' ? 'Entrou' : 'Compra feita'} em ${u.esc(u.dm(l.data))} às <b>${u.esc(c.hora(l))}</b></span><small>horário que o banco mandou</small></span></p>` : ''}
      ${tipo === 'saida' && !ed ? `<div class="grid2" id="linhaBanco">${campo('Banco', `<select class="txt" id="fB">${opts(bancosConta, 'Nubank')}</select>`)}<div id="boxParc" hidden>${campo('Parcelas', `<select class="txt" id="fP">${opts(Array.from({ length: 24 }, (_, i) => [i + 1, i ? i + 1 + 'x' : 'À vista']), 1)}</select>`)}</div></div><p class="aviso" id="avisoCartao" hidden></p>` : ''}
      ${tipo === 'guardar' ? campo('Para onde foi', `<select class="txt" id="fX">${opts(c.caixinhas().map(x => [x['CONTA'], `${x['CONTA']} (${x['BANCO']})`]).concat([['', 'Outro lugar']]), l ? ((l.obs.match(/(?:^|· )Para ([^·]+?)\s*(?:·|$)/) || [])[1] || '') : '')}</select>`) + (c.metas().length ? campo('Para qual pote (meta)', `<select class="txt" id="fPt">${opts([['', 'Nenhum, só guardar']].concat(c.metas().map(g => [g.ID, g['META']])), l ? ((l.obs.match(/(?:^|· )Pote (M[\w-]+)/) || [])[1] || '') : '')}</select>`) : '') : ''}
      ${tipo === 'saida' || tipo === 'entrada' ? `<div class="grid2 g-cat">${campo(tipo === 'entrada' ? 'De onde veio' : 'Categoria', `<select class="txt" id="fC">${cat0 ? '' : '<option value="" selected>Escolha a categoria</option>'}${opts(cats, cat0)}</select>`)}${campo('Sub-categoria', `<select class="txt" id="fS">${opts(c.subsDe(cat0), sub0)}</select>`)}</div>` : ''}
      ${tipo === 'saida' ? campo('Grupo', `<div class="rchips"><input type="radio" name="fG" id="fG1" value="Necessidades" ${(l ? l.grupo : c.grupoDe(cat0, l ? l.sub : c.subsDe(cat0)[0])) === 'Necessidades' ? 'checked' : ''}><label for="fG1">Necessidade</label><input type="radio" name="fG" id="fG2" value="Desejos" ${!['Necessidades', 'Reembolso'].includes(l ? l.grupo : c.grupoDe(cat0, l ? l.sub : c.subsDe(cat0)[0])) ? 'checked' : ''}><label for="fG2">Desejo</label><input type="radio" name="fG" id="fG3" value="Reembolso" ${l && l.grupo === 'Reembolso' ? 'checked' : ''}><label for="fG3">Reembolsado</label></div>`) + '<p class="dica-g">Reembolsado: alguém te devolve (ex.: gasto da JPL SOM). Fica no extrato, mas não conta como gasto.</p>' : ''}
      ${tipo === 'saida' ? campoTrabalhoGasto(l) : tipo === 'entrada' ? campoTrabalhoEntrada(l) : ''}
      ${tipo === 'saida' && !compra && !(l && /^LDEV-/.test(l.id)) ? campo('Alguém te devolveu uma parte?', `<input class="txt num" id="fDv" inputmode="decimal" placeholder="Quanto devolveu (opcional)" aria-label="Quanto devolveram">`) + '<p class="dica-g">Ex.: pagou R$ 130 no restaurante e a outra pessoa te mandou R$ 54. Só R$ 76 contam como seu gasto; o resto fica como reembolsado.</p>' : ''}
      <div class="checkline"><input type="checkbox" id="fPrev" ${l && l.status === 'Previsto' ? 'checked' : ''}><label for="fPrev">${tipo === 'entrada' ? 'Ainda não recebi (previsto)' : 'Ainda não paguei (previsto)'}</label></div>
      ${campo('Anotação', `<input class="txt" id="fO" value="${u.esc(l ? obsLivre(l.obs) : '')}" placeholder="opcional">`)}
      ${l && /conferir/i.test(l.obs) ? `<div class="checkline"><input type="checkbox" id="fOk" checked><label for="fOk">Já conferi (sai do Revisar)</label></div>` : ''}
      ${ed && tipo === 'entrada' && l.status !== 'Previsto' && !semDias() ? (() => { const n = c.diasDoPagamento(l.id).length; return `<button type="button" class="btn2" data-a="ligarPag" data-id="${u.esc(l.id)}" style="width:100%">${u.svg('calendar-days')}${n ? `Pagou ${n} ${n > 1 ? 'dias trabalhados' : 'dia trabalhado'} · ver ou mudar` : 'De quais dias é esse pagamento?'}</button>`; })() : ''}
      ${compra ? `<p class="aviso">Esta é a parcela <b>${u.esc(l.parcela)}</b> de uma compra parcelada. Salvar muda só esta parcela.</p>` : ''}
      ${ed ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarL" data-id="${u.esc(l.id)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>${compra ? `<button type="button" class="btn2 perigo" data-a="apagarCompra" data-id="${u.esc(compra)}" style="width:100%;margin-top:10px">${u.svg('trash-2')}Excluir a compra inteira (todas as parcelas)</button>` : ''}` : '<button class="save" type="submit">Salvar</button>'}`,
      () => salvarLanc(tipo, l));
    ligarForm(tipo);
  }
  function ligarForm(tipo) {
    const fC = $('fC'), fS = $('fS'), fF = $('fF');
    let mexeuNaCategoria = false;
    /* trocou a categoria ou a subcategoria: necessidade/desejo segue o que a subcategoria costuma ser (menos se marcou "Reembolsado") */
    const grupoSugerido = () => { const g = c.grupoDe(fC.value, fS && fS.value); const r = $('fG3') && $('fG3').checked ? null : document.querySelector(`input[name=fG][value="${g === 'Necessidades' ? 'Necessidades' : 'Desejos'}"]`); if (r) r.checked = true; };
    if (fC) fC.addEventListener('change', () => { mexeuNaCategoria = true; fS.innerHTML = opts(c.subsDe(fC.value), ''); grupoSugerido(); });
    if (fS) fS.addEventListener('change', () => { mexeuNaCategoria = true; if (fC) grupoSugerido(); });
    /* novo lançamento: escreveu "gasolina"? o app já põe a categoria que você costuma usar */
    const fD = $('fD'), novo = !!$('fF') || tipo === 'entrada';
    if (fD && fC && novo) fD.addEventListener('input', () => {
      if (mexeuNaCategoria) return;
      const s = c.sugerir(fD.value);
      if (!s || ![...fC.options].some(o => o.value === s.cat)) return;
      fC.value = s.cat; fS.innerHTML = opts(c.subsDe(s.cat), s.sub);
      const r = document.querySelector(`input[name=fG][value="${s.grupo}"]`); if (r) r.checked = true;
      let av = $('avisoSug'); if (!av) { fC.closest('.grid2').insertAdjacentHTML('afterend', '<p class="aviso" id="avisoSug"></p>'); av = $('avisoSug'); }
      av.innerHTML = `${u.svg('sparkles')} Categoria pelo seu histórico (${s.n} de ${s.total} vezes). Pode trocar se quiser.`;
    });
    const atualizaCartao = () => {
      if (!fF) return;
      const cart = fF.value === 'cartão', fB = $('fB');
      const atual = fB.value;
      fB.innerHTML = opts(cart ? c.cartoes().map(k => k['CARTÃO']) : c.BANCOS, cart ? (c.cartao(atual) ? atual : (c.cartoes()[0] || {})['CARTÃO']) : 'Nubank');
      $('boxParc').hidden = !cart;
      avisoFatura();
    };
    const avisoFatura = () => {
      const av = $('avisoCartao'); if (!av) return;
      if (!fF || fF.value !== 'cartão') { av.hidden = true; return; }
      const nome = val('fB'), d = val('fDt') || u.hoje(), n = +val('fP') || 1, fm = c.faturaDe(d, nome), v = u.num(val('fV'));
      av.hidden = false;
      av.innerHTML = `Não pesa no mês da compra: ${n > 1 ? `as ${n} parcelas${v ? ` de ${u.brl(v / n)}` : ''} entram` : 'entra'} na fatura de <b>${u.nomeMes(fm).toLowerCase()}</b>${n > 1 ? ` até <b>${u.nomeMes(u.addMes(fm, n - 1)).toLowerCase()}</b>` : ''} do ${u.esc(nome)}.`;
    };
    if (fF) { fF.addEventListener('change', atualizaCartao); ['fB', 'fDt', 'fP', 'fV'].forEach(id => { const e = $(id); if (e) e.addEventListener('input', avisoFatura); if (e) e.addEventListener('change', avisoFatura); }); }
  }
  /* cria as linhas de uma compra no cartão (uma por fatura) e o registro da aba PARCELADOS */
  function opsCompraCartao(o) {
    const n = Math.max(1, o.parcelas || 1), fm = c.faturaDe(o.data, o.cartao), dia = +o.data.slice(8, 10), pid = db.novoId('PARCELADOS');
    const parcela = u.r2(o.valor / n), ops = [], m0 = u.mes(u.hoje());
    for (let k = 1; k <= n; k++) {
      const mm = u.addMes(fm, k - 1), v = k === n ? u.r2(o.valor - parcela * (n - 1)) : parcela;
      ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { 'DATA': u.dataNoMes(mm, dia), 'BANCO': o.cartao, 'DESCRIÇÃO': o.desc, 'GRUPO': o.grupo, 'TIPO': 'cartão', 'VALOR': -v, 'CATEGORIA': o.cat, 'SUB-CATEGORIA': o.sub, 'STATUS': mm <= m0 ? 'Pago' : 'Previsto', 'PARCELA': n > 1 ? `${k}/${n}` : '', 'OBS': `Compra ${pid} · feita em ${u.ddmmaa(o.data)}${o.obs ? ' · ' + o.obs : ''}` } });
    }
    ops.unshift({ op: 'salvar', aba: 'PARCELADOS', registro: { ID: pid, 'DATA DA COMPRA': o.data, 'DESCRIÇÃO': o.desc, 'CARTÃO': o.cartao, 'VALOR TOTAL': u.r2(o.valor), 'PARCELAS': n, 'VALOR DA PARCELA': parcela, '1ª PARCELA': `${u.cap(u.CURTO[+fm.slice(5) - 1])}/${fm.slice(2, 4)}`, 'CATEGORIA': o.cat, 'SUB-CATEGORIA': o.sub } });
    return { ops, pid };
  }
  function salvarLanc(tipo, l) {
    const v = u.num(val('fV'));
    if (!(v > 0)) { toast('Digite um valor, por exemplo 25,90'); return false; }
    if ((tipo === 'saida' || tipo === 'entrada') && !(l && l.grupo === 'Transferência') && !val('fC') && !(tipo === 'saida' && val('fJ')) && !(tipo === 'entrada' && val('fJR'))) { toast('Escolha a categoria ou o trabalho'); return false; }
    const desc = val('fD').trim() || ({ saida: 'Gasto', entrada: 'Recebimento', guardar: 'Guardado' }[tipo]);
    const data = val('fDt') || u.hoje(), prev = $('fPrev').checked, obs = val('fO').trim();
    const transf = tipo === 'transf' && l; /* pagamento de fatura e outras transferências: só muda valor, data, banco e anotação */
    let grupo = transf ? l.grupo : tipo === 'entrada' ? (c.grupoDe(val('fC')) === 'Reembolso' ? 'Reembolso' : 'Renda') : tipo === 'guardar' ? 'Guardado' : (document.querySelector('input[name=fG]:checked') || {}).value || 'Desejos';
    let cat = transf ? l.cat : tipo === 'guardar' ? 'Guardado' : val('fC'), sub = transf ? l.sub : tipo === 'guardar' ? (val('fX') ? 'Caixinha' : 'Reserva') : val('fS');
    const status = prev ? 'Previsto' : 'Pago';
    /* as marcas do app ficam (Compra P…, "Open Finance · OF …" do robô dos bancos: sem ela o robô traria o lançamento de novo); "conferir" sai quando você confere */
    const of = l && (l.obs.match(/\bOF [0-9a-f-]{20,}/i) || [])[0], ainda = l && /conferir/i.test(l.obs) && !($('fOk') && $('fOk').checked);
    let obsFinal = transf ? (ainda ? l.obs : l.obs.replace(/\s*·?\s*conferir\b/ig, '').replace(/^\s*·\s*/, '')) : [tipo === 'guardar' && val('fX') ? `Para ${val('fX')}` : '', tipo === 'guardar' && $('fPt') && val('fPt') ? `Pote ${val('fPt')}` : '', l && (l.obs.match(/Compra P[\w-]+/) || [])[0], of ? 'Open Finance · ' + of : '', l && c.hora(l) ? 'às ' + c.hora(l) : '', obs, ainda ? 'conferir' : ''].filter(Boolean).join(' · ');
    /* recebimento de um trabalho: marca "Trabalho J…", categoria Darzan Produções, sai do Revisar e abate o "a receber" (sem contar 2 vezes) */
    const jR = tipo === 'entrada' && $('fJR') ? val('fJR') : null;
    if (jR) { const jj = db.achar('TRABALHOS', jR), ja = l && (l.obs.match(/Trabalho (J[\w-]*)/) || [])[1];
      obsFinal = [obsFinal.replace(/\s*·?\s*conferir\b/ig, '').replace(/^\s*·\s*/, '').trim(), `Trabalho ${jR}`].filter(Boolean).join(' · ');
      if (c.grupoDe(cat) !== 'Reembolso') { cat = 'Darzan Produções'; sub = sub && c.subsDe('Darzan Produções').includes(sub) ? sub : (SUBJ[jj && jj['TIPO DE EVENTO']] || 'Evento'); grupo = 'Renda'; }
      if (jj && ja !== jR && !prev) { const ab = abaterPrevistas(jj, v, l && l.id); if (ab.length) db.lote(ab); } }
    else if (jR === '' && tipo === 'entrada') obsFinal = obsFinal.replace(/\s*·?\s*Trabalho J[\w-]*(?: · venc\. [\d-]+)?(?: · Recebido pelo app)?/g, '').replace(/^\s*·\s*/, '');
    /* gasto de um trabalho: marca "Trabalho J… · Custo <tipo>", categoria Trabalho, sai do Revisar e toma o lugar do gasto previsto igual */
    const jC = tipo === 'saida' && $('fJ') ? val('fJ') : null;
    if (jC !== null) {
      obsFinal = obsFinal.replace(/\s*·?\s*Trabalho J[\w-]* · Custo [^·]+/g, '').replace(/^\s*·\s*/, '');
      if (jC) { const tp = val('fJT'); cat = 'Trabalho'; sub = (c.TIPOS_CUSTO.find(t => t[0] === tp) || c.TIPOS_CUSTO[0])[1]; grupo = 'Necessidades';
        obsFinal = [obsFinal.replace(/\s*·?\s*conferir\b/ig, '').replace(/^\s*·\s*/, ''), `Trabalho ${jC} · Custo ${tp}`].filter(Boolean).join(' · ');
        const plano = c.lancs().find(x => x.status === 'Previsto' && (!l || x.id !== l.id) && x.obs.includes(`Trabalho ${jC} · Custo`) && Math.abs(-x.valor - v) < 0.011);
        if (plano) db.lote([{ op: 'apagar', aba: 'EXTRATO', id: plano.id }]); }
    }
    /* alguém devolveu uma parte: o lançamento fica só com a sua parte e a parte devolvida vira uma linha "reembolsada" (o total do banco não muda) */
    const dv = tipo === 'saida' && $('fDv') ? u.r2(u.num(val('fDv')) || 0) : 0;
    if (dv && !(dv < v)) { toast('A parte devolvida tem que ser menor que o valor da compra'); return false; }
    const devolvida = (id, banco, forma) => dv ? db.salvar('EXTRATO', { ID: 'LDEV-' + id.replace(/^L/, ''), 'DATA': data, 'BANCO': banco, 'DESCRIÇÃO': `${desc} (parte que te devolveram)`, 'GRUPO': 'Reembolso', 'TIPO': forma, 'VALOR': -dv, 'CATEGORIA': cat, 'SUB-CATEGORIA': sub, 'STATUS': status, 'PARCELA': '', 'OBS': `Parte devolvida de ${id}` }) : null;
    if (l) {
      if (dv) { devolvida(l.id, val('fB') || l.banco, l.tipo); toast(`Seu gasto: ${u.brl(u.r2(v - dv))} · ${u.brl(dv)} reembolsado`); }
      const vv = dv ? u.r2(v - dv) : v;
      db.salvar('EXTRATO', { ID: l.id, 'DATA': data, 'BANCO': val('fB') || l.banco, 'DESCRIÇÃO': desc, 'GRUPO': grupo, 'VALOR': (transf || tipo === 'saida') && l.valor > 0 ? vv : tipo === 'entrada' ? vv : -vv, 'CATEGORIA': cat, 'SUB-CATEGORIA': sub, 'STATUS': status, 'OBS': obsFinal });
      /* parcelas da mesma compra andam juntas: conferiu ou mudou a categoria de uma, vale para todas */
      const irmas = /^[cp]:/.test(grupoConf(l)) ? c.lancs().filter(x => x.id !== l.id && grupoConf(x) === grupoConf(l)) : [];
      if (irmas.length && !transf) mudarVarios(irmas.map(x => x.id), { cat: cat !== l.cat || sub !== l.sub ? cat : '', sub, grupo, conferido: /conferir/i.test(l.obs) && !ainda });
      fechar(); render(false);
      /* mudou a categoria: oferece mudar também os outros com a mesma descrição */
      const k = c.chave(desc), outros = !transf && (cat !== l.cat || sub !== l.sub) && k ? c.lancs().filter(x => x.id !== l.id && c.chave(x.desc) === k && (x.cat !== cat || x.sub !== sub) && x.grupo === l.grupo) : [];
      if (outros.length) toast(`Mudar também os outros ${outros.length} “${u.cap(k)}”?`, () => { const volta = mudarVarios(outros.map(x => x.id), { cat, sub, grupo }); render(false); toast(`${outros.length} mudado${outros.length > 1 ? 's' : ''} para ${sub || cat}`, volta); }, 'Mudar todos');
      else if (!dv) toast('Lançamento atualizado');
      return;
    }
    if (tipo === 'saida' && val('fF') === 'cartão') {
      const { ops } = opsCompraCartao({ data, cartao: val('fB'), valor: v, parcelas: +val('fP') || 1, desc, grupo, cat, sub, obs });
      db.lote(ops); fechar(); render(false);
      toast(`Compra lançada na fatura de ${u.nomeMes(u.mes(ops[1].registro['DATA'])).toLowerCase()}`);
      return;
    }
    if (dv) { const id = db.novoId('EXTRATO'); devolvida(id, val('fB'), 'conta'); db.salvar('EXTRATO', { ID: id, 'DATA': data, 'BANCO': val('fB'), 'DESCRIÇÃO': desc, 'GRUPO': grupo, 'TIPO': 'conta', 'VALOR': -u.r2(v - dv), 'CATEGORIA': cat, 'SUB-CATEGORIA': sub, 'STATUS': status, 'PARCELA': '', 'OBS': obsFinal }); fechar(); render(false); toast(`Seu gasto: ${u.brl(u.r2(v - dv))} · ${u.brl(dv)} reembolsado`); return; }
    /* esse dinheiro já veio do banco e está sem categoria: completa o lançamento do banco em vez de criar outro (nunca duas vezes) */
    const ja = !prev && (tipo === 'entrada' || tipo === 'saida') ? c.bancoSolto(tipo === 'entrada' ? v : -v, data, val('fB')) : null;
    if (ja) { const of = (ja.obs.match(/Open Finance · OF [0-9a-f-]{20,}|OF [0-9a-f-]{20,}/i) || [])[0], hora = (ja.obs.match(/às \d\d:\d\d/) || [])[0];
      db.salvar('EXTRATO', { ID: ja.id, 'DESCRIÇÃO': desc, 'GRUPO': grupo, 'CATEGORIA': cat, 'SUB-CATEGORIA': sub, 'OBS': [obsFinal.replace(/\s*·?\s*conferir\b/ig, '').replace(/^\s*·\s*/, ''), of, hora].filter(Boolean).join(' · ') });
      fechar(); render(false); toast(`Esse valor já veio do ${ja.banco} em ${u.dm(ja.data)}: completei ele (não duplicou)`); return; }
    db.salvar('EXTRATO', { 'DATA': data, 'BANCO': val('fB'), 'DESCRIÇÃO': desc, 'GRUPO': grupo, 'TIPO': 'conta', 'VALOR': tipo === 'entrada' ? v : -v, 'CATEGORIA': cat, 'SUB-CATEGORIA': sub, 'STATUS': status, 'PARCELA': '', 'OBS': obsFinal });
    fechar(); render(false);
    if (u.mes(data) !== ui.mes) toast(`Lançado em ${u.nomeMes(u.mes(data)).toLowerCase()}`); else toast('Lançamento salvo');
    if (tipo === 'guardar') confete(innerWidth / 2, 160);
  }
  function apagarLanc(id, botao) {
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + 'Toque de novo para excluir'; return; }
    const r = db.achar('EXTRATO', id), copia = Object.assign({}, r);
    if (/^L(FX|JP)-/.test(id)) db.salvar('EXTRATO', { ID: id, 'STATUS': 'Cancelado' }); /* gerado pelo app: fica guardado como cancelado para não voltar sozinho */
    else db.apagar('EXTRATO', id); /* o que veio do banco também fica como cancelado (db.doBanco) */
    fechar(); render(false);
    toast('Lançamento excluído', () => { db.salvar('EXTRATO', copia); render(false); });
  }
  function apagarCompra(pid, botao) {
    const linhas = c.linhasDaCompra(pid);
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + `Toque de novo: apaga ${linhas.length} parcelas`; return; }
    const ops = linhas.map(l => ({ op: 'apagar', aba: 'EXTRATO', id: l.id }));
    if (db.achar('PARCELADOS', pid)) ops.push({ op: 'apagar', aba: 'PARCELADOS', id: pid });
    db.lote(ops); fechar(); render(false); toast(`Compra excluída (${linhas.length} parcelas)`);
  }

  /* ---------- transferência entre as suas contas: não é entrada nem saída, só muda de banco ---------- */
  function formTransferir(par) {
    const ed = !!par, sai = par && par.sai, entra = par && par.entra, bancos = c.BANCOS.filter(b => b !== 'Não informado');
    const nota = sai ? sai.obs.replace(/^Transferência T[\w-]+\s*·?\s*/, '') : '';
    abrir(`<h3 style="margin:0 0 12px">${ed ? 'Editar transferência' : 'Transferi'}</h3>
      ${ed ? '' : `<div class="seg" style="margin:0 0 16px;display:grid;grid-template-columns:repeat(4,1fr);width:100%">${[['saida', 'Gastei'], ['entrada', 'Recebi'], ['guardar', 'Guardei'], ['transferir', 'Transferi']].map(([k, n]) => `<button type="button" data-a="trocaTipo" data-v="${u.esc(k)}" aria-pressed="${k === 'transferir'}">${n}</button>`).join('')}</div>`}
      <label class="amount" for="fV"><span>R$</span><input id="fV" class="num" inputmode="decimal" placeholder="0,00" value="${u.esc(sai ? String(Math.abs(sai.valor).toFixed(2)).replace('.', ',') : '')}" aria-label="Valor" required></label>
      <div class="grid2">${campo('Saiu do', `<select class="txt" id="tDe">${opts(bancos, sai ? sai.banco : 'Nubank')}</select>`)}${campo('Foi para o', `<select class="txt" id="tPara">${opts(bancos, entra ? entra.banco : 'PicPay')}</select>`)}</div>
      ${campo('Data', `<input class="txt" id="fDt" type="date" value="${u.esc(sai ? sai.data : u.hoje())}">`)}
      ${campo('Anotação', `<input class="txt" id="fO" value="${u.esc(nota)}" placeholder="opcional">`)}
      <p class="aviso">Dinheiro passando de uma conta sua para outra: <b>não conta como entrada nem como saída</b>. Só muda o saldo de cada banco.</p>
      ${ed ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarTransf" data-id="${u.esc(sai.id)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Salvar</button>'}`,
      () => {
        const v = u.num(val('fV')), de = val('tDe'), para = val('tPara'), data = val('fDt') || u.hoje(), obs = val('fO').trim();
        if (!(v > 0)) { toast('Digite um valor, por exemplo 200'); return false; }
        if (de === para) { toast('Escolha bancos diferentes'); return false; }
        const tid = ed ? (sai.obs.match(/Transferência (T[\w-]+)/) || [])[1] : 'T' + Date.now().toString(36).toUpperCase();
        const base = { 'DATA': data, 'GRUPO': 'Transferência', 'TIPO': 'conta', 'CATEGORIA': 'Transferência', 'SUB-CATEGORIA': 'Entre minhas contas', 'STATUS': 'Pago', 'PARCELA': '', 'OBS': [`Transferência ${tid}`, obs].filter(Boolean).join(' · ') };
        db.lote([
          { op: 'salvar', aba: 'EXTRATO', registro: Object.assign({ ID: ed ? sai.id : db.novoId('EXTRATO'), 'BANCO': de, 'DESCRIÇÃO': `Transferência para ${para}`, 'VALOR': -u.r2(v) }, base) },
          { op: 'salvar', aba: 'EXTRATO', registro: Object.assign({ ID: ed ? entra.id : db.novoId('EXTRATO') + 'E', 'BANCO': para, 'DESCRIÇÃO': `Transferência do ${de}`, 'VALOR': u.r2(v) }, base) },
        ]);
        fechar(); render(false); toast(ed ? 'Transferência atualizada' : `Transferido ${u.brl(v)}: ${de} → ${para}`);
      });
  }
  function apagarTransf(id, botao) {
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + 'Toque de novo para excluir'; return; }
    const par = c.parTransf(c.l(db.achar('EXTRATO', id))), copias = [par.sai, par.entra].map(l => Object.assign({}, l.r));
    db.lote(copias.map(r => ({ op: 'apagar', aba: 'EXTRATO', id: r.ID }))); fechar(); render(false);
    toast('Transferência excluída', () => { db.lote(copias.map(r => ({ op: 'salvar', aba: 'EXTRATO', registro: r }))); render(false); });
  }

  /* ---------- trazer correções de um arquivo (o Claude manda): junta com o que já tem ---------- */
  function trazerCorrecoes(dados) {
    const ops = []; let novos = 0, mudados = 0, ignorados = 0;
    Object.entries(dados.abas || {}).forEach(([aba, regs]) => {
      /* só as abas dos seus dados: avisos, aparelhos (quem recebe as notificações) e anexos nunca vêm de arquivo */
      if (!window.TABELAS[aba] || window.TABELAS[aba].opcional || !Array.isArray(regs)) return;
      const cols = new Set(['ID', '_apagar'].concat(window.TABELAS[aba].colunas.map(x => x[0])));
      regs.forEach(r => {
        if (!r || !db.idOk(r.ID) || Object.keys(r).some(k => !cols.has(k))) { ignorados++; return; }
        const x = db.achar(aba, r.ID);
        if (r._apagar) { if (x) { ops.push({ op: 'apagar', aba, id: r.ID }); mudados++; } return; }
        if (x && Object.keys(r).every(k => k === 'ID' || String(x[k]) === String(r[k]))) return; /* já está igual */
        x ? mudados++ : novos++;
        ops.push({ op: 'salvar', aba, registro: r });
      });
    });
    return { ops, novos, mudados, ignorados };
  }
  A.trazerCorrecoesTeste = trazerCorrecoes; /* para o teste de segurança (etapa 20) */
  function formCorrecoes() {
    abrir(`<h3 style="margin:0 0 4px">Trazer correções</h3><p class="c-muted" style="margin:0 0 14px;font-size:.88rem">Escolha o arquivo que o Claude te mandou. Antes de mudar qualquer coisa, o app mostra o que vai fazer.</p>
      <label class="btn2 pri" style="cursor:pointer;justify-content:center">${u.svg('file-text')}Escolher o arquivo<input type="file" id="corArq" accept=".json,application/json" hidden></label>
      <div id="corRes" style="margin-top:14px"></div>`, null);
    $('corArq').addEventListener('change', async ev => {
      const arq = ev.target.files[0], res = $('corRes'); if (!arq) return;
      try {
        const dados = JSON.parse(await arq.text());
        const r = trazerCorrecoes(dados);
        if (!r.ops.length) { res.innerHTML = `<p class="aviso">Nada para mudar: o app já está igual ao arquivo.</p>`; return; }
        res.innerHTML = `${dados.descricao ? `<p class="aviso">${u.esc(dados.descricao)}</p>` : ''}<p style="margin:12px 0">Vai <b>adicionar ${r.novos}</b> e <b>corrigir ${r.mudados}</b> lançamento(s).</p>${r.ignorados ? `<p class="aviso">${r.ignorados} linha(s) com algo estranho foram deixadas de fora, por segurança.</p>` : ""}<button type="button" class="save" id="corOk">Fazer as correções</button>`;
        $('corOk').addEventListener('click', () => { db.lote(r.ops); fechar(); render(false); toast(`Pronto: ${r.novos} adicionado(s) e ${r.mudados} corrigido(s)`); });
      } catch (e) { res.innerHTML = `<p class="aviso" style="color:var(--out)">Não consegui ler esse arquivo: ${u.esc(e.message)}</p>`; }
    });
  }
  A.trazerCorrecoes = trazerCorrecoes;

  /* ---------- equipamento ---------- */
  let fotoNova = null;
  const pecaLinha = (p = { nome: '', vale: '' }) => `<div class="peca"><input class="txt pn" maxlength="40" placeholder="Peça (ex.: Lente 23mm)" value="${u.esc(p.nome)}"><input class="txt num pv" inputmode="decimal" placeholder="vale hoje" value="${u.esc(p.vale === '' ? '' : String((+p.vale).toFixed(2)).replace('.', ','))}"><button type="button" class="pdel" aria-label="Tirar esta peça">${u.svg('x')}</button></div>`;
  function formEquip(e, pre) {
    const ed = !!e, f = e ? c.fotoEquip(e) : null, pid = e && c.compraDo(e), lid = e && c.lancDo(e);
    const vinc = pid ? c.linhasDaCompra(pid) : lid ? c.lancs().filter(l => l.id === lid) : [];
    fotoNova = null;
    const notas = e ? String(e['OBS'] || '').replace(/(Compra P[\w-]+|Lançamento L[\w-]+|Vale hoje \d+(?:\.\d+)?(?: em \d{4}-\d{2}-\d{2})?|Novo hoje \d+(?:\.\d+)?(?: em \d{4}-\d{2}-\d{2})?|PC: [\w-]+|Specs: [^·]*|Peças: [^·]*)\s*·?\s*/g, '').trim() : '';
    const vh = e ? c.valeHoje(e) : null, tipo0 = e ? e['TIPO'] : pre && pre.slot ? c.PC_TIPO : 'Câmera', nh0 = e && c.novoHoje(e);
    abrir(`<h3 style="margin:0 0 12px">${ed ? 'Editar equipamento' : 'Novo equipamento'}</h3>
      ${e ? (() => { const x = c.valeHoje(e); return `<div class="eqres"><div class="eqv"><span><small>Paguei</small><b class="num">${u.brl(x.pago)}</b></span><span><small>${x.vendido ? 'Vendido' : x.estimado ? 'Vale hoje*' : 'Vale hoje'}</small><b class="num ${x.vendido ? 'c-muted' : 'c-in'}">${x.vendido ? '—' : u.brl(x.v)}</b></span></div>${x.pecas ? `<div class="eqp">${x.pecas.map(p => `<span><i>${u.esc(p.nome)}</i><small class="num">paguei ${u.k0(p.pago)} · vale ${u.k0(p.vale)}</small></span>`).join('')}</div>` : ''}${!x.vendido && x.pago ? `<div class="eqd"><i style="width:${Math.min(x.v / x.pago, 1) * 100}%"></i></div><p class="m">${x.v >= x.pago ? `valorizou ${u.pct(x.v / x.pago - 1)} (+${u.brl(x.v - x.pago)})` : `perdeu ${u.pct(1 - x.v / x.pago)} (${u.brl(x.pago - x.v)})`}${x.estimado ? ' · *estimado' : ''}</p>` : ''}${e['COMO PAGOU'] ? `<p class="m">${u.esc(e['COMO PAGOU'])}</p>` : ''}</div>`; })() : ''}
      <div class="fotoedit2">
        <div class="fcrop" id="fCrop"${f ? '' : ' hidden'}><img id="fCropImg" alt="" draggable="false"><span class="fdica">Arraste para posicionar · assim aparece no cartão</span></div>
        <div class="fvazio" id="fVazio"${f ? ' hidden' : ''}>${u.svg('camera')}<span>Sem foto</span></div>
        <div class="fctl" id="fCtl"${f ? '' : ' hidden'}><label class="fzoom">${u.svg('search')}<input type="range" id="fZoom" min="1" max="4" step="0.01" value="1" aria-label="Aproximar a foto"></label><div class="fmodos" role="group" aria-label="Como a foto ocupa o cartão"><button type="button" data-fm="contain">Inteira</button><button type="button" data-fm="cover">Preencher</button></div></div>
        <div class="fbts"><label class="btn2">${u.svg('camera')}<span id="fFotoT">${f ? 'Trocar foto' : 'Pôr foto'}</span><input type="file" accept="image/*" id="fFoto"></label><button type="button" class="btn2 fperigo" id="fTirar"${f ? '' : ' hidden'}>${u.svg('trash-2')}Tirar foto</button></div>
      </div>
      ${campo('Nome', `<input class="txt" id="eN" required value="${u.esc(e ? e['NOME'] : '')}" placeholder="Ex.: Rode Wireless GO II">`)}
      <div class="grid2">${campo('Tipo', `<select class="txt" id="eT">${opts(TIPOS_EQ, tipo0)}</select>`)}${campo('Quanto paguei', `<input class="txt num" id="eV" inputmode="decimal" value="${u.esc(e ? String(c.num(e['VALOR']).toFixed(2)).replace('.', ',') : '')}" placeholder="R$ 0,00" required>`)}</div>
      <div class="grid2" id="ePcBox"${tipo0 === c.PC_TIPO ? '' : ' hidden'}>${campo('Que peça do PC', `<select class="txt" id="ePc">${opts(c.PC_SLOTS.map(x => [x[0], x[1]]), e ? c.pcSlot(e) : pre && pre.slot || 'cpu')}</select>`)}${campo('Quanto custa novo hoje', `<input class="txt num" id="eNh" inputmode="decimal" value="${u.esc(nh0 ? String(nh0.v.toFixed(2)).replace('.', ',') : '')}" placeholder="R$ 0,00">`)}</div>
      ${campo('Quanto vale hoje', `<input class="txt num" id="eVh" inputmode="decimal" value="${u.esc(vh && !vh.estimado && !vh.vendido ? String(vh.v.toFixed(2)).replace('.', ',') : '')}" placeholder="${vh && vh.estimado ? `estimado: ${u.esc(u.brl(vh.v))}` : 'quanto conseguiria vender (opcional)'}">`)}
      <p class="c-muted" style="font-size:.78rem;margin:-4px 2px 10px">Se deixar em branco, o app estima: perde uns 20% por ano desde a compra.</p>
      <div class="pecasbox"><div class="lbl2">Comprou junto? Separe em peças</div><div id="ePecas">${(e ? c.pecas(e) : []).map(pecaLinha).join('')}</div>
        <button type="button" class="btn2" id="eAddPeca">${u.svg('plus')}Pôr uma peça</button><p class="c-muted" id="ePecasT" style="font-size:.78rem;margin:8px 2px 0">Ex.: câmera + lente na mesma compra. Diga quanto cada uma vale hoje: o app divide o que você pagou na mesma proporção e soma o valor de mercado.</p></div>
      <div class="grid2">${campo('Data da compra', `<input class="txt" id="eD" type="date" value="${u.esc(e ? String(e['DATA DA COMPRA'] || '') : u.hoje())}">`)}${campo('Estado', `<select class="txt" id="eE">${opts(['Novo', 'Semi-novo', 'Usado', 'Na manutenção', 'Vendido'], e ? e['ESTADO'] : 'Novo')}</select>`)}</div>
      ${ed ? '' : campo('Como entrou', `<div class="rchips">${[['catalogo', 'Já tinha'], ['vista', 'Paguei à vista'], ['cartao', 'No cartão']].map(([k, n], i) => `<input type="radio" name="eF" id="eF${i}" value="${u.esc(k)}" ${i === 0 ? 'checked' : ''}><label for="eF${i}">${n}</label>`).join('')}</div>
        <div class="grid2" id="eLinha" hidden><div>${campo('Banco / cartão', `<select class="txt" id="eB"></select>`)}</div><div id="eParcBox">${campo('Parcelas', `<select class="txt" id="eP">${opts(Array.from({ length: 24 }, (_, i) => [i + 1, i ? i + 1 + 'x' : 'À vista']), 1)}</select>`)}</div></div><p class="aviso" id="eAviso">“Já tinha” só cataloga: não mexe no dinheiro de nenhum mês.</p>`)}
      ${campo('Nº de série', `<input class="txt" id="eS" value="${u.esc(e ? e['Nº DE SÉRIE'] || '' : '')}" placeholder="opcional">`)}
      ${campo('Anotações', `<input class="txt" id="eO" value="${u.esc(notas)}" placeholder="opcional">`)}
      ${ed && vinc.length ? `<p class="aviso">Ligado a ${pid ? `uma compra no cartão: <b>${vinc.length} parcelas</b> (${u.brl(-u.sum(vinc))})` : `um lançamento de <b>${u.brl(-u.sum(vinc))}</b> em ${u.nomeMes(u.mes(vinc[0].data)).toLowerCase()}`}. Se mudar o valor, as parcelas acompanham.</p>` : ''}
      ${ed ? `<div class="checkline" id="eApagarJunto" ${vinc.length ? '' : 'hidden'}><input type="checkbox" id="eJunto" checked><label for="eJunto">Ao excluir, apagar também ${pid ? `as ${vinc.length} parcelas no cartão` : 'o lançamento ligado'} (${u.brl(-u.sum(vinc))})</label></div>
        <div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarE" data-id="${u.esc(e.ID)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Cadastrar</button>'}`,
      () => salvarEquip(e), true);
    const contaPecas = () => { const ps = [...document.querySelectorAll('#ePecas .peca')].map(r => ({ nome: r.querySelector('.pn').value.trim(), vale: u.num(r.querySelector('.pv').value) })).filter(p => p.nome || p.vale), pago = u.num(val('eV')), tv = u.sum(ps, p => p.vale);
      $('eVh').disabled = ps.length > 0; if (ps.length) $('eVh').value = tv ? String(u.r2(tv).toFixed(2)).replace('.', ',') : '';
      $('ePecasT').innerHTML = ps.length ? `Você pagou ${u.brl(pago)} no conjunto. ${ps.map(p => `<b>${u.esc(p.nome || 'peça')}</b>: paguei ≈ ${u.brl(tv ? pago * p.vale / tv : pago / ps.length)} · vale ${u.brl(p.vale)}`).join(' · ')}. Vale hoje (soma): <b>${u.brl(tv)}</b>.` : 'Ex.: câmera + lente na mesma compra. Diga quanto cada uma vale hoje: o app divide o que você pagou na mesma proporção e soma o valor de mercado.'; };
    $('eAddPeca').addEventListener('click', () => { $('ePecas').insertAdjacentHTML('beforeend', pecaLinha()); contaPecas(); $('ePecas').lastElementChild.querySelector('.pn').focus(); });
    $('ePecas').addEventListener('click', ev => { const b = ev.target.closest('.pdel'); if (b) { b.closest('.peca').remove(); contaPecas(); } });
    $('ePecas').addEventListener('input', contaPecas); $('eV').addEventListener('input', contaPecas); if (e && c.pecas(e).length) contaPecas();
    const ed2 = editorFoto(f);
    $('fFoto').addEventListener('change', ev => { const arq = ev.target.files[0]; if (arq) reduzirFoto(arq, 1400, 2500000).then(url => ed2.carregar(url, true)).catch(() => toast('Não consegui ler essa foto')); ev.target.value = ''; });
    $('fTirar').addEventListener('click', () => ed2.tirar());
    $('eT').addEventListener('change', () => { $('ePcBox').hidden = val('eT') !== c.PC_TIPO; });
    document.querySelectorAll('input[name=eF]').forEach(r => r.addEventListener('change', () => {
      const k = document.querySelector('input[name=eF]:checked').value;
      $('eLinha').hidden = k === 'catalogo';
      $('eParcBox').hidden = k !== 'cartao';
      $('eB').innerHTML = opts(k === 'cartao' ? c.cartoes().map(x => x['CARTÃO']) : c.BANCOS, k === 'cartao' ? '' : 'Nubank');
      $('eAviso').innerHTML = k === 'catalogo' ? '“Já tinha” só cataloga: não mexe no dinheiro de nenhum mês.' : k === 'vista' ? 'Sai do banco na data da compra.' : 'Não pesa no mês da compra: as parcelas entram nas próximas faturas do cartão.';
    }));
  }
  /* editor da foto do equipamento: a moldura tem a mesma proporção do cartão (4:3); arrastar posiciona, a barra aproxima,
     "Inteira" mostra a foto toda e "Preencher" ocupa o cartão. Ao salvar, a foto sai já enquadrada (480×360). */
  const FOTO_W = 480, FOTO_H = 360;
  function editorFoto(inicial) {
    const box = $('fCrop'), img = $('fCropImg'), zoom = $('fZoom');
    const st = { src: null, iw: 0, ih: 0, z: 1, x: 0, y: 0, modo: 'contain', mexeu: false };
    const medida = () => ({ W: box.clientWidth || 320, H: box.clientHeight || 240 });
    const escala = () => { const { W, H } = medida(), s0 = st.modo === 'cover' ? Math.max(W / st.iw, H / st.ih) : Math.min(W / st.iw, H / st.ih); return s0 * st.z; };
    function prender() { const { W, H } = medida(), k = escala(), dw = st.iw * k, dh = st.ih * k, mx = Math.max(0, (dw - W) / 2), my = Math.max(0, (dh - H) / 2); st.x = Math.max(-mx, Math.min(mx, st.x)); st.y = Math.max(-my, Math.min(my, st.y)); return { W, H, dw, dh }; }
    function desenhar() { if (!st.iw) return; const { dw, dh } = prender(); img.style.width = dw + 'px'; img.style.height = dh + 'px'; img.style.transform = `translate(calc(-50% + ${st.x}px), calc(-50% + ${st.y}px))`; document.querySelectorAll('[data-fm]').forEach(b => b.classList.toggle('on', b.dataset.fm === st.modo)); }
    const mostrar = tem => { box.hidden = !tem; $('fCtl').hidden = !tem; $('fTirar').hidden = !tem; $('fVazio').hidden = tem; $('fFotoT').textContent = tem ? 'Trocar foto' : 'Pôr foto'; };
    function carregar(src, nova) {
      const im = new Image();
      im.onload = () => { st.src = src; st.iw = im.naturalWidth; st.ih = im.naturalHeight; st.z = 1; st.x = 0; st.y = 0; st.modo = nova ? 'cover' : 'contain'; st.mexeu = !!nova; zoom.value = 1; img.src = src; mostrar(true); requestAnimationFrame(desenhar); if (nova) fotoNova = exportar(); };
      im.onerror = () => toast('Não consegui abrir essa foto');
      im.src = src;
    }
    function exportar() {
      const { W, dw, dh } = prender(), k = FOTO_W / W, cv = document.createElement('canvas'); cv.width = FOTO_W; cv.height = FOTO_H;
      const g = cv.getContext('2d'); g.fillStyle = getComputedStyle(box).backgroundColor || '#f3f5fa'; g.fillRect(0, 0, FOTO_W, FOTO_H);
      g.imageSmoothingQuality = 'high'; g.drawImage(img, (FOTO_W - dw * k) / 2 + st.x * k, (FOTO_H - dh * k) / 2 + st.y * k, dw * k, dh * k);
      let q = 0.86, url = cv.toDataURL('image/jpeg', q); while (url.length > 70000 && q > 0.45) { q -= 0.08; url = cv.toDataURL('image/jpeg', q); }
      return url;
    }
    const mexeu = () => { st.mexeu = true; desenhar(); fotoNova = exportar(); };
    let arr = null;
    box.addEventListener('pointerdown', ev => { if (!st.iw) return; arr = { px: ev.clientX, py: ev.clientY, x: st.x, y: st.y }; box.setPointerCapture(ev.pointerId); box.classList.add('arrastando'); });
    box.addEventListener('pointermove', ev => { if (!arr) return; st.x = arr.x + ev.clientX - arr.px; st.y = arr.y + ev.clientY - arr.py; desenhar(); });
    const soltar = () => { if (!arr) return; arr = null; box.classList.remove('arrastando'); mexeu(); };
    box.addEventListener('pointerup', soltar); box.addEventListener('pointercancel', soltar);
    box.addEventListener('wheel', ev => { if (!st.iw) return; ev.preventDefault(); st.z = Math.max(1, Math.min(4, st.z * (ev.deltaY < 0 ? 1.08 : 0.93))); zoom.value = st.z; mexeu(); }, { passive: false });
    zoom.addEventListener('input', () => { st.z = +zoom.value; desenhar(); }); zoom.addEventListener('change', mexeu);
    document.querySelectorAll('[data-fm]').forEach(b => b.addEventListener('click', () => { st.modo = b.dataset.fm; st.z = 1; zoom.value = 1; st.x = 0; st.y = 0; mexeu(); }));
    if (inicial) carregar(u.dadoSeguro(inicial), false);
    return { carregar, tirar() { st.iw = 0; img.removeAttribute('src'); fotoNova = ''; mostrar(false); } };
  }
  /* foto pequena (até 420px) para caber na célula da planilha */
  function reduzirFoto(arq, lado = 420, maximo = 45000) {
    return new Promise((ok, erro) => {
      const rd = new FileReader();
      rd.onerror = erro;
      rd.onload = () => { const img = new Image(); img.onerror = erro; img.onload = () => { const s = Math.min(1, lado / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height); let q = lado > 420 ? .82 : .72, url = cv.toDataURL('image/jpeg', q); while (url.length > maximo && q > .3) { q -= .1; url = cv.toDataURL('image/jpeg', q); } ok(url); }; img.src = rd.result; };
      rd.readAsDataURL(arq);
    });
  }
  /* ---------- um holerite detalhado (toque na lista do Meu trabalho) ---------- */
  const DICA_ITEM = [[/d\.?s\.?r.*extra/, 'descanso semanal sobre as horas extras'], [/d\.?s\.?r.*noturn/, 'descanso semanal sobre o adicional noturno'], [/arredondamento atual/, 'centavos arredondados neste mês'],
    [/arredondamento anterior/, 'centavos devolvidos do mês passado'], [/diferenca de salario/, 'reajuste pago de forma retroativa'], [/passe/, 'vale-transporte'], [/refei/, 'vale-refeição'], [/adicional noturno/, 'trabalho à noite'],
    [/inss/, 'previdência (aposentadoria)'], [/irrf|imposto de renda/, 'imposto de renda'], [/bonifica/, 'bônus do mês'], [/hora.*extra/, 'horas a mais']];
  /* o holerite vem sem acento e em maiúsculas: "Inss Sobre Salario" → "INSS sobre salário" */
  const ACENTOS = { salario: 'salário', refeicao: 'refeição', bonificacao: 'bonificação', diferenca: 'diferença', previdencia: 'previdência', comissao: 'comissão', gratificacao: 'gratificação', ferias: 'férias' };
  const nomeItem = d => u.cap(String(d).toLowerCase().replace(/\b[a-z]+\b/g, w => ACENTOS[w] || w).replace(/\b(inss|irrf|fgts|dsr|plr)\b/g, w => w.toUpperCase()).replace(/\bd\.s\.r\./g, 'DSR'));
  const dicaItem = d => (DICA_ITEM.find(([re]) => re.test(u.sem(d))) || [])[1] || '';
  const refItem = i => { const r = String(i.referencia || '').trim(), t = u.sem(i.descricao); if (!r || /^0+([.,]0+)?$/.test(r)) return '';
    const v = String(u.num(r)).replace('.', ','); return /^salario$/.test(t.trim()) ? `${v} dias` : /hora|noturn/.test(t) ? `${v} h` : /inss|irrf/.test(t) ? `${v}%` : r; };
  function fichaHolerite(m) {
    const ps = c.clt(), i = ps.findIndex(x => x.m === m); if (i < 0) return;
    const p = ps[i], ant = ps[i - 1], h = p.h;
    const lancs = c.lancs().filter(l => l.cat === 'Salário CLT' && l.status !== 'Cancelado' && u.mes(l.data) === m).sort((a, b) => b.valor - a.valor);
    const titulo = p.comp ? `Holerite de ${p.comp}` : `Salário pago em ${u.nomeMes(m).toLowerCase()}`;
    const linha = (t, v, extra = '', cls = '') => `<div class="hl"><span>${u.esc(t)}${extra ? `<small>${u.esc(extra)}</small>` : ''}</span><b class="num ${cls}">${v}</b></div>`;
    const dif = ant ? u.r2(p.liq - ant.liq) : null;
    const item = (x, campo) => linha(nomeItem(x.descricao), u.brl(x[campo]), [refItem(x), dicaItem(x.descricao)].filter(Boolean).join(' · '), campo === 'desconto' ? 'c-out' : '');
    const banco = (lancs[0] || {}).banco || (h && h.banco) || '';
    let corpo;
    if (h && h.itens.length) {
      const venc = h.itens.filter(x => x.vencimento), desc = h.itens.filter(x => x.desconto);
      const tv = h.totalVenc != null ? h.totalVenc : u.sum(venc, x => x.vencimento), td = h.totalDesc != null ? h.totalDesc : u.sum(desc, x => x.desconto);
      const he = h.itens.filter(x => c.parteHolerite(x.descricao) === 'HE' && !/d\.?s\.?r/.test(u.sem(x.descricao)) && u.num(x.referencia));
      const dias = (h.itens.find(x => /^salario$/.test(u.sem(x.descricao).trim())) || {}).referencia;
      corpo = `<div class="sec-h" style="margin-top:16px"><h2>Vencimentos (o que você ganhou)</h2></div><div class="panel hls" id="hVenc">${venc.map(x => item(x, 'vencimento')).join('')}${linha('Total de vencimentos', u.brl(tv), '', 'c-in')}</div>
        <div class="sec-h" style="margin-top:16px"><h2>Descontos</h2></div><div class="panel hls" id="hDesc">${desc.map(x => item(x, 'desconto')).join('') || linha('Nenhum desconto', u.brl(0))}${linha('Total de descontos', u.brl(td), '', 'c-out')}</div>
        <div class="panel hls" style="margin-top:12px">${linha('Líquido (vencimentos − descontos)', u.brl(p.liq), '', 'c-in')}</div>
        <div class="sec-h" style="margin-top:16px"><h2>Horas e dias</h2></div><div class="panel hls" id="hHoras">${[dias ? linha('Dias de salário', `${String(u.num(dias)).replace('.', ',')} dias`) : '',
          ...he.map(x => linha(nomeItem(x.descricao), `${String(u.num(x.referencia)).replace('.', ',')} h`, u.brl(x.vencimento))),
          he.length > 1 ? linha('Horas extras no mês', `${String(u.r2(u.sum(he, x => u.num(x.referencia)))).replace('.', ',')} h`) : '',
          ...h.itens.filter(x => /noturn/.test(u.sem(x.descricao)) && !/d\.?s\.?r/.test(u.sem(x.descricao)) && u.num(x.referencia)).map(x => linha('Horas à noite (adicional noturno)', `${String(u.num(x.referencia)).replace('.', ',')} h`, u.brl(x.vencimento)))].join('') || linha('Sem horas extras', '—')}</div>
        <div class="sec-h" style="margin-top:16px"><h2>Bases e FGTS</h2></div><div class="panel hls" id="hBases">${[h.base != null ? linha('Salário base (contrato)', u.brl(h.base)) : '', h.baseInss != null ? linha('Base do INSS', u.brl(h.baseInss)) : '',
          h.baseFgts != null ? linha('Base do FGTS', u.brl(h.baseFgts)) : '', h.fgts != null ? linha('FGTS do mês', u.brl(h.fgts), 'a empresa deposita no seu FGTS; não cai na conta') : '',
          h.baseIrrf != null ? linha('Base do imposto de renda', u.brl(h.baseIrrf)) : '', h.faixaIrrf != null ? linha('Faixa do imposto de renda', h.faixaIrrf ? String(h.faixaIrrf).replace('.', ',') + '%' : 'isento') : ''].join('')}</div>`;
    } else corpo = `<p class="aviso" style="margin-top:14px">Este mês não tem o holerite guardado item por item. Mande a foto dele para o Claude na conversa, que ele guarda tudo detalhado.</p>`;
    abrir(`<h3 style="margin:0 0 4px">${u.esc(titulo)}</h3><div class="c-muted" style="font-size:.84rem">${u.esc([h && h.empresa, `${p.prev ? 'cai' : 'caiu'} em ${u.dm(p.data)}${banco ? ' no ' + banco : ''}`].filter(Boolean).join(' · '))}</div>
      <div class="bignum num" style="margin:12px 0 2px">${u.brl(p.liq)}</div><div class="c-muted" style="font-size:.84rem">${p.prev ? 'a receber' : 'líquido que caiu na conta'}${dif != null ? ` · <span class="${dif >= 0 ? 'c-in' : 'c-out'}">${dif >= 0 ? '+' : '−'} ${u.brl(Math.abs(dif))} que no mês anterior</span>` : ''}</div>
      ${ant && p.base && ant.base && p.base !== ant.base ? `<p class="okc hok" style="margin-top:10px">${u.svg('trending-up')}Salário base subiu de ${u.brl(ant.base)} para ${u.brl(p.base)} (+${u.pct(p.base / ant.base - 1)}).</p>` : ''}
      <div class="sec-h" style="margin-top:16px"><h2>Como entrou na conta</h2></div><div class="panel hls" id="hPartes">${lancs.map(l => linha(l.desc, u.brl(l.valor), l.status === 'Previsto' ? 'a receber' : '', 'c-in')).join('')}</div>
      ${corpo}`, null, true);
  }

  function salvarEquip(e) {
    const nome = val('eN').trim(), v = u.num(val('eV'));
    if (!nome) { toast('Dê um nome para o equipamento'); return false; }
    const base = { 'NOME': nome, 'TIPO': val('eT'), 'VALOR': u.r2(v), 'DATA DA COMPRA': val('eD'), 'ESTADO': val('eE'), 'Nº DE SÉRIE': val('eS') };
    if (fotoNova !== null) base['FOTO'] = fotoNova; /* '' = o João tirou a foto */
    const pecas = [...document.querySelectorAll('#ePecas .peca')].map(r => ({ nome: r.querySelector('.pn').value.replace(/[=;·]/g, ' ').replace(/\s+/g, ' ').trim(), vale: u.r2(u.num(r.querySelector('.pv').value)) })).filter(p => p.nome && p.vale > 0);
    const pecasT = pecas.length ? 'Peças: ' + pecas.map(p => `${p.nome} = ${p.vale}`).join('; ') : '';
    const notas = [pecasT, val('eO').trim()].filter(Boolean).join(' · '), vhs = pecas.length ? '' : val('eVh').trim(), vale = vhs && u.num(vhs) >= 0 ? `Vale hoje ${u.r2(u.num(vhs))} em ${u.hoje()}` : '';
    const velho = e && String(e['OBS'] || '').match(/Vale hoje (\d+(?:\.\d+)?)(?: em \d{4}-\d{2}-\d{2})?/), valeF = velho && vale && +velho[1] === u.r2(u.num(vhs)) ? velho[0] : vale; /* mesmo valor: guarda a data antiga */
    /* peça do PC: qual peça e quanto custa novo hoje (mesmo valor guarda a data antiga) */
    const ehPC = val('eT') === c.PC_TIPO, nhs = ehPC ? val('eNh').trim() : '', nhv = nhs ? u.r2(u.num(nhs)) : 0, nhVelho = e && c.novoHoje(e);
    const specT = e ? (String(e['OBS'] || '').match(/Specs: [^·]*/) || [''])[0].trim() : '';
    const pcT = ehPC ? [`PC: ${val('ePc')}`, specT, nhs && nhv > 0 ? `Novo hoje ${nhv} em ${nhVelho && nhVelho.v === nhv && nhVelho.data ? nhVelho.data : u.hoje()}` : ''].filter(Boolean).join(' · ') : '';
    if (e) {
      const pid = c.compraDo(e), lid = c.lancDo(e), ops = [];
      base['OBS'] = [pid ? 'Compra ' + pid : '', lid ? 'Lançamento ' + lid : '', pcT, valeF, notas].filter(Boolean).join(' · ');
      ops.push({ op: 'salvar', aba: 'EQUIPAMENTOS', registro: Object.assign({ ID: e.ID }, base) });
      if (u.r2(c.num(e['VALOR'])) !== u.r2(v)) {
        if (pid) { const ls = c.linhasDaCompra(pid), n = ls.length || 1, p = u.r2(v / n); ls.sort((a, b) => a.data < b.data ? -1 : 1).forEach((l, i) => ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: l.id, 'VALOR': -(i === n - 1 ? u.r2(v - p * (n - 1)) : p) } })); if (db.achar('PARCELADOS', pid)) ops.push({ op: 'salvar', aba: 'PARCELADOS', registro: { ID: pid, 'VALOR TOTAL': u.r2(v), 'VALOR DA PARCELA': p } }); }
        if (lid && db.achar('EXTRATO', lid)) ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: lid, 'VALOR': -u.r2(v) } });
      }
      db.lote(ops); fechar(); render(false); toast('Equipamento atualizado');
      return;
    }
    const forma = (document.querySelector('input[name=eF]:checked') || {}).value || 'catalogo', ops = [];
    let ligacao = '';
    if (forma === 'vista') {
      const id = db.novoId('EXTRATO');
      ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: id, 'DATA': base['DATA DA COMPRA'] || u.hoje(), 'BANCO': val('eB'), 'DESCRIÇÃO': nome, 'GRUPO': 'Necessidades', 'TIPO': 'conta', 'VALOR': -u.r2(v), 'CATEGORIA': 'Trabalho', 'SUB-CATEGORIA': 'Equipamentos', 'STATUS': 'Pago', 'PARCELA': '', 'OBS': 'Equipamento' } });
      ligacao = 'Lançamento ' + id; base['COMO PAGOU'] = 'À vista · ' + val('eB');
    }
    if (forma === 'cartao') {
      const r = opsCompraCartao({ data: base['DATA DA COMPRA'] || u.hoje(), cartao: val('eB'), valor: v, parcelas: +val('eP') || 1, desc: nome, grupo: 'Necessidades', cat: 'Trabalho', sub: 'Equipamentos', obs: '' });
      ops.push(...r.ops); ligacao = 'Compra ' + r.pid; base['COMO PAGOU'] = `${+val('eP') || 1}x no ${val('eB')}`;
    }
    if (forma === 'catalogo') base['COMO PAGOU'] = 'Já tinha';
    base['OBS'] = [ligacao, pcT, vale, notas].filter(Boolean).join(' · ');
    ops.push({ op: 'salvar', aba: 'EQUIPAMENTOS', registro: base });
    db.lote(ops); fechar(); ui.view = 'equip'; if (ehPC) ui.eseg = 'pc'; render(); toast(ehPC ? 'Peça do PC anotada' : 'Equipamento cadastrado');
  }
  function apagarEquip(id, botao) {
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + 'Toque de novo para excluir'; return; }
    const e = db.achar('EQUIPAMENTOS', id), junto = $('eJunto') && $('eJunto').checked, ops = [{ op: 'apagar', aba: 'EQUIPAMENTOS', id }];
    if (junto) {
      const pid = c.compraDo(e), lid = c.lancDo(e);
      if (pid) { c.linhasDaCompra(pid).forEach(l => ops.push({ op: 'apagar', aba: 'EXTRATO', id: l.id })); if (db.achar('PARCELADOS', pid)) ops.push({ op: 'apagar', aba: 'PARCELADOS', id: pid }); }
      if (lid && db.achar('EXTRATO', lid)) ops.push({ op: 'apagar', aba: 'EXTRATO', id: lid });
    }
    db.lote(ops); fechar(); render(false); toast(junto && ops.length > 1 ? `Equipamento e ${ops.length - 1} lançamento(s) excluídos` : 'Equipamento excluído');
  }

  /* ---------- trabalhos ---------- */
  const SUBJ = { 'Casamento': 'Casamento', 'Social media': 'Social media', 'Palestra': 'Palestra' };
  const TIPOANX = { 'Comprovante': ['receipt', '#5fe0a1', '#0f8a55'], 'Contrato': ['file-text', '#9cc6ff', '#2a62e0'], 'Orçamento': ['file-text', '#ffd97a', '#c07a0a'], 'Nota fiscal': ['landmark', '#c9a7ff', '#7a35e6'], 'Outro': ['paperclip', '#b9c3ff', '#5a5fe0'] };
  const arquivos = {}; /* arquivos já abertos nesta visita (para não baixar de novo) */
  const semAnexos = () => db.faltando && db.faltando.has('ANEXOS');
  const anexoDoLanc = id => db.linhas('ANEXOS').find(x => x['LANÇAMENTO'] === id);
  function videosJob(j) {
    const vs = c.entregas(j), ok = vs.filter(v => v.feito).length;
    return `<h4>${u.svg('clapperboard')} Vídeos${vs.length ? ` · ${ok} de ${vs.length} prontos` : ''}</h4>
      ${vs.length ? `<div class="vids">${vs.map((v, i) => `<div class="vid${v.feito ? ' ok' : ''}"><button type="button" class="vck" data-a="vidJ" data-id="${u.esc(j.ID)}" data-i="${u.esc(i)}" aria-pressed="${v.feito}">${u.svg(v.feito ? 'circle-check' : 'circle')}<span>${u.esc(v.nome)}</span></button>${v.prazo || v.link ? `<span class="vmeta">${v.prazo ? `<em class="${!v.feito && v.prazo < u.hoje() ? 'c-out' : ''}">até ${u.esc(u.dm(v.prazo))}</em>` : ''}${v.link ? `<a href="${u.esc(v.link)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir no Drive">${u.svg('link-2')}Drive</a>` : ''}</span>` : ''}<button type="button" class="vx" data-a="editVid" data-id="${u.esc(j.ID)}" data-i="${u.esc(i)}" aria-label="Editar vídeo">${u.svg('pencil')}</button><button type="button" class="vx" data-a="tiraVid" data-id="${u.esc(j.ID)}" data-i="${u.esc(i)}" aria-label="Tirar ${u.esc(v.nome)}">${u.svg('x')}</button></div>`).join('')}</div>` : '<p class="c-muted" style="font-size:.86rem;margin:0 0 8px">Coloque aqui cada vídeo que precisa entregar e marque quando ficar pronto.</p>'}
      <div class="addv"><input class="txt" id="jNv" placeholder="Novo vídeo, ex.: teaser" aria-label="Novo vídeo"><button type="button" class="btn2" data-a="addVid" data-id="${u.esc(j.ID)}">${u.svg('plus')}Pôr</button></div>`;
  }
  const TIPOS_VIS = ['Visita técnica', 'Reunião', 'Ensaio', 'Prova', 'Outro'];
  function visitasJob(j) {
    const vs = c.visitas(j), h = u.hoje();
    return `<h4>${u.svg('map-pin')} Visitas e reuniões</h4>
      ${vs.length ? `<div class="vids">${vs.map(v => `<div class="vid${v.feito ? ' ok' : ''}"><button type="button" class="vck" data-a="visOk" data-id="${u.esc(j.ID)}" data-v="${u.esc(v.id)}" aria-pressed="${!!v.feito}">${u.svg(v.feito ? 'circle-check' : 'circle')}<span>${u.esc(v.tipo)} · ${u.esc(u.dm(v.data))}${v.hora ? ' às ' + u.esc(v.hora) : ''}${!v.feito && v.data < h ? ' (passou)' : ''}</span></button>${v.local ? `<span class="vmeta"><em>${u.esc(v.local)}</em></span>` : ''}<button type="button" class="vx" data-a="editVis" data-id="${u.esc(j.ID)}" data-v="${u.esc(v.id)}" aria-label="Editar">${u.svg('pencil')}</button></div>`).join('')}</div>` : ''}
      <button type="button" class="btn2" data-a="novaVis" data-id="${u.esc(j.ID)}" style="width:100%">${u.svg('plus')}Marcar visita ou reunião</button>`;
  }
  function formVis(id, vid, dia) {
    const j = id && db.achar('TRABALHOS', id), js = j ? [] : c.trabalhos().filter(x => x['ETAPA'] !== 'Perdido').sort((a, b) => String(b['DATA DO EVENTO'] || '') < String(a['DATA DO EVENTO'] || '') ? -1 : 1);
    if (!j && !js.length) { toast('Crie um trabalho primeiro'); return; }
    const v = (j && c.visitas(j).find(x => x.id === vid)) || { tipo: 'Visita técnica', data: dia || u.hoje(), hora: '', local: j ? j['LOCAL'] || '' : '', obs: '' };
    abrir(`<h3 style="margin:0 0 4px">${vid ? 'Editar' : 'Marcar'} visita ou reunião</h3>${j ? `<p class="c-muted" style="margin:0 0 12px">${u.esc(j['CLIENTE'])}</p>` : campo('De qual trabalho', `<select class="txt" id="vJ">${opts(js.map(x => [x.ID, x['CLIENTE'] + (x['DATA DO EVENTO'] ? ' · ' + u.dm(String(x['DATA DO EVENTO']).slice(0, 10)) : '')]), '')}</select>`)}
      ${campo('O que é', `<select class="txt" id="vT">${opts(TIPOS_VIS, v.tipo)}</select>`)}
      <div class="grid2">${campo('Dia', `<input class="txt" id="vD" type="date" data-dig value="${u.esc(v.data)}">`)}${campo('Hora', `<input class="txt" id="vH" type="time" value="${u.esc(v.hora || '')}">`)}</div>
      ${campo('Local', `<input class="txt" id="vL" value="${u.esc(v.local || '')}" placeholder="Endereço ou nome do lugar">`)}
      ${campo('Anotações', `<textarea class="txt" id="vO" rows="3">${u.esc(v.obs || '')}</textarea>`)}
      <div class="acoes">${vid ? `<button type="button" class="btn2 perigo" data-a="apagaVis" data-id="${u.esc(id)}" data-v="${u.esc(vid)}">${u.svg('trash-2')}Apagar</button>` : j ? `<button type="button" class="btn2" data-a="voltaJ" data-id="${u.esc(id)}">Voltar</button>` : `<button type="button" class="btn2" data-a="fechar">Cancelar</button>`}<button class="save" type="submit">Salvar</button></div>`,
      () => { if (!val('vD')) { toast('Escolha o dia'); return false; } if (!j) id = val('vJ');
        const nova = { id: vid || 'V' + Date.now().toString(36), tipo: val('vT'), data: val('vD'), hora: val('vH'), local: val('vL').trim(), obs: val('vO').trim(), feito: !!v.feito };
        mexerVisitas(id, vs => { const i = vs.findIndex(x => x.id === nova.id); if (i >= 0) vs[i] = nova; else vs.push(nova); });
        toast(vid ? 'Visita atualizada' : 'Marcado na agenda'); });
  }
  function mexerVisitas(id, f) { const j = db.achar('TRABALHOS', id); if (!j) return; const vs = c.visitas(j); f(vs); crmSalvar(id, { visitas: vs }); formJob(db.achar('TRABALHOS', id)); render(false); }
  function formVid(id, i) {
    const j = db.achar('TRABALHOS', id), vs = c.entregas(j), v = vs[i]; if (!v) return;
    abrir(`<h3 style="margin:0 0 12px">Vídeo</h3>${campo('Nome', `<input class="txt" id="eN" value="${u.esc(v.nome)}">`)}
      ${campo('Prazo de entrega', `<input class="txt" id="eP" type="date" data-dig value="${u.esc(v.prazo || '')}">`)}
      ${campo('Link do Drive (quando entregar)', `<input class="txt" id="eL" type="url" inputmode="url" value="${u.esc(v.link || '')}" placeholder="https://drive.google.com/…">`)}
      <div class="acoes"><button type="button" class="btn2" data-a="voltaJ" data-id="${u.esc(id)}">Voltar</button><button class="save" type="submit">Salvar</button></div>`,
      () => { const link = val('eL').trim(); if (link && !/^https?:\/\//i.test(link)) { toast('O link tem que começar com https://'); return false; }
        vs[i] = { feito: v.feito, nome: val('eN').replace(/ \| /g, ' - ').trim() || v.nome, prazo: val('eP'), link }; db.salvar('TRABALHOS', { ID: id, 'ENTREGAS': c.textoEntregas(vs) }); formJob(db.achar('TRABALHOS', id)); render(false); toast('Vídeo salvo'); });
  }
  const tipoArq = m => /pdf/.test(m) ? 'PDF' : /^image\//.test(m) ? 'foto' : 'arquivo';
  /* documentos em 3 grupos (como no Finance Maker), cada arquivo com miniatura; o arquivo só baixa ao abrir */
  const GRUPOS_ANX = [['contrato', 'Contrato e orçamento', ['Contrato', 'Orçamento', 'Outro'], 'Contrato', 'file-text', 'contrato, orçamento, PDF'], ['comprovante', 'Comprovantes de pagamento', ['Comprovante'], 'Comprovante', 'receipt', 'foto, print ou PDF do Pix'], ['nota', 'Nota fiscal', ['Nota fiscal'], 'Nota fiscal', 'landmark', 'PDF ou foto da nota']];
  function anexosJob(j) {
    const xs = c.anexos(j);
    const miniX = x => `<button type="button" class="xmini" data-a="verX" data-id="${u.esc(x.ID)}" aria-label="Abrir ${u.esc(x['NOME'] || x['TIPO'])}">${x['MINIATURA'] ? `<img src="${u.esc(u.dadoSeguro(x['MINIATURA']))}" alt="">` : `<i>${u.svg(/pdf/.test(x['ARQUIVO']) ? 'file-text' : 'image')}</i>`}<span class="t">${u.esc(x['NOME'] || x['TIPO'])}</span><span class="m">${u.esc([c.num(x['VALOR']) ? u.brl(c.num(x['VALOR'])) : '', x['DATA'] ? u.dm(String(x['DATA'])) : '', tipoArq(x['ARQUIVO'])].filter(Boolean).join(' · '))}</span></button>`;
    return `<h4>${u.svg('paperclip')} Documentos${xs.length ? ` · ${xs.length}` : ''}</h4>
      ${semAnexos() ? `<div class="aviso">Não consegui carregar os anexos agora (sem internet?). <button type="button" class="chip mini" data-a="recarregarX" data-id="${u.esc(j.ID)}">${u.svg('refresh-cw')}Tentar de novo</button></div>`
        : GRUPOS_ANX.map(([k, nome, tipos, tipo, ic, dica]) => { const g = xs.filter(x => tipos.includes(x['TIPO'] || 'Outro') || (k === 'contrato' && !GRUPOS_ANX.some(G => G[2].includes(x['TIPO'])))); return `<div class="xgrupo" data-g="${k}"><div class="xgh"><b>${u.svg(ic)}${nome}${g.length ? ` · ${g.length}` : ''}</b>${k === 'comprovante' ? '' : `<label class="chip mini" for="aArq-${k}">${u.svg('plus')}Anexar</label><input type="file" id="aArq-${k}" data-tipo="${u.esc(tipo)}" accept="image/*,application/pdf" hidden>`}</div>
          ${g.length ? `<div class="xminis">${g.map(miniX).join('')}</div>` : ''}${k === 'comprovante' ? `<p class="c-muted xvazio">Para anexar, use “Anexar comprovante” em Recebimentos, logo abaixo: o app lê o valor e já registra o que entrou.</p>` : g.length ? '' : `<p class="c-muted xvazio">${dica}</p>`}</div>`; }).join('') + `<p class="c-muted" id="aSt" style="font-size:.82rem;margin:8px 2px 0" hidden></p>`}`;
  }
  /* links que você mandou ao cliente (Drive, site do orçamento, entrega…): ficam guardados no trabalho, mesmo se a conversa sumir */
  const dominio = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  function linksJob(j) {
    const ls = c.links(j);
    return `<h4>${u.svg('link')} Links enviados ao cliente${ls.length ? ` · ${ls.length}` : ''}</h4>
      ${ls.length ? `<div class="lnks">${ls.map((l, i) => `<div class="lnk">${l.url ? `<a href="${u.esc(l.url)}" target="_blank" rel="noopener noreferrer">${u.svg('external-link')}<span><b>${u.esc(l.nome || dominio(l.url))}</b><small>${u.esc([l.nome ? dominio(l.url) : '', l.data ? 'mandado em ' + u.dm(l.data) : ''].filter(Boolean).join(' · '))}</small></span></a>` : `<span class="lnk-txt">${u.esc(l.nome)}</span>`}<button type="button" class="x" data-a="tiraLink" data-id="${u.esc(j.ID)}" data-v="${i}" aria-label="Tirar o link">${u.svg('x')}</button></div>`).join('')}</div>` : '<p class="c-muted xvazio">Drive, site do orçamento, entrega, contrato… Guarde aqui tudo o que mandou para o cliente.</p>'}
      <div class="lnk-novo">${campo('Nome', `<input class="txt" id="lkN" placeholder="Ex.: Drive das fotos">`)}${campo('Link', `<input class="txt" id="lkU" type="url" inputmode="url" placeholder="https://…">`)}<button type="button" class="btn2" data-a="addLink" data-id="${u.esc(j.ID)}">${u.svg('plus')}Guardar link</button></div>`;
  }
  function mexerLinks(id, f) { const j = db.achar('TRABALHOS', id); if (!j) return; const ls = c.links(j); f(ls); db.salvar('TRABALHOS', { ID: id, 'CONTRATO': c.textoLinks(ls) }); refazJob(id, ['jLnk']); }
  function addLink(id) {
    let url = val('lkU').trim(); const nome = val('lkN').trim().replace(/\s*\|\s*/g, ' ');
    if (!url) { toast('Cole o link'); return; }
    if (/^[a-z][\w+.-]*:/i.test(url) && !/^https?:\/\//i.test(url)) { toast('Só links que começam com https://'); return; }
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!/\./.test(dominio(url)) || /\s/.test(url)) { toast('Esse link não parece certo'); return; }
    mexerLinks(id, ls => ls.push({ nome, url, data: u.hoje() })); toast('Link guardado');
  }
  /* embaixo do "falta": quando o cliente pagou (dia do comprovante ou do Pix), quanto, de qual banco, e o comprovante (pedido do João, 10/12) */
  function pagamentosJob(j) {
    const rs = c.recebimentos(j).slice().sort((a, b) => a.data < b.data ? 1 : -1); if (!rs.length) return '';
    return `<details class="jpags"><summary>${u.svg('calendar-days')}<span>${rs.length} pagamento${rs.length > 1 ? 's' : ''} · último em ${u.esc(u.dm(rs[0].data))}</span>${u.svg('chevron-down')}</summary>
      ${rs.map(l => { const x = anexoDoLanc(l.id); return `<div class="jpag"><span><b>${u.esc(l.data.split('-').reverse().join('/'))}</b><small>${u.esc([l.banco, x ? 'com comprovante' : 'sem comprovante'].filter(Boolean).join(' · '))}</small></span><b class="num c-in">${u.brl(l.valor)}</b>${x ? `<button type="button" class="chip mini" data-a="verX" data-id="${u.esc(x.ID)}">${u.svg('receipt')}Ver</button>` : ''}</div>`; }).join('')}</details>`;
  }
  function recebimentosJob(j) {
    const recs = c.recebimentos(j), prev = c.parcelasPrevistas(j), tot = c.num(j['VALOR TOTAL']);
    return `<h4>${u.svg('hand-coins')} Recebimentos · ${u.brl(c.recebido(j))}${tot ? ` de ${u.brl(tot)}` : ''}</h4>${recs.map(l => { const x = anexoDoLanc(l.id); return linhaL(l) + (x ? `<button type="button" class="vercomp" data-a="verX" data-id="${u.esc(x.ID)}">${u.svg('receipt')}Ver comprovante</button>` : semAnexos() ? '' : `<label class="vercomp" for="rcA-${u.esc(l.id)}">${u.svg('paperclip')}Anexar comprovante deste pagamento</label><input type="file" id="rcA-${u.esc(l.id)}" data-lanc="${u.esc(l.id)}" accept="image/*,application/pdf" hidden>`); }).join('') || '<p class="c-muted" style="font-size:.86rem">Nada recebido ainda.</p>'}
      ${prev.length ? `<p class="c-muted" style="font-size:.84rem;margin:10px 2px 4px">${u.svg('calendar-clock')} Parcelas a receber (aparecem nas Tarefas, com aviso no celular):</p>${prev.map(l => linhaL(l) + `<div class="whatsl">${botaoWhats(j, l.valor, l.data)}</div>`).join('')}` : (c.faltaReceber(j) > 0 && j['ETAPA'] !== 'Orçamento' ? `<div class="whats-linha">${botaoWhats(j, c.faltaReceber(j), null)}</div>` : '')}
      <div class="panel rec-novo"><b>Registrar recebimento</b>
        ${semAnexos() ? '' : `<label class="btn2 comp" for="rArq">${u.svg('paperclip')}<span id="rArqN">Anexar comprovante</span></label><input type="file" id="rArq" accept="image/*,application/pdf" hidden><small class="rec-dica">O app lê o valor, a data e o banco e já registra. Sem comprovante? Preencha e toque em Registrar.</small>`}
        <div class="grid2">${campo('Valor', `<input class="txt num" id="rV" inputmode="decimal" placeholder="R$ 0,00" aria-label="Valor recebido">`)}${campo('Banco', `<select class="txt" id="rB" aria-label="Banco">${opts(c.BANCOS, 'PicPay')}</select>`)}</div><div class="grid2">${campo('O que foi', `<input class="txt" id="rD" placeholder="Ex.: sinal, parcela" aria-label="Descrição">`)}${campo('Dia', `<input class="txt" id="rDt" type="date" value="${u.esc(u.hoje())}" aria-label="Data">`)}</div>
        <button type="button" class="btn2 pri" data-a="receber" data-id="${u.esc(j.ID)}" data-sub="${u.esc(SUBJ[j['TIPO DE EVENTO']] || 'Evento')}" style="width:100%;margin-top:10px">${u.svg('plus')}Registrar</button></div>`;
  }
  /* freelas e gastos do trabalho: cada um vira um gasto previsto (de qualquer banco) ligado ao trabalho; o robô liga quando o Pix sair */
  const nomeCusto = (l, j) => l.desc.replace(new RegExp('\\s*-\\s*' + String(j ? j['CLIENTE'] : '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), '');
  const tipoCusto = l => ((l.obs.match(/Custo ([^·]+)/) || [])[1] || '').trim() || 'Freelancer';
  const linhaCusto = (l, j) => l && l.status !== 'Previsto'
    ? `<div class="cus pago"><span>${u.esc(nomeCusto(l, j))}<small>${u.esc(tipoCusto(l))} · pago${l.banco ? ' pelo ' + u.esc(l.banco) : ''}</small></span><b class="num c-out">${u.brl(-l.valor)}</b></div>`
    : `<div class="cus" data-id="${u.esc(l ? l.id : '')}"><select class="txt cT" aria-label="Tipo">${opts(c.TIPOS_CUSTO.map(t => t[0]), l ? tipoCusto(l) : 'Freelancer')}</select><input class="txt cN" placeholder="Quem ou o quê (ex.: Lucas, drone)" aria-label="Quem ou o quê" value="${u.esc(l ? nomeCusto(l, j) : '')}"><input class="txt num cV" inputmode="decimal" placeholder="R$ 0,00" aria-label="Valor" value="${l ? String((-l.valor).toFixed(2)).replace('.', ',') : ''}"><button type="button" class="x" data-a="tiraCusto" aria-label="Tirar">${u.svg('x')}</button></div>`;
  const custosForm = j => { const cs = j ? c.custos(j) : [];
    return `<h4>${u.svg('user')} Freelas e gastos do trabalho</h4><p class="c-muted" style="font-size:.82rem;margin:0 2px 8px">Freela, aluguel de equipamento, transporte: sai do valor do trabalho. Fica como “a pagar” e o app liga sozinho quando o Pix sair.</p>
      <div id="cusL">${cs.map(l => linhaCusto(l, j)).join('')}</div><button type="button" class="btn2" data-a="addCusto" style="width:100%;margin-top:8px">${u.svg('plus')}Adicionar freela ou gasto</button><p class="cus-sobra" id="cusS"></p>`; };
  function contaSobra() { const el = $('cusS'); if (!el) return; const t = u.num(val('jV')), g = u.sum([...document.querySelectorAll('#cusL .cus')], r => r.classList.contains('pago') ? u.num(r.querySelector('b').textContent) : u.num((r.querySelector('.cV') || {}).value || '')); el.innerHTML = t && g ? `Você fica com <b class="num">${u.brl(u.r2(t - g))}</b> <span class="c-muted">(${u.brl(t)} − ${u.brl(g)} de freelas e gastos)</span>` : g ? `Freelas e gastos: <b class="num">${u.brl(g)}</b>` : ''; }
  /* grava os freelas e gastos do formulário: muda os que estão a pagar, cria os novos e apaga os que tirou */
  function custosOps(idJ, cliente, dataJ, tirados) {
    const h = u.hoje(), d = dataJ && dataJ > h ? dataJ : h, ops = [];
    document.querySelectorAll('#cusL .cus:not(.pago)').forEach(r => { const v = u.num(r.querySelector('.cV').value), tipo = r.querySelector('.cT').value, nome = r.querySelector('.cN').value.trim() || tipo, id = r.dataset.id;
      if (!(v > 0)) { if (id) ops.push({ op: 'apagar', aba: 'EXTRATO', id }); return; }
      const sub = (c.TIPOS_CUSTO.find(t => t[0] === tipo) || c.TIPOS_CUSTO[0])[1];
      ops.push({ op: 'salvar', aba: 'EXTRATO', registro: Object.assign({ ID: id || db.novoId('EXTRATO'), 'DESCRIÇÃO': `${nome} - ${cliente}`, 'VALOR': -u.r2(v), 'SUB-CATEGORIA': sub, 'OBS': `Trabalho ${idJ} · Custo ${tipo}`, 'DATA': d }, id ? {} : { 'BANCO': c.QUALQUER, 'GRUPO': 'Necessidades', 'TIPO': 'conta', 'CATEGORIA': 'Trabalho', 'STATUS': 'Previsto', 'PARCELA': '' }) }); });
    tirados.forEach(id => ops.push({ op: 'apagar', aba: 'EXTRATO', id }));
    return ops;
  }
  /* Novo trabalho: os documentos escolhidos ficam esperando e vão junto quando criar o trabalho */
  let pendNovo = [];
  const anexosNovo = () => `<h4>${u.svg('paperclip')} Documentos${pendNovo.length ? ` · ${pendNovo.length}` : ''}</h4>` + GRUPOS_ANX.map(([k, nome, , tipo, ic, dica]) => { const g = pendNovo.map((x, i) => [x, i]).filter(([x]) => x.k === k);
    return `<div class="xgrupo" data-g="${k}"><div class="xgh"><b>${u.svg(ic)}${nome}${g.length ? ` · ${g.length}` : ''}</b><label class="chip mini" for="nArq-${k}">${u.svg('plus')}Anexar</label><input type="file" id="nArq-${k}" data-k="${k}" data-tipo="${u.esc(tipo)}" accept="image/*,application/pdf" hidden></div>
      ${g.length ? `<div class="xpend">${g.map(([x, i]) => `<div class="xpw"><span class="xp">${u.svg(/pdf/i.test(x.arq.type || x.arq.name) ? 'file-text' : 'image')}<span class="t">${u.esc(x.arq.name)}</span><button type="button" class="x" data-a="tiraPend" data-v="${i}" aria-label="Tirar ${u.esc(x.arq.name)}">${u.svg('x')}</button></span>${k === 'comprovante' ? `<div class="xprec"${x.lendo ? ' aria-busy="true"' : ''}><input class="txt num" data-i="${i}" data-f="valor" inputmode="decimal" placeholder="${x.lendo ? 'lendo…' : 'R$ recebido'}" aria-label="Valor recebido" value="${x.valor ? String(x.valor.toFixed(2)).replace('.', ',') : ''}"><input class="txt" type="date" data-i="${i}" data-f="data" aria-label="Dia que recebeu" value="${u.esc(x.data || '')}"><select class="txt" data-i="${i}" data-f="banco" aria-label="Banco que recebeu">${opts(c.BANCOS, x.banco || 'PicPay')}</select></div><small class="c-muted xpdica">${x.lido ? 'Li o valor e a data do comprovante. ' : ''}Com valor, vira recebimento do trabalho (não precisa registrar de novo).</small>` : ''}</div>`).join('')}</div>` : `<p class="c-muted xvazio">${dica}</p>`}</div>`; }).join('') + '<p class="c-muted" style="font-size:.82rem;margin:8px 2px 0">Os arquivos vão junto quando você tocar em “Criar trabalho”.</p>';
  function ligarPend() {
    document.querySelectorAll('#jAnxN input[type=file]').forEach(a => { a.onchange = ev => { [...ev.target.files].forEach(arq => { const x = { arq, k: a.dataset.k, tipo: a.dataset.tipo, valor: 0, data: u.hoje(), banco: '' }; pendNovo.push(x);
      if (x.k === 'comprovante') { x.lendo = true; dadosDoArquivo(arq).then(d => { x.lendo = false; if (d.valor) { x.valor = d.valor; x.lido = true; } if (d.data) x.data = d.data; if (d.banco) x.banco = d.banco; refazPend(); }); } }); ev.target.value = ''; refazPend(); }; });
    const el = $('jAnxN'); if (el) el.oninput = el.onchange = ev => { const t = ev.target, x = pendNovo[+t.dataset.i]; if (!x || !t.dataset.f) return; x[t.dataset.f] = t.dataset.f === 'valor' ? u.num(t.value) : t.value; };
  }
  /* lê valor, data e banco de um comprovante em PDF (o texto do próprio arquivo, sem mandar para ninguém); foto: fica para digitar */
  /* lê o comprovante no próprio aparelho (nada sai do celular): PDF pelo texto do arquivo; print/foto pelo leitor de texto (Tesseract, vendor/tesseract).
     Enquanto lê, aparece o "Lendo o comprovante" na tela; se passar de 60 s, desiste e deixa para digitar */
  async function dadosDoArquivo(arq) {
    aguarde('Lendo o comprovante…', 'Procurando o valor, a data e o banco');
    try {
      const ler = (async () => { const { dado, tipo } = await lerArquivo(arq);
        if (/pdf/.test(tipo)) { const doc = await (await carregarPdfjs()).getDocument({ data: bytesDe(dado), isEvalSupported: false }).promise; let txt = '';
          for (let n = 1; n <= Math.min(doc.numPages, 2); n++) txt += ' ' + (await (await doc.getPage(n)).getTextContent()).items.map(i => i.str).join(' ');
          return c.lerComprovante(txt); }
        if (/^image\/(jpeg|png|webp|gif)$/.test(tipo)) return c.lerComprovante(await lerImagem(dado)); /* foto que o navegador não abre (HEIC): não dá para ler, fica para digitar */
        return {}; })();
      const d = await Promise.race([ler, new Promise(ok => setTimeout(() => ok({ tempo: true }), 60000))]);
      aguarde(false);
      if (d.tempo || !d.valor) toast(d.tempo ? 'Demorou para ler o comprovante: digite o valor' : 'Não achei o valor no comprovante: digite ali embaixo');
      else toast(`Li ${u.brl(d.valor)}${d.data ? ' de ' + u.dm(d.data) : ''}: confira antes de salvar`);
      return d.tempo ? {} : d;
    } catch (e) { aguarde(false); toast('Não consegui ler o comprovante: digite o valor'); return {}; }
  }
  /* aviso de "aguarde" por cima da tela (não trava: some sozinho quando termina) */
  function aguarde(titulo, sub) {
    let el = $('aguarde');
    if (titulo === false) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'aguarde'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.innerHTML = `<div class="ag-box"><span class="ag-roda" aria-hidden="true"></span><b>${u.esc(titulo)}</b><small id="aguardeSub">${u.esc(sub || '')}</small></div>`; el.hidden = false;
  }
  const aguardeSub = t => { const el = $('aguardeSub'); if (el) el.textContent = t; };
  /* leitor de texto de imagem: baixa uma vez (~5 MB, fica guardado) e reaproveita */
  const TESS = 'vendor/tesseract/', abs = p => new URL(p, location.href).href;
  let tess = null;
  const carregarTess = () => tess || (tess = new Promise((ok, erro) => {
    const sc = document.createElement('script'); sc.src = TESS + 'tesseract.min.js';
    sc.onload = () => window.Tesseract.createWorker('por', 1, { workerPath: abs(TESS + 'worker.min.js'), corePath: abs(TESS + 'tesseract-core-lstm.wasm.js'), langPath: abs(TESS.replace(/\/$/, '')), workerBlobURL: false, gzip: false,
      logger: m => { if (m.status === 'recognizing text') aguardeSub(`Procurando o valor, a data e o banco… ${Math.round((m.progress || 0) * 100)}%`); else if (/load|initiali/i.test(m.status || '')) aguardeSub('Preparando o leitor (só demora na primeira vez)…'); } }).then(ok, e => { tess = null; erro(e); });
    sc.onerror = () => { tess = null; erro(new Error('leitor de imagem não carregou')); };
    document.head.appendChild(sc);
  }));
  async function lerImagem(dado) { const w = await carregarTess(); const r = await w.recognize(dado); return (r && r.data && r.data.text) || ''; }
  function refazPend() { const el = $('jAnxN'); if (el) { el.innerHTML = anexosNovo(); ligarPend(); } }
  function formJob(j, novo) {
    if (!j) pendNovo = [];
    const ed = !!j, tot = j ? c.num(j['VALOR TOTAL']) : 0, rec = j ? c.recebido(j) : 0, falta = j ? c.faltaReceber(j) : null, prox = j ? c.parcelasPrevistas(j)[0] : null;
    const sem = TAB.falta.TRABALHOS || new Set();
    const et0 = (j && c.etapaQuadro(j)) || (novo && novo['ETAPA']) || 'Orçamento';
    abrir(`<h3 style="margin:0 0 10px">${ed ? u.esc(j['CLIENTE']) : 'Novo trabalho'}</h3>
      <div class="etapas" role="group" aria-label="Etapa">${ETAPAS.concat([['Recorrente', '#c9a7ff'], ['Perdido', '#ff8f8f']]).map(([n, cor]) => `<button type="button" class="chip" data-a="etapaJ" ${ed ? `data-id="${u.esc(j.ID)}"` : ''} data-v="${u.esc(n)}" aria-pressed="${et0 === n}" style="--c:${cor}"><i></i>${n}</button>`).join('')}</div><input type="hidden" id="jE" value="${u.esc(et0)}">
      ${ed && tot ? `<div class="jres"><div class="money"><i style="width:${Math.min(rec / tot, 1) * 100}%"></i></div><div class="mrow num"><span>${u.brl(rec)} de ${u.brl(tot)}</span>${falta > 0 ? `<b class="c-warn">falta ${u.brl(falta)}</b>` : '<b class="c-in">pago</b>'}</div>${prox ? `<small>Próxima parcela: ${u.brl(prox.valor)} em ${u.dm(prox.data)}</small>` : ''}${pagamentosJob(j)}</div>` : ''}
      ${ed ? blocoVenda(j) : ''}
      ${ed ? `<div class="jsec" id="jVid">${videosJob(j)}</div><div class="jsec" id="jVis">${visitasJob(j)}</div><div class="jsec" id="jAnx">${anexosJob(j)}</div><div class="jsec" id="jLnk">${linksJob(j)}</div><div class="jsec" id="jRec">${recebimentosJob(j)}</div><div class="jsec"><h4>${u.svg('pencil')} Dados do trabalho</h4></div>` : ''}
      ${ed ? `<button type="button" class="btn2" data-a="abreCli" data-v="${u.esc(c.chaveCliente(j))}" style="width:100%;margin-bottom:12px">${u.svg('user')}Ver ficha do cliente</button>` : ''}
      ${campo('Cliente ou casal', `<input class="txt" id="jC" required value="${u.esc(j ? j['CLIENTE'] : (novo && novo['CLIENTE']) || '')}" placeholder="Ex.: Ana e Pedro">`)}
      ${campo('Tipo de evento', `<select class="txt" id="jT">${opts(Object.keys(TIPOEV), j ? j['TIPO DE EVENTO'] : (novo && novo['TIPO DE EVENTO']) || 'Casamento')}</select>`)}
      <div class="grid2">${campo('Data do evento', `<input class="txt" id="jD" type="date" data-dig value="${u.esc(j ? String(j['DATA DO EVENTO'] || '') : (novo && novo['DATA DO EVENTO']) || '')}">`)}${campo('Entrega', `<input class="txt" id="jEn" type="date" data-dig value="${u.esc(j ? String(j['ENTREGA'] || '') : '')}">`)}</div>
      ${c.semCrm() ? '' : `<div class="grid2">${campo('Começa', `<input class="txt" id="jH" type="time" value="${u.esc(c.HORA_OK(c.crm(j).hora) ? c.crm(j).hora : '')}">`)}${campo('Termina', `<input class="txt" id="jHf" type="time" value="${u.esc(c.HORA_OK(c.crm(j).fim) ? c.crm(j).fim : '')}">`)}</div>`}
      <div class="grid2">${campo('Valor total', `<input class="txt num" id="jV" inputmode="decimal" value="${u.esc(j && j['VALOR TOTAL'] !== '' ? String(c.num(j['VALOR TOTAL']).toFixed(2)).replace('.', ',') : '')}" placeholder="R$ 0,00">`)}${campo('Local', `<input class="txt" id="jL" value="${u.esc(j ? j['LOCAL'] || '' : '')}">`)}</div>
      <div class="jsec" id="jCus">${custosForm(j)}</div>
      <div class="grid2">${campo('Paga por mês', `<input class="txt num" id="jPm" inputmode="decimal" value="${u.esc(j && c.num(j['PARCELA MENSAL']) ? String(c.num(j['PARCELA MENSAL']).toFixed(2)).replace('.', ',') : '')}" placeholder="se paga parcelado">`)}${campo('Todo dia', `<input class="txt num" id="jPd" inputmode="numeric" value="${u.esc(j && j['DIA DA PARCELA'] ? parseInt(j['DIA DA PARCELA'], 10) : '')}" placeholder="ex.: 26">`)}</div>
      ${campo('O que foi fechado', `<input class="txt" id="jF" value="${u.esc(j ? j['O QUE FOI FECHADO'] || '' : '')}" placeholder="Ex.: Teaser + filme completo + 10 reels">`)}
      ${campo('Briefing / orçamento', `<textarea class="txt" id="jBr" rows="5" placeholder="Horário, equipe, o que está incluso, adicionais…">${u.esc(j ? j['BRIEFING'] || '' : '')}</textarea>`)}
      ${campo('WhatsApp do cliente', `<input class="txt" id="jW" inputmode="tel" value="${u.esc(j ? j['TELEFONE'] || '' : (novo && novo['TELEFONE']) || '')}" placeholder="(19) 9…">`)}
      ${campo('Anotações', `<textarea class="txt" id="jO">${u.esc(j ? j['OBS'] || '' : '')}</textarea>`)}
      ${sem.has('briefing') ? '<p class="aviso">Briefing, vídeos e parcela mensal só ficam salvos depois de rodar a atualização no Supabase (atualizacao-trabalhos.sql).</p>' : ''}
      ${ed ? '' : `<div class="jsec" id="jAnxN">${anexosNovo()}</div>`}
      ${ed ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarJ" data-id="${u.esc(j.ID)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Criar trabalho</button>'}`,
      () => {
        const nome = val('jC').trim(); if (!nome) { toast('Coloque o nome do cliente'); return false; }
        const pm = u.num(val('jPm')), pd = parseInt(val('jPd'), 10), og = $('oOg') ? val('oOg') : null;
        const idJ = j ? j.ID : db.novoId('TRABALHOS'), fila = j ? [] : pendNovo.splice(0);
        db.salvar('TRABALHOS', Object.assign({ ID: idJ }, { 'CLIENTE': nome, 'TIPO DE EVENTO': val('jT'), 'ETAPA': val('jE') || 'Orçamento', 'DATA DO EVENTO': val('jD'), 'ENTREGA': val('jEn'), 'VALOR TOTAL': val('jV') ? u.r2(u.num(val('jV'))) : '', 'LOCAL': val('jL'), ...(() => { if (c.semCrm()) return {}; const k0 = c.crm(j), h = c.HORA_OK(val('jH')) ? val('jH') : '', hf = h && c.HORA_OK(val('jHf')) ? val('jHf') : ''; if (og === null && (k0.hora || '') === h && (k0.fim || '') === hf) return {}; return { 'CRM': JSON.stringify(Object.assign(k0, og !== null ? { origem: og } : {}, { hora: h, fim: hf })) }; })(), 'O QUE FOI FECHADO': val('jF'), 'BRIEFING': val('jBr'), 'PARCELA MENSAL': pm > 0 ? u.r2(pm) : '', 'DIA DA PARCELA': pd >= 1 && pd <= 31 ? pd : '', 'TELEFONE': val('jW'), 'OBS': val('jO') }));
        const cops = custosOps(idJ, nome, val('jD'), ($('cusL').dataset.tirados || '').split(',').filter(Boolean)); if (cops.length) db.lote(cops);
        db.garantirFixas(); fechar(); render(false); toast(j ? 'Trabalho atualizado' : 'Trabalho criado');
        /* tinha documentos esperando: abre a ficha do trabalho novo e guarda um por um (dá para ver chegando) */
        if (fila.length) { const jn = db.achar('TRABALHOS', idJ), sub = SUBJ[jn['TIPO DE EVENTO']] || 'Evento';
          const recs = fila.map(x => x.k === 'comprovante' && x.valor > 0 ? gravarRecebido(jn, u.r2(x.valor), x.data || u.hoje(), x.banco || 'PicPay', 'pagamento', sub) : null);
          if (recs.some(Boolean)) toast(`Trabalho criado com ${u.brl(u.sum(fila.filter((x, i) => recs[i]), x => x.valor))} recebido`);
          formJob(db.achar('TRABALHOS', idJ)); (async () => { for (const [i, x] of fila.entries()) await anexar(idJ, x.arq, Object.assign({ 'TIPO': x.tipo }, recs[i] ? { 'NOME': `Comprovante ${u.dm(x.data || u.hoje())}`, 'VALOR': u.r2(x.valor), 'DATA': x.data || u.hoje(), 'LANÇAMENTO': recs[i] } : {})); })(); }
      }, true);
    if (ed) ligarArquivosJob(j); else ligarPend();
    contaSobra(); $('s2').oninput = ev => { if (ev.target.id === 'jV' || ev.target.closest('#cusL')) contaSobra(); };
  }
  /* muda a etapa (pelo arrastar do quadro ou pelos botões da ficha), com "Desfazer" */
  const semParcelas = j => c.parcelasPrevistas(j).map(l => ({ op: 'apagar', aba: 'EXTRATO', id: l.id }));
  function moverJob(id, etapa, quieto) {
    const j = db.achar('TRABALHOS', id); if (!j || j['ETAPA'] === etapa) return;
    const de = j['ETAPA'] || 'Orçamento', k = c.crm(j), h = u.hoje(), aVenda = c.ETAPAS_VENDA.includes(etapa);
    /* o CRM anota quando fechou (vindo de uma etapa de venda) e limpa "perdido" ao voltar a negociar */
    const crm = c.semCrm() ? null : Object.assign({}, k, c.ETAPAS_VENDA.includes(de) && !aVenda ? { fechado: h } : {}, etapa !== 'Perdido' ? { perdido: '', motivo: '' } : {}, aVenda && etapa !== 'Perdido' ? { contato: k.contato || h } : {}, etapa === 'Orçamento' && de === 'Novo contato' ? { enviado: h, contato: h } : {}); /* passou para Orçamento = mandou o orçamento hoje */
    db.lote([{ op: 'salvar', aba: 'TRABALHOS', registro: Object.assign({ ID: id, 'ETAPA': etapa }, crm ? { 'CRM': JSON.stringify(crm) } : {}) }].concat(aVenda ? semParcelas(j) : []));
    if (!aVenda) db.garantirFixas();
    render(false);
    if (!quieto) toast(`${j['CLIENTE']}: ${etapa}`, () => moverJob(id, de, true));
  }
  function etapaNaFicha(b) {
    document.querySelectorAll('#s2 .etapas [data-a=etapaJ]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('jE').value = b.dataset.v;
    if (b.dataset.id) moverJob(b.dataset.id, b.dataset.v);
  }
  /* troca só um pedaço da ficha (o que você digitou nos outros campos continua lá) */
  function refazJob(id, secoes) {
    const j = db.achar('TRABALHOS', id); if (!j) return;
    const f = { jVid: videosJob, jAnx: anexosJob, jLnk: linksJob, jRec: recebimentosJob };
    secoes.forEach(k => { const el = $(k); if (el) el.innerHTML = f[k](j); });
    ligarArquivosJob(j); render(false);
  }
  function ligarArquivosJob(j) {
    GRUPOS_ANX.forEach(([k, , , tipo]) => { const a = $('aArq-' + k); if (a) a.onchange = async ev => { const arq = ev.target.files[0]; ev.target.value = ''; if (!arq) return; const id = await anexar(j.ID, arq, { 'TIPO': tipo }); if (id) verAnexo(id, true); }; });
    /* comprovante de um pagamento que já está registrado: vai direto para ele, não registra de novo */
    document.querySelectorAll('#jRec input[data-lanc]').forEach(inp => { inp.onchange = async ev => { const arq = ev.target.files[0]; ev.target.value = ''; if (!arq) return;
      const l = c.lancs().find(x => x.id === inp.dataset.lanc); if (!l) return;
      const d = /^image\/(jpeg|png|webp)$|pdf/.test(arq.type) ? await dadosDoArquivo(arq) : {}, doBanco = /\bOF [0-9a-f-]{20,}/i.test(l.obs);
      const dia = d.data && !doBanco ? d.data : l.data; if (dia !== l.data) db.salvar('EXTRATO', { ID: l.id, 'DATA': dia });
      const id = await anexar(j.ID, arq, { 'TIPO': 'Comprovante', 'NOME': `Comprovante ${u.dm(dia)}`, 'VALOR': u.r2(Math.abs(l.valor)), 'DATA': dia, 'LANÇAMENTO': l.id });
      if (id) { toast(`Comprovante guardado no pagamento de ${u.brl(Math.abs(l.valor))}`); refazJob(j.ID, ['jAnx', 'jRec']); } }; });
    const r = $('rArq'); if (r) r.onchange = async ev => { const arq = ev.target.files[0]; $('rArqN').textContent = arq ? arq.name : 'Anexar comprovante'; if (!arq) return;
      const vazio = !u.num(val('rV')), d = await dadosDoArquivo(arq); if (d.valor && vazio) $('rV').value = String(d.valor.toFixed(2)).replace('.', ','); if (d.data && $('rDt')) $('rDt').value = d.data; if (d.banco && $('rB')) $('rB').value = d.banco;
      /* um botão só: comprovante com o valor lido já vira o recebimento (ou se junta ao que já estava registrado) */
      if (d.valor && vazio) { const bt = document.querySelector('#s2 [data-a=receber]'); if (bt) receber(j.ID, bt.dataset.sub); }
      else if (vazio) toast('Não consegui ler o valor: digite e toque em Registrar'); };
  }
  function mexerVideos(id, f) {
    const j = db.achar('TRABALHOS', id), vs = c.entregas(j);
    f(vs); db.salvar('TRABALHOS', { ID: id, 'ENTREGAS': c.textoEntregas(vs) }); refazJob(id, ['jVid']);
  }
  function addVideo(id) {
    const n = val('jNv').trim(); if (!n) { toast('Escreva o nome do vídeo'); return; }
    mexerVideos(id, vs => vs.push({ feito: false, nome: n }));
    const i = $('jNv'); if (i) i.focus();
  }
  /* foto vira JPEG de até ~1600px (fica leve); PDF e qualquer outro arquivo vão como estão, até 8 MB */
  const lerCru = (arq, tipo) => arq.size > 8e6 ? Promise.reject(new Error('O arquivo passa de 8 MB')) : new Promise((ok, erro) => { const rd = new FileReader(); rd.onerror = () => erro(new Error('Não consegui ler o arquivo')); rd.onload = () => ok({ dado: String(rd.result).replace(/^data:[^;,]*/, 'data:' + tipo), tipo }); rd.readAsDataURL(arq); });
  function lerArquivo(arq) {
    const ext = (arq.name.match(/\.([a-z0-9]+)$/i) || [])[1] || '', tipo = arq.type || { pdf: 'application/pdf', heic: 'image/heic', heif: 'image/heif', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext.toLowerCase()] || 'application/octet-stream';
    if (/pdf/.test(tipo)) return lerCru(arq, 'application/pdf');
    if (/^image\//.test(tipo)) return reduzirFoto(arq, 1600, 900000).then(dado => ({ dado, tipo: 'image/jpeg' })).catch(() => lerCru(arq, tipo)); /* foto que o navegador não abre (HEIC no PC): vai como está */
    return lerCru(arq, tipo);
  }
  async function anexar(trabalho, arq, extra) {
    const st = $('aSt'), diz = t => { if (st) { st.hidden = false; st.textContent = t; } };
    try {
      diz('Preparando o arquivo…');
      const { dado, tipo } = await lerArquivo(arq), id = db.novoId('ANEXOS');
      const mini = await miniaturaDe(dado, tipo);
      diz('Enviando…');
      await N.guardarArquivo(id, dado);
      arquivos[id] = dado;
      db.salvar('ANEXOS', Object.assign({ ID: id, 'TRABALHO': trabalho, 'NOME': arq.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || extra['TIPO'], 'DATA': u.hoje(), 'ARQUIVO': tipo, 'TAMANHO': dado.length, 'VALOR': '', 'LANÇAMENTO': '', 'MINIATURA': mini || '' }, extra));
      refazJob(trabalho, ['jAnx', 'jRec']); toast(`${extra['TIPO'] || 'Arquivo'} guardado`);
      return id;
    } catch (e) {
      diz(''); if (st) st.hidden = true;
      toast(e.semInternet ? 'Sem internet: o arquivo não foi. Tente de novo quando voltar.' : e.status === 404 ? 'Falta rodar a atualização no Supabase para guardar arquivos' : e.message || 'Não consegui guardar o arquivo');
      return null;
    }
  }
  async function receber(id, sub) {
    const j = db.achar('TRABALHOS', id), v = u.num(val('rV')), arq = $('rArq') && $('rArq').files[0];
    if (!(v > 0)) { toast('Digite o valor recebido'); return; }
    const data = val('rDt') || u.hoje(), desc = val('rD').trim() || 'pagamento';
    /* comprovante de um pagamento que já está no trabalho (mesmo valor, até 7 dias, sem comprovante): só guarda nele, não registra de novo */
    const ja = arq && c.recebimentos(j).find(l => Math.abs(l.valor - v) < 0.011 && Math.abs(new Date(l.data) - new Date(data)) <= 7 * 864e5 && !anexoDoLanc(l.id));
    const lid = ja ? ja.id : gravarRecebido(j, v, data, val('rB'), desc, sub);
    if (ja) toast(`Esse pagamento de ${u.brl(v)} já estava registrado: guardei o comprovante nele`); else { confete(innerWidth / 2, 200); toast(`Recebido ${u.brl(v)} de ${j['CLIENTE']}`); }
    if (arq) await anexar(id, arq, { 'TIPO': 'Comprovante', 'NOME': `Comprovante ${desc} ${u.dm(data)}`, 'VALOR': u.r2(v), 'DATA': data, 'LANÇAMENTO': lid });
    formJob(db.achar('TRABALHOS', id)); render(false);
  }
  /* grava o recebimento: a parcela prevista mais antiga vira ele (o que passar abate das próximas); devolve o id do lançamento */
  function gravarRecebido(j, v, data, banco, desc, sub) {
    const prev = c.parcelasPrevistas(j).sort((a, b) => a.data < b.data ? -1 : 1), ops = [];
    const pago = { 'DATA': data, 'BANCO': banco, 'DESCRIÇÃO': `${j['CLIENTE']} - ${desc}`, 'GRUPO': 'Renda', 'TIPO': 'conta', 'VALOR': u.r2(v), 'CATEGORIA': 'Darzan Produções', 'SUB-CATEGORIA': sub, 'STATUS': 'Pago', 'PARCELA': '' };
    let lid;
    /* o Pix já veio do banco: liga ele ao trabalho em vez de criar outra entrada (senão o ganho conta 2 vezes) */
    const ja = c.entradaSolta(v, data, banco);
    if (ja) {
      lid = ja.id; ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: ja.id, 'DESCRIÇÃO': pago['DESCRIÇÃO'], 'GRUPO': 'Renda', 'CATEGORIA': 'Darzan Produções', 'SUB-CATEGORIA': sub, 'OBS': [ja.obs.replace(/\s*·?\s*conferir\b/ig, '').replace(/^\s*·\s*/, '').trim(), `Trabalho ${j.ID} · Recebido pelo app`].filter(Boolean).join(' · ') } });
      ops.push(...abaterPrevistas(j, v));
    } else if (prev.length && v >= prev[0].valor - 0.005) {
      /* pagou a parcela (ou mais): a parcela prevista mais antiga vira este recebimento; o que passar, abate das próximas */
      lid = prev[0].id; ops.push({ op: 'salvar', aba: 'EXTRATO', registro: Object.assign({ ID: lid, 'OBS': `Trabalho ${j.ID} · venc. ${prev[0].data} · Recebido pelo app` }, pago) });
      let sobra = u.r2(v - prev[0].valor);
      prev.slice(1).forEach(p => { if (sobra < 0.01) return; if (sobra >= p.valor - 0.005) { ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: p.id, 'STATUS': 'Cancelado' } }); sobra = u.r2(sobra - p.valor); } else { ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: p.id, 'VALOR': u.r2(p.valor - sobra) } }); sobra = 0; } });
    } else {
      /* pagou só um pedaço: entra o que veio e a parcela prevista diminui */
      lid = db.novoId('EXTRATO'); ops.push({ op: 'salvar', aba: 'EXTRATO', registro: Object.assign({ ID: lid, 'OBS': `Trabalho ${j.ID} · Recebido pelo app` }, pago) });
      if (prev.length) ops.push({ op: 'salvar', aba: 'EXTRATO', registro: { ID: prev[0].id, 'VALOR': u.r2(prev[0].valor - v) } });
    }
    db.lote(ops);
    return lid;
  }
  /* ficha do anexo: vê, abre em tela cheia, compartilha/salva e ajusta nome, tipo, valor e de qual recebimento é */
  const dadoDe = async id => arquivos[id] || (arquivos[id] = await N.arquivo(id));
  /* miniatura: JPEG de até 360 px da foto ou da 1ª página do PDF (sem ela, a lista mostra um ícone) */
  async function miniaturaDe(dado, tipo) {
    try {
      let cv;
      if (/pdf/.test(tipo)) { const doc = await (await carregarPdfjs()).getDocument({ data: bytesDe(dado), isEvalSupported: false }).promise, pg = await doc.getPage(1), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 360 / Math.max(v1.width, v1.height) });
        cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: g, viewport: vp }).promise; doc.destroy(); }
      else if (/^image\//.test(tipo)) { const img = new Image(); img.src = dado; await img.decode(); const k = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight)); cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); }
      else return '';
      const m = cv.toDataURL('image/jpeg', 0.7); return m.length < 120000 ? m : '';
    } catch (e) { return ''; }
  }
  const bytesDe = dado => { const bin = atob(dado.split(',')[1] || ''), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; };
  async function verAnexo(id, novo) {
    const x = db.achar('ANEXOS', id); if (!x) return;
    const j = db.achar('TRABALHOS', x['TRABALHO']), recs = j ? c.recebimentos(j) : [], pdf = /pdf/.test(x['ARQUIVO']), img = /^image\//.test(x['ARQUIVO']);
    abrir(`<h3 style="margin:0 0 4px">${u.esc(x['NOME'] || x['TIPO'])}</h3><p class="c-muted" style="margin:0 0 12px;font-size:.86rem">${[j ? j['CLIENTE'] : '', x['TIPO'], x['DATA'] ? u.dm(String(x['DATA'])) : '', tipoArq(x['ARQUIVO'])].filter(Boolean).map(u.esc).join(' · ')}</p>
      ${novo ? `<p class="aviso ok-av">${u.svg('circle-check')} Guardado no trabalho. Confira o nome e, se for comprovante, o valor e de qual recebimento é.</p>` : ''}
      <button type="button" class="xver" id="xVer" data-a="telaX" data-id="${u.esc(x.ID)}" aria-label="Abrir em tela cheia"><p class="c-muted">Abrindo…</p></button>
      <div class="grid2" style="margin-top:10px"><button type="button" class="btn2" data-a="telaX" data-id="${u.esc(x.ID)}">${u.svg('eye')}Tela cheia</button><button type="button" class="btn2" data-a="shareX" data-id="${u.esc(x.ID)}">${u.svg('upload')}Compartilhar</button></div>
      <div class="jsec"><h4>${u.svg('pencil')} Sobre o arquivo</h4></div>
      ${campo('Nome', `<input class="txt" id="xN" value="${u.esc(x['NOME'] || '')}">`)}
      <div class="grid2">${campo('Tipo', `<select class="txt" id="xT">${opts(Object.keys(TIPOANX), x['TIPO'] || 'Outro')}</select>`)}${campo('Valor (se for comprovante)', `<input class="txt num" id="xV" inputmode="decimal" value="${u.esc(c.num(x['VALOR']) ? String(c.num(x['VALOR']).toFixed(2)).replace('.', ',') : '')}" placeholder="R$ 0,00">`)}</div>
      ${recs.length ? campo('É o comprovante de qual recebimento?', `<select class="txt" id="xL">${opts([['', 'Nenhum']].concat(recs.map(l => [l.id, `${u.dm(l.data)} · ${u.brl(l.valor)} · ${l.desc}`])), x['LANÇAMENTO'] || '')}</select>`) : ''}
      <div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarX" data-id="${u.esc(x.ID)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>
      <button type="button" class="btn2" data-a="editJ" data-id="${u.esc(x['TRABALHO'])}" style="width:100%;margin-top:10px">${u.svg('chevron-left')}Voltar para ${u.esc(j ? j['CLIENTE'] : 'o trabalho')}</button>`,
      () => {
        const v = u.num(val('xV')), lid = val('xL'), l = lid && recs.find(r => r.id === lid);
        db.salvar('ANEXOS', { ID: id, 'NOME': val('xN').trim() || x['TIPO'], 'TIPO': val('xT'), 'VALOR': v > 0 ? u.r2(v) : l ? l.valor : '', 'LANÇAMENTO': lid || '', 'DATA': l ? l.data : x['DATA'] });
        toast('Arquivo atualizado'); if (j) formJob(db.achar('TRABALHOS', j.ID)); else fechar(); render(false);
      }, true);
    let dado = null;
    try { dado = await dadoDe(id); } catch (e) { dado = null; }
    const el = $('xVer'); if (!el || el.closest('#s2') !== $('s2')) return;
    if (!dado) { el.innerHTML = `<p class="aviso">Não consegui abrir agora (sem internet?). Toque para tentar de novo.</p>`; return; }
    if (!x['MINIATURA']) miniaturaDe(dado, x['ARQUIVO']).then(m => { if (m) db.salvar('ANEXOS', { ID: id, 'MINIATURA': m }); }).catch(() => { }); /* anexo antigo ganha a miniatura */
    if (img) { el.innerHTML = `<img src="${u.esc(u.dadoSeguro(dado))}" alt="${u.esc(x['NOME'] || 'comprovante')}">`; return; }
    if (!pdf) { el.innerHTML = `<div class="xarq">${u.svg('file-text')}<span>Este tipo de arquivo não abre aqui. Use “Compartilhar” para abrir em outro app ou salvar.</span></div>`; return; }
    try {
      const doc = await (await carregarPdfjs()).getDocument({ data: bytesDe(dado), isEvalSupported: false }).promise, pg = await doc.getPage(1), v1 = pg.getViewport({ scale: 1 });
      const vp = pg.getViewport({ scale: Math.min(2, ((el.clientWidth || 340) * (devicePixelRatio || 1)) / v1.width) }), cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = vp.height; await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      if (!$('xVer')) return;
      el.innerHTML = ''; el.appendChild(cv);
      el.insertAdjacentHTML('beforeend', `<span class="xpag">${doc.numPages > 1 ? `Página 1 de ${doc.numPages} · ` : ''}toque para abrir em tela cheia</span>`);
    } catch (e) { el.innerHTML = `<div class="xarq">${u.svg('file-text')}<span>PDF · toque em “Tela cheia” ou “Compartilhar” para ver.</span></div>`; }
  }
  /* tela cheia: todas as páginas, com zoom (botões ou dois toques) */
  let visor = null;
  async function telaCheia(id) {
    const x = db.achar('ANEXOS', id); if (!x) return;
    fecharVisor();
    visor = document.createElement('div'); visor.className = 'visor'; visor.id = 'visor'; visor.dataset.zoom = '1';
    visor.innerHTML = `<div class="vbar"><button type="button" data-a="fecharVisor" aria-label="Fechar">${u.svg('x')}</button><b>${u.esc(x['NOME'] || x['TIPO'])}</b><button type="button" data-a="zoomV" data-v="-1" aria-label="Diminuir">${u.svg('minus')}</button><button type="button" data-a="zoomV" data-v="1" aria-label="Aumentar">${u.svg('plus')}</button><button type="button" data-a="shareX" data-id="${u.esc(x.ID)}" aria-label="Compartilhar">${u.svg('upload')}</button></div><div class="vpg" id="vPg"><p class="c-muted">Abrindo…</p></div>`;
    document.body.appendChild(visor); document.body.classList.add('com-visor');
    const box = $('vPg');
    box.addEventListener('dblclick', () => zoomVisor(visor.dataset.zoom === '1' ? 1 : -9));
    let dado; try { dado = await dadoDe(id); } catch (e) { dado = null; }
    if (!visor || !box.isConnected) return;
    if (!dado) { box.innerHTML = '<p class="aviso">Não consegui abrir agora (sem internet?).</p>'; return; }
    if (/^image\//.test(x['ARQUIVO'])) { box.innerHTML = `<img src="${u.esc(u.dadoSeguro(dado))}" alt="">`; return; }
    if (!/pdf/.test(x['ARQUIVO'])) { box.innerHTML = '<p class="aviso">Este tipo de arquivo não abre aqui. Use o botão de compartilhar.</p>'; return; }
    try {
      const doc = await (await carregarPdfjs()).getDocument({ data: bytesDe(dado), isEvalSupported: false }).promise; box.innerHTML = '';
      for (let i = 1; i <= Math.min(doc.numPages, 40); i++) {
        if (!box.isConnected) return;
        const pg = await doc.getPage(i), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(3, (innerWidth * (devicePixelRatio || 1) * 1.6) / v1.width) });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height; cv.setAttribute('aria-label', `Página ${i} de ${doc.numPages}`);
        box.appendChild(cv); await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }
    } catch (e) { box.innerHTML = '<p class="aviso">Não consegui desenhar o PDF. Use o botão de compartilhar para abrir em outro app.</p>'; }
  }
  function zoomVisor(d) {
    if (!visor) return;
    const box = $('vPg'), z0 = +visor.dataset.zoom, z = Math.max(1, Math.min(3, z0 + d * .5)), cx = (box.scrollLeft + box.clientWidth / 2) / z0, cy = (box.scrollTop + box.clientHeight / 2) / z0;
    visor.dataset.zoom = String(z); box.style.setProperty('--z', z);
    box.scrollLeft = cx * z - box.clientWidth / 2; box.scrollTop = cy * z - box.clientHeight / 2; /* o zoom mantém o mesmo ponto no meio da tela */
  }
  function fecharVisor() { if (visor) { visor.remove(); visor = null; } document.body.classList.remove('com-visor'); }
  const EXT = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/heic': '.heic', 'image/webp': '.webp' };
  async function compartilharAnexo(id) {
    const x = db.achar('ANEXOS', id); if (!x) return;
    let dado; try { dado = await dadoDe(id); } catch (e) { dado = null; }
    if (!dado) { toast('Não consegui pegar o arquivo agora (sem internet?)'); return; }
    /* foto e PDF vão com o tipo certo; qualquer outro arquivo vai como "arquivo" (o navegador não abre como página) */
    const tipo = /^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf)$/.test(x['ARQUIVO']) ? x['ARQUIVO'] : 'application/octet-stream', nome = String(x['NOME'] || 'arquivo').replace(/[\\/:*?"<>|]+/g, ' ').trim() + (EXT[tipo] || ''), blob = new Blob([bytesDe(dado)], { type: tipo });
    try { const arq = new File([blob], nome, { type: tipo }); if (navigator.canShare && navigator.canShare({ files: [arq] })) { await navigator.share({ files: [arq], title: nome }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  /* leitor de PDF (pdf.js), carregado só na primeira vez que abrir um PDF */
  const PDFJS = 'vendor/pdfjs/'; /* pdf.js 3.11.174 guardado no próprio app (veja vendor/pdfjs/LEIA-ME.md) */
  let pdfjs = null;
  const carregarPdfjs = () => pdfjs || (pdfjs = new Promise((ok, erro) => {
    const sc = document.createElement('script'); sc.src = PDFJS + 'pdf.min.js';
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
    sc.onerror = () => { pdfjs = null; erro(new Error('leitor de PDF não carregou')); };
    document.head.appendChild(sc);
  }));
  /* excluir o trabalho leva junto os comprovantes e contratos dele (LGPD: não fica documento de cliente esquecido) */
  function apagarJob(id, botao) {
    const xs = c.anexos({ ID: id }), parc = semParcelas(db.achar('TRABALHOS', id) || { ID: id });
    if (!xs.length && !parc.length) return apagarSimples('TRABALHOS', id, botao, 'Trabalho excluído');
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + (xs.length ? `Toque de novo: apaga também ${xs.length} ${xs.length > 1 ? 'arquivos' : 'arquivo'}` : 'Toque de novo para excluir (e as parcelas a receber)'); return; }
    db.lote([{ op: 'apagar', aba: 'TRABALHOS', id }].concat(xs.map(x => ({ op: 'apagar', aba: 'ANEXOS', id: x.ID })), parc));
    xs.forEach(x => { delete arquivos[x.ID]; });
    fechar(); render(false); toast(xs.length ? `Trabalho e ${xs.length} ${xs.length > 1 ? 'arquivos excluídos' : 'arquivo excluído'}` : 'Trabalho excluído');
  }
  function apagarAnexo(id, botao) {
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + 'Toque de novo para excluir'; return; }
    const x = db.achar('ANEXOS', id); db.apagar('ANEXOS', id); delete arquivos[id];
    fecharVisor(); toast('Arquivo excluído'); if (x) formJob(db.achar('TRABALHOS', x['TRABALHO'])); render(false);
  }

  /* ---------- tarefas ---------- */
  function alternarTarefa(id, botao) {
    const t = c.tarefas().find(x => x.id === id); if (!t) return;
    const [tipo, a, b] = id.split(':');
    if (tipo === 'w') { ligarPagamento('', a); return; }
    if (tipo === 'v') { const j = db.achar('TRABALHOS', a), antes = c.crm(j).contato; crmSalvar(a, { contato: u.hoje() }); if (botao) { const r = botao.getBoundingClientRect(); confete(r.left + r.width / 2, r.top + r.height / 2); }
      setTimeout(() => render(false), 300); toast(`Anotado: você chamou ${c.primeiroNome(j)} hoje`, () => { crmSalvar(a, { contato: antes }); render(false); }); return; } /* dias a receber: só fica feito quando liga o pagamento aos dias */
    if (tipo === 'l') {
      /* pagou/recebeu: a data passa a ser hoje (o saldo do banco conta a partir de quando o dinheiro mexeu) e o vencimento fica anotado */
      const l = db.achar('EXTRATO', a), venc = (String(l['OBS'] || '').match(/venc\. (\d{4}-\d{2}-\d{2})/) || [])[1];
      const obs = String(l['OBS'] || '').replace(/\s*·?\s*(Pago|Recebido) pelo app/g, '').replace(/\s*·?\s*venc\. \d{4}-\d{2}-\d{2}/g, '').replace(/^\s*·\s*/, '');
      if (t.feita) db.salvar('EXTRATO', { ID: a, 'STATUS': 'Previsto', 'DATA': venc || l['DATA'], 'OBS': obs });
      else db.salvar('EXTRATO', { ID: a, 'STATUS': 'Pago', 'DATA': u.hoje(), 'OBS': [obs, `venc. ${String(l['DATA']).slice(0, 10)}`, t.grupo === 'receber' ? 'Recebido pelo app' : 'Pago pelo app'].filter(Boolean).join(' · ') });
    } else if (tipo === 'f') {
      const pg = c.pagFatura(a, b);
      if (pg) db.apagar('EXTRATO', pg.id);
      else db.salvar('EXTRATO', { 'DATA': u.hoje(), 'BANCO': c.contaQuePaga(a), 'DESCRIÇÃO': `Pagamento fatura ${a} (${u.nomeMes(b).toLowerCase()})`, 'GRUPO': 'Transferência', 'TIPO': 'conta', 'VALOR': -t.valor, 'CATEGORIA': 'Transferência', 'SUB-CATEGORIA': 'Pagamento de fatura', 'STATUS': 'Pago', 'PARCELA': '', 'OBS': `Fatura ${a} ${b}` });
    } else {
      db.salvar('TAREFAS', { ID: a, 'FEITA': !t.feita });
    }
    setTimeout(() => render(false), t.feita ? 0 : 200);
    if (!t.feita) toast(`Feito: ${t.titulo}`, () => { alternarTarefa(id); });
  }
  function formTarefa(t) {
    const ed = !!t;
    abrir(`<h3 style="margin:0 0 12px">${ed ? 'Editar tarefa' : 'Nova tarefa'}</h3>
      ${campo('O que precisa fazer', `<input class="txt" id="tT" required value="${u.esc(t ? t['TAREFA'] : '')}" placeholder="Ex.: pagar o Igor, mandar orçamento">`)}
      <div class="grid2">${campo('Quando', `<input class="txt" id="tD" type="date" value="${u.esc(t ? String(t['DATA'] || '') : u.hoje())}">`)}${campo('Valor (se tiver)', `<input class="txt num" id="tV" inputmode="decimal" value="${u.esc(t && t['VALOR'] !== '' ? String(c.num(t['VALOR']).toFixed(2)).replace('.', ',') : '')}" placeholder="R$ 0,00">`)}</div>
      ${campo('Tipo', `<select class="txt" id="tY">${opts(['Conta', 'Darzan', 'Pessoal'], t ? t['TIPO'] : 'Pessoal')}</select>`)}
      ${campo('Anotação', `<input class="txt" id="tO" value="${u.esc(t ? t['OBS'] || '' : '')}">`)}
      ${ed ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarT" data-id="${u.esc(t.ID)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Criar tarefa</button>'}`,
      () => { const n = val('tT').trim(); if (!n) return false; db.salvar('TAREFAS', Object.assign(t ? { ID: t.ID } : { 'FEITA': false }, { 'TAREFA': n, 'DATA': val('tD'), 'VALOR': val('tV') ? u.r2(u.num(val('tV'))) : '', 'TIPO': val('tY'), 'OBS': val('tO') })); fechar(); render(false); toast(t ? 'Tarefa atualizada' : 'Tarefa criada'); });
  }

  /* ---------- bancos, cartões, metas ---------- */
  function formConferir(banco) {
    const subs = c.contas().filter(x => x['BANCO'] === banco);
    abrir(`<h3 style="margin:0 0 4px">Conferir ${u.esc(banco)}</h3><p class="c-muted" style="margin:0 0 6px;font-size:.88rem">Abra o app do ${u.esc(banco)} e digite o saldo que aparece lá agora.${subs.some(x => String(x['CONTA']).toLowerCase() !== 'conta') ? (c.mostraLiquido(banco) ? ' Nas caixinhas, o valor que aparece no app já é o <b>líquido</b>: é esse mesmo.' : ' Nas caixinhas, use o valor <b>bruto</b> (o maior, antes do imposto).') : ''}</p>
      ${subs.map((x, i) => { const v = c.saldo(x); return campo(u.esc(x['CONTA']), `<input class="txt num" id="cf${i}" inputmode="decimal" data-calc="${v == null ? '' : v}" value="${u.esc(v == null ? '' : String(v.toFixed(2)).replace('.', ','))}" placeholder="R$ 0,00"><div class="diff" id="df${i}">${v == null ? '' : `O app calculou ${u.brl(v)}`}</div>`); }).join('')}
      <button class="save" type="submit">Salvar conferência</button>`,
      () => {
        let aj = 0; const ops = [];
        subs.forEach((x, i) => { const raw = val('cf' + i).trim(); if (!raw) return; const nv = u.num(raw), old = c.saldo(x); if (old != null) aj += nv - old; ops.push({ op: 'salvar', aba: 'CONTAS', registro: { ID: x.ID, 'SALDO CONFERIDO': u.r2(nv), 'DATA DA CONFERÊNCIA': u.hoje() } }); });
        if (ops.length) db.lote(ops); fechar(); render(false); toast(Math.abs(aj) >= .01 ? `Conferido. Diferença de ${u.brl(aj)} em relação ao que o app tinha.` : `${banco} conferido: bateu certinho.`);
      });
    subs.forEach((x, i) => { const inp = $('cf' + i); inp.addEventListener('input', () => { const calc = inp.dataset.calc, el = $('df' + i); if (calc === '') return; const d = u.num(inp.value) - (+calc); el.innerHTML = Math.abs(d) < .01 ? '<span class="okc">Bateu certinho</span>' : `<span class="oldc">Diferença de ${u.brl(d)}</span>`; }); });
  }
  function formCaixinha(banco) {
    abrir(`<h3 style="margin:0 0 12px">Nova caixinha no ${u.esc(banco)}</h3>${campo('Nome', `<input class="txt" id="xN" required placeholder="Ex.: Caixinha Viagem">`)}<div class="grid2">${campo('Saldo hoje', `<input class="txt num" id="xV" inputmode="decimal" placeholder="R$ 0,00">`)}${campo('Para quê', `<input class="txt" id="xP" placeholder="opcional">`)}</div><button class="save" type="submit">Criar</button>`,
      () => { const n = val('xN').trim(); if (!n) return false; db.salvar('CONTAS', { 'BANCO': banco, 'CONTA': /^caixinha/i.test(n) ? n : 'Caixinha ' + n, 'SALDO CONFERIDO': val('xV') ? u.r2(u.num(val('xV'))) : '', 'DATA DA CONFERÊNCIA': val('xV') ? u.hoje() : '', 'PARA QUÊ': val('xP'), 'OBS': '' }); fechar(); render(false); toast('Caixinha criada'); });
  }
  function formCartao(nome) {
    const k = c.cartao(nome);
    abrir(`<h3 style="margin:0 0 12px">Cartão ${u.esc(nome)}</h3><div class="grid2">${campo('Fecha dia', `<input class="txt num" id="kF" inputmode="numeric" value="${u.esc(k['FECHA DIA'] || '')}">`)}${campo('Vence dia', `<input class="txt num" id="kV" inputmode="numeric" value="${u.esc(k['VENCE DIA'] || '')}" placeholder="ex.: 14">`)}</div><div class="grid2">${campo('Limite', `<input class="txt num" id="kL" inputmode="decimal" value="${u.esc(k['LIMITE'] !== '' ? String(c.num(k['LIMITE'])) : '')}">`)}${campo('Pago pela conta', `<select class="txt" id="kP">${opts(c.BANCOS.filter(b => b !== 'Não informado').map(b => [b + ' · Conta', b]), String(k['PAGA PELA CONTA'] || nome + ' · Conta'))}</select>`)}</div><button class="save" type="submit">Salvar</button>`,
      () => { db.salvar('CARTOES', { ID: k.ID, 'FECHA DIA': parseInt(val('kF'), 10) || '', 'VENCE DIA': parseInt(val('kV'), 10) || '', 'LIMITE': u.num(val('kL')) || '', 'PAGA PELA CONTA': val('kP') }); fechar(); render(false); toast('Cartão atualizado'); });
  }
  /* Distribuir nas metas (pedido do João, 10/12): digitou quanto separou, o app divide pela porcentagem de cada meta (guardada na meta)
     e soma no "Já separado" de cada uma. Não cria nada no banco (o dinheiro de verdade continua na caixinha "Onde está") */
  function formDistribuir() {
    const ms = c.metas(), livres = ms.filter(g => c.pctDaCaixinha(g) == null), fixas = ms.filter(g => c.pctDaCaixinha(g) != null);
    abrir(`<h3 style="margin:0 0 6px">Distribuir nas metas</h3><p class="c-muted" style="margin:0 0 14px;font-size:.86rem">Digite quanto você separou. O app divide pela porcentagem de cada meta e soma no “Já separado”. A porcentagem fica guardada para a próxima vez.</p>
      ${campo('Quanto você separou', `<input class="txt num" id="dV" inputmode="decimal" placeholder="R$ 0,00">`)}
      <div class="dist">${livres.map(g => `<div class="dist-l"><span><b>${u.esc(g['META'])}</b><small>${u.esc(g['ONDE ESTÁ'] ? 'em ' + g['ONDE ESTÁ'] : 'sem caixinha')}</small></span><label class="dist-p"><input class="txt num" data-dp="${u.esc(g.ID)}" inputmode="decimal" value="${c.pctDistribui(g) || ''}" placeholder="0" aria-label="Porcentagem para ${u.esc(g['META'])}"><i>%</i></label><b class="num dist-v" data-dv="${u.esc(g.ID)}">R$ 0,00</b></div>`).join('')}</div>
      <p class="dist-livre" id="dLivre"></p>
      ${fixas.length ? `<p class="aviso" style="margin-top:12px">${fixas.map(g => `<b>${u.esc(g['META'])}</b> já é automática: ${u.r2(c.pctDaCaixinha(g) * 100)}% da ${u.esc(g['ONDE ESTÁ'])}`).join('<br>')}. Para ela, é só pôr o dinheiro na caixinha.</p>` : ''}
      <button class="save" type="submit">Distribuir</button>`,
      () => {
        const v = u.num(val('dV')), pcts = Object.fromEntries([...document.querySelectorAll('[data-dp]')].map(i => [i.dataset.dp, u.num(i.value)])), r = c.distribuir(v, pcts);
        if (r.soma > 100.001) { toast('As porcentagens passam de 100%'); return false; }
        const antes = ms.map(g => ({ ID: g.ID, 'JÁ GUARDADO': g['JÁ GUARDADO'], 'OBS': g['OBS'] || '' }));
        const ops = livres.map(g => { const p = pcts[g.ID] || 0, add = (r.por.find(x => x[0] === g.ID) || [, 0])[1];
          const ob = String(g['OBS'] || '').replace(/\s*·?\s*Recebe \d+(?:[.,]\d+)?\s*%/i, '').replace(/^\s*·\s*/, '').trim();
          return { op: 'salvar', aba: 'METAS', registro: { ID: g.ID, 'JÁ GUARDADO': u.r2(c.num(g['JÁ GUARDADO']) + add), 'OBS': [p > 0 ? `Recebe ${String(p).replace('.', ',')}%` : '', ob].filter(Boolean).join(' · ') } }; });
        db.lote(ops); fechar(); render(false);
        toast(v > 0 ? `Distribuído: ${r.por.map(([id, x]) => `${(ms.find(g => g.ID === id) || {})['META']} ${u.brl(x)}`).join(', ')}${r.livre > 0.004 ? ` · livre ${u.brl(r.livre)}` : ''}` : 'Porcentagens guardadas',
          () => { db.lote(antes.map(x => ({ op: 'salvar', aba: 'METAS', registro: x }))); render(false); });
      });
    const conta = () => { const v = u.num(val('dV')), pcts = Object.fromEntries([...document.querySelectorAll('[data-dp]')].map(i => [i.dataset.dp, u.num(i.value)])), r = c.distribuir(v, pcts);
      document.querySelectorAll('[data-dv]').forEach(el => { el.textContent = u.brl((r.por.find(x => x[0] === el.dataset.dv) || [, 0])[1]); });
      $('dLivre').innerHTML = r.soma > 100.001 ? `<b class="c-out">As porcentagens somam ${String(u.r2(r.soma)).replace('.', ',')}%: passa de 100%</b>` : `Fica livre (sem meta): <b class="num">${u.brl(r.livre)}</b> · ${String(u.r2(100 - r.soma)).replace('.', ',')}%`; };
    document.querySelectorAll('#dV,[data-dp]').forEach(i => i.addEventListener('input', conta)); conta();
  }
  function formMeta(g) {
    abrir(`<h3 style="margin:0 0 12px">${g ? 'Editar meta' : 'Nova meta'}</h3>${campo('Meta', `<input class="txt" id="gN" required value="${u.esc(g ? g['META'] : '')}" placeholder="Ex.: Viagem Chile">`)}<div class="grid2">${campo('Valor alvo', `<input class="txt num" id="gA" inputmode="decimal" value="${u.esc(g ? String(c.num(g['VALOR ALVO'])) : '')}">`)}${campo('Já separado (começo)', `<input class="txt num" id="gJ" inputmode="decimal" value="${u.esc(g ? String(c.num(g['JÁ GUARDADO'])) : '')}">`)}</div><div class="grid2">${campo('Onde está (caixinha)', `<select class="txt" id="gO">${opts([['', '—']].concat(c.caixinhas().map(x => [x['CONTA'], x['CONTA']])), g ? g['ONDE ESTÁ'] : '')}</select>`)}${campo('Prazo', `<input class="txt" id="gP" type="date" value="${u.esc(g ? String(g['PRAZO'] || '') : '')}">`)}</div>${campo('Parte fixa da caixinha (%)', `<input class="txt num" id="gPc" inputmode="decimal" placeholder="Ex.: 70 (vazio = usa o que você guardou)" value="${g && c.pctDaCaixinha(g) != null ? u.r2(c.pctDaCaixinha(g) * 100) : ''}">`)}
      ${g ? `<div class="acoes"><button type="button" class="btn2 perigo" data-a="apagarM" data-id="${u.esc(g.ID)}">${u.svg('trash-2')}Excluir</button><button class="save" type="submit">Salvar</button></div>` : '<button class="save" type="submit">Criar meta</button>'}`,
      () => { const n = val('gN').trim(); if (!n) return false; db.salvar('METAS', Object.assign(g ? { ID: g.ID } : {}, { 'META': n, 'VALOR ALVO': u.num(val('gA')), 'JÁ GUARDADO': u.num(val('gJ')), 'ONDE ESTÁ': val('gO'), 'PRAZO': val('gP'), 'OBS': (() => { const ob = String(g ? g['OBS'] || '' : '').replace(/\s*(· )?\d+(?:[.,]\d+)?\s*% da caixinha/i, '').replace(/^ · /, '').trim(), p = u.num(val('gPc')); return p > 0 ? [`${p}% da caixinha`, ob].filter(Boolean).join(' · ') : ob; })() })); fechar(); render(false); toast('Meta salva'); });
  }
  function apagarSimples(aba, id, botao, msg) {
    if (botao.dataset.certeza !== '1') { botao.dataset.certeza = '1'; botao.innerHTML = u.svg('trash-2') + 'Toque de novo para excluir'; return; }
    const copia = Object.assign({}, db.achar(aba, id));
    db.apagar(aba, id); fechar(); render(false); toast(msg, () => { db.salvar(aba, copia); render(false); });
  }

  /* ================= efeitos ================= */
  function toast(t, desfazer, rotulo = 'Desfazer') {
    const el = $('toast'); el.hidden = true; void el.offsetWidth;
    el.innerHTML = `<span>${u.esc(t)}</span>${desfazer ? `<button type="button" class="ub">${u.esc(rotulo)}</button>` : ''}`; el.hidden = false;
    if (desfazer) el.querySelector('.ub').onclick = () => { el.hidden = true; desfazer(); };
    clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, desfazer ? 6500 : 3000);
  }
  A.toast = toast;
  const fx = () => $('fx');
  let parts = [], raf = 0;
  function confete(x, y) {
    if (RM) return; const cv = fx(), ctx = cv.getContext('2d'); cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const cores = ['#ffd36b', '#5fe0a1', '#8fb0ff', '#ff8fb0', '#c4a5ff', '#ffffff'];
    for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 6; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5, s: 4 + Math.random() * 5, c: cores[i % cores.length], r: Math.random() * 6, vr: (Math.random() - .5) * .4, vida: 1 }); }
    const passo = () => { ctx.clearRect(0, 0, innerWidth, innerHeight); parts.forEach(p => { p.vy += .28; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vida -= .013; ctx.save(); ctx.globalAlpha = Math.max(p.vida, 0); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); ctx.restore(); }); parts = parts.filter(p => p.vida > 0 && p.y < innerHeight + 20); raf = parts.length ? requestAnimationFrame(passo) : 0; if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight); };
    if (!raf) raf = requestAnimationFrame(passo);
  }
  function xpVoa(x, y, v) { if (!v) return; const el = document.createElement('div'); el.className = 'xpfly'; el.textContent = `+${v} XP`; el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el); setTimeout(() => el.remove(), 1400); }
  function animar(raiz) {
    if (RM) { raiz.querySelectorAll('.rg').forEach(k => k.style.strokeDashoffset = k.dataset.off); return; }
    let n = 0; raiz.querySelectorAll('#view .hero,#view .panel,#view .gcard,#view .act,#view .inc,#view .tk,#view .goal,#view .eq,#view .kpi,#view .job,#view .bank,#view .tips li,#view .sec-h,#view .bignum,#view .miniplayer').forEach(el => { el.classList.add('rise'); el.style.setProperty('--rd', Math.min(n++ * .035, .7) + 's'); });
    raiz.querySelectorAll('[data-cnt]').forEach(el => { const to = +el.dataset.cnt, fmt = el.dataset.fmt, t0 = performance.now(), f = v => fmt === 'big' ? u.big(v) : fmt === 'k0' ? u.k0(v) : u.brl(v); const passo = t => { const p = Math.min((t - t0) / 900, 1), e = 1 - Math.pow(1 - p, 4); el.innerHTML = f(to * e); if (p < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); });
    requestAnimationFrame(() => requestAnimationFrame(() => raiz.querySelectorAll('.rg').forEach(k => { k.style.transition = 'stroke-dashoffset 1.3s cubic-bezier(.2,.8,.2,1)'; k.style.strokeDashoffset = k.dataset.off; })));
  }

  /* ================= navegação ================= */
  const TABS = [['inicio', 'Início', 'house'], ['trabalhos', 'Trabalhos', 'clapperboard'], ['tarefas', 'Agenda', 'calendar-days'], ['equip', 'Equipamentos', 'camera'], ['fin', 'Finanças', 'wallet']];
  function nav() {
    const urg = c.urgentes();
    $('tabbar').innerHTML = TABS.map(([k, n, i]) => k === 'tarefas' ? `<button class="tab mid" type="button" data-a="go" data-v="tarefas" ${ui.view === k ? 'aria-current="page"' : ''}><span class="orb">${u.svg(i)}</span>${urg ? `<span class="cnt">${urg}</span>` : ''}<span>${n}</span></button>` : `<button class="tab" type="button" data-a="go" data-v="${u.esc(k)}" ${ui.view === k ? 'aria-current="page"' : ''}>${u.svg(i)}<span>${n}</span></button>`).join('');
    ajustarAbas();
    const nov = c.novidades().novas.length;
    $('snav').innerHTML = TABS.map(([k, n, i]) => `<button type="button" data-a="go" data-v="${u.esc(k)}" ${ui.view === k ? 'aria-current="page"' : ''}>${u.svg(i)}${n}${k === 'tarefas' && urg ? `<span class="cnt">${urg}</span>` : ''}</button>`).join('') + `<div class="sep"></div><button type="button" data-a="novidades">${u.svg('bell')}Novidades do banco${nov ? `<span class="cnt">${nov}</span>` : ''}</button><button type="button" data-a="irRel" data-v="mes">${u.svg('chart-column')}Relatórios</button><button type="button" data-a="ocultar">${u.svg(ui.oculto ? 'eye-off' : 'eye')}${ui.oculto ? 'Mostrar valores' : 'Esconder valores'}</button><button type="button" data-a="conta">${u.svg('user')}Sua conta</button>`;
    $('sbrand').innerHTML = `<div class="ringw">${foto()}</div><div><b>João Darzan</b><span>Finanças e Darzan Produções</span></div>`;
    $('fabwrap').hidden = ui.view === 'inicio' || (ui.view === 'fin' && ui.fseg === 'revisar');
  }
  function render(anim = true) {
    lembrarNav(); nav();
    const v = $('view');
    v.innerHTML = (R[ui.view] || R.inicio)();
    /* fileira de abas mais larga que a tela: a aba escolhida fica à vista */
    v.querySelectorAll('.seg').forEach(sg => { const b = sg.querySelector('[aria-pressed="true"]'); if (b && b.offsetLeft + b.offsetWidth > sg.clientWidth) sg.scrollLeft = b.offsetLeft + b.offsetWidth - sg.clientWidth + 6; });
    if (DEPOIS[ui.view]) DEPOIS[ui.view]();
    corDoTopo();
    if (anim) animar(document); else v.querySelectorAll('.rg').forEach(k => k.style.strokeDashoffset = k.dataset.off);
  }
  A.render = render;
  function go(v) { ui.view = v; render(); scrollTo({ top: 0 }); }
  /* ---------- voltar: o app lembra por onde você passou (aba, seção, filtro) e volta um passo de cada vez.
     O "voltar" do celular (Android) fecha primeiro a janela aberta; depois volta a tela */
  const pilha = [];
  let navAnt = null;
  const navAgora = () => ({ view: ui.view, fseg: ui.fseg, rseg: ui.rseg, jseg: ui.jseg, agseg: ui.agseg, filtro: ui.filtro, cartao: ui.cartao });
  function lembrarNav() {
    const n = navAgora();
    if (n.view === 'inicio') { pilha.length = 0; navAnt = n; return; } /* chegou no início: o caminho recomeça daqui */
    if (navAnt && JSON.stringify(n) !== JSON.stringify(navAnt)) { pilha.push(navAnt); try { if (pilha.length > 40) { pilha.shift(); history.replaceState({ df: 1 }, ''); } else history.pushState({ df: 1 }, ''); } catch (e) { /* sem histórico */ } }
    navAnt = n;
  }
  function voltarUmPasso() { const n = pilha.pop(); if (!n) return; Object.assign(ui, n); navAnt = n; render(); scrollTo({ top: 0 }); }
  A.voltar = () => { if (pilha.length) history.back(); else go('inicio'); };
  addEventListener('popstate', () => {
    const segura = () => { try { history.pushState({ df: 1 }, ''); } catch (e) { /* sem histórico */ } };
    if (visor) { fecharVisor(); segura(); return; }
    if (!$('scrim2').hidden) { fechar(); segura(); return; }
    voltarUmPasso();
  });

  /* ================= cliques ================= */
  const ACOES = {
    go: b => go(b.dataset.v),
    voltar: () => A.voltar(),
    mes: b => { const ms = c.meses(), i = ms.indexOf(ui.mes) + +b.dataset.d; if (ms[i]) { ui.mes = ms[i]; render(); } },
    escolherMes: () => seletorMes(ui.mes.slice(0, 4)),
    calDia: b => { if (ui.calMulti) { const s = ui.calSel || (ui.calSel = new Set()); s.has(b.dataset.v) ? s.delete(b.dataset.v) : s.add(b.dataset.v); render(false); } else abrirDia(b.dataset.v); },
    calMulti: () => { ui.calMulti = !ui.calMulti; if (ui.calSel) ui.calSel.clear(); render(false); },
    calMarcar: () => { if (ui.calSel && ui.calSel.size) formDia([...ui.calSel].sort()); },
    novoDia: b => formDia([b.dataset.v]),
    editDia: b => { const z = c.dias().find(d => d.id === b.dataset.id); if (z) formDia([z.data], z); },
    apagarDia: b => { const r = db.achar('DIAS', b.dataset.id); if (!r) return; const copia = Object.assign({}, r); db.apagar('DIAS', b.dataset.id); fechar(); render(false); toast('Dia excluído', () => { db.salvar('DIAS', copia); render(false); }); },
    ligarPag: b => ligarPagamento(b.dataset.id || ''),
    dividirPag: () => dividirMarcados(),
    mpAno: b => { if (b.dataset.v) seletorMes(b.dataset.v); },
    irMes: b => { if (c.meses().includes(b.dataset.v)) { ui.mes = b.dataset.v; fechar(); render(); } },
    seg: b => { if (b.dataset.s === 'rvfil' && ui.rvfil !== b.dataset.v) ui.rvsel.clear(); ui[b.dataset.s] = b.dataset.v; render(!['filtro', 'tfil', 'rvfil'].includes(b.dataset.s)); },
    ocultar: () => { ui.oculto = !ui.oculto; try { localStorage.setItem('df-oculto', ui.oculto ? '1' : '0'); } catch (e) { /* sem armazenamento */ } render(false); },
    irBancos: () => { ui.fseg = 'bancos'; go('fin'); },
    irRevisar: () => { ui.fseg = 'revisar'; go('fin'); },
    irMetas: () => { ui.fseg = 'metas'; go('fin'); },
    menu: () => { document.body.classList.toggle('menu-aberto'); },
    tMes: b => { ui.mes = ui.tmes = b.dataset.v; ui.tdia = null; render(false); }, /* Agenda: o mês é o do app */
    tDia: b => { ui.tdia = b.dataset.v && ui.tdia !== b.dataset.v ? b.dataset.v : null; render(false); },
    rvMarcaG: b => { const ids = b.dataset.ids.split(','), tudo = ids.every(id => ui.rvsel.has(id)); ids.forEach(id => tudo ? ui.rvsel.delete(id) : ui.rvsel.add(id)); render(false); },
    rvOk: b => { const ids = b.dataset.ids.split(','), desfazer = mudarVarios(ids, { conferido: true }); ids.forEach(id => ui.rvsel.delete(id)); render(false); toast('Conferido' + (ids.length > 1 ? ` (${ids.length} parcelas)` : ''), desfazer); },
    rvMarca: b => { const id = b.dataset.id; if (ui.rvsel.has(id)) ui.rvsel.delete(id); else ui.rvsel.add(id); render(false); },
    bMes: b => { if (b.dataset.v) { ui.bmes = b.dataset.v; render(false); } },
    rvMes: b => { const T = listaRevisar(), ini = new Map(); T.forEach(l => { const k = grupoConf(l); if (!ini.has(k) || l.data < ini.get(k)) ini.set(k, l.data); });
      const L = T.filter(l => u.mes(ini.get(grupoConf(l))) === b.dataset.v), tudo = L.every(l => ui.rvsel.has(l.id)); L.forEach(l => tudo ? ui.rvsel.delete(l.id) : ui.rvsel.add(l.id)); render(false); },
    rvTodos: () => { const L = listaRevisar(), tudo = L.length && L.every(l => ui.rvsel.has(l.id)); L.forEach(l => tudo ? ui.rvsel.delete(l.id) : ui.rvsel.add(l.id)); render(false); },
    rvMudar: () => formMudar(),
    rvSugestoes: () => {
      const mem = c.memoria(), por = {};
      [...ui.rvsel].forEach(id => { const l = c.lancs().find(x => x.id === id), s = l && c.sugerir(l.desc, mem); if (s) (por[[s.cat, s.sub, s.grupo].join('|')] = por[[s.cat, s.sub, s.grupo].join('|')] || []).push(id); });
      const voltas = Object.entries(por).map(([k, ids]) => { const [cat, sub, grupo] = k.split('|'); ids.forEach(id => ui.rvsel.delete(id)); return mudarVarios(ids, { cat, sub, grupo }); });
      const n = Object.values(por).flat().length; render(false);
      toast(`${n} lançamento${n > 1 ? 's' : ''} categorizado${n > 1 ? 's' : ''} pelas sugestões`, () => voltas.forEach(f => f()));
    },
    irCartoes: b => { ui.fseg = 'cartoes'; if (b.dataset.v) ui.cartao = b.dataset.v; go('fin'); },
    irExtrato: () => { ui.fseg = 'extrato'; ui.filtro = 'tudo'; go('fin'); },
    irRel: b => { ui.fseg = 'relatorios'; ui.rseg = b.dataset.v || 'mes'; go('fin'); },
    verHolerite: b => fichaHolerite(b.dataset.v),
    abreCat: b => { ui.cexp = ui.cexp === b.dataset.v ? null : b.dataset.v; render(false); },
    filtroCat: b => { ui.fseg = 'extrato'; ui.filtro = 'cat:' + b.dataset.v; go('fin'); },
    novoL: b => formLanc(b.dataset.t),
    trocaTipo: b => b.dataset.v === 'transferir' ? formTransferir() : formLanc(b.dataset.v),
    transferir: () => formTransferir(),
    apagarTransf: b => apagarTransf(b.dataset.id, b),
    correcoes: () => formCorrecoes(),
    editL: b => { const r = db.achar('EXTRATO', b.dataset.id); if (!r) return; const par = c.parTransf(c.l(r)); if (par) formTransferir(par); else formLanc(null, c.l(r)); },
    apagarL: b => apagarLanc(b.dataset.id, b),
    apagarCompra: b => apagarCompra(b.dataset.id, b),
    novoE: () => formEquip(null),
    editE: b => formEquip(db.achar('EQUIPAMENTOS', b.dataset.id)),
    pcSel: b => { const s = b.dataset.v; marcarPeca(ui.pcSel === s ? null : s, false); if (ui.pcSel && innerWidth < 900) { const w = $('pc3d'); if (w) w.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } },
    pcSep: b => { if (!A.pc3d) return; const sim = !A.pc3d.separado(); A.pc3d.separar(sim); b.setAttribute('aria-pressed', sim); },
    pcNova: b => formEquip(null, { slot: b.dataset.v }),
    pcGira: () => { if (A.pc3d) A.pc3d.girar(!A.pc3d.girando()); },
    pcZoom: b => { if (A.pc3d) A.pc3d.zoom(+b.dataset.v); },
    pcCentro: () => { if (A.pc3d) A.pc3d.centro(); },
    apagarE: b => apagarEquip(b.dataset.id, b),
    novoJ: b => formJob(null, b && b.dataset.v ? { 'DATA DO EVENTO': b.dataset.v, 'ETAPA': 'Fechado' } : undefined),
    addCusto: () => { $('cusL').insertAdjacentHTML('beforeend', linhaCusto(null)); const r = $('cusL').lastElementChild; r.querySelector('.cN').focus(); contaSobra(); },
    tiraCusto: b => { const r = b.closest('.cus'), L = $('cusL'); if (r.dataset.id) L.dataset.tirados = [L.dataset.tirados, r.dataset.id].filter(Boolean).join(','); r.remove(); contaSobra(); },
    aReceber: () => telaReceber(),
    pacote: b => { ui.pacMes = u.mes(u.hoje()); quadroPacote(b.dataset.id); },
    pacMes: b => quadroPacote(b.dataset.id, b.dataset.v),
    pacSalva: b => mexerCrm(b.dataset.id, k => { k.pacote = { valor: u.r2(u.num(val('pV'))) || '', dia: Math.min(Math.max(parseInt(val('pD'), 10) || 0, 0), 31) || '', videos: parseInt(val('pVi'), 10) || 0, captacoes: parseInt(val('pCa'), 10) || 0, escopo: val('pE').trim() }; }),
    vidAdd: b => { const n = val('vN').trim(); if (!n) { toast('Escreva o nome do vídeo'); return; } const vx = u.num(val('vX')); mexerVidMes(b.dataset.id, l => l.push(Object.assign({ id: Date.now().toString(36), nome: n, etapa: 0 }, vx > 0 ? { extra: true, valor: u.r2(vx) } : {}))); const i = $('vN'); if (i) i.focus(); },
    vidMove: b => mexerVidMes(b.dataset.id, l => { const v = l[+b.dataset.v]; if (v) v.etapa = Math.min(3, Math.max(0, (v.etapa || 0) + +b.dataset.d)); }),
    vidTira: b => mexerVidMes(b.dataset.id, l => l.splice(+b.dataset.v, 1)),
    capt: b => mexerCrm(b.dataset.id, k => { k.capt = k.capt || {}; k.capt[ui.pacMes] = Math.max(0, (parseInt(k.capt[ui.pacMes], 10) || 0) + +b.dataset.d); }),
    cobrarExtras: b => { const j = db.achar('TRABALHOS', b.dataset.id), m = ui.pacMes, x = c.mesPacote(j, m); if (!x.aCobrar) return;
      db.salvar('EXTRATO', { ID: `LEX-${j.ID}-${m}-${Date.now().toString(36)}`, 'DATA': u.hoje(), 'BANCO': c.QUALQUER, 'DESCRIÇÃO': `${j['CLIENTE']} - extras de ${u.nomeMes(m).toLowerCase()}`, 'GRUPO': 'Renda', 'TIPO': 'conta', 'VALOR': x.aCobrar, 'CATEGORIA': 'Darzan Produções', 'SUB-CATEGORIA': 'Social media', 'STATUS': 'Previsto', 'PARCELA': '', 'OBS': `Trabalho ${j.ID} · Extras ${m}` });
      mexerVidMes(j.ID, l => l.forEach(v => { if (v.extra) v.cobrado = true; })); toast(`Extras de ${u.brl(x.aCobrar)} viraram “a receber”`); },
    tiraPend: b => { pendNovo.splice(+b.dataset.v, 1); refazPend(); },
    novoLead: () => formLead(),
    enviouOrc: b => { moverJob(b.dataset.id, 'Orçamento'); fechar(); render(false); },
    fechouJ: b => { const j = db.achar('TRABALHOS', b.dataset.id); moverJob(b.dataset.id, 'Fechado'); fechar(); const r = b.getBoundingClientRect(); confete(r.left + r.width / 2, r.top); toast(`${j ? j['CLIENTE'] : 'Cliente'} fechou! Agora está no quadro, em “Fechado”`); },
    perdeuJ: b => perdeu(b.dataset.id),
    reabrirJ: b => { moverJob(b.dataset.id, 'Orçamento'); fechar(); render(false); },
    chameiJ: b => { crmSalvar(b.dataset.id, { contato: u.hoje() }); render(false); return true; },
    editJ: b => { formJob(db.achar('TRABALHOS', b.dataset.id)); const f = b.dataset.foco && $(b.dataset.foco); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } },
    apagarJ: b => apagarJob(b.dataset.id, b),
    receber: b => receber(b.dataset.id, b.dataset.sub),
    addLink: b => addLink(b.dataset.id),
    tiraLink: b => mexerLinks(b.dataset.id, ls => ls.splice(+b.dataset.v, 1)),
    etapaJ: b => etapaNaFicha(b),
    novidades: () => formNovidades(),
    novRev: () => { fechar(); ui.fseg = 'revisar'; go('fin'); },
    prodPag: b => formProdPag(b.dataset.id, b.dataset.j),
    prodMes: b => { const m0 = u.mes(u.hoje()); if (b.dataset.v > m0) return; (ui.recMes || (ui.recMes = {}))[b.dataset.id] = b.dataset.v; render(false); },
    precosRec: b => formPrecos(b.dataset.id),
    novoRec: () => formJob(null, { 'ETAPA': 'Recorrente', 'TIPO DE EVENTO': 'Social media' }),
    abreCli: b => fichaCliente(b.dataset.v),
    voltaJ: b => formJob(db.achar('TRABALHOS', b.dataset.id)),
    editVid: b => formVid(b.dataset.id, +b.dataset.i),
    novaVis: b => formVis(b.dataset.id, null, b.dataset.d),
    editVis: b => formVis(b.dataset.id, b.dataset.v),
    visOk: b => mexerVisitas(b.dataset.id, vs => { const v = vs.find(x => x.id === b.dataset.v); if (v) v.feito = !v.feito; }),
    apagaVis: b => mexerVisitas(b.dataset.id, vs => { const i = vs.findIndex(x => x.id === b.dataset.v); if (i >= 0) vs.splice(i, 1); }),
    novoJCli: b => { const x = c.clientes().find(k => k.chave === b.dataset.v); formJob(null, x ? { 'CLIENTE': x.nome, 'TELEFONE': x.fone } : null); },
    vidJ: b => mexerVideos(b.dataset.id, vs => { const v = vs[+b.dataset.i]; if (v) v.feito = !v.feito; }),
    tiraVid: b => mexerVideos(b.dataset.id, vs => vs.splice(+b.dataset.i, 1)),
    addVid: b => addVideo(b.dataset.id),
    verX: b => verAnexo(b.dataset.id),
    telaX: b => telaCheia(b.dataset.id),
    shareX: b => compartilharAnexo(b.dataset.id),
    zoomV: b => zoomVisor(+b.dataset.v),
    fecharVisor: () => fecharVisor(),
    recarregarX: b => { toast('Tentando de novo…'); db.atualizar().then(() => { refazJob(b.dataset.id, ['jAnx', 'jRec']); toast(semAnexos() ? 'Ainda não deu. Confira a internet.' : 'Pronto!'); }).catch(() => toast('Sem internet agora')); },
    apagarX: b => apagarAnexo(b.dataset.id, b),
    tarefa: b => alternarTarefa(b.dataset.id, b),
    novoT: () => formTarefa(null),
    editT: b => { const [tp, id] = b.dataset.id.split(':'); if (tp === 'w') { ui.agseg = 'dias'; go('tarefas'); return; } if (tp === 'v') { const j = db.achar('TRABALHOS', id); if (j) formJob(j); return; } if (tp === 't') formTarefa(db.achar('TAREFAS', id)); else if (tp === 'l') { const r = db.achar('EXTRATO', id); if (r) formLanc(null, c.l(r)); } else { ui.fseg = 'cartoes'; ui.cartao = id; ui.mes = b.dataset.id.split(':')[2]; go('fin'); } },
    apagarT: b => apagarSimples('TAREFAS', b.dataset.id, b, 'Tarefa excluída'),
    conferir: b => formConferir(b.dataset.v),
    novaCx: b => formCaixinha(b.dataset.v),
    editK: b => formCartao(b.dataset.v),
    novoM: () => formMeta(null),
    distM: () => formDistribuir(),
    novoF: () => formFixa(null),
    editF: b => formFixa(db.achar('FIXAS', b.dataset.id)),
    apagarF: b => apagarSimples('FIXAS', b.dataset.id, b, 'Conta fixa excluída'),
    editM: b => formMeta(db.achar('METAS', b.dataset.id)),
    apagarM: b => apagarSimples('METAS', b.dataset.id, b, 'Meta excluída'),
    fechar: () => fechar(),
    fab: () => ui.view === 'equip' ? formEquip(null) : ui.view === 'trabalhos' ? formJob(null) : ui.view === 'tarefas' ? formTarefa(null) : formLanc('saida'),
  };
  /* a ação que devolve true deixa o clique seguir (ex.: link do WhatsApp que também anota "chamei hoje") */
  /* menu lateral aberto: tocar fora fecha; tocar numa opção faz a ação e fecha */
  document.addEventListener('click', e => { if (!document.body.classList.contains('menu-aberto')) return; const dentro = e.target.closest('.side');
    if (!dentro) { if (!e.target.closest('[data-a=menu]')) { e.stopPropagation(); e.preventDefault(); } document.body.classList.remove('menu-aberto'); return; }
    if (e.target.closest('[data-a]')) setTimeout(() => document.body.classList.remove('menu-aberto'), 0); }, true);
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = ACOES[b.dataset.a]; if (f && f(b, e) !== true) e.preventDefault(); });
  document.addEventListener('submit', e => { if (e.target.id !== 's2') return; e.preventDefault(); if (aoEnviar) aoEnviar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
  document.addEventListener('pointermove', e => { const k = e.target.closest && e.target.closest('.tilt'); if (!k || RM || e.pointerType !== 'mouse') return; const r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; k.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translateY(-3px)`; });
  document.addEventListener('pointerout', e => { const k = e.target.closest && e.target.closest('.tilt'); if (k && !k.contains(e.relatedTarget)) k.style.transform = ''; });
  const corDoTopo = () => document.body.classList.toggle('topo-azul', ui.view === 'inicio' && scrollY < 40 && !!document.querySelector('#view .hero'));
  addEventListener('scroll', () => { const t = $('tip'); if (t) t.hidden = true; corDoTopo(); }, { passive: true });
  $('scrim2').addEventListener('click', e => { if (e.target.id === 'scrim2') fechar(); });

  /* ================= sincronia ================= */
  const N = A.nuvem;
  db.aoSincronizar((estado, msg) => {
    const s = $('sync'); s.hidden = false; s.className = 'sync ' + (estado === 'ok' || estado === 'recarregado' ? 'ok' : estado === 'erro' ? 'erro' : estado === 'offline' ? 'off' : '');
    s.innerHTML = `<i></i>${{ ok: 'Salvo', recarregado: 'Atualizado', erro: 'Não salvou', offline: 'Sem internet · guardado no celular', login: 'Entre de novo para salvar' }[estado] || 'Salvando…'}`;
    clearTimeout(s.h); if (estado === 'ok' || estado === 'recarregado') s.h = setTimeout(() => s.hidden = true, 1600);
    if (estado === 'erro') toast('O Supabase não aceitou essa mudança (' + (msg || 'erro') + '). Voltei a mostrar o que está salvo lá.');
    if (estado === 'recarregado') render(false);
    if (estado === 'login') mostrarLogin('Sua sessão terminou. Entre de novo: o que você mudou continua guardado no celular.');
  });

  /* ================= entrar ================= */
  const splash = {
    sair: () => { const sp = $('splash'); sp.classList.add('out'); setTimeout(() => sp.hidden = true, 500); },
    erro: (msg, botao) => { const sp = $('splash'); sp.hidden = false; sp.classList.remove('out'); sp.querySelector('.spin').hidden = true; sp.querySelector('p').innerHTML = `<span class="erro">${u.esc(msg)}</span><br><button class="btn2" type="button" data-a="recomecar" style="margin-top:14px">${botao || 'Tentar de novo'}</button>`; },
  };
  function mostrarLogin(aviso) {
    document.body.classList.remove('demo');
    const L = $('login');
    $('lgAviso').textContent = aviso || ''; $('lgAviso').hidden = !aviso; $('lgErro').hidden = true;
    $('lgFoto').innerHTML = foto();
    L.hidden = false; L.classList.remove('out'); splash.sair();
    setTimeout(() => { const e = $('lgEmail'); if (e && !e.value) e.focus(); }, 50);
  }
  $('lgForm').addEventListener('submit', async e => {
    e.preventDefault();
    const bt = $('lgBtn'), er = $('lgErro');
    bt.disabled = true; bt.textContent = 'Entrando…'; er.hidden = true;
    try {
      await N.entrar($('lgEmail').value, $('lgSenha').value);
      $('lgSenha').value = '';
      const L = $('login'); L.classList.add('out'); setTimeout(() => L.hidden = true, 450);
      await abrirApp();
    } catch (x) { er.textContent = x.message; er.hidden = false; }
    finally { bt.disabled = false; bt.textContent = 'Entrar'; }
  });
  $('lgOlho').addEventListener('click', () => { const i = $('lgSenha'); i.type = i.type === 'password' ? 'text' : 'password'; $('lgOlho').innerHTML = u.svg(i.type === 'password' ? 'eye' : 'eye-off'); });

  function escolherMes() {
    ui.mes = u.mes(u.hoje());
    if (!c.doMes(ui.mes).length) { const ms = c.mesesPassados(); if (ms.length) ui.mes = ms[ms.length - 1]; }
  }
  async function abrirApp() {
    pilha.length = 0; navAnt = null;
    document.body.classList.toggle('demo', N.ehDemo());
    const temCopia = db.abrirCopia();
    if (temCopia) { escolherMes(); render(); splash.sair(); }
    try {
      await db.atualizar();
      if (db.vazio()) { splash.sair(); return telaImportar(); }
      const criou = db.garantirFixas();
      setTimeout(sincronizarAvisos, 300);
      if (!temCopia) { escolherMes(); render(); splash.sair(); } else render(false);
      if (!criou) db.enviar();
    } catch (e) {
      if (e.status === 401) return mostrarLogin('Entre de novo.');
      if (temCopia) { toast(e.semInternet ? 'Sem internet: mostrando o que está guardado no celular.' : 'Não consegui atualizar agora: ' + e.message); return; }
      splash.erro(e.semInternet ? 'Sem internet. Confira o Wi-Fi ou os dados móveis.' : 'Não consegui abrir seus dados: ' + e.message);
    }
  }
  /* primeira vez: trazer os dados da planilha */
  function telaImportar() {
    nav(); $('fabwrap').hidden = true;
    $('view').innerHTML = `<header class="bar"><h1>Trazer seus dados</h1></header>
      <div class="panel" style="max-width:520px;margin:20px auto 0;padding:24px;display:grid;gap:14px;text-align:center;justify-items:center">
        ${u.ti(['upload', '#8fb0ff', '#2c55d6'], 'lg')}
        <p style="margin:0">Sua conta ainda está vazia. Escolha o arquivo <b>darzan-dados.json</b> que o Claude te mandou: ele tem todo o histórico da planilha.</p>
        <label class="btn2 pri" style="cursor:pointer">${u.svg('file-text')}Escolher o arquivo<input type="file" id="impArq" accept=".json,application/json" hidden></label>
        <p class="c-muted" id="impMsg" style="margin:0;font-size:.88rem"></p>
      </div>`;
    $('impArq').addEventListener('change', async ev => {
      const arq = ev.target.files[0], msg = $('impMsg'); if (!arq) return;
      try {
        const dados = JSON.parse(await arq.text());
        if (!dados.abas || !dados.abas.EXTRATO) throw new Error('esse arquivo não é o dos seus dados');
        msg.textContent = 'Trazendo…';
        const n = await db.importar(dados, (f, t) => { msg.textContent = `Trazendo… ${f} de ${t}`; });
        db.garantirFixas(); escolherMes(); render(); toast(`Pronto! ${n} registros trazidos.`); confete(innerWidth / 2, 200);
      } catch (e) { msg.innerHTML = `<span class="c-out">Não deu certo: ${u.esc(e.message)}</span>`; }
    });
  }
  /* sua conta: cópia de segurança, dados no Supabase, sair */
  /* ---------- categorias: criar, renomear e apagar (o João pediu para mexer sozinho, v60) ---------- */
  /* categorias que o app usa pelo nome (rendas, guardar, transferir): dá para pôr subcategoria, mas não renomear nem apagar */
  const CAT_FIXAS = ['Salário CLT', 'Darzan Produções', 'JPL SOM', 'Guardado', 'Transferência', 'Reembolso'];
  const ABAS_CAT = ['EXTRATO', 'FIXAS', 'PARCELADOS'];
  const usoCat = (cat, sub) => ABAS_CAT.reduce((n, a) => n + db.linhas(a).filter(r => r['CATEGORIA'] === cat && (sub == null || r['SUB-CATEGORIA'] === sub)).length, 0);
  /* troca categoria/subcategoria em tudo que usa (lançamentos, contas fixas, parcelados) */
  const trocaCat = (de, para) => ABAS_CAT.flatMap(a => db.linhas(a).filter(r => r['CATEGORIA'] === de.cat && (de.sub == null || r['SUB-CATEGORIA'] === de.sub))
    .map(r => ({ op: 'salvar', aba: a, registro: Object.assign({ ID: r.ID, 'CATEGORIA': para.cat }, para.sub != null ? { 'SUB-CATEGORIA': para.sub } : {}) })));
  const nomeLimpo = v => String(v || '').replace(/[|·;=<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  function formCategorias(aberta) {
    const cats = c.listaCats();
    abrir(`<h3 style="margin:0 0 4px">Categorias</h3><p class="c-muted" style="margin:0 0 14px">Toque numa categoria para ver as subcategorias, renomear ou criar uma nova. Renomear muda também os lançamentos que já usam o nome.</p>
      <div class="catl2">${cats.map(k => { const subs = c.subsDe(k).filter(Boolean), fixa = CAT_FIXAS.includes(k);
        return `<details class="catg"${aberta === k ? ' open' : ''}><summary>${u.ti(c.icone(k))}<span><b>${u.esc(k)}</b><small>${subs.length} subcategoria${subs.length === 1 ? '' : 's'} · ${u.esc(c.grupoDe(k))}</small></span>${u.svg('chevron-down')}</summary>
          <div class="catsubs">${subs.map(sb => `<div class="catsub"><span>${u.esc(sb)}</span><button type="button" class="chip mini" data-a="catRen" data-cat="${u.esc(k)}" data-sub="${u.esc(sb)}" aria-label="Renomear ${u.esc(sb)}">${u.svg('pencil')}</button><button type="button" class="chip mini" data-a="catDel" data-cat="${u.esc(k)}" data-sub="${u.esc(sb)}" aria-label="Apagar ${u.esc(sb)}">${u.svg('trash-2')}</button></div>`).join('')}
            <div class="catacoes"><button type="button" class="chip" data-a="catNova" data-cat="${u.esc(k)}">${u.svg('plus')}Subcategoria</button>${fixa ? '' : `<button type="button" class="chip" data-a="catRen" data-cat="${u.esc(k)}">${u.svg('pencil')}Renomear</button><button type="button" class="chip" data-a="catDel" data-cat="${u.esc(k)}">${u.svg('trash-2')}Apagar</button>`}</div></div></details>`; }).join('')}</div>
      <button type="button" class="btn2" data-a="catNova" style="margin-top:12px">${u.svg('plus')}Nova categoria</button>`, null);
  }
  /* nova categoria (sem data-cat) ou nova subcategoria (com data-cat) */
  function formCatNova(cat) {
    abrir(`<h3 style="margin:0 0 12px">${cat ? `Nova subcategoria em ${u.esc(cat)}` : 'Nova categoria'}</h3>
      ${cat ? '' : campo('Nome da categoria', `<input class="txt" id="cN" maxlength="40" required placeholder="Ex.: Pets">`)}
      ${campo(cat ? 'Nome da subcategoria' : 'Primeira subcategoria', `<input class="txt" id="cS" maxlength="40" required placeholder="Ex.: ${cat === 'Carro e transporte' ? 'Lavagem' : 'Ração'}">`)}
      ${campo('É necessidade ou desejo?', `<select class="txt" id="cG">${opts(cat && c.grupoDe(cat) === 'Renda' ? ['Renda'] : ['Necessidades', 'Desejos', 'Renda'], cat ? c.grupoDe(cat) : 'Necessidades')}</select>`)}
      <button class="save" type="submit">Criar</button>`, () => {
      const k = cat || nomeLimpo(val('cN')), sb = nomeLimpo(val('cS'));
      if (!k || !sb) { toast('Preencha o nome'); return false; }
      if (!cat && c.listaCats().some(x => u.sem(x) === u.sem(k))) { toast('Já existe uma categoria com esse nome'); return false; }
      if (c.subsDe(k).some(x => u.sem(x) === u.sem(sb))) { toast('Essa subcategoria já existe'); return false; }
      db.lote([{ op: 'salvar', aba: 'CATEGORIAS', registro: { 'CATEGORIA': k, 'SUB-CATEGORIA': sb, 'GRUPO': val('cG') } }]);
      toast(`${sb} criada em ${k}`); formCategorias(k); render(false);
    });
  }
  function formCatRen(cat, sub) {
    abrir(`<h3 style="margin:0 0 12px">Renomear ${u.esc(sub || cat)}</h3>
      ${campo('Novo nome', `<input class="txt" id="cR" maxlength="40" required value="${u.esc(sub || cat)}">`)}
      <p class="c-muted" style="font-size:.84rem;margin:0 0 12px">${usoCat(cat, sub)} lançamento(s), conta(s) fixa(s) e parcelado(s) usam esse nome e vão mudar junto.</p>
      <button class="save" type="submit">Renomear</button>`, () => {
      const novo = nomeLimpo(val('cR'));
      if (!novo) { toast('Digite o nome'); return false; }
      if (sub ? c.subsDe(cat).some(x => x !== sub && u.sem(x) === u.sem(novo)) : c.listaCats().some(x => x !== cat && u.sem(x) === u.sem(novo))) { toast('Esse nome já existe'); return false; }
      const linhas = c.categorias().filter(r => r['CATEGORIA'] === cat && (!sub || r['SUB-CATEGORIA'] === sub));
      const ops = linhas.map(r => ({ op: 'salvar', aba: 'CATEGORIAS', registro: Object.assign({ ID: r.ID }, sub ? { 'SUB-CATEGORIA': novo } : { 'CATEGORIA': novo }) }))
        .concat(trocaCat({ cat, sub: sub || null }, sub ? { cat, sub: novo } : { cat: novo, sub: null }));
      db.lote(ops); toast('Renomeado'); formCategorias(sub ? cat : novo); render(false);
    });
  }
  /* apagar: se alguém usa, escolhe para onde vão esses lançamentos */
  function formCatDel(cat, sub) {
    const n = usoCat(cat, sub || null), destinos = sub ? c.subsDe(cat).filter(x => x && x !== sub).map(x => [cat + '|' + x, x])
      : c.listaCats().filter(x => x !== cat).flatMap(k => c.subsDe(k).filter(Boolean).map(x => [k + '|' + x, `${k} › ${x}`]));
    abrir(`<h3 style="margin:0 0 12px">Apagar ${u.esc(sub || cat)}</h3>
      ${n ? `<p class="aviso" style="margin:0 0 12px">${n} lançamento(s) usam ${sub ? 'essa subcategoria' : 'essa categoria'}. Escolha para onde eles vão:</p>${campo('Mover para', `<select class="txt" id="cD">${opts(destinos, '')}</select>`)}` : '<p class="c-muted" style="margin:0 0 12px">Ninguém usa: pode apagar sem medo.</p>'}
      <button class="save perigo" type="submit">Apagar</button>`, () => {
      if (n && !destinos.length) { toast('Crie outra subcategoria antes de apagar esta'); return false; }
      const [dc, ds] = n ? val('cD').split('|') : [];
      const ops = (n ? trocaCat({ cat, sub: sub || null }, { cat: dc, sub: ds }) : [])
        .concat(c.categorias().filter(r => r['CATEGORIA'] === cat && (!sub || r['SUB-CATEGORIA'] === sub)).map(r => ({ op: 'apagar', aba: 'CATEGORIAS', id: r.ID })));
      db.lote(ops); toast(`${sub || cat} apagada`); formCategorias(sub ? cat : dc); render(false);
    });
  }
  function formConta() {
    const demo = N.ehDemo(), ref = !demo && (N.config.url.match(/https:\/\/([^.]+)\./) || [])[1];
    abrir(`<h3 style="margin:0 0 4px">Sua conta</h3><p class="c-muted" style="margin:0 0 16px">${u.esc((N.sessao && N.sessao.user.email) || '')}</p>
      ${demo ? '<p class="aviso" id="avisoDemo" style="margin:0 0 14px">Modo demonstração: os dados são inventados e ficam só neste aparelho. Pode mexer à vontade; ao sair, tudo volta ao começo.</p>' : ''}
      <div style="display:grid;gap:10px">
        <button type="button" class="btn2" data-a="correcoes">${u.svg('upload')}Trazer correções de um arquivo</button>
        <button type="button" class="btn2" data-a="baixarCopia">${u.svg('file-text')}Baixar uma cópia dos dados</button>
        ${ref ? `<a class="btn2" href="https://supabase.com/dashboard/project/${ref}/editor" target="_blank" rel="noopener">${u.svg('pencil')}Ver e mexer nos dados no Supabase</a>` : ''}
        <button type="button" class="btn2" data-a="categorias">${u.svg('tag')}Categorias (criar, renomear, apagar)</button>
        <button type="button" class="btn2" data-a="ocultar">${u.svg(ui.oculto ? 'eye' : 'eye-off')}${ui.oculto ? 'Mostrar os valores' : 'Esconder os valores'}</button>
        ${demo ? '' : `<h4 class="fl" style="margin:6px 0 0">Avisos no celular</h4>${blocoAvisos()}
        <h4 class="fl" style="margin:6px 0 0">Acesso do Claude</h4><div id="blClaude" style="display:grid;gap:10px"><p class="c-muted" style="margin:0;font-size:.86rem">Carregando…</p></div>`}
        <h4 class="fl" style="margin:6px 0 0">Aparelho e dados</h4>
        <button type="button" class="btn2" data-a="faceid" id="btFace" hidden>${u.svg('scan-face')}${A.face && A.face.ligado() ? `Desligar o ${A.face.nome}` : `Abrir o app com ${A.face ? A.face.nome : 'Face ID'}`}</button>
        <button type="button" class="btn2 perigo" data-a="sair">${u.svg('log-out')}Sair deste aparelho</button>
      </div>
      <p class="c-muted" style="font-size:.8rem;margin:16px 0 0">${demo ? 'Demonstração: nada vai para o Supabase.' : db.pendentes() ? `${db.pendentes()} mudança(s) esperando internet para salvar.` : 'Tudo salvo no Supabase.'}</p>`, null);
    if (!demo) blocoClaude();
    A.face.disponivel().then(ok => { const b = $('btFace'); if (!b) return; b.hidden = false; if (!ok && !A.face.ligado()) { b.disabled = true; b.innerHTML = `${u.svg('scan-face')}Este aparelho não liberou o ${A.face.nome} para o app`; } });
  }

  function baixarCopia() {
    const blob = new Blob([JSON.stringify(db.copia(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `darzan-dados-${u.hoje()}.json`; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Cópia baixada');
  }
  Object.assign(ACOES, {
    conta: () => formConta(),
    categorias: () => formCategorias(),
    catNova: b => formCatNova(b.dataset.cat || ''),
    catRen: b => formCatRen(b.dataset.cat, b.dataset.sub || ''),
    catDel: b => formCatDel(b.dataset.cat, b.dataset.sub || ''),
    baixarCopia: () => baixarCopia(),
    sair: b => {
      if (db.pendentes() && b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.innerHTML = u.svg('log-out') + 'Tem mudança sem salvar. Toque de novo para sair mesmo assim'; return; }
      sairDoAparelho().then(() => { fechar(); mostrarLogin(); });
    },
    recomecar: () => { $('splash').querySelector('.spin').hidden = false; $('splash').querySelector('p').textContent = 'Abrindo…'; iniciar(); },
  });
  N.aoSair = () => mostrarLogin('Sua sessão terminou. Entre de novo.');
  /* sair deste aparelho: tira ele dos avisos, esquece o Face ID e apaga a cópia dos dados (num aparelho emprestado não sobra nada) */
  async function sairDoAparelho() {
    try { const id = avisos.meu(); if (id && N.sessao && !N.ehDemo()) await N.apagar('aparelhos', [id]); } catch (e) { /* sem internet: o aparelho fica na lista até o aviso falhar */ }
    try { await avisos.desligar(); } catch (e) { /* nada */ }
    try { face.desligar(); localStorage.removeItem('df-chave-claude'); localStorage.removeItem('df-ultimo-uso'); } catch (e) { /* nada */ }
    claude.nova = ''; db.esquecer(); await N.sair();
  }

  /* ================= Face ID (trava do aparelho) ================= */
  /* Usa a biometria do próprio aparelho (WebAuthn). Fica só neste aparelho: o login continua salvo
     e o app só mostra os valores depois do Face ID. Se falhar, dá para entrar com a senha. */
  const face = {
    nome: /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'Face ID' : 'biometria do aparelho',
    chave: () => 'df-faceid-' + ((N.sessao && N.sessao.user.id) || 'x'),
    ligado: () => { try { return !!localStorage.getItem(face.chave()); } catch (e) { return false; } },
    disponivel: async () => { try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; } },
    b64: buf => btoa(String.fromCharCode(...new Uint8Array(buf))),
    bytes: b64 => Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)),
    desafio: () => crypto.getRandomValues(new Uint8Array(32)),
    async ligar() {
      const s = N.sessao;
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: face.desafio(), rp: { name: 'Darzan Finanças' },
        user: { id: new TextEncoder().encode(s.user.id), name: s.user.email, displayName: s.user.email },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000,
      } });
      localStorage.setItem(face.chave(), face.b64(cred.rawId));
    },
    desligar: () => { try { localStorage.removeItem(face.chave()); } catch (e) { /* nada */ } },
    pedido: null,
    async conferir() {
      /* uma tentativa de cada vez: se a automática ainda está esperando, cancela antes da do toque */
      if (face.pedido) face.pedido.abort();
      const ctl = face.pedido = new AbortController();
      const id = localStorage.getItem(face.chave());
      try { await navigator.credentials.get({ signal: ctl.signal, publicKey: { challenge: face.desafio(), allowCredentials: [{ type: 'public-key', id: face.bytes(id), transports: ['internal', 'hybrid'] }], userVerification: 'required', timeout: 60000 } }); }
      finally { if (face.pedido === ctl) face.pedido = null; }
    },
    detalhe: e => e ? `${e.name || 'Erro'}: ${e.message || e}` : '',
  };
  A.face = face;
  /* como tela de bloqueio: só pede o rosto quando você fica 15 minutos fora do app.
     Um toque em qualquer lugar da tela já chama o Face ID (o iPhone exige um toque antes). */
  const PRAZO = 15 * 60 * 1000, CHAVE_USO = 'df-ultimo-uso';
  const usou = () => { try { localStorage.setItem(CHAVE_USO, String(Date.now())); } catch (e) { /* nada */ } };
  const ultimoUso = () => { try { return +localStorage.getItem(CHAVE_USO) || 0; } catch (e) { return 0; } };
  face.precisa = () => face.ligado() && Date.now() - ultimoUso() > PRAZO;
  let travado = false, destravando = false, abrindo = null;
  function mostrarTrava() {
    travado = true;
    $('trFoto').innerHTML = foto(); $('trErro').hidden = true;
    $('trMsg').textContent = 'Toque na tela para abrir'; $('trBtnTxt').textContent = `Abrir com ${face.nome}`;
    fechar(); $('trava').hidden = false; $('trava').classList.remove('out'); splash.sair();
  }
  async function destravar() {
    if (destravando) return; /* um pedido de cada vez: tocar de novo não atrapalha o que já está aberto */
    destravando = true;
    const er = $('trErro'); er.hidden = true; $('trBtnTxt').textContent = 'Olhe para o celular…';
    try {
      await face.conferir();
      travado = false; usou();
      const T = $('trava'); T.classList.add('out'); setTimeout(() => T.hidden = true, 300);
      if (abrindo) await abrindo; else if (!db.carregado) await abrirApp(); else render(false);
    } catch (e) {
      if (!(e && e.name === 'AbortError')) {
        er.innerHTML = `${e && e.name === 'NotAllowedError' ? 'Não reconheceu. Toque de novo para tentar.' : `O ${face.nome} não funcionou aqui. Entre com a senha.`}<br><small style="opacity:.7">${u.esc(face.detalhe(e))}</small>`;
        er.hidden = false;
      }
    } finally { destravando = false; if (travado) $('trBtnTxt').textContent = `Abrir com ${face.nome}`; }
  }
  /* a tela inteira é o botão (menos o "Entrar com a senha") */
  $('trava').addEventListener('click', e => { if (!e.target.closest('#trSenha')) destravar(); });
  $('trSenha').addEventListener('click', () => { face.desligar(); db.esquecer(); N.sair(); $('trava').hidden = true; travado = false; mostrarLogin('Entre com a senha. Depois dá para ligar o Face ID de novo em “Sua conta”.'); });
  /* enquanto está usando, vai marcando; saiu e voltou depois de 15 minutos, pede o rosto */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!travado) usou(); return; }
    if (!travado && N.sessao && face.precisa()) mostrarTrava();
  });
  addEventListener('pagehide', () => { if (!travado) usou(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || travado || !db.carregado || !N.sessao || Date.now() - (db.quando || 0) < 60000) return;
    db.atualizar().then(() => render(false)).catch(() => { });
  });
  setInterval(() => { if (!document.hidden && !travado) usou(); }, 30000);
  A.trava = { usou, ultimoUso };
  ACOES.faceid = async b => {
    if (face.ligado()) { face.desligar(); toast(`${face.nome} desligado neste aparelho`); return formConta(); }
    try { await face.ligar(); usou(); toast(`Pronto! Quando você ficar 15 minutos fora, o app pede o ${face.nome}`); formConta(); }
    catch (e) { toast(e && e.name === 'NotAllowedError' ? `Não ligou (${face.detalhe(e)}). Tente de novo.` : `Não consegui ligar o ${face.nome}: ${face.detalhe(e)}`); }
  };

  /* ================= avisos no celular ================= */
  /* a agenda acompanha os dados: pagou a conta, o aviso sai; nova fatura, o aviso entra */
  function sincronizarAvisos() {
    if (!db.carregado || !N.sessao || N.ehDemo() || (db.faltando && db.faltando.has('AVISOS'))) return;
    const hoje = u.hoje(), quero = c.avisos(), mapa = new Map(quero.map(a => [a.ID, a])), ops = [];
    quero.forEach(a => {
      const x = db.achar('AVISOS', a.ID);
      if (!x) ops.push({ op: 'salvar', aba: 'AVISOS', registro: a });
      else if (!x['ENVIADO'] && (x['TITULO'] !== a.TITULO || x['CORPO'] !== a.CORPO)) ops.push({ op: 'salvar', aba: 'AVISOS', registro: { ID: a.ID, 'TITULO': a.TITULO, 'CORPO': a.CORPO } });
    });
    db.linhas('AVISOS').forEach(x => {
      const velho = String(x['QUANDO']) < u.addDias(hoje, x['TIPO'] === 'teste' ? -1 : -30);
      if ((!x['ENVIADO'] && x['TIPO'] !== 'teste' && x['TIPO'] !== 'banco' && !mapa.has(x.ID)) || velho) /* "banco" é do robô do Open Finance: o app não apaga */ ops.push({ op: 'apagar', aba: 'AVISOS', id: x.ID });
    });
    if (ops.length) db.lote(ops);
  }
  let agendaH = 0;
  db.aoMudar(ops => { if (ops.some(o => o.aba !== 'AVISOS' && o.aba !== 'APARELHOS')) { clearTimeout(agendaH); agendaH = setTimeout(sincronizarAvisos, 1200); } });
  A.sincronizarAvisos = sincronizarAvisos;

  const avisos = {
    suporte: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    noIphoneSemIcone: () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches,
    meu: () => { try { return localStorage.getItem('df-aparelho'); } catch (e) { return null; } },
    ligado: () => !!avisos.meu() && !!db.achar('APARELHOS', avisos.meu()) && (!!window.DF_PUSH_FALSO || (!!window.Notification && Notification.permission === 'granted')),
    chave: () => { const b = atob(N.config.vapid.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, ch => ch.charCodeAt(0)); },
    nome: () => /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android' : 'Computador',
    async inscrever() {
      if (window.DF_PUSH_FALSO) return window.DF_PUSH_FALSO; /* testes */
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: avisos.chave() });
      return sub.toJSON();
    },
    async ligar() {
      /* o iPhone só deixa pedir permissão no toque: isto vem primeiro */
      const perm = window.DF_PUSH_FALSO ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') throw new Error(perm === 'denied' ? 'os avisos estão bloqueados para o app nos Ajustes do iPhone' : 'você não permitiu os avisos');
      const j = await avisos.inscrever();
      const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(j.endpoint)))).slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('');
      const id = 'D' + h;
      db.salvar('APARELHOS', { ID: id, 'NOME': avisos.nome(), 'ENDPOINT': j.endpoint, 'P256DH': j.keys.p256dh, 'AUTH': j.keys.auth });
      try { localStorage.setItem('df-aparelho', id); } catch (e) { /* nada */ }
      sincronizarAvisos();
      avisos.agora('Avisos ligados', 'Você vai receber aqui as faturas, contas e trabalhos, 1 dia antes e no dia.').catch(() => { });
    },
    /* mostra um aviso na hora, neste aparelho (sem passar pelo servidor) */
    async agora(titulo, corpo) {
      if (window.DF_PUSH_FALSO) { (window.DF_NOTIFS = window.DF_NOTIFS || []).push({ titulo, corpo }); return; } /* testes */
      if (!window.Notification || Notification.permission !== 'granted') throw new Error('os avisos não estão liberados para o app nos Ajustes do iPhone');
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(titulo, { body: corpo, icon: 'img/icone-192.png', badge: 'img/icone-192.png', tag: 'agora-' + Date.now(), renotify: true, silent: false, vibrate: [200, 100, 200] });
    },
    async desligar() {
      const id = avisos.meu();
      if (id && db.achar('APARELHOS', id)) db.apagar('APARELHOS', id);
      try { localStorage.removeItem('df-aparelho'); } catch (e) { /* nada */ }
      if (!window.DF_PUSH_FALSO && avisos.suporte()) { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); }
    },
    /* teste: um aviso na hora (confere se aparece, toca e vibra) e outro pelo servidor (confere o caminho com o app fechado) */
    async teste() {
      await avisos.agora('Teste do Darzan Finanças', 'Chegou! Os avisos estão funcionando neste aparelho.');
      db.salvar('AVISOS', { ID: 'AV-teste-' + Date.now().toString(36), 'QUANDO': u.hoje(), 'TITULO': 'Teste pelo servidor', 'CORPO': 'Este veio pelo servidor: os avisos chegam mesmo com o app fechado.', 'TIPO': 'teste', 'ENVIADO': '' });
      for (let i = 0; i < 40 && db.pendentes(); i++) await new Promise(r => setTimeout(r, 250));
      if (db.pendentes()) throw new Error('sem internet agora');
    },
  };
  A.avisos = avisos;
  /* ================= acesso do Claude ================= */
  /* uma chave que o João cria aqui e manda para o Claude no chat: com ela o Claude lê e corrige os dados direto.
     No Supabase fica só a impressão digital (sha256) da chave; trocar ou desligar aqui corta o acesso na hora. */
  const claude = {
    /* a chave aparece só logo depois de criar e nunca fica guardada no aparelho (se alguém pegar o celular, não acha) */
    nova: '',
    chaveLocal: () => claude.nova,
    async estado() { const r = await N.ler('acesso_claude'); return r[0] || null; },
    async criar() {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const chave = 'dfc_' + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave)))).map(b => b.toString(16).padStart(2, '0')).join('');
      await N.gravar('acesso_claude', [{ id: N.sessao.user.id, hash }]);
      claude.nova = chave;
      return chave;
    },
    async desligar() { await N.apagar('acesso_claude', [N.sessao.user.id]); claude.nova = ''; },
  };
  A.claude = claude;
  async function blocoClaude() {
    const el = $('blClaude'); if (!el) return;
    let est;
    try { est = await claude.estado(); } catch (e) { el.innerHTML = `<div class="aviso">${e.semInternet ? 'Sem internet agora: o acesso do Claude aparece aqui quando a conexão voltar.' : 'O acesso do Claude ainda não está instalado no Supabase (falta rodar o SQL novo).'}</div>`; return; }
    const chave = claude.chaveLocal();
    el.innerHTML = est ? `<div class="aviso ok-av">${u.svg('sparkles')} Acesso ligado${est.ultimo_uso ? ` · o Claude usou em ${new Date(est.ultimo_uso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ' · o Claude ainda não usou'}.</div>
        ${chave ? `<input class="txt" id="clChave" readonly value="${u.esc(chave)}" aria-label="Chave do Claude"><button type="button" class="btn2 pri" data-a="claudeCopiar">${u.svg('file-text')}Copiar a chave</button><p class="aviso">Copie agora: por segurança, a chave não fica guardada no aparelho e some quando você sair desta tela. Se perder, é só trocar.</p>` : ''}
        <button type="button" class="btn2" data-a="claudeCriar">${u.svg('refresh-ccw')}Trocar a chave</button>
        <button type="button" class="btn2 perigo" data-a="claudeDesligar">${u.svg('x')}Desligar o acesso do Claude</button>`
      : `<p class="c-muted" style="margin:0;font-size:.86rem">Com uma chave, o Claude lê e corrige seus dados direto, sem você precisar trazer arquivos. Você troca ou desliga quando quiser.</p>
        <button type="button" class="btn2 pri" data-a="claudeCriar">${u.svg('sparkles')}Criar a chave para o Claude</button>`;
  }
  Object.assign(ACOES, {
    claudeCriar: async b => { b.disabled = true; try { await claude.criar(); await blocoClaude(); toast('Chave criada: toque em Copiar e mande para o Claude no chat'); } catch (e) { b.disabled = false; toast('Não deu para criar a chave: ' + e.message); } },
    claudeCopiar: () => { const i = $('clChave'), ok = () => toast('Chave copiada: cole no chat do Claude'); try { navigator.clipboard.writeText(i.value).then(ok, () => { i.select(); toast('Selecionei a chave: copie e cole no chat'); }); } catch (e) { i.select(); } },
    claudeDesligar: async b => {
      if (b.dataset.certeza !== '1') { b.dataset.certeza = '1'; b.innerHTML = u.svg('x') + 'Toque de novo para desligar'; return; }
      try { await claude.desligar(); await blocoClaude(); toast('Acesso do Claude desligado'); } catch (e) { toast('Não deu para desligar: ' + e.message); }
    },
  });

  function blocoAvisos() {
    if (!avisos.suporte() && !window.DF_PUSH_FALSO) return `<div class="aviso">${u.svg('bell')} ${avisos.noIphoneSemIcone() ? 'Para receber avisos no iPhone, abra o app pelo <b>ícone da tela de início</b> (Safari → Compartilhar → Adicionar à Tela de Início) e volte aqui.' : 'Este navegador não recebe avisos.'}</div>`;
    if (avisos.ligado()) return `<div class="aviso ok-av">${u.svg('bell-ring')} Avisos ligados neste aparelho: faturas, contas para pagar e trabalhos, 1 dia antes e no dia, às 9h.</div>
      <button type="button" class="btn2" data-a="avisoTeste">${u.svg('bell')}Testar os avisos agora</button>
      <button type="button" class="btn2" data-a="avisoDesligar">${u.svg('bell')}Desligar os avisos neste aparelho</button>`;
    return `<button type="button" class="btn2 pri" data-a="avisoLigar">${u.svg('bell-ring')}Ligar avisos neste aparelho</button>`;
  }
  Object.assign(ACOES, {
    avisoLigar: async b => { b.disabled = true; try { await avisos.ligar(); toast('Avisos ligados!'); formConta(); } catch (e) { b.disabled = false; toast('Não deu para ligar os avisos: ' + e.message); } },
    avisoDesligar: async () => { await avisos.desligar(); toast('Avisos desligados neste aparelho'); formConta(); },
    avisoTeste: async b => { b.disabled = true; try { await avisos.teste(); toast('Aviso de teste enviado agora. Outro vem pelo servidor em até 30 minutos, mesmo com o app fechado.'); } catch (e) { toast('Não deu para testar: ' + e.message); } finally { b.disabled = false; } },
  });

  async function iniciar() {
    if (!N.sessao) return mostrarLogin();
    if (face.precisa()) {
      /* já vai carregando os dados por trás da tela de bloqueio: destravou, está tudo pronto */
      mostrarTrava();
      abrindo = abrirApp().finally(() => { abrindo = null; });
      return;
    }
    usou();
    await abrirApp();
  }
  A.iniciar = iniciar;
})(window.A);
