import React from 'react';
import { Switch, Text, View } from 'react-native';
import type { Operational } from '../data/aulas';
import { color, s } from './ui';
type Row = { id: string; label: string; status: Operational };
export default function ConnectorSwitchList({
  rows,
  onChange,
}: {
  rows: readonly Row[];
  onChange: (id: string, enabled: boolean) => void;
}) {
  return (
    <View style={[s.card, { paddingVertical: 0 }]}>
      {rows.map((row, index) => (
        <View
          key={row.id}
          style={[
            s.between,
            {
              minHeight: 64,
              paddingVertical: 8,
              borderTopWidth: index ? 1 : 0,
              borderTopColor: color.border,
            },
          ]}
        >
          <View style={s.grow}>
            <Text style={s.label}>{row.label}</Text>
            <Text
              style={[
                s.small,
                {
                  color: row.status === 'Operativo' ? color.green : color.muted,
                },
              ]}
            >
              {row.status === 'Operativo' ? 'Habilitado' : row.status}
            </Text>
          </View>
          <Switch
            accessibilityLabel={'Habilitar ' + row.label}
            value={row.status === 'Operativo'}
            onValueChange={enabled => onChange(row.id, enabled)}
            trackColor={{ true: color.brand }}
            style={{ minHeight: 48, minWidth: 48 }}
          />
        </View>
      ))}
    </View>
  );
}
