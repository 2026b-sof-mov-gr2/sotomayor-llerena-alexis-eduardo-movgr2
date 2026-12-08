import React from 'react';
import { Text, View } from 'react-native';
import type { Aula } from '../data/aulas';
import { floorSummaries } from '../data/infrastructure';
import ConnectorSummary from './ConnectorSummary';
import { s } from './ui';
export default function FloorSummary({ points }: { points: readonly Aula[] }) {
  const floors = floorSummaries(points);
  if (!floors.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={s.h}>
        Por edificio y piso
      </Text>
      {floors.map(floor => (
        <View
          key={JSON.stringify([floor.building, floor.floor])}
          style={s.card}
        >
          <Text style={s.label}>
            {floor.building} · {floor.floor}
          </Text>
          <Text style={s.small}>
            {floor.points}{' '}
            {floor.points === 1 ? 'punto registrado' : 'puntos registrados'}
          </Text>
          <ConnectorSummary totals={floor} />
        </View>
      ))}
    </View>
  );
}
