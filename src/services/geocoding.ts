import type { PlaceResult } from '../types/ride';
import { getGoogleMapsApiKey } from '../utils/mapsConfig';
import { haversineMeters, type LatLng } from '../utils/geo';

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const PHOTON = 'https://photon.komoot.io/api/';
const GOOGLE_TEXT_SEARCH =
  'https://maps.googleapis.com/maps/api/place/textsearch/json';
const GOOGLE_GEOCODE = 'https://maps.googleapis.com/maps/api/geocode/json';

export const MIN_PLACE_SUGGESTIONS = 5;
export const MAX_PLACE_SUGGESTIONS = 10;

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

function formatGooglePlaceName(
  name: string | undefined,
  formattedAddress: string | undefined,
): string {
  const n = name?.trim();
  const addr = formattedAddress?.trim();
  if (n && addr) {
    if (addr.toLowerCase().startsWith(n.toLowerCase())) return addr;
    return `${n}, ${addr}`;
  }
  return n || addr || 'Unknown place';
}

type GoogleStatusResponse = {
  status: string;
  error_message?: string;
  results?: Array<{
    place_id: string;
    name?: string;
    formatted_address?: string;
    geometry?: { location?: { lat: number; lng: number } };
  }>;
};

async function searchGoogleText(
  query: string,
  origin: LatLng | null,
): Promise<PlaceResult[]> {
  const key = getGoogleMapsApiKey();
  if (!key) return [];

  const params = new URLSearchParams({
    query,
    key,
  });
  if (origin) {
    params.set('location', `${origin.latitude},${origin.longitude}`);
    params.set('radius', '80000');
  }

  const res = await fetch(`${GOOGLE_TEXT_SEARCH}?${params}`);
  if (!res.ok) return [];

  const data = (await res.json()) as GoogleStatusResponse;
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    if (__DEV__) {
      console.warn(
        '[Run3D] Google Places Text Search:',
        data.status,
        data.error_message ?? '',
      );
    }
    return [];
  }

  return (data.results ?? [])
    .map((item) => {
      const lat = item.geometry?.location?.lat;
      const lng = item.geometry?.location?.lng;
      if (lat == null || lng == null) return null;
      return {
        id: `g-${item.place_id}`,
        name: formatGooglePlaceName(item.name, item.formatted_address),
        latitude: lat,
        longitude: lng,
      };
    })
    .filter((p): p is PlaceResult => p != null);
}

async function searchGoogleGeocode(
  query: string,
  origin: LatLng | null,
): Promise<PlaceResult[]> {
  const key = getGoogleMapsApiKey();
  if (!key) return [];

  const params = new URLSearchParams({
    address: query,
    key,
  });
  if (origin) {
    const delta = 0.35;
    const south = origin.latitude - delta;
    const north = origin.latitude + delta;
    const west = origin.longitude - delta;
    const east = origin.longitude + delta;
    params.set(
      'bounds',
      `${south},${west}|${north},${east}`,
    );
  }

  const res = await fetch(`${GOOGLE_GEOCODE}?${params}`);
  if (!res.ok) return [];

  const data = (await res.json()) as GoogleStatusResponse;
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    return [];
  }

  return (data.results ?? [])
    .map((item, i) => {
      const lat = item.geometry?.location?.lat;
      const lng = item.geometry?.location?.lng;
      if (lat == null || lng == null) return null;
      return {
        id: `gg-${item.place_id ?? i}`,
        name: item.formatted_address ?? formatGooglePlaceName(item.name, undefined),
        latitude: lat,
        longitude: lng,
      };
    })
    .filter((p): p is PlaceResult => p != null);
}

function nominatimViewbox(origin: LatLng, delta = 0.45): string {
  const left = origin.longitude - delta;
  const right = origin.longitude + delta;
  const top = origin.latitude + delta;
  const bottom = origin.latitude - delta;
  return `${left},${top},${right},${bottom}`;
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
    params.set('viewbox', nominatimViewbox(origin));
    params.set('bounded', '0');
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

  const hasGoogle = getGoogleMapsApiKey() != null;

  const [googleText, googleGeo, nominatim, photon] = await Promise.all([
    hasGoogle ? searchGoogleText(q, origin) : Promise.resolve([]),
    hasGoogle ? searchGoogleGeocode(q, origin) : Promise.resolve([]),
    searchNominatim(q, 15, origin),
    searchPhoton(q, 15, origin),
  ]);

  const googleMerged = dedupePlaces([...googleText, ...googleGeo]);
  let osmMerged = dedupePlaces([...nominatim, ...photon]).filter(
    (o) =>
      !googleMerged.some(
        (g) =>
          placeKey(g.latitude, g.longitude) ===
          placeKey(o.latitude, o.longitude),
      ),
  );

  if (googleMerged.length + osmMerged.length < MIN_PLACE_SUGGESTIONS) {
    const extra = await searchNominatim(
      q.split(',')[0].trim() || q,
      10,
      origin,
    );
    osmMerged = dedupePlaces([...osmMerged, ...extra]).filter(
      (o) =>
        !googleMerged.some(
          (g) =>
            placeKey(g.latitude, g.longitude) ===
            placeKey(o.latitude, o.longitude),
        ),
    );
  }

  const osmRanked = origin ? withDistances(osmMerged, origin) : osmMerged;

  return [...googleMerged, ...osmRanked].slice(0, MAX_PLACE_SUGGESTIONS);
}
