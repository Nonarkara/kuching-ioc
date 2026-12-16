const URL = "https://infobencanajkmv2.jkm.gov.my/";

function numberOrNull(value) {
  if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function reliefCentrePayload(data, updatedAt = null) {
  const points = Array.isArray(data?.points) ? data.points : null;
  if (!points || points.some((point) => !point || ![point.daerah, point.mukim].some((name) => typeof name === "string" && name.trim()))) {
    return { status: "unavailable", updatedAt, url: URL, sarawakOpen: null, localOpen: null, items: [] };
  }
  const items = points.filter((p) => /kuching|samarahan|serian|siburan|padawan|bau/i.test(`${p.daerah} ${p.mukim}`))
    .map((p) => {
      const latitude = numberOrNull(p.latti);
      const longitude = numberOrNull(p.longi);
      const mapped = latitude >= 0.8 && latitude <= 2.1 && longitude >= 109.3 && longitude <= 111.5;
      return { id: p.id, name: p.name, lat: mapped ? latitude : null, lon: mapped ? longitude : null, district: p.daerah,
        disaster: p.bencana, evacuees: numberOrNull(p.mangsa), families: numberOrNull(p.keluarga), capacity: numberOrNull(p.kapasiti) };
    });
  return { status: "live", updatedAt, url: URL, sarawakOpen: points.length, localOpen: items.length, items };
}

export function reliefCentreSourceSummary(centres) {
  return centres?.status === "live"
    ? `Open PPS in Greater Kuching districts: ${centres.localOpen} (Sarawak-wide: ${centres.sarawakOpen}).`
    : "Open relief centre count unavailable. Check JKM InfoBencana for current centres.";
}
