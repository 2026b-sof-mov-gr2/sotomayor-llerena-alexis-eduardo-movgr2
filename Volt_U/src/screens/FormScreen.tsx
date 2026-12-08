import React, { useState } from 'react';
import { Alert, Text } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Button, Choices, Field, Heading, Page, s } from '../components/ui';
import {
  createPorts,
  portCode,
  type Aula,
  type CampusCoordinate,
  type Operational,
} from '../data/aulas';
import { validCoordinate } from '../data/coordinates';
import { useSession } from '../data/session';
import { Screen } from '../navigation/routes';
import LocationPicker from '../components/LocationPicker';
import ConnectorSwitchList from '../components/ConnectorSwitchList';

export default function FormScreen({ route, navigation }: Screen<'Edit'>) {
  const { data, commit } = useSession(),
    point = data.points.find(item => item.id === route.params.id);
  const [building, setBuilding] = useState(point?.building ?? ''),
    [floor, setFloor] = useState(point?.floor ?? 'Planta baja'),
    [location, setLocation] = useState(point?.location ?? '');
  const [description, setDescription] = useState(point?.description ?? ''),
    [referenceOpen, setReferenceOpen] = useState(!!point?.description);
  const [amount, setAmount] = useState('1'),
    [disabledRows, setDisabledRows] = useState<number[]>([]);
  const [changes, setChanges] = useState<Record<string, Operational>>({});
  const [coordinate, setCoordinate] = useState<CampusCoordinate | undefined>(
    point?.coordinates ?? route.params.coordinates,
  );
  const [customFloor, setCustomFloor] = useState(false);
  const floors = [
    ...new Set([
      'Planta baja',
      'Piso 1',
      'Piso 2',
      'Piso 3',
      ...data.points.map(item => item.floor),
    ]),
  ];
  const count = Number(amount),
    validCount = Number.isInteger(count) && count >= 1 && count <= 250;
  const rows = point
    ? point.ports.map(port => ({
        ...port,
        status: changes[port.id] ?? port.status,
      }))
    : Array.from({ length: validCount ? count : 0 }, (_, index) => ({
        id: String(index),
        label: portCode(building, index + 1),
        status: (disabledRows.includes(index)
          ? 'Deshabilitado'
          : 'Operativo') as Operational,
      }));
  const enabledCount = rows.filter(row => row.status === 'Operativo').length;
  function changeAmount(value: string) {
    setAmount(value);
    const next = Number(value);
    if (Number.isInteger(next) && next >= 1 && next <= 250)
      setDisabledRows(old => old.filter(index => index < next));
  }
  function toggle(id: string, enabled: boolean) {
    if (point)
      setChanges(old => ({
        ...old,
        [id]: enabled ? 'Operativo' : 'Deshabilitado',
      }));
    else
      setDisabledRows(old =>
        enabled
          ? old.filter(index => index !== Number(id))
          : [...old.filter(index => index !== Number(id)), Number(id)],
      );
  }
  async function save() {
    if (
      !building.trim() ||
      !floor.trim() ||
      !location.trim() ||
      (!point && !validCount)
    )
      return Alert.alert(
        'Revisa el registro',
        'Completa edificio, piso y ubicación. El total debe estar entre 1 y 250 conectores.',
      );
    if (coordinate && !validCoordinate(coordinate))
      return Alert.alert(
        'Revisa la ubicación',
        'Selecciona una ubicación válida en el mapa.',
      );
    const id = point?.id ?? randomUUID();
    if (
      await commit(
        (point ? 'Actualizó' : 'Registró') +
          ' ' +
          building.trim() +
          ' · ' +
          floor.trim() +
          ' · ' +
          location.trim(),
        (state, at) => {
          const current = point
            ? state.points.find(item => item.id === id)
            : undefined;
          if (point && !current)
            throw Error('El punto ya no existe. Vuelve al inventario.');
          const ports = current
            ? current.ports.map(port =>
                changes[port.id] && changes[port.id] !== port.status
                  ? {
                      ...port,
                      status: changes[port.id],
                      updatedAt: at,
                      statusSince: at,
                    }
                  : port,
              )
            : createPorts(
                id,
                building,
                count,
                'Tomacorriente',
                at,
                randomUUID,
              ).map((port, index) => ({
                ...port,
                status: (disabledRows.includes(index)
                  ? 'Deshabilitado'
                  : 'Operativo') as Operational,
              }));
          const draft: Aula = {
            ...current,
            id,
            building: building.trim(),
            floor: floor.trim(),
            location: location.trim(),
            description: description.trim(),
            coordinates: coordinate,
            createdAt: current?.createdAt ?? at,
            updatedAt: at,
            ports,
          };
          return {
            ...state,
            points: point
              ? state.points.map(item => (item.id === id ? draft : item))
              : [draft, ...state.points],
          };
        },
      )
    )
      navigation.goBack();
  }
  return (
    <Page
      footer={<Button text="Guardar punto" kind="primary" onPress={save} />}
    >
      <Heading
        title={point ? 'Actualizar información' : 'Cargar información'}
      />
      <Field
        label="Edificio"
        placeholder="Ej. Edificio A"
        value={building}
        onChangeText={setBuilding}
      />
      <Text style={s.label}>Piso</Text>
      <Choices
        items={[...floors, 'Otro piso']}
        value={customFloor ? 'Otro piso' : floor}
        onChange={value => {
          setCustomFloor(value === 'Otro piso');
          if (value !== 'Otro piso') setFloor(value);
        }}
      />
      {customFloor && (
        <Field
          label="Nombre del piso"
          placeholder="Ej. Subsuelo 1"
          value={floor}
          onChangeText={setFloor}
        />
      )}
      <Field
        label="Ubicación"
        placeholder="Ej. Sala de estudio"
        value={location}
        onChangeText={setLocation}
      />
      <Button
        text={
          referenceOpen
            ? 'Ocultar referencia opcional'
            : 'Añadir referencia opcional'
        }
        onPress={() => setReferenceOpen(!referenceOpen)}
      />
      {referenceOpen && (
        <Field
          label="Descripción o referencia"
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Ej. Junto a la entrada"
        />
      )}
      <Text style={s.h}>Ubicación en el mapa</Text>
      <LocationPicker coordinate={coordinate} onChange={setCoordinate} />
      <Text style={s.h}>Conectores</Text>
      {!point && (
        <Field
          label="Total de conectores"
          value={amount}
          onChangeText={changeAmount}
          keyboardType="number-pad"
        />
      )}
      {!point && !validCount && (
        <Text style={s.muted}>
          Ingresa un total entre 1 y 250 para generar la lista.
        </Text>
      )}
      {!!rows.length && (
        <>
          <Text style={s.muted}>
            {enabledCount} habilitados · {rows.length - enabledCount}{' '}
            {point ? 'fuera de servicio' : 'deshabilitados'}
          </Text>
          <ConnectorSwitchList rows={rows} onChange={toggle} />
          <Text style={s.small}>
            Los cambios se aplican al guardar el punto.
          </Text>
        </>
      )}
      {point && (
        <Button
          text="Añadir o gestionar conectores"
          onPress={() => navigation.navigate('Ports', { id: point.id })}
        />
      )}
    </Page>
  );
}

