/* Etapa 30 · "Para onde foi": nenhuma fatia do anel pode ser cortada (a maior aparecia só como um risquinho). */
const { calmo, certo } = require('../ajuda');
module.exports = { etapa: 'Gráfico em anel', testes: [
  ['cada fatia do anel aparece inteira, do tamanho da porcentagem', async (st, abrir) => {
    const p = await abrir({ aparelho: 'iphone-15' });
    await p.evaluate(() => { A.ui.view = 'inicio'; A.render(false); }); await calmo(p);
    const fs = await p.$$eval('#view .pizza circle.fat', cs => cs.map(c => { const r = +c.getAttribute('r'), C = 2 * Math.PI * r, len = +c.getAttribute('stroke-dasharray').split(' ')[0], off = +c.getAttribute('stroke-dashoffset'); return { C, len, ini: -off }; }));
    certo(fs.length >= 2, 'o anel tem fatias: ' + fs.length);
    fs.forEach((f, i) => certo(f.ini >= -0.01 && f.ini + f.len <= f.C + 0.5, `fatia ${i + 1} cortada (começa em ${f.ini.toFixed(1)}, tamanho ${f.len.toFixed(1)}, volta ${f.C.toFixed(1)})`));
    const soma = fs.reduce((s, f) => s + f.len, 0) / fs[0].C;
    certo(soma > 0.9, 'as fatias cobrem o anel quase todo (só os respiros): ' + soma.toFixed(2));
  }],
  ['v99: passar o mouse em volta do anel acende cada pedaço uma vez só (sem pular para outro e voltar)', async (st, abrir) => {
    const p = await abrir({ larg: 1280, alt: 900 });
    await p.evaluate(() => { A.ui.view = 'fin'; A.ui.fseg = 'relatorios'; A.render(false); }); await calmo(p);
    await p.locator('.ondefoi .pizza').scrollIntoViewIfNeeded();
    const bb = await p.$eval('.ondefoi .pizza svg', s => { const r = s.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; });
    const esc = bb.w / 248, cx = bb.x + 124 * esc, cy = bb.y + 116 * esc, R = 80 * esc, seq = [];
    for (let a = 3; a < 357; a += 4) { const t = (a - 90) * Math.PI / 180; await p.mouse.move(cx + R * Math.cos(t), cy + R * Math.sin(t)); seq.push(await p.evaluate(() => (document.querySelector('.ondefoi .fat.quente') || {}).dataset?.v || '-')); }
    const trocas = seq.filter((x, i) => i && x !== seq[i - 1]).length, fatias = await p.$$eval('.ondefoi .fat', x => x.length);
    certo(!seq.includes('-') && trocas <= fatias - 1, `o destaque pulou ${trocas} vezes para ${fatias} pedaços: ${seq.join(',')}`);
    certo(await p.$$eval('.ondefoi .catl .n', ns => ns.every(n => n.getBoundingClientRect().width >= 60)), 'nome da categoria espremido na lista');
  }],
] };
