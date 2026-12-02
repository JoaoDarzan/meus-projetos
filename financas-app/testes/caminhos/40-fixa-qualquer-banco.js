/* Etapa 40 · Conta fixa de "Qualquer banco" (v73): o seguro pode ser pago de qualquer conta; a previsão não pede banco
   no Revisar (o robô liga o pagamento quando aparecer) e o formulário oferece "Qualquer banco". Valores inventados. */
const { HOJE, calmo, clica, certo, conferirLayout } = require('../ajuda');
module.exports = { etapa: 'Conta fixa de qualquer banco', testes: [
  ['seguro de "Qualquer banco": a previsão do mês não vai para o Revisar e o formulário oferece a opção', async (st, abrir) => {
    st.tabelas.fixas.push({ id: 'FSEG', user_id: 'u-joao', descricao: 'Seguro teste', valor: 115, dia: 27, banco: 'Qualquer banco', tipo: 'conta', grupo: 'Necessidades', categoria: 'Carro e transporte', subcategoria: 'Seguro', ativa: 'Sim' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const prev = await p.evaluate(() => A.c.lancs().filter(l => /^LFX-FSEG-/.test(l.id)).map(l => [l.banco, l.status]));
    certo(prev.length >= 1 && prev.every(([b, s]) => b === 'Qualquer banco' && s === 'Previsto'), 'previsões do seguro: ' + JSON.stringify(prev));
    certo(await p.evaluate(() => !A.c.paraRevisar('banco').some(l => /^LFX-FSEG-/.test(l.id))), 'a previsão do seguro apareceu no Revisar como "sem banco"');
    certo(await p.evaluate(() => A.c.paraRevisar('banco').length === 0 || A.c.paraRevisar('banco').every(l => l.status !== 'Previsto')), 'previsto não pede banco');
    await p.evaluate(() => { Object.assign(A.ui, { view: 'fin', fseg: 'fixas' }); A.render(false); }); await calmo(p);
    await clica(p, '#view [data-a=editF][data-id="FSEG"]');
    certo(await p.$eval('#xB', s => s.value) === 'Qualquer banco', 'o formulário não mostra "Qualquer banco"');
    await conferirLayout(p, 'conta fixa de qualquer banco');
  }],
] };
