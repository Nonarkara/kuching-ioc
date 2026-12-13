// What a failed feed looks like: the same shape as a live one, with no numbers.
// Until 13 Dec 2026 these were plausible inventions (30.8 °C, AQI 78, six named
// aircraft with positions), shown whenever a feed failed. All 84 stored snapshots
// carried the aircraft. A missing reading is "—". Never put a value in this file.
const stamp = () => new Date().toISOString();

export const noWeather = (status = "offline") => ({
  status, updatedAt: stamp(),
  current: { temperatureC: null, apparentTemperatureC: null, humidity: null, windKph: null, precipitationMm: null, cloudCover: null, weatherLabel: null, pressureHpa: null },
  nextHours: [],
  daily: { maxC: null, minC: null, rainTotalMm: null, uvIndexMax: null, sunrise: null, sunset: null },
  history: [],
});
export const noAir = (status = "offline") => ({
  status, updatedAt: stamp(),
  current: { aqi: null, band: { label: "No reading", tone: "muted" }, pm25: null, pm10: null, ozone: null, no2: null },
  nextHours: [], history: [],
});
export const noAircraft = (status = "offline") => ({
  status, updatedAt: stamp(), liveFlights: [], movements: { totalTracked: null, arrivals: null, departures: null },
});
export const noRates = (status = "offline") => ({ status, updatedAt: stamp(), base: "MYR", pairs: [] });

/** Rain over the next six hours, or null when there is no forecast. An empty list is not 0 mm. */
export const rainNext6h = (weather) => {
  const hours = weather?.nextHours || [];
  return hours.length ? Number(hours.reduce((sum, h) => sum + (h.precipitationMm || 0), 0).toFixed(1)) : null;
};
