import { feelsLike } from './core.js';
// Asks for the forecast for central Bengaluru, never for the phone's location.
const URL_ = 'https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&daily=apparent_temperature_max,apparent_temperature_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=3';
export async function forecast(date) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('forecast')); } catch { /* ignore */ }
  if (!saved || Date.now() - saved.at > 2 * 36e5 || !saved.time.includes(date)) {
    try {
      const r = await fetch(URL_, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error(r.status);
      const d = (await r.json()).daily;
      saved = { at: Date.now(), time: d.time, max: d.apparent_temperature_max, min: d.apparent_temperature_min, rain: d.precipitation_probability_max };
      localStorage.setItem('forecast', JSON.stringify(saved));
    } catch { /* offline: fall back to the last one if it covers the day */ }
  }
  const i = saved ? saved.time.indexOf(date) : -1;
  if (i < 0 || saved.max[i] == null) return null;
  const d = { max: saved.max[i], min: saved.min[i], rain: saved.rain[i] ?? 0 };
  return { ...d, feels: feelsLike(d), rainy: d.rain >= 50 };
}
