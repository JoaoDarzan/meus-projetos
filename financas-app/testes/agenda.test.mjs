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
