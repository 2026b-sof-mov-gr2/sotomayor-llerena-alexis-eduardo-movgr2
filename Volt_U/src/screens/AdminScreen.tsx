import React from 'react';
import { Text, View } from 'react-native';
import { Plus, ListChecks } from 'lucide-react-native';
import { Button, color, Empty, Heading, Page, Row, s } from '../components/ui';
import { active, byPriority, dateLabel, metrics } from '../data/aulas';
import { useSession } from '../data/session';
import { useNav } from '../navigation/routes';
import { IssueRow } from './Issues';
import FloorSummary from '../components/FloorSummary';
export default function AdminScreen({ onPoints }: { onPoints: () => void }) {
  const { data, source } = useSession(),
    nav = useNav(),
    m = metrics(data);
  const rows = [
    ['Puntos de carga', m.points, color.ink],
    ['Conectores', m.ports, color.ink],
    ['Operativos', m.working, color.green],
    ['Fuera de servicio', m.offline, color.amber],
    ['Incidencias abiertas', m.open, color.red],
    ['Por reparar', m.pending, color.amber],
  ] as const;
  const urgent = data.issues.filter(active).sort(byPriority).slice(0, 5);
  const frequency = new Map<string, number>();
  for (const issue of data.issues)
    frequency.set(issue.portId, (frequency.get(issue.portId) ?? 0) + 1);
  const attention = data.points
    .flatMap(point =>
      point.ports.map(port => ({
        point,
        port,
        reports: frequency.get(port.id) ?? 0,
      })),
    )
    .filter(
      ({ port, reports }) =>
        port.status === 'Averiado' ||
        port.status === 'En mantenimiento' ||
        reports > 1,
    )
    .sort(
      (a, b) =>
        b.reports - a.reports ||
        (a.port.statusSince ?? '').localeCompare(b.port.statusSince ?? ''),
    )
    .slice(0, 5);
  return (
    <Page>
      <Heading title="Infraestructura" sub={'Resumen operativo · ' + source} />
      <View style={s.wrap}>
        <Button
          kind="primary"
          icon={Plus}
          text="Cargar información"
          onPress={() => nav.navigate('Edit', {})}
        />
        <Button text="Actualizar información" onPress={onPoints} />
        <Button
          icon={ListChecks}
          text="Gestionar conectores"
          onPress={() => nav.navigate('Ports', {})}
        />
      </View>
      <View style={s.wrap}>
        {rows.map(([label, value, ink]) => (
          <View key={label} style={[s.card, { flexGrow: 1, flexBasis: '45%' }]}>
            <Text style={{ fontSize: 30, fontWeight: '700', color: ink }}>
              {value}
            </Text>
            <Text style={s.muted}>{label}</Text>
          </View>
        ))}
      </View>
      <FloorSummary points={data.points} />
      <Text style={s.h}>Requieren atención</Text>
      {urgent.map(i => (
        <IssueRow key={i.id} issue={i} />
      ))}
      {!urgent.length && <Empty title="Sin incidencias pendientes" />}
      {!!attention.length && (
        <>
          <Text style={s.h}>Seguimiento de conectores</Text>
          {attention.map(({ point, port, reports }) => (
            <Row
              key={port.id}
              title={point.building + ' · ' + port.label}
              sub={
                port.status +
                (port.statusSince
                  ? ' desde ' + dateLabel(port.statusSince)
                  : '') +
                ' · ' +
                reports +
                ' ' +
                (reports === 1 ? 'reporte' : 'reportes')
              }
              onPress={() =>
                nav.navigate('Point', { id: point.id, portId: port.id })
              }
            />
          ))}
        </>
      )}
    </Page>
  );
}
