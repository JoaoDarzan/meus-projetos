/* Etapa 49 · Recorrente com pacote mensal (igual ao Finance Maker): combinado, mensalidade a receber, quadro dos vídeos, captações e extras (dados inventados) */
const { HOJE, calmo, clica, certo, conferirLayout } = require('../ajuda');
const m0 = HOJE.slice(0, 7);
const addMes = (m, n) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
const JOB = (id, cliente, extra) => Object.assign({ id, user_id: 'u-joao', cliente, tipo_de_evento: 'Social media', valor_total: null, etapa: 'Recorrente', telefone: '19999990000', crm: null }, extra || {});
module.exports = { etapa: 'Pacote mensal', testes: [
  ['combinar o pacote, mensalidade vira a receber, vídeos no quadro (o que passa do combinado é extra), captação e cobrar extras', async (st, abrir) => {
    st.tabelas.trabalhos.push(JOB('JM', 'Loja Mensal'));
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'recorrentes'; A.render(false); });
    await clica(p, '#view [data-a=pacote][data-id="JM"]'); await calmo(p);
    await p.fill('#pV', '1500'); await p.fill('#pD', '10'); await p.fill('#pVi', '2'); await p.fill('#pCa', '1'); await p.fill('#pE', '2 reels e 1 captação');
    await clica(p, '#s2 [data-a=pacSalva]'); await calmo(p);
    const k = () => JSON.parse(st.linhas('trabalhos').find(j => j.id === 'JM').crm || '{}');
    certo(k().pacote && k().pacote.valor === 1500 && k().pacote.dia === 10 && k().pacote.videos === 2, 'pacote: ' + JSON.stringify(k()));
    const L = id => st.linhas('extrato').find(x => x.id === id);
    certo(L(`LMS-JM-${m0}`) && L(`LMS-JM-${m0}`).valor === 1500 && L(`LMS-JM-${m0}`).status === 'Previsto' && L(`LMS-JM-${m0}`).banco === 'Qualquer banco' && L(`LMS-JM-${addMes(m0, 1)}`), 'mensalidade a receber no mês e no próximo');
    for (const n of ['Reels 1', 'Reels 2']) { await p.fill('#vN', n); await clica(p, '#s2 [data-a=vidAdd]'); await calmo(p); }
    certo(await p.$eval('#vX', i => i.value) === '100,00', 'o 3º vídeo já vem como extra com o preço: ' + await p.$eval('#vX', i => i.value));
    await p.fill('#vN', 'Reels extra'); await clica(p, '#s2 [data-a=vidAdd]'); await calmo(p);
    for (let i = 0; i < 3; i++) { await clica(p, '#s2 .vcard:has(.t:text-is("Reels 1")) [data-a=vidMove][data-d="1"]'); await calmo(p); }
    await clica(p, '#s2 [data-a=capt][data-d="1"]'); await calmo(p);
    const q = k().quadro[m0];
    certo(q.length === 3 && q.find(v => v.nome === 'Reels 1').etapa === 3 && q.find(v => v.nome === 'Reels extra').extra && q.find(v => v.nome === 'Reels extra').valor === 100 && k().capt[m0] === 1, 'quadro: ' + JSON.stringify(k()));
    certo(await p.$eval('#s2 .vcol[data-e="3"]', e => /Reels 1/.test(e.textContent)), 'Reels 1 não foi para Entregue');
    await conferirLayout(p, 'quadro do pacote no celular');
    await clica(p, '#s2 [data-a=cobrarExtras]'); await calmo(p);
    const ex = st.linhas('extrato').filter(x => /^LEX-JM-/.test(x.id));
    certo(ex.length === 1 && ex[0].valor === 100 && ex[0].status === 'Previsto' && k().quadro[m0].find(v => v.extra).cobrado, 'extras cobrados: ' + JSON.stringify(ex));
    await clica(p, '#s2 [data-a=fechar]'); await calmo(p);
    certo(/1 de 2/.test(await p.textContent('#view .recp')), 'cartão do recorrente sem "1 de 2" entregues');
  }],
  ['mês que já foi pago (Pix com o nome do cliente) não vira a receber; a mensalidade prevista que sobrou some', async (st, abrir) => {
    st.tabelas.trabalhos.push(JOB('JP', 'Loja Paga', { crm: JSON.stringify({ pacote: { valor: 800, dia: 5, videos: 4, captacoes: 1 } }) }));
    st.tabelas.extrato.push({ id: 'XPG', user_id: 'u-joao', data: m0 + '-06', banco: 'PicPay', descricao: 'Pix Loja Paga', grupo: 'Renda', tipo: 'conta', valor: 800, categoria: 'Darzan Produções', subcategoria: 'Social media', status: 'Pago', parcela: '', obs: '' },
      { id: `LMS-JP-${m0}`, user_id: 'u-joao', data: m0 + '-05', banco: 'Qualquer banco', descricao: 'Loja Paga - mensalidade', grupo: 'Renda', tipo: 'conta', valor: 800, categoria: 'Darzan Produções', subcategoria: 'Social media', status: 'Previsto', parcela: '', obs: 'Trabalho JP · Mensalidade ' + m0 });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => A.db.garantirFixas()); await calmo(p);
    const L = id => st.linhas('extrato').find(x => x.id === id);
    certo(L(`LMS-JP-${m0}`).status === 'Cancelado' && L(`LMS-JP-${addMes(m0, 1)}`) && L(`LMS-JP-${addMes(m0, 1)}`).status === 'Previsto', 'mês pago: ' + JSON.stringify([L(`LMS-JP-${m0}`), L(`LMS-JP-${addMes(m0, 1)}`)]));
    certo(await p.evaluate(m => A.c.mesPacote(A.db.achar('TRABALHOS', 'JP'), m).sit, m0) === 'pago', 'selo pago');
  }],
] };
