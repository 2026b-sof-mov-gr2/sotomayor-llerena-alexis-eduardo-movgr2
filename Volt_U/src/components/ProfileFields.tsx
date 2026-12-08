import React from 'react';
import { Text, View } from 'react-native';
import { color, s } from './ui';
export default function ProfileFields({
  fields,
}: {
  fields: readonly { label: string; value: string }[];
}) {
  return (
    <View style={[s.card, { paddingVertical: 0 }]}>
      {fields.map((field, index) => (
        <View
          key={field.label}
          style={{
            paddingVertical: 12,
            gap: 4,
            borderTopWidth: index ? 1 : 0,
            borderTopColor: color.border,
          }}
        >
          <Text style={s.muted}>{field.label}</Text>
          <Text selectable style={s.body}>
            {field.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
