import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import {
  Button,
  Choices,
  color,
  errorText,
  Field,
  Heading,
  Page,
  s,
} from '../components/ui';
import { Engine, engines, labStorage, labTitle } from '../data/repository';
const endpoint = 'https://jsonplaceholder.typicode.com/posts/';
export function RestScreen() {
  const [id, setId] = useState('1'),
    [title, setTitle] = useState('Punto de carga'),
    [body, setBody] = useState('Revisión de mantenimiento'),
    [result, setResult] = useState(''),
    [loading, setLoading] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function request(method: 'GET' | 'PUT') {
    if (controller.current) return;
    if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 100) {
      setResult('Elige un recurso del 1 al 100.');
      return;
    }
    const signal = new AbortController();
    controller.current = signal;
    setLoading(true);
    setResult('');
    const timeout = setTimeout(() => signal.abort(), 15000);
    try {
      const response = await fetch(endpoint + id, {
        method,
        signal: signal.signal,
        ...(method === 'PUT'
          ? {
              headers: { 'Content-Type': 'application/json; charset=UTF-8' },
              body: JSON.stringify({ id: Number(id), title, body, userId: 1 }),
            }
          : {}),
      });
      const payload = await response.text();
      setResult(method + ' · HTTP ' + response.status + '\n' + payload);
    } catch (e) {
      setResult(
        signal.signal.aborted
          ? 'Petición cancelada o tiempo agotado.'
          : errorText(e),
      );
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      setLoading(false);
    }
  }
  return (
    <Page>
      <Heading
        title="Comunicación REST"
        sub="JSONPlaceholder · Recurso posts"
      />
      <Field
        label="ID del recurso (1–100)"
        value={id}
        keyboardType="number-pad"
        onChangeText={setId}
      />
      <Field label="Título para PUT" value={title} onChangeText={setTitle} />
      <Field
        label="Contenido para PUT"
        value={body}
        onChangeText={setBody}
        multiline
      />
      <View style={s.wrap}>
        <Button
          kind="primary"
          text="Enviar GET"
          disabled={loading}
          onPress={() => request('GET')}
        />
        <Button
          text="Enviar PUT"
          disabled={loading}
          onPress={() => request('PUT')}
        />
      </View>
      <Text style={s.muted}>
        El servicio devuelve el resultado del PUT y descarta el cambio después
        de responder.
      </Text>
      {loading && (
        <ActivityIndicator
          accessibilityLabel="Esperando respuesta HTTP"
          color={color.brand}
        />
      )}
      {!!result && (
        <View style={s.card}>
          <Text selectable style={s.body}>
            {result}
          </Text>
        </View>
      )}
    </Page>
  );
}
export function SecretsScreen() {
  const [engine, setEngine] = useState<Engine>(engines[0]),
    [key, setKey] = useState(''),
    [value, setValue] = useState(''),
    [result, setResult] = useState(''),
    [busy, setBusy] = useState(false);
  async function run(write: boolean) {
    if (busy || !key.trim()) return;
    setBusy(true);
    setResult('');
    try {
      if (write) {
        await labStorage.write(engine, key.trim(), value);
        setValue('');
        setResult('Valor guardado.');
      } else {
        const v = await labStorage.read(engine, key.trim());
        setResult(
          v === null
            ? 'No existe un valor para esa llave.'
            : 'Valor recuperado · ' + v,
        );
      }
    } catch (e) {
      setResult(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <Heading
        title="Gestión de secretos"
        sub="Recupera un valor con su mecanismo y su llave."
      />
      <Text style={s.label}>{labTitle}</Text>
      {Platform.OS === 'ios' && (
        <Text style={s.muted}>
          Los valores protegidos se guardan en el llavero de iOS (Keychain).
        </Text>
      )}
      <View pointerEvents={busy ? 'none' : 'auto'}>
        <Choices
          items={engines}
          value={engine}
          onChange={v => {
            setEngine(v);
            setValue('');
            setResult('');
          }}
        />
      </View>
      <Field
        label="Llave"
        autoCapitalize="none"
        editable={!busy}
        value={key}
        onChangeText={v => {
          setKey(v);
          setResult('');
        }}
      />
      <Field
        label="Valor"
        editable={!busy}
        secureTextEntry
        value={value}
        onChangeText={setValue}
      />
      <View style={s.wrap}>
        <Button
          kind="primary"
          text="Guardar"
          disabled={busy || !key.trim() || !value}
          onPress={() => run(true)}
        />
        <Button
          text="Recuperar por llave"
          disabled={busy || !key.trim()}
          onPress={() => run(false)}
        />
      </View>
      {!!result && (
        <Text accessibilityLiveRegion="polite" style={s.body}>
          {result}
        </Text>
      )}
    </Page>
  );
}
