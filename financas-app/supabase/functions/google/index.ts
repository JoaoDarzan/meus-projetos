// Agenda direto no Google (igual ao Finance Maker), só para o João: cria a agenda "Trabalhos Darzan" na conta Google dele
// e mantém igual à Agenda do app. Publicada SEM "Verify JWT"; quem protege é o código da agenda (config_servidor agenda_token).
// Precisa dos segredos GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET (mesmo cliente OAuth do Finance Maker) nas Edge Functions.
//   ?acao=conectar&t=<código>  → vai para o Google pedir permissão (só agendas criadas pelo app)
//   volta do Google (?code&state) → guarda a permissão, cria a agenda e manda tudo
//   ?acao=agora&t=<código>     → confere e atualiza (o agendador do banco chama a cada 5 minutos)
import { eventos } from './ics.mjs';
import { paraGoogle, diferenca, contas } from './google.mjs';

const BANCO = Deno.env.get('SUPABASE_URL')!, CHAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ID = Deno.env.get('GOOGLE_CLIENT_ID') || '', SEGREDO = Deno.env.get('GOOGLE_CLIENT_SECRET') || '';
const VOLTA = `${BANCO}/functions/v1/google`, API = 'https://www.googleapis.com/calendar/v3';
const H = { apikey: CHAVE, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json' };
const ler = async (c: string) => { const r = await fetch(`${BANCO}/rest/v1/${c}`, { headers: H }); if (!r.ok) throw new Error('banco ' + r.status); return r.json(); };
// deno-lint-ignore no-explicit-any
const tudo = async (c: string): Promise<any[]> => { const out = []; for (let o = 0; ; o += 1000) { const p = await ler(`${c}&order=id&limit=1000&offset=${o}`); out.push(...p); if (p.length < 1000) return out; } };
const cfg = async (k: string) => ((await ler(`config_servidor?select=valor&chave=eq.${k}`))[0] || {}).valor || '';
const guardar = (k: string, v: string) => fetch(`${BANCO}/rest/v1/config_servidor?on_conflict=chave`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ chave: k, valor: v }) });
const pagina = (t: string, s = 200) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:18px system-ui;background:#0b1424;color:#fff;padding:32px"><p>${t}</p><p><a style="color:#75aadb" href="https://joaodarzan.github.io/meus-projetos/financas/">Voltar para o app</a></p>`, { status: s, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

async function acesso() {
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: ID, client_secret: SEGREDO, refresh_token: await cfg('google_refresh'), grant_type: 'refresh_token' }) });
  const j = await r.json(); if (!j.access_token) throw new Error('google token: ' + (j.error || r.status)); return j.access_token as string;
}
async function sincronizar() {
  const tk = await acesso(), G = { Authorization: `Bearer ${tk}`, 'Content-Type': 'application/json' };
  let cal = await cfg('google_agenda');
  if (!cal || (await fetch(`${API}/calendars/${encodeURIComponent(cal)}`, { headers: G })).status === 404) {
    const r = await fetch(`${API}/calendars`, { method: 'POST', headers: G, body: JSON.stringify({ summary: 'Trabalhos Darzan', timeZone: 'America/Sao_Paulo' }) });
    cal = (await r.json()).id; if (!cal) throw new Error('não criou a agenda'); await guardar('google_agenda', cal);
  }
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const [trabalhos, dias, avisos] = await Promise.all([
    tudo('trabalhos?select=id,cliente,tipo_de_evento,data_do_evento,local,o_que_foi_fechado,etapa,entregas,crm'),
    tudo('dias?select=id,data,empresa,descricao'),
    tudo(`avisos?select=id,quando,titulo,corpo,tipo&tipo=in.(fatura,conta)&quando=gte.${hoje}`),
  ]);
  const quero = eventos({ trabalhos, dias }).concat(contas(avisos, hoje)).map(paraGoogle);
  // deno-lint-ignore no-explicit-any
  const tem: any[] = []; let pg = '';
  do { const r = await (await fetch(`${API}/calendars/${encodeURIComponent(cal)}/events?maxResults=2500&showDeleted=false${pg ? '&pageToken=' + pg : ''}`, { headers: G })).json(); tem.push(...(r.items || [])); pg = r.nextPageToken || ''; } while (pg);
  const d = diferenca(quero, tem), base = `${API}/calendars/${encodeURIComponent(cal)}/events`;
  for (const e of d.criar) { const r = await fetch(base, { method: 'POST', headers: G, body: JSON.stringify(e) }); if (r.status === 409) await fetch(`${base}/${e.id}`, { method: 'PUT', headers: G, body: JSON.stringify({ ...e, status: 'confirmed' }) }); }
  for (const e of d.mudar) await fetch(`${base}/${e.id}`, { method: 'PUT', headers: G, body: JSON.stringify(e) });
  for (const id of d.apagar) await fetch(`${base}/${id}`, { method: 'DELETE', headers: G });
  return { criados: d.criar.length, mudados: d.mudar.length, apagados: d.apagar.length };
}

Deno.serve(async req => {
  const u = new URL(req.url), q = u.searchParams, token = await cfg('agenda_token').catch(() => '');
  if (!ID || !SEGREDO) return pagina('A conexão com o Google ainda não está pronta (faltam as chaves do Google).', 503);
  try {
    if (q.get('code') || q.get('error')) {
      if (!token || q.get('state') !== token) return pagina('Link inválido.', 404);
      if (q.get('error')) return pagina('Você não deu a permissão. Nada mudou.');
      const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: q.get('code')!, client_id: ID, client_secret: SEGREDO, redirect_uri: VOLTA, grant_type: 'authorization_code' }) });
      const j = await r.json(); if (!j.refresh_token) return pagina('O Google não devolveu a permissão. Tente conectar de novo.', 400);
      await guardar('google_refresh', j.refresh_token);
      const s = await sincronizar();
      return pagina(`Pronto! A agenda "Trabalhos Darzan" está no seu Google com ${s.criados} compromissos. Daqui para frente ela atualiza sozinha.`);
    }
    if (!token || q.get('t') !== token) return pagina('Link inválido.', 404);
    if (q.get('acao') === 'conectar') {
      const p = new URLSearchParams({ client_id: ID, redirect_uri: VOLTA, response_type: 'code', access_type: 'offline', prompt: 'consent', state: token, scope: 'https://www.googleapis.com/auth/calendar.app.created' });
      return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + p, 302);
    }
    if (q.get('acao') === 'agora') {
      if (!(await cfg('google_refresh'))) return Response.json({ ok: false, motivo: 'não conectado' });
      return Response.json({ ok: true, ...(await sincronizar()) });
    }
    return pagina('Nada para fazer.', 400);
  } catch (e) {
    return Response.json({ ok: false, erro: String((e as Error).message || e) }, { status: 500 });
  }
});
