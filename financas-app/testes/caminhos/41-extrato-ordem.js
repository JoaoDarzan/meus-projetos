/* Etapa 41 · Extrato: no mesmo dia, a compra mais nova aparece primeiro (hora que o banco mandou, "às HH:MM" na OBS;
   sem hora, quando o lançamento entrou no app). E dinheiro de dívida (Transferência › Dívida) não é entrada. Valores inventados. */
const { HOJE, calmo, certo, conferirLayout } = require('../ajuda');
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
] };
