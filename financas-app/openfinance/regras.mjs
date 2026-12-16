/* Regras do robô do Open Finance (sem rede: dá para testar com dados inventados).
   Transforma cada lançamento do banco no formato do app e acha se ele já está lá (para não repetir). */
export const sem = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const r2 = v => Math.round(v * 100) / 100;
const pad = n => String(n).padStart(2, '0');
const dias = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
const addMes = (m, n) => { let [y, mm] = m.split('-').map(Number); mm += n; y += Math.floor((mm - 1) / 12); mm = ((mm - 1) % 12 + 12) % 12 + 1; return `${y}-${pad(mm)}`; };
const diaMax = m => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate();
const dataNoMes = (m, d) => `${m}-${pad(Math.min(Math.max(1, d), diaMax(m)))}`;
/* a hora da compra em Brasília, quando o banco manda (meia-noite certinha = o banco não mandou a hora) */
const horaBR = d => { const t = new Date(d); if (isNaN(t) || (t.getUTCMinutes() === 0 && t.getUTCSeconds() === 0 && [0, 3].includes(t.getUTCHours()))) return '';
  return new Date(t.getTime() - 3 * 3600e3).toISOString().slice(11, 16); };
const dataBR = d => { /* a data do lançamento no fuso de Brasília */
  const t = new Date(d); if (isNaN(t)) return String(d).slice(0, 10);
  return new Date(t.getTime() - 3 * 3600e3).toISOString().slice(0, 10);
};

