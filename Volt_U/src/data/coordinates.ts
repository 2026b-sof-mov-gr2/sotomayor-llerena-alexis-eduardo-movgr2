import type { Aula, CampusCoordinate } from './aulas.ts';

export function validCoordinate(
  value: CampusCoordinate | undefined,
): value is CampusCoordinate {
  return (
    !!value &&
    Number.isFinite(value.latitude) &&
    Math.abs(value.latitude) <= 90 &&
    Number.isFinite(value.longitude) &&
    Math.abs(value.longitude) <= 180
  );
}
export function parseCoordinates(
  latitude: string,
  longitude: string,
): CampusCoordinate | undefined {
  const lat = latitude.trim(),
    lon = longitude.trim();
  if (!lat && !lon) return undefined;
  const numeric = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;
  if (!numeric.test(lat) || !numeric.test(lon))
    throw Error(
      'Ingresa latitud y longitud válidas o deja ambos campos vacíos.',
    );
  const coordinate = {
    latitude: Number(lat.replace(',', '.')),
    longitude: Number(lon.replace(',', '.')),
  };
  if (!validCoordinate(coordinate))
    throw Error(
      'La latitud debe estar entre −90 y 90 y la longitud entre −180 y 180.',
    );
  return coordinate;
}
export const campusRegion = {
  latitude: -0.2109,
  longitude: -78.4892,
  latitudeDelta: 0.008,
  longitudeDelta: 0.008,
};
export function coordinateRegion(coordinate: CampusCoordinate) {
  return { ...coordinate, latitudeDelta: 0.0027, longitudeDelta: 0.0027 };
}
export function boundsForPoints(points: Aula[]) {
  const coordinates = points.flatMap(p =>
    validCoordinate(p.coordinates) ? [p.coordinates] : [],
  );
  if (!coordinates.length) return campusRegion;
  const lats = coordinates.map(c => c.latitude),
    lons = coordinates.map(c => c.longitude);
  const minLat = Math.min(...lats),
    maxLat = Math.max(...lats),
    minLon = Math.min(...lons),
    maxLon = Math.max(...lons);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.min(180, Math.max(0.0027, (maxLat - minLat) * 1.6)),
    longitudeDelta: Math.min(360, Math.max(0.0027, (maxLon - minLon) * 1.6)),
  };
}
