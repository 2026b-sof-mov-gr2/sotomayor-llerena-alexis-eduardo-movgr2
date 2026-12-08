import React from 'react';
import { Text, View } from 'react-native';
import { color, s } from './ui';
import type { connectorTotals } from '../data/infrastructure';
export default function ConnectorSummary({
  totals,
}: {
  totals: ReturnType<typeof connectorTotals>;
}) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={s.small}>{totals.total} conectores en total</Text>
      <View style={s.wrap}>
        <Text style={{ color: color.green, fontSize: 14 }}>
          {totals.working} operativos
        </Text>
        <Text style={{ color: color.muted, fontSize: 14 }}>
          {totals.disabled} deshabilitados
        </Text>
        <Text style={{ color: color.red, fontSize: 14 }}>
          {totals.damaged} averiados
        </Text>
        <Text style={{ color: color.amber, fontSize: 14 }}>
          {totals.maintenance} en mantenimiento
        </Text>
      </View>
    </View>
  );
}
