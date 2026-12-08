import React, { useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import Svg, { Path, Rect } from 'react-native-svg';
import { toQR } from 'toqr';
import { Button, Field, Heading, Page, s } from '../components/ui';
import { pointName, resolveAsset } from '../data/aulas';
import { useSession } from '../data/session';
import { Screen } from '../navigation/routes';

export function AssetLabel({ route }: Screen<'Label'>) {
  const { data } = useSession(),
    p = data.points.find(a => a.id === route.params.id)!,
    c = p.ports.find(item => item.id === route.params.portId);
  const payload = 'voltu:v1:' + (c ? 'port:' + c.id : 'point:' + p.id);
  const matrix = toQR(payload),
    size = Math.sqrt(matrix.length),
    d = Array.from(matrix, (v, i) =>
      v
        ? 'M' + ((i % size) + 4) + ' ' + (Math.floor(i / size) + 4) + 'h1v1h-1z'
        : '',
    ).join('');
  return (
    <Page>
      <Heading title="Etiqueta del activo" sub={pointName(p)} />
      <View style={[s.card, { alignItems: 'center', padding: 24 }]}>
        <Text style={s.label}>VoltU</Text>
        <Svg
          width={232}
          height={232}
          viewBox={'0 0 ' + (size + 8) + ' ' + (size + 8)}
          accessibilityLabel="Código QR del activo"
        >
          <Rect width="100%" height="100%" fill="white" />
          <Path d={d} fill="#172033" />
        </Svg>
        <Text style={s.label}>{c?.label ?? p.building}</Text>
        <Text style={s.muted}>Escanea para consultar o reportar</Text>
      </View>
      <Text style={s.label}>Identificador manual</Text>
      <Text selectable style={s.body}>
        {c?.id ?? p.id}
      </Text>
    </Page>
  );
}
export function ScanScreen({ navigation }: Screen<'Scan'>) {
  const { data, source } = useSession(),
    [permission, request] = useCameraPermissions(),
    focused = useIsFocused(),
    [camera, setCamera] = useState(false),
    [input, setInput] = useState(''),
    [error, setError] = useState(''),
    lock = useRef(false);
  function resolve(value: string) {
    if (lock.current) return;
    lock.current = true;
    setCamera(false);
    const asset = resolveAsset(data.points, value);
    if (!asset) {
      setError(
        'Identificador desconocido en ' +
          source +
          '. Revisa la etiqueta o el origen activo.',
      );
      lock.current = false;
      return;
    }
    navigation.replace('Point', { id: asset.point.id, portId: asset.port?.id });
  }
  async function start() {
    try {
      const access = permission?.granted ? permission : await request();
      if (access.granted) {
        lock.current = false;
        setCamera(true);
        setError('');
      } else
        setError(
          'La cámara requiere permiso. También puedes ingresar el identificador.',
        );
    } catch {
      setError('La cámara no está disponible. Ingresa el identificador.');
    }
  }
  return (
    <Page>
      <Heading
        title="Identificar un activo"
        sub={'Buscar etiqueta en ' + source}
      />
      {camera && focused ? (
        <>
          <CameraView
            style={{ height: 280 }}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={r => resolve(r.data)}
            onMountError={() => {
              setCamera(false);
              setError(
                'No se pudo abrir la cámara. Usa el identificador manual.',
              );
            }}
          />
          <Button text="Cerrar cámara" onPress={() => setCamera(false)} />
        </>
      ) : (
        <Button kind="primary" text="Escanear con la cámara" onPress={start} />
      )}
      {permission && !permission.granted && !permission.canAskAgain && (
        <Button
          text="Abrir permisos de cámara"
          onPress={() => {
            void Linking.openSettings();
          }}
        />
      )}
      <Field
        label="Identificador manual"
        placeholder="ID impreso en la etiqueta"
        value={input}
        onChangeText={setInput}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Button
        text="Buscar activo"
        disabled={!input.trim()}
        onPress={() => resolve(input)}
      />
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={s.body}>
          {error}
        </Text>
      )}
    </Page>
  );
}
