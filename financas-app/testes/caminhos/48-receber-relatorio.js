/* Etapa 48 · A receber (quem deve, atrasado, por mês, lembrar no WhatsApp) e relatório de vendas do mês (dados inventados) */
const { HOJE, calmo, clica, certo, conferirLayout } = require('../ajuda');
const m0 = HOJE.slice(0, 7);
const addMes = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const JOB = (id, cliente, etapa, extra) => Object.assign({ id, user_id: 'u-joao', cliente, tipo_de_evento: 'Casamento', data_do_evento: null, valor_total: 1000, etapa, telefone: '19999990000', crm: null }, extra || {});
const LAN = (id, data, desc, valor, status, job) => ({ id, user_id: 'u-joao', data, banco: 'PicPay', descricao: desc, grupo: 'Renda', tipo: 'conta', valor, categoria: 'Darzan Produções', subcategoria: 'Casamento', status, parcela: '', obs: job ? `Trabalho ${job}` : '' });
module.exports = { etapa: 'A receber e relatório', testes: [
  ['A receber: total, atrasado primeiro, parcela cortada no que falta, por mês e sem data; botão de lembrar', async (st, abrir) => {
    const antes = addMes(m0, -1) + '-10', prox = addMes(m0, 1) + '-05';
    st.tabelas.trabalhos = [];
    st.tabelas.trabalhos.push(JOB('JR1', 'Ana Atrasada', 'Fechado', { valor_total: 3000 }), JOB('JR2', 'Bia Depois', 'Entregue', { valor_total: 2000 }), JOB('JR3', 'Caio Orçamento', 'Orçamento', { valor_total: 5000 }), JOB('JR4', 'Dani Pago', 'Fechado', { valor_total: 800 }));
    st.tabelas.extrato.push(LAN('XR1', antes, 'Ana Atrasada - sinal', 1000, 'Pago', 'JR1'), LAN('XR2', antes, 'Ana Atrasada - parcela', 1500, 'Previsto', 'JR1'),
      LAN('XR3', prox, 'Bia Depois - parcela', 5000, 'Previsto', 'JR2'), LAN('XR4', antes, 'Dani Pago - tudo', 800, 'Pago', 'JR4'));
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const R = await p.evaluate(() => { const r = A.c.aReceber(); return { total: r.total, atr: r.atrasado, semData: r.semData, nomes: r.itens.map(x => x.j['CLIENTE']), bia: r.itens.find(x => x.j.ID === 'JR2').parcelas.map(x => x.valor) }; });
    certo(JSON.stringify(R.nomes) === JSON.stringify(['Ana Atrasada', 'Bia Depois']), 'quem deve (orçamento e pago ficam de fora; atrasado primeiro): ' + R.nomes);
    certo(R.total === 4000 && R.atr === 1500 && R.semData === 500 && R.bia[0] === 2000, 'contas: ' + JSON.stringify(R));
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=aReceber]'); await calmo(p);
    const t = await p.textContent('#s2');
    certo(/R\$\s1\.500,00 atrasado/.test(t) && /Sem data combinada/.test(t) && /Atrasado/.test(t), 'janela: ' + t.slice(0, 400));
    certo(await p.$$eval('#s2 .rjob a.whats', x => x.length) === 2, 'falta o botão de lembrar no WhatsApp');
    await conferirLayout(p, 'a receber');
    await clica(p, '#s2 .rjob .rjh[data-id="JR1"]'); await calmo(p);
    certo(await p.isVisible('#s2 #jC') && await p.$eval('#jC', i => i.value) === 'Ana Atrasada', 'tocar no cliente abre o trabalho');
  }],
  ['relatório do mês: pedidos, fecharam, vendido, de onde vieram, o que vendeu, por que não fechou e quem espera resposta', async (st, abrir) => {
    const d = m0 + '-05', dA = addMes(m0, -1) + '-05', velho = addMes(m0, -1) + '-01';
    const crm = o => JSON.stringify(o);
    st.tabelas.trabalhos.push(JOB('JV1', 'Ana Insta', 'Fechado', { valor_total: 3000, crm: crm({ origem: 'Instagram', enviado: d, fechado: d }) }),
      JOB('JV2', 'Bia Indica', 'Perdido', { tipo_de_evento: '15 anos', valor_total: 2000, crm: crm({ origem: 'Indicação', enviado: d, perdido: d, motivo: 'Preço' }) }),
      JOB('JV3', 'Caio Espera', 'Orçamento', { valor_total: 1500, crm: crm({ origem: 'Instagram', enviado: velho, contato: velho }) }),
      JOB('JV4', 'Dani Antes', 'Fechado', { valor_total: 1000, crm: crm({ origem: 'Google', enviado: dA, fechado: dA }) }));
    const p = await abrir({ larg: 1280, alt: 900 });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(m => { A.ui.view = 'trabalhos'; A.ui.jseg = 'relatorio'; A.ui.mes = m; A.render(false); }, m0); await calmo(p);
    const t = await p.textContent('#view');
    certo(/Relatório/.test(await p.textContent('#view .seg')), 'sem a aba Relatório');
    const r = await p.evaluate(m => { const r = A.c.relatorio(m); return [r.pedidos, r.fechados, r.perdidos, r.vendido, r.taxa, r.origem.map(([n, x]) => n + ':' + x.n + '/' + x.fechou).join(), r.motivos.map(([n]) => n).join(), r.esperando.map(j => j['CLIENTE']).join()]; }, m0);
    certo(JSON.stringify(r) === JSON.stringify([2, 1, 1, 3000, 50, 'Instagram:1/1,Indicação:1/0', 'Preço', 'Caio Espera']), 'números: ' + JSON.stringify(r));
    certo(/De onde vieram os clientes/.test(t) && /Preço/.test(t) && /Caio Espera/.test(t) && /\+R\$\s2\.000 vs/.test(t), 'tela: ' + t.slice(0, 500));
    await conferirLayout(p, 'relatório de vendas');
  }],
] };
