/* Etapa 36 · Agenda no computador (v66): calendário de um lado e a lista do outro, sem esticar a tela toda; no celular continua um embaixo do outro. */
const { calmo, certo, conferirLayout } = require('../ajuda');
const ir = (p, o) => p.evaluate(o => { Object.assign(A.ui, { mes: A.ui.mes || '2026-10' }, o); A.render(false); scrollTo(0, 0); }, o);
const caixa = (p, s) => p.$eval(s, e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, w: r.width }; });
module.exports = { etapa: 'Agenda no computador', testes: [
  ['computador: Agenda e Calendário dos trabalhos em duas colunas, calendário com no máximo ~60% da largura', async (st, abrir) => {
    const p = await abrir({ larg: 1400, alt: 900 });
    for (const [nome, o, a, b] of [['Agenda', { view: 'tarefas', agseg: 'fazer' }, '#view .ag-pc .calw', '#view .ag-fazer'], ['Dias trabalhados', { view: 'tarefas', agseg: 'dias' }, '#view .ag-pc .calw', '#view .ag-fazer:has(.dias-s)']]) {
      await ir(p, o); await calmo(p);
      const [x, y, v] = [await caixa(p, a), await caixa(p, b), await caixa(p, '#view')];
      certo(y.l >= x.r && Math.abs(y.t - x.t) < 140, `${nome}: lista não ficou ao lado do calendário (${JSON.stringify([x, y])})`);
      certo(x.w <= v.w * 0.62, `${nome}: calendário esticado (${Math.round(x.w)} de ${Math.round(v.w)})`);
      await conferirLayout(p, nome + ' no computador');
    }
  }],
  ['celular: calendário em cima e a lista embaixo, como antes', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    for (const [o, a, b] of [[{ view: 'tarefas', agseg: 'fazer' }, '#view .ag-pc .calw', '#view .ag-fazer'], [{ view: 'tarefas', agseg: 'dias' }, '#view .ag-pc .calw', '#view .dias-s']]) {
      await ir(p, o); await calmo(p);
      const [x, y] = [await caixa(p, a), await caixa(p, b)];
      certo(y.t > x.t && Math.abs(y.l - x.l) < 30, 'no celular a lista não ficou embaixo: ' + JSON.stringify([x, y]));
    }
  }],
  ['computador (v81): nada estica nem em tela grande; Trabalhos sem aba Calendário (fica na Agenda); clientes em cartões; balanço com números ao lado do gráfico', async (st, abrir) => {
    const p = await abrir({ larg: 1920, alt: 1000 });
    for (const o of [{ view: 'inicio' }, { view: 'trabalhos', jseg: 'quadro' }, { view: 'trabalhos', jseg: 'clientes' }, { view: 'trabalhos', jseg: 'balanco' }, { view: 'tarefas', agseg: 'fazer' }]) {
      await ir(p, o); await calmo(p);
      const v = await caixa(p, '#view');
      certo(v.w <= 1290, `${JSON.stringify(o)}: conteúdo esticado (${Math.round(v.w)} px)`);
      await conferirLayout(p, JSON.stringify(o) + ' em 1920');
    }
    await ir(p, { view: 'trabalhos', jseg: 'quadro' }); await calmo(p);
    const abas = await p.$$eval('#view .seg [data-s=jseg]', xs => xs.map(x => x.textContent.trim()));
    certo(abas.join('|') === 'Quadro|Recorrentes|Clientes|Relatório|Balanço', 'abas de Trabalhos: ' + abas.join('|'));
    await ir(p, { view: 'trabalhos', jseg: 'calendario' }); await calmo(p);
    certo(await p.$('#view .board') && !(await p.$('#view .cal')), 'quem ainda tinha a aba Calendário guardada cai no Quadro');
    await ir(p, { view: 'trabalhos', jseg: 'clientes' }); await calmo(p);
    certo(await p.$eval('#view .cli-lista', e => getComputedStyle(e).display) === 'grid', 'clientes em cartões no computador');
    await ir(p, { view: 'trabalhos', jseg: 'balanco' }); await calmo(p);
    const [k, g] = [await caixa(p, '#view .bal-top .kpis'), await caixa(p, '#view .bal-top #chBal')];
    certo(g.l >= k.r && Math.abs(g.t - k.t) < 120, 'gráfico ao lado dos números: ' + JSON.stringify([k, g]));
  }],
] };
