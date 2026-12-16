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
  ['comprovante em PDF: o app lê valor, data e banco; ao criar o trabalho já vira recebimento ligado ao comprovante (uma vez só)', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const lido = await p.evaluate(() => [A.c.lerComprovante('Comprovante de transferência Pix 05/12/2026 às 14:02 Valor R$ 1.500,00 Origem Fulano Banco X Destino João Nu Pagamentos S.A.'), A.c.lerComprovante('Pix enviado 7 de dezembro de 2026 R$ 80,00 para PicPay'), A.c.lerComprovante('nada aqui')]);
    certo(JSON.stringify(lido) === JSON.stringify([{ valor: 1500, data: '2026-12-05', banco: 'Nubank' }, { valor: 80, data: '2026-12-07', banco: 'PicPay' }, { valor: 0, data: '', banco: '' }]), 'leitura: ' + JSON.stringify(lido));
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=novoJ]'); await calmo(p);
    const pg2 = await p.context().newPage(); await pg2.setContent('<p style="font:20px sans-serif">Comprovante Pix<br>05/12/2026<br>Valor R$ 1.500,00<br>Destino: Joao - Nu Pagamentos</p>'); const pdf = await pg2.pdf({ width: '400px', height: '560px' }); await pg2.close();
    await p.setInputFiles('#nArq-comprovante', { name: 'pix sinal.pdf', mimeType: 'application/pdf', buffer: pdf });
    await p.waitForFunction(() => { const i = document.querySelector('#jAnxN [data-f=valor]'); return i && i.value; }, null, { timeout: 15000 });
    const f = await p.evaluate(() => ['valor', 'data', 'banco'].map(k => document.querySelector(`#jAnxN [data-f=${k}]`).value));
    certo(JSON.stringify(f) === JSON.stringify(['1.500,00', '2026-12-05', 'Nubank']) || JSON.stringify(f) === JSON.stringify(['1500,00', '2026-12-05', 'Nubank']), 'preencheu: ' + JSON.stringify(f));
    await conferirLayout(p, 'comprovante lido no novo trabalho');
    await p.fill('#jC', 'Cliente Pix Lido'); await p.fill('#jV', '4000'); await clica(p, '#s2 [data-a=etapaJ][data-v="Fechado"]');
    await clica(p, '#s2 .save');
    await p.waitForFunction(() => A.db.linhas('ANEXOS').length >= 1, null, { timeout: 15000 }); await calmo(p);
    const J = st.linhas('trabalhos').find(r => r.cliente === 'Cliente Pix Lido');
    const R = st.linhas('extrato').filter(r => (r.obs || '').includes('Trabalho ' + J.id));
    certo(R.length === 1 && R[0].valor === 1500 && R[0].status === 'Pago' && R[0].banco === 'Nubank' && R[0].grupo === 'Renda' && R[0].data === '2026-12-05', 'recebimento: ' + JSON.stringify(R));
    const X = await p.evaluate(() => A.db.linhas('ANEXOS').map(x => [x['TIPO'], x['LANÇAMENTO'], x['VALOR']]));
    certo(X.length === 1 && X[0][0] === 'Comprovante' && X[0][1] === R[0].id && +X[0][2] === 1500, 'anexo ligado: ' + JSON.stringify(X));
    certo(await p.evaluate(id => A.c.faltaReceber(A.db.achar('TRABALHOS', id)), J.id) === 2500, 'falta receber 2.500');
  }],
  ['freelas e gastos: descontam do valor do trabalho, ficam a pagar (de qualquer banco) e dá para mudar e tirar', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=novoJ]'); await calmo(p);
    await p.fill('#jC', 'Cliente Freela'); await p.fill('#jV', '3000'); await p.fill('#jD', '2026-11-20'); await clica(p, '#s2 [data-a=etapaJ][data-v="Fechado"]');
    await clica(p, '#s2 [data-a=addCusto]'); await p.fill('#cusL .cus:nth-child(1) .cN', 'Lucas'); await p.fill('#cusL .cus:nth-child(1) .cV', '500');
    await clica(p, '#s2 [data-a=addCusto]'); await p.selectOption('#cusL .cus:nth-child(2) .cT', 'Aluguel de equipamento'); await p.fill('#cusL .cus:nth-child(2) .cN', 'Drone'); await p.fill('#cusL .cus:nth-child(2) .cV', '200');
    certo(/Você fica com R\$\s2\.300,00/.test(await p.textContent('#cusS')), 'conta da sobra: ' + await p.textContent('#cusS'));
    await conferirLayout(p, 'freelas no novo trabalho');
    await clica(p, '#s2 .save'); await calmo(p);
    const J = st.linhas('trabalhos').find(r => r.cliente === 'Cliente Freela');
    const G = () => st.linhas('extrato').filter(r => (r.obs || '').includes('Trabalho ' + J.id)).map(r => [r.descricao, r.valor, r.status, r.banco, r.categoria, r.subcategoria || r.sub_categoria, r.data]).sort();
    certo(JSON.stringify(G()) === JSON.stringify([['Drone - Cliente Freela', -200, 'Previsto', 'Qualquer banco', 'Trabalho', 'Equipamentos', '2026-11-20'], ['Lucas - Cliente Freela', -500, 'Previsto', 'Qualquer banco', 'Trabalho', 'Equipe e freelancers', '2026-11-20']]), 'gastos: ' + JSON.stringify(G()));
    certo(await p.evaluate(id => A.c.sobraTrabalho(A.db.achar('TRABALHOS', id)), J.id) === 2300, 'sobra do trabalho');
    await clica(p, `#view [data-a=editJ][data-id="${J.id}"]`); await calmo(p);
    certo(await p.$$eval('#cusL .cus', x => x.length) === 2, 'a ficha não mostra os 2 gastos');
    await p.fill('#cusL .cus:nth-child(1) .cV', '600');
    const drone = await p.$$eval('#cusL .cus', x => x.findIndex(r => r.querySelector('.cN').value === 'Drone'));
    await clica(p, `#cusL .cus:nth-child(${drone + 1}) [data-a=tiraCusto]`);
    await clica(p, '#s2 .save'); await calmo(p);
    certo(G().length === 1 && G()[0][0] === 'Lucas - Cliente Freela' && G()[0][1] === -600, 'mudar e tirar: ' + JSON.stringify(G()));
  }],
  ['print (imagem) do comprovante: aparece "Lendo o comprovante…" e o app preenche valor, data e banco sozinho', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const pg2 = await p.context().newPage(); await pg2.setViewportSize({ width: 600, height: 420 });
    await pg2.setContent('<div style="font:28px Arial;padding:30px;background:#fff;color:#000;line-height:1.6">Comprovante de transferência<br>Valor R$ 250,00<br>Data 05/12/2026<br>Destino Nu Pagamentos</div>');
    const png = await pg2.screenshot(); await pg2.close();
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=novoJ]'); await calmo(p);
    await p.setInputFiles('#nArq-comprovante', { name: 'print pix.png', mimeType: 'image/png', buffer: png });
    await p.waitForSelector('#aguarde:not([hidden])', { timeout: 5000 });
    certo(/Lendo o comprovante/.test(await p.textContent('#aguarde')), 'sem o aviso de aguarde');
    await p.waitForSelector('#aguarde[hidden]', { state: 'attached', timeout: 60000 });
    const f = await p.evaluate(() => ['valor', 'data', 'banco'].map(k => document.querySelector(`#jAnxN [data-f=${k}]`).value));
    certo(/^250,00$/.test(f[0]) && f[1] === '2026-12-05' && f[2] === 'Nubank', 'leu do print: ' + JSON.stringify(f));
  }],
  ['Revisar: Pix de R$ 350 para o freela vira gasto do trabalho (sugere o trabalho do gasto previsto, que sai; entra no lucro e sai do Revisar)', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JFR', user_id: 'u-joao', cliente: 'Cliente do Freela', tipo_de_evento: 'Casamento', data_do_evento: '2026-10-20', etapa: 'Entregue', valor_total: 900 });
    st.tabelas.extrato.push(
      { id: 'LPREV', user_id: 'u-joao', data: '2026-10-20', banco: 'Qualquer banco', descricao: 'Lucas - Cliente do Freela', grupo: 'Necessidades', tipo: 'conta', valor: -350, categoria: 'Trabalho', subcategoria: 'Equipe e freelancers', status: 'Previsto', parcela: '', obs: 'Trabalho JFR · Custo Freelancer' },
      { id: 'LOF-FR1', user_id: 'u-joao', data: '2026-10-22', banco: 'PicPay', descricao: 'PIX enviado Lucas', grupo: '', tipo: 'conta', valor: -350, categoria: '', subcategoria: '', status: 'Pago', parcela: '', obs: 'Open Finance · OF aaaaaaaa-1111-2222-3333-444444444444 · conferir' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'editL'; b.dataset.id = 'LOF-FR1'; b.id = 'abreTeste'; document.getElementById('view').appendChild(b); });
    await clica(p, '#abreTeste'); await calmo(p);
    certo(await p.$eval('#fJ', s => s.value) === 'JFR' && await p.$eval('#fJT', s => s.value) === 'Freelancer', 'não sugeriu o trabalho do gasto previsto');
    certo(!st.linhas('extrato').some(x => x.id === 'LPREV') && /Trabalho JFR · Custo Freelancer/.test(st.linhas('extrato').find(x => x.id === 'LOF-FR1').obs), 'o app não juntou sozinho o Pix com o freela a pagar');
    await conferirLayout(p, 'gasto ligado ao trabalho');
    await clica(p, '#s2 .save'); await calmo(p);
    const L = st.linhas('extrato').find(x => x.id === 'LOF-FR1');
    certo(L.categoria === 'Trabalho' && L.subcategoria === 'Equipe e freelancers' && L.grupo === 'Necessidades' && /Trabalho JFR · Custo Freelancer/.test(L.obs) && !/conferir/.test(L.obs) && /OF aaaaaaaa/.test(L.obs), 'gasto: ' + JSON.stringify(L));
    certo(!st.linhas('extrato').some(x => x.id === 'LPREV'), 'o gasto previsto não saiu (contaria 2 vezes)');
    certo(await p.evaluate(() => A.c.sobraTrabalho(A.db.achar('TRABALHOS', 'JFR'))) === 550, 'o trabalho não ficou com 550');
    await p.evaluate(() => { const b = document.getElementById('abreTeste'); if (b) b.remove(); const n = document.createElement('button'); n.dataset.a = 'editL'; n.dataset.id = 'LOF-FR1'; n.id = 'abreTeste2'; document.getElementById('view').appendChild(n); });
    await clica(p, '#abreTeste2'); await calmo(p);
    certo(await p.$eval('#fJ', s => s.value) === 'JFR' && !/Trabalho JFR/.test(await p.$eval('#fO', i => i.value)), 'ao abrir de novo, o trabalho vem marcado e a anotação limpa');
  }],
  ['freela já pago antes de anotar (o Pix veio do banco primeiro): ao pôr o freela no trabalho, o app usa o Pix e não cria "a pagar" duplicado', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JDUP', user_id: 'u-joao', cliente: 'Cliente Dup', tipo_de_evento: 'Casamento', data_do_evento: '2026-10-24', etapa: 'Entregue', valor_total: 900 });
    st.tabelas.extrato.push({ id: 'LOF-DUP1', user_id: 'u-joao', data: '2026-10-24', banco: 'PicPay', descricao: 'PIX enviado', grupo: '', tipo: 'conta', valor: -350, categoria: '', subcategoria: '', status: 'Pago', parcela: '', obs: 'Open Finance · OF bbbbbbbb-1111-2222-3333-444444444444 · conferir' },
      { id: 'LOF-OUTRO', user_id: 'u-joao', data: '2026-10-25', banco: 'PicPay', descricao: 'Mercado', grupo: 'Necessidades', tipo: 'conta', valor: -350, categoria: 'Alimentação', subcategoria: 'Mercado', status: 'Pago', parcela: '', obs: '' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=editJ][data-id="JDUP"]'); await calmo(p);
    await clica(p, '#s2 [data-a=addCusto]'); await p.fill('#cusL .cus:last-child .cN', 'Lucas'); await p.fill('#cusL .cus:last-child .cV', '350');
    await clica(p, '#s2 .save'); await calmo(p);
    const ex = st.linhas('extrato');
    certo(!ex.some(x => x.status === 'Previsto' && /Trabalho JDUP/.test(x.obs || '')), 'ficou um "a pagar" duplicado: ' + JSON.stringify(ex.filter(x => /JDUP/.test(x.obs || ''))));
    const L = ex.find(x => x.id === 'LOF-DUP1');
    certo(/Trabalho JDUP · Custo Freelancer/.test(L.obs) && L.categoria === 'Trabalho' && !/conferir/.test(L.obs) && /OF bbbbbbbb/.test(L.obs), 'o Pix não ficou ligado ao trabalho: ' + JSON.stringify(L));
    certo(ex.find(x => x.id === 'LOF-OUTRO').categoria === 'Alimentação' && !/JDUP/.test(ex.find(x => x.id === 'LOF-OUTRO').obs || ''), 'mexeu num gasto de mercado do mesmo valor');
    certo(await p.evaluate(() => A.c.sobraTrabalho(A.db.achar('TRABALHOS', 'JDUP'))) === 550, 'a conta do trabalho não ficou 550');
  }],
  ['recebimento não duplica: comprovante com o Pix já no banco, Pix que chega depois e vincular no Revisar', async (st, abrir) => {
    const OF = n => `Open Finance · OF ${n}aaaaaaa-1111-2222-3333-444444444444 · conferir`;
    const ENT = (id, data, banco, valor, extra) => Object.assign({ id, user_id: 'u-joao', data, banco, descricao: 'PIX recebido', grupo: '', tipo: 'conta', valor, categoria: '', subcategoria: '', status: 'Pago', parcela: '', obs: '' }, extra || {});
    st.tabelas.trabalhos.push({ id: 'JRA', user_id: 'u-joao', cliente: 'Cliente Banco Antes', tipo_de_evento: 'Casamento', data_do_evento: '2026-10-20', etapa: 'Entregue', valor_total: 900 },
      { id: 'JRB', user_id: 'u-joao', cliente: 'Cliente Banco Depois', tipo_de_evento: 'Casamento', data_do_evento: '2026-10-21', etapa: 'Entregue', valor_total: 700 },
      { id: 'JRC', user_id: 'u-joao', cliente: 'Cliente Revisar', tipo_de_evento: 'Casamento', data_do_evento: '2026-10-22', etapa: 'Entregue', valor_total: 600 });
    st.tabelas.extrato.push(ENT('LOF-RA', '2026-10-24', 'Nubank', 900, { obs: OF('a') }),
      ENT('LMANB', '2026-10-20', 'PicPay', 700, { descricao: 'Cliente Banco Depois - pagamento', grupo: 'Renda', categoria: 'Darzan Produções', subcategoria: 'Casamento', obs: 'Trabalho JRB · Recebido pelo app' }),
      ENT('LOF-RB', '2026-10-22', 'Nubank', 700, { obs: OF('b') }),
      ENT('LOF-RC', '2026-10-23', 'Inter', 600, { obs: OF('c') }),
      { id: 'LJP-JRC', user_id: 'u-joao', data: '2026-10-25', banco: 'PicPay', descricao: 'Cliente Revisar - parcela', grupo: 'Renda', tipo: 'conta', valor: 600, categoria: 'Darzan Produções', subcategoria: 'Casamento', status: 'Previsto', parcela: '', obs: 'Trabalho JRC' });
    st.tabelas.anexos.push({ id: 'XMANB', user_id: 'u-joao', trabalho: 'JRB', lancamento: 'LMANB', nome: 'Comprovante', tipo: 'Comprovante', data: '2026-10-20', arquivo: 'image/png', tamanho: 10, valor: 700 });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const ex = () => st.linhas('extrato'), L = id => ex().find(x => x.id === id);
    /* 2) anotado antes, Pix chegou depois por outro banco: fica só o do banco, ligado, com o comprovante */
    certo(!L('LMANB') && /Trabalho JRB/.test(L('LOF-RB').obs) && L('LOF-RB').categoria === 'Darzan Produções' && /OF baaaaaaa/.test(L('LOF-RB').obs) && st.linhas('anexos').find(x => x.id === 'XMANB').lancamento === 'LOF-RB', 'recebimento duplicado (anotado + banco): ' + JSON.stringify([L('LMANB'), L('LOF-RB')]));
    certo(await p.evaluate(() => A.c.recebido(A.db.achar('TRABALHOS', 'JRB'))) === 700, 'recebido do trabalho B não é 700');
    /* 1) comprovante anexado no trabalho com o Pix já no banco: liga o do banco, não cria outro */
    await p.evaluate(() => { A.ui.view = 'trabalhos'; A.ui.jseg = 'quadro'; A.render(false); });
    await clica(p, '#view [data-a=editJ][data-id="JRA"]'); await calmo(p);
    await p.fill('#rV', '900'); await p.fill('#rDt', '2026-10-23'); await p.selectOption('#rB', 'PicPay'); await clica(p, '#s2 [data-a=receber]'); await calmo(p);
    certo(ex().filter(x => x.valor === 900 && x.status !== 'Cancelado' && /Trabalho JRA/.test(x.obs || '')).length === 1 && /Trabalho JRA/.test(L('LOF-RA').obs) && !/conferir/.test(L('LOF-RA').obs), 'registrar recebimento duplicou o Pix do banco: ' + JSON.stringify(ex().filter(x => /JRA/.test(x.obs || '') || x.id === 'LOF-RA')));
    /* 3) Revisar: vincular o Pix ao trabalho (já sugere pelo "a receber" igual) e o "a receber" sai */
    await p.evaluate(() => { document.getElementById('scrim2').hidden = true; const b = document.createElement('button'); b.dataset.a = 'editL'; b.dataset.id = 'LOF-RC'; b.id = 'abreRC'; document.getElementById('view').appendChild(b); });
    await clica(p, '#abreRC'); await calmo(p);
    certo(await p.$eval('#fJR', s => s.value) === 'JRC' && /parcela de R\$\s600,00 a receber/.test(await p.textContent('#s2')), 'não sugeriu o trabalho da parcela igual');
    await conferirLayout(p, 'vincular recebimento no revisar');
    await clica(p, '#s2 .save'); await calmo(p);
    certo(/Trabalho JRC/.test(L('LOF-RC').obs) && !/conferir/.test(L('LOF-RC').obs) && L('LOF-RC').categoria === 'Darzan Produções' && L('LJP-JRC').status === 'Cancelado', 'vincular no Revisar: ' + JSON.stringify([L('LOF-RC'), L('LJP-JRC')]));
    certo(await p.evaluate(() => [A.c.recebido(A.db.achar('TRABALHOS', 'JRC')), A.c.aReceber().itens.some(x => x.j.ID === 'JRC')]).then(r => r[0] === 600 && !r[1]), 'trabalho C: recebido 600 e nada a receber');
  }],
  ['nunca dois do mesmo dinheiro: gasto anotado à mão com o Pix já no banco, e anotado antes do Pix chegar', async (st, abrir) => {
    const B = (id, data, banco, valor, n) => ({ id, user_id: 'u-joao', data, banco, descricao: 'PIX ENVIADO', grupo: '', tipo: 'conta', valor, categoria: '', subcategoria: '', status: 'Pago', parcela: '', obs: `Open Finance · OF ${n}aaaaaaa-1111-2222-3333-444444444444 · às 10:40 · conferir` });
    st.tabelas.extrato.push(B('LOF-G1', '2026-10-25', 'Nubank', -80, 'd'), B('LOF-G2', '2026-10-24', 'Inter', -45, 'e'),
      { id: 'LMANUAL45XYZ', user_id: 'u-joao', data: '2026-10-21', banco: 'PicPay', descricao: 'Almoço equipe', grupo: 'Necessidades', tipo: 'conta', valor: -45, categoria: 'Alimentação', subcategoria: 'Restaurante', status: 'Pago', parcela: '', obs: '' });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const L = id => st.linhas('extrato').find(x => x.id === id);
    certo(!L('LMANUAL45XYZ') && L('LOF-G2').categoria === 'Alimentação' && L('LOF-G2').descricao === 'Almoço equipe' && !/conferir/.test(L('LOF-G2').obs) && /OF eaaaaaaa/.test(L('LOF-G2').obs), 'anotado antes + Pix depois: ' + JSON.stringify([L('LMANUAL45XYZ'), L('LOF-G2')]));
    const antes = st.linhas('extrato').length;
    await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'novoL'; b.dataset.t = 'saida'; b.id = 'gTeste'; document.getElementById('view').appendChild(b); });
    await clica(p, '#gTeste'); await calmo(p);
    await p.fill('#fV', '80'); await p.fill('#fD', 'Gasolina'); await p.fill('#fDt', '2026-10-26'); await p.selectOption('#fB', 'Nubank');
    await p.selectOption('#fC', 'Carro e transporte'); await calmo(p);
    await clica(p, '#s2 .save'); await calmo(p);
    certo(st.linhas('extrato').length === antes && L('LOF-G1').descricao === 'Gasolina' && L('LOF-G1').categoria === 'Carro e transporte' && !/conferir/.test(L('LOF-G1').obs), 'gastei com o Pix já no banco duplicou: ' + JSON.stringify(L('LOF-G1')));
  }],
] };
