/* Etapa 43 · Data do trabalho: digitar "dd/mm/aaaa" ou escolher no calendário (ícone), igual ao Finance Maker. */
const { calmo, clica, ir, certo, conferirLayout } = require('../ajuda');
module.exports = { etapa: 'Data do trabalho digitada', testes: [
  ['digitar 25122026 vira 25/12/2026 e preenche a data; escolher no calendário mostra o texto', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.waitForTimeout(800); await calmo(p);
    await ir(p, 'trabalhos'); await clica(p, '#view [data-a=novoJ]'); await calmo(p);
    const txt = '.data-campo:has(#jD) .data-txt';
    certo(await p.$(txt), 'o campo da data do evento não tem o texto para digitar');
    certo(await p.$('.data-campo:has(#jD) .data-cal svg'), 'sem o ícone do calendário');
    await p.click(txt); await p.keyboard.type('25122026');
    certo(await p.$eval(txt, i => i.value) === '25/12/2026', 'máscara: ' + await p.$eval(txt, i => i.value));
    certo(await p.$eval('#jD', i => i.value) === '2026-12-25', 'a data de verdade não foi preenchida: ' + await p.$eval('#jD', i => i.value));
    await p.$eval('.data-campo:has(#jEn) .data-txt', i => i.focus()); await p.keyboard.type('3102');
    certo(await p.$eval('#jEn', i => i.value) === '', 'data pela metade virou data');
    await p.$eval('#jEn', i => { i.value = '2027-01-10'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    certo(await p.$eval('.data-campo:has(#jEn) .data-txt', i => i.value) === '10/01/2027', 'calendário não atualizou o texto');
    await conferirLayout(p, 'data do trabalho digitada');
  }],
] };
