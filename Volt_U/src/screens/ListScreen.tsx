import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import {
  MapPin,
  Plus,
  ScanQrCode,
  Search,
  Zap,
  SlidersHorizontal,
} from 'lucide-react-native';
import {
  Button,
  Choices,
  color,
  Empty,
  Heading,
  IconButton,
  Page,
  s,
} from '../components/ui';
import AulaCard from '../components/AulaCard';
import FloorSummary from '../components/FloorSummary';
import { useSession } from '../data/session';
import { counts, pointName } from '../data/aulas';
import { useNav } from '../navigation/routes';
const filters = ['Todos', 'Operativos', 'Libres reportados'] as const;
export default function ListScreen({ map }: { map: () => void }) {
  const { data, role } = useSession(),
    nav = useNav();
  const admin = role === 'Administrador';
  const [q, setQ] = useState(''),
    [filter, setFilter] = useState<string>('Todos'),
    [floor, setFloor] = useState('Todos los pisos'),
    [filterOpen, setFilterOpen] = useState(false);
  const floors = ['Todos los pisos', ...new Set(data.points.map(p => p.floor))];
  const points = data.points.filter(
    p =>
      pointName(p).toLowerCase().includes(q.trim().toLowerCase()) &&
      (floor === floors[0] || floor === p.floor) &&
      (filter === 'Todos' ||
        (filter === 'Operativos' ? counts(p).working : counts(p).free) > 0),
  );
  return (
    <Page
      header={
        admin && (
          <Heading title="Puntos" />
        )
      }
    >
      {!admin && (
        <>
          <View style={s.between}>
            <View style={s.row}>
              <View
                style={{
                  backgroundColor: color.brand,
                  borderRadius: 8,
                  padding: 7,
                }}
              >
                <Zap size={22} color="white" fill="white" />
              </View>
              <Text style={[s.h, { marginTop: 0 }]}>VoltU</Text>
            </View>
            <IconButton
              icon={ScanQrCode}
              label="Escanear QR"
              onPress={() => nav.navigate('Scan')}
            />
          </View>
          <Heading
            title="¿Dónde necesitas cargar?"
            sub="Encuentra un enchufe dentro del campus."
          />
        </>
      )}
      <View style={[s.input, s.row]}>
        <Search size={18} color={color.muted} />
        <TextInput
          accessibilityLabel="Buscar edificio, piso o ubicación"
          placeholder="Buscar edificio, piso o ubicación"
          placeholderTextColor={color.muted}
          value={q}
          onChangeText={setQ}
          style={[s.grow, s.body]}
        />
      </View>
      <Choices items={filters} value={filter} onChange={setFilter} />
      <View style={s.between}>
        <Pressable
          style={[s.row, { minHeight: 48 }]}
          accessibilityRole="button"
          onPress={() => setFilterOpen(!filterOpen)}
        >
          <SlidersHorizontal size={16} color={color.brand} />
          <Text style={s.muted}>{floor}</Text>
        </Pressable>
        {!admin && <Button text="Ver mapa" icon={MapPin} onPress={map} />}
      </View>
      {filterOpen && (
        <Choices
          items={floors}
          value={floor}
          onChange={v => {
            setFloor(v);
            setFilterOpen(false);
          }}
        />
      )}
      {admin && (
        <View style={s.wrap}>
          <Button
            kind="primary"
            icon={Plus}
            text="Cargar información"
            onPress={() => nav.navigate('Edit', {})}
          />
          <Button
            text="Gestionar conectores"
            onPress={() => nav.navigate('Ports', {})}
          />
        </View>
      )}
      <Text style={s.h}>Puntos de carga · {points.length}</Text>
      {!admin && (
        <Text style={s.muted}>Disponibilidad según reportes manuales.</Text>
      )}
      <FloorSummary points={points} />
      {points.map(p => (
        <AulaCard
          key={p.id}
          point={p}
          onPress={() => nav.navigate('Point', { id: p.id })}
        />
      ))}
      {!points.length && (
        <Empty
          title={
            data.points.length
              ? 'Sin coincidencias'
              : 'Aún no hay puntos registrados'
          }
          detail={
            data.points.length
              ? 'Prueba con otro piso o edificio.'
              : 'Los puntos registrados por administración aparecerán aquí.'
          }
        >
          {!!data.points.length && (
            <Button
              text="Quitar filtros"
              onPress={() => {
                setQ('');
                setFilter('Todos');
                setFloor(floors[0]);
              }}
            />
          )}
        </Empty>
      )}
    </Page>
  );
}
