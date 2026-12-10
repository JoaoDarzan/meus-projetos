/* Etapa 41 · Extrato: no mesmo dia, a compra mais nova aparece primeiro (hora que o banco mandou, "às HH:MM" na OBS;
   sem hora, quando o lançamento entrou no app). E dinheiro de dívida (Transferência › Dívida) não é entrada. Valores inventados. */
const { HOJE, calmo, certo, clica, conferirLayout } = require('../ajuda');
module.exports = { etapa: 'Extrato com o mais novo primeiro', testes: [
  ['mesmo dia: mais recente em cima; dívida recebida não conta como "Entrou"', async (st, abrir) => {
    const base = { user_id: 'u-joao', data: HOJE, banco: 'PicPay', tipo: 'conta', status: 'Pago', parcela: '' };
    st.tabelas.extrato.push(
      Object.assign({ id: 'LOF-ord-cedo', descricao: 'Padaria cedo', grupo: 'Desejos', valor: -9, categoria: 'Alimentação', subcategoria: 'Padaria', obs: 'Open Finance · OF ord-cedo · às 08:10', criado_em: HOJE + 'T05:00:00Z' }, base),
      Object.assign({ id: 'LOF-ord-noite', descricao: 'Lanche noite', grupo: 'Desejos', valor: -30, categoria: 'Alimentação', subcategoria: 'Restaurante e lanche', obs: 'Open Finance · OF ord-noite · às 21:40', criado_em: HOJE + 'T05:00:00Z' }, base),
      Object.assign({ id: 'LA-ord-mao', descricao: 'Anotado agora', grupo: 'Desejos', valor: -5, categoria: 'Alimentação', subcategoria: 'Padaria', obs: '', criado_em: HOJE + 'T23:00:00Z' }, base),
      Object.assign({ id: 'LOF-ord-divida', descricao: 'Pix de dívida', grupo: 'Transferência', valor: 2500, categoria: 'Transferência', subcategoria: 'Dívida', obs: 'Open Finance · OF ord-divida', criado_em: HOJE + 'T05:00:00Z' }, base));
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { Object.assign(A.ui, { view: 'fin', fseg: 'extrato', filtro: 'saidas', q: '' }); A.render(false); }); await calmo(p);
    const txt = await p.$eval('#view', v => v.textContent);
    const pos = ['Anotado agora', 'Lanche noite', 'Padaria cedo'].map(t => txt.indexOf(t));
    certo(pos.every(x => x >= 0) && pos[0] < pos[1] && pos[1] < pos[2], 'ordem do dia errada (esperado: anotado agora, lanche 21:40, padaria 08:10): ' + pos);
    const r = await p.evaluate(() => { const r = A.c.resumo(A.ui.mes); return { entrou: r.ent.some(l => l.id === 'LOF-ord-divida'), gasto: A.c.ehGasto(A.c.lancs().find(l => l.id === 'LOF-ord-divida')) }; });
    certo(!r.entrou && !r.gasto, 'dívida recebida contou como entrada ou gasto: ' + JSON.stringify(r));
    await conferirLayout(p, 'extrato com o mais novo primeiro');
  }],
  ['v95: horário do banco fica fixo (não é anotação, não some ao salvar) e o Revisar no celular não encavala', async (st, abrir) => {
    st.tabelas.extrato.push({ user_id: 'u-joao', id: 'LOF-hora-1', data: HOJE, banco: 'PicPay', tipo: 'conta', status: 'Pago', parcela: '', descricao: 'Pix enviado para Fulano de Tal da Silva Santos Teste', grupo: '', valor: -350, categoria: '', subcategoria: '', obs: 'Open Finance · OF 3c78275b-40c6-4668-9c7c-ee0224913877 · às 10:40 · Trabalho JNAOEXISTE · Custo Freelancer · conferir: foi freela?', criado_em: HOJE + 'T05:00:00Z' });
    const p = await abrir({ larg: 360, alt: 740 });
    await p.evaluate(() => { Object.assign(A.ui, { view: 'fin', fseg: 'revisar', rvfil: 'conferir', rvq: 'fulano' }); A.render(false); }); await calmo(p);
    const card = await p.$eval('#view .rvg', el => { const b = s => el.querySelector(s).getBoundingClientRect(); return { txt: el.textContent.replace(/\s+/g, ' '), t: b('.rvg-top .t'), v: b('.rvg-top .v'), ok: b('[data-a=rvOk]'), mu: b('.rvg-a [data-a=editL]') }; });
    certo(/às 10:40/.test(card.txt) && !/JNAOEXISTE|Custo Freelancer|Open Finance/.test(card.txt), 'cartão do conferir sem o horário ou com marcas internas: ' + card.txt);
    certo(card.t.right <= card.v.left + 1, 'nome do lançamento passou por cima do valor');
    certo(Math.abs(card.ok.top - card.mu.top) < 2, '"Está certo" e "Mudar" não ficaram lado a lado');
    await conferirLayout(p, 'revisar conferir 360');
    await clica(p, '#view .rvg [data-a=editL]'); await calmo(p);
    certo(await p.$eval('#fO', i => i.value) === '' || !/às \d/.test(await p.$eval('#fO', i => i.value)), 'horário apareceu na anotação');
    certo(/10:40/.test(await p.$eval('#fHora', e => e.textContent)), 'horário do banco não aparece no formulário');
    await p.fill('#fO', 'teste de anotação');
    await p.selectOption('#fC', { index: 1 }); await clica(p, '#s2 .save'); await calmo(p);
    const r = st.linhas('extrato').find(x => x.id === 'LOF-hora-1');
    certo(/às 10:40/.test(r.obs) && /teste de anotação/.test(r.obs), 'salvar perdeu o horário do banco: ' + r.obs);
    await p.evaluate(() => { Object.assign(A.ui, { view: 'fin', fseg: 'extrato', rvq: '' }); A.render(false); }); await calmo(p);
    certo(/às 10:40/.test(await p.$eval('[data-a=editL][data-id="LOF-hora-1"]', e => e.textContent)), 'extrato sem o horário da compra');
  }],
] };
