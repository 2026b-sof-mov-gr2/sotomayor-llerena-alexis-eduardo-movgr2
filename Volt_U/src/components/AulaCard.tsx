import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Building2, ChevronRight } from 'lucide-react-native';
import { Aula, availability, dateLabel } from '../data/aulas';
import { color, s } from './ui';
import ConnectorSummary from './ConnectorSummary';
import { connectorTotals } from '../data/infrastructure';
export default function AulaCard({
  point,
  onPress,
}: {
  point: Aula;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[s.card, s.row]}
    >
      <View
        style={{ backgroundColor: color.pale, borderRadius: 8, padding: 8 }}
      >
        <Building2 size={24} color={color.brand} />
      </View>
      <View style={[s.grow, { gap: 2 }]}>
        <Text style={s.label}>{point.building}</Text>
        <Text style={s.body}>
          {point.location} · {point.floor}
        </Text>
        <ConnectorSummary totals={connectorTotals([point])} />
        <Text style={s.muted}>{availability(point)}</Text>
        <Text style={s.small}>{dateLabel(point.updatedAt)}</Text>
      </View>
      <ChevronRight size={16} color={color.muted} />
    </Pressable>
  );
}
