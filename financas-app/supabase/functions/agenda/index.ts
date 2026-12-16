// Agenda dos trabalhos para o iPhone / Google Agenda assinarem por link.
// Publicada SEM "Verify JWT" (o calendário não faz login): quem protege é o código secreto do link,
// guardado em config_servidor (chave agenda_token, só o servidor lê). A chave service_role vem das variáveis da função.
import { eventos, calendario } from './ics.mjs';

const BANCO = Deno.env.get('SUPABASE_URL')!, CHAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ler = async (c: string) => { const r = await fetch(`${BANCO}/rest/v1/${c}`, { headers: { apikey: CHAVE, Authorization: `Bearer ${CHAVE}` } }); if (!r.ok) throw new Error('banco ' + r.status); return r.json(); };
// deno-lint-ignore no-explicit-any
const tudo = async (c: string): Promise<any[]> => { const out = []; for (let o = 0; ; o += 1000) { const p = await ler(`${c}&order=id&limit=1000&offset=${o}`); out.push(...p); if (p.length < 1000) return out; } };
const nao = () => new Response('Link da agenda inválido.', { status: 404 });

Deno.serve(async req => {
  const t = new URL(req.url).searchParams.get('t') || '';
  if (!/^[0-9a-f-]{36}$/.test(t)) return nao();
  try {
    const [cfg] = await ler('config_servidor?select=valor&chave=eq.agenda_token');
    if (!cfg || cfg.valor !== t) return nao();
    const [trabalhos, dias] = await Promise.all([
      tudo('trabalhos?select=id,cliente,tipo_de_evento,data_do_evento,local,o_que_foi_fechado,etapa,entregas,crm'),
      tudo('dias?select=id,data,empresa,descricao'),
    ]);
    return new Response(calendario(eventos({ trabalhos, dias })), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' } });
  } catch (_e) {
    return new Response('Erro ao montar a agenda.', { status: 500 });
  }
});
