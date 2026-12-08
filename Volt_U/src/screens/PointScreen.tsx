import React from 'react';
import { Alert, Linking, Platform, Text, View } from 'react-native';
import { MapPin, QrCode, Wrench } from 'lucide-react-native';
import { Button, Choices, confirm, Heading, Page, s } from '../components/ui';
import {
  availability,
  CampusCoordinate,
  counts,
  dateLabel,
  occupancies,
  pointName,
  removePoint,
} from '../data/aulas';
import { useSession } from '../data/session';
import { Screen } from '../navigation/routes';
import ConnectorSummary from '../components/ConnectorSummary';
import { connectorTotals } from '../data/infrastructure';
export function directions(c: CampusCoordinate) {
  Linking.openURL(
    (Platform.OS === 'ios'
      ? 'https://maps.apple.com/?daddr='
      : 'https://www.google.com/maps/dir/?api=1&destination=') +
      c.latitude +
      ',' +
      c.longitude,
  ).catch(() => Alert.alert('No se pudo abrir el mapa'));
}
export default function PointScreen({ route, navigation }: Screen<'Point'>) {
  const { data, role, commit } = useSession(),
    p = data.points.find(point => point.id === route.params.id);
  if (!p)
    return (
      <Page>
        <Heading title="Punto eliminado" />
      </Page>
    );
  const { total } = counts(p),
    ports = route.params.portId
      ? p.ports.filter(c => c.id === route.params.portId)
      : p.ports;
  const admin = role === 'Administrador';
  const remove = () =>
    confirm(
      'Eliminar punto',
      pointName(p) +
        '. Se eliminarán ' +
        total +
        ' conectores y ' +
        data.issues.filter(i => i.pointId === p.id).length +
        ' incidencias con su actividad.',
      'Eliminar',
      async () => {
        if (await commit('Eliminó ' + pointName(p), d => removePoint(d, p.id)))
          navigation.popToTop();
      },
    );
  return (
    <Page>
      <Heading title={p.building} sub={p.floor + ' · ' + p.location} />
      <View style={s.card}>
        <ConnectorSummary totals={connectorTotals([p])} />
        <Text style={s.body}>{availability(p)}</Text>
        <Text style={s.small}>
          Actualizado el {dateLabel(p.updatedAt)} · Reportes manuales
        </Text>
        {p.description && <Text style={s.body}>{p.description}</Text>}
      </View>
      {p.coordinates && (
        <View style={s.wrap}>
          <Button
            text="Ver en el mapa"
            onPress={() => navigation.navigate('Map', { id: p.id })}
          />
          <Button
            icon={MapPin}
            text="Cómo llegar"
            onPress={() => directions(p.coordinates!)}
          />
        </View>
      )}
      {admin && (
        <>
          <Button
            icon={Wrench}
            kind="primary"
            text="Gestionar conectores"
            onPress={() => navigation.navigate('Ports', { id: p.id })}
          />
          <View style={s.wrap}>
            <Button
              text="Actualizar información"
              onPress={() => navigation.navigate('Edit', { id: p.id })}
            />
            <Button
              icon={QrCode}
              text="QR del punto"
              onPress={() => navigation.navigate('Label', { id: p.id })}
            />
          </View>
        </>
      )}
      {!admin && role === 'Estudiante' && (
        <Button
          kind="primary"
          disabled={!ports.length}
          text="Reportar avería"
          onPress={() =>
            navigation.navigate('Report', {
              id: p.id,
              portId: route.params.portId,
            })
          }
        />
      )}
      <Text style={s.h}>
        {route.params.portId ? 'Conector identificado' : 'Conectores'}
      </Text>
      {ports.map(c => (
        <View style={s.card} key={c.id}>
          <Text style={s.label}>
            {c.label} · {c.status}
          </Text>
          <Text style={s.muted}>
            {c.type} · {c.zone}
          </Text>
          <Text style={s.body}>Ocupación reportada · {c.occupancy}</Text>
          {c.occupancyAt && (
            <Text style={s.small}>{dateLabel(c.occupancyAt)}</Text>
          )}
          {role === 'Estudiante' &&
            (ports.length === 1 ? (
              <Choices
                items={occupancies}
                value={c.occupancy}
                onChange={v => {
                  void commit(
                    'Reportó ocupación ' + v + ' en ' + c.label,
                    (state, at) => ({
                      ...state,
                      points: state.points.map(a =>
                        a.id === p.id
                          ? {
                              ...a,
                              updatedAt: at,
                              ports: a.ports.map(port =>
                                port.id === c.id
                                  ? {
                                      ...port,
                                      occupancy: v,
                                      occupancyAt: at,
                                      updatedAt: at,
                                    }
                                  : port,
                              ),
                            }
                          : a,
                      ),
                    }),
                  );
                }}
              />
            ) : (
              <Button
                text="Consultar conector"
                onPress={() =>
                  navigation.push('Point', { id: p.id, portId: c.id })
                }
              />
            ))}
          {admin && (
            <Button
              text="Ver etiqueta QR"
              onPress={() =>
                navigation.navigate('Label', { id: p.id, portId: c.id })
              }
            />
          )}
        </View>
      ))}
      {admin && <Button kind="danger" text="Eliminar punto" onPress={remove} />}
    </Page>
  );
}
