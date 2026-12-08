import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import {
  Button,
  Choices,
  color,
  Empty,
  Field,
  Heading,
  Page,
  s,
} from '../components/ui';
import {
  byPriority,
  dateLabel,
  Issue,
  IssueState,
  pointName,
  priorities,
  problems,
  student,
  technician,
  transition,
} from '../data/aulas';
import { useSession } from '../data/session';
import { Screen, useNav } from '../navigation/routes';
import { directions } from './PointScreen';

export function IssueRow({ issue }: { issue: Issue }) {
  const { data } = useSession(),
    nav = useNav(),
    p = data.points.find(a => a.id === issue.pointId),
    c = p?.ports.find(port => port.id === issue.portId);
  const tint =
    issue.priority === 'Alta'
      ? color.red
      : issue.priority === 'Media'
        ? color.amber
        : color.muted;
  return (
    <Pressable
      accessibilityRole="button"
      style={s.card}
      onPress={() => nav.navigate('Issue', { id: issue.id })}
    >
      <View style={s.between}>
        <Text style={[s.label, s.grow]}>
          {p?.building} · {c?.label}
        </Text>
        <Text style={{ color: tint, fontWeight: '600' }}>{issue.priority}</Text>
      </View>
      <Text style={s.body}>{issue.problem}</Text>
      <Text style={s.small}>
        {issue.state} · {dateLabel(issue.createdAt)}
      </Text>
    </Pressable>
  );
}
export function IssuesList({ history = false }: { history?: boolean }) {
  const { data, role } = useSession(),
    [filter, setFilter] = useState('Todas');
  const items = data.issues
    .filter(i =>
      role === 'Estudiante'
        ? i.reporter === student
        : role === 'Técnico'
          ? i.assignee === technician &&
            (history ? i.state === 'Cerrada' : i.state !== 'Cerrada')
          : true,
    )
    .filter(i => filter === 'Todas' || i.state === filter)
    .sort(byPriority);
  return (
    <Page>
      <Heading
        title={
          role === 'Estudiante'
            ? 'Mis reportes'
            : role === 'Administrador'
              ? 'Incidencias'
              : history
                ? 'Historial'
                : 'Tareas asignadas'
        }
        sub={role === 'Técnico' ? technician : undefined}
      />
      {role === 'Administrador' && (
        <Choices
          value={filter}
          items={[
            'Todas',
            'Pendiente',
            'Asignada',
            'En revisión',
            'Resuelta',
            'Cerrada',
          ]}
          onChange={setFilter}
        />
      )}
      {items.map(i => (
        <IssueRow key={i.id} issue={i} />
      ))}
      {!items.length && (
        <Empty
          title={
            history
              ? 'Sin reparaciones cerradas'
              : 'Sin incidencias para mostrar'
          }
          detail={
            role === 'Estudiante'
              ? 'Abre un punto de carga para reportar una avería.'
              : role === 'Técnico'
                ? 'Las tareas que te asigne administración aparecerán aquí.'
                : undefined
          }
        />
      )}
    </Page>
  );
}
export function ReportScreen({ route, navigation }: Screen<'Report'>) {
  const { data, commit } = useSession(),
    p = data.points.find(a => a.id === route.params.id)!;
  const [port, setPort] = useState(
      p.ports.find(c => c.id === route.params.portId)?.label ??
        p.ports[0]?.label ??
        '',
    ),
    [problem, setProblem] = useState<Issue['problem']>(problems[0]),
    [priority, setPriority] = useState<Issue['priority']>('Media'),
    [desc, setDesc] = useState('');
  async function send() {
    const c = p.ports.find(item => item.label === port);
    if (!c || !desc.trim())
      return Alert.alert(
        'Completa el reporte',
        'Selecciona el conector y describe lo que observaste.',
      );
    const id = randomUUID();
    if (
      await commit(
        'Reportó ' + problem + ' · ' + p.building + ' / ' + c.label,
        (state, at) => {
          const issue: Issue = {
            id,
            pointId: p.id,
            portId: c.id,
            priority,
            problem,
            description: desc.trim(),
            state: 'Pendiente',
            createdAt: at,
            updatedAt: at,
            reporter: student,
            changes: [
              {
                state: 'Pendiente',
                role: 'Estudiante',
                note: 'Reporte recibido',
                at,
              },
            ],
          };
          return { ...state, issues: [issue, ...state.issues] };
        },
      )
    )
      navigation.replace('Issue', { id });
  }
  return (
    <Page
      footer={<Button kind="primary" text="Enviar reporte" onPress={send} />}
    >
      <Heading title="Reportar avería" sub={pointName(p)} />
      <Text style={s.label}>Conector afectado</Text>
      <Choices
        items={p.ports.map(c => c.label)}
        value={port}
        onChange={setPort}
      />
      <Text style={s.label}>Tipo de problema</Text>
      <Choices items={problems} value={problem} onChange={setProblem} />
      <Field
        label="Descripción"
        multiline
        value={desc}
        onChangeText={setDesc}
        placeholder="¿Qué ocurrió al usar el conector?"
      />
      <Text style={s.label}>Prioridad</Text>
      <Choices items={priorities} value={priority} onChange={setPriority} />
    </Page>
  );
}
export function IssueDetail({ route, navigation }: Screen<'Issue'>) {
  const { data, role, commit } = useSession(),
    issue = data.issues.find(i => i.id === route.params.id);
  const [note, setNote] = useState('');
  if (!issue)
    return (
      <Page>
        <Heading title="Incidencia eliminada" />
      </Page>
    );
  const i = issue,
    p = data.points.find(a => a.id === i.pointId)!,
    c = p.ports.find(port => port.id === i.portId)!;
  const assigned =
    role === 'Técnico' && i.assignee === technician && i.state !== 'Cerrada';
  async function change(state: IssueState, message: string) {
    if (
      await commit(state + ' · ' + c.label + ' · ' + message, (dataNow, at) =>
        transition(dataNow, i.id, state, role, message, at),
      )
    )
      setNote('');
  }
  return (
    <Page>
      <Heading
        title={'Reporte #' + i.id.slice(0, 6).toUpperCase()}
        sub={'Prioridad ' + i.priority.toLowerCase() + ' · ' + i.state}
      />
      <View style={s.card}>
        <Text style={s.label}>{i.problem}</Text>
        <Text style={s.muted}>
          {pointName(p)} · {c.label} · {c.zone}
        </Text>
        <Text style={s.body}>{i.description}</Text>
        <Text style={s.small}>Recibido el {dateLabel(i.createdAt)}</Text>
        {i.assignee && <Text style={s.muted}>Responsable · {i.assignee}</Text>}
        {p.coordinates && (
          <View style={s.wrap}>
            <Button
              text="Ver en el mapa"
              onPress={() => navigation.navigate('Map', { id: p.id })}
            />
            <Button
              text="Cómo llegar"
              onPress={() => directions(p.coordinates!)}
            />
          </View>
        )}
      </View>
      <Text style={s.h}>Actividad</Text>
      {i.changes.map((ch, index) => (
        <View key={index} style={s.row}>
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor:
                index === i.changes.length - 1 ? color.brand : color.green,
            }}
          />
          <View style={s.grow}>
            <Text style={s.label}>{ch.state}</Text>
            <Text style={s.body}>{ch.note}</Text>
            <Text style={s.small}>
              {dateLabel(ch.at)} · {ch.role}
            </Text>
          </View>
        </View>
      ))}
      {role === 'Administrador' && i.state === 'Pendiente' && (
        <Button
          kind="primary"
          text={'Asignar a ' + technician.toLowerCase()}
          onPress={() =>
            change('Asignada', 'Asignada a ' + technician.toLowerCase())
          }
        />
      )}
      {assigned && (
        <>
          <Field
            label="Observaciones de mantenimiento"
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Describe la revisión o reparación"
          />
          <Button
            text="Guardar observación"
            disabled={!note.trim()}
            onPress={() => change(i.state, note)}
          />
          {i.state === 'Asignada' && (
            <Button
              kind="primary"
              text="Iniciar revisión"
              onPress={() => change('En revisión', note || 'Revisión iniciada')}
            />
          )}
          {i.state === 'En revisión' && (
            <Button
              kind="primary"
              text="Registrar resolución"
              disabled={!note.trim()}
              onPress={() => change('Resuelta', note)}
            />
          )}
          {i.state === 'Resuelta' && (
            <Button
              kind="primary"
              text="Verificar funcionamiento y cerrar"
              onPress={() =>
                change('Cerrada', 'Funcionamiento verificado. ' + note)
              }
            />
          )}
        </>
      )}
    </Page>
  );
}
