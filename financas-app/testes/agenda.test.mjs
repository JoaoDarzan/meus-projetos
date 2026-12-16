/* Agenda do iPhone/Google (função "agenda" do Supabase): o que entra no .ics. Dados inventados. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { eventos, calendario } from '../supabase/functions/agenda/ics.mjs';

test('agenda: trabalhos fechados, visitas, dias e prazos; orçamento e perdido ficam de fora', () => {
  const trabalhos = [
    { id: 'J1', cliente: 'Ana, Bia; e cia', tipo_de_evento: 'Casamento', data_do_evento: '2026-12-20', etapa: 'Fechado', local: 'Sítio X', entregas: '[ ] teaser | 2027-01-10\n[x] filme | 2027-01-20',
      crm: JSON.stringify({ visitas: [{ id: 'V1', tipo: 'Visita técnica', data: '2026-12-10', hora: '15:30', local: 'Sítio X', obs: 'ver\ntomadas' }] }) },
    { id: 'J2', cliente: 'Orçado', data_do_evento: '2026-12-21', etapa: 'Orçamento', crm: JSON.stringify({ visitas: [{ id: 'V2', tipo: 'Reunião', data: '2026-12-11' }] }) },
    { id: 'J3', cliente: 'Perdeu', data_do_evento: '2026-12-22', etapa: 'Perdido', crm: JSON.stringify({ visitas: [{ id: 'V3', tipo: 'Reunião', data: '2026-12-12' }] }) },
  ];
  const ev = eventos({ trabalhos, dias: [{ id: 'D1', data: '2026-12-05', empresa: 'JPL SOM', descricao: 'som' }] });
  assert.deepEqual(ev.map(e => e.uid).sort(), ['d-D1', 'e-J1-0', 't-J1', 'v-J1-V1', 'v-J2-V2']);
  const ics = calendario(ev, new Date('2026-12-01T00:00:00Z'));
  assert.match(ics, /DTSTART:20261210T183000Z\r\nDTEND:20261210T193000Z/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261220\r\nDTEND;VALUE=DATE:20261221/);
  assert.match(ics, /SUMMARY:Casamento · Ana\\, Bia\; e cia/);
  assert.match(ics, /DESCRIPTION:ver\\ntomadas/);
  assert.match(ics, /SUMMARY:Entregar teaser · Ana/);
  assert.ok(!/filme|Perdeu|SUMMARY:Trabalho · Orçado/.test(ics));
  assert.ok(ics.split('\r\n').every(l => l.length <= 75));
});

test('google: evento com hora e de dia inteiro, e o que criar/mudar/apagar', async () => {
  const { paraGoogle, diferenca } = await import('../supabase/functions/google/google.mjs');
  const v = paraGoogle({ uid: 'v-J1-V1', d: '2026-12-10', titulo: 'Visita · Ana', hora: '23:30', local: 'Sítio' });
  assert.match(v.id, /^[0-9a-f]+$/);
  assert.deepEqual([v.start.dateTime, v.end.dateTime, v.colorId], ['2026-12-10T23:30:00-03:00', '2026-12-11T00:30:00-03:00', '7']);
  const t = paraGoogle({ uid: 't-J1', d: '2026-12-31', titulo: 'Casamento · Ana' });
  assert.deepEqual([t.start, t.end, t.transparency], [{ date: '2026-12-31' }, { date: '2027-01-01' }, 'transparent']);
  const t2 = paraGoogle({ uid: 't-J1', d: '2026-12-31', titulo: 'Casamento · Ana Maria' });
  assert.notEqual(t.extendedProperties.private.h, t2.extendedProperties.private.h);
  const d = diferenca([v, t2], [{ id: t.id, extendedProperties: t.extendedProperties }, { id: 'abc', extendedProperties: {} }]);
  assert.deepEqual([d.criar.map(x => x.id), d.mudar.map(x => x.id), d.apagar], [[v.id], [t.id], ['abc']]);
  assert.equal(diferenca([v], [{ id: v.id, extendedProperties: v.extendedProperties }]).criar.length + diferenca([v], [{ id: v.id, extendedProperties: v.extendedProperties }]).mudar.length, 0);
});

test('google: a cópia do ics.mjs é igual à da agenda (as duas funções publicam juntas)', async () => {
  const { readFileSync } = await import('node:fs');
  const f = n => readFileSync(new URL(`../supabase/functions/${n}/ics.mjs`, import.meta.url), 'utf8');
  assert.equal(f('google'), f('agenda'));
});

test('horário do trabalho: começa e termina no iPhone e no Google; sem fim = 3 h; passou da meia-noite = dia seguinte', async () => {
  const { paraGoogle } = await import('../supabase/functions/google/google.mjs');
  const trabalhos = [
    { id: 'H1', cliente: 'Ana', tipo_de_evento: 'Casamento', data_do_evento: '2026-12-20', etapa: 'Fechado', crm: JSON.stringify({ hora: '14:00', fim: '19:30' }) },
    { id: 'H2', cliente: 'Bia', tipo_de_evento: 'Festa', data_do_evento: '2026-12-21', etapa: 'Fechado', crm: JSON.stringify({ hora: '22:00', fim: '02:00' }) },
    { id: 'H3', cliente: 'Caio', tipo_de_evento: 'Evento', data_do_evento: '2026-12-22', etapa: 'Fechado', crm: JSON.stringify({ hora: '09:00' }) },
    { id: 'H4', cliente: 'Dani', tipo_de_evento: 'Evento', data_do_evento: '2026-12-23', etapa: 'Fechado', crm: JSON.stringify({ hora: '9h' }) },
  ];
  const ev = eventos({ trabalhos }), ics = calendario(ev, new Date('2026-12-01T00:00:00Z'));
  assert.match(ics, /DTSTART:20261220T170000Z\r\nDTEND:20261220T223000Z/);
  assert.match(ics, /DTSTART:20261222T010000Z\r\nDTEND:20261222T050000Z/);
  assert.match(ics, /DTSTART:20261222T120000Z\r\nDTEND:20261222T150000Z/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261223/);
  const g = id => paraGoogle(ev.find(e => e.uid === id));
  assert.deepEqual([g('t-H1').start.dateTime, g('t-H1').end.dateTime], ['2026-12-20T14:00:00-03:00', '2026-12-20T19:30:00-03:00']);
  assert.equal(g('t-H2').end.dateTime, '2026-12-22T02:00:00-03:00');
  assert.equal(g('t-H3').end.dateTime, '2026-12-22T12:00:00-03:00');
  assert.deepEqual(g('t-H4').start, { date: '2026-12-23' });
});

test('google: contas para pagar (faturas e fixas) com alerta 2 dias antes, 1 dia antes e na hora; atrasada vira uma só, hoje', async () => {
  const { contas, paraGoogle } = await import('../supabase/functions/google/google.mjs');
  const av = [
    { tipo: 'fatura', quando: '2027-01-07', titulo: 'Hoje: vence a fatura do Nubank', corpo: 'R$ 34,58 · sai do Nubank' },
    { tipo: 'fatura', quando: '2027-01-06', titulo: 'Amanhã: vence a fatura do Nubank', corpo: 'R$ 34,58 · sai do Nubank' },
    { tipo: 'conta', quando: '2026-12-27', titulo: 'Hoje: pagar seguro do carro', corpo: 'R$ 115,00' },
    { tipo: 'conta', quando: '2026-12-10', titulo: 'Atrasada: pagar seguro do carro', corpo: 'R$ 115,00' },
    { tipo: 'conta', quando: '2026-12-11', titulo: 'Atrasada: pagar seguro do carro', corpo: 'R$ 115,00' },
    { tipo: 'conta', quando: '2026-12-15', titulo: 'Hoje: pagar netflix (parte de Lucas)', corpo: 'R$ 22,45' },
    { tipo: 'fatura', quando: '2026-12-01', titulo: 'Hoje: vence a fatura do Inter', corpo: 'R$ 10,00' },
    { tipo: 'tarefa', quando: '2026-12-20', titulo: 'Hoje: chamar Ana de novo' }];
  const ev = contas(av, '2026-12-10');
  assert.deepEqual(ev.map(e => [e.d, e.titulo]), [['2027-01-07', 'Pagar a fatura do Nubank · R$ 34,58'], ['2026-12-27', 'Pagar seguro do carro · R$ 115,00'], ['2026-12-10', 'Atrasada: Pagar seguro do carro · R$ 115,00']]);
  const g = paraGoogle(ev[0]);
  assert.equal(g.start.dateTime, '2027-01-07T09:00:00-03:00');
  assert.equal(g.colorId, '11');
  assert.deepEqual(g.reminders, { useDefault: false, overrides: [{ method: 'popup', minutes: 2880 }, { method: 'popup', minutes: 1440 }, { method: 'popup', minutes: 0 }] });
  assert.equal(paraGoogle(contas(av, '2026-12-11')[2]).id, paraGoogle(ev[2]).id, 'atrasada: o mesmo compromisso anda de dia, não cria outro');
});
