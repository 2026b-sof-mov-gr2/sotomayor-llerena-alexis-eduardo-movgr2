import { student, technician, type Role } from './aulas';

type DemoProfile = {
  name: string;
  description: string;
  fields: readonly { label: string; value: string }[];
};
export const demoProfiles: Record<Role, DemoProfile> = {
  Estudiante: {
    name: 'Ana Torres',
    description: 'Comunidad estudiantil',
    fields: [
      {
        label: 'Correo institucional de ejemplo',
        value: 'ana.torres@example.com',
      },
      { label: 'Institución', value: 'Escuela Politécnica Nacional' },
      { label: 'Carrera', value: 'Ingeniería de Software' },
      { label: 'Semestre', value: 'Sexto semestre' },
      { label: 'Campus', value: 'Campus principal' },
      { label: 'Identidad del taller', value: student },
    ],
  },
  Administrador: {
    name: 'Daniel Rivas',
    description: 'Administración de infraestructura',
    fields: [
      {
        label: 'Correo institucional de ejemplo',
        value: 'daniel.rivas@example.com',
      },
      { label: 'Institución', value: 'Escuela Politécnica Nacional' },
      { label: 'Cargo', value: 'Administrador de infraestructura' },
      { label: 'Unidad', value: 'Servicios generales' },
      { label: 'Campus a cargo', value: 'Campus principal' },
      { label: 'Responsabilidad', value: 'Puntos de carga y mantenimiento' },
    ],
  },
  Técnico: {
    name: 'Martín Vega',
    description: 'Mantenimiento eléctrico',
    fields: [
      {
        label: 'Correo institucional de ejemplo',
        value: 'martin.vega@example.com',
      },
      { label: 'Institución', value: 'Escuela Politécnica Nacional' },
      { label: 'Especialidad', value: 'Instalaciones eléctricas' },
      { label: 'Turno de ejemplo', value: 'Lunes a viernes · 08:00–17:00' },
      { label: 'Zona de atención', value: 'Campus principal' },
      { label: 'Asignación del taller', value: technician },
    ],
  },
};