/* PLUGGY_ITEMS = "Nubank=uuid,PicPay=uuid,..." ou só os números "uuid,uuid" (o nome vem do próprio banco) → [{ banco, id }] */
const ID_OK = /^[A-Za-z0-9_-]{16,}$/;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const tirarAspas = x => x.trim().replace(/^["']|["']$/g, '').trim();
/* cada parte: "Banco=número", só o número, ou um texto qualquer com o número dentro (ex.: um link copiado) */
const partes = txt => String(txt || '').split(/[,\n;]/).map(tirarAspas).filter(Boolean).flatMap(x => {
  const m = x.match(/^([^=:]*?)\s*[=:]\s*(.*)$/), banco = m && !/^https?$/i.test(m[1].trim()) ? tirarAspas(m[1]) : '', id = m && banco ? tirarAspas(m[2]) : x;
  if (ID_OK.test(id)) return [{ banco, id }];
  const achados = id.match(UUID) || (/\s/.test(id) ? id.split(/\s+/).filter(t => ID_OK.test(t) && /\d/.test(t)) : []);
  return achados.length ? achados.map(u => ({ banco: achados.length === 1 ? banco : '', id: u })) : [{ banco, id }];
});
export const lerItens = txt => partes(txt).filter(x => ID_OK.test(x.id));
/* o que está errado no segredo, sem mostrar o conteúdo (o registro do GitHub é público) */
export const conferirItens = txt => {
  const ps = partes(txt);
  if (!ps.length) return ['o segredo está vazio'];
  const nome = (x, i) => x.banco || `parte ${i + 1}`;
  return ps.map((x, i) => !x.id ? `${nome(x, i)}: falta o número depois do "="`
    : ID_OK.test(x.id) ? null
    : /\s/.test(x.id) ? `${nome(x, i)}: isso é um texto com ${x.id.split(/\s+/).length} palavras, não o número da conexão (o itemId tem 36 caracteres, tipo 1a2b3c4d-1a2b-...)`
    : `${nome(x, i)}: o número tem ${x.id.length} caracteres e ${/[^A-Za-z0-9_-]/.test(x.id) ? 'tem símbolo ou acento' : 'é curto demais'} (o itemId tem 36, tipo 1a2b3c4d-1a2b-...)`).filter(Boolean);
};
/* nome do banco no app a partir do nome que a Pluggy dá ("Banco Inter" → "Inter"): o mais parecido entre os bancos do app */
export function nomeBanco(conector, bancosDoApp) {
  const norm = t => sem(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(), c = norm(conector);
  if (!c) return '';
  const achados = [...new Set(bancosDoApp.filter(Boolean))].filter(b => { const x = norm(b); return x && (` ${c} `.includes(` ${x} `) || ` ${x} `.includes(` ${c} `)); });
  return achados.sort((a, b) => b.length - a.length)[0] || String(conector).trim();
}

/* conexões pelo Meu Pluggy vêm com o nome "MeuPluggy": descobre o banco pelos dados das contas (nome da conta,
   bandeira do cartão...) e, se não der, pelo dia de vencimento do cartão. Só devolve um banco que existe no app. */
const APELIDOS = { nubank: ['nu pagamentos', 'nu financeira', 'nuconta', 'nu bank'], 'mercado pago': ['mercadopago', 'mercado livre'], inter: ['bancointer', 'inter co', 'inter s a'], 'banco pan': ['pan', 'bancopan'], picpay: ['pic pay'] };
const textos = (o, fora = new Set(['id', 'itemId', 'accountId', 'number', 'taxNumber', 'owner', 'clientUserId', 'webhookUrl'])) => {
  const r = []; const ir = (v, k) => { if (fora.has(k) || v == null) return; if (typeof v === 'string') r.push(v); else if (typeof v === 'object') Object.entries(v).forEach(([kk, vv]) => ir(vv, kk)); };
  ir(o, ''); return r;
};
export function identificarBanco(item, contas, bancosDoApp, cartoes = []) {
  const norm = t => sem(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const monte = ` ${norm(textos([item && Object.assign({}, item, { connector: null }), contas]).join(' '))} `;
  const bancos = [...new Set(bancosDoApp.filter(Boolean))];
  const pontos = bancos.map(b => { const x = norm(b), ap = [x, x.replace(/^banco /, '')].concat(APELIDOS[x] || []);
    return [b, [...new Set(ap)].reduce((n, a) => n + (monte.split(` ${a} `).length - 1) * a.length, 0)]; }).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (pontos.length && (pontos.length === 1 || pontos[0][1] > pontos[1][1])) return { banco: pontos[0][0], por: 'nome' };
  /* pelo dia de vencimento do cartão (cada cartão do app vence num dia) */
  const dias = contas.filter(c => c.type === 'CREDIT' && c.creditData && c.creditData.balanceDueDate).map(c => +dataBR(c.creditData.balanceDueDate).slice(8, 10));
  const porDia = cartoes.filter(k => dias.includes(+k.vence_dia));
  if (porDia.length === 1 && cartoes.filter(k => +k.vence_dia === +porDia[0].vence_dia).length === 1) return { banco: porDia[0].cartao, por: 'vencimento do cartão' };
  return { banco: '', por: '' };
}

/* mês da fatura em que a compra cai (igual ao app: a fatura tem o nome do mês em que vence) */
export function faturaDe(data, cartao) {
  const fecha = parseInt(cartao && cartao.fecha_dia, 10) || 31;
  let dia = parseInt(cartao && cartao.vence_dia, 10); if (!dia) dia = Math.min(fecha + 7, 28);
  const m = data.slice(0, 7), fechou = +data.slice(8, 10) <= fecha ? m : addMes(m, 1);
  return dia > fecha ? fechou : addMes(fechou, 1);
}

/* um lançamento da Pluggy no formato do app */
export function paraApp(t, conta, banco, cartoes, faturas = {}) {
  const ehCartao = conta.type === 'CREDIT';
  const valor = r2((t.type === 'DEBIT' ? -1 : 1) * Math.abs(+t.amountInAccountCurrency || +t.amount || 0));
  const cm = t.creditCardMetadata || {};
  let data = dataBR(t.date), parcela = '';
  if (ehCartao) {
    const cartao = cartoes.find(k => sem(k.cartao) === sem(banco)) || null;
    const compra = cm.purchaseDate ? dataBR(cm.purchaseDate) : data;
    const venc = cm.billId && faturas[cm.billId] ? dataBR(faturas[cm.billId]).slice(0, 7) : null;
    /* alguns bancos mandam todas as parcelas de uma vez, com a data da compra: a parcela k cai k-1 faturas depois */
    const todasJuntas = cm.installmentNumber > 1 && data === compra;
    const fm = todasJuntas ? addMes(faturaDe(compra, cartao), cm.installmentNumber - 1) : venc || faturaDe(data, cartao);
    data = dataNoMes(fm, +compra.slice(8, 10));
    if (cm.totalInstallments > 1 && cm.installmentNumber) parcela = `${cm.installmentNumber}/${cm.totalInstallments}`;
  }
  /* pagamento da fatura que aparece dentro do cartão: o app já registra pelo lado da conta */
  const pagFatura = ehCartao && valor > 0 && /pagamento|pgto|pagto|payment|pag fatura/i.test(t.description || '');
  return { pid: t.id, data, banco, tipo: ehCartao ? 'cartão' : 'conta', valor, desc: String(t.description || '').trim(), hora: horaBR(ehCartao && cm.purchaseDate ? cm.purchaseDate : t.date), dia: dataBR(ehCartao && cm.purchaseDate ? cm.purchaseDate : t.date), parcela, pendente: t.status === 'PENDING', pagFatura,
    propria: entreMinhas(t.description, conta.owner), categoriaPluggy: t.category || '' };
}

/* Pix/transferência para ou de mim mesmo: a descrição tem o nome do dono da conta (o banco às vezes corta o nome: "JOAO PEDRO PEREIR") */
export function entreMinhas(desc, dono) {
  const ps = sem(dono).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(x => x.length >= 3 && !['dos', 'das', 'de', 'da'].includes(x));
  if (ps.length < 2) return false;
  const ws = sem(desc).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean);
  const tem = n => ws.some(w => w === n || (w.length >= 4 && n.startsWith(w)));
  return tem(ps[0]) && ps.slice(1).some(tem);
}

/* regras fixas (valem mais que a memória): o que é sempre a mesma coisa em qualquer banco */
export function regraFixa(p) {
  const d = sem(p.desc);
  /* pagamento da fatura do cartão saindo da conta: não é gasto (as compras já contam no cartão) nem transferência comum;
     ganha a marca "Fatura <cartão> <mês>" para o app saber que aquela fatura foi paga (e não pedir para pagar de novo) */
  /* Pix da conta para a "Mercado Pago Instituição de Pagamento" = pagar a fatura do cartão Mercado Pago (a conta do Mercado Pago não é usada);
     sem esta regra o robô achava que era compra de mercado e o gasto contava 2 vezes */
  if (p.tipo === 'conta' && p.valor < 0 && /mercado ?pago instituicao/.test(d)) return { grupo: 'Transferência', categoria: 'Transferência', subcategoria: 'Pagamento de fatura', fatura: `Fatura Mercado Pago ${String(p.data).slice(0, 7)}` };
  /* Pix de outra conta para a "Nu Pagamentos" (a empresa, não uma pessoa com conta no Nubank) = pagar a fatura do cartão Nubank (pedido do João, 10/12:
     o Pix de R$ 33,78 do PicPay era a fatura e foi parar no Revisar) */
  if (p.tipo === 'conta' && p.valor < 0 && !p.propria && p.banco !== 'Nubank' && /\bnu pagamentos\b/.test(d)) return { grupo: 'Transferência', categoria: 'Transferência', subcategoria: 'Pagamento de fatura', fatura: `Fatura Nubank ${String(p.data).slice(0, 7)}` };
  if (p.tipo === 'conta' && p.valor < 0 && /(pagamento|pagto|pgto|pag)\.?\s*(efetuado\s*-?\s*)?(de\s+)?fatura|fatura\s+(do\s+)?cart/.test(d)) {
    const cartao = /nubank|nu pagamentos/.test(d) ? 'Nubank' : /mercado ?pago/.test(d) ? 'Mercado Pago' : /picpay/.test(d) ? 'PicPay' : /\binter\b/.test(d) ? 'Inter' : p.banco;
    return { grupo: 'Transferência', categoria: 'Transferência', subcategoria: 'Pagamento de fatura', fatura: `Fatura ${cartao} ${String(p.data).slice(0, 7)}` };
  }
  /* multa de trânsito (EMDEC, DETRAN, DER, PRF): o banco às vezes manda como "pagamento de convênio" com o nome do João, mas é gasto do carro */
  if (p.valor < 0 && /\b(emdec|detran|dersa|prf|der sp|infracao|multa de transito)\b/.test(d)) return { grupo: 'Necessidades', categoria: 'Carro e transporte', subcategoria: 'Multas' };
  /* boleto/convênio pago nunca é transferência para mim mesmo, mesmo que o banco ponha o nome do João na descrição */
  const conta = /convenio|boleto|concessionaria|tributo|darf|guia /.test(d);
  if (p.propria && !conta) return { grupo: 'Transferência', categoria: 'Transferência', subcategoria: 'Entre minhas contas' };
  if (p.valor > 0 && /salario/.test(d)) return { grupo: 'Renda', categoria: 'Salário CLT', subcategoria: 'Salário' };
  if (p.valor > 0 && /rendimento/.test(d)) return { grupo: 'Renda', categoria: 'Renda extra', subcategoria: 'Rendimentos' };
  /* o salário cai no Inter e o João redistribui: dinheiro para cofrinho/caixinha (ou de volta) é "guardado", e para outra conta dele é
     transferência. Nenhum dos dois é renda nova nem gasto. */
  if (!conta && /same (person|owner)|mesma titularidade/i.test(p.categoriaPluggy || '')) return { grupo: 'Transferência', categoria: 'Transferência', subcategoria: 'Entre minhas contas' };
  if (/cofrinho|caixinha|porquinho|dinheiro guardado|guardad[oa] |aplicacao|resgate|\brdb\b|\bcdb\b|poupanca|meu porquinho/.test(d)) return { grupo: 'Guardado', categoria: 'Guardado', subcategoria: 'Reserva' };
  /* fatura paga com atraso: o cartão mostra a dívida indo e voltando ("Saldo em atraso" − e "Crédito de atraso" +, "Encerramento de dívida" + e
     "Juros de dívida encerrada" −). São ajustes do banco que se anulam, não gasto nem renda: não vão para o Revisar (pedido do João, 10/12).
     O custo de verdade do atraso é a multa, o IOF e os juros de atraso (regra de baixo) */
  if (p.tipo === 'cartão' && /^(saldo em atraso|credito de atraso|encerramento de divida|juros de divida encerrada)\b/.test(d.trim())) return { grupo: 'Transferência', categoria: 'Transferência', subcategoria: 'Entre minhas contas' };
  if (p.valor < 0 && /\b(iof|juros|multa|encargos?|mora|rotativo)\b/.test(d)) return { grupo: 'Necessidades', categoria: 'Dívidas e taxas', subcategoria: 'Juros e multas' };
  if (p.reembolso || (p.valor > 0 && (p.tipo === 'cartão' ? /estorno|ajuste a credito|devolu|reembolso|cancelamento/ : /estorno|devolu/).test(d))) return { grupo: 'Reembolso', categoria: 'Reembolso', subcategoria: 'Compra devolvida' };
  return null;
}

/* acha o lançamento do app que é o mesmo (mesmo banco e tipo, mesmo valor, data até 3 dias de diferença;
   conta prevista: pago até 7 dias antes ou 20 dias depois do vencimento) */
/* conta fixa sem banco certo ("Qualquer banco"): pode ser paga de qualquer conta */
export const QUALQUER = new Set(['', 'qualquer banco', 'nao informado']);
const qualquer = b => QUALQUER.has(sem(b).trim());
/* o nome da conta fixa aparece no que o banco mandou? (palavras de 4+ letras: "seguro", "porto"...) */
const nomeParecido = (fixa, banco) => { const b = sem(banco); return sem(fixa).split(/[^a-z0-9]+/).filter(w => w.length >= 4).some(w => b.includes(w)); };
export function casar(propostas, extrato) {
  const usados = new Set(), porPid = new Map();
  /* já importado = linha de verdade com a marca "OF <id>" (a prévia escondida não conta; a cancelada conta: foi excluída ou ignorada de propósito) */
  /* compra que entrou pendente ("OFP <id>", ou a linha LOF-<id>) e você já arrumou: quando o banco confirma, a MESMA linha é conferida
     (ganha "OF <id>" e vira paga), nunca recriada por cima — antes a linha era escrita de novo e perdia a categoria */
  const pendPorPid = new Map();
  extrato.forEach(l => {
    if (/^LOFP-/.test(l.id)) return;
    const m = String(l.obs || '').match(/\bOF ([0-9a-f-]{20,})/i), mp = String(l.obs || '').match(/\bOFP ([0-9a-f-]{20,})/i), pid = /^LOF-/.test(l.id) ? l.id.slice(4) : null;
    if (m) { porPid.set(m[1], l.id); usados.add(l.id); }
    else if (mp && l.status === 'Cancelado') { porPid.set(mp[1], l.id); usados.add(l.id); } /* pendente que você cancelou também não volta */
    else if (mp || pid) pendPorPid.set(mp ? mp[1] : pid, l.id); /* sem 'usados': se o banco confirmar com outro número, a linha ainda casa por valor e data */
  });
  return propostas.map(p => {
    if (porPid.has(p.pid)) return Object.assign({ acao: 'ja-importado', app: porPid.get(p.pid) }, p);
    if (pendPorPid.has(p.pid) && !usados.has(pendPorPid.get(p.pid))) { usados.add(pendPorPid.get(p.pid)); return Object.assign({ acao: p.pendente ? 'ja-importado' : 'conferir', app: pendPorPid.get(p.pid) }, p); }
    const cands = extrato.filter(l => !usados.has(l.id) && l.status !== 'Cancelado' && !/^LOFP-|^LDV-/.test(l.id) && (sem(l.banco) === sem(p.banco) || (l.status === 'Previsto' && p.tipo === 'conta' && qualquer(l.banco)))
      && (/cart/i.test(l.tipo) ? 'cartão' : 'conta') === p.tipo && Math.abs((+l.valor || 0) - p.valor) < 0.011
      && (l.status === 'Previsto' ? dias(String(l.data).slice(0, 10), p.data) >= -7 && dias(String(l.data).slice(0, 10), p.data) <= 20 : Math.abs(dias(String(l.data).slice(0, 10), p.data)) <= 3))
      /* prefere a mesma parcela; depois a data mais perto */
      .sort((a, b) => ((a.parcela || '') !== p.parcela) - ((b.parcela || '') !== p.parcela) || Math.abs(dias(String(a.data).slice(0, 10), p.data)) - Math.abs(dias(String(b.data).slice(0, 10), p.data)));
    if (cands.length) { usados.add(cands[0].id); return Object.assign({ acao: 'conferir', app: cands[0].id }, p); }
    /* conta fixa paga com valor maior (juros, multa, reajuste): mesmo nome e até 20% a mais, na janela da previsão.
       Liga à conta fixa e manda para o Revisar perguntando, em vez de virar um gasto novo solto */
    const fixa = p.tipo === 'conta' && p.valor < 0 && extrato.find(l => !usados.has(l.id) && l.status === 'Previsto' && /^LFX-/.test(l.id) && !/cart/i.test(l.tipo)
      && (qualquer(l.banco) || sem(l.banco) === sem(p.banco)) && -p.valor > -l.valor && -p.valor <= -l.valor * 1.2 && nomeParecido(l.descricao, p.desc)
      && dias(String(l.data).slice(0, 10), p.data) >= -7 && dias(String(l.data).slice(0, 10), p.data) <= 20);
    if (fixa) { usados.add(fixa.id); return Object.assign({ acao: 'conferir', app: fixa.id, aMais: Math.round((-p.valor + +fixa.valor) * 100) / 100 }, p); }
    const livres = extrato.filter(l => !usados.has(l.id)), grupo = dividido(p, livres) || (p.valor > 0 && holerite(p, livres));
    if (grupo) { grupo.forEach(id => usados.add(id)); return Object.assign({ acao: 'conferir', app: grupo[0], grupo }, p); }
    return Object.assign({ acao: p.pagFatura ? 'ignorar' : 'novo' }, p);
  });
}

/* o holerite entra no app dividido (salário, vale-refeição, vale-transporte, bonificação, horas extras: LCLT-AAAA-MM-…),
   mas o banco mostra um depósito só (ou alguns). Se a soma de algumas linhas do mesmo holerite dá o valor do depósito, são elas. */
function holerite(p, extrato) {
  if (p.tipo !== 'conta') return null;
  const linhas = extrato.filter(l => /^LCLT-\d{4}-\d{2}-/.test(l.id) && l.status !== 'Cancelado' && sem(l.banco) === sem(p.banco) && !/cart/i.test(l.tipo) && +l.valor > 0
    && (l.status === 'Previsto' ? dias(String(l.data).slice(0, 10), p.data) >= -7 && dias(String(l.data).slice(0, 10), p.data) <= 20 : Math.abs(dias(String(l.data).slice(0, 10), p.data)) <= 3));
  const lotes = new Map(); linhas.forEach(l => { const k = l.id.slice(0, 13); lotes.set(k, (lotes.get(k) || []).concat(l)); });
  for (const ls of lotes.values()) {
    if (ls.length > 12) continue;
    let melhor = null;
    for (let m = 1; m < 1 << ls.length; m++) {
      const sub = ls.filter((_, i) => m & 1 << i);
      if (sub.length > 1 && Math.abs(Math.round(sub.reduce((s, l) => s + +l.valor, 0) * 100) / 100 - p.valor) < 0.011 && (!melhor || sub.length > melhor.length)) melhor = sub;
    }
    if (melhor) return melhor.map(l => l.id);
  }
  return null;
}

/* Pix dividido: um Pix só que é parte pagamento e parte reembolso (ex.: o cliente paga o trabalho e devolve junto um gasto
   que o João adiantou). O Claude deixa as partes previstas como LDV-<código>-<parte>; quando o banco mostra o Pix inteiro,
   ele é a soma de TODAS as partes do mesmo código (mesmo banco, perto da data) → confere todas, sem repetir. */
function dividido(p, extrato) {
  if (p.tipo !== 'conta') return null;
  const lotes = new Map();
  extrato.filter(l => /^LDV-[A-Za-z0-9]+-[A-Za-z0-9]+$/.test(l.id) && l.status === 'Previsto' && sem(l.banco) === sem(p.banco) && !/cart/i.test(l.tipo)
    && dias(String(l.data).slice(0, 10), p.data) >= -7 && dias(String(l.data).slice(0, 10), p.data) <= 20)
    .forEach(l => { const k = l.id.replace(/-[^-]+$/, ''); lotes.set(k, (lotes.get(k) || []).concat(l)); });
  for (const ls of lotes.values()) if (ls.length > 1 && Math.abs(Math.round(ls.reduce((s, l) => s + +l.valor, 0) * 100) / 100 - p.valor) < 0.011) return ls.map(l => l.id);
  return null;
}

/* compra/Pix que voltou (estorno ou devolução): devolução completa → os dois ficam de fora; um pouco menor → os dois entram como reembolso.
   Vale entre dois novos, ou quando a saída já foi ignorada de propósito no app (cancelada com a marca OF). */
const ESTORNO = /estorno|devolu|reembolso|cancelamento|ajuste a credito/;
export function estornos(casados, extrato = []) {
  const ignoradas = extrato.filter(l => l.status === 'Cancelado' && !/^LOFP-/.test(l.id) && /\bOF [0-9a-f-]{20,}/i.test(l.obs || '') && +l.valor < 0)
    .map(l => ({ banco: l.banco, tipo: /cart/i.test(l.tipo) ? 'cartão' : 'conta', valor: +l.valor, data: String(l.data).slice(0, 10), jaFora: true }));
  const usadas = new Set();
  casados.filter(p => p.acao === 'novo' && p.valor > 0 && ESTORNO.test(sem(p.desc))).forEach(volta => {
    const ok = x => !usadas.has(x) && sem(x.banco) === sem(volta.banco) && x.tipo === volta.tipo && x.valor < 0
      && volta.valor <= -x.valor + 0.01 && -x.valor - volta.valor <= Math.max(2.5, -x.valor * 0.1) && dias(x.data, volta.data) >= 0 && dias(x.data, volta.data) <= 10;
    const ida = casados.filter(x => x.acao === 'novo' && ok(x)).concat(ignoradas.filter(ok))
      .sort((a, b) => Math.abs(-a.valor - volta.valor) - Math.abs(-b.valor - volta.valor) || dias(a.data, volta.data) - dias(b.data, volta.data))[0];
    if (!ida) return;
    usadas.add(ida);
    /* devolveu tudo: os dois ficam de fora (o saldo não muda). Devolveu menos: os dois entram como reembolso,
       para o saldo bater com o banco sem contar como gasto */
    if (ida.jaFora || Math.abs(-ida.valor - volta.valor) < 0.01) { volta.acao = 'ignorar'; volta.estorno = true; if (!ida.jaFora) { ida.acao = 'ignorar'; ida.estorno = true; } }
    else { volta.reembolso = ida.reembolso = true; }
  });
  return casados;
}

/* memória de categorias, igual à do app: "PIX ENVIADO Posto Shell 123" e "posto shell" viram a mesma chave */
const RUIDO = /\b(pix|enviado|enviada|recebido|recebida|transf\w*|compra|no|na|debito|credito|pagamento|pagto|pag|de|do|da|dos|das|para|em|com|cartao|parcela|ltda|me|sa)\b/g;
export const chave = d => sem(d).replace(/[^a-z\s]/g, ' ').replace(RUIDO, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 3).join(' ');
export function memoria(extrato) {
  const m = new Map();
  extrato.forEach(l => {
    if (!l.categoria || l.categoria === 'Outros' || l.grupo === 'Transferência' || l.grupo === 'Reembolso' || l.status === 'Cancelado') return;
    const k = chave(l.descricao); if (!k) return;
    const x = m.get(k) || { total: 0, op: {} }, id = [l.categoria, l.subcategoria || '', l.grupo].join('|');
    x.total++; x.op[id] = (x.op[id] || 0) + 1; m.set(k, x);
  });
  return m;
}
export function sugerir(desc, mem) {
  let x = mem.get(chave(desc));
  if (!x) {
    const tem = new Set(sem(desc).replace(/[^a-z\s]/g, ' ').replace(RUIDO, ' ').split(/\s+/).filter(Boolean)); let pts = 0;
    mem.forEach((v, k) => { const ps = k.split(' '); if (!ps.every(w => tem.has(w)) || (ps.length < 2 && ps[0].length < 5)) return; const n = ps.join('').length; if (n > pts) { x = v; pts = n; } });
  }
  if (!x) return null;
  const [id, n] = Object.entries(x.op).sort((a, b) => b[1] - a[1])[0];
  if (n / x.total < 0.6) return null;
  const [categoria, subcategoria, grupo] = id.split('|');
  return { categoria, subcategoria, grupo };
}

/* linha nova do app (o que o banco tem e o app ainda não) */
/* comida de seg a sex, das 9h às 18h (pedido do João, 12/12): vai para o Revisar com a pergunta "foi de trabalho?" */
export const comidaNoTrabalho = (p, s) => {
  if (!s || s.categoria !== 'Alimentação' || !(p.valor < 0) || !/^\d\d:\d\d$/.test(p.hora || '')) return false;
  const sem = new Date((p.dia || p.data) + 'T12:00:00Z').getUTCDay();
  return sem >= 1 && sem <= 5 && p.hora >= '09:00' && p.hora <= '18:00';
};
export function linhaNova(p, mem, prefixo = 'LOF-') {
  const s = regraFixa(p) || sugerir(p.desc, mem), trab = comidaNoTrabalho(p, s);
  const grupo = s ? s.grupo : p.valor > 0 ? 'Renda' : 'Desejos';
  return { id: prefixo + p.pid, data: p.data, banco: p.banco, descricao: p.desc.slice(0, 120), grupo, tipo: p.tipo, valor: p.valor,
    categoria: s ? s.categoria : '', subcategoria: s ? s.subcategoria : '', status: 'Pago', parcela: p.parcela,
    obs: `${s && s.fatura ? s.fatura + ' · ' : ''}Open Finance · OF ${p.pid}${p.hora ? ' · às ' + p.hora : ''}${!s ? ' · conferir' : trab ? ' · conferir: comida em horário de trabalho. Foi gasto de trabalho?' : ''}` }; /* só vai para o Revisar o que o robô não sabe o que é: transferência entre contas do João, caixinha, rendimento
       e o que já foi classificado antes (memória) entram prontos */
}

/* o saldo da conta no app (conferido + o que entrou e saiu depois) bate com o do banco? */
export function saldoBate(saldoBanco, contaApp, extrato, novas = []) {
  if (!contaApp || contaApp.saldo_conferido == null || contaApp.saldo_conferido === '' || !contaApp.data_da_conferencia || saldoBanco == null) return null;
  const base = String(contaApp.data_da_conferencia).slice(0, 10);
  const mov = extrato.concat(novas).filter(l => !/^LOFP-/.test(l.id) && sem(l.banco) === sem(contaApp.banco) && !/cart/i.test(l.tipo)
    && l.status !== 'Cancelado' && l.status !== 'Previsto' && String(l.data).slice(0, 10) > base);
  return Math.abs(r2(+contaApp.saldo_conferido + mov.reduce((t, l) => t + (+l.valor || 0), 0)) - r2(+saldoBanco)) < 0.011;
}

/* ---------- caixinhas ---------- */
/* conta que rende (Nubank, Banco Pan): o banco não manda o rendimento como lançamento, então o saldo dele fica uns centavos acima do app.
   Diferença pequena e a favor do banco (até R$ 2 ou 0,5% do saldo) vira o lançamento "Rendimento da conta" (pedido do João, 10/12:
   Nubank 7 centavos e Pan 33 centavos "a mais" no Balanço). Diferença maior continua aparecendo para conferir. */
export function rendimentoConta(saldoBanco, contaApp, extrato, dia) {
  if (!contaApp || contaApp.saldo_conferido == null || contaApp.saldo_conferido === '' || !contaApp.data_da_conferencia || saldoBanco == null) return null;
  const base = String(contaApp.data_da_conferencia).slice(0, 10);
  const mov = extrato.filter(l => !/^LOFP-/.test(l.id) && sem(l.banco) === sem(contaApp.banco) && !/cart/i.test(l.tipo) && l.status !== 'Cancelado' && l.status !== 'Previsto' && String(l.data).slice(0, 10) > base);
  const dif = r2(+saldoBanco - r2(+contaApp.saldo_conferido + mov.reduce((t, l) => t + (+l.valor || 0), 0)));
  if (!(dif >= 0.01 && dif <= Math.max(2, Math.abs(+saldoBanco) * 0.005))) return null;
  return { id: `LOFR-${sem(contaApp.banco).replace(/[^a-z0-9]+/g, '-')}-${dia}`, data: dia, banco: contaApp.banco, tipo: 'conta', descricao: 'Rendimento da conta', grupo: 'Renda',
    categoria: 'Renda extra', subcategoria: 'Rendimentos', valor: dif, status: 'Pago', parcela: '', obs: 'Open Finance · rendimento da conta (o banco não manda como lançamento: é a diferença pequena do saldo)' };
}

/* a conferência fica no dia ANTERIOR, com o saldo do banco menos o que já entrou/saiu naquele dia: o que o banco lançar mais tarde
   no mesmo dia continua contando no saldo do app. (Em 04/12 o Inter foi conferido antes de o salário cair e o salário,
   lançado com a data de 04/12, ficou fora do saldo do app: R$ 5.614 de diferença.) */
export function conferenciaDoDia(saldoBanco, contaApp, extrato, dia) {
  const doDia = extrato.filter(l => !/^LOFP-/.test(l.id) && sem(l.banco) === sem(contaApp.banco) && !/cart/i.test(l.tipo) && l.status !== 'Cancelado' && l.status !== 'Previsto' && String(l.data).slice(0, 10) === dia);
  const x = new Date(dia + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1);
  return { saldo_conferido: r2(+saldoBanco - doDia.reduce((t, l) => t + (+l.valor || 0), 0)), data_da_conferencia: x.toISOString().slice(0, 10) };
}

/* saldo de uma caixinha do jeito que o app calcula: o último saldo conferido + o que foi guardado nela ("Para <caixinha>") depois */
export function saldoCaixinha(cx, extrato, hoje) {
  if (!cx || cx.saldo_conferido == null || cx.saldo_conferido === '' || !cx.data_da_conferencia) return null;
  const base = String(cx.data_da_conferencia).slice(0, 10), nome = 'para ' + sem(cx.conta).trim();
  const paga = l => l.status === 'Pago' || (/d[eé]bito autom/i.test(l.obs || '') && String(l.data).slice(0, 10) <= hoje);
  const mov = extrato.filter(l => l.grupo === 'Guardado' && l.status !== 'Cancelado' && paga(l) && String(l.data).slice(0, 10) > base
    && sem(l.obs).split(' · ').some(p => p.trim() === nome));
  return r2(+cx.saldo_conferido - mov.reduce((t, l) => t + (+l.valor || 0), 0));
}
/* caixinha que rende no banco (as de "dinheiro emprestado" e afins são do João, não do banco: ficam de fora) */
export const caixinhaDoBanco = cx => String(cx.conta || '').toLowerCase() !== 'conta' && /rende/i.test(cx.obs || '') && !/emprest/i.test((cx.obs || '') + ' ' + (cx.conta || ''));
/* o Open Finance só diz o total guardado no banco (não o nome de cada caixinha): a diferença entre o total do banco e a soma
   das caixinhas no app (o rendimento, quase sempre) é dividida entre elas na proporção do saldo de cada uma; a soma fica igual à do banco */
export function ajustarCaixinhas(totalBanco, caixinhas, extrato, data, hoje) {
  /* só mexe se a posição do banco for mais nova que a última conferência (uma conferência sua de hoje vale mais que um dado do banco do mesmo dia ou de antes) */
  const cs = caixinhas.map(cx => ({ cx, s: saldoCaixinha(cx, extrato, hoje) })).filter(x => x.s != null && x.s > 0 && String(x.cx.data_da_conferencia).slice(0, 10) < data);
  const soma = r2(cs.reduce((t, x) => t + x.s, 0));
  if (!cs.length || soma <= 0 || totalBanco == null) return { mudancas: [], diferenca: null };
  const dif = r2(+totalBanco - soma);
  const novos = cs.map(x => ({ id: x.cx.id, saldo_conferido: r2(x.s + dif * x.s / soma), data_da_conferencia: data }));
  const resto = r2(+totalBanco - novos.reduce((t, n) => t + n.saldo_conferido, 0));
  if (resto) { const maior = novos.reduce((a, b) => (b.saldo_conferido > a.saldo_conferido ? b : a)); maior.saldo_conferido = r2(maior.saldo_conferido + resto); }
  return { mudancas: novos, diferenca: dif, soma };
}
/* cada banco mostra a caixinha de um jeito: o PicPay mostra o valor líquido (já sem o imposto), o Nubank mostra o bruto.
   Basta uma caixinha do banco com "mostra líquido" na OBS para o robô seguir o líquido daquele banco; sem isso, segue o bruto */
export const mostraLiquido = caixinhas => caixinhas.some(c => /mostra (o valor )?l[ií]quido/i.test(c.obs || ''));
/* o dia (no horário de Brasília) de uma data que o banco mandou: a atualização das 22h39 de 08/11 chega como 01:39Z de 09/11,
   e anotar 09/11 faria os lançamentos de 09/11 ficarem de fora da conta. Data sem horário (posição das caixinhas) fica como veio */
export const diaNoBrasil = (em, seVazio = '') => { const t = String(em || ''); if (!t) return seVazio; if (!/T\d{2}:\d{2}/.test(t) || /T00:00(:00(\.0+)?)?Z?$/.test(t)) return t.slice(0, 10);
  const ms = Date.parse(t); return isNaN(ms) ? t.slice(0, 10) : new Date(ms - 3 * 3600e3).toISOString().slice(0, 10); };

/* aviso no celular do que entrou e saiu (o que o robô trouxe agora: novo ou conferido). Até 4 movimentos, um aviso para cada;
   mais que isso, um aviso só com o resumo. Só os dos últimos 3 dias (na primeira conexão de um banco não chega um monte de aviso velho).
   Vai para a tabela avisos (tipo "banco"); o GitHub (avisos.yml) manda para o iPhone */
const reais = v => 'R$ ' + Math.abs(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+,)/g, '.');
export function avisosDoBanco(casados, hoje) {
  const limite = new Date(Date.parse(hoje + 'T12:00:00Z') - 3 * 864e5).toISOString().slice(0, 10);
  const ps = casados.filter(p => (p.acao === 'novo' || p.acao === 'conferir') && !p.pendente && p.data >= limite && p.data <= hoje && +p.valor);
  const base = { quando: hoje, tipo: 'banco', enviado: null };
  if (ps.length <= 4) return ps.map(p => Object.assign({ id: ('VOF-' + p.pid).slice(0, 110), titulo: `${p.valor > 0 ? 'Entrou' : 'Saiu'} ${reais(p.valor)} · ${p.banco}${p.tipo === 'cartão' ? ' (cartão)' : ''}`, corpo: String(p.desc || '').slice(0, 120) || 'Do Open Finance' }, base));
  const ent = ps.filter(p => p.valor > 0).reduce((s, p) => s + +p.valor, 0), sai = ps.filter(p => p.valor < 0).reduce((s, p) => s - p.valor, 0);
  return [Object.assign({ id: `VOF-${hoje}-${ps.length}-${String(ps[0].pid).slice(0, 12)}`, titulo: `${ps.length} novidades do banco`, corpo: `Entrou ${reais(ent)} · Saiu ${reais(sai)}. Toque para ver no app.` }, base)];
}

/* Pix que chega com o mesmo valor de uma parte "que te devolveram" (LDEV-…, ou LDV-…-AMIGO), até 10 dias depois:
   é essa devolução, não renda. Entra pronto como Reembolso › Amigos, ligado à parte (não vai para o Revisar). */
export function devolucao(p, extrato, usados = new Set()) {
  if (!(p.valor > 0) || p.tipo !== 'conta') return null;
  const dias = l => (Date.parse(p.data) - Date.parse(String(l.data).slice(0, 10))) / 864e5;
  const parte = extrato.find(l => (/^LDEV-/.test(l.id) || /^LDV-.+-AMIGO$/.test(l.id)) && l.status !== 'Cancelado' && !usados.has(l.id)
    && Math.abs(Math.abs(+l.valor) - p.valor) < 0.005 && dias(l) >= 0 && dias(l) <= 10
    && !extrato.some(x => x.id !== l.id && String(x.obs || '').includes(l.id)));
  if (!parte) return null;
  usados.add(parte.id);
  return { grupo: 'Reembolso', categoria: 'Reembolso', subcategoria: 'Amigos', descricao: `Pix de volta (${String(parte.descricao || '').replace(/\s*\(parte que te devolveram\)$/, '').slice(0, 90)})`,
    obs: `Open Finance · OF ${p.pid} · Devolução de ${parte.id}` };
}
