import type { PlaceResult } from '../types/ride';
import { haversineMeters, type LatLng } from '../utils/geo';

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const PHOTON = 'https://photon.komoot.io/api/';

export const MIN_PLACE_SUGGESTIONS = 5;
export const MAX_PLACE_SUGGESTIONS = 8;

const USER_AGENT = 'Run3D/1.0 (expo mobile app)';

function placeKey(lat: number, lon: number): string {
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

function dedupePlaces(places: PlaceResult[]): PlaceResult[] {
  const seen = new Set<string>();
  const out: PlaceResult[] = [];
  for (const p of places) {
    const key = placeKey(p.latitude, p.longitude);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

function withDistances(places: PlaceResult[], origin: LatLng): PlaceResult[] {
  return places
    .map((p) => ({
      ...p,
      distanceM: haversineMeters(origin, p),
    }))
    .sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));
}

async function searchNominatim(
  query: string,
  limit: number,
  origin: LatLng | null,
): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: String(limit),
    addressdetails: '0',
    dedupe: '1',
  });

  if (origin) {
    params.set('lat', String(origin.latitude));
    params.set('lon', String(origin.longitude));
  }

  const res = await fetch(`${NOMINATIM}?${params}`, {
    headers: { 'User-Agent': USER_AGENT },
  });

  if (!res.ok) return [];

  const data = (await res.json()) as Array<{
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
  }>;

  return data.map((item) => ({
    id: `n-${item.place_id}`,
    name: item.display_name,
    latitude: parseFloat(item.lat),
    longitude: parseFloat(item.lon),
  }));
}

async function searchPhoton(
  query: string,
  limit: number,
  origin: LatLng | null,
): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    lang: 'en',
  });

  if (origin) {
    params.set('lat', String(origin.latitude));
    params.set('lon', String(origin.longitude));
  }

  const res = await fetch(`${PHOTON}?${params}`);
  if (!res.ok) return [];

  const data = (await res.json()) as {
    features?: Array<{
      properties: {
        osm_id?: number;
        name?: string;
        street?: string;
        housenumber?: string;
        city?: string;
        state?: string;
        country?: string;
      };
      geometry: { coordinates: [number, number] };
    }>;
  };

  return (data.features ?? []).map((f, i) => {
    const p = f.properties;
    const parts = [
      p.name,
      [p.housenumber, p.street].filter(Boolean).join(' ').trim() || null,
      p.city,
      p.state,
      p.country,
    ].filter(Boolean);
    const name = parts.length > 0 ? parts.join(', ') : `Place ${i + 1}`;
    const [lon, lat] = f.geometry.coordinates;
    return {
      id: `p-${p.osm_id ?? `${lat}-${lon}-${i}`}`,
      name,
      latitude: lat,
      longitude: lon,
    };
  });
}

export async function searchPlaces(
  query: string,
  origin: LatLng | null,
): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const [nominatim, photon] = await Promise.all([
    searchNominatim(q, 15, origin),
    searchPhoton(q, 15, origin),
  ]);

  let merged = dedupePlaces([...nominatim, ...photon]);

  if (merged.length < MIN_PLACE_SUGGESTIONS) {
    const extra = await searchNominatim(
      q.split(',')[0].trim() || q,
      10,
      origin,
    );
    merged = dedupePlaces([...merged, ...extra]);
  }

  const ranked = origin ? withDistances(merged, origin) : merged;

  return ranked.slice(0, MAX_PLACE_SUGGESTIONS);
}
