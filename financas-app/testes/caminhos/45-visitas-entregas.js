/* Etapa 45 · Visitas e reuniões no trabalho (como no Finance Maker) e vídeo com prazo e link do Drive. Dados inventados. */
const { calmo, clica, certo, conferirLayout } = require('../ajuda');
const abrirJob = async (p, id) => { await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'lista'; A.render(false); }); await clica(p, `#view [data-a=editJ][data-id="${id}"]`); await p.waitForSelector('#s2 #jVid'); };
module.exports = { etapa: 'Visitas e entregas', testes: [
  ['marca visita, marca feita e apaga; vídeo ganha prazo e link do Drive', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JVIS1', user_id: 'u-joao', cliente: 'Cliente Visita', tipo_de_evento: 'Casamento', data_do_evento: '2026-12-30', etapa: 'Fechado', valor_total: 3000, local: 'Sítio Teste', entregas: '[ ] teaser' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await abrirJob(p, 'JVIS1');
    await clica(p, '#s2 [data-a=novaVis]'); await calmo(p);
    certo(await p.$eval('#vL', i => i.value) === 'Sítio Teste', 'local não veio do trabalho');
    await p.fill('.data-campo:has(#vD) .data-txt', '20/12/2026');
    await p.fill('#vH', '15:00'); await p.fill('#vO', 'Ver tomadas');
    await conferirLayout(p, 'marcar visita');
    await clica(p, '#s2 .save'); await calmo(p);
    let vs = await p.evaluate(() => A.c.visitas(A.db.achar('TRABALHOS', 'JVIS1')));
    certo(vs.length === 1 && vs[0].data === '2026-12-20' && vs[0].hora === '15:00' && vs[0].obs === 'Ver tomadas', 'visita não salvou: ' + JSON.stringify(vs));
    certo(await p.$eval('#jVis', s => /Visita técnica · 20\/dez/.test(s.textContent)), 'visita não aparece no trabalho');
    await clica(p, '#jVis [data-a=visOk]'); await calmo(p);
    certo((await p.evaluate(() => A.c.visitas(A.db.achar('TRABALHOS', 'JVIS1'))))[0].feito === true, 'não marcou feita');
    await clica(p, '#jVis [data-a=editVis]'); await calmo(p);
    await clica(p, '#s2 [data-a=apagaVis]'); await calmo(p);
    certo((await p.evaluate(() => A.c.visitas(A.db.achar('TRABALHOS', 'JVIS1')))).length === 0, 'não apagou');
    /* vídeo: prazo e link */
    await clica(p, '#jVid [data-a=editVid]'); await calmo(p);
    await p.$eval('#eP', i => { i.value = '2027-01-15'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.fill('#eL', 'javascript:alert(1)'); await clica(p, '#s2 .save'); await calmo(p);
    certo(await p.$('#eL') !== null, 'aceitou link que não é https');
    await p.fill('#eL', 'https://drive.google.com/teste'); await clica(p, '#s2 .save'); await calmo(p);
    const ent = await p.evaluate(() => [A.db.achar('TRABALHOS', 'JVIS1')['ENTREGAS'], A.c.entregas(A.db.achar('TRABALHOS', 'JVIS1'))]);
    certo(ent[0] === '[ ] teaser | 2027-01-15 | https://drive.google.com/teste' && ent[1][0].nome === 'teaser', 'vídeo: ' + JSON.stringify(ent));
    certo(await p.$eval('#jVid a[href^="https://drive"]', a => a.target === '_blank'), 'link do Drive não aparece');
    await conferirLayout(p, 'vídeo com prazo e link');
  }],
  ['agenda junta visitas: marcar pelo botão, aparece no dia e em "Próximo trabalho"', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JVIS2', user_id: 'u-joao', cliente: 'Cliente Agenda', tipo_de_evento: 'Corporativo', data_do_evento: '2026-11-05', etapa: 'Fechado', valor_total: 2000, entregas: '[ ] teaser | 2026-10-28\n[x] filme | 2026-10-29' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'tarefas'; A.ui.mes = '2026-10'; A.render(false); }); await calmo(p);
    certo(await p.$$eval('.ag-marcar .btn2', b => b.length) === 3, 'faltam os botões de marcar');
    await clica(p, '.ag-marcar [data-a=novaVis]'); await calmo(p);
    await p.selectOption('#vJ', 'JVIS2'); await p.selectOption('#vT', 'Reunião');
    await p.fill('.data-campo:has(#vD) .data-txt', '30/10/2026'); await p.fill('#vH', '10:00');
    await clica(p, '#s2 .save'); await calmo(p);
    await p.evaluate(() => { document.getElementById('scrim2').hidden = true; A.ui.view = 'tarefas'; A.ui.mes = '2026-10'; A.render(false); }); await calmo(p);
    const cel = await p.$eval('.cal [data-v="2026-10-30"]', b => [b.classList.contains('tem'), b.getAttribute('aria-label')]);
    certo(cel[0] && /1 visita ou reunião/.test(cel[1]), 'dia sem a visita: ' + cel);
    const p0 = await p.$eval('.ag-prox .prox1', e => e.textContent);
    certo(/Cliente Agenda/.test(p0) && /Reunião/.test(p0) && /às 10:00/.test(p0), 'próximo trabalho: ' + p0);
    await conferirLayout(p, 'agenda com visita');
    const avs = await p.evaluate(() => A.c.avisos().filter(a => /JVIS2/.test(a.ID)).map(a => a['QUANDO'] + ' ' + a['TITULO'] + ' / ' + a['CORPO']).sort());
    certo(avs.includes('2026-10-29 Amanhã: reunião Cliente Agenda / às 10:00') && avs.includes('2026-10-30 Hoje: reunião Cliente Agenda / às 10:00'), 'avisos da visita: ' + JSON.stringify(avs));
    certo(avs.includes('2026-10-28 Hoje: entregar teaser de Cliente Agenda / Corporativo') && !avs.some(x => /filme/.test(x)), 'aviso do prazo do vídeo: ' + JSON.stringify(avs));
    await clica(p, '.cal [data-v="2026-10-30"]'); await calmo(p);
    certo(await p.$eval('#s2', e => /Reunião · Cliente Agenda/.test(e.textContent)), 'o dia não mostra a visita');
  }],
] };
