import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseCoordinates,
  validCoordinate,
  boundsForPoints,
  campusRegion,
} from '../src/data/coordinates.ts';
import { blank, type Aula } from '../src/data/aulas.ts';
import { addDemo } from '../src/data/demo.ts';

test('las coordenadas conservan el cero y aceptan coma decimal', () => {
  assert.deepEqual(parseCoordinates('0', '0'), { latitude: 0, longitude: 0 });
  assert.deepEqual(parseCoordinates(' -0,2109 ', ' -78,4892 '), {
    latitude: -0.2109,
    longitude: -78.4892,
  });
  assert.equal(parseCoordinates('  ', ' '), undefined);
});
test('el registro rechaza coordenadas incompletas, inválidas y fuera del rango del mapa', () => {
  for (const [lat, lon] of [
    ['', '-78'],
    ['-0.2', ''],
    ['91', '10'],
    ['1', '181'],
    ['0x12', '2'],
    ['Infinity', '2'],
    ['1.2.3', '4'],
  ])
    assert.throws(() => parseCoordinates(lat, lon));
  assert.equal(validCoordinate({ latitude: NaN, longitude: 0 }), false);
  assert.equal(validCoordinate(undefined), false);
});
test('el mapa incluye los puntos con ubicación y conserva una región válida cuando el inventario está vacío', () => {
  let sequence = 0;
  const data = addDemo(blank(), '2026-12-06T12:00:00Z', () =>
    String(++sequence),
  );
  const region = boundsForPoints(data.points);
  for (const point of data.points) {
    const c = point.coordinates!;
    assert.ok(
      Math.abs(c.latitude - region.latitude) <= region.latitudeDelta / 2,
    );
    assert.ok(
      Math.abs(c.longitude - region.longitude) <= region.longitudeDelta / 2,
    );
  }
  assert.deepEqual(boundsForPoints([]), campusRegion);
  assert.deepEqual(
    boundsForPoints([{ ...data.points[0], coordinates: undefined }]),
    campusRegion,
  );
  assert.deepEqual(
    boundsForPoints([
      { ...data.points[0], coordinates: { latitude: 100, longitude: 0 } },
    ] as Aula[]),
    campusRegion,
  );
});
