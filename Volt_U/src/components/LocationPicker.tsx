import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import type { CampusCoordinate } from '../data/aulas';
import { campusRegion, coordinateRegion } from '../data/coordinates';
import { nativeMapAvailable } from '../services/maps';
import DeviceLocationButton from './DeviceLocationButton';
import { Button, s } from './ui';

export default function LocationPicker({
  coordinate,
  onChange,
}: {
  coordinate?: CampusCoordinate;
  onChange: (coordinate: CampusCoordinate | undefined) => void;
}) {
  const map = useRef<MapView | null>(null),
    [ready, setReady] = useState(false);
  const latitude = coordinate?.latitude,
    longitude = coordinate?.longitude;
  useEffect(() => {
    if (ready && latitude !== undefined && longitude !== undefined)
      map.current?.animateToRegion(
        coordinateRegion({ latitude, longitude }),
        250,
      );
  }, [latitude, longitude, ready]);
  return (
    <View style={{ gap: 8 }}>
      <DeviceLocationButton onLocate={onChange} />
      {nativeMapAvailable ? (
        <>
          <Text style={s.muted}>
            Toca el mapa o arrastra el marcador para elegir el punto.
          </Text>
          <MapView
            ref={map}
            style={{ height: 240, borderRadius: 8 }}
            initialRegion={
              coordinate ? coordinateRegion(coordinate) : campusRegion
            }
            onMapReady={() => setReady(true)}
            onPress={event => onChange(event.nativeEvent.coordinate)}
          >
            {coordinate && (
              <Marker
                coordinate={coordinate}
                title="Ubicación del punto"
                draggable
                stopPropagation
                onDragEnd={event => onChange(event.nativeEvent.coordinate)}
              />
            )}
          </MapView>
        </>
      ) : (
        <Text style={s.muted}>Usa el GPS para ubicar el punto.</Text>
      )}
      {coordinate ? (
        <>
          <Text style={s.small}>Ubicación seleccionada</Text>
          <Button text="Quitar ubicación" onPress={() => onChange(undefined)} />
        </>
      ) : (
        <Text style={s.small}>
          El punto se mostrará en el mapa al guardar una ubicación.
        </Text>
      )}
    </View>
  );
}
