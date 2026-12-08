import assert from 'node:assert/strict';
import test from 'node:test';
import { blank, createPorts, updatePorts } from '../src/data/aulas.ts';
import { addDemo } from '../src/data/demo.ts';
import { connectorTotals, floorSummaries } from '../src/data/infrastructure.ts';

const at = '2026-12-06T12:00:00Z';
function demo() {
  let id = 0;
  return addDemo(blank(), at, () => String(++id));
}
test('la carga genera conectores operativos y deshabilitados con identificadores únicos', () => {
  let id = 0;
  const ports = createPorts(
    'p',
    'Edificio A',
    8,
    'USB-C',
    at,
    () => String(++id),
    3,
  );
  assert.equal(ports.filter(port => port.status === 'Operativo').length, 5);
  assert.equal(ports.filter(port => port.status === 'Deshabilitado').length, 3);
  assert.equal(new Set(ports.map(port => port.id)).size, 8);
  assert.ok(
    ports.every(
      port => port.occupancy === 'Desconocido' && port.pointId === 'p',
    ),
  );
  assert.throws(() => createPorts('p', 'A', 2, 'USB', at, () => '', 3));
  assert.throws(() => createPorts('p', 'A', 2, 'USB', at, () => '', -1));
  assert.throws(() => createPorts('p', 'A', 2.5, 'USB', at, () => '', 0));
});
test('los conteos por piso separan los edificios y se actualizan con los estados', () => {
  const data = demo(),
    first = data.points[0];
  const extra = {
    ...first,
    id: 'extra',
    ports: createPorts(
      'extra',
      first.building,
      3,
      'USB',
      at,
      (() => {
        let i = 0;
        return () => 'extra-' + ++i;
      })(),
      2,
    ),
  };
  const state = { ...data, points: [...data.points, extra] };
  const summary = floorSummaries(state.points).find(
    group => group.building === first.building && group.floor === first.floor,
  )!;
  assert.equal(summary.points, 2);
  assert.equal(summary.total, 9);
  assert.equal(summary.disabled, 2);
  const changed = updatePorts(
    state,
    [first.ports[0].id],
    'En mantenimiento',
    at,
  );
  const next = floorSummaries(changed.points).find(
    group => group.building === first.building,
  )!;
  assert.equal(next.maintenance, 1);
  assert.equal(next.working, summary.working - 1);
  assert.equal(floorSummaries(state.points).length, 3);
  assert.deepEqual(connectorTotals([]), {
    total: 0,
    working: 0,
    disabled: 0,
    damaged: 0,
    maintenance: 0,
  });
});
