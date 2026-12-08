import React, { PropsWithChildren } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const color = {
  brand: '#183B76',
  pale: '#EAF0F8',
  bg: '#F8FAFC',
  paper: '#FFFFFF',
  ink: '#172033',
  muted: '#64748B',
  border: '#E2E8F0',
  green: '#15803D',
  amber: '#B45309',
  red: '#B91C1C',
};
export const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  pad: { padding: 16, gap: 12, paddingBottom: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  grow: { flex: 1 },
  title: {
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '700',
    color: color.ink,
    letterSpacing: -0.7,
  },
  h: { fontSize: 19, color: color.ink, fontWeight: '600', marginTop: 8 },
  label: { fontSize: 16, color: color.ink, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21, color: color.ink },
  muted: { fontSize: 14, lineHeight: 20, color: color.muted },
  small: { fontSize: 12, lineHeight: 17, color: color.muted },
  card: {
    backgroundColor: color.paper,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: color.border,
    padding: 16,
    gap: 6,
  },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A6B3C3',
    backgroundColor: color.paper,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: color.ink,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
  },
  icon: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  footer: {
    padding: 12,
    gap: 8,
    backgroundColor: color.paper,
    borderTopColor: color.border,
    borderTopWidth: 1,
  },
  line: { height: 1, backgroundColor: color.border },
});
export function Page({
  children,
  footer,
  header,
}: PropsWithChildren<{ footer?: React.ReactNode; header?: React.ReactNode }>) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={s.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 44 : 0}
    >
      {header && (
        <View
          style={{
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderColor: color.border,
          }}
        >
          {header}
        </View>
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        contentContainerStyle={s.pad}
      >
        {children}
      </ScrollView>
      {footer && <View style={s.footer}>{footer}</View>}
      {Platform.OS === 'ios' && (
        <InputAccessoryView nativeID="voltu-keyboard">
          <View style={[s.footer, { alignItems: 'flex-end' }]}>
            <Button text="Listo" onPress={Keyboard.dismiss} />
          </View>
        </InputAccessoryView>
      )}
    </KeyboardAvoidingView>
  );
}
export function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text accessibilityRole="header" style={s.title}>
        {title}
      </Text>
      {sub && <Text style={s.muted}>{sub}</Text>}
    </View>
  );
}
export function Button({
  text,
  onPress,
  kind = 'normal',
  icon: Icon,
  disabled = false,
}: {
  text: string;
  onPress: () => void;
  kind?: 'primary' | 'normal' | 'danger';
  icon?: LucideIcon;
  disabled?: boolean;
}) {
  const fg =
    kind === 'primary'
      ? color.paper
      : kind === 'danger'
        ? color.red
        : color.brand;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: kind === 'primary' ? color.brand : color.paper,
          borderColor: kind === 'primary' ? color.brand : color.border,
          opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
        },
      ]}
    >
      {Icon && <Icon size={18} color={fg} />}
      <Text
        style={{ fontWeight: '600', fontSize: 14, color: fg, flexShrink: 1 }}
      >
        {text}
      </Text>
    </Pressable>
  );
}
export function IconButton({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={s.icon}
    >
      <Icon size={22} color={color.brand} />
    </Pressable>
  );
}
export function Choices<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.wrap}>
      {items.map(item => (
        <Pressable
          key={item}
          accessibilityRole="radio"
          accessibilityState={{ checked: item === value }}
          onPress={() => onChange(item)}
          style={[
            s.button,
            {
              backgroundColor: item === value ? color.brand : color.paper,
              borderColor: item === value ? color.brand : color.border,
            },
          ]}
        >
          <Text
            style={{
              color: item === value ? color.paper : color.muted,
              fontWeight: '500',
            }}
          >
            {item}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        inputAccessoryViewID={
          Platform.OS === 'ios' ? 'voltu-keyboard' : undefined
        }
        placeholderTextColor={color.muted}
        {...props}
        style={[
          s.input,
          props.multiline && { minHeight: 88, textAlignVertical: 'top' },
          props.style,
        ]}
      />
    </View>
  );
}
export function Row({
  title,
  sub,
  onPress,
  icon: Icon,
}: {
  title: string;
  sub?: string;
  onPress: () => void;
  icon?: LucideIcon;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[s.card, s.row]}
    >
      {Icon && <Icon color={color.brand} size={22} />}
      <View style={s.grow}>
        <Text style={s.label}>{title}</Text>
        {sub && <Text style={s.muted}>{sub}</Text>}
      </View>
      <ChevronRight size={18} color={color.muted} />
    </Pressable>
  );
}
export function Empty({
  title,
  detail,
  children,
}: PropsWithChildren<{ title: string; detail?: string }>) {
  return (
    <View style={s.card}>
      <Text style={s.label}>{title}</Text>
      {detail && <Text style={s.muted}>{detail}</Text>}
      {children}
    </View>
  );
}
export function confirm(
  title: string,
  detail: string,
  action: string,
  go: () => void,
) {
  Alert.alert(title, detail, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: action,
      onPress: go,
      style: action === 'Eliminar' ? 'destructive' : 'default',
    },
  ]);
}
export function errorText(e: unknown) {
  return e instanceof Error ? e.message : 'No se pudo completar la operación.';
}
