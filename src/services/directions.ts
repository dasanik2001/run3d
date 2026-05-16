import type { RideRoute } from '../types/ride';
import type { LatLng } from '../utils/geo';

const OSRM = 'https://router.project-osrm.org/route/v1/driving';

export async function fetchDrivingRoute(
  start: LatLng,
  end: LatLng,
): Promise<RideRoute> {
  const url = `${OSRM}/${start.longitude},${start.latitude};${end.longitude},${end.latitude}?overview=full&geometries=geojson`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load route.');

  const json = (await res.json()) as {
    code: string;
    routes?: Array<{
      distance: number;
      duration: number;
      geometry: { coordinates: [number, number][] };
    }>;
  };

  if (json.code !== 'Ok' || !json.routes?.[0]) {
    throw new Error('No route found between these locations.');
  }

  const route = json.routes[0];
  const coordinates: LatLng[] = route.geometry.coordinates.map(([lng, lat]) => ({
    latitude: lat,
    longitude: lng,
  }));

  return {
    coordinates,
    distanceM: route.distance,
    durationSec: route.duration,
  };
}
