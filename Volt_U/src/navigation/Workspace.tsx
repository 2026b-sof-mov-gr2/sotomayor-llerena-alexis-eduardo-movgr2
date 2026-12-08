import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  House,
  Map as MapIcon,
  ClipboardList,
  UserRound,
  LayoutDashboard,
  Plug,
  Settings,
  History,
  Wrench,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { color, s } from '../components/ui';
import { useSession } from '../data/session';
import { Role } from '../data/aulas';
import ListScreen from '../screens/ListScreen';
import AdminScreen from '../screens/AdminScreen';
import CampusMapScreen, { MapDetailScreen } from '../screens/CampusMapScreen';
import ProfileScreen, { AuditScreen } from '../screens/ProfileScreen';
import FormScreen, { PortForm } from '../screens/FormScreen';
import PortMapScreen from '../screens/PortMapScreen';
import PointScreen from '../screens/PointScreen';
import { IssuesList, IssueDetail, ReportScreen } from '../screens/Issues';
import { RestScreen, SecretsScreen } from '../screens/Laboratory';
import { AssetLabel, ScanScreen } from '../screens/AssetQR';
import { Routes } from './routes';
import RoleSwitcher from '../components/RoleSwitcher';

const tabs: Record<Role, readonly [string, LucideIcon][]> = {
  Estudiante: [
    ['Inicio', House],
    ['Mapa', MapIcon],
    ['Mis reportes', ClipboardList],
    ['Perfil', UserRound],
  ],
  Administrador: [
    ['Resumen', LayoutDashboard],
    ['Puntos', Plug],
    ['Mapa', MapIcon],
    ['Incidencias', TriangleAlert],
    ['Ajustes', Settings],
  ],
  Técnico: [
    ['Tareas', Wrench],
    ['Mapa', MapIcon],
    ['Historial', History],
    ['Perfil', UserRound],
  ],
};
function Home({ initialTab }: { initialTab?: string }) {
  const { role } = useSession(),
    items = tabs[role],
    [tab, setTab] = useState(initialTab ?? items[0][0]);
  function content() {
    switch (tab) {
      case 'Inicio':
      case 'Puntos':
        return <ListScreen map={() => setTab('Mapa')} />;
      case 'Mapa':
        return (
          <CampusMapScreen
            home={() =>
              setTab(
                role === 'Administrador'
                  ? 'Puntos'
                  : role === 'Técnico'
                    ? 'Tareas'
                    : 'Inicio',
              )
            }
          />
        );
      case 'Resumen':
        return <AdminScreen onPoints={() => setTab('Puntos')} />;
      case 'Ajustes':
      case 'Perfil':
        return <ProfileScreen />;
      default:
        return <IssuesList history={tab === 'Historial'} />;
    }
  }
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.fill}>
      <View style={[s.between, { paddingHorizontal: 16, paddingVertical: 8 }]}>
        <View style={s.grow}>
          <Text style={s.small}>Perfil de demostración</Text>
          <Text style={s.label}>{role}</Text>
        </View>
        <RoleSwitcher />
      </View>
      {content()}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: color.paper,
          borderTopWidth: 1,
          borderTopColor: color.border,
        }}
      >
        {items.map(([label, Icon]) => (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === label }}
            onPress={() => setTab(label)}
            style={{
              flex: 1,
              minHeight: Platform.OS === 'ios' ? 54 : 64,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
          >
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 3,
                borderRadius: 8,
                backgroundColor:
                  tab === label && Platform.OS !== 'ios'
                    ? color.pale
                    : color.paper,
              }}
            >
              <Icon
                size={20}
                color={tab === label ? color.brand : color.muted}
              />
            </View>
            <Text
              style={{
                fontSize: 12,
                fontWeight: tab === label ? '600' : '400',
                color: tab === label ? color.brand : color.muted,
              }}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
const Stack = createNativeStackNavigator<Routes>();
export default function Workspace({ initialTab }: { initialTab?: string }) {
  const { role } = useSession(),
    admin = role === 'Administrador',
    student = role === 'Estudiante';
  return (
    <NavigationContainer
      theme={{
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: color.bg,
          primary: color.brand,
        },
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          headerTintColor: color.brand,
          headerStyle: { backgroundColor: color.bg },
          contentStyle: { backgroundColor: color.bg },
          headerTitleStyle: { fontSize: 16 },
        }}
      >
        <Stack.Screen name="Home" options={{ headerShown: false }}>
          {() => <Home initialTab={initialTab} />}
        </Stack.Screen>
        <Stack.Screen
          name="Map"
          component={MapDetailScreen}
          options={{ title: 'Mapa del campus' }}
        />
        <Stack.Screen
          name="Point"
          component={PointScreen}
          options={{ title: 'Punto de carga' }}
        />
        <Stack.Screen
          name="Issue"
          component={IssueDetail}
          options={{ title: 'Incidencias' }}
        />
        {student && (
          <>
            <Stack.Screen
              name="Report"
              component={ReportScreen}
              options={{ title: 'Punto de carga' }}
            />
            <Stack.Screen
              name="Scan"
              component={ScanScreen}
              options={{ title: 'Escanear QR' }}
            />
          </>
        )}
        {admin && (
          <>
            <Stack.Screen
              name="Edit"
              component={FormScreen}
              options={{ title: 'Inventario' }}
            />
            <Stack.Screen
              name="Ports"
              component={PortMapScreen}
              options={{ title: 'Gestión de puntos' }}
            />
            <Stack.Screen
              name="PortForm"
              component={PortForm}
              options={{ title: 'Conectores' }}
            />
            <Stack.Screen
              name="Rest"
              component={RestScreen}
              options={{ title: 'Laboratorio técnico' }}
            />
            <Stack.Screen
              name="Secrets"
              component={SecretsScreen}
              options={{ title: 'Laboratorio técnico' }}
            />
            <Stack.Screen
              name="Audit"
              component={AuditScreen}
              options={{ title: 'Administración' }}
            />
            <Stack.Screen
              name="Label"
              component={AssetLabel}
              options={{ title: 'Identificación QR' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
