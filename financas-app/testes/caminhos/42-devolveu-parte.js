/* Etapa 42 · "Alguém te devolveu uma parte?": no formulário do gasto, a parte devolvida vira uma linha Reembolso
   e o gasto fica só com a sua parte (o total do banco não muda). Valores inventados. */
const { HOJE, calmo, clica, certo, conferirLayout } = require('../ajuda');
module.exports = { etapa: 'Devolveram parte do gasto', testes: [
  ['restaurante de R$ 100 com R$ 40 devolvidos: gasto R$ 60 + R$ 40 reembolsado', async (st, abrir) => {
    st.tabelas.extrato.push({ id: 'LOF-dev-rest', user_id: 'u-joao', data: HOJE, banco: 'PicPay', tipo: 'conta', status: 'Pago', parcela: '', descricao: 'Restaurante teste', grupo: 'Desejos', valor: -100, categoria: 'Alimentação', subcategoria: 'Restaurante e lanche', obs: 'Open Finance · OF dev-rest' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { Object.assign(A.ui, { view: 'fin', fseg: 'extrato', filtro: 'tudo', q: '' }); A.render(false); }); await calmo(p);
    await clica(p, '#view [data-a=editL][data-id="LOF-dev-rest"]');
    await p.fill('#fDv', '40'); await conferirLayout(p, 'formulário com devolveu parte');
    await clica(p, 'button.save'); await calmo(p);
    const r = await p.evaluate(() => { const ls = A.c.lancs(); const a = ls.find(l => l.id === 'LOF-dev-rest'), d = ls.find(l => l.id === 'LDEV-OF-dev-rest');
      return { a: a && [a.valor, a.grupo, /OF dev-rest/.test(a.obs)], d: d && [d.valor, d.grupo, d.cat, d.banco], gasto: A.c.resumo(A.ui.mes).gastos.filter(l => /dev-rest/.test(l.id)).reduce((s, l) => s + l.valor, 0) }; });
    certo(r.a && r.a[0] === -60 && r.a[1] === 'Desejos' && r.a[2], 'gasto não ficou com R$ 60 (ou perdeu a marca do banco): ' + JSON.stringify(r));
    certo(r.d && r.d[0] === -40 && r.d[1] === 'Reembolso' && r.d[2] === 'Alimentação' && r.d[3] === 'PicPay', 'parte devolvida errada: ' + JSON.stringify(r));
    certo(r.gasto === -60, 'conta como gasto: ' + r.gasto);
  }],
] };
