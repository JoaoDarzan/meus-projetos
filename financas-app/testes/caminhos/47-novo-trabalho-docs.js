/* Etapa 47 · Novo trabalho já com documentos (contrato, comprovante, nota) e novo trabalho a partir do dia da Agenda (data já preenchida). Dados inventados. */
const { calmo, clica, certo, conferirLayout } = require('../ajuda');
const PNG = n => ({ name: n, mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
module.exports = { etapa: 'Novo trabalho com documentos', testes: [
  ['novo trabalho: anexar contrato e comprovante antes de criar; tirar um que escolheu errado; tudo vai junto', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=novoJ]'); await calmo(p);
    certo(await p.$$eval('#jAnxN .xgrupo', g => g.map(x => x.dataset.g).join()) === 'contrato,comprovante,nota', 'Novo trabalho sem os 3 grupos de documentos');
    const pg2 = await p.context().newPage(); await pg2.setContent('<h1>Contrato teste</h1>'); const pdf = await pg2.pdf({ width: '400px', height: '560px' }); await pg2.close();
    await p.setInputFiles('#nArq-contrato', { name: 'contrato_ana.pdf', mimeType: 'application/pdf', buffer: pdf });
    await p.setInputFiles('#nArq-comprovante', PNG('sinal pix.png'));
    await p.setInputFiles('#nArq-nota', PNG('errado.png'));
    certo(await p.$$eval('#jAnxN .xp .t', x => x.map(e => e.textContent).join('|')) === 'contrato_ana.pdf|sinal pix.png|errado.png', 'lista dos escolhidos');
    await clica(p, '#jAnxN .xgrupo[data-g=nota] [data-a=tiraPend]');
    certo(await p.$$eval('#jAnxN .xp', x => x.length) === 2, 'não tirou o arquivo errado');
    await conferirLayout(p, 'novo trabalho com documentos');
    await p.fill('#jC', 'Cliente Docs Novo'); await clica(p, '#s2 [data-a=etapaJ][data-v="Fechado"]');
    await clica(p, '#s2 .save');
    const J = () => st.linhas('trabalhos').find(r => r.cliente === 'Cliente Docs Novo');
    await p.waitForFunction(() => A.db.linhas('ANEXOS').length >= 2, null, { timeout: 15000 }); await calmo(p);
    certo(J() && J().etapa === 'Fechado', 'trabalho não foi criado: ' + JSON.stringify(J()));
    const xs = await p.evaluate(() => A.db.linhas('ANEXOS').map(x => [x['TRABALHO'], x['TIPO'], x['NOME']]));
    certo(xs.length === 2 && xs.every(x => x[0] === J().id) && xs.map(x => x[1]).sort().join() === 'Comprovante,Contrato', 'anexos: ' + JSON.stringify(xs));
    await p.waitForFunction(() => document.querySelectorAll('#jAnx .xmini').length === 2, null, { timeout: 15000 });
    certo(!(await p.$('#scrim2[hidden]')), 'a ficha do trabalho novo abriu mostrando os documentos');
  }],
  ['Agenda: tocar num dia e abrir "novo trabalho neste dia" já com a data e Fechado', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'tarefas'; A.ui.agseg = 'fazer'; A.ui.mes = '2026-10'; A.render(false); });
    await clica(p, '#view .cd[data-v="2026-10-30"]'); await calmo(p);
    await clica(p, '#s2 [data-a=novoJ][data-v="2026-10-30"]'); await calmo(p);
    certo(await p.$eval('#jD', i => i.value) === '2026-10-30', 'data não veio preenchida: ' + await p.$eval('#jD', i => i.value));
    certo(await p.$eval('#s2 [data-a=etapaJ][data-v="Fechado"]', b => b.getAttribute('aria-pressed')) === 'true', 'não veio como Fechado');
    certo(await p.$('#jAnxN .xgrupo'), 'sem documentos no novo trabalho pela agenda');
  }],
  ['horário do trabalho (começa e termina): grava, aparece no cartão e na Agenda, e editar não apaga de onde veio', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JHORA', user_id: 'u-joao', cliente: 'Cliente Hora', tipo_de_evento: 'Casamento', data_do_evento: '2026-11-14', etapa: 'Fechado', valor_total: 2000, crm: JSON.stringify({ origem: 'Instagram' }) });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=editJ][data-id="JHORA"]'); await calmo(p);
    await p.fill('#jH', '14:00'); await p.fill('#jHf', '19:30'); await clica(p, '#s2 .save'); await calmo(p);
    const k = JSON.parse(st.linhas('trabalhos').find(r => r.id === 'JHORA').crm);
    certo(k.hora === '14:00' && k.fim === '19:30' && k.origem === 'Instagram', 'CRM: ' + JSON.stringify(k));
    certo(/14:00 às 19:30/.test(await p.textContent('#view .job[data-id="JHORA"]')), 'cartão sem o horário');
    await p.evaluate(() => { A.ui.view = 'tarefas'; A.ui.agseg = 'fazer'; A.render(false); });
    certo(/14:00 às 19:30/.test(await p.textContent('#view .ag-prox')), 'Agenda sem o horário: ' + await p.textContent('#view .ag-prox'));
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.render(false); });
    await clica(p, '#view [data-a=editJ][data-id="JHORA"]'); await calmo(p);
    certo(await p.$eval('#jH', i => i.value) === '14:00' && await p.$eval('#jHf', i => i.value) === '19:30', 'a ficha não mostra o horário salvo');
    await conferirLayout(p, 'horário do trabalho');
  }],
] };
