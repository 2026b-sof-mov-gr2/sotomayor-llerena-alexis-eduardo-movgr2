import React, { useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { LocateFixed } from 'lucide-react-native';
import type { CampusCoordinate } from '../data/aulas';
import { validCoordinate } from '../data/coordinates';
import { Button, errorText, s } from './ui';

export default function DeviceLocationButton({
  onLocate,
  text = 'Usar mi ubicación',
}: {
  onLocate: (coordinate: CampusCoordinate) => void;
  text?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [blocked, setBlocked] = useState(false);
  const mounted = useRef(true),
    lock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function locate() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setBlocked(false);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        if (mounted.current) {
          setBlocked(!permission.canAskAgain);
          setError(
            'Activa el permiso de ubicación o elige el lugar directamente en el mapa.',
          );
        }
        return;
      }
      if (!(await Location.hasServicesEnabledAsync()))
        throw Error(
          'Activa los servicios de ubicación del teléfono y vuelve a intentarlo.',
        );
      const result = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () =>
              reject(
                Error(
                  'No se pudo obtener la ubicación a tiempo. Inténtalo de nuevo o elige el lugar en el mapa.',
                ),
              ),
            15000,
          );
        }),
      ]);
      const coordinate = {
        latitude: result.coords.latitude,
        longitude: result.coords.longitude,
      };
      if (!validCoordinate(coordinate))
        throw Error('El teléfono no devolvió coordenadas válidas.');
      if (mounted.current) onLocate(coordinate);
    } catch (cause) {
      if (mounted.current) setError(errorText(cause));
    } finally {
      if (timer) clearTimeout(timer);
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <View style={{ gap: 8 }}>
      <Button
        icon={LocateFixed}
        text={busy ? 'Obteniendo ubicación…' : text}
        disabled={busy}
        onPress={locate}
      />
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={s.muted}>
          {error}
        </Text>
      )}
      {blocked && (
        <Button
          text="Abrir permisos de ubicación"
          onPress={() => {
            void Linking.openSettings().catch(() =>
              setError(
                'Abre Ajustes del teléfono y permite la ubicación para esta app.',
              ),
            );
          }}
        />
      )}
    </View>
  );
}
