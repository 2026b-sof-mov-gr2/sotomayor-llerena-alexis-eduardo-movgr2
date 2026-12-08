import React from 'react';
import { Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { FlaskConical, KeyRound, History } from 'lucide-react-native';
import {
  Button,
  Choices,
  Empty,
  Heading,
  Page,
  Row,
  s,
} from '../components/ui';
import { dateLabel, roles, student, technician } from '../data/aulas';
import { addDemo } from '../data/demo';
import { useSession } from '../data/session';
import { useNav } from '../navigation/routes';
import { demoProfiles } from '../data/profiles';
import ProfileFields from '../components/ProfileFields';
export default function ProfileScreen() {
  const { data, role, source, changeRole, commit } = useSession(),
    nav = useNav(),
    admin = role === 'Administrador';
  const profile = demoProfiles[role];
  const reports = data.issues.filter(issue => issue.reporter === student);
  const tasks = data.issues.filter(issue => issue.assignee === technician);
  const activity =
    role === 'Estudiante'
      ? [
          { label: 'Reportes enviados', value: String(reports.length) },
          {
            label: 'Reportes sin cerrar',
            value: String(
              reports.filter(issue => issue.state !== 'Cerrada').length,
            ),
          },
        ]
      : role === 'Administrador'
        ? [
            { label: 'Puntos registrados', value: String(data.points.length) },
            {
              label: 'Incidencias sin cerrar',
              value: String(
                data.issues.filter(issue => issue.state !== 'Cerrada').length,
              ),
            },
          ]
        : [
            {
              label: 'Tareas por atender',
              value: String(
                tasks.filter(
                  issue =>
                    issue.state !== 'Cerrada' && issue.state !== 'Resuelta',
                ).length,
              ),
            },
            {
              label: 'Por verificar',
              value: String(
                tasks.filter(issue => issue.state === 'Resuelta').length,
              ),
            },
            {
              label: 'Tareas cerradas',
              value: String(
                tasks.filter(issue => issue.state === 'Cerrada').length,
              ),
            },
          ];
  return (
    <Page
      header={
        <View style={s.between}>
          <Heading title={admin ? 'Ajustes' : 'Perfil'} />
        </View>
      }
    >
      <Text style={s.label}>Cambiar perfil de demostración</Text>
      <Choices items={roles} value={role} onChange={changeRole} />
      <View style={s.card}>
        <Text accessibilityRole="header" style={s.h}>
          {profile.name}
        </Text>
        <Text style={s.label}>{role}</Text>
        <Text style={s.muted}>{profile.description}</Text>
        <Text style={s.small}>
          Perfil de demostración · Datos personales ficticios
        </Text>
      </View>
      <Text style={s.h}>
        {role === 'Estudiante'
          ? 'Información académica'
          : role === 'Administrador'
            ? 'Información institucional'
            : 'Información de mantenimiento'}
      </Text>
      <ProfileFields fields={profile.fields} />
      <Text style={s.h}>Actividad en {source}</Text>
      <ProfileFields fields={activity} />
      {admin && (
        <>
          <Row
            icon={History}
            title="Historial de operaciones"
            onPress={() => nav.navigate('Audit')}
          />
          <Text style={s.h}>Laboratorio técnico</Text>
          <Row
            icon={FlaskConical}
            title="Comunicación REST"
            sub="GET y PUT a JSONPlaceholder"
            onPress={() => nav.navigate('Rest')}
          />
          <Row
            icon={KeyRound}
            title="Gestión de secretos"
            sub="Guardar y recuperar por llave"
            onPress={() => nav.navigate('Secrets')}
          />
          <Text style={s.h}>Datos de demostración</Text>
          <Text style={s.muted}>
            Carga tres puntos de ejemplo y una avería en un inventario vacío.
            Las coordenadas y los reportes del ejemplo son ilustrativos.
          </Text>
          <Button
            text={'Cargar ejemplos en ' + source}
            disabled={!!data.points.length || !!data.issues.length}
            onPress={() =>
              commit('Cargó datos de demostración', (d, at) =>
                addDemo(d, at, randomUUID),
              )
            }
          />
        </>
      )}
    </Page>
  );
}
export function AuditScreen() {
  const { data } = useSession();
  return (
    <Page>
      <Heading title="Historial de operaciones" />
      {[...data.history]
        .sort((a, b) => b.at.localeCompare(a.at))
        .map(e => (
          <View key={e.id} style={s.card}>
            <Text style={s.body}>{e.note}</Text>
            <Text style={s.small}>
              {dateLabel(e.at)} · {e.role}
            </Text>
          </View>
        ))}
      {!data.history.length && (
        <Empty title="Aún no hay operaciones registradas" />
      )}
    </Page>
  );
}
