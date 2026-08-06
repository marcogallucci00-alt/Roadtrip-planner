// Open-Meteo forecast API: free, no API key, no rate-limit hassle for the
// light traffic this app generates. Its forecast window is roughly a few
// months back to ~15 days ahead of "today" — trips planned further out
// simply get no weather data, handled gracefully by the caller.

import Sun from '@lucide/svelte/icons/sun';
import CloudSun from '@lucide/svelte/icons/cloud-sun';
import Cloud from '@lucide/svelte/icons/cloud';
import CloudFog from '@lucide/svelte/icons/cloud-fog';
import CloudDrizzle from '@lucide/svelte/icons/cloud-drizzle';
import CloudRain from '@lucide/svelte/icons/cloud-rain';
import CloudSnow from '@lucide/svelte/icons/cloud-snow';
import CloudLightning from '@lucide/svelte/icons/cloud-lightning';

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 8000;

// WMO weather codes, as returned by Open-Meteo's "weathercode" field.
const WEATHER_CODE_MAP = {
  0: { label: 'Sereno', icon: Sun },
  1: { label: 'Poco nuvoloso', icon: CloudSun },
  2: { label: 'Parzialmente nuvoloso', icon: CloudSun },
  3: { label: 'Nuvoloso', icon: Cloud },
  45: { label: 'Nebbia', icon: CloudFog },
  48: { label: 'Nebbia', icon: CloudFog },
  51: { label: 'Pioviggine leggera', icon: CloudDrizzle },
  53: { label: 'Pioviggine', icon: CloudDrizzle },
  55: { label: 'Pioviggine intensa', icon: CloudDrizzle },
  56: { label: 'Pioviggine gelata', icon: CloudDrizzle },
  57: { label: 'Pioviggine gelata intensa', icon: CloudDrizzle },
  61: { label: 'Pioggia leggera', icon: CloudRain },
  63: { label: 'Pioggia', icon: CloudRain },
  65: { label: 'Pioggia intensa', icon: CloudRain },
  66: { label: 'Pioggia gelata', icon: CloudRain },
  67: { label: 'Pioggia gelata intensa', icon: CloudRain },
  71: { label: 'Neve leggera', icon: CloudSnow },
  73: { label: 'Neve', icon: CloudSnow },
  75: { label: 'Neve intensa', icon: CloudSnow },
  77: { label: 'Neve granulare', icon: CloudSnow },
  80: { label: 'Rovesci leggeri', icon: CloudRain },
  81: { label: 'Rovesci', icon: CloudRain },
  82: { label: 'Rovesci violenti', icon: CloudRain },
  85: { label: 'Rovesci di neve', icon: CloudSnow },
  86: { label: 'Rovesci di neve intensi', icon: CloudSnow },
  95: { label: 'Temporale', icon: CloudLightning },
  96: { label: 'Temporale con grandine', icon: CloudLightning },
  99: { label: 'Temporale con grandine intenso', icon: CloudLightning },
};

export function weatherCodeMeta(code) {
  return WEATHER_CODE_MAP[code] ?? { label: 'N/D', icon: Cloud };
}

const DAILY_FIELDS = [
  'weathercode',
  'temperature_2m_max',
  'temperature_2m_min',
  'apparent_temperature_max',
  'apparent_temperature_min',
  'precipitation_probability_max',
  'windspeed_10m_max',
  'uv_index_max',
].join(',');

/**
 * Forecast for a single day at a single location.
 * @returns {Promise<{code:number, tempMax:number, tempMin:number, feelsMax:number, feelsMin:number,
 *   rainChance:number|null, windMax:number|null, uvMax:number|null} | null>}
 *   null means "no data" (out of the service's date range, or unreachable) —
 *   callers should just omit the weather chip in that case, not show an error.
 */
export async function getDailyWeather(lat, lng, dateStr, { signal } = {}) {
  const url = new URL(BASE_URL);
  url.searchParams.set('latitude', lat);
  url.searchParams.set('longitude', lng);
  url.searchParams.set('daily', DAILY_FIELDS);
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('start_date', dateStr);
  url.searchParams.set('end_date', dateStr);

  const internalController = new AbortController();
  const timeoutId = setTimeout(() => internalController.abort(), TIMEOUT_MS);
  const onExternalAbort = () => internalController.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const response = await fetch(url, { signal: internalController.signal });
    if (!response.ok) return null;
    const data = await response.json();
    if (data.error || !data.daily?.time?.length) return null;
    const d = data.daily;
    const at = (arr) => (Array.isArray(arr) && arr[0] != null ? Math.round(arr[0]) : null);
    return {
      code: d.weathercode[0],
      tempMax: at(d.temperature_2m_max),
      tempMin: at(d.temperature_2m_min),
      feelsMax: at(d.apparent_temperature_max),
      feelsMin: at(d.apparent_temperature_min),
      rainChance: at(d.precipitation_probability_max),
      windMax: at(d.windspeed_10m_max),
      uvMax: at(d.uv_index_max),
    };
  } catch (err) {
    if (err?.name === 'AbortError' && signal?.aborted) throw err;
    return null;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
