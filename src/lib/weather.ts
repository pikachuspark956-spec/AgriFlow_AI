import type { ForecastDay, LocationInfo, WeatherData } from './types';

/**
 * Open-Meteo current weather + 7-day forecast. Free, no API key.
 * Returns null-safe typed data; throws on failure so callers can show errors.
 */
export async function fetchWeather(loc: LocationInfo): Promise<WeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&timezone=auto&forecast_days=7`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather service returned an error (${res.status})`);
  const j = await res.json();
  if (!j?.current || !j?.daily?.time) throw new Error('Unexpected weather response');

  const forecast: ForecastDay[] = j.daily.time.map((d: string, i: number) => ({
    date: d,
    maxTemp: j.daily.temperature_2m_max[i],
    minTemp: j.daily.temperature_2m_min[i],
    rainMm: j.daily.precipitation_sum[i] ?? 0,
  }));

  return {
    temperature: j.current.temperature_2m,
    humidity: j.current.relative_humidity_2m,
    rainfall: j.current.precipitation ?? 0,
    windSpeed: j.current.wind_speed_10m,
    forecast,
  };
}

/** Reverse-geocode a friendly place name (Open-Meteo geocoding, best-effort). */
export async function placeName(lat: number, lon: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/geocoding?latitude=${lat}&longitude=${lon}&count=1`
    );
    if (!res.ok) return null;
    const j = await res.json();
    const r = j?.results?.[0];
    return r ? [r.name, r.admin1, r.country].filter(Boolean).join(', ') : null;
  } catch {
    return null;
  }
}

/** Forward-geocode a typed place name. Throws with a readable message. */
export async function geocodePlace(name: string): Promise<LocationInfo> {
  const res = await fetch(
    `https://api.open-meteo.com/v1/geocoding?name=${encodeURIComponent(name)}&count=1&language=en&format=json`
  );
  if (!res.ok) throw new Error(`Location lookup failed (${res.status})`);
  const j = await res.json();
  const r = j?.results?.[0];
  if (!r) throw new Error(`Could not find a place called "${name}"`);
  return {
    latitude: r.latitude,
    longitude: r.longitude,
    label: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    source: 'manual',
  };
}

export function getGpsLocation(): Promise<LocationInfo> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('This browser does not support location detection'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: +pos.coords.latitude.toFixed(4),
          longitude: +pos.coords.longitude.toFixed(4),
          label: `${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`,
          source: 'gps',
        }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission was denied. You can enter your location manually.'
              : 'Could not detect your location. Try entering it manually.'
          )
        ),
      { timeout: 10000, maximumAge: 300000 }
    );
  });
}
