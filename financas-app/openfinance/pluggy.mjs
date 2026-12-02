/* Conversa com a API da Pluggy (Open Finance) só para LER: itens (bancos), contas, lançamentos e faturas.
   As credenciais vêm dos segredos do GitHub (nunca do código). Base: SDK oficial pluggyai/pluggy-node. */
/* a Pluggy às vezes fica fora do ar por alguns minutos (erro 502/503/504, 429 ou queda de conexão): tenta de novo
   depois de 5, 15 e 30 s; se continuar, o erro sai marcado "foraDoAr" para o robô encerrar sem alarme */
export const ESPERAS = [5000, 15000, 30000];
const instavel = st => st === 429 || st >= 500;
export function criarPluggy({ clientId, clientSecret, base = 'https://api.pluggy.ai', fetch: f0 = fetch, esperas = ESPERAS }) {
  let apiKey = null;
  const dorme = ms => new Promise(r => setTimeout(r, ms));
  const f = async (url, op) => {
    for (let i = 0; ; i++) {
      let r = null, falhou = null;
      try { r = await f0(url, op); } catch (e) { falhou = e; }
      if (r && !instavel(r.status)) return r;
      if (i >= esperas.length) { const e = new Error(`a Pluggy está fora do ar (${r ? r.status : falhou.message})`); e.foraDoAr = true; throw e; }
      await dorme(esperas[i]);
    }
  };
  const pedir = async (caminho, params = {}) => {
    if (!apiKey) {
      const r = await f(`${base}/auth`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientId, clientSecret, nonExpiring: false }) });
      if (!r.ok) throw new Error(`a Pluggy recusou as credenciais (${r.status}): confira PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET`);
      apiKey = (await r.json()).apiKey;
    }
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString();
    const r = await f(`${base}/${caminho}${q ? '?' + q : ''}`, { headers: { 'X-API-KEY': apiKey } });
    if (!r.ok) throw new Error(`Pluggy ${caminho.split('/')[0]}: ${r.status}`);
    return r.json();
  };
  return {
    /* pede ao banco uma atualização agora (a Pluggy busca os lançamentos novos em alguns minutos; a próxima rodada já pega).
       Só leitura: não mexe em nada no banco. Sem permissão ou com erro, segue sem atualizar. */
    atualizar: async id => { if (!apiKey) await pedir('items/teste-de-entrada').catch(() => { });
      const r = await f0(`${base}/items/${id}`, { method: 'PATCH', headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' }, body: '{}' });
      if (r.ok) return true;
      /* só o código e a mensagem de erro da Pluggy (nunca valores), para saber por que recusou */
      const t = await r.text().catch(() => ''); let m = t; try { const j = JSON.parse(t); m = [j.code, j.codeDescription, j.message].filter(Boolean).join(' · '); } catch { }
      throw new Error(`HTTP ${r.status} ${String(m).slice(0, 200)}`); },
    /* entra na Pluggy antes de tudo: credencial errada para o robô na hora */
    entrar: async () => { await pedir('items/teste-de-entrada').catch(e => { if (/recusou as credenciais/.test(e.message)) throw e; }); },
    item: id => pedir(`items/${id}`),
    contas: itemId => pedir('accounts', { itemId }).then(r => r.results || []),
    /* caixinhas, cofrinhos e outras aplicações aparecem como investimentos (GET /investments) */
    investimentos: itemId => pedir('investments', { itemId, pageSize: 500 }).then(r => r.results || []).catch(() => []),
    faturas: accountId => pedir('bills', { accountId }).then(r => r.results || []).catch(() => []),
    /* todos os lançamentos de uma conta desde uma data (paginação por cursor, GET /v2/transactions) */
    async lancamentos(accountId, dateFrom) {
      const todos = []; let after = null;
      for (let i = 0; i < 200; i++) {
        const r = await pedir('v2/transactions', { accountId, dateFrom, after });
        todos.push(...(r.results || []));
        const prox = r.next ? new URL(r.next, base).searchParams.get('after') : null;
        if (!prox) break; after = prox;
      }
      return todos;
    },
  };
}
