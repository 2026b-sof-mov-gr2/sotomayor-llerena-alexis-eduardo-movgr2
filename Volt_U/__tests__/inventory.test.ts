import assert from 'node:assert/strict';
import test from 'node:test';
import {
  availability,
  blank,
  counts,
  metrics,
  removePoint,
  resolveAsset,
  transition,
  updatePorts,
} from '../src/data/aulas.ts';
import { addDemo } from '../src/data/demo.ts';
const at = '2026-11-01T10:00:00.000Z';
function inventory() {
  let sequence = 0;
  return addDemo(blank(), at, () => String(++sequence));
}
test('el inventario empieza vacío y la carga de ejemplos es explícita', () => {
  const d = inventory();
  assert.equal(blank().points.length, 0);
  assert.throws(() => addDemo(d, at, () => ''));
  assert.deepEqual(metrics(d), {
    points: 3,
    ports: 13,
    working: 12,
    offline: 1,
    open: 1,
    pending: 1,
  });
});
test('habilitar no registra disponibilidad manual', () => {
  const d = inventory(),
    p = d.points[1],
    id = p.ports[2].id;
  const next = updatePorts(d, [id], 'Operativo', at);
  assert.equal(counts(next.points[1]).working, 3);
  assert.equal(availability(next.points[1]), 'Disponibilidad desconocida');
  assert.equal(p.ports[2].status, 'Averiado');
});
test('la selección masiva respeta IDs de diferentes puntos y no admite selecciones obsoletas', () => {
  const d = inventory(),
    ids = d.points.map(p => p.ports[0].id);
  const next = updatePorts(d, ids, 'En mantenimiento', at);
  assert.equal(
    next.points
      .flatMap(p => p.ports)
      .filter(p => p.status === 'En mantenimiento').length,
    3,
  );
  assert.throws(() =>
    updatePorts(d, [...ids, 'inexistente'], 'Deshabilitado', at),
  );
  assert.equal(d.points[0].ports[0].status, 'Operativo');
});
test('eliminar un punto o conector elimina únicamente sus incidencias', () => {
  const d = inventory(),
    i = d.issues[0];
  assert.equal(removePoint(d, i.pointId).issues.length, 0);
  assert.equal(updatePorts(d, [i.portId], 'Eliminar', at).issues.length, 0);
  assert.equal(removePoint(d, d.points[0].id).issues.length, 1);
});
test('el QR y el ID manual identifican el activo solo en el repositorio consultado', () => {
  const d = inventory(),
    p = d.points[0],
    c = p.ports[0];
  assert.equal(
    resolveAsset(d.points, 'voltu:v1:point:' + p.id)?.point.id,
    p.id,
  );
  assert.equal(resolveAsset(d.points, 'voltu:v1:port:' + c.id)?.port?.id, c.id);
  assert.equal(resolveAsset(d.points, c.id)?.port?.id, c.id);
  assert.equal(resolveAsset(d.points, 'voltu:v1:point:' + c.id), undefined);
  assert.equal(resolveAsset([], p.id), undefined);
});
test('resolver requiere observaciones y cerrar requiere verificación explícita del técnico', () => {
  const d = inventory(),
    i = d.issues[0],
    id = i.id;
  assert.throws(() => transition(d, id, 'Cerrada', 'Estudiante', '', at));
  const assigned = transition(
    d,
    id,
    'Asignada',
    'Administrador',
    'Turno asignado',
    at,
  );
  const review = transition(
    assigned,
    id,
    'En revisión',
    'Técnico',
    'Inspección',
    at,
  );
  assert.throws(() => transition(review, id, 'Resuelta', 'Técnico', ' ', at));
  const repaired = transition(
    review,
    id,
    'Resuelta',
    'Técnico',
    'Conector reemplazado',
    at,
  );
  assert.equal(repaired.points[1].ports[2].status, 'Averiado');
  const closed = transition(
    repaired,
    id,
    'Cerrada',
    'Técnico',
    'Verificado',
    at,
  );
  assert.equal(closed.points[1].ports[2].status, 'Operativo');
  assert.equal(closed.issues[0].changes.length, 5);
  assert.equal(closed.issues[0].resolution, 'Conector reemplazado');
});
test('otro reporte sin cerrar impide reactivar el mismo conector', () => {
  const d = inventory(),
    i = d.issues[0];
  const two = { ...d, issues: [i, { ...i, id: 'otro' }] };
  const assigned = transition(
    two,
    i.id,
    'Asignada',
    'Administrador',
    'Asignada',
    at,
  );
  const reviewed = transition(
    assigned,
    i.id,
    'En revisión',
    'Técnico',
    'Revisión',
    at,
  );
  const resolved = transition(
    reviewed,
    i.id,
    'Resuelta',
    'Técnico',
    'Reparado',
    at,
  );
  assert.equal(
    transition(resolved, i.id, 'Cerrada', 'Técnico', 'Verificado', at).points[1]
      .ports[2].status,
    'Averiado',
  );
});
