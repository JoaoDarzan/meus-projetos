/* Monta o calendário (.ics) dos trabalhos do João: trabalhos fechados, visitas e reuniões, dias trabalhados e prazos dos vídeos.
   Igual ao que a Agenda do app mostra. Usado pela função "agenda" do Supabase (index.ts) e testado no Node. */
const VENDA = ['Novo contato', 'Orçamento', 'Perdido'];
const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const dobra = l => { const out = []; while (l.length > 74) { out.push(l.slice(0, 74)); l = ' ' + l.slice(74); } return out.concat(l).join('\r\n'); };
const dia = d => String(d || '').slice(0, 10);
const ok = d => /^\d{4}-\d{2}-\d{2}$/.test(dia(d));
const compacta = d => d.replace(/-/g, '');
const mais1 = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
/* horário de Brasília (sem horário de verão) → UTC */
const utc = (d, h, somaMin = 0) => { const [hh, mm] = h.split(':').map(Number); const x = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), hh + 3, mm + somaMin)); return x.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'; };
const HORA = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h || ''));
const somaH = (h, min) => { const [a, b] = h.split(':').map(Number), m = (a * 60 + b + min) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const crm = j => { try { return JSON.parse(j.crm || '{}') || {}; } catch { return {}; } };
const entregas = j => String(j.entregas || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => { const m = x.match(/^\[([ xX])\]\s*(.*)$/), ps = (m ? m[2] : x).split(' | ');
  return { feito: !!m && m[1] !== ' ', nome: ps[0], prazo: ps.find((q, i) => i && ok(q)) || '' }; });

export function eventos({ trabalhos = [], dias = [] }) {
  const ev = [];
  const add = (uid, d, titulo, extra = {}) => ev.push(Object.assign({ uid, d, titulo }, extra));
  trabalhos.filter(j => j.etapa !== 'Perdido').forEach(j => {
    const quem = j.cliente || 'Cliente', tipo = j.tipo_de_evento || 'Trabalho';
    if (!VENDA.includes(j.etapa || 'Orçamento') && ok(j.data_do_evento)) { const k = crm(j), h = HORA(k.hora) ? k.hora : ''; /* com horário: começa e termina (sem fim = 3 h); sem horário: dia inteiro */
      add(`t-${j.id}`, dia(j.data_do_evento), `${tipo} · ${quem}`, Object.assign({ local: j.local, desc: j.o_que_foi_fechado }, h ? { hora: h, fim: HORA(k.fim) ? k.fim : somaH(h, 180) } : {})); }
    (Array.isArray(crm(j).visitas) ? crm(j).visitas : []).filter(v => ok(v.data)).forEach(v => add(`v-${j.id}-${v.id}`, v.data, `${v.tipo || 'Visita'} · ${quem}`, { hora: HORA(v.hora) ? v.hora : '', fim: HORA(v.hora) ? somaH(v.hora, 60) : '', local: v.local, desc: v.obs }));
    if (!VENDA.includes(j.etapa || 'Orçamento')) entregas(j).forEach((e, i) => { if (!e.feito && e.prazo) add(`e-${j.id}-${i}`, e.prazo, `Entregar ${e.nome} · ${quem}`); });
  });
  dias.filter(z => ok(z.data)).forEach(z => add(`d-${z.id}`, dia(z.data), z.descricao ? `${z.empresa} · ${z.descricao}` : z.empresa));
  return ev;
}

export function calendario(evs, agora = new Date()) {
  const st = agora.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Darzan//Agenda//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Trabalhos Darzan', 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  evs.forEach(e => {
    linhas.push('BEGIN:VEVENT', `UID:${e.uid}@darzan-financas`, `DTSTAMP:${st}`);
    if (e.hora) { const f = e.fim || somaH(e.hora, 60); linhas.push(`DTSTART:${utc(e.d, e.hora)}`, `DTEND:${utc(f <= e.hora ? mais1(e.d) : e.d, f)}`); } /* terminou depois da meia-noite = dia seguinte */
    else linhas.push(`DTSTART;VALUE=DATE:${compacta(e.d)}`, `DTEND;VALUE=DATE:${compacta(mais1(e.d))}`, 'TRANSP:TRANSPARENT');
    linhas.push(`SUMMARY:${esc(e.titulo)}`);
    if (e.local) linhas.push(`LOCATION:${esc(e.local)}`);
    if (e.desc) linhas.push(`DESCRIPTION:${esc(e.desc)}`);
    linhas.push('END:VEVENT');
  });
  linhas.push('END:VCALENDAR');
  return linhas.map(dobra).join('\r\n') + '\r\n';
}
