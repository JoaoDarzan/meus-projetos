/* Etapa 50 · Equipamentos v101 (pedido do João, 12/12): sem a "cascata" de barras, lista enxuta e a aba Meu PC
   (3D do PC + cada peça com paguei e novo hoje) */
const { calmo, clica, ir, certo, igual } = require('../ajuda');
module.exports = { etapa: 'Meu PC', testes: [
  ['galeria sem a cascata e Meu PC: anotar peça, 3D escolhe a peça, paguei x novo hoje', async (st, abrir) => {
    const p = await abrir();
    await ir(p, 'equip');
    certo(!(await p.$('.eqbar')), 'a cascata de barras voltou');
    certo(await p.$('.eqresumo .eqtop3'), 'sem o resumo em um cartão');
    certo((await p.$$('.eqs .eq')).length >= 2, 'sem a galeria de cartões');
    /* abre o Meu PC pela linha da lista e anota uma peça pelo "+" */
    await clica(p, '.eq-pc'); await calmo(p);
    certo(await p.$('#pc3d'), 'sem o lugar do 3D');
    igual((await p.$$('.pcr.vazia')).length, 10, 'as 10 peças começam vazias');
    await clica(p, '.pcr[data-slot="gpu"] [data-a=pcNova]');
    certo(!(await p.isHidden('#ePcBox')), 'o formulário não mostra "Que peça do PC"');
    certo(await p.inputValue('#ePc') === 'gpu', 'não veio com a peça escolhida');
    await p.fill('#eN', 'Placa de teste 12 GB'); await p.fill('#eV', '1900'); await p.fill('#eNh', '1650');
    await clica(p, '#s2 .save'); await calmo(p);
    const E = st.linhas('equipamentos').find(r => r.nome === 'Placa de teste 12 GB');
    certo(E && E.tipo === 'Peça do PC' && /PC: gpu/.test(E.obs) && /Novo hoje 1650 em \d{4}-\d{2}-\d{2}/.test(E.obs), 'peça gravada errado: ' + JSON.stringify(E));
    const linha = await p.textContent('.pcr[data-slot="gpu"]');
    certo(/Placa de teste/.test(linha) && /1\.900/.test(linha) && /1\.650/.test(linha) && /baixou/.test(linha), 'linha da peça: ' + linha);
    certo(/Novo hoje[\s\S]*1\.650/.test(await p.textContent('.eqresumo')), 'resumo sem o novo hoje');
    /* a peça não aparece solta na lista de equipamentos: fica dentro do Meu PC */
    await clica(p, '[data-a=seg][data-s=eseg][data-v=lista]'); await calmo(p);
    certo(!(await p.$(`.eqs [data-a=editE][data-id="${E.id}"]`)), 'peça do PC apareceu solta na lista');
    certo(/1\.650/.test(await p.textContent('.eq-pc')), 'a linha Meu PC não mostra o novo hoje');
    /* o 3D: tocar na linha escolhe a peça (o nome aparece embaixo do desenho) e o desenho abre (ou avisa) */
    await clica(p, '.eq-pc'); await calmo(p);
    await clica(p, '.pcr[data-slot="gpu"] .pcr-m');
    certo(await p.textContent('#pcNome') === 'Placa de vídeo', 'tocar na peça não escolheu');
    certo(await p.$eval('.pcr[data-slot="gpu"]', el => el.classList.contains('on')), 'linha escolhida sem destaque');
    await p.waitForFunction(() => document.querySelector('#pc3d canvas') || document.querySelector('#pc3d.pc3d-erro'), null, { timeout: 15000 });
    /* botão sutil de girar: troca entre girar e parar */
    if (await p.$('#pc3d canvas')) { const g0 = await p.getAttribute('#pcGira', 'aria-pressed'); await clica(p, '#pcGira');
      certo(await p.getAttribute('#pcGira', 'aria-pressed') !== g0, 'o botão de girar não trocou'); }
    await clica(p, '[data-a=pcSep]');
    /* play volta ao começo: peças juntas, nada escolhido e girando */
    if (await p.$('#pc3d canvas')) { await clica(p, '#pcGira'); if (await p.getAttribute('#pcGira', 'aria-pressed') !== 'true') await clica(p, '#pcGira');
      certo(await p.getAttribute('[data-a=pcSep]', 'aria-pressed') === 'false', 'o play não juntou as peças de novo');
      certo(!(await p.$('.pcr.on')), 'o play não tirou a peça escolhida');
      await clica(p, '[data-a=pcSep]'); }
    certo(await p.getAttribute('[data-a=pcSep]', 'aria-pressed') === 'true', '"Separar peças" não ligou');
  }]
] };
