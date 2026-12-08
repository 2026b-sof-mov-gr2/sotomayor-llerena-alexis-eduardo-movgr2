export const operations = [
  'Operativo',
  'Averiado',
  'En mantenimiento',
  'Deshabilitado',
] as const;
export const occupancies = ['Libre', 'En uso', 'Desconocido'] as const;
export const problems = [
  'Sin suministro eléctrico',
  'Conector deteriorado',
  'Conector flojo',
  'Daño físico',
  'Otro',
] as const;
export const priorities = ['Alta', 'Media', 'Baja'] as const;
export const roles = ['Estudiante', 'Administrador', 'Técnico'] as const;
export const issueStates = [
  'Pendiente',
  'Asignada',
  'En revisión',
  'Resuelta',
  'Cerrada',
] as const;
export type Role = (typeof roles)[number];
export type Operational = (typeof operations)[number];
export type Occupancy = (typeof occupancies)[number];
export type IssueState = (typeof issueStates)[number];
export type Source = 'SQLite' | 'NoSQL';
export type CampusCoordinate = { latitude: number; longitude: number };
export type ChargingPort = {
  id: string;
  pointId: string;
  label: string;
  zone: string;
  type: string;
  status: Operational;
  occupancy: Occupancy;
  updatedAt: string;
  occupancyAt?: string;
  statusSince?: string;
};
export type Aula = {
  id: string;
  building: string;
  floor: string;
  location: string;
  description?: string;
  updatedAt: string;
  createdAt: string;
  ports: ChargingPort[];
  coordinates?: CampusCoordinate;
};
export type Change = {
  at: string;
  role: Role;
  state: IssueState;
  note: string;
};
export type Issue = {
  id: string;
  pointId: string;
  portId: string;
  problem: (typeof problems)[number];
  description: string;
  priority: (typeof priorities)[number];
  state: IssueState;
  createdAt: string;
  updatedAt: string;
  reporter: string;
  assignee?: string;
  resolution?: string;
  changes: Change[];
};
export type Entry = { id: string; at: string; role: Role; note: string };
export type Inventory = {
  revision: number;
  points: Aula[];
  issues: Issue[];
  history: Entry[];
};
export const blank = (): Inventory => ({
  revision: 0,
  points: [],
  issues: [],
  history: [],
});
export const technician = 'Técnico de guardia';
export const student = 'Estudiante local';
export const active = (issue: Issue) =>
  issue.state !== 'Cerrada' && issue.state !== 'Resuelta';
export const pointName = (point: Aula) =>
  [point.building, point.floor, point.location].join(' · ');
export const dateLabel = (iso: string) =>
  new Date(iso).toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
export function portCode(building: string, index: number) {
  const words = building.trim().split(/\s+/);
  const prefix = words[words.length - 1]?.slice(0, 8).toUpperCase() || 'P';
  return prefix + '-' + String(index).padStart(2, '0');
}
export function createPorts(
  pointId: string,
  building: string,
  amount: number,
  type: string,
  at: string,
  id: () => string,
  disabledAmount = 0,
): ChargingPort[] {
  if (
    !Number.isInteger(amount) ||
    amount < 1 ||
    amount > 250 ||
    !Number.isInteger(disabledAmount) ||
    disabledAmount < 0 ||
    disabledAmount > amount
  )
    throw Error('Revisa el total de conectores y la cantidad deshabilitada.');
  return Array.from({ length: amount }, (_, i) => ({
    id: id(),
    pointId,
    label: portCode(building, i + 1),
    zone: 'Zona principal',
    type,
    status: i >= amount - disabledAmount ? 'Deshabilitado' : 'Operativo',
    occupancy: 'Desconocido',
    statusSince: at,
    updatedAt: at,
  }));
}
export function counts(point: Aula) {
  const working = point.ports.filter(p => p.status === 'Operativo');
  return {
    total: point.ports.length,
    working: working.length,
    free: working.filter(p => p.occupancy === 'Libre').length,
    unknown: working.filter(p => p.occupancy === 'Desconocido').length,
  };
}
export function availability(point: Aula) {
  const n = counts(point);
  if (!n.working) return 'Sin conectores operativos';
  if (n.free)
    return n.free + (n.free === 1 ? ' libre reportado' : ' libres reportados');
  return n.unknown ? 'Disponibilidad desconocida' : 'En uso según reportes';
}
export function metrics(data: Inventory) {
  const ports = data.points.flatMap(p => p.ports);
  const working = ports.filter(p => p.status === 'Operativo').length;
  return {
    points: data.points.length,
    ports: ports.length,
    working,
    offline: ports.length - working,
    open: data.issues.filter(i => i.state !== 'Cerrada').length,
    pending: data.issues.filter(active).length,
  };
}
export const byPriority = (a: Issue, b: Issue) =>
  priorities.indexOf(a.priority) - priorities.indexOf(b.priority) ||
  a.createdAt.localeCompare(b.createdAt);
