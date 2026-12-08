import type { Aula } from './aulas.ts';
export function connectorTotals(points: readonly Aula[]) {
  const ports = points.flatMap(point => point.ports);
  return {
    total: ports.length,
    working: ports.filter(port => port.status === 'Operativo').length,
    disabled: ports.filter(port => port.status === 'Deshabilitado').length,
    damaged: ports.filter(port => port.status === 'Averiado').length,
    maintenance: ports.filter(port => port.status === 'En mantenimiento')
      .length,
  };
}
export function floorSummaries(points: readonly Aula[]) {
  const groups = new Map<string, Aula[]>();
  for (const point of points) {
    const key = JSON.stringify([
      point.building.trim().toLocaleLowerCase(),
      point.floor.trim().toLocaleLowerCase(),
    ]);
    const group = groups.get(key) ?? [];
    group.push(point);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map(group => ({
      building: group[0].building,
      floor: group[0].floor,
      points: group.length,
      ...connectorTotals(group),
    }))
    .sort(
      (a, b) =>
        a.building.localeCompare(b.building, 'es', { numeric: true }) ||
        a.floor.localeCompare(b.floor, 'es', { numeric: true }),
    );
}
