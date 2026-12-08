import React, { useState } from 'react';
import { Modal, Pressable, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  UsersRound,
  GraduationCap,
  Building2,
  Wrench,
  Check,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { roles, type Role } from '../data/aulas';
import { useSession } from '../data/session';
import { color, IconButton, s } from './ui';

const icons: Record<Role, LucideIcon> = {
  Estudiante: GraduationCap,
  Administrador: Building2,
  Técnico: Wrench,
};
export default function RoleSwitcher() {
  const { role, changeRole } = useSession(),
    [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Cambiar perfil de demostración. Actual, ' + role}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.trigger,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <UsersRound size={23} color={color.brand} />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de perfil"
            onPress={() => setOpen(false)}
          />
          <SafeAreaView
            edges={['bottom']}
            style={styles.sheet}
            accessibilityViewIsModal
          >
            <View style={s.between}>
              <Text accessibilityRole="header" style={s.h}>
                Cambiar perfil
              </Text>
              <IconButton
                icon={X}
                label="Cerrar selector"
                onPress={() => setOpen(false)}
              />
            </View>
            <Text style={s.muted}>
              Selecciona un rol de demostración para el taller.
            </Text>
            {roles.map(option => {
              const Icon = icons[option],
                selected = role === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => {
                    setOpen(false);
                    if (!selected) changeRole(option);
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    {
                      backgroundColor: selected ? color.pale : color.paper,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Icon size={22} color={color.brand} />
                  <Text style={[s.label, s.grow]}>{option}</Text>
                  {selected && <Check size={21} color={color.brand} />}
                </Pressable>
              );
            })}
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  trigger: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: color.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(23,32,51,0.4)',
  },
  sheet: {
    backgroundColor: color.paper,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    padding: 16,
    gap: 12,
  },
  option: {
    minHeight: 56,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
