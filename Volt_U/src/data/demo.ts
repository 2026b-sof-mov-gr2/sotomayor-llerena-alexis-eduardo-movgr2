import {
  createPorts,
  student,
  type Aula,
  type Inventory,
  type Issue,
} from './aulas.ts';

export function addDemo(
  data: Inventory,
  at: string,
  id: () => string,
): Inventory {
  if (data.points.length || data.issues.length)
    throw Error('Los ejemplos requieren un inventario vacío.');
  const buildings = [
    {
      building: 'Edificio A',
      floor: 'Piso 1',
      location: 'Sala de estudio',
      coordinates: { latitude: -0.21095, longitude: -78.48945 },
      count: 6,
    },
    {
      building: 'Edificio B',
      floor: 'Planta baja',
      location: 'Biblioteca',
      coordinates: { latitude: -0.21056, longitude: -78.48893 },
      count: 3,
    },
    {
      building: 'Edificio C',
      floor: 'Piso 2',
      location: 'Área de computación',
      coordinates: { latitude: -0.21126, longitude: -78.489 },
      count: 4,
    },
  ];
  const points: Aula[] = buildings.map(({ count, ...fields }) => {
    const pointId = id();
    return {
      ...fields,
      id: pointId,
      createdAt: at,
      updatedAt: at,
      ports: createPorts(
        pointId,
        fields.building,
        count,
        'Tomacorriente',
        at,
        id,
      ),
    };
  });
  points[0].ports[0].occupancy = 'Libre';
  points[0].ports[0].occupancyAt = at;
  points[1].ports[2].status = 'Averiado';
  const issue: Issue = {
    id: id(),
    pointId: points[1].id,
    portId: points[1].ports[2].id,
    problem: 'Sin suministro eléctrico',
    description:
      'El enchufe junto a la mesa de lectura no carga el dispositivo.',
    priority: 'Alta',
    state: 'Pendiente',
    createdAt: at,
    updatedAt: at,
    reporter: student,
    changes: [
      {
        role: 'Estudiante',
        state: 'Pendiente',
        note: 'Reporte de demostración',
        at,
      },
    ],
  };
  return { ...data, points, issues: [issue] };
}
