import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { MapPin, Plus } from 'lucide-react-native';
import {
  Button,
  Choices,
  color,
  Empty,
  Field,
  Heading,
  Page,
  Row,
  s,
} from '../components/ui';
import DeviceLocationButton from '../components/DeviceLocationButton';
import {
  availability,
  counts,
  pointName,
  technician,
  type CampusCoordinate,
} from '../data/aulas';
import {
  boundsForPoints,
  coordinateRegion,
  validCoordinate,
} from '../data/coordinates';
import { sourceLabel } from '../data/repository';
import { useSession } from '../data/session';
import { useNav, type Screen } from '../navigation/routes';
import { nativeMapAvailable } from '../services/maps';
import { directions } from './PointScreen';
import { IssueRow } from './Issues';
import ConnectorSummary from '../components/ConnectorSummary';
import { connectorTotals } from '../data/infrastructure';

export default function CampusMapScreen({
  home,
  initialPointId,
}: {
  home: () => void;
  initialPointId?: string;
}) {
  const { data, role, source } = useSession(),
    nav = useNav(),
    map = useRef<MapView | null>(null);
  const [id, setId] = useState(initialPointId ?? ''),
    [query, setQuery] = useState(''),
    [scope, setScope] = useState(initialPointId ? 'Todos' : 'Mis tareas');
  const [draft, setDraft] = useState<CampusCoordinate>(),
    [current, setCurrent] = useState<CampusCoordinate>(),
    [ready, setReady] = useState(false);
  const admin = role === 'Administrador',
    tech = role === 'Técnico';
  const assigned = useMemo(
    () =>
      data.issues.filter(
        issue => issue.assignee === technician && issue.state !== 'Cerrada',
      ),
    [data.issues],
  );
  const points = useMemo(
    () =>
      data.points.filter(
        point =>
          pointName(point).toLowerCase().includes(query.trim().toLowerCase()) &&
          (!tech ||
            scope === 'Todos' ||
            assigned.some(issue => issue.pointId === point.id)),
      ),
    [data.points, query, tech, scope, assigned],
  );
  const located = useMemo(
    () => points.filter(point => validCoordinate(point.coordinates)),
    [points],
  );
  const active = located.find(point => point.id === id) ?? located[0],
    bounds = boundsForPoints(located);
  useEffect(() => {
    if (ready) {
      const focused = located.find(point => point.id === initialPointId);
      map.current?.animateToRegion(
        focused?.coordinates
          ? coordinateRegion(focused.coordinates)
          : boundsForPoints(located),
        250,
      );
    }
  }, [located, ready, initialPointId]);
  useEffect(() => {
    if (ready && current)
      map.current?.animateToRegion(coordinateRegion(current), 250);
  }, [current, ready]);
  function select(pointId: string) {
    setId(pointId);
    setDraft(undefined);
    const point = located.find(item => item.id === pointId);
    if (point?.coordinates)
      map.current?.animateToRegion(coordinateRegion(point.coordinates), 250);
  }
  function projected(coordinate: CampusCoordinate) {
    return {
      left:
        Math.max(
          8,
          Math.min(
            92,
            50 +
              ((coordinate.longitude - bounds.longitude) /
                bounds.longitudeDelta) *
                85,
          ),
        ) + '%',
      top:
        Math.max(
          15,
          Math.min(
            85,
            50 -
              ((coordinate.latitude - bounds.latitude) / bounds.latitudeDelta) *
                85,
          ),
        ) + '%',
    } as { left: `${number}%`; top: `${number}%` };
  }
  return (
    <Page>
      <Heading
        title={tech ? 'Mapa de mantenimiento' : 'Mapa del campus'}
        sub={located.length + ' puntos ubicados · ' + sourceLabel(source)}
      />
      <Field
        label="Buscar edificio, piso o ubicación"
        value={query}
        onChangeText={setQuery}
        placeholder="Ej. Biblioteca"
      />
      {tech && (
        <Choices
          items={['Mis tareas', 'Todos']}
          value={scope}
          onChange={setScope}
        />
      )}
      <DeviceLocationButton
        text="Ubicarme en el mapa"
        onLocate={coordinate => {
          setCurrent(coordinate);
          if (admin) setDraft(coordinate);
        }}
      />
      {admin && (
        <Text style={s.muted}>
          Toca el mapa para registrar un punto en esa ubicación.
        </Text>
      )}
      {nativeMapAvailable ? (
        <MapView
          ref={map}
          style={{ height: 320, borderRadius: 8 }}
          initialRegion={bounds}
          onMapReady={() => setReady(true)}
          onPress={
            admin
              ? event => {
                  if (validCoordinate(event.nativeEvent.coordinate))
                    setDraft(event.nativeEvent.coordinate);
                }
              : undefined
          }
        >
          {located.map(point => (
            <Marker
              key={point.id}
              coordinate={point.coordinates!}
              title={point.building}
              description={point.floor + ' · ' + point.location}
              stopPropagation
              pinColor={counts(point).working ? color.green : color.red}
              onPress={() => select(point.id)}
            />
          ))}
          {current && (
            <Marker
              coordinate={current}
              title="Tu ubicación actual"
              pinColor={color.brand}
              stopPropagation
            />
          )}
          {admin && draft && (
            <Marker
              coordinate={draft}
              title="Nuevo punto"
              description="Completa el registro para guardarlo"
              pinColor={color.amber}
              stopPropagation
              draggable
              onDragEnd={event => setDraft(event.nativeEvent.coordinate)}
            />
          )}
        </MapView>
      ) : (
        <View style={[s.card, { height: 260, backgroundColor: '#ECF1F5' }]}>
          <Text style={s.small}>Plano por coordenadas · Norte ↑</Text>
          {located.map((point, index) => (
            <Pressable
              key={point.id}
              accessibilityRole="button"
              accessibilityLabel={pointName(point)}
              onPress={() => select(point.id)}
              style={[
                s.icon,
                {
                  position: 'absolute',
                  ...projected(point.coordinates!),
                  marginLeft: -24,
                  marginTop: -24,
                  borderWidth: 1,
                  borderColor: color.brand,
                  backgroundColor:
                    active?.id === point.id ? color.brand : color.paper,
                },
              ]}
            >
              <Text
                style={{
                  color: active?.id === point.id ? color.paper : color.brand,
                  fontWeight: '600',
                }}
              >
                {index + 1}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {current && (
        <Text style={s.small}>
          Tu ubicación · {current.latitude.toFixed(6)},{' '}
          {current.longitude.toFixed(6)}
        </Text>
      )}
      {admin && draft ? (
        <View style={s.card}>
          <Text style={s.label}>Nueva ubicación</Text>
          <Text style={s.muted}>
            {draft.latitude.toFixed(6)}, {draft.longitude.toFixed(6)}
          </Text>
          <Button
            kind="primary"
            text="Registrar aquí"
            icon={Plus}
            onPress={() => {
              const coordinates = draft;
              setDraft(undefined);
              nav.navigate('Edit', { coordinates });
            }}
          />
          <Button
            text="Cancelar selección"
            onPress={() => setDraft(undefined)}
          />
        </View>
      ) : (
        active && (
          <View style={s.card}>
            <Text style={s.label}>{pointName(active)}</Text>
            <ConnectorSummary totals={connectorTotals([active])} />
            <Text style={s.body}>{availability(active)}</Text>
            <Text selectable style={s.small}>
              {active.coordinates!.latitude.toFixed(6)},{' '}
              {active.coordinates!.longitude.toFixed(6)}
            </Text>
            <View style={s.wrap}>
              <Button
                kind="primary"
                text="Ver punto"
                onPress={() => nav.navigate('Point', { id: active.id })}
              />
              <Button
                text="Cómo llegar"
                icon={MapPin}
                onPress={() => directions(active.coordinates!)}
              />
              {role === 'Estudiante' && (
                <Button
                  text="Reportar avería"
                  disabled={!active.ports.length}
                  onPress={() => nav.navigate('Report', { id: active.id })}
                />
              )}
              {admin && (
                <Button
                  text="Editar ubicación"
                  onPress={() => nav.navigate('Edit', { id: active.id })}
                />
              )}
            </View>
          </View>
        )
      )}
      {admin && !draft && (
        <Button
          kind="primary"
          icon={Plus}
          text="Registrar punto"
          onPress={() => nav.navigate('Edit', {})}
        />
      )}
      {tech && active && (
        <>
          {assigned
            .filter(issue => issue.pointId === active.id)
            .map(issue => (
              <IssueRow key={issue.id} issue={issue} />
            ))}
        </>
      )}
      {!points.length && (
        <Empty
          title={
            query
              ? 'Sin coincidencias'
              : tech && scope === 'Mis tareas'
                ? 'Sin tareas asignadas'
                : 'Aún no hay puntos registrados'
          }
        >
          {query ? (
            <Button text="Limpiar búsqueda" onPress={() => setQuery('')} />
          ) : (
            <Button
              text={
                admin ? 'Ver inventario' : tech ? 'Ver tareas' : 'Ver puntos'
              }
              onPress={home}
            />
          )}
        </Empty>
      )}
      {located.map(point => (
        <Row
          key={point.id}
          title={point.building}
          sub={point.floor + ' · ' + point.location}
          onPress={() => select(point.id)}
        />
      ))}
      {points.some(point => !validCoordinate(point.coordinates)) && (
        <Text style={s.h}>Sin ubicación en el mapa</Text>
      )}
      {points
        .filter(point => !validCoordinate(point.coordinates))
        .map(point => (
          <Row
            key={point.id}
            title={point.building}
            sub={
              point.floor +
              ' · ' +
              point.location +
              (admin ? ' · Registrar ubicación' : ' · Coordenadas pendientes')
            }
            onPress={() =>
              nav.navigate(admin ? 'Edit' : 'Point', { id: point.id })
            }
          />
        ))}
    </Page>
  );
}

export function MapDetailScreen({ route, navigation }: Screen<'Map'>) {
  return (
    <CampusMapScreen
      initialPointId={route.params.id}
      home={() => navigation.goBack()}
    />
  );
}
