/* Etapa 46 · Documentos do trabalho em 3 grupos (como no Finance Maker), com miniatura da foto e da 1ª página do PDF. Dados inventados. */
const { calmo, clica, certo, conferirLayout } = require('../ajuda');
const PNG = { name: 'print do pix.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
const abrirJob = async (p, id) => { await p.evaluate(() => { document.getElementById('scrim2').hidden = true; A.ui.view = 'trabalhos'; A.ui.jseg = 'lista'; A.render(false); }); await clica(p, `#view [data-a=editJ][data-id="${id}"]`); await p.waitForSelector('#s2 #jAnx'); };
module.exports = { etapa: 'Documentos', testes: [
  ['nota fiscal, comprovante e contrato em grupos, cada um com miniatura; comprovante só pelo botão de Recebimentos (já registra)', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JDOC1', user_id: 'u-joao', cliente: 'Cliente Doc', tipo_de_evento: 'Corporativo', data_do_evento: '2026-11-10', etapa: 'Fechado', valor_total: 1500 });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const pg2 = await p.context().newPage(); await pg2.setContent('<h1 style="font:60px sans-serif">Nota fiscal teste</h1>'); const pdf = await pg2.pdf({ width: '400px', height: '560px' }); await pg2.close();
    await abrirJob(p, 'JDOC1');
    certo(await p.$$eval('#jAnx .xgrupo', g => g.map(x => x.dataset.g).join()) === 'contrato,comprovante,nota', 'faltam os 3 grupos');
    await p.setInputFiles('#aArq-nota', { name: 'nota_123.pdf', mimeType: 'application/pdf', buffer: pdf });
    await p.waitForSelector('#s2 .xver canvas', { timeout: 15000 });
    await abrirJob(p, 'JDOC1');
    certo(!(await p.$('#aArq-comprovante')) && (await p.$$('#s2 input[type=file]#rArq')).length === 1, 'tem de ter um botão só para o comprovante (o de Recebimentos)');
    await p.fill('#rV', '500'); await p.setInputFiles('#rArq', PNG); await calmo(p); await clica(p, '#s2 [data-a=receber]'); await p.waitForSelector('#jRec .vercomp', { timeout: 15000 }); await calmo(p);
    certo(st.linhas('extrato').some(l => /Trabalho JDOC1/.test(l.obs) && l.valor === 500 && l.status === 'Pago'), 'comprovante não virou o recebimento');
    await abrirJob(p, 'JDOC1');
    const gs = await p.$$eval('#jAnx .xgrupo', g => Object.fromEntries(g.map(x => [x.dataset.g, [...x.querySelectorAll('.xmini')].map(m => [m.querySelector('.t').textContent, !!m.querySelector('img[src^="data:image/jpeg"]')])])));
    certo(JSON.stringify(gs.nota) === '[["nota 123",true]]', 'nota fiscal: ' + JSON.stringify(gs));
    certo(gs.comprovante.length === 1 && gs.comprovante[0][1] && gs.contrato.length === 0, 'comprovante: ' + JSON.stringify(gs));
    const tipos = await p.evaluate(() => A.db.linhas('ANEXOS').map(x => x['TIPO'] + ':' + (x['MINIATURA'] || '').slice(0, 15)).sort());
    certo(tipos.join() === 'Comprovante:data:image/jpeg,Nota fiscal:data:image/jpeg', 'gravou: ' + tipos);
    await conferirLayout(p, 'documentos em grupos');
  }],
  ['v96: links enviados ao cliente (guardar, abrir, tirar), sem o campo "Contrato (link)"; WhatsApp com a logo', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JLNK', user_id: 'u-joao', cliente: 'Cliente Link', tipo_de_evento: 'Corporativo', data_do_evento: '2026-11-10', etapa: 'Fechado', valor_total: 900, telefone: '(19) 98888-1212', contrato: 'https://antigo.example.com/contrato' });
    const p = await abrir({ larg: 360, alt: 740 });
    await abrirJob(p, 'JLNK');
    certo(!(await p.$('#jK')), 'o campo "Contrato (link)" ainda está lá');
    certo(await p.$eval('#jRec a.whats', a => !!a.querySelector('svg.wlogo') && /Lembrar no WhatsApp/.test(a.textContent)), 'botão do WhatsApp sem a logo');
    certo(/antigo\.example\.com/.test(await p.textContent('#jLnk')), 'o link de contrato antigo sumiu');
    await p.fill('#lkN', 'Drive das fotos'); await p.fill('#lkU', 'drive.google.com/drive/folders/teste123'); await clica(p, '#jLnk [data-a=addLink]'); await calmo(p);
    let j = st.linhas('trabalhos').find(x => x.id === 'JLNK');
    certo(/^https:\/\/antigo\.example\.com\/contrato\nDrive das fotos \| https:\/\/drive\.google\.com\/drive\/folders\/teste123 \| \d{4}-\d\d-\d\d$/.test(j.contrato), 'links guardados: ' + j.contrato);
    const as = await p.$$eval('#jLnk .lnk a', xs => xs.map(a => [a.getAttribute('href'), a.target, a.textContent]));
    certo(as.length === 2 && as[1][0] === 'https://drive.google.com/drive/folders/teste123' && as[1][1] === '_blank' && /Drive das fotos/.test(as[1][2]), 'link não abre: ' + JSON.stringify(as));
    await p.fill('#lkU', 'javascript:alert(1)'); await clica(p, '#jLnk [data-a=addLink]'); await calmo(p);
    certo(!/javascript/.test(st.linhas('trabalhos').find(x => x.id === 'JLNK').contrato), 'aceitou link perigoso');
    await clica(p, '#jLnk [data-a=tiraLink][data-v="0"]'); await calmo(p);
    j = st.linhas('trabalhos').find(x => x.id === 'JLNK');
    certo(!/antigo/.test(j.contrato) && /teste123/.test(j.contrato), 'tirar o link: ' + j.contrato);
    await clica(p, '#s2 .save'); await calmo(p);
    certo(/teste123/.test(st.linhas('trabalhos').find(x => x.id === 'JLNK').contrato), 'salvar o trabalho apagou os links');
    await abrirJob(p, 'JLNK'); await conferirLayout(p, 'links e recebimentos no celular');
  }],
  ['v97: comprovante de um pagamento antigo vai direto nele (botão na linha do recebimento), sem registrar de novo', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JREC', user_id: 'u-joao', cliente: 'Cliente Rec', tipo_de_evento: 'Corporativo', data_do_evento: '2026-09-10', etapa: 'Fechado', valor_total: 1000 });
    st.tabelas.extrato.push({ id: 'LREC1', user_id: 'u-joao', data: '2026-09-15', banco: 'PicPay', tipo: 'conta', descricao: 'Cliente Rec - sinal', grupo: 'Renda', valor: 500, categoria: 'Darzan Produções', subcategoria: 'Corporativo', status: 'Pago', parcela: '', obs: 'Trabalho JREC · Recebido pelo app' });
    const p = await abrir({ larg: 360, alt: 740 });
    await abrirJob(p, 'JREC');
    const n0 = st.linhas('extrato').length;
    await p.setInputFiles('#rcA-LREC1', PNG); await p.waitForSelector('#jRec .vercomp[data-a=verX]', { timeout: 15000 }); await calmo(p);
    const x = st.linhas('anexos').find(a => a.trabalho === 'JREC');
    certo(x && x.lancamento === 'LREC1' && x.valor === 500 && x.tipo === 'Comprovante', 'comprovante não ficou no pagamento: ' + JSON.stringify(x && Object.assign({}, x, { conteudo: undefined, miniatura: undefined })));
    certo(st.linhas('extrato').length === n0, 'registrou o pagamento de novo');
    certo(!(await p.$('#rcA-LREC1')), 'o botão continua lá depois de anexar');
    await abrirJob(p, 'JREC');
    certo(/1 pagamento · último em 15\/set/.test(await p.textContent('.jres .jpags summary')), 'sem o resumo dos pagamentos embaixo do "falta"');
    await clica(p, '.jres .jpags summary');
    const lin = (await p.textContent('.jres .jpags .jpag')).replace(/\s+/g, ' ');
    certo(/15\/09\/2026/.test(lin) && /PicPay/.test(lin) && /com comprovante/.test(lin) && /R\$\s500,00/.test(lin) && await p.isVisible('.jres .jpags [data-a=verX]'), 'pagamento na lista: ' + lin);
  }],
] };
