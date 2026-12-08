import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { randomUUID } from 'expo-crypto';
import { Button, color, errorText, s } from './src/components/ui';
import { Inventory, Role, Source } from './src/data/aulas';
import { load, persist } from './src/data/repository';
import { Context, Mutation } from './src/data/session';
import Workspace from './src/navigation/Workspace';

export default function App() {
  const [role, setRole] = useState<Role>('Estudiante'),
    [source, setSource] = useState<Source>('SQLite'),
    [tab, setTab] = useState<string>();
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <InventorySession
        key={source + role}
        source={source}
        role={role}
        initialTab={tab}
        changeRole={v => {
          setTab(undefined);
          setRole(v);
        }}
        changeSource={v => {
          setTab('Puntos');
          setSource(v);
        }}
      />
    </SafeAreaProvider>
  );
}
type Props = {
  role: Role;
  source: Source;
  initialTab?: string;
  changeRole: (r: Role) => void;
  changeSource: (s: Source) => void;
};
function InventorySession({
  role,
  source,
  initialTab,
  changeRole,
  changeSource,
}: Props) {
  const [data, setData] = useState<Inventory>(),
    [error, setError] = useState(''),
    [attempt, retry] = useState(0),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  const current = useRef<Inventory | undefined>(undefined),
    lock = useRef(false);
  useEffect(() => {
    let live = true;
    load(source)
      .then(value => {
        if (live) {
          current.current = value;
          setData(value);
        }
      })
      .catch(e => {
        if (live) setError(errorText(e));
      });
    return () => {
      live = false;
    };
  }, [source, attempt]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(''), 3500);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  async function commit(note: string, mutate: Mutation) {
    const before = current.current;
    if (!before || lock.current) return false;
    lock.current = true;
    setBusy(true);
    try {
      const at = new Date().toISOString(),
        after = mutate(before, at);
      const next = await persist(source, before, {
        ...after,
        history: [{ id: randomUUID(), at, role, note }, ...after.history],
      });
      current.current = next;
      setData(next);
      setNotice('Cambios guardados en ' + source);
      return true;
    } catch (e) {
      Alert.alert('No se guardaron los cambios', errorText(e));
      try {
        const value = await load(source);
        current.current = value;
        setData(value);
      } catch (loadError) {
        current.current = undefined;
        setData(undefined);
        setError(errorText(loadError));
      }
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!data)
    return (
      <SafeAreaView style={[s.fill, s.pad, { justifyContent: 'center' }]}>
        <Text style={s.title}>VoltU</Text>
        {error ? (
          <>
            <Text style={s.body}>{error}</Text>
            <Button
              text="Reintentar"
              onPress={() => {
                setError('');
                retry(n => n + 1);
              }}
            />
            {role === 'Administrador' && (
              <Button
                text="Cambiar origen"
                onPress={() =>
                  changeSource(source === 'SQLite' ? 'NoSQL' : 'SQLite')
                }
              />
            )}
          </>
        ) : (
          <>
            <ActivityIndicator color={color.brand} />
            <Text style={s.muted}>Abriendo {source}…</Text>
          </>
        )}
      </SafeAreaView>
    );
  return (
    <Context.Provider
      value={{ role, source, data, changeRole, changeSource, commit }}
    >
      <SafeAreaView edges={['bottom', 'left', 'right']} style={s.fill}>
        <View style={s.grow} pointerEvents={busy ? 'none' : 'auto'}>
          <Workspace initialTab={initialTab} />
        </View>
        {(notice || busy) && (
          <View
            accessibilityLiveRegion="polite"
            style={{ backgroundColor: color.brand, padding: 8 }}
          >
            <Text style={{ color: color.paper, textAlign: 'center' }}>
              {busy ? 'Guardando…' : notice}
            </Text>
          </View>
        )}
      </SafeAreaView>
    </Context.Provider>
  );
}
