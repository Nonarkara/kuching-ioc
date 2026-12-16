import { malaysiaTime } from "./met-weather.js?v=20261212";

const MYT_OFFSET = 8 * 3600000;
const DAY = 24 * 3600000;
const DAY_OFFSETS = { yesterday: -1, today: 0, tomorrow: 1 };
// Station model requests are cached for 15 minutes. The public Pages snapshot
// may serve the result for much longer, so use a separate model clock.
const MODEL_REVIEW_HOURS = 6;

export function kuchingDate(at, dayOffset = 0) {
  if (!Number.isFinite(at)) return null;
  return new Date(at + MYT_OFFSET + dayOffset * DAY).toISOString().slice(0, 10);
}

export function parseStationModelRain(daily, fetchedAt) {
  const dates = daily?.time, values = daily?.precipitation_sum;
  if (!Array.isArray(dates) || !Array.isArray(values) || dates.length !== values.length) return null;
  const fetchedStamp = malaysiaTime(fetchedAt);
  if (!Number.isFinite(fetchedStamp)) return null;
  const result = { provider: "Open-Meteo", fetchedAt };
  for (const [day, offset] of Object.entries(DAY_OFFSETS)) {
    const date = kuchingDate(fetchedStamp, offset);
    const index = dates.indexOf(date);
    const mm = index >= 0 && index === dates.lastIndexOf(date) ? values[index] : null;
    result[day] = Number.isFinite(mm) && mm >= 0 && mm < 800 ? { date, mm: Math.round(mm * 10) / 10 } : null;
  }
  return result;
}

export function stationModelRain(station, day, at) {
  if (!Object.hasOwn(DAY_OFFSETS, day)) return null;
  const rain = station?.rainfallModel;
  const record = rain?.[day];
  const age = at - malaysiaTime(rain?.fetchedAt);
  if (!Number.isFinite(age) || age < -5 * 60000 || age > MODEL_REVIEW_HOURS * 3600000) return null;
  if (!record || record.date !== kuchingDate(at, DAY_OFFSETS[day]) || !Number.isFinite(record.mm) || record.mm < 0 || record.mm >= 800) return null;
  return { date: record.date, mm: record.mm, provider: rain.provider, fetchedAt: rain.fetchedAt };
}