export function resolveAsset(points: Aula[], raw: string) {
  const input = raw.trim();
  const match = /^voltu:v1:(point|port):([\w-]+)$/.exec(input);
  const id = match?.[2] ?? input;
  for (const point of points) {
    if (match?.[1] !== 'port' && point.id === id)
      return { point, port: undefined };
    const port = point.ports.find(p => p.id === id);
    if (match?.[1] !== 'point' && port) return { point, port };
  }
  return undefined;
}
export function updatePorts(
  data: Inventory,
  ids: readonly string[],
  change: Operational | 'Eliminar',
  at: string,
): Inventory {
  const selected = new Set(ids);
  if (
    !selected.size ||
    data.points.flatMap(p => p.ports).filter(p => selected.has(p.id)).length !==
      selected.size
  )
    throw Error('La selección cambió. Selecciona los conectores de nuevo.');
  return {
    ...data,
    points: data.points.map(p =>
      !p.ports.some(c => selected.has(c.id))
        ? p
        : {
            ...p,
            updatedAt: at,
            ports:
              change === 'Eliminar'
                ? p.ports.filter(c => !selected.has(c.id))
                : p.ports.map(c =>
                    selected.has(c.id)
                      ? {
                          ...c,
                          status: change,
                          statusSince: c.status === change ? c.statusSince : at,
                          updatedAt: at,
                        }
                      : c,
                  ),
          },
    ),
    issues:
      change === 'Eliminar'
        ? data.issues.filter(i => !selected.has(i.portId))
        : data.issues,
  };
}
export function removePoint(data: Inventory, id: string): Inventory {
  return {
    ...data,
    points: data.points.filter(p => p.id !== id),
    issues: data.issues.filter(i => i.pointId !== id),
  };
}
export function transition(
  data: Inventory,
  id: string,
  state: IssueState,
  role: Role,
  note: string,
  at: string,
): Inventory {
  const issue = data.issues.find(i => i.id === id);
  if (!issue) throw Error('La incidencia ya no existe.');
  const permitted =
    (role === 'Administrador' &&
      issue.state === 'Pendiente' &&
      state === 'Asignada') ||
    (role === 'Técnico' &&
      issue.assignee === technician &&
      ((issue.state === 'Asignada' && state === 'En revisión') ||
        (issue.state === 'En revisión' &&
          state === 'Resuelta' &&
          !!note.trim()) ||
        (issue.state === 'Resuelta' && state === 'Cerrada') ||
        (issue.state === state && state !== 'Cerrada' && !!note.trim())));
  if (!permitted) throw Error('No se puede registrar este cambio de estado.');
  const item: Issue = {
    ...issue,
    state,
    updatedAt: at,
    assignee: technician,
    changes: [...issue.changes, { at, role, state, note: note.trim() }],
  };
  if (state === 'Resuelta' && issue.state !== state)
    item.resolution = note.trim();
  const next = {
    ...data,
    issues: data.issues.map(i => (i.id === id ? item : i)),
  };
  if (
    state === 'Cerrada' &&
    !next.issues.some(
      i => i.id !== id && i.portId === issue.portId && i.state !== 'Cerrada',
    )
  )
    return updatePorts(next, [issue.portId], 'Operativo', at);
  return next;
}