export function PortForm({ route, navigation }: Screen<'PortForm'>) {
  const { data, commit } = useSession(),
    p = data.points.find(item => item.id === route.params.id)!;
  let index = p.ports.length + 1;
  while (p.ports.some(c => c.label === portCode(p.building, index))) index++;
  const [label, setLabel] = useState(portCode(p.building, index));
  const [enabled, setEnabled] = useState(true);
  async function save() {
    const code = label.trim().toUpperCase();
    if (!code || p.ports.some(c => c.label.toUpperCase() === code))
      return Alert.alert(
        'Revisa el conector',
        'Completa los campos y utiliza un código único dentro del punto.',
      );
    if (
      await commit('Añadió ' + code + ' en ' + p.building, (state, at) => ({
        ...state,
        points: state.points.map(point =>
          point.id !== p.id
            ? point
            : {
                ...point,
                updatedAt: at,
                ports: [
                  ...point.ports,
                  {
                    ...createPorts(
                      p.id,
                      p.building,
                      1,
                      'Tomacorriente',
                      at,
                      randomUUID,
                    )[0],
                    label: code,
                    status: enabled ? 'Operativo' : 'Deshabilitado',
                  },
                ],
              },
        ),
      }))
    )
      navigation.goBack();
  }
  return (
    <Page
      footer={<Button kind="primary" text="Guardar conector" onPress={save} />}
    >
      <Heading title="Añadir conector" sub={p.building + ' · ' + p.location} />
      <Field label="Código visible" value={label} onChangeText={setLabel} />
      <ConnectorSwitchList
        rows={[
          {
            id: 'new',
            label: label || 'Conector',
            status: enabled ? 'Operativo' : 'Deshabilitado',
          },
        ]}
        onChange={(_, value) => setEnabled(value)}
      />
    </Page>
  );
}
