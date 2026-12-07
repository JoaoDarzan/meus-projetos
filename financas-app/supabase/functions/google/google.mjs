/* Agenda direto no Google (igual ao Finance Maker): transforma os eventos da Agenda do app (ics.mjs) em eventos do Google
   e calcula o que criar, mudar e apagar na agenda "Trabalhos Darzan". Testado no Node (financas-app/testes/agenda.test.mjs). */
const hex = s => Array.from(new TextEncoder().encode(s), b => b.toString(16).padStart(2, '0')).join('');
/* resumo curto do conteúdo (muda quando qualquer campo muda) */
const resumo = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };
const mais1 = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
const hora1 = h => { const [a, b] = h.split(':').map(Number), m = a * 60 + b + 60; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/* cor do Google por tipo: trabalho (mirtilo), visita (pavão), dia trabalhado (sálvia), prazo de vídeo (banana) */
const COR = { t: '9', v: '7', d: '2', e: '5' };
export function paraGoogle(e) {
  const fim = e.hora ? e.fim || hora1(e.hora) : '', passa = e.hora && fim <= e.hora; /* terminou depois da meia-noite = dia seguinte */
  const ev = { id: hex(e.uid), summary: e.titulo, colorId: COR[e.uid[0]] || '9',
    start: e.hora ? { dateTime: `${e.d}T${e.hora}:00-03:00`, timeZone: 'America/Sao_Paulo' } : { date: e.d },
    end: e.hora ? { dateTime: `${passa ? mais1(e.d) : e.d}T${fim}:00-03:00`, timeZone: 'America/Sao_Paulo' } : { date: mais1(e.d) },
    transparency: e.hora ? 'opaque' : 'transparent' };
  if (e.local) ev.location = String(e.local);
  if (e.desc) ev.description = String(e.desc);
  ev.extendedProperties = { private: { h: resumo(JSON.stringify([ev.summary, ev.start, ev.end, ev.location || '', ev.description || '', ev.colorId])) } };
  return ev;
}
/* desejados (paraGoogle) x existentes (lista do Google): o que fazer */
export function diferenca(desejados, existentes) {
  const ja = new Map(existentes.filter(x => x.status !== 'cancelled').map(x => [x.id, x]));
  const criar = [], mudar = [], apagar = [];
  desejados.forEach(d => { const x = ja.get(d.id); if (!x) criar.push(d); else if ((x.extendedProperties?.private?.h) !== d.extendedProperties.private.h) mudar.push(d); ja.delete(d.id); });
  ja.forEach(x => apagar.push(x.id));
  return { criar, mudar, apagar };
}
