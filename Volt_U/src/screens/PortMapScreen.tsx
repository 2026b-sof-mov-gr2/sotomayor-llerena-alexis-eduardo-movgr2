import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  Check,
  CheckSquare,
  EllipsisVertical,
  Plus,
  Square,
  Plug,
} from 'lucide-react-native';
import {
  Button,
  Choices,
  color,
  confirm,
  Empty,
  Field,
  Heading,
  IconButton,
  Page,
  s,
} from '../components/ui';
import {
  Aula,
  ChargingPort,
  Operational,
  operations,
  pointName,
  updatePorts,
} from '../data/aulas';
import { useSession } from '../data/session';
import { Screen } from '../navigation/routes';

type Action = Operational | 'Eliminar';
const verbs: Record<Action, string> = {
  Operativo: 'Habilitar',
  Averiado: 'Marcar averiado',
  'En mantenimiento': 'Marcar en mantenimiento',
  Deshabilitado: 'Deshabilitar',
  Eliminar: 'Eliminar',
};
function statusColor(status: Operational) {
  return status === 'Operativo'
    ? color.green
    : status === 'Averiado'
      ? color.red
      : color.amber;
}
export default function PortMapScreen({ route, navigation }: Screen<'Ports'>) {
  const { data, commit } = useSession(),
    scope = data.points.filter(
      p => !route.params.id || p.id === route.params.id,
    );
  const [selected, setSelected] = useState<string[]>([]),
    [q, setQ] = useState(''),
    [status, setStatus] = useState('Todos'),
    [place, setPlace] = useState(''),
    [mode, setMode] = useState('Lista'),
    [actions, setActions] = useState<string[]>([]),
    [filters, setFilters] = useState(false);
  const groups = scope
    .filter(p =>
      pointName(p).toLowerCase().includes(place.toLowerCase().trim()),
    )
    .map(p => ({
      point: p,
      ports: p.ports.filter(
        c =>
          c.label.toLowerCase().includes(q.toLowerCase().trim()) &&
          (status === 'Todos' || c.status === status),
      ),
    }))
    .filter(g => g.ports.length);
  const visible = groups.flatMap(g => g.ports.map(c => c.id)),
    all = !!visible.length && visible.every(id => selected.includes(id));
  function toggle(id: string) {
    setSelected(old =>
      old.includes(id) ? old.filter(x => x !== id) : [...old, id],
    );
    setActions([]);
  }
  function apply(action: Action, ids: string[]) {
    const count = ids.length,
      related = data.issues.filter(i => ids.includes(i.portId)).length;
    async function run() {
      if (
        await commit(
          verbs[action] +
            ' · ' +
            count +
            ' conectores (' +
            data.points
              .flatMap(p =>
                p.ports
                  .filter(c => ids.includes(c.id))
                  .map(c => p.building + ' / ' + c.label),
              )
              .join(', ') +
            ')',
          (state, at) => updatePorts(state, ids, action, at),
        )
      ) {
        setSelected([]);
        setActions([]);
      }
    }
    if (action === 'Eliminar' || count > 1 || action === 'Deshabilitado')
      confirm(
        verbs[action] + ' ' + count + ' conector' + (count === 1 ? '' : 'es'),
        action === 'Eliminar'
          ? 'También se eliminarán ' +
              related +
              ' incidencias relacionadas y su actividad.'
          : 'Se actualizará el estado operativo de la selección.',
        verbs[action],
        run,
      );
    else void run();
  }
  function filterChange(change: () => void) {
    change();
    setSelected([]);
    setActions([]);
  }
  function renderPort(c: ChargingPort, p: Aula, plan: boolean) {
    const checked = selected.includes(c.id),
      Box = checked ? CheckSquare : Square;
    return (
      <View
        key={c.id}
        style={[
          s.row,
          {
            borderRadius: 8,
            backgroundColor: checked ? color.pale : color.paper,
            borderWidth: 1,
            borderColor: color.border,
            paddingHorizontal: 8,
          },
          plan && { width: '47%' },
        ]}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={c.label + ', ' + c.status}
          onPress={() => toggle(c.id)}
          style={[s.row, s.grow, { minHeight: 56 }]}
        >
          {plan ? (
            <Plug size={17} color={statusColor(c.status)} />
          ) : (
            <Box size={19} color={color.brand} />
          )}
          <View style={s.grow}>
            <Text style={s.label}>
              {c.label}
              {plan && checked ? ' ✓' : ''}
            </Text>
            <Text style={{ color: statusColor(c.status), fontSize: 13 }}>
              {c.status}
            </Text>
          </View>
        </Pressable>
        {!plan && (
          <IconButton
            icon={EllipsisVertical}
            label={'Acciones de ' + c.label}
            onPress={() => {
              Alert.alert(c.label, p.location, [
                { text: 'Cambiar estado', onPress: () => setActions([c.id]) },
                {
                  text: 'Ver QR',
                  onPress: () => {
                    setActions([]);
                    navigation.navigate('Label', { id: p.id, portId: c.id });
                  },
                },
                { text: 'Cancelar', onPress: () => setActions([]) },
              ]);
            }}
          />
        )}
      </View>
    );
  }
  const targets = actions.length ? actions : selected;
  return (
    <Page
      footer={
        targets.length ? (
          <>
            <View style={s.between}>
              <Text style={s.label}>{targets.length} seleccionados</Text>
              <Button
                text="Limpiar"
                onPress={() => {
                  setActions([]);
                  setSelected([]);
                }}
              />
            </View>
            {actions.length ? (
              <View style={s.wrap}>
                {([...operations, 'Eliminar'] as const).map(a => (
                  <Button
                    key={a}
                    text={verbs[a]}
                    kind={a === 'Eliminar' ? 'danger' : 'normal'}
                    onPress={() => apply(a, targets)}
                  />
                ))}
              </View>
            ) : (
              <View style={s.wrap}>
                <Button
                  text="Deshabilitar"
                  onPress={() => apply('Deshabilitado', selected)}
                />
                <Button
                  text="Más acciones"
                  kind="primary"
                  onPress={() => setActions(selected)}
                />
              </View>
            )}
          </>
        ) : undefined
      }
    >
      <Heading
        title="Conectores"
        sub={
          route.params.id && scope[0]
            ? pointName(scope[0])
            : 'Inventario de todos los puntos'
        }
      />
      <View style={s.wrap}>
        <Choices items={['Lista', 'Plano']} value={mode} onChange={setMode} />
        {route.params.id && (
          <Button
            icon={Plus}
            text="Añadir"
            onPress={() =>
              navigation.navigate('PortForm', { id: route.params.id! })
            }
          />
        )}
      </View>
      <Field
        label="Buscar por código"
        value={q}
        onChangeText={v => filterChange(() => setQ(v))}
        placeholder="Ej. A-03"
      />
      <Button
        text={filters ? 'Ocultar filtros' : 'Filtrar por ubicación y estado'}
        onPress={() => setFilters(!filters)}
      />
      {filters && (
        <>
          {!route.params.id && (
            <Field
              label="Edificio, piso o ubicación"
              value={place}
              onChangeText={v => filterChange(() => setPlace(v))}
            />
          )}
          <Choices
            items={['Todos', ...operations]}
            value={status}
            onChange={v => filterChange(() => setStatus(v))}
          />
        </>
      )}
      <Button
        icon={all ? Check : Square}
        text={'Seleccionar todos · ' + visible.length}
        disabled={!visible.length}
        onPress={() => {
          setSelected(all ? [] : visible);
          setActions([]);
        }}
      />
      {groups.map(({ point, ports }) => (
        <View key={point.id} style={{ gap: 4 }}>
          {!route.params.id && <Text style={s.label}>{pointName(point)}</Text>}
          {mode === 'Plano' ? (
            <View style={s.card}>
              <Text style={s.small}>Ventanas · Plano esquemático</Text>
              <View style={s.wrap}>
                {point.ports.map(c =>
                  ports.includes(c) ? (
                    renderPort(c, point, true)
                  ) : (
                    <View key={c.id} style={{ width: '47%', minHeight: 56 }} />
                  ),
                )}
              </View>
              <Text style={s.small}>Entrada</Text>
            </View>
          ) : (
            ports.map(c => renderPort(c, point, false))
          )}
        </View>
      ))}
      {!visible.length && <Empty title="Sin conectores en esta selección" />}
    </Page>
  );
}
