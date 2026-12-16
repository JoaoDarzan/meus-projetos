/* Etapa 44 · Clientes (como no Finance Maker): trabalhos com o mesmo WhatsApp viram um cliente só; ficha com
   trabalhos, quanto pagou, "Chamar de novo" e "Novo trabalho" já preenchido. Dados inventados. */
const { calmo, clica, certo, conferirLayout } = require('../ajuda');
module.exports = { etapa: 'Clientes', testes: [
  ['mesmo WhatsApp = um cliente; ficha chama no WhatsApp e cria trabalho preenchido', async (st, abrir) => {
    const t = (id, data, etapa, fone) => ({ id, user_id: 'u-joao', cliente: 'Cliente Teste Silva', tipo_de_evento: 'Aniversário', data_do_evento: data, etapa, valor_total: 1000, telefone: fone });
    st.tabelas.trabalhos.push(t('JCLI1', '2026-05-10', 'Entregue', '(19) 98888-7777'), t('JCLI2', '2026-11-20', 'Fechado', '19988887777'));
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const cl = await p.evaluate(() => A.c.clientes().filter(x => x.nome === 'Cliente Teste Silva').map(x => [x.trabalhos.length, x.fechados]));
    certo(cl.length === 1 && cl[0][0] === 2 && cl[0][1] === 2, 'não juntou pelo WhatsApp: ' + JSON.stringify(cl));
    await p.evaluate(() => { Object.assign(A.ui, { view: 'trabalhos', jseg: 'clientes' }); A.render(false); }); await calmo(p);
    await conferirLayout(p, 'lista de clientes');
    await clica(p, '#view [data-a=abreCli]:has-text("Cliente Teste Silva")'); await calmo(p);
    const href = await p.$eval('#s2 a.whats', a => a.href);
    certo(/wa\.me\/5519988887777\?text=Oi%20Cliente/.test(href), 'link do WhatsApp: ' + href);
    certo(await p.$$eval('#s2 [data-a=editJ]', b => b.length) === 2, 'a ficha não lista os 2 trabalhos');
    await conferirLayout(p, 'ficha do cliente');
    await clica(p, '#s2 [data-a=novoJCli]'); await calmo(p);
    certo(await p.$eval('#jC', i => i.value) === 'Cliente Teste Silva' && /9888/.test(await p.$eval('#jW', i => i.value)), 'novo trabalho não veio preenchido');
  }],
] };
