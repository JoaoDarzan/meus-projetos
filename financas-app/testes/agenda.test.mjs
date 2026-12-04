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
