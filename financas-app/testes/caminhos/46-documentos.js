/* Etapa 46 · Documentos do trabalho em 3 grupos (como no Finance Maker), com miniatura da foto e da 1ª página do PDF. Dados inventados. */
const { calmo, clica, certo, conferirLayout } = require('../ajuda');
const PNG = { name: 'print do pix.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') };
const abrirJob = async (p, id) => { await p.evaluate(() => { document.getElementById('scrim2').hidden = true; A.ui.view = 'trabalhos'; A.ui.jseg = 'lista'; A.render(false); }); await clica(p, `#view [data-a=editJ][data-id="${id}"]`); await p.waitForSelector('#s2 #jAnx'); };
module.exports = { etapa: 'Documentos', testes: [
  ['nota fiscal, comprovante e contrato em grupos, cada um com miniatura', async (st, abrir) => {
    st.tabelas.trabalhos.push({ id: 'JDOC1', user_id: 'u-joao', cliente: 'Cliente Doc', tipo_de_evento: 'Corporativo', data_do_evento: '2026-11-10', etapa: 'Fechado', valor_total: 1500 });
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    const pg2 = await p.context().newPage(); await pg2.setContent('<h1 style="font:60px sans-serif">Nota fiscal teste</h1>'); const pdf = await pg2.pdf({ width: '400px', height: '560px' }); await pg2.close();
    await abrirJob(p, 'JDOC1');
    certo(await p.$$eval('#jAnx .xgrupo', g => g.map(x => x.dataset.g).join()) === 'contrato,comprovante,nota', 'faltam os 3 grupos');
    await p.setInputFiles('#aArq-nota', { name: 'nota_123.pdf', mimeType: 'application/pdf', buffer: pdf });
    await p.waitForSelector('#s2 .xver canvas', { timeout: 15000 });
    await abrirJob(p, 'JDOC1');
    await p.setInputFiles('#aArq-comprovante', PNG); await p.waitForSelector('#s2 .xver img', { timeout: 15000 });
    await abrirJob(p, 'JDOC1');
    const gs = await p.$$eval('#jAnx .xgrupo', g => Object.fromEntries(g.map(x => [x.dataset.g, [...x.querySelectorAll('.xmini')].map(m => [m.querySelector('.t').textContent, !!m.querySelector('img[src^="data:image/jpeg"]')])])));
    certo(JSON.stringify(gs.nota) === '[["nota 123",true]]', 'nota fiscal: ' + JSON.stringify(gs));
    certo(gs.comprovante.length === 1 && gs.comprovante[0][1] && gs.contrato.length === 0, 'comprovante: ' + JSON.stringify(gs));
    const tipos = await p.evaluate(() => A.db.linhas('ANEXOS').map(x => x['TIPO'] + ':' + (x['MINIATURA'] || '').slice(0, 15)).sort());
    certo(tipos.join() === 'Comprovante:data:image/jpeg,Nota fiscal:data:image/jpeg', 'gravou: ' + tipos);
    await conferirLayout(p, 'documentos em grupos');
  }],
] };
